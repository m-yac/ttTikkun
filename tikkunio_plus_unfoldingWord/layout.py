"""Lay out a book which has no standard layout, in the style of the Torah.

Every line is at most as wide as a typical page of the Torah: the median, over
its pages, of the widest line on each. As `ketiv` pages are what set the width
of a page, these are all measured in their font, and without any niqqud.
"""

import json
from functools import cache
from itertools import groupby
from statistics import median

from .miqra import PETUCHA, SETUMA
from .NoIndentEncoder import NoIndent
from .text import heFont, ktiv, text_width, top_level

torah_p = top_level / 'textSources' / 'tikkun.io' / 'src' / 'data' / 'pages' / 'torah'

# These books are shown without any page divisions, so their pages are only for
# loading a part of a book at a time - this is the same as most of the Torah's
LINES_PER_PAGE = 42

# The least space which marks a setuma or petucha, traditionally nine letters.
# The narrowest setuma in the Torah pages is just wider than this.
GAP = text_width(heFont, 'אשר' * 3)
SPACE = text_width(heFont, ' ')

# How bad it is for a line to have extra space next to a setuma compared to
# between its words, and for a petucha to not have enough space after it
GAP_STRETCH = 0.25
NO_PETUCHA = 100


@cache
def page_width():
    """The median width of the pages of the Torah, in ems"""
    widths, page = [], 1
    while (torah_p / f'{page}.json').exists():
        with (torah_p / f'{page}.json').open() as f:
            lines = json.load(f)
        # Any other line is broken up by gaps, so has no width of its own
        widths.append(max(text_width(heFont, ktiv(line['text'][0][0]).strip())
                          for line in lines
                          if len(line['text']) == 1 and len(line['text'][0]) == 1))
        page += 1
    return median(widths)


def word_width(word):
    """The width of a word along with the space after it"""
    written = ('׆ ' if word.nun else '') + word.ktiv
    # A word which is only read takes up no space at all
    return text_width(heFont, written, heFont) + SPACE if written else 0


def break_lines(words, width):
    """Divide a paragraph (i.e. everything up to a petucha) into lines, as
    (start, end, whether it is indented) where the words are `words[start:end]`.

    Of every way to do so, this is the one with the least total badness, which
    is the square of the space left over on each line. A setuma which falls at
    the end of a line leaves a gap there if there's room for one, and otherwise
    the next line is indented instead.
    """
    widths = [ word_width(word) for word in words ]
    # The best way to reach each (start, indented), as (badness, line before)
    best = { (0, False): (0, None) }
    for start in range(len(words)):
        for indented in [False, True]:
            if (start, indented) not in best:
                continue
            so_far, _ = best[start, indented]
            # Discount the space after the last word on the line
            used, has_gap = (GAP if indented else 0) - SPACE, indented
            for end in range(start + 1, len(words) + 1):
                used += widths[end-1]
                room = width - used
                # A word is never wider than a line, but don't get stuck if so
                if room < 0 and end > start + 1:
                    break
                ends_in_setuma = words[end-1].gap == SETUMA
                indent_next = False
                if end == len(words):
                    badness = NO_PETUCHA if room < GAP else 0
                elif ends_in_setuma and room >= GAP:
                    badness = GAP_STRETCH * (room - GAP) ** 2
                else:
                    badness = room ** 2 * (GAP_STRETCH if has_gap else 1)
                    indent_next = ends_in_setuma
                key = (end, indent_next)
                if key not in best or so_far + badness < best[key][0]:
                    best[key] = (so_far + badness, (start, indented))
                if ends_in_setuma:
                    used += GAP - SPACE
                    has_gap = True

    at = min((key for key in best if key[0] == len(words)),
             key=lambda key: best[key][0])
    lines = []
    while best[at][1] is not None:
        start, indented = best[at][1]
        lines.append((start, at[0], indented))
        at = (start, indented)
    return lines[::-1]


def paragraphs(words):
    """The words between each petucha, or the end of a book, and the next"""
    paragraph = []
    for i, word in enumerate(words):
        paragraph.append(word)
        if word.gap == PETUCHA or i + 1 == len(words) or \
           words[i+1].verse[0] != word.verse[0]:
            yield paragraph
            paragraph = []


def part_of(words, starts_line):
    """The strings to give for a run of words of one verse, as tikkun.io would
    separate them: a paseq comes before the next word, if there is one"""
    he = []
    for i, word in enumerate(words):
        before = '' if (starts_line and i == 0) or \
                       (i > 0 and words[i-1].text.endswith('־')) else ' '
        if i > 0 and words[i-1].paseq:
            before = ' ׀ '
        he.append(before + ('׆ ' if word.nun else '') + word.text)
    if words[-1].paseq:
        he[-1] += ' ׀'
    return he


def lay_out(words):
    """Lay out every word of a scroll.

    Returns its pages in the format `main.py` writes, but with no English, its
    verse lookup, and where each word went, as its part and the
    [page, line, part, word] ref to it.
    """
    lines = [ (paragraph[start:end], indented, end == len(paragraph))
              for paragraph in paragraphs(words)
              for start, end, indented in break_lines(paragraph, page_width()) ]
    pages, lookup, places, seen = [], {}, [], {}
    for i, (line, indented, is_last) in enumerate(lines):
        if i % LINES_PER_PAGE == 0:
            pages.append([])
        page, line_num = len(pages), len(pages[-1])

        # Break the line at each setuma, where an empty fragment is a gap
        # at the start or end of the line
        runs = [[]]
        for word in line:
            if len(runs[-1]) > 0 and runs[-1][-1].gap == SETUMA:
                runs.append([])
            runs[-1].append(word)
        verses, fragments, part_num = [], [], 0
        for run_num, run in enumerate(runs):
            fragment = []
            for verse, group in groupby(run, key=lambda word: word.verse):
                group = list(group)
                if verse not in verses:
                    verses.append(verse)
                    book, chapter, num = verse
                    lookup.setdefault(book, {}).setdefault(chapter, {}) \
                          .setdefault(num, NoIndent([])) \
                          .value.append([page, line_num, len(verses) - 1])
                he = part_of(group, run_num == 0 and len(fragment) == 0)
                part = { "he": NoIndent(he), "en": NoIndent([]),
                         "verseIndex": verses.index(verse) }
                places += [ (part, [page, line_num, part_num, j])
                            for j in range(len(group)) ]
                fragment.append(part)
                part_num += 1
            fragments.append(fragment)
        if indented:
            fragments.insert(0, [])
        if line[-1].gap == SETUMA and not is_last and not lines[i+1][1]:
            fragments.append([])

        pages[-1].append({
            "text": [fragments],
            "verses": [ { "book": book, "chapter": chapter, "verse": num,
                          "indexOfFirstWord": seen.get((book, chapter, num), 0) }
                        for book, chapter, num in verses ],
            "isPetucha": is_last,
        })
        big = [ { "word": j, "consonant": consonant }
                for j, word in enumerate(line) for consonant in word.big ]
        if big:
            pages[-1][-1]["bigLetters"] = NoIndent(big)
        for word in line:
            seen[word.verse] = seen.get(word.verse, 0) + 1
    return pages, lookup, places
