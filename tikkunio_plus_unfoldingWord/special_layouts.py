"""The passages which are traditionally written in some special layout, like songs,
for each scroll laid out by `layout.py`. (Those of the Torah and Esther are already
part of what we read from tikkun.io.)

Each of these is where a passage is, and a rule for dividing its words into rows,
where any rule may be shared by several passages. To add one, add it to
`special_layouts`, along with a new rule if none of these fit.
"""

from collections.abc import Callable
from dataclasses import dataclass, field, replace
from itertools import groupby
import re

from .layout import SPACE, word_width
from .miqra import PETUCHA, SETUMA, Word

# The words of each fragment of each column of a line, as in `layout.Line`
Row = list[list[list[Word]]]


@dataclass
class Passage:
    # The first and last verses the rows are made from, each as its book, chapter,
    # and verse
    first: tuple[int, int, int]
    last: tuple[int, int, int]
    # What `SPECIAL_LAYOUTS.md` says about it (see `describe_layouts.py`): its name,
    # its layout, and anything to say about how that differs from MAM's
    title: str
    about: str
    differences: str | None = field(default=None, kw_only=True)
    # Where neither MAM nor tikkun.io says where every row ends, how we decided this
    row_ends: str | None = field(default=None, kw_only=True)
    # Where MAM doesn't mark the end of every row, the columns of each of its rows which
    # differ from ours, by the index of that row
    mam_rows: dict[int, list[str]] | None = field(default=None, kw_only=True)
    # Whether MAM has no special layout here at all, only running text with gaps
    not_in_mam: bool = field(default=False, kw_only=True)
    # Whether every row differs from MAM's, in which case `differences` says how, as
    # there would be no use in listing them all
    all_differ: bool = field(default=False, kw_only=True)
    # How the gaps MAM has tags for relate to our rows, if they aren't the gaps within
    # our rows
    tags: str | None = field(default=None, kw_only=True)


@dataclass
class SpecialLayout(Passage):
    # Divides the words of these verses into rows. This may leave out some words at
    # the end, which are then laid out as usual, starting on a new line.
    rows: Callable[[list[Word]], list[Row]]
    # Whether this is all on one page, however long, with nothing else on it. This is
    # for one whose rows may be wider than the lines around it, since the site sizes
    # each page by itself. If the rows start partway through the first verse, the page
    # starts with the line which has the start of that verse.
    own_page: bool = False
    # The width of its pages in ems, if not the usual one. These can be any number of
    # pages, with nothing else on them. The site squeezes any row wider than this to
    # fit, so that they're all equally wide.
    page_width: float | None = None
    # Whether a petucha before the first row leaves a whole line empty, as for a song.
    # This is not for a list which is part of the text around it. (One after any row
    # always does, as otherwise nothing would show that it's there.)
    space_before: bool = True
    # Where the first row starts, if not at the start of the first verse, as a number
    # of words after it, or before it if negative
    offset: int = 0
    # How many words at the end of the last verse aren't part of the rows
    leave_out: int = 0
    # The verses where MAM's tag for the only gap within the verse is one word too early
    late_gaps: list[tuple[int, int, int]] = field(default_factory=list)
    # The verses whose only zaqef is treated as a gap, though there isn't one there
    gaps_at_zaqef: list[tuple[int, int, int]] = field(default_factory=list)
    # The same, but for the verses whose only tevir is treated as a gap
    gaps_at_tevir: list[tuple[int, int, int]] = field(default_factory=list)
    # The titles at the start of verses, without niqqud, which end a row though MAM
    # doesn't end one there
    titles: dict[tuple[int, int, int], str] = field(default_factory=dict)

    def find(self, words):
        """Where this starts in the words of its scroll, and its rows"""
        inside = [ i for i, word in enumerate(words)
                   if self.first <= word.verse <= self.last ]
        if len(inside) == 0:
            raise Exception(f'there is nothing from {self.first} to {self.last}')
        start = inside[0] + self.offset
        words = words[start:inside[-1]+1-self.leave_out]
        for verse in self.late_gaps:
            # A gap after the last word of the verse isn't within it
            [i] = [ i for i, (word, after) in enumerate(zip(words, words[1:]))
                    if word.verse == after.verse == verse and word.gap is not None ]
            # These are copies, so that this can be called again on the same words
            words[i:i+2] = [ replace(words[i], gap=None),
                             replace(words[i+1], gap=words[i].gap) ]
        for verses, accents in [(self.gaps_at_zaqef, '\u0594\u0595'),
                                (self.gaps_at_tevir, '\u059b')]:
            for verse in verses:
                [i] = [ i for i, word in enumerate(words) if word.verse == verse and
                        re.search(f'[{accents}]', word.text) ]
                words[i] = replace(words[i], gap=SETUMA)
        for verse, title in self.titles.items():
            i = next(i for i, word in enumerate(words) if word.verse == verse)
            end = i + len(title.split())
            if [ word.ktiv for word in words[i:end] ] != title.split():
                raise Exception(f'{verse} does not start with {title!r}')
            words[end-1] = replace(words[end-1], ends_stich=True, ends_row=True)
        return start, self.rows(words)


# =======
#  Rules
# =======

def one_word_after_each_gap(words):
    """Rows which each have one gap, with a single word after it. As the words on
    either side of a gap are pushed to the edges of the page, this makes a column of
    single words at the ends of the lines. Whatever comes after the last such row is left out."""
    rows, start = [], 0
    # A gap after the very last word has nothing to go on the other side of it
    for i, word in enumerate(words[:-1]):
        if word.gap is not None and i >= start:
            rows.append([[words[start:i+1], [words[i+1]]]])
            start = i + 2
    return rows


# The second words of the numbers from 11 to 19, and from 21 to 29
SECOND_OF_NUMBER = {'עשר', 'ועשרים'}


def number_after_each_gap(words):
    """The rows of `one_word_after_each_gap`, but where a number of two words after a
    gap is kept together"""
    rows, start = [], 0
    for i, word in enumerate(words[:-1]):
        if word.gap is not None and i >= start:
            end = i + 2
            if end < len(words) and words[end].ktiv in SECOND_OF_NUMBER:
                end += 1
            rows.append([[words[start:i+1], words[i+1:end]]])
            start = end
    return rows


def ends_entry(word):
    """Whether an entry of a list of names ends with this word: at a gap, or at an
    etnahta or the end of a verse, where there may be no gap between two entries"""
    return word.gap is not None or '\u0591' in word.text or '\u05c3' in word.text


def names_end(entry):
    """How many words of an entry are the names it starts with. A name is one word, along
    with any it's joined to by a maqaf, or two if the first is בני, "the sons of". But if
    there's only one more word, as in II Samuel 23:36, בני is a name itself. Any words
    right after a name which start with "and" are more names."""
    end = 2 if entry[0].ktiv == 'בני' and len(entry) > 2 else 1
    while end < len(entry) and (entry[end-1].text.endswith('־') or
                                entry[end].ktiv.startswith('ו')):
        end += 1
    return end


def name_then_rest(words):
    """Rows of two columns, one for each entry of a list: the name or names it starts
    with, then the rest of it.

    A single word after a gap isn't an entry, so is part of the one before it, as with
    התקועי in II Samuel 23:26. If an entry is only names, the whole next entry goes in its
    second column, so that the gap between the two is the one within the row. This is only
    I Chronicles 11:47, where Eliel and Obed are the only ones not described at all."""
    entries, start = [], 0
    for i, word in enumerate(words):
        if ends_entry(word) or i + 1 == len(words):
            entry = words[start:i+1]
            if len(entry) == 1 and entries:
                entries[-1] += entry
            else:
                entries.append(entry)
            start = i + 1

    rows, entries = [], iter(entries)
    for entry in entries:
        end = names_end(entry)
        rest = entry[end:] or next(entries, None)
        if rest is None:
            raise Exception(f'the entry ending in {entry[-1].verse} is only names')
        rows.append([[entry[:end]], [rest]])
    return rows


def two_columns(words):
    """Rows of two columns, divided by the gap in each, where MAM marks the end of
    every row, unless there's a petucha there"""
    rows, row = [], [[[]]]
    for i, word in enumerate(words):
        row[-1][0].append(word)
        if word.ends_row or word.gap == PETUCHA or i + 1 == len(words):
            if len(row) != 2:
                raise Exception(f'the row ending in {word.verse} has {len(row)} '
                                f'column(s), not 2')
            rows.append(row)
            row = [[[]]]
        elif word.gap is not None:
            row.append([[]])
    return rows


# The widest a column can be before `narrow_columns` divides it, in ems. This is
# narrow enough to divide ומפלטי לי אלהי צורי אחסה בו (II Samuel 22:2-3), but not
# בגערת יהוה מנשמת רוח אפו (22:16), as in the Cairo Codex.
MAX_COLUMN_WIDTH = 13

# The accents which end a clause, in the order of `remoteAccents` in
# `src/accents.ts`, leaving out those only used in Psalms, Proverbs, and Job
REMOTE_ACCENTS = [
    '\u05c3', '\u0591',  # sof passuq, etnahta
    '\u0592', '\u0593',  # segol, shalshelet
    '\u0594', '\u0595',  # zaqef qatan, zaqef gadol
    '\u0597',            # revia
    '\u05a1', '\u059f', '\u05a0',  # pazer, qarney para, telisha gedola
    '\u059c', '\u059e',  # geresh, gershayim
]


def remote_rank(word):
    """The index in `REMOTE_ACCENTS` of the accent of a word, or `None` if it has
    some other accent, or none at all"""
    # Along with any sof passuq, only the last accent written on a word counts
    accents = re.findall('[\u0591-\u05ae]', word.text)[-1:]
    if '\u05c3' in word.text:
        accents = ['\u05c3']
    return REMOTE_ACCENTS.index(accents[0]) \
           if accents and accents[0] in REMOTE_ACCENTS else None


def column_width(words):
    return sum(map(word_width, words)) - SPACE


def divide_column(words):
    """A column in two, if it's too wide, after whichever of its accents is first in
    `REMOTE_ACCENTS`, or the one closest to its center if there are several"""
    if column_width(words) <= MAX_COLUMN_WIDTH:
        return [words]
    breaks = [ (rank, abs(column_width(words[:i]) - column_width(words[i:])), i)
               for i in range(1, len(words))
               if (rank := remote_rank(words[i-1])) is not None ]
    if len(breaks) == 0:
        return [words]
    _, _, i = min(breaks)
    return [words[:i], words[i:]]


def narrow_columns(words):
    """The rows of `two_columns`, but with any column which is too wide divided in
    two. All of the columns are then laid out again in order, two to a row, so what
    was in the first column of a row may end up in the second, and vice versa.

    This is inspired by the way line breaks appear to work in the more tightly
    laid out Cairo Codex:
    https://he.wikisource.org/w/index.php?title=%D7%A7%D7%95%D7%91%D7%A5:Cairo-codex-nevi%27im.pdf&page=163
    """
    columns = [ divided for row in two_columns(words) for [column] in row
                for divided in divide_column(column) ]
    if len(columns) % 2 != 0:
        raise Exception(f'the last row, ending in {words[-1].verse}, has only one '
                        f'column')
    return [ [[first], [second]]
             for first, second in zip(columns[::2], columns[1::2]) ]


# The accents which can mark the main division of a verse, strongest first: an etnahta,
# or if there is none, a zaqef (qatan or gadol), or if there is none, a tipeha
MAIN_DIVISIONS = ['\u0591', '\u0594\u0595', '\u0596']


def halves_of_verses(words):
    """Rows of two columns, one for each verse, divided at the gap within it, or if there
    is none, at its main accent. This is for short verses with two parts each, which often
    have no etnahta. If there are several of the strongest accent, the first of them is
    the main one."""
    rows = []
    for verse, group in groupby(words, key=lambda word: word.verse):
        group = list(group)
        # The last word can't be followed by a division
        gaps = [ i for i, word in enumerate(group[:-1], 1) if word.gap is not None ]
        divisions = gaps + [ i for accents in MAIN_DIVISIONS
                             for i, word in enumerate(group[:-1], 1)
                             if re.search(f'[{accents}]', word.text) ]
        end = next(iter(divisions), None)
        if end is None:
            raise Exception(f'{verse} has no accent to divide it at')
        rows.append([[group[:end]], [group[end:]]])
    return rows


# A triplet is a couplet and a stich on a line of its own, which is either the first or the
# last. These are how `choose_triplets` says which.
FIRST_ALONE, LAST_ALONE = 'first alone', 'last alone'

# The width of the gap between two columns, i.e. the `--column-gap` of `main.css`, in ems
COLUMN_GAP = 2

# The widest the couplet of a triplet can be, in ems, if there's a choice. As a page is
# `POETIC_PAGE_WIDTH`, this leaves a clear gap between its two columns.
MAX_COUPLET_WIDTH = 23

# How much narrower the couplet has to be, in ems, for the first stich to be the one alone
# where nothing else decides it
MUCH_NARROWER = 2

# How many verses apart two triplets can be to be given the same layout if possible
CLOSE_VERSES = 3


def triplet_rows(triplet, choice):
    """The first stich of a triplet at the start of a line, then the others as a couplet, or
    the first two as a couplet, then the last at the end of a line"""
    first, second, third = triplet
    if choice == FIRST_ALONE:
        return [[[first]], [[second], [third]]]
    # An empty fragment pushes what's after it to the end of the line
    return [[[first], [second]], [[[], third]]]


def triplet_choices(triplet):
    """Each acceptable choice for a triplet, along with whether it's the better one"""
    first, second, third = map(column_width, triplet)
    widths = { LAST_ALONE: first + COLUMN_GAP + second,
               FIRST_ALONE: second + COLUMN_GAP + third }
    better = FIRST_ALONE if widths[LAST_ALONE] - widths[FIRST_ALONE] >= MUCH_NARROWER \
             else LAST_ALONE
    acceptable = [ choice for choice, width in widths.items()
                   if width <= MAX_COUPLET_WIDTH ]
    return { choice: choice == better
             for choice in acceptable or [min(widths, key=widths.get)] }


def are_close(triplet, other):
    (book, chapter, verse), (*other_chapter, other_verse) = triplet[0][0].verse, other[0][0].verse
    return [book, chapter] == other_chapter and abs(verse - other_verse) <= CLOSE_VERSES


def choose_triplets(triplets):
    """Which stich of each triplet is alone. Of every way to make only acceptable choices,
    this is the one where the fewest triplets differ from one close before them, and then
    the one with the most of the better choices."""
    # The best way to end in each choice, as ((how many differ, how many are worse), choices)
    best = { None: ((0, 0), []) }
    for i, triplet in enumerate(triplets):
        close = i > 0 and are_close(triplets[i-1], triplet)
        best = { choice: min(((differ + (close and choice != last), worse + (not is_better)),
                              [*choices, choice])
                             for last, ((differ, worse), choices) in best.items())
                 for choice, is_better in triplet_choices(triplet).items() }
    return min(best.values())[1]


def couplets_and_triplets(words):
    """Rows for Psalms, Proverbs, and Job, where each verse starts a new row. Each line
    MAM has is a stich, and every two of these are a row of two columns. If this would
    leave one over, the last three are instead a triplet, as in `triplet_rows`.

    This starts again after each of MAM's lines which the next isn't indented from, which
    keeps a psalm's title apart from what follows it. A stich by itself has its own row."""
    # Every couplet, triplet, or stich by itself, as a list of its stichs
    groups = []
    for _, verse in groupby(words, key=lambda word: word.verse):
        runs = [[[]]]
        for word in verse:
            last = runs[-1][-1]
            if last and last[-1].ends_row:
                runs.append([[]])
            elif last and last[-1].ends_stich:
                runs[-1].append([])
            runs[-1][-1].append(word)
        for run in runs:
            in_pairs = len(run) - 3 if len(run) % 2 == 1 and len(run) > 1 else len(run)
            groups += [ run[i:i+2] for i in range(0, in_pairs, 2) ]
            if in_pairs < len(run):
                groups.append(run[in_pairs:])

    choices = iter(choose_triplets([ group for group in groups if len(group) == 3 ]))
    return [ row for group in groups
             for row in (triplet_rows(group, next(choices)) if len(group) == 3 else
                         [[ [stich] for stich in group ]]) ]


def last_word_apart(words):
    """The rows of `two_columns`, but with the last word of each column pushed to its
    end. If the columns are equally wide, these words then line up from row to row."""
    return [ [ [column[:-1], column[-1:]] for [column] in row ]
             for row in two_columns(words) ]


def brick(words):
    """Rows which alternate between two fragments and three, starting with two, where
    every row ends partway through a segment, i.e. what's between one gap and the next.

    After the first segment, which is whole, these go in threes: one with its last word
    starting the next row, then a whole one in the middle of that row, then one with only
    its first word ending that row. If the second to last segment is one of the first
    kind, it's instead divided by `divide_column`, as there's no row of three after it.
    """
    segments = [[]]
    for i, word in enumerate(words):
        segments[-1].append(word)
        if word.gap is not None and i + 1 < len(words):
            segments.append([])
    if len(segments) % 3 != 0:
        raise Exception(f'there are {len(segments)} segments, so the last row, ending '
                        f'in {words[-1].verse}, would not have two fragments')

    rows, row = [], []
    for i, segment in enumerate(segments):
        if i == 0 or i % 3 == 2:
            row.append(segment)
            continue
        if i % 3 == 0:
            parts = [segment[:1], segment[1:]]
        elif i == len(segments) - 2:
            parts = divide_column(segment)
        else:
            parts = [segment[:-1], segment[-1:]]
        if len(parts) != 2 or [] in parts:
            raise Exception(f'the segment ending in {segment[-1].verse} cannot be '
                            f'divided')
        rows.append([row + parts[:1]])
        row = parts[1:]
    return rows + [[row]]


# ==========
#  Passages
# ==========

# Many rows of Psalms, Proverbs, and Job are wider than a page of the Torah, but very few
# are wider than this
POETIC_PAGE_WIDTH = 26


def poetic(first, last, **kwargs):
    """The layout of all of the poetry of Psalms, Proverbs, or Job. What this says about
    each is the same, so that `SPECIAL_LAYOUTS.md` has a single entry for all three."""
    return SpecialLayout(
        first, last, '',
        'Two columns (not justified) for each couplet, where the odd stich of a triplet is on a line of its own, at the start if it comes before the couplet and at the end if it comes after, and each verse starts a new row',
        couplets_and_triplets, page_width=POETIC_PAGE_WIDTH, all_differ=True,
        differences='MAM\'s main layout has only one column, with a new line for each stich, some of them indented. Ours has the same stichs, but pairs them up, and is not from any codex.',
        tags='MAM has tags for all of the divisions between stichs, which are the same as ours. It also has tags for extra divisions in verses with an odd number of stichs, which its main layout shows as only a space, as does ours.',
        row_ends='We pair up the stichs of each verse in order, but start again wherever MAM has a new line with no indent, as after the title of a psalm. If there is an odd number, the last three are a couplet and a stich on a line of its own, which is either the first or the third. This is whichever leaves a couplet which is not too wide, or if both do, whichever matches any other triplets nearby. '
                 f'In Psalms, we also start again after the titles of the {len(TITLES)} psalms where MAM has the title on the same line as what follows it, or has that line indented.',
        **kwargs)


# The titles of psalms which share a verse with the start of the psalm, where MAM doesn't
# have a new line with no indent after them, as it does after every other such title
TITLES = {
    15: 'מזמור לדוד',
    23: 'מזמור לדוד',
    25: 'לדוד',
    26: 'לדוד',
    27: 'לדוד',
    28: 'לדוד',
    29: 'מזמור לדוד',
    32: 'לדוד משכיל',
    35: 'לדוד',
    37: 'לדוד',
    66: 'למנצח שיר מזמור',
    72: 'לשלמה',
    87: 'לבני קרח מזמור שיר',
    98: 'מזמור',
    100: 'מזמור לתודה',
    101: 'לדוד מזמור',
    103: 'לדוד',
    138: 'לדוד',
    144: 'לדוד',
}

# In order, for each scroll which has any
special_layouts = {
    'psalms': [poetic((1, 1, 1), (1, 150, 6),
                      titles={ (1, psalm, 1): title for psalm, title in TITLES.items() })],
    'proverbs': [poetic((1, 1, 1), (1, 31, 31))],
    # All but the prose at its start and end
    'job': [poetic((1, 3, 2), (1, 42, 6))],
    'ecclesiastes': [
        # "A time to be born...", as in the Aleppo Codex, where the last row ends
        # with the first word of 3:9
        SpecialLayout((1, 3, 2), (1, 3, 9), '',
                      'One word at the end of each line, and the rest at the start',
                      one_word_after_each_gap,
                      differences='MAM\'s main layout has the 28 rows of the Aleppo Codex (this part is now lost), as does ours. The Leningrad Codex ([426a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_426a.jpg)) has the same rows, but with the first עת at the end of the line before.',
                      row_ends='Since each gap in the main layout is followed by a single word, we end each row one word after its gap, which gives the same rows.'),
    ],
    'chronicles': [
        # David's warriors again, after the heading וגבורי החילים. This has its own page
        # since 11:42 is wider than the lines around it.
        SpecialLayout((1, 11, 26), (1, 11, 47), '',
                      'Two columns (not justified), with the name or names of each entry in the first, and the rest of it in the second',
                      name_then_rest, own_page=True, offset=2,
                      gaps_at_zaqef=[(1, 11, 36), (1, 11, 43), (1, 11, 45), (1, 11, 46)],
                      not_in_mam=True,
                      differences='The Aleppo Codex ([p. 14](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=14), [p. 15](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=15)) instead has the end of one entry at the start of most lines and the next name at the end, less regularly toward the end of the list. The Leningrad Codex ([334b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_334b.jpg)) has mostly running text with gaps. Ours has one row for each entry, and not the rows of either.',
                      tags='MAM has tags for the gaps between entries, each of which ends one of our rows, but none for the space after each name.',
                      row_ends='The exception is the gap after ועובד in 11:47, which is within a row, since the two names before it have nothing else after them. We also end a row at the etnachta of 11:39, the end of 11:46, and the zaqefs of 11:36, 11:43, 11:45, and 11:46, where another person is named but there is no gap.'),
        # The song of Asaph, with its rows divided as in the Aleppo Codex. From 16:29
        # on, each verse starts in the second column.
        SpecialLayout((1, 16, 8), (1, 16, 36), "Asaph's song",
                      'Two columns (not justified), with an empty line after 16:22',
                      two_columns, own_page=True,
                      differences='MAM\'s main layout has the rows of the Aleppo Codex ([p. 19](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=19), [p. 20](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=20)), as does ours.'),
        # The lots of the priests, where each row has the number of one and the name of
        # the next
        SpecialLayout((1, 24, 7), (1, 24, 18), '',
                      'One word (the next name) at the end of each line, and the rest (the number of the name before) at the start',
                      one_word_after_each_gap, space_before=False, not_in_mam=True,
                      differences='The Aleppo Codex ([p. 27](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=27)) and the Leningrad Codex ([341a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_341a.jpg)) both have a number at the start of most lines and the next name at the end, but not in every row. Ours follows this pattern throughout, and not the exact rows of either.',
                      row_ends='We end each row one word after its gap. The last number starts a line of ordinary text.'),
        # The lots of the singers, where each row has the rest of one entry and the
        # number of the next. The first two rows differ, since the second lot is the only
        # one with its name before its number.
        SpecialLayout((1, 25, 9), (1, 25, 31), '',
                      'The next number at the end of each line, and the rest (whose lot the number before was) at the start',
                      number_after_each_gap, space_before=False, not_in_mam=True,
                      differences='The Aleppo Codex ([p. 28](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=28), [p. 29](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=29)) also has the next number at the end of a line, but with two lines for each entry, where ours has one. The Leningrad Codex ([341b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_341b.jpg)) instead starts a new line for each entry.',
                      row_ends='We end each row after the number which follows its gap, or in the first row, the name. The last entry, after its number, starts a line of ordinary text.'),
    ],
    'joshua': [
        # The kings Joshua defeated, two to a verse. From MAM's tags, where each verse
        # is a row, but the space before each "one" is only in Wikisource's table.
        SpecialLayout((1, 12, 9), (1, 12, 24), '',
                      'Two equal columns, each with its last word (“one”) at its end',
                      last_word_apart, own_page=True,
                      differences='MAM\'s main layout is that of the Aleppo Codex ([p. 15](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim1-Joshua.pdf?page=15)), as is ours. It has no tag for the space before each “one”, which its table puts in a column of its own.'),
    ],
    'judges': [
        # The song of Deborah. MAM's table and tags disagree in 5:18, where we follow
        # the table, as the Aleppo and Leningrad Codices both have its gap after למות.
        SpecialLayout((1, 5, 1), (1, 5, 31), "Deborah's song",
                      'Brick ([half-brick over brick](https://judaism.stackexchange.com/questions/25841/layout-of-shiras-hayam-half-brick-over-brick))',
                      brick, own_page=True, late_gaps=[(1, 5, 18)],
                      differences='MAM\'s main layout has the 58 rows of the Aleppo Codex ([p. 46](https://commons.wikimedia.org/wiki/File:1_Aleppo_Codex_FULL_high-resolution.pdf?page=46), [p. 47](https://commons.wikimedia.org/wiki/File:1_Aleppo_Codex_FULL_high-resolution.pdf?page=47), [p. 48](https://commons.wikimedia.org/wiki/File:1_Aleppo_Codex_FULL_high-resolution.pdf?page=48)), as does ours. In 5:18, its table has the gap after למות, while its tag has it before. Ours follows the table, since both the Aleppo Codex and the Leningrad Codex ([139a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_139a.jpg)) have it after.',
                      row_ends='The rows of the main layout alternate between two and three fragments, and always end one word before or after a gap, except for the second to last, which ends at an accent. Ours follow the same rule, which gives the same row ends.'),
    ],
    'lamentations': [
        # The acrostic with three verses for each letter, one verse to a row. In 3:3 and
        # 3:31, dividing at the tipeha would leave very little in the second column.
        SpecialLayout((1, 3, 1), (1, 3, 66), '',
                      'Two columns (not justified), with the first half of each verse in the first, and the second half in the second',
                      halves_of_verses, not_in_mam=True,
                      gaps_at_tevir=[(1, 3, 3), (1, 3, 31)],
                      differences='The Leningrad Codex ([431a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_431a.jpg), [431b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_431b.jpg)) and what we have of Sassoon 1053 also have running text with gaps, and this part of the Aleppo Codex is now lost. Ours has one row for each verse, and is not from any codex.',
                      tags='MAM has tags for the gaps between verses, each of which ends one of our rows, but none for the gaps within them.',
                      row_ends='We divide each verse at its etnachta (only 3:56 has one), or if it has none, at its zaqef, or if it has neither, at its tipcha. The exceptions are 3:3 and 3:31, which we divide at the tevir before the tipcha, since the tipcha would leave only כל היום and אדני in the second column. 3:56 is also uneven, but its etnachta is a real break in sense.'),
    ],
    'samuel': [
        # The golden tumors, one city to a row. The last "one" is left out, since in the
        # Aleppo Codex the text carries on after it, on the same line.
        SpecialLayout((1, 6, 17), (1, 6, 17), '',
                      'One word (the next city) at the end of each line, and the rest (“one”, for the last city) at the start',
                      one_word_after_each_gap, offset=6, not_in_mam=True,
                      differences='Ours has the rows of the Aleppo Codex ([p. 5](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3a-Samuel1.pdf?page=5)). The Leningrad Codex ([153a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_153a.jpg)) and Sassoon 1053 ([p. 4](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-08-Samuel.pdf?page=4)) are nearly the same.',
                      row_ends='We end each row one word after its gap, starting from אשם. The last “one” starts a line of ordinary text.'),
        # The places David sent spoils to, one to a row, where the first row starts with
        # the last word of 30:26
        SpecialLayout((1, 30, 27), (1, 30, 31), '',
                      'One word (“and to those”) at the end of each line, and the rest (the place before) at the start',
                      one_word_after_each_gap, offset=-1, not_in_mam=True,
                      differences='Ours has the rows of the Aleppo Codex ([p. 2](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=2)). The Leningrad Codex ([168a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_168a.jpg)) and Sassoon 1053 ([p. 22](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-08-Samuel.pdf?page=22)) are nearly the same.',
                      row_ends='We end each row one word after its gap, starting from the last word of 30:26. Ordinary text resumes at בחברון.'),
        # The song of David, starting from the introduction in 22:1. This has the
        # columns of Wikisource's main layout, but with the wide ones divided.
        SpecialLayout((2, 22, 1), (2, 22, 51), "David's song",
                      'Two columns (not justified)',
                      narrow_columns, own_page=True,
                      differences=f'MAM\'s main layout has the 47 rows of the Aleppo Codex ([p. 31](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=31), [p. 32](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=32)). Ours starts with the same columns, but any column wider than {MAX_COLUMN_WIDTH}em is divided at its strongest accent, and then all of them are laid out again in order. This is inspired by the more tightly laid out Cairo Codex ([p. 163](https://he.wikisource.org/w/index.php?title=%D7%A7%D7%95%D7%91%D7%A5:Cairo-codex-nevi%27im.pdf&page=163)).'),
        # David's warriors, from Asahel to Uriah, one entry to a row. The total, the last
        # three words, is left out.
        SpecialLayout((2, 23, 24), (2, 23, 39), '',
                      'Two columns (not justified), with each name in the first, and the rest of its entry in the second',
                      name_then_rest, leave_out=3, not_in_mam=True,
                      differences='The Aleppo Codex ([p. 33](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=33), [p. 34](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=34)) instead has the end of one entry at the start of each line and the next name at the end. The Leningrad Codex ([183a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_183a.jpg), [183b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_183b.jpg)) has running text with gaps. Ours has one row for each entry, and not the rows of either.',
                      tags='MAM has tags for the gaps between entries, each of which ends one of our rows, but none for the space after each name.',
                      row_ends='The exception is the gap before התקועי in 23:26, which is within an entry, so is only a space in ours. MAM notes that it is in the Aleppo Codex but not the Leningrad Codex. We also end a row at the etnachta of 23:24, where MAM notes that the Leningrad Codex has a gap but the Aleppo Codex does not. The total at the end of 23:39 starts a line of ordinary text.'),
    ],
}
