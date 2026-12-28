"""That a search picking up from an earlier one finds what a full one would."""

import subprocess

import pytest

from tikkunio_plus_unfoldingWord import main as combine, pull_clean_ult
from tikkunio_plus_unfoldingWord.pull_clean_ult import git, search

# Not one `combine` uses, so that made-up texts needn't combine with tikkun.io.
BOOK = '08-RUT.usfm'


def ult(word, en='word'):
    return ('\\c 1\n\\v 1 \\zaln-s |x-occurrence="1" x-occurrences="1" '
            f'x-content="{word}"\\*\\w {en}|x-occurrence="1"\\w*\\zaln-e\\*\n')


def uhb(word, lemma=''):
    return f'\\c 1\n\\v 1 \\w {word}|lemma="{lemma}"\\w*\n'


@pytest.fixture
def repos(tmp_path):
    made = []
    for name in ['ult', 'uhb']:
        repo = tmp_path / name
        repo.mkdir()
        git(repo, 'init', '-q')
        made.append(repo)
    return made


def commit(repo, text):
    (repo / BOOK).write_text(text)
    git(repo, 'add', BOOK)
    git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com',
        '-c', 'commit.gpgsign=false', 'commit', '-qm', 'edit')
    return git(repo, 'rev-parse', 'HEAD').strip()


def run(repos, known=None):
    """Search, returning the pair found and what to pass as `known` next."""
    record, text = search(BOOK, *repos, 'HEAD', 'HEAD', 500, known)
    searched = {key: git(repo, 'rev-parse', 'HEAD').strip()
                for key, repo in zip(['ult', 'uhb'], repos)}
    pair = pull_clean_ult.pair_of(record)
    if text is not None:
        assert text == git(repos[0], 'show', f'{pair[0]}:{BOOK}')
    return pair, {'searched': {**searched, 'maxCommits': 500}, 'book': record}


def test_pairs_with_an_older_uhb(repos):
    a = commit(repos[0], ult('א'))
    h = commit(repos[1], uhb('א'))
    commit(repos[1], uhb('ב'))
    assert run(repos)[0] == (a, h)


def test_prefers_the_newest_ult_then_the_newest_uhb(repos):
    commit(repos[0], ult('א'))
    b = commit(repos[0], ult('ב'))
    commit(repos[1], uhb('ב'))
    h = commit(repos[1], uhb('ב', lemma='x'))
    commit(repos[1], uhb('א'))
    assert run(repos)[0] == (b, h)


def test_resuming_agrees_with_a_full_search(repos):
    """Through each way the histories can move, including nothing moving."""
    commit(repos[0], ult('א'))
    commit(repos[1], uhb('א'))
    known = None
    for repo, text in [(0, ult('ב')),             # broken: keeps the old pair
                       (0, ult('ג')),             # broken again
                       (1, uhb('א', lemma='x')),  # same pair, newer Hebrew
                       (1, uhb('ב')),             # fixes a passed-over ULT
                       (0, ult('א', en='other')), # new ULT for the old Hebrew
                       (0, '\\c 1\n\\v 1 \\zz ' + ult('א')),  # bad markup
                       (1, uhb('ג'))]:
        _, known = run(repos, known)
        commit(repos[repo], text)
        resumed, after = run(repos, known)
        full, fresh = run(repos)
        assert resumed == full
        assert after == fresh
        assert run(repos, after) == (resumed, after)


def test_resuming_with_nothing_known_to_match(repos):
    a = commit(repos[0], ult('א'))
    commit(repos[1], uhb('ב'))
    pair, known = run(repos)
    assert pair == (None, None)
    h = commit(repos[1], uhb('א'))
    assert run(repos, known)[0] == (a, h)


def test_resuming_tries_nothing_already_tried(repos, monkeypatch):
    commit(repos[0], ult('א'))
    commit(repos[1], uhb('א'))
    commit(repos[0], ult('ב'))
    pair, known = run(repos)

    def fail(*_):
        raise AssertionError('parsed a revision already searched')
    monkeypatch.setattr(pull_clean_ult, 'parse_ult', fail)
    assert run(repos, known)[0] == pair


def test_survives_the_searched_commits_vanishing(repos):
    a = commit(repos[0], ult('א'))
    h = commit(repos[1], uhb('א'))
    _, known = run(repos)
    known['searched']['ult'] = '0' * 40
    with pytest.raises(subprocess.CalledProcessError):
        git(repos[0], 'log', '0' * 40)
    assert run(repos, known)[0] == (a, h)


def test_new_hebrew_with_old_words_retries_nothing(repos, monkeypatch):
    commit(repos[0], ult('א'))
    commit(repos[1], uhb('א'))
    commit(repos[0], ult('ב'))
    commit(repos[0], ult('ג'))
    _, known = run(repos)
    commit(repos[1], uhb('א', lemma='x'))
    expected, tried = run(repos)[0], []
    newest_match = pull_clean_ult.newest_match

    def spy(*args):
        tried.append(args[3])
        return newest_match(*args)
    monkeypatch.setattr(pull_clean_ult, 'newest_match', spy)
    assert run(repos, known)[0] == expected
    assert tried == [expected[0]]


def test_passes_over_pairs_combine_would_fail_on(repos, monkeypatch):
    a = commit(repos[0], ult('א'))
    h = commit(repos[1], uhb('א'))
    commit(repos[0], ult('ב'))
    commit(repos[1], uhb('ב'))
    monkeypatch.setattr(pull_clean_ult, 'trial_of', lambda path:
        lambda _, uhb_text: 'combine: no' if 'ב' in uhb_text else None)
    pair, known = run(repos)
    assert pair == (a, h)
    assert known['book']['problem'] == 'combine: no'


@pytest.fixture(scope='module')
def esther():
    fnm = '17-EST'
    return (fnm, (combine.ult_p / f'{fnm}.usfm').read_text(),
            pull_clean_ult.paired_uhb(f'{fnm}.usfm'))


def test_every_pair_in_use_combines():
    for fnms in combine.ult_fnms.values():
        for fnm in fnms:
            assert combine.trial(fnm, (combine.ult_p / f'{fnm}.usfm').read_text(),
                                 pull_clean_ult.paired_uhb(f'{fnm}.usfm')) is None


def test_trial_leaves_a_run_alone(esther):
    before = {name: getattr(combine, name) for name in combine.fresh_state}
    sizes = {name: repr(value)[:1000] for name, value in before.items()}
    combine.trial(*esther)
    for name, value in before.items():
        assert getattr(combine, name) is value
        assert repr(value)[:1000] == sizes[name]


@pytest.mark.parametrize('spoil', [
    # A word tikkun.io doesn't have, one it does gone missing, and extra verses.
    lambda s: s.replace('\\w ', '\\w אבגדהוז|x=""\\w*\n\\w ', 1),
    lambda s: s[:s.index('\\w ')] + s[s.index('\\w*')+3:],
    lambda s: s + '\n\\v 99 \\w א|x=""\\w*\n',
])
def test_trial_rejects_hebrew_unlike_tikkun_io(esther, spoil):
    fnm, ult_text, uhb_text = esther
    assert combine.trial(fnm, ult_text, spoil(uhb_text)) is not None
