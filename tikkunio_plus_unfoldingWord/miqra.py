"""Read the text `pull_sefaria.py` downloads into words, in the same notation
tikkun.io uses: a ketiv is followed by its kri as `ketiv#[kri]`, where here
either can be empty."""

import json
import re
from dataclasses import dataclass, field

from .pull_sefaria import dst_p as sefaria_p
from .text import ktiv, split_words

SETUMA, PETUCHA = 'setuma', 'petucha'

# Stand-ins for markup while a verse is being split up, all in the private use
# area. `BIG` is put before a big letter.
SETUMA_CHAR, PETUCHA_CHAR, BIG = '\ue000', '\ue001', '\ue002'


@dataclass
class Word:
    text: str
    # The number of its book, its chapter, and its verse
    verse: tuple[int, int, int]
    # Whether a paseq comes after it, and a nun hafucha before it
    paseq: bool = False
    nun: bool = False
    # The indices of its big consonants
    big: list[int] = field(default_factory=list)
    # The break after it: `SETUMA`, `PETUCHA`, or `None`
    gap: str | None = None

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
    kri, end = re.match(r'(.*?)(־|\s*׀)?$', kri.strip()).groups()
    if len(ketivs) == 1:
        return f'{ketiv}#[{kri}]{end or ""}'
    # Each word of the kri, along with any maqaf or paseq after it
    kris = re.findall(r'([^\s־׀]+)(־|\s*׀)?', kri)
    if len(kris) > len(ketivs):
        raise Exception(f'the ketiv {ketiv!r} is shorter than its kri {kri!r}')
    kris += [('', '')] * (len(ketivs) - len(kris))
    paired = ''.join(f'{word}#[{read}]{after if after == "־" else after + " "}'
                     for word, (read, after) in zip(ketivs, kris))
    return paired.rstrip() + (end or '')


def notation(html):
    """A verse of Sefaria's HTML in tikkun.io's notation, along with the
    stand-ins above"""
    s = html.replace('&thinsp;', ' ').replace('\u034f', '')
    s = s.replace('<big>', BIG).replace('</big>', '')
    # These wrap only part of a word, or a mark
    s = re.sub(r'</?(b|small|sup)>', '', s)

    s = re.sub(r'(&nbsp;)*<span class="mam-spi-pe">\{פ\}</span>(<br>)?',
               PETUCHA_CHAR, s)
    s = re.sub(r'(&nbsp;)*<span class="mam-spi-samekh">\{ס\}</span>(&nbsp;)*',
               SETUMA_CHAR, s)
    s = re.sub(r'(&nbsp;)?<span class="mam-spi-invnun">׆</span>(&nbsp;)?', ' ׆ ', s)
    # A gap which isn't a setuma but is written like one, e.g. in a song
    s = re.sub(r'(&nbsp;){2,}', SETUMA_CHAR, s)

    s = re.sub(r'<span class="(mam-kq-trivial|mam-implicit-maqaf)">([^<]*)</span>',
               r'\2', s)
    # The maqaf in place of a word which isn't read is redundant, since there's
    # always already one before it
    s = re.sub(r'<span class="k-velo-q-maq">־</span>', ' ', s)

    k = r'<span class="mam-kq-k">\(([^)]*)\)</span>'
    q = r'<span class="mam-kq-q">\[([^]]*)\]</span>'
    s = re.sub(rf'<span class="mam-kq">{k}[ ־]{q}</span>',
               lambda m: pair_up(m[1], m[2]), s)
    s = re.sub(rf'<span class="mam-kq">{q} {k}</span>',
               lambda m: pair_up(m[2], m[1]), s)
    s = re.sub(k, r'\1#[]', s)
    s = re.sub(q, r'#[\1]', s)

    left = re.search(r'[<>&(){}]', s)
    if left:
        raise Exception(f'unhandled markup in {html!r}')
    return s


def read_verse(verse, html):
    words = []
    for i, part in enumerate(re.split(f'([{SETUMA_CHAR}{PETUCHA_CHAR}])',
                                      notation(html))):
        if i % 2 == 1:
            words[-1].gap = SETUMA if part == SETUMA_CHAR else PETUCHA
            continue
        for text in split_words(part):
            before, text, after = re.match(r'([\s׀׆]*)(.*?)([\s׀׆]*)$', text).groups()
            if '׆' in after:
                text += ' ׆'
            if '׀' in before:
                words[-1].paseq = True
            letters = re.sub(f'[^א-ת{BIG}]', '', re.sub(r'#\[.*', '', text))
            big = [ m.start() - i for i, m in enumerate(re.finditer(BIG, letters)) ]
            words.append(Word(text.replace(BIG, ''), verse, paseq='׀' in after,
                              nun='׆' in before, big=big))
    return words


# What Sefaria gives for a verse which isn't in this version, although it is
# still numbered: only Joshua 21:36-37, which many manuscripts don't have either
OMITTED = '—'


# The first psalm of each of the books of Psalms after the first. Unlike before
# nearly every other psalm, no petucha is marked before these.
PSALMS_BOOKS = [42, 73, 90, 107]


def read_book(number, title):
    """Every word of a book, given its number within its scroll, along with the
    (chapter, verse) of any verse which is omitted"""
    with (sefaria_p / f'{title}.json').open() as f:
        chapters = json.load(f)['chapters']
    words, omitted = [], set()
    for c, verses in enumerate(chapters, 1):
        if title == 'Psalms' and c in PSALMS_BOOKS:
            words[-1].gap = PETUCHA
        for v, html in enumerate(verses, 1):
            if html == OMITTED:
                omitted.add((c, v))
            else:
                words += read_verse((number, c, v), html)
    return words, omitted
