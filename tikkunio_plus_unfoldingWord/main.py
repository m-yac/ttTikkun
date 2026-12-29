"""Combine the text of MAM, the layout of tikkun.io, and the translation of
unfoldingWord into `src/data`, which is everything the site shows, and describe its special layouts in
`SPECIAL_LAYOUTS.md`.
"""

import argparse
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
import json
import os
from pathlib import Path

from . import aliyot, laid_out
from .constants import data_p, top_level
from .describe_layouts import document
from .layout import page_width
from .NoIndentEncoder import NoIndent, NoIndentEncoder
from .scrolls import all_scrolls, other_books
from .text import enFont, heFont, ktiv, text_width

# The entries of each verse of the translation of each scroll, filled in by main()
ult_data = {}


def en_prefixes(words):
    """Width of the first k of `words`, set with spaces between them, for every
    k -- the width at each position the English could be broken at."""
    space = text_width(enFont, ' ')
    prefixes = [0]
    for k, word in enumerate(words):
        prefixes.append(prefixes[-1] + (space if k > 0 else 0) +
                        text_width(enFont, word, fallback=heFont))
    return prefixes

def break_at(prefixes, lo, hi, candidates, he_before, he_after):
    """Whichever of `candidates` splits the English spanning [lo, hi] closest to
    the proportions of the Hebrew width on either side of the break."""
    if he_before + he_after <= 0:
        return candidates[0]
    target = prefixes[lo] + (prefixes[hi] - prefixes[lo]) * \
             he_before / (he_before + he_after)
    return min(candidates, key=lambda k: abs(prefixes[k] - target))

def array_like(items):
    """A list as an object keyed by index, which reads far better than a bare
    array once the values are as big as a line is: what would be an anonymous
    `{` in a page of them is `"23": {` instead."""
    return { "length": len(items), **{ str(i): item
                                       for i, item in enumerate(items) } }

def num_lines(pages):
    """How many lines a page of this scroll normally has, and which pages have
    some other number."""
    counts = [ len(lines) for lines in pages ]
    standard = Counter(counts).most_common(1)[0][0]
    return standard, { str(i): n for i, n in enumerate(counts, 1)
                       if n != standard }

def frag_sequence(frags):
    """The fragments a verse's Hebrew lands in, in reading order, and which of
    them each of the verse's words belongs to."""
    order, at = [], {}
    for i in sorted(frags):
        if len(order) == 0 or order[-1][1] != frags[i][1]:
            order.append(frags[i])
        at[i] = len(order) - 1
    return order, at

def verse_breaks(entries, at, num_frags, he_widths, prefixes, starts):
    """Where to break a verse's English, once per boundary between the fragments
    its Hebrew lands in.

    Everything before a break is written to the fragment on its near side, so the
    breaks are what keep the English in order: they only ever move forwards, and
    each fragment ends up with one run of it.

    Where the alignments either side of a boundary don't overlap, the break goes
    between them and nothing is broken at all. They overlap when the English
    doubles back over the boundary -- ULT word order is its own, and Esther 9:1
    reaches back over a line break for "in month 12" -- and then every alignment
    from the first that reaches across to the last is contested, and the break
    falls within that run, wherever the Hebrew's own width says.

    Within the run the break goes between two alignments if it can, which leaves
    each of them whole. Only a run of one -- an alignment straddling the boundary
    by itself, with no seam to use -- is broken through, and only if it has the
    words to spare: a single word can't be, and just goes to the wider side.
    """
    breaks = []
    for b in range(0, num_frags - 1):
        # Alignments reaching back to this boundary's near side, and forward to
        # its far side. Ones doing both straddle it.
        near = [ j for j, e in enumerate(entries) if any(at[i] <= b for i in e["he"]) ]
        far  = [ j for j, e in enumerate(entries) if any(at[i] >  b for i in e["he"]) ]

        if len(far) == 0:
            p = starts[-1]
        elif len(near) == 0 or far[0] > near[-1]:
            # Nothing contested. An alignment to no Hebrew at all has no side of
            # its own, so it rides along with the one before it.
            p = starts[near[-1]+1] if len(near) > 0 else 0
        else:
            lo, hi = starts[far[0]], starts[near[-1]+1]
            he = { i: he_widths[i]
                   for j in range(far[0], near[-1]+1) for i in entries[j]["he"] }
            seams = [ starts[j] for j in range(far[0]+1, near[-1]+1)
                      if lo <= starts[j] <= hi ]
            p = break_at(prefixes, lo, hi,
                         seams or list(range(lo+1, hi)) or [lo, hi],
                         sum(w for i, w in he.items() if at[i] <= b),
                         sum(w for i, w in he.items() if at[i] >  b))

        breaks.append(max(p, breaks[-1] if len(breaks) > 0 else 0))
    return breaks

def ult_by_verse(entries, refs, frags):
    """Write a verse's translation into the fragments its Hebrew lands in, given
    the ref to each word of that Hebrew, and the fragment which holds it."""
    if len(frags) == 0:
        return

    order, at = frag_sequence(frags)

    # The verse's English as one run of words, and where each alignment's own
    # words sit in it -- what the breaks are measured and cut against.
    words = [ entry["en"].split() for entry in entries ]
    starts = [0]
    for w in words:
        starts.append(starts[-1] + len(w))
    prefixes = en_prefixes([ word for w in words for word in w ])

    he_widths = { i: text_width(heFont, ktiv(frags[i][0]["he"].value[refs[i][3]]))
                  for i in refs }
    bounds = [0] + verse_breaks(entries, at, len(order), he_widths,
                                prefixes, starts) + [starts[-1]]

    # Only now is each alignment divided between the segments of its words, so that how
    # the lines break has nothing to do with it. From here, these stand in for the
    # alignments themselves.
    parts = [ part for entry in entries for part in entry["parts"] ]
    words = [ part["en"].split() for part in parts ]
    starts = [0]
    for w in words:
        starts.append(starts[-1] + len(w))

    def ref(entry, i, f):
        """How to refer to a word from the fragment `f`: just its number if it's in that
        fragment, and otherwise its full [page, line, fragment, word] ref. If only one
        segment of the word is meant, that comes last."""
        segment = [entry["segments"][i]] if i in entry["segments"] else []
        if at[i] != f:
            return [*refs[i], *segment]
        return [refs[i][3], *segment] if segment else refs[i][3]

    for j, entry in enumerate(parts):
        # The fragments this alignment's own words fall between. Usually one, and
        # then nothing of it is broken; more than one only where a break landed
        # inside it. An alignment to no Hebrew has no words to place, so it rides
        # along in whichever fragment its position falls in.
        pieces = [ (f, ' '.join(words[j][max(starts[j], bounds[f]) - starts[j]:
                                        min(starts[j+1], bounds[f+1]) - starts[j]]))
                   for f in range(0, len(order))
                   if min(starts[j+1], bounds[f+1]) > max(starts[j], bounds[f])
                   or (len(words[j]) == 0 and bounds[f] <= starts[j] < bounds[f+1]) ]
        if len(pieces) == 0:
            pieces = [ (len(order)-1, entry["en"]) ]

        # If its Hebrew is all in one fragment, then even if its English is broken, there
        # is nothing to continue: each piece can refer to all of it
        in_one = len({ at[i] for i in entry["he"] }) == 1
        for p, (f, text) in enumerate(pieces):
            if len(pieces) == 1 or in_one:
                he = [ ref(entry, i, f) for i in entry["he"] ]
            else:
                # An empty ref stands in for the neighbouring piece: one leading
                # means this continues the fragment before, one trailing means it
                # continues into the fragment after. Words of a broken alignment
                # that no piece of it reached stay with its first piece.
                he = [ ref(entry, i, f) for i in entry["he"] if at[i] == f ] + \
                     ([ ref(entry, i, f) for i in entry["he"]
                        if at[i] not in [ g for g, _ in pieces ] ] if p == 0 else [])
                he = ([[]] if p > 0 else []) + he + \
                     ([[]] if p < len(pieces)-1 else [])
            # A footnote hangs off the end of what it annotates, so a broken
            # alignment carries its notes on its last piece. Only a piece that
            # has any writes a third element at all.
            notes = entry["footnotes"] if p == len(pieces)-1 else []
            order[f][0]["en"].value.append([text, he] + ([notes] if notes else []))


def save(scroll, built, dst):
    """Write the pages and verses of a scroll, returning its entry in `books.json`"""
    pages_p = dst / 'pages' / scroll
    pages_p.mkdir(parents=True, exist_ok=True)
    for i, lines in enumerate(built.pages, 1):
        with (pages_p / f'{i}.json').open('w') as f:
            json.dump(array_like(lines), f,
                      ensure_ascii=False, indent=2, cls=NoIndentEncoder)
    # Our own layouts can change length, which would leave behind old pages
    for page in pages_p.glob('*.json'):
        if page.stem.isdigit() and int(page.stem) > len(built.pages):
            page.unlink()

    verses_p = dst / 'verses'
    verses_p.mkdir(parents=True, exist_ok=True)
    with (verses_p / f'{scroll}.json').open('w') as f:
        json.dump(built.lookup, f,
                  ensure_ascii=False, indent=2, cls=NoIndentEncoder)

    standard, variants = num_lines(built.pages)
    book = { "pageCount": len(built.pages),
             "standardNumLines": standard,
             "variantNumLines": variants,
             "pageWidth": page_width() if scroll in other_books else None,
             **({ "fixedWidthPages": [ NoIndent(pages) for pages in
                                       built.fixed_widths ] }
                if built.fixed_widths else {}),
             **aliyot.lookups(scroll) }
    return book


def build_and_save(scroll, dst):
    """Do everything for one scroll, returning its translation, its entry in
    `books.json`, what to say about its special layouts, and anything to note about it. Nothing here depends on any other scroll, so main() runs
    these in parallel."""
    built = laid_out.build(scroll)
    for n, entries in enumerate(built.ult):
        ult_by_verse(entries, built.refs[n], built.frags[n])
    book = save(scroll, built, dst)
    return built.ult, book, built.layouts, built.notes


def main(dst=data_p):
    print(f"Laying out every scroll, translating it, and saving it to {dst}...")
    books, layouts = {}, []
    workers = max(1, min(6, (os.cpu_count() or 1) - 2))
    with ProcessPoolExecutor(workers) as pool:
        jobs = { scroll: pool.submit(build_and_save, scroll, dst)
                 for scroll in all_scrolls }
        for scroll, job in jobs.items():
            ult_data[scroll], books[scroll], in_scroll, notes = job.result()
            layouts += in_scroll
            for note in notes:
                print(f"  {note}")
    # Everything the site needs about every book at once, so the verses, which
    # are far bigger, are separate
    with (dst / 'books.json').open('w') as f:
        json.dump(books, f, ensure_ascii=False, indent=2, cls=NoIndentEncoder)
    # This is for people to read, not the site, so goes with the README
    layouts_p = top_level if dst == data_p else dst
    (layouts_p / 'SPECIAL_LAYOUTS.md').write_text(document(layouts))


def cli():
    ap = argparse.ArgumentParser(
        description="Combine MAM, the tikkun.io layout, and the unfoldingWord text.")
    ap.add_argument('output', type=Path, nargs='?', default=data_p,
                    help=f'directory to write (default: {data_p.name}/)')
    main(ap.parse_args().output)

if __name__ == "__main__":
    cli()
