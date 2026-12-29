"""Build everything about a scroll: its pages, and the translation of each of
their words.
"""

from dataclasses import dataclass

from . import miqra
from .affixes import affixes_of, divide
from .codes import codes_of
from .describe_layouts import describe
from .layout import Line, fixed_width_pages, own_lines, write_pages
from .match_words import match
from .scrolls import all_books, tikkun_io_books
from .special_layouts import special_layouts
from .text import clean_english, ktiv
from .tikkun_io import read_lines
from .unfolding_word import read_uhb, read_ult
from .usfm import parse_uhb, uhb_strong_and_morph, uhb_word_and_morph


@dataclass
class Built:
    """The pages and verse lookup as `main.py` writes them, but without any
    English, and an item of `ult`, `refs`, and `frags` for each verse of the
    translation"""
    pages: list
    lookup: dict
    # Any pages with a width of their own, as in `fixed_width_pages`
    fixed_widths: list
    # The entries of each verse
    ult: list
    # The ref to each word a verse translates, and the fragment holding it
    refs: dict
    frags: dict
    # What to say about each of its special layouts, in Markdown
    layouts: list
    # Anything repaired in or missing from the translation, to be printed
    notes: list


def verse_words(uhb, c, v):
    """The (chapter, verse) whose words a ULT verse is aligned to - where some
    psalms' superscriptions are part of their first verse (see `usfm.align`)"""
    return (c, 1) if v == 0 and len(uhb.get((c, 0), [])) == 0 else (c, v)


def translate(fnm, words, omitted):
    """The translation of a book, given its Hebrew: for each verse, its entries
    and the indices into `words` of the words it translates, where the "he" of
    each entry is some of those indices. Any of `words` whose prefixes or suffix have
    English of their own are divided into segments (see `affixes.py`), and each
    is given the codes of its segments (see `codes.py`). Also returns anything to note."""
    verses, notes = read_ult(fnm)
    uhb = parse_uhb(read_uhb(fnm))

    uhb_words = [ (verse, i, ktiv(word).strip())
                  for verse, in_verse in uhb.items() if verse not in omitted
                  for i, word in enumerate(in_verse) ]
    matched = match([ (word.ktiv, word.kri) for word in words ],
                    [ word for _, _, word in uhb_words ])
    ours = {}
    for (verse, i, _), indices in zip(uhb_words, matched):
        ours.setdefault(verse, {})[i] = indices

    translated, last_verse = [], None
    for entries in verses:
        if len(entries) == 0:
            continue
        verse = verse_words(uhb, entries[0]["c"], entries[0]["v"])
        in_verse = ours.get(verse, {})
        indices = sorted({ i for found in in_verse.values() for i in found })
        if len(indices) == 0:
            notes.append(f'{fnm}: leaving out the translation of {verse[0]}:'
                         f'{verse[1]}, which MAM does not have')
            continue
        for entry in entries:
            entry["en"] = clean_english(entry["en"])
            entry["he"] = list(dict.fromkeys(
                i for j in entry["he"] for i in in_verse[j]))
        if verse == last_verse:
            translated[-1][0].extend(entries)
        else:
            translated.append((entries, indices))
        last_verse = verse

    morphs = parse_uhb(read_uhb(fnm), uhb_word_and_morph)
    affixes = affixes_of([ morphs[verse][i] for verse, i, _ in uhb_words ],
                         matched, words)
    divided = {}
    for entries, _ in translated:
        divided.update(divide(entries, affixes))
    for i, starts in divided.items():
        words[i].segments = starts

    codes = parse_uhb(read_uhb(fnm), uhb_strong_and_morph)
    for i, in_word in codes_of([ codes[verse][i] for verse, i, _ in uhb_words ],
                               matched, affixes, divided).items():
        words[i].codes = in_word
    return translated, notes


def build(scroll):
    words, translated, notes = [], [], []
    for number, (fnm, title) in enumerate(all_books[scroll], 1):
        in_book, omitted = miqra.read_book(number, title)
        in_ult, new_notes = translate(fnm, in_book, omitted)
        notes += new_notes
        for entries, indices in in_ult:
            offset = len(words)
            for entry in entries:
                for part in [entry, *entry["parts"]]:
                    part["he"] = [ i + offset for i in part["he"] ]
                    part["segments"] = { i + offset: segment for i, segment
                                         in part["segments"].items() }
            translated.append((entries, [ i + offset for i in indices ]))
        words += in_book

    if scroll in tikkun_io_books:
        lines = [ [ Line(*line) for line in page ]
                  for page in read_lines(scroll, words) ]
    else:
        lines = own_lines(words, special_layouts.get(scroll, []))
    fixed_widths = fixed_width_pages(lines, special_layouts.get(scroll, []))
    pages, lookup, places = write_pages(lines)
    ult = [ entries for entries, _ in translated ]
    refs = { n: { i: places[i][1] for i in indices }
             for n, (_, indices) in enumerate(translated) }
    frags = { n: { i: (places[i][0], places[i][1][:3]) for i in indices }
              for n, (_, indices) in enumerate(translated) }
    return Built(pages, lookup, fixed_widths, ult, refs, frags, describe(scroll, lines), notes)
