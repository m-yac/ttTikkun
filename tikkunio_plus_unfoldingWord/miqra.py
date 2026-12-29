"""Read the text of Miqra according to the Masorah (MAM) into words, in the same
notation tikkun.io uses: a ketiv is followed by its kri as `ketiv#[kri]`, where
here either can be empty.

MAM is written on Hebrew Wikisource using templates, and the `MAM-basics`
submodule has all of these already parsed. Each verse there is what separates it
from the one before, its label, and its text, where the first and last are made
of strings and templates. For what each template is, see:
https://bdenckla.github.io/MAM-basics/MAM-parsed/plus/html/mpplus.html
"""

import json
import re
from dataclasses import dataclass, field
from functools import cache

from .constants import mam_p
from .scrolls import mam_files
from .text import ktiv, split_words

SETUMA, PETUCHA = 'setuma', 'petucha'

# The ways a letter can be written specially
BIG, SMALL, RAISED = 'big', 'small', 'raised'

# Stand-ins for templates while a verse is being split up, all in the private
# use area. Those for letters are put before the letter, and `IMPLIED_CHAR`
# after a maqaf.
SETUMA_CHAR, PETUCHA_CHAR, IMPLIED_CHAR = '\ue000', '\ue001', '\ue002'
LETTER_CHARS = { '\ue003': BIG, '\ue004': SMALL, '\ue005': RAISED }
ROW_END_CHAR = '\ue006'
# For the end of a line of a psalm, and of its superscription, if MAM has a note
# saying that no gap comes after it
LINE_END_CHAR, TITLE_END_CHAR = '\ue007', '\ue008'
# Put after a word whose silluq is before another meteg, as opposed to after it
EARLY_SILLUQ_CHAR = '\ue009'
LETTER = f'[{"".join(LETTER_CHARS)}]'

# Marks to leave out: one MAM adds to some shevas, which our fonts don't have, and
# the joiner between the last two vowels of ירושלם, which keeps them from being
# read as two syllables. Any other joiner is needed, as where a letter has two sets
# of accents, it keeps them in the right order.
UNSHOWN = '\ufb1e|\u034f(?=[\u05b4\u05b0])'

# A paseq is written the same as the line of a legarmeh, so stand in for one
# with two of them
LEGARMEH, PASEQ = '׀', '׀׀'


# In Psalms, Proverbs, and Job, a legarmeh usually marks a small division, but on
# the first word of a verse it can stand in for an oleh veyored, which can't go
# there, and so mark the main one (Wickes, p. 34, see `accents.ts`). These are the
# ones MAM ends a line after, or notes are the end of a superscription. In the
# note, this word is `כותרת`.
REMOTE_LEGARMEH = re.compile(
    rf'\S+ {LEGARMEH} \s*[{ROW_END_CHAR}{LINE_END_CHAR}{TITLE_END_CHAR}]')


# Text with two sets of accents, i.e. both versions of the Decalogue and Genesis
# 35:22, which MAM gives with both at once, and with each by itself: the lower
# (טעם תחתון) and the upper (טעם עליון)
BOTH, LOWER, UPPER = 'כפול', 'א', 'ב'
DEC_TROPES = { 'lower': LOWER, 'upper': UPPER }


@dataclass
class Word:
    text: str
    # The number of its book, its chapter, and its verse
    verse: tuple[int, int, int]
    # Whether there is a vertical line after it, and if so, whether that is a
    # paseq as opposed to part of a legarmeh
    line: bool = False
    paseq: bool = False
    # Whether that line is part of a legarmeh standing in for an oleh veyored
    # (see `REMOTE_LEGARMEH`)
    remote_legarmeh: bool = False
    # Whether the first of its two metegs is the silluq, instead of the last
    early_silluq: bool = False
    # Whether the maqaf at its end is only implied by the manuscripts
    implied_maqaf: bool = False
    # Whether a nun hafucha comes before it
    nun: bool = False
    # Its special letters, as the index of the consonant, and `BIG`, `SMALL`, or
    # `RAISED`
    letters: list[tuple[int, str]] = field(default_factory=list)
    # If its prefixes or suffix have English of their own (see `affixes.py`), the index of
    # the consonant which each segment of it but the first starts at
    segments: list[int] = field(default_factory=list)
    # The Strong's number and morphology of each of its segments (see `codes.py`), or
    # nothing if the UHB doesn't have it
    codes: list[str] = field(default_factory=list)
    # If it has two sets of accents, the word with only each, by the keys of
    # `DEC_TROPES`
    decTropes: dict[str, 'Word'] = field(default_factory=dict)
    # The break after it: `SETUMA`, `PETUCHA`, or `None`
    gap: str | None = None
    # Whether MAM ends a row of a song after it. In Psalms, Proverbs, and Job, this
    # only covers some of the places a line ends.
    ends_row: bool = False
    # Whether a line of Psalms, Proverbs, or Job ends after it in MAM, which includes
    # everywhere a row ends
    ends_stich: bool = False

    @property
    def ktiv(self):
        """The word as it's written in a scroll, which is nothing at all if it
        is only read"""
        return ktiv(self.text).strip()

    @property
    def kri(self):
        """The consonants of the word as it's read"""
        return ktiv(re.sub(r'^.*#\[([^]]*)\].*$', r'\1', self.text)).strip()


def pair_up(ketiv, kri):
    """A ketiv and its kri, either of which may be several words. These are
    paired off as far as they go, except that a single ketiv word takes the
    whole of its kri."""
    ketivs = ketiv.split()
    # A maqaf or paseq at the end belongs to the text around the kri
    kri, end = re.match(r'(.*?)(־|\s*׀+)?$', kri.strip()).groups()
    if len(ketivs) == 1:
        return f'{ketivs[0]}#[{kri}]{end or ""}'
    # Each word of the kri, along with any maqaf or paseq after it
    kris = re.findall(r'([^\s־׀]+)(־|\s*׀+)?', kri)
    if len(kris) > len(ketivs):
        raise Exception(f'the ketiv {ketiv!r} is shorter than its kri {kri!r}')
    kris += [('', '')] * (len(ketivs) - len(kris))
    paired = ''.join(f'{word}#[{read}]{after if after == "־" else after + " "}'
                     for word, (read, after) in zip(ketivs, kris))
    return paired.rstrip() + (end or '')


# What each template stands for, given its parameters. Any which gives several
# versions of the text has to choose one of them.
TEMPLATES = {
    # A word which has a note on its text
    'נוסח': lambda p: p['1'] + (TITLE_END_CHAR if p.is_title_note() else ''),
    'מ:הערה-2': lambda p: p['1'],

    # Breaks, including ones which aren't setumot but are written like one, e.g.
    # in a song
    'פפ': lambda p: PETUCHA_CHAR,
    'פפפ': lambda p: PETUCHA_CHAR,
    'סס': lambda p: SETUMA_CHAR,
    'ססס': lambda p: SETUMA_CHAR,
    'מ:ששש': lambda p: SETUMA_CHAR,
    # The first psalm of each of the books of Psalms. Unlike before nearly every
    # other psalm, no petucha is marked before these.
    'מ:רווח לספר בתהלים בפסוק הראשון': lambda p: PETUCHA_CHAR,
    # The divisions of the lines of Psalms, Proverbs, and Job. The last two also end
    # the rows of some songs elsewhere. The first is only an extra place to divide a
    # verse with an odd number of lines, for layouts which need an even number.
    'ר0': lambda p: ' ',
    'ר1': lambda p: LINE_END_CHAR,
    'ר2': lambda p: LINE_END_CHAR,
    'ר3': lambda p: ROW_END_CHAR,
    'ר4': lambda p: ROW_END_CHAR,
    # Where there is no break, or only one between books
    'מ:אין פרשה בתחילת פרק': lambda p: ' ',
    'מ:אין פרשה בתחילת פרק בספרי אמ״ת': lambda p: ' ',
    'מ:אין רווח של פרשה בתחילת פרשת השבוע': lambda p: ' ',
    'מ:ספר חדש': lambda p: ' ',
    'מ:רווח בתרי עשר בפסוק הראשון': lambda p: ' ',

    # Ketiv and kri, where the last two are only written or only read
    'כו״ק': lambda p: pair_up(p['1'], p['2']),
    'קו״כ': lambda p: pair_up(p['1'], p['2']),
    'מ:כו״ק מיוחד': lambda p: pair_up(p['1'], p['2']),
    # The maqaf this gives in place of the kri is redundant, since there's always
    # already one before it
    'כתיב ולא קרי': lambda p: f'{p["2"]}#[] ',
    'קרי ולא כתיב': lambda p: f'#[{p["2"]}]',
    # These differ only by a silent letter, so aren't marked as differing, and
    # the ketiv is given with niqqud
    'מ:קו״כ-אם-2': lambda p: p['1'],

    # Letters
    'מ:אות-מיוחדת-במילה': lambda p: p['1'],
    **{ name: lambda p, char=char: char + p['1']
        for name, char in zip(['מ:אות-ג', 'מ:אות-ק', 'מ:אות תלויה'],
                              LETTER_CHARS) },
    'מ:נו״ן הפוכה': lambda p: f' {p["1"]} ',

    # Punctuation
    'מ:לגרמיה-2': lambda p: f' {LEGARMEH} ',
    'מ:פסק': lambda p: f' {PASEQ} ',
    'מ:מקף אפור': lambda p: '־' + IMPLIED_CHAR,

    # A kamatz which is a kamatz katan by its grammar, but not in the Sephardic
    # tradition
    'מ:קמץ': lambda p: p['ד'],
    # An accent which isn't on the stressed syllable, where the second parameter
    # repeats it there, as in the other 21 books MAM itself does for accents like
    # these (e.g. a pashta)
    'מ:דחי': lambda p: p['2'],
    'מ:צינור': lambda p: p['2'],
    'מ:סילוק לפני געיה': lambda p: p['1'] + EARLY_SILLUQ_CHAR,
    'מ:כפול': lambda p: p[p.decTrope],
}


class Params:
    """The parameters of a template in our notation. Each is only converted when
    it's used, since many aren't text, e.g. those which are notes."""
    def __init__(self, params, decTrope):
        self.params = params
        self.decTrope = decTrope

    def __getitem__(self, name):
        return notation(self.params[name], self.decTrope)

    def is_title_note(self):
        """Whether this is a note that no gap comes after a superscription"""
        note = self.params.get('2')
        return isinstance(note, str) and note.startswith('אין') and 'הכותרת' in note


def notation(node, decTrope=BOTH):
    """Some of MAM in tikkun.io's notation, along with the stand-ins above, where
    any text with two sets of accents has those given by `decTrope`"""
    if isinstance(node, str):
        return re.sub(UNSHOWN, '', node)
    if isinstance(node, list):
        return ''.join(notation(child, decTrope) for child in node)
    name = node['tmpl_name']
    if name not in TEMPLATES:
        raise Exception(f'unhandled template {name!r}')
    return TEMPLATES[name](Params(node.get('tmpl_params', {}), decTrope))


def read_verse(verse, node):
    words = read_words(verse, node, BOTH)
    if notation(node, LOWER) == notation(node, UPPER):
        return words
    for name, decTrope in DEC_TROPES.items():
        for word, only in zip(words, read_words(verse, node, decTrope),
                              strict=True):
            word.decTropes[name] = only
    return words


def read_words(verse, node, decTrope):
    # In Numbers there's also a gap between a nun hafucha and its verse, but as it
    # isn't a word of its own to us, there is nowhere to put one
    verse_text = re.sub(rf'(?<=׆)\s*{SETUMA_CHAR}|{SETUMA_CHAR}\s*(?=׆\s*$)', ' ',
                        notation(node, decTrope))
    has_remote_legarmeh = REMOTE_LEGARMEH.match(verse_text) is not None
    verse_text = verse_text.replace(TITLE_END_CHAR, ' ')
    words = []
    stich_ends = [LINE_END_CHAR, ROW_END_CHAR]
    breaks = f'([{SETUMA_CHAR}{PETUCHA_CHAR}{"".join(stich_ends)}])'
    for i, part in enumerate(re.split(breaks, verse_text)):
        if part in stich_ends:
            words[-1].ends_stich = True
            words[-1].ends_row = part == ROW_END_CHAR
            continue
        if i % 2 == 1:
            words[-1].gap = SETUMA if part == SETUMA_CHAR else PETUCHA
            continue
        for text in split_words(part):
            before, text, after = re.match(r'([\s׀׆]*)(.*?)([\s׀׆]*)$', text).groups()
            if '׆' in after:
                text += ' ׆'
            if LEGARMEH in before:
                words[-1].line, words[-1].paseq = True, PASEQ in before
            if text.startswith(IMPLIED_CHAR):
                words[-1].implied_maqaf = True
            in_ketiv = re.sub(rf'[^א-ת{"".join(LETTER_CHARS)}]', '',
                              re.sub(r'#\[.*', '', text))
            letters = [ (m.start() - i, LETTER_CHARS[m[0]])
                        for i, m in enumerate(re.finditer(LETTER, in_ketiv)) ]
            early_silluq = EARLY_SILLUQ_CHAR in text
            text = re.sub(f'{LETTER}|{IMPLIED_CHAR}|{EARLY_SILLUQ_CHAR}', '', text)
            words.append(Word(text.replace(PASEQ, LEGARMEH), verse,
                              line=LEGARMEH in after, paseq=PASEQ in after,
                              early_silluq=early_silluq,
                              nun='׆' in before, letters=letters))
    if has_remote_legarmeh:
        next(word for word in words if word.line).remote_legarmeh = True
    return words


# =====================
#  Numbering the verses
# =====================

# Every other source we have numbers its verses the way Sefaria does, which is
# different from MAM in a few places:
# - Where the first two verses of the Decalogue are one verse in MAM
JOINED = { 'Exodus': (20, 2), 'Deuteronomy': (5, 6) }
# - Where the first verse of a chapter is the last of the one before it in MAM
MOVED = { 'I Samuel': (24, 1), 'Jeremiah': (31, 1) }
# - Two verses which aren't in MAM, nor in many manuscripts, but which are still
#   numbered
OMITTED = { 'Joshua': [(21, 36), (21, 37)] }


def renumber(title, chapter, verse, words):
    """The words of a verse of MAM, as `(chapter, verse, words)` for each verse
    it is in our numbering"""
    c, v = JOINED.get(title, (None, None))
    if (chapter, verse) == (c, v):
        end = next(i for i, word in enumerate(words, 1) if '׃' in word.text)
        return [(c, v, words[:end]), (c, v + 1, words[end:])]
    if chapter == c and verse > v:
        return [(c, verse + 1, words)]

    c, _ = MOVED.get(title, (None, None))
    if c is not None:
        if chapter == c:
            return [(c, verse + 1, words)]
        if chapter == c - 1 and verse == last_verse(title, chapter):
            return [(c, 1, words)]

    omitted = OMITTED.get(title, [])
    if omitted and chapter == omitted[0][0] and verse >= omitted[0][1]:
        return [(chapter, verse + len(omitted), words)]
    return [(chapter, verse, words)]


@cache
def load_chapters(title):
    """The verses of each chapter of a book, as MAM numbers both"""
    fnm, index = mam_files[title]
    with (mam_p / f'{fnm}.json').open() as f:
        chapters = json.load(f)['book39s'][index]['chapters']
    return { int(c): { int(v): verse for v, verse in verses.items() }
             for c, verses in chapters.items() }


def last_verse(title, chapter):
    return max(load_chapters(title)[chapter])


def read_book(number, title):
    """Every word of a book, given its number within its scroll, along with the
    (chapter, verse) of any verse which is omitted"""
    words = []
    for chapter, verses in load_chapters(title).items():
        for verse, (separator, _, text) in verses.items():
            # What separates this verse from the last, where `__` is a space
            between = re.sub(f'__|{LINE_END_CHAR}', ' ',
                             notation(separator)).strip()
            if between not in ['', SETUMA_CHAR, PETUCHA_CHAR, ROW_END_CHAR]:
                raise Exception(f'{title} {chapter}:{verse} comes after '
                                f'{separator!r}')
            if between == ROW_END_CHAR:
                words[-1].ends_row = words[-1].ends_stich = True
            elif between and words:
                words[-1].gap = SETUMA if between == SETUMA_CHAR else PETUCHA
            for c, v, in_verse in renumber(title, chapter, verse,
                                           read_verse(None, text)):
                for word in in_verse:
                    word.verse = (number, c, v)
                words += in_verse
    return words, set(OMITTED.get(title, []))
