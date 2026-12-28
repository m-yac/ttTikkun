"""Collect the most recent revision of each ULT book that parses cleanly.

unfoldingWord edits the ULT in place, and their bible-editor exports have been
landing alignment corruption in whichever book is under active work -- Numbers
lost every clean revision after 2026-04-21, for instance. The Hebrew it aligns
to moves as well: in August 2026 the UHB put the ketiv in its main text
throughout, and the ULT followed one book at a time. So no single revision of
either repository suits every book.

Rather than pin whole submodules, this searches the two histories together. For
each book it takes the newest ULT revision that `usfm.parse` accepts against
*any* revision of the UHB, along with the newest UHB revision that accepts it.
For the books `combine` uses, it must also be able to combine the two with the
tikkun.io text; a pair it would fail on is passed over like any other.
The ULT text is written to a directory the pipeline reads instead of the
submodule, and pairs.json there records which UHB revision goes with it.

Rerun it whenever either submodule updates. pairs.json also records how far the
last search got, so only combinations involving a new commit are tried; see
`search`.

    poetry run pull-clean-ult [--output DIR] [--ref REF] [--uhb-ref REF]
                              [--max-commits N] [--fresh]

Only books with a UHB counterpart can be checked, so the New Testament (which
aligns to the Greek UGNT) is out of scope.
"""
import argparse
import hashlib
import json
import os
import subprocess
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path

from . import usfm
from .usfm import Problem, align, parse_uhb, parse_ult

top_level = Path(__file__).parent.parent
ult_p, uhb_p = top_level / 'textSources' / 'en_ult', top_level / 'textSources' / 'hbo_uhb'
# Alongside what `combine` writes, rather than in the source tree: this is built
# output too, and main.py reads it from there.
dst_p = top_level / 'textSources' / 'en_ult_clean'
pairs_fnm = 'pairs.json'


def git(repo, *args):
    return subprocess.run(['git', '-C', str(repo), *args],
                          capture_output=True, text=True, check=True).stdout


def history(repo, path, ref, limit=None):
    """Commits touching `path`, newest first, as [(sha, date, subject)]."""
    log = git(repo, 'log', ref, *([f'--max-count={limit}'] if limit else []),
              '--format=%H\t%ad\t%s', '--date=short', '--', path)
    return [tuple(line.split('\t', 2)) for line in log.splitlines() if line]


def problem_with(verses, uhb):
    """The first Problem aligning a parsed ULT book to a parsed UHB one."""
    try:
        for _ in align(verses, uhb):
            pass
    except Problem as problem:
        return str(problem)
    return None


def trial_of(path):
    """`main.trial` for a book `combine` uses, None for any other."""
    # Not at the top, as main.py imports this module.
    from . import main as combine
    fnm = path.removesuffix('.usfm')
    if not any(fnm in fnms for fnms in combine.ult_fnms.values()):
        return None
    return lambda ult_text, uhb_text: combine.trial(fnm, ult_text, uhb_text)


class Hebrew:
    """A book's UHB revisions, each read only once needed.

    Most UHB commits only touch lemmas, links or morphology. Revisions with the
    same words accept the same translations, so those share one parsed copy.
    """
    def __init__(self, repo, path):
        self.repo, self.path = repo, path
        self.words, self.parsed = {}, {}

    def words_in(self, sha):
        """An identifier for the words of a revision, the same for any other
        revision with the same words."""
        if sha not in self.words:
            verses = parse_uhb(git(self.repo, 'show', f'{sha}:{self.path}'))
            key = hashlib.sha256(repr(sorted(verses.items())).encode()).digest()
            self.words[sha] = key
            self.parsed.setdefault(key, verses)
        return self.words[sha]

    def problem_with(self, sha, ult_text, verses):
        """Why a ULT text, and what parse_ult made of it, can't be used with this
        revision, or None if they can be."""
        problem = problem_with(verses, self.parsed[self.words_in(sha)])
        trial = trial_of(self.path)
        if problem is None and trial is not None:
            problem = trial(ult_text, git(self.repo, 'show', f'{sha}:{self.path}'))
        return problem


# Per process. A few books' worth, since the pool's work is spread over books.
hebrew_of = lru_cache(maxsize=4)(Hebrew)


def new_words(uhb_repo, path, new, old):
    """The revisions in `new` whose words no revision in `old` has."""
    hebrew = hebrew_of(uhb_repo, path)
    seen = {hebrew.words_in(sha) for sha in old}
    return [sha for sha in new if hebrew.words_in(sha) not in seen]


def newest_match(ult_repo, uhb_repo, path, sha, uhb_shas):
    """The first of `uhb_shas` that ULT revision `sha` matches, or None."""
    if not uhb_shas:
        return None
    text = git(ult_repo, 'show', f'{sha}:{path}')
    try:
        verses = parse_ult(text)
    except Problem:
        return None  # broken whatever the Hebrew
    hebrew, tried = hebrew_of(uhb_repo, path), set()
    for uhb_sha in uhb_shas:
        words = hebrew.words_in(uhb_sha)
        if words not in tried:
            tried.add(words)
            if hebrew.problem_with(uhb_sha, text, verses) is None:
                return uhb_sha
    return None


def latest_problem(ult_repo, uhb_repo, path, ult_sha, uhb_sha):
    """Why the latest of each don't go together, or None if they do."""
    text = git(ult_repo, 'show', f'{ult_sha}:{path}')
    try:
        verses = parse_ult(text)
    except Problem as problem:
        return str(problem)
    return hebrew_of(uhb_repo, path).problem_with(uhb_sha, text, verses)


def search(path, ult_repo, uhb_repo, ref, uhb_ref, limit, known=None,
           pool=None):
    """The newest revision of `path` in the ULT that matches some revision of
    it in the UHB, and the newest UHB revision that it matches.

    `known` is what an earlier search left: the `searched` refs and limit, and
    the `book` record it returned. That search having settled on a pair means
    every ULT revision newer than it failed against every UHB revision there was
    at the time, so those need only be tried against UHB revisions added since,
    and there is no need to look past the known pair at all.

    Given a process pool, revisions are tried in parallel, in batches that
    double in size: most books match at once, and a few need hundreds.

    Returns (record, text); both `ult` and `uhb` in the record, and the text,
    are None if nothing in range matches.
    """
    ults = history(ult_repo, path, ref, limit)
    uhbs = history(uhb_repo, path, uhb_ref)
    uhb_shas = [sha for sha, _, _ in uhbs]

    def call(f, *args):
        """Start f(*args), returning a function that waits for its result."""
        if pool is None:
            return lambda: f(*args)
        return pool.submit(f, *args).result

    # ULT revisions known to fail against every UHB revision in old_uhbs, and
    # the pair they led to.
    failed, old_uhbs, pair, old_tips = set(), set(), None, None
    if known is not None:
        try:
            searched, book = known['searched'], known['book']
            old_ults = [sha for sha, _, _ in
                        history(ult_repo, path, searched['ult'], searched['maxCommits'])]
            old = [sha for sha, _, _ in history(uhb_repo, path, searched['uhb'])]
        except subprocess.CalledProcessError:
            pass  # the old refs are gone, so what was known can't be placed
        else:
            if book['ult'] is None:
                failed, old_uhbs = set(old_ults), set(old)
            elif book['ult']['sha'] in old_ults:
                failed = set(old_ults[:old_ults.index(book['ult']['sha'])])
                old_uhbs = set(old)
                if book['uhb']['sha'] in uhb_shas:
                    pair = (book['ult']['sha'], book['uhb']['sha'])
            if old_ults and old:
                old_tips = (old_ults[0], old[0])

    record = {'ult': None, 'uhb': None, 'problem': None}
    if not ults or not uhbs:
        return record, None

    if old_tips == (ults[0][0], uhbs[0][0]):
        record['problem'] = known['book']['problem']
    else:
        record['problem'] = call(latest_problem, ult_repo, uhb_repo, path,
                                 ults[0][0], uhbs[0][0])()

    added = [sha for sha in uhb_shas if sha not in old_uhbs]
    # A failure stands for any later UHB revision with the same words.
    retry = call(new_words, uhb_repo, path, added, old_uhbs)() \
        if failed and added else []

    def attempt(sha):
        among = added if pair is not None and sha == pair[0] else \
                retry if sha in failed else uhb_shas
        return call(newest_match, ult_repo, uhb_repo, path, sha, among) \
            if among else lambda: None

    start, size = 0, 1
    while start < len(ults):
        batch = ults[start:start+size]
        attempts = [attempt(sha) for sha, _, _ in batch]
        for behind, ((sha, date, subject), result) in \
                enumerate(zip(batch, attempts), start):
            match = result()
            if pair is not None and sha == pair[0]:
                # Known to match, so all there is to learn is of newer Hebrew.
                match = min((m for m in (match, pair[1]) if m), key=uhb_shas.index)
            if match is None:
                continue
            uhb_behind = uhb_shas.index(match)
            record['ult'] = {'sha': sha, 'date': date, 'behind': behind,
                             'subject': subject}
            record['uhb'] = {'sha': match, 'date': uhbs[uhb_behind][1],
                             'behind': uhb_behind}
            return record, git(ult_repo, 'show', f'{sha}:{path}')
        start, size = start + size, min(size * 2, 64)
    return record, None


def parser_hash():
    """What pairs.json holds is only as good as the parser that found it, so any
    change to usfm.py means searching afresh."""
    return hashlib.sha256(Path(usfm.__file__).read_bytes()).hexdigest()[:16]


def combine_hash():
    """The same for the books `combine` uses, which also depend on what it does
    and on the tikkun.io pages."""
    from . import main as combine
    digest = hashlib.sha256(Path(combine.__file__).read_bytes())
    for page in sorted((combine.src_p / 'pages').glob('*/*.json')):
        digest.update(page.read_bytes())
    return digest.hexdigest()[:16]


def read_pairs(output):
    try:
        return json.loads((output / pairs_fnm).read_text())
    except FileNotFoundError:
        return None


paired = None


def paired_uhb(name):
    """The UHB text of a book, at the revision its ULT text was matched to."""
    global paired
    if paired is None:
        paired = read_pairs(dst_p)
        if paired is None:
            raise FileNotFoundError(f'no {pairs_fnm} in {dst_p}; '
                                    f'run `poetry run pull-clean-ult` first')
    return git(uhb_p, 'show', f'{paired["books"][name]["uhb"]["sha"]}:{name}')


# How many commits behind, in either repository, puts a book in the README's
# first section rather than its second.
far_behind = 10


def stale_tables(books):
    lines = [
        '| Book | ULT behind | ULT date | ULT SHA | ULT commit message | UHB behind | UHB date | UHB SHA |',
        '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ]
    for name, r in books.items():
        ult, uhb = r['ult'], r['uhb']
        subject = ult['subject'][:60].replace('|', '\\|')
        lines.append(
            f'| `{name}` | {ult["behind"]} | {ult["date"]} | `{ult["sha"][:10]}` | '
            f'{subject} | {uhb["behind"]} | {uhb["date"]} | `{uhb["sha"][:10]}` |')
    lines += [
        '',
        'The first problem between the latest versions of each:',
        '',
        '| Book | First problem |',
        '| --- | --- |',
    ]
    lines += [f'| `{name}` | {r["problem"]} |' for name, r in books.items()]
    return [*lines, '']


def write_readme(output, records, searched):
    lines = [
        '# `en_ult_clean`',
        '',
        'The most recent version of each ULT book that successfully matches against some version of the unfoldingWord Hebrew Bible. To regenerate all the files in this directory, including this one, use `poetry run pull-clean-ult`.',
        '',
        f'- Generated: {datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")}',
        f'- Searched: `en_ult` up to `{searched["ult"][:10]}`, `hbo_uhb` up to `{searched["uhb"][:10]}`',
        f'- The version of each repository used for every book is in `{pairs_fnm}`',
        '',
    ]
    found = {name: r for name, r in sorted(records.items()) if r['ult']}
    stale = {name: r for name, r in found.items()
             if r['ult']['behind'] or r['uhb']['behind']}
    unresolved = {name: r for name, r in sorted(records.items()) if not r['ult']}

    if stale:
        far = {name: r for name, r in stale.items()
               if max(r['ult']['behind'], r['uhb']['behind']) >= far_behind}
        near = {name: r for name, r in stale.items() if name not in far}
        lines += [
            '## Not at the latest versions',
            '',
            'The latest versions of these books cannot be used together, so an older version of the unfoldingWord Literal Text (ULT), the unfoldingWord Hebrew Bible (UHB), or both is being used. "Behind" counts the later commits to that book which were passed over.',
            '',
        ]
        if far:
            lines += [f'### {far_behind} or more commits behind', '', *stale_tables(far)]
        if near:
            lines += [f'### Fewer than {far_behind} commits behind', '', *stale_tables(near)]

    if unresolved:
        lines += [
            '## No clean version found',
            '',
            'No version searched matched, so these books are absent from this directory - run `poetry run validate-ult <ult> <uhb>` to see why.',
            '',
            '| Book | First problem |',
            '| --- | --- |',
        ]
        lines += [f'| `{name}` | {r["problem"]} |' for name, r in unresolved.items()]
        lines.append('')

    (output / 'README.md').write_text('\n'.join(lines).rstrip('\n') + '\n')


def describe(record):
    if record['ult'] is None:
        return f'no clean revision ({record["problem"]})'
    parts = [f'{repo} {record[key]["sha"][:10]} {record[key]["date"]} '
             f'({record[key]["behind"]} behind)'
             for key, repo in [('ult', 'ULT'), ('uhb', 'UHB')]
             if record[key]['behind']]
    return ', '.join(parts) or 'current'


def main():
    ap = argparse.ArgumentParser(description=(__doc__ or '').split('\n')[0])
    ap.add_argument('--output', type=Path, default=dst_p,
                    help=f'directory to write (default: {dst_p.parent.name}/'
                         f'{dst_p.name}/)')
    ap.add_argument('--ref', default='HEAD',
                    help='en_ult ref whose history to search (default: HEAD)')
    ap.add_argument('--uhb-ref', default='HEAD',
                    help='hbo_uhb ref whose history to search (default: HEAD)')
    ap.add_argument('--max-commits', type=int, default=500,
                    help='how far back to look in en_ult per book (default: 500)')
    ap.add_argument('--fresh', action='store_true',
                    help=f'search everything again, ignoring {pairs_fnm}')
    args = ap.parse_args()

    searched = {'ult': git(ult_p, 'rev-parse', args.ref).strip(),
                'uhb': git(uhb_p, 'rev-parse', args.uhb_ref).strip(),
                'maxCommits': args.max_commits, 'parser': parser_hash(),
                'combine': combine_hash()}
    before = None if args.fresh else read_pairs(args.output)
    if before is not None and before['searched']['parser'] != searched['parser']:
        print('usfm.py has changed since the last search, so starting afresh')
        before = None
    redo_combined = before is not None and \
        before['searched'].get('combine') != searched['combine']
    if redo_combined:
        print('main.py or the tikkun.io pages have changed since the last '
              'search, so starting afresh on the books they use')

    # Only books the UHB can vouch for; the NT aligns to the Greek instead.
    in_ult = set(git(ult_p, 'ls-tree', '--name-only', searched['ult']).split())
    books = [name for name in
             git(uhb_p, 'ls-tree', '--name-only', searched['uhb']).split()
             if name.endswith('.usfm') and name[:2].isdigit() and name in in_ult]

    args.output.mkdir(parents=True, exist_ok=True)
    records = {}
    workers = max(1, min(8, (os.cpu_count() or 1) - 2))
    # The threads only wait on the pool, which does the parsing for every book.
    with ProcessPoolExecutor(workers) as pool, ThreadPoolExecutor(workers) as threads:
        jobs = {}
        for name in books:
            known = None
            if before is not None and name in before['books'] and \
               not (redo_combined and trial_of(name)):
                known = {'searched': before['searched'],
                         'book': before['books'][name]}
            jobs[name] = threads.submit(search, name, ult_p, uhb_p, searched['ult'],
                                     searched['uhb'], args.max_commits, known, pool)
        for name, job in jobs.items():
            records[name], text = job.result()
            if text is None:
                (args.output / name).unlink(missing_ok=True)
            else:
                (args.output / name).write_text(text)
            moved = known_pair(before, name) not in (None, pair_of(records[name]))
            print(f'{name}  {describe(records[name])}{"  [changed]" if moved else ""}',
                  flush=True)

    # Last, so that an interrupted run doesn't claim to have searched it all.
    (args.output / pairs_fnm).write_text(
        json.dumps({'searched': searched, 'books': records},
                   ensure_ascii=False, indent=2) + '\n')
    write_readme(args.output, records, searched)
    clean = sum(1 for r in records.values() if r['ult'])
    print(f'\n{clean}/{len(books)} books written to {args.output}')
    return 0 if clean == len(books) else 1


def pair_of(record):
    return tuple(record[key] and record[key]['sha'] for key in ('ult', 'uhb'))


def known_pair(before, name):
    if before is None or name not in before['books']:
        return None
    return pair_of(before['books'][name])


if __name__ == '__main__':
    raise SystemExit(main())
