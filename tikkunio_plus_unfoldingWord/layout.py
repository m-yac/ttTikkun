"""Lay out the words of a scroll, as pages of lines.

The lines of the Torah and Esther are read by `tikkun_io.py`. No other book has a
standard layout, so these are laid out here in the style of the Torah, where every
line is at most as wide as a typical page of it: the median, over its pages, of
the widest line on each. As `ketiv` pages are what set the width of a page, these
are all measured in their font, and without any niqqud.

The exceptions are the passages in `special_layouts.py`, which say what goes on each
of their own lines.
"""

from dataclasses import dataclass
from functools import cache
from itertools import groupby
from statistics import median

from .miqra import DEC_TROPES, PETUCHA, SETUMA, Word
from .NoIndentEncoder import NoIndent
from .text import heFont, ktiv, text_width
from .tikkun_io import raw_pages

# These books are shown without any page divisions, so their pages are only for
# loading a part of a book at a time - this is the same as most of the Torah's
LINES_PER_PAGE = 42

# How many lines are left empty between two books, as in the Torah
LINES_BETWEEN_BOOKS = 5

# The least space which marks a setuma or petucha, traditionally nine letters.
# The narrowest setuma in the Torah pages is just wider than this.
GAP = text_width(heFont, 'אשר' * 3)
SPACE = text_width(heFont, ' ')

# How bad it is for a line to have extra space next to a setuma compared to
# between its words, and for a petucha to not have enough space after it
GAP_STRETCH = 0.25
NO_PETUCHA = 100


@dataclass
class Line:
    # The words of each fragment of each column, where a fragment is a run with
    # no gap in it, and so is empty if there's a gap at the start or end
    columns: list[list[list[Word]]]
    # Whether the rest of the line is left empty
    is_petucha: bool

    @property
    def words(self):
        return [ word for column in self.columns for fragment in column
                 for word in fragment ]


@cache
def page_width():
    """The median width of the pages of the Torah, in ems"""
    # Any other line is broken up by gaps, so has no width of its own
    widths = [ max(text_width(heFont, ktiv(line['text'][0][0]).strip())
                   for line in lines
                   if len(line['text']) == 1 and len(line['text'][0]) == 1)
               for lines in raw_pages('torah') ]
    return median(widths)


def word_width(word):
    """The width of a word along with the space after it"""
    written = ('׆ ' if word.nun else '') + word.ktiv
    # A word which is only read takes up no space at all
    return text_width(heFont, written, heFont) + SPACE if written else 0


def break_lines(words, width, fill_last=False):
    """Divide a paragraph (i.e. everything up to a petucha) into lines, as
    (start, end, whether it is indented) where the words are `words[start:end]`.

    Of every way to do so, this is the one with the least total badness, which
    is the square of the space left over on each line. A setuma which falls at
    the end of a line leaves a gap there if there's room for one, and otherwise
    the next line is indented instead.

    The last line is left with enough space for a petucha, or if `fill_last`, is
    filled like any other.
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
                if end == len(words) and not fill_last:
                    badness = NO_PETUCHA if room < GAP else 0
                elif ends_in_setuma and room >= GAP and end < len(words):
                    badness = GAP_STRETCH * (room - GAP) ** 2
                else:
                    badness = room ** 2 * (GAP_STRETCH if has_gap else 1)
                    indent_next = ends_in_setuma and end < len(words)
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


def paragraph_lines(paragraph, fill_last):
    """The lines of a paragraph, where `fill_last` is as in `break_lines`"""
    breaks = break_lines(paragraph, page_width(), fill_last)
    lines = []
    for i, (start, end, indented) in enumerate(breaks):
        # Break the line at each setuma
        fragments = [[]]
        for word in paragraph[start:end]:
            if len(fragments[-1]) > 0 and fragments[-1][-1].gap == SETUMA:
                fragments.append([])
            fragments[-1].append(word)
        if indented:
            fragments.insert(0, [])
        is_last = i + 1 == len(breaks)
        if paragraph[end-1].gap == SETUMA and not is_last and not breaks[i+1][2]:
            fragments.append([])
        lines.append(Line([fragments], is_last and not fill_last))
    return lines


def text_lines(words, before_special=False):
    """The lines of some text with no special layout. If something which has one
    comes next, there's only space left before it if there's a petucha there."""
    lines, laid_out = [], 0
    for paragraph in paragraphs(words):
        laid_out += len(paragraph)
        fill_last = before_special and laid_out == len(words) and \
                    paragraph[-1].gap != PETUCHA
        lines += paragraph_lines(paragraph, fill_last)
    return lines


def empty_line():
    return Line([[[]]], False)


def own_lines(words, specials=()):
    """The pages of lines of a scroll which has no standard layout, given each
    `SpecialLayout` in it, in order. As around the songs of the Torah, a petucha
    next to a row of one of these leaves a whole line empty, except before the first
    row if it has no `space_before`."""
    # Along with the lines, the index of any which has to start a new page, and
    # whether that page is a special layout's own, and so can be any length
    lines, page_starts, at = [], {}, 0
    for special in specials:
        start, rows = special.find(words)
        lines += text_lines(words[at:start], before_special=True)
        if special.own_page or special.page_width:
            first = len(lines)
            while first > 0 and any(word.verse == special.first
                                    for word in lines[first-1].words):
                first -= 1
            page_starts[first] = special.own_page
        if special.space_before and start > 0 and words[start-1].gap == PETUCHA:
            lines.append(empty_line())
        at = start
        for row in rows:
            # With nothing to push to the end of the line, the rest of it is empty
            line = Line(row, sum(map(len, row)) == 1)
            lines.append(line)
            at += len(line.words)
            if line.words[-1].gap == PETUCHA:
                lines.append(empty_line())
        if special.own_page or special.page_width:
            page_starts[len(lines)] = False
    lines += text_lines(words[at:])

    pages, book, any_length = [[]], words[0].verse[0], False
    for i, line in enumerate(lines):
        if i in page_starts:
            any_length = page_starts[i]
            if pages[-1]:
                pages.append([])
        added = [line]
        if line.words and line.words[0].verse[0] != book:
            book = line.words[0].verse[0]
            added = [ empty_line() for _ in range(LINES_BETWEEN_BOOKS) ] + added
        for line in added:
            if len(pages[-1]) == LINES_PER_PAGE and not any_length:
                pages.append([])
            pages[-1].append(line)
    return pages


def fixed_width_pages(pages, specials=()):
    """The first and last page, and the width, of each `SpecialLayout` with a
    `page_width`, given the pages from `own_lines`"""
    found = []
    for special in specials:
        if special.page_width:
            inside = [ i for i, page in enumerate(pages, 1)
                       if any(special.first <= word.verse <= special.last
                              for line in page for word in line.words) ]
            found.append({ "first": inside[0], "last": inside[-1],
                           "width": special.page_width })
    return found


def part_of(words, starts_fragment):
    """The strings to give for a run of words of one verse, as tikkun.io would
    separate them: a paseq comes before the next word, if there is one"""
    he = []
    for i, word in enumerate(words):
        before = '' if (starts_fragment and i == 0) or \
                       (i > 0 and words[i-1].text.endswith('־')) else ' '
        if i > 0 and words[i-1].line:
            before = ' ׀ '
        he.append(before + ('׆ ' if word.nun else '') + word.text)
    if words[-1].line:
        he[-1] += ' ׀'
    return he


def special_marks(words):
    """Everything about how the words of a line are written which isn't in their
    text, as the keys to add to the line"""
    letters = [ { "word": i, "consonant": consonant, "type": how }
                for i, word in enumerate(words)
                for consonant, how in word.letters ]
    marks = [ { "word": i, "type": how } for i, word in enumerate(words)
              for how, is_so in [("paseq", word.paseq),
                                 ("remote-legarmeh", word.remote_legarmeh),
                                 ("early-silluq", word.early_silluq),
                                 ("implied-maqaf", word.implied_maqaf)] if is_so ]
    return { **({ "specialLetters": NoIndent(letters) } if letters else {}),
             **({ "specialMarks": NoIndent(marks) } if marks else {}) }


def decTrope(line):
    """Each word of a line which has two sets of accents, with only each set, as
    the key to add to the line. A line or space before a word depends on the word
    before it, so this may include a word with only one set of accents."""
    entries, at = [], 0
    for column in line.columns:
        for words in column:
            groups = [ list(group) for _, group in
                       groupby(words, key=lambda word: word.verse) ]
            for i, group in enumerate(groups):
                both = part_of(group, i == 0)
                only = { name: part_of([ word.decTropes.get(name, word)
                                         for word in group ], i == 0)
                         for name in DEC_TROPES }
                entries += [ { "word": at + j,
                               **{ name: he[j] for name, he in only.items() } }
                             for j in range(len(group))
                             if any(he[j] != both[j] for he in only.values()) ]
                at += len(group)
    return { "decTrope": [ NoIndent(entry) for entry in entries ] } \
           if entries else {}


def write_pages(pages):
    """Given the lines of each page of a scroll, returns its pages in the format
    `main.py` writes, but with no English, its verse lookup, and where each word
    went, as its part and the [page, line, part, word] ref to it.
    """
    written, lookup, places, seen = [], {}, [], {}
    for page, lines in enumerate(pages, 1):
        written.append([])
        for line_num, line in enumerate(lines):
            verses, columns, part_num = [], [], 0
            for column in line.columns:
                columns.append([])
                for words in column:
                    fragment = []
                    for verse, group in groupby(words, key=lambda word: word.verse):
                        group = list(group)
                        if verse not in verses:
                            verses.append(verse)
                            book, chapter, num = verse
                            lookup.setdefault(book, {}).setdefault(chapter, {}) \
                                  .setdefault(num, NoIndent([])) \
                                  .value.append([page, line_num, len(verses) - 1])
                        part = { "he": NoIndent(part_of(group, len(fragment) == 0)),
                                 "en": NoIndent([]),
                                 "verseIndex": verses.index(verse) }
                        places += [ (part, [page, line_num, part_num, j])
                                    for j in range(len(group)) ]
                        fragment.append(part)
                        part_num += 1
                    columns[-1].append(fragment)

            written[-1].append({
                "text": columns,
                "verses": [ { "book": book, "chapter": chapter, "verse": num,
                              "indexOfFirstWord": seen.get((book, chapter, num), 0) }
                            for book, chapter, num in verses ],
                "isPetucha": line.is_petucha,
                **special_marks(line.words),
                **decTrope(line),
            })
            for word in line.words:
                seen[word.verse] = seen.get(word.verse, 0) + 1
    return written, lookup, places
