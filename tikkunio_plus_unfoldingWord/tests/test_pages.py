"""What has to hold of the built pages, whatever the sources throw at them.

These read the pages the `built` fixture just wrote -- see conftest.py.
"""

import json
import re
from functools import cache

from tikkunio_plus_unfoldingWord.aliyot import (holiday_haftarot,
                                                holiday_readings,
                                                megillah_readings,
                                                parashah_divisions,
                                                parashah_haftarot)
from tikkunio_plus_unfoldingWord.main import data_p as data_p, ult_data
from tikkunio_plus_unfoldingWord.miqra import read_book
from tikkunio_plus_unfoldingWord.layout import page_width
from tikkunio_plus_unfoldingWord.scrolls import (all_books, all_scrolls, mam_files,
                                                 other_books)
from tikkunio_plus_unfoldingWord.special_layouts import special_layouts
from tikkunio_plus_unfoldingWord.text import heFont, ktiv, text_width

import pytest

scrolls = all_scrolls


# Only read once each, as nothing here changes them
@cache
def books_data():
    with (data_p / 'books.json').open() as f:
        return json.load(f)

def book_data(scroll):
    """What the build wrote about the scroll itself: its page count, its line
    counts, and its readings."""
    return books_data()[scroll]

@cache
def verse_lookup(scroll):
    """Which lines the build wrote that each verse is on."""
    with (data_p / 'verses' / f'{scroll}.json').open() as f:
        return json.load(f)

@cache
def pages(scroll):
    """Every page's lines, read back out of the array-like object each page is
    written as."""
    out, page = [], 1
    while (data_p / 'pages' / scroll / f'{page}.json').exists():
        with (data_p / 'pages' / scroll / f'{page}.json').open() as f:
            lines = json.load(f)
            out.append([ lines[str(i)] for i in range(0, lines["length"]) ])
        page += 1
    return out

def english(scroll):
    """The translation the build read, verse by verse. It is no longer written
    out -- the pages are all there is now -- so it is taken straight from the
    build that the `built` fixture just ran."""
    return ult_data[scroll]

def parts(line):
    """A line's verse parts in reading order."""
    return [ part for column in line["text"]
             for fragment in column
             for part in fragment ]

def fragments(scroll):
    """Every fragment in reading order, with the ref that addresses it."""
    for page, lines in enumerate(pages(scroll), 1):
        for line_num, line in enumerate(lines):
            for frag_num, sub in enumerate(parts(line)):
                yield [page, line_num, frag_num], line, sub

@pytest.mark.parametrize('scroll', scrolls)
def test_english_reads_in_ult_order_and_nothing_is_lost(built, scroll):
    """The whole point of the breaks. Reading the scroll fragment by fragment
    has to give back the ULT exactly: every word once, in its own order. The only
    exception is any braces added where a run of implied words is divided."""
    want = [ word for verse in english(scroll) for entry in verse
             for word in re.sub('[{}]', '', entry["en"]).split() ]
    got = [ word for _, _, sub in fragments(scroll)
            for text, _, *_rest in sub["en"]
            for word in re.sub('[{}]', '', text).split() ]
    assert got == want


@pytest.mark.parametrize('scroll', scrolls)
def test_every_footnote_lands_in_the_pages_once(built, scroll):
    """The pages carry the whole ULT now, notes and all: each one appears once,
    in the order the translation gives them."""
    want = [ note for verse in english(scroll) for entry in verse
             for note in entry["footnotes"] ]
    got = [ note for _, _, sub in fragments(scroll)
            for piece in sub["en"] if len(piece) > 2 for note in piece[2] ]
    assert got == want


@pytest.mark.parametrize('scroll', scrolls)
def test_verse_index_addresses_a_verse_the_line_has(built, scroll):
    """The Decalogue reads all four short commandments as one verse, so its
    lines hold more sentences than they do verses."""
    for ref, line, sub in fragments(scroll):
        assert 0 <= sub["verseIndex"] < len(line["verses"]), ref


@pytest.mark.parametrize('scroll', scrolls)
def test_every_fragment_has_hebrew(built, scroll):
    for ref, _, sub in fragments(scroll):
        assert len(sub["he"]) > 0, ref


@pytest.mark.parametrize('scroll', scrolls)
def test_refs_point_at_hebrew_that_exists(built, scroll):
    """A bare number is a word of the fragment it sits in; a four-part ref is a
    word somewhere else on the scroll. Either can have the index of one of the
    segments of that word after it."""
    everything = { tuple(ref): sub for ref, _, sub in fragments(scroll) }
    num_segments = {}
    for page, lines in enumerate(pages(scroll), 1):
        for line_num, line in enumerate(lines):
            refs = [ (page, line_num, frag_num, word)
                     for frag_num, sub in enumerate(parts(line))
                     for word in range(len(sub["he"])) ]
            for entry in line.get("segments", []):
                num_segments[refs[entry["word"]]] = len(entry["starts"]) + 1
    for ref, _, sub in fragments(scroll):
        for text, he, *_ in sub["en"]:
            for word in he:
                if word == []:
                    continue
                if isinstance(word, list) and len(word) in [2, 5]:
                    *word, segment = word
                    full = tuple(word) if len(word) == 4 else (*ref, *word)
                    assert 0 <= segment < num_segments[full], (ref, text, word)
                    word = word if len(word) == 4 else word[0]
                if isinstance(word, int):
                    assert 0 <= word < len(sub["he"]), (ref, text, word)
                else:
                    assert len(word) == 4, (ref, text, word)
                    assert tuple(word[:3]) in everything, (ref, text, word)
                    assert tuple(word[:3]) != tuple(ref), (ref, text, word)
                    other = everything[tuple(word[:3])]
                    assert 0 <= word[3] < len(other["he"]), (ref, text, word)


@pytest.mark.parametrize('scroll', scrolls)
def test_every_segment_has_its_codes(built, scroll):
    """Only the few words which the UHB doesn't have, e.g. ones which are read but not
    written, have none"""
    missing = 0
    for page, lines in enumerate(pages(scroll), 1):
        for line_num, line in enumerate(lines):
            starts = { entry["word"]: entry["starts"]
                       for entry in line.get("segments", []) }
            for sub in parts(line):
                assert len(sub["uhb"]) == len(sub["he"]), (page, line_num)
            codes = [ code for sub in parts(line) for code in sub["uhb"] ]
            for i, code in enumerate(codes):
                if code == '' and i not in starts:
                    missing += 1
                    continue
                segments = code.split('|')
                assert len(segments) == len(starts.get(i, [])) + 1, (page, line_num, i)
                for text in segments:
                    assert re.fullmatch(CODES, text) or text in TYPOS, \
                           (page, line_num, i, text)
                # At most one segment of a word has a number
                assert sum(text[0] == 'H' for text in segments) <= 1
    assert missing <= 3


# A Strong's number, if any, and a morphology code, for each word of the UHB
CODE = r'(H[1-9][0-9]*[a-z]? )?(Ar,)?[A-Z][A-Za-z0-9]*(:[A-Z][A-Za-z0-9]*)*'
CODES = rf'{CODE}( \+ {CODE})*'
# Mistakes in the UHB, at Deuteronomy 8:2 and 22:15
TYPOS = ['H4687 Ncfסc', 'H5291 Ncf sa']


# Every way a suffix with some English is written
SUFFIXES = ['י', 'ני', 'נני', 'נו', 'נא', 'ך', 'כה', 'כי', 'נך', 'וך', 'יך', 'כם', 'כון', 'כן',
            'כנה', 'ו', 'הו', 'הי', 'והי', 'נהו', 'ה', 'נה', 'הא', 'יה', 'ם', 'הם', 'מו', 'הון',
            'המה', 'הום', 'ן', 'הן', 'הנה', 'ינה', 'א', 'די']


@pytest.mark.parametrize('scroll', scrolls)
def test_words_are_only_divided_at_affixes_with_english(built, scroll):
    """Each segment but the last two ends in a prefix, and the last either comes after
    one or is a suffix. Each has some English, except maybe the last after a prefix."""
    divided, translated, suffixed = {}, set(), set()
    for page, lines in enumerate(pages(scroll), 1):
        for line_num, line in enumerate(lines):
            refs = [ ((page, line_num, frag_num, word), he)
                     for frag_num, sub in enumerate(parts(line))
                     for word, he in enumerate(sub["he"]) ]
            for entry in line.get("segments", []):
                ref, he = refs[entry["word"]]
                divided[ref] = entry["starts"]
                written = ktiv(he).strip().removeprefix('׆').strip()
                assert 0 < entry["starts"][-1] < len(written)
                assert entry["starts"] == sorted(set(entry["starts"]))
                *before, last = entry["starts"]
                if set(written[:last]) <= set('ובכלמהש'):
                    continue
                assert set(written[:max(before, default=0)]) <= set('ובכלמהש')
                assert written[last:] in SUFFIXES
                suffixed.add((ref, len(before) + 1))
    for ref, _, sub in fragments(scroll):
        for _, he, *_ in sub["en"]:
            translated |= { (*ref, *word) if len(word) == 2 else tuple(word)
                            for word in he if isinstance(word, list)
                            and len(word) in [2, 5] }
    assert { (*ref, segment) for ref, starts in divided.items()
             for segment in range(len(starts)) } <= translated
    assert { (*ref, segment) for ref, segment in suffixed } <= translated


@pytest.mark.parametrize('scroll', scrolls)
def test_continuation_markers_sit_at_the_edges_of_a_ref_list(built, scroll):
    """An empty ref stands in for a neighbouring piece, so it only makes sense
    leading or trailing -- and a piece is never only markers."""
    for ref, _, sub in fragments(scroll):
        for text, he, *_ in sub["en"]:
            inner = he[1:-1] if len(he) > 1 else []
            assert [] not in inner, (ref, text, he)
            assert any(word != [] for word in he) or len(he) == 0, (ref, text, he)


@pytest.mark.parametrize('scroll', scrolls)
def test_each_broken_piece_is_answered_by_the_next_one(built, scroll):
    """A piece that continues into the fragment after it must be picked up by a
    piece that continues from the one before, and vice versa -- reading in
    order, they alternate."""
    marked = [ (ref, text, he) for ref, _, sub in fragments(scroll)
               for text, he, *_ in sub["en"]
               if len(he) > 0 and (he[0] == [] or he[-1] == []) ]
    expecting = False
    for ref, text, he in marked:
        assert (he[0] == []) == expecting, (ref, text, he)
        expecting = he[-1] == [] and len(he) > 1
    assert not expecting, "a piece continues into nothing"


@pytest.mark.parametrize('scroll', scrolls)
def test_a_verses_words_are_numbered_straight_through(built, scroll):
    """indexOfFirstWord picks up exactly where the verse left off on the line
    before, so a verse's words number continuously however many lines it
    crosses -- and a verse starts at nought."""
    seen = {}
    for page, lines in enumerate(pages(scroll), 1):
        for line_num, line in enumerate(lines):
            words = {}
            for sub in parts(line):
                words[sub["verseIndex"]] = \
                    words.get(sub["verseIndex"], 0) + len(sub["he"])
            for i, verse in enumerate(line["verses"]):
                if i not in words:
                    continue
                key = (verse["book"], verse["chapter"], verse["verse"])
                assert verse["indexOfFirstWord"] == seen.get(key, 0), \
                       (key, page, line_num)
                seen[key] = seen.get(key, 0) + words[i]


@pytest.mark.parametrize('scroll', scrolls)
def test_book_counts_the_pages_and_their_lines(built, scroll):
    """`standardNumLines` and `variantNumLines` together give every page's line
    count, which is what the reader leaves room for before it lays a page out."""
    data, all_pages = book_data(scroll), pages(scroll)
    assert data["pageCount"] == len(all_pages)
    for page, lines in enumerate(all_pages, 1):
        expected = data["variantNumLines"].get(str(page),
                                               data["standardNumLines"])
        assert len(lines) == expected
    assert data["standardNumLines"] not in data["variantNumLines"].values()


@pytest.mark.parametrize('scroll', scrolls)
def test_lookup_points_at_the_verse_it_claims(built, scroll):
    lookup = verse_lookup(scroll)
    all_pages = pages(scroll)
    for book, chapters in lookup.items():
        for chapter, verses in chapters.items():
            for verse, refs in verses.items():
                assert refs, (book, chapter, verse)
                for page, line_num, index in refs:
                    line = all_pages[page-1][line_num]
                    found = line["verses"][index]
                    assert [found["book"], found["chapter"], found["verse"]] == \
                           [int(book), int(chapter), int(verse)]


def special_layout_of(scroll, line):
    """The special layout of ours which every verse of a line is in, if there is one"""
    verses = [ (v["book"], v["chapter"], v["verse"]) for v in line["verses"] ]
    return next((special for special in special_layouts.get(scroll, [])
                 if verses and all(special.first <= verse <= special.last
                                   for verse in verses)), None)


@pytest.mark.parametrize('scroll', scrolls)
def test_books_are_separated_by_empty_lines(built, scroll):
    """Five lines are left empty before each book but the first, and in our own
    layouts, the only others are next to a row of a song."""
    lines = [ line for page in pages(scroll) for line in page ]
    empty = [ i for i, line in enumerate(lines) if len(parts(line)) == 0 ]
    starts = [ i for i, line in enumerate(lines) for verse in line["verses"]
               if (verse["chapter"], verse["verse"],
                   verse["indexOfFirstWord"]) == (1, 1, 0) ]
    assert len(starts) == len(all_books[scroll])
    between = [ i for start in starts[1:] for i in range(start-5, start) ]
    assert set(between) <= set(empty)
    if scroll in other_books:
        assert all(special_layout_of(scroll, lines[i-1]) or
                   special_layout_of(scroll, lines[i+1])
                   for i in set(empty) - set(between))


def check_spans_are_in(scroll, listed):
    """Each aliyah runs forwards between two verses of the scroll."""
    lookup = verse_lookup(scroll)
    for key, (book, begin, end) in listed.items():
        assert begin <= end, key
        for chapter, verse in [begin, end]:
            assert lookup[str(book)][str(chapter)][str(verse)], key


@pytest.mark.parametrize('scroll', scrolls)
def test_every_aliyah_of_every_parashah_is_placed_in_the_scroll(built, scroll):
    """The `aliyahLookup` holds every way hebcal divides every parashah, each
    aliyah placed at verses of the scroll."""
    listed = {}
    for parashah, divisions in book_data(scroll)["aliyahLookup"].items():
        assert divisions
        for division, aliyot in divisions.items():
            assert aliyot
            for num, span in aliyot.items():
                listed[(parashah, division, num)] = span
    check_spans_are_in(scroll, listed)


@pytest.mark.parametrize('scroll', scrolls)
def test_every_holiday_reading_is_placed_in_the_scroll(built, scroll):
    """The `holidayLookup` holds every reading hebcal lists for a holiday
    under hebcal's own key, each aliyah placed at verses of the scroll.
    A day which reads nothing of the Torah is listed with no aliyot at
    all, so that `constants.ts` is shown every reading there is.

    Nothing more is asked of them than that. A holiday's aliyot are read on
    the day rather than in the order of the scroll, so unlike the parashiyot
    they need not follow one another and need not run forwards -- see
    `HolidayLookup` in `data.ts`.
    """
    holidays = book_data(scroll)["holidayLookup"]
    assert set(holidays) == \
        set(holiday_readings() if scroll == 'torah'
            else megillah_readings(scroll))

    listed = { (name, num): span
               for name, aliyot in holidays.items()
               for num, span in aliyot.items() }
    check_spans_are_in(scroll, listed)


def listed_haftarot(data):
    """Every part of every haftarah in a book file, by reading, year (or `None`
    for a holiday), custom, and number."""
    found = { (name, year, custom, num): span
              for name, years in data["haftarahLookup"].items()
              for year, customs in years.items()
              for custom, parts in customs.items()
              for num, span in parts.items() }
    found.update({ (name, None, custom, num): span
                   for name, customs in data["holidayHaftarahLookup"].items()
                   for custom, parts in customs.items()
                   for num, span in parts.items() })
    return found


@pytest.mark.parametrize('scroll', scrolls)
def test_every_haftarah_is_placed_in_the_scroll(built, scroll):
    """Each part of a haftarah is placed at verses of the scroll."""
    check_spans_are_in(scroll, listed_haftarot(book_data(scroll)))


def test_every_part_of_every_haftarah_is_in_one_scroll(built):
    """The parts of a haftarah can be in different scrolls, but between them
    every part is there exactly once, and every parashah has a haftarah."""
    found = [ key for scroll in scrolls
              for key in listed_haftarot(book_data(scroll)) ]
    expected = [ (name, str(year), custom, str(num))
                 for name, years in parashah_haftarot().items()
                 for year, customs in years.items()
                 for custom, parts in customs.items()
                 for num in range(1, len(parts) + 1) ]
    expected += [ (name, None, custom, str(num))
                  for name, customs in holiday_haftarot().items()
                  for custom, parts in customs.items()
                  for num in range(1, len(parts) + 1) ]
    assert sorted(found, key=str) == sorted(expected, key=str)
    assert { name for name, year, custom, num in found
             if (year, custom, num) == ('0', 'ashkenazi', '1') } == \
           set(parashah_divisions())


@pytest.mark.parametrize('scroll', scrolls)
def test_every_alias_stands_for_a_reading_that_is_there(built, scroll):
    """Each of `holidayAliases` names a reading the `holidayLookup` holds, so
    that following one always arrives somewhere."""
    data = book_data(scroll)
    for alias, key in data["holidayAliases"].items():
        assert key in data["holidayLookup"], alias
        assert alias not in data["holidayLookup"], alias


@pytest.mark.parametrize('scroll', scrolls)
def test_the_parashiyot_tile_the_scroll_in_order(built, scroll):
    """Every scroll read in parashiyot is covered by them exactly once: each
    full kriyah runs straight through its parashah, and each parashah picks up
    where the one before it left off. This is what lets the nav bar find the
    parashah a verse belongs to by looking for the last one to begin at or
    before it.

    A doubled parashah is not part of that run -- it covers the same verses as
    the two it joins, and is listed before them so that the singles are what
    the nav bar settles on.
    """
    aliyot = book_data(scroll)["aliyahLookup"]
    joins = { name: parashah["joins"]
              for name, parashah in parashah_divisions().items() } \
            if scroll == 'torah' else {}
    assert set(aliyot) == set(joins)

    def begin(span):
        """The [book, chapter, verse] an aliyah begins at."""
        book, first, _ = span
        return [book, *first]

    def end(span):
        """The [book, chapter, verse] an aliyah ends at."""
        book, _, last = span
        return [book, *last]

    def run_through(parashah):
        """A parashah's full kriyah, aliyah by aliyah. The maftir repeats the
        end of the seventh rather than following it, so it is no part of it."""
        full = aliyot[parashah]["full"]
        run = [ full[str(num)] for num in range(1, 9) if str(num) in full ]
        for before, after in zip(run, run[1:]):
            assert end(before) < begin(after), parashah
        if "M" in full:
            last = str(len(run))
            assert begin(full[last]) <= begin(full["M"])
            assert end(full["M"]) == end(full[last])
        return run

    ends_at = None
    for parashah, parts in joins.items():
        run = run_through(parashah)
        if parts:
            # The pair takes in its two parashiyot and nothing besides
            first, second = (run_through(part) for part in parts)
            assert begin(run[0]) == begin(first[0])
            assert end(run[-1]) == end(second[-1])
            continue
        if ends_at is not None:
            assert ends_at < begin(run[0]), parashah
        ends_at = end(run[-1])


def test_the_decalogue_reads_its_four_commandments_as_one_verse(built):
    """Exodus 20:13 and Deuteronomy 5:17 each hold four sentences, one per
    commandment, where every other verse in the scroll holds one."""
    torah = pages('torah')
    for page, line_num, chapter, verse in [(84, 13, 20, 13), (209, 8, 5, 17)]:
        line = torah[page-1][line_num-1]
        assert [ (v["chapter"], v["verse"]) for v in line["verses"] ][-1] == \
               (chapter, verse)
        # Two sentences of it fall on this line -- "you shall not murder", then
        # the start of "you shall not commit adultery" -- and both are that one
        # verse, not one verse each.
        assert [ sub["verseIndex"] for sub in parts(line) ][-2:] == \
               [len(line["verses"])-1, len(line["verses"])-1]


@cache
def book_words(title, number=1):
    """Every word of a book as MAM has it, given its number within its scroll"""
    return read_book(number, title)[0]


@cache
def mam_words(scroll):
    """Every word of the scroll as MAM has it"""
    return [ word for number, (_, title) in enumerate(all_books[scroll], 1)
             for word in book_words(title, number) ]


@pytest.mark.parametrize('scroll', scrolls)
def test_every_word_of_mam_is_laid_out_once_in_order(built, scroll):
    want = [ (word.verse, word.text) for word in mam_words(scroll) ]
    got = []
    for _, line, sub in fragments(scroll):
        verse = line["verses"][sub["verseIndex"]]
        got += [ ((verse["book"], verse["chapter"], verse["verse"]),
                  re.sub(r'^[\s׀׆]+|[\s׀]+$', '', word)) for word in sub["he"] ]
    assert got == want


@pytest.mark.parametrize('scroll', other_books)
def test_no_line_is_wider_than_the_page(built, scroll):
    assert book_data(scroll)["pageWidth"] == page_width()
    fixed = { page: pages["width"] for pages in book_data(scroll).get("fixedWidthPages", [])
              for page in range(pages["first"], pages["last"] + 1) }
    squeezed = 0
    for page, lines in enumerate(pages(scroll), 1):
        for line_num, line in enumerate(lines):
            special = special_layout_of(scroll, line)
            if special and special.own_page:
                # The site sizes this page by itself
                continue
            texts = [ ' '.join(''.join(word for part in fragment
                                       for word in part["he"])
                               for fragment in column)
                      for column in line["text"] ]
            # Between two columns is the `--column-gap` of `main.css`, 2em here
            width = sum(text_width(heFont, ktiv(text).strip(), heFont)
                        for text in texts) + 2 * (len(texts) - 1)
            if page in fixed and len(texts) == 2 and width > fixed[page]:
                # The site squeezes these to fit, but none should need it by much
                assert width < 31, (page, line_num)
                squeezed += 1
                continue
            assert width <= fixed.get(page, page_width()) + 1e-6, (page, line_num)
    assert squeezed <= 40


@pytest.mark.parametrize('scroll', scrolls)
def test_special_letters_and_marks_are_on_the_right_words(built, scroll):
    want = [ (word.verse, word.ktiv[consonant], how)
             for word in mam_words(scroll) for consonant, how in word.letters ]
    want_marks = [ (word.verse, word.text, how) for word in mam_words(scroll)
                   for how, is_so in [("paseq", word.paseq),
                                      ("remote-legarmeh", word.remote_legarmeh),
                                      ("early-silluq", word.early_silluq),
                                      ("implied-maqaf", word.implied_maqaf)]
                   if is_so ]
    got, got_marks = [], []
    for lines in pages(scroll):
        for line in lines:
            words = []
            for part in parts(line):
                verse = line["verses"][part["verseIndex"]]
                words += [ ((verse["book"], verse["chapter"], verse["verse"]),
                            re.sub(r'^[\s׀׆]+|[\s׀]+$', '', word))
                           for word in part["he"] ]
            for letter in line.get("specialLetters", []):
                verse, word = words[letter["word"]]
                got.append((verse, ktiv(word).strip()[letter["consonant"]],
                            letter["type"]))
            got_marks += [ (*words[mark["word"]], mark["type"])
                           for mark in line.get("specialMarks", []) ]
    assert got == want
    assert got_marks == want_marks


def test_decTropes_differ_only_in_their_marks(built):
    """And are only where there are two of them. The Decalogue is numbered like
    the lower one, so every other verse has a sof pasuq in it."""
    letters = lambda he: re.sub(r'[^א-ת]', '', he)
    verses, without_end = set(), { 'lower': set(), 'upper': set() }
    for scroll in scrolls:
        ends = { name: {} for name in without_end }
        for lines in pages(scroll):
            for line in lines:
                words = [ ((verse["book"], verse["chapter"], verse["verse"]), word)
                          for part in parts(line)
                          for verse in [line["verses"][part["verseIndex"]]]
                          for word in part["he"] ]
                entries = { e["word"]: e for e in line.get("decTrope", []) }
                for i, (verse, both) in enumerate(words):
                    if i in entries:
                        verses.add((scroll, *verse))
                    for name in ends:
                        only = entries.get(i, {}).get(name, both)
                        assert letters(only) == letters(both)
                        assert only.count('׀') <= both.count('׀')
                        ends[name][verse] = ends[name].get(verse) or '׃' in only
        for name in ends:
            without_end[name] |= { (scroll, *v) for v, end in ends[name].items()
                                   if not end }
    assert verses == { ('torah', 1, 35, 22),
        *[ ('torah', 2, 20, v) for v in [2, 3, 4, 5, 6, 8, 9, 10, 13] ],
        *[ ('torah', 5, 5, v) for v in [6, 7, 8, 9, 10, 12, 13, 14, 15, 17] ] }
    assert without_end['lower'] == { ('torah', 2, 20, 2), ('torah', 5, 5, 6) }


def test_remote_legarmehs_are_those_wickes_lists():
    """On p. 34, besides Proverbs 1:10, which has a pazer in MAM"""
    found = { (title, word.verse[1:]) for title in mam_files
              for word in book_words(title) if word.remote_legarmeh }
    assert found == { ('Psalms', (45, 13)) } | { ('Psalms', (psalm, 1)) for psalm in
        [26, 27, 35, 37, 72, 103, 106, 111, 112, 113, 135, 138, 144, 147, 148, 149, 150] }


def test_early_silluqs():
    found = [ (title, word.verse[1:]) for title in mam_files
              for word in book_words(title) if word.early_silluq ]
    assert sorted(found) == [('I Kings', (7, 37)), ('Job', (4, 12))]


def test_some_well_known_special_letters():
    """That the templates for these are still what we think they are"""
    found = { (title, word.verse[1:], word.ktiv[consonant], how)
              for title in ['Genesis', 'Leviticus', 'Deuteronomy', 'Judges']
              for word in book_words(title)
              for consonant, how in word.letters }
    assert { ('Genesis', (1, 1), 'ב', 'big'), ('Leviticus', (1, 1), 'א', 'small'),
             ('Deuteronomy', (6, 4), 'ע', 'big'),
             ('Deuteronomy', (6, 4), 'ד', 'big'),
             ('Judges', (18, 30), 'נ', 'raised') } <= found


@pytest.mark.parametrize('title, verse, start', [
    # Where our numbering isn't the same as that of MAM
    ('Exodus', (20, 3), 'לא יהיה'), ('Exodus', (20, 13), 'לא תרצח'),
    ('Deuteronomy', (5, 7), 'לא יהיה'), ('Joshua', (21, 38), 'וממטה גד'),
    ('I Samuel', (24, 1), 'ויעל דוד'), ('I Samuel', (24, 2), 'ויהי כאשר'),
    ('Jeremiah', (31, 1), 'בעת ההיא'), ('Jeremiah', (31, 2), 'כה אמר') ])
def test_verses_are_numbered_as_in_our_other_sources(title, verse, start):
    words = [ word.ktiv for word in book_words(title)
              if word.verse[1:] == verse ]
    assert ' '.join(words).startswith(start)
