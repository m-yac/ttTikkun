"""Read the standard layout of the Torah and Esther, which is from tikkun.io.

Only where each line and gap is comes from there. The words themselves are from
MAM (see `miqra.py`), as in every other scroll, so all we do with the tikkun.io
text is find which of our words each of its lines begins with.
"""

import json
from functools import cache

from .match_words import match
from .text import ktiv, split_words, top_level

pages_p = top_level / 'textSources' / 'tikkun.io' / 'src' / 'data' / 'pages'


@cache
def raw_pages(scroll):
    """The lines of each page of a scroll, exactly as tikkun.io has them"""
    pages = []
    while (path := pages_p / scroll / f'{len(pages)+1}.json').exists():
        with path.open() as f:
            pages.append(json.load(f))
    return pages


def read_lines(scroll, words):
    """The pages of a scroll, each as a list of `(columns, whether it ends in a
    petucha)` for each line, where each column is a list of runs of `words`"""
    # The words of each fragment, in order
    theirs = [ [ word for word in map(str.strip, map(ktiv, split_words(fragment)))
                 if word.strip('׆ ') ]
               for lines in raw_pages(scroll) for line in lines
               for column in line['text'] for fragment in column ]
    matched = match([ (word.ktiv, word.kri) for word in words ],
                    [ word for fragment in theirs for word in fragment ])

    # Where each fragment starts in `words`, and then where the last one ends
    starts, at = [], 0
    for fragment in theirs:
        starts.append(matched[at][0] if fragment and matched[at] else None)
        if fragment and starts[-1] is None:
            raise Exception(f'{scroll}: MAM has nothing for {fragment}')
        at += len(fragment)
    starts.append(len(words))
    # An empty fragment starts where the next one does
    for i in reversed(range(len(theirs))):
        if starts[i] is None:
            starts[i] = starts[i+1]
        elif starts[i] >= starts[i+1]:
            raise Exception(f'{scroll}: MAM does not divide {theirs[i]} from what '
                            f'comes after it')
    if starts[0] != 0:
        raise Exception(f'{scroll}: tikkun.io is missing {words[0].text}')

    runs = iter([ words[start:end] for start, end in zip(starts, starts[1:]) ])
    pages, last_verse = [], None
    for page, lines in enumerate(raw_pages(scroll), 1):
        pages.append([])
        for line_num, line in enumerate(lines, 1):
            columns = [ [ next(runs) for _ in column ] for column in line['text'] ]
            pages[-1].append((columns, line['isPetucha']))

            # Both must agree on which verses start on this line
            verses = []
            for word in (word for column in columns for run in column for word in run):
                if word.verse != last_verse:
                    verses.append(word.verse)
                last_verse = word.verse
            expected = [ (verse['book'], verse['chapter'], verse['verse'])
                         for verse in line['verses'] ]
            if verses != expected:
                raise Exception(f'{scroll} page {page} line {line_num}: tikkun.io '
                                f'has {expected} start here, but MAM has {verses}')
    return pages
