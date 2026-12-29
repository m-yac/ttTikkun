"""Reading, matching, and laying out the words of MAM."""

from dataclasses import replace
import re

import pytest

from tikkunio_plus_unfoldingWord.describe_layouts import (
    ENTIRELY, SAME, SOMEWHAT, differences, document, highlighted)
from tikkunio_plus_unfoldingWord.layout import (GAP, LINES_PER_PAGE, SPACE, fixed_width_pages,
                                                break_lines, own_lines, page_width,
                                                word_width)
from tikkunio_plus_unfoldingWord.match_words import match
from tikkunio_plus_unfoldingWord.miqra import (PETUCHA, SETUMA, Word, notation,
                                               read_book, read_verse)
from tikkunio_plus_unfoldingWord.special_layouts import (
    FIRST_ALONE, LAST_ALONE, MAX_COLUMN_WIDTH, MAX_COUPLET_WIDTH, brick,
    choose_triplets, triplet_rows, column_width, divide_column, halves_of_verses,
    last_word_apart,
    name_then_rest, number_after_each_gap, one_word_after_each_gap, couplets_and_triplets,
    special_layouts, two_columns)


def t(name, *args, **kwargs):
    """A template, in the same form as MAM-parsed"""
    params = { **{ str(i): arg for i, arg in enumerate(args, 1) }, **kwargs }
    return { "tmpl_name": name, **({ "tmpl_params": params } if params else {}) }

def kq(ketiv, kri):
    return t('כו״ק', ketiv, kri)

LEGARMEH, PASEQ = t('מ:לגרמיה-2'), t('מ:פסק')


def test_ketiv_and_kri_in_either_order():
    assert notation(kq('אב', 'אג')) == 'אב#[אג]'
    assert notation(t('קו״כ', 'אב', 'אג')) == 'אב#[אג]'


def test_a_maqaf_or_paseq_after_a_kri_is_moved_outside_of_it():
    assert notation([kq('אב', 'אג־'), 'ד']) == 'אב#[אג]־ד'
    [word, _] = read_verse((1, 1, 1), [kq('אב', ['אג', PASEQ]), 'ד'])
    assert (word.text, word.line, word.paseq) == ('אב#[אג]', True, True)


def test_a_ketiv_and_kri_of_several_words():
    assert notation(kq('א ב', 'ג ד')) == 'א#[ג] ב#[ד]'
    assert notation(kq('א ב', 'ג־ד')) == 'א#[ג]־ב#[ד]'
    assert notation([kq('א ב', 'אב־'), 'ג']) == 'א#[אב] ב#[]־ג'
    assert notation(kq('א', 'ב ג')) == 'א#[ב ג]'


def test_words_only_written_or_only_read():
    written, read = read_verse((1, 1, 1), [
        t('כתיב ולא קרי', '(אב)', 'אב'), ' ', t('קרי ולא כתיב', '[גד]', 'גד')])
    assert (written.ktiv, written.kri) == ('אב', '')
    assert (read.ktiv, read.kri) == ('', 'גד')
    assert word_width(read) == 0


def test_breaks_and_marks_belong_to_the_word_before():
    words = read_verse((1, 1, 1), ['א', t('ססס', 'פסקא באמצע פסוק'), 'ב', PASEQ,
                                   'ג', LEGARMEH, ' ד', t('פפ')])
    assert [ (word.text, word.gap, word.line, word.paseq) for word in words ] == \
           [('א', SETUMA, False, False), ('ב', None, True, True),
            ('ג', None, True, False), ('ד', PETUCHA, False, False)]


def test_a_legarmeh_is_remote_only_if_a_line_or_title_ends_after_the_first_word():
    def remote(*text):
        return [ word.remote_legarmeh for word in read_verse((1, 1, 1), list(text)) ]
    title = 'אין פרשה לאחר הכותרת'
    assert remote('אב', t('מ:מקף אפור'), 'ג', LEGARMEH, t('ר3'), 'ד') == \
           [False, True, False]
    assert remote('א', LEGARMEH, t('נוסח', t('ר1'), 'ב'), 'ג') == [True, False]
    assert remote(t('נוסח', ['א', LEGARMEH], title), ' ב') == [True, False]
    assert remote(t('נוסח', ['א', LEGARMEH], 'ב'), ' ג') == [False, False]
    assert remote('א', LEGARMEH, t('ר0'), 'ב') == [False, False]
    assert remote('א', PASEQ, t('ר1'), 'ב') == [False, False]
    assert remote('א ב', LEGARMEH, t('ר1'), 'ג') == [False, False, False]


def test_each_of_two_decTropes_is_kept():
    [a, b, c] = read_verse((1, 1, 1), [
        t('מ:כפול', **{ 'כפול': ['אַ֣֖־', 'ב֣֖', LEGARMEH], 'א': 'אַ֖־ב֖',
                        'ב': ['אַ֣ ב֣', LEGARMEH] }), ' ג'])
    assert [ (word.text, word.line) for word in [a, b, c] ] == \
           [('אַ֣֖־', False), ('ב֣֖', True), ('ג', False)]
    assert [ (word.decTropes['lower'].text, word.decTropes['lower'].line)
             for word in [a, b, c] ] == [('אַ֖־', False), ('ב֖', False), ('ג', False)]
    assert [ (word.decTropes['upper'].text, word.decTropes['upper'].line)
             for word in [a, b, c] ] == [('אַ֣', False), ('ב֣', True), ('ג', False)]


def test_a_dehi_or_tsinnor_is_repeated_on_the_stressed_syllable():
    assert notation(t('מ:דחי', 'שָׁ֭מֶיךָ', 'שָׁ֭מֶ֭יךָ')) == 'שָׁ֭מֶ֭יךָ'
    assert notation(t('מ:צינור', 'בָטַחְתִּי֮', 'בָטַ֮חְתִּי֮')) == 'בָטַ֮חְתִּי֮'


def test_an_early_silluq_is_noted():
    [a, b] = read_verse((1, 1, 1), ['א ', t('מ:סילוק לפני געיה', 'מֶֽנְהֽוּ', 'מֽנהו'), '׃'])
    assert (a.early_silluq, b.early_silluq, b.text) == (False, True, 'מֶֽנְהֽוּ׃')


def test_an_implied_maqaf_is_still_a_maqaf():
    words = read_verse((1, 1, 1), ['אב', t('מ:מקף אפור'), 'גד־הו'])
    assert [ (word.text, word.implied_maqaf) for word in words ] == \
           [('אב־', True), ('גד־', False), ('הו', False)]


def test_special_letters_are_indexed_by_consonant():
    def special(name, letter):
        return t('מ:אות-מיוחדת-במילה', ['אַבְ', t(name, letter), 'ד'], 'אַבְגּד')
    words = read_verse((1, 1, 1), [special('מ:אות-ג', 'גּ'), ' ',
                                   special('מ:אות-ק', 'גּ'), ' ',
                                   special('מ:אות תלויה', 'גּ')])
    assert [ (word.text, word.letters) for word in words ] == \
           [('אַבְגּד', [(2, 'big')]), ('אַבְגּד', [(2, 'small')]),
            ('אַבְגּד', [(2, 'raised')])]


def test_notes_are_not_part_of_the_text():
    note = [t('מ:אות-ג', 'ס'), t('ש'), 'גד']
    assert notation(t('נוסח', 'אב', note)) == 'אב'


def test_a_template_we_have_never_seen_is_an_error():
    with pytest.raises(Exception, match='unhandled template'):
        notation(t('חדש', 'אב'))


def words_like(*texts):
    return [ Word(text, (1, 1, 1)) for text in texts ]


def test_every_line_fits_and_every_word_is_on_one():
    words = words_like(*['אבגד'] * 50)
    words[20].gap = SETUMA
    width = 5.5 * word_width(words[0])
    lines = break_lines(words, width)
    assert [ start for start, _, _ in lines ] == \
           [0] + [ end for _, end, _ in lines[:-1] ]
    assert lines[-1][1] == len(words)
    for start, end, indented in lines:
        used = sum(map(word_width, words[start:end])) - SPACE
        if indented:
            used += GAP
        if start <= 20 < end - 1:
            used += GAP - SPACE
        assert used <= width


def test_a_petucha_is_left_enough_space():
    words = words_like(*['אבגד'] * 10)
    # Exactly two full lines, which would leave no sign of the petucha
    lines = break_lines(words, 5 * word_width(words[0]))
    start, end, _ = lines[-1]
    assert 5 * word_width(words[0]) - \
           (sum(map(word_width, words[start:end])) - SPACE) >= GAP


def test_a_filled_last_line_has_no_space_for_a_petucha():
    words = words_like(*['אבגד'] * 10)
    words[-1].gap = SETUMA
    lines = break_lines(words, 5 * word_width(words[0]), fill_last=True)
    assert lines == [(0, 5, False), (5, 10, False)]


def test_one_word_goes_after_each_gap():
    words = words_like(*'אבגדהוז')
    words[1].gap = words[3].gap = words[6].gap = SETUMA
    a, b, c, d, e, _, _ = words
    # The rest is left to be laid out as usual
    assert one_word_after_each_gap(words) == [[[[a, b], [c]]], [[[d], [e]]]]


def test_a_number_of_two_words_goes_after_a_gap_together():
    words = words_like('א', 'ב', 'ג', 'ד', 'עשר', 'ה', 'ו', 'ועשרים', 'ז')
    words[0].gap = words[2].gap = words[5].gap = words[8].gap = SETUMA
    a, b, c, d, ten, e, f, twenty, _ = words
    assert number_after_each_gap(words) == [
        [[[a], [b]]], [[[c], [d, ten]]], [[[e], [f, twenty]]]]


def test_the_times_of_ecclesiastes():
    words, _ = read_book(1, 'Ecclesiastes')
    [times] = special_layouts['ecclesiastes']
    start, rows = times.find(words)
    assert words[start].verse == (1, 3, 2)
    written = [ [ ' '.join(word.ktiv for word in fragment) for fragment in column ]
                for [column] in rows ]
    assert len(written) == 28
    assert written[:4] == [['עת ללדת', 'ועת'], ['למות', 'עת'], ['לטעת', 'ועת'],
                           ['לעקור נטוע', 'עת']]
    assert written[-1] == ['שלום', 'מה']
    assert { left for _, left in written[:-1] } == {'עת', 'ועת'}


def test_two_columns():
    a, b, c, d, e, f = words = words_like(*'אבגדהו')
    a.gap = d.gap = SETUMA
    c.ends_row = True
    f.gap = PETUCHA
    assert two_columns(words) == [[[[a]], [[b, c]]], [[[d]], [[e, f]]]]
    c.ends_row = False
    with pytest.raises(Exception, match='3 column'):
        two_columns(words)


def test_a_wide_column_is_divided_at_its_first_remote_accent():
    zaqef, etnahta, tipeha = 'אבגד\u0594', 'אבגד\u0591', 'אבגד\u0596'
    def divided(*texts):
        return [ len(part) for part in divide_column(words_like(*texts)) ]
    assert divided(zaqef, 'אבגד') == [2]
    # An etnahta comes before a zaqef, even one closer to the center
    assert divided(etnahta, *['אבגד'] * 3, zaqef, *['אבגד'] * 5) == [1, 9]
    # Of several zaqefs, the one closest to the center
    assert divided(zaqef, *['אבגד'] * 3, zaqef, *['אבגד'] * 5) == [5, 5]
    # An accent on the last word is no place to divide it, nor is any near one
    assert divided(*['אבגד'] * 4, tipeha, *['אבגד'] * 4, etnahta) == [10]


def test_differences_are_as_small_as_possible():
    a, b, c, d, e = words_like(*'אבגדה')
    assert differences([[a, b], [c], [d, e]], [[a], [b], [c], [d, e]]) == \
           [([[a, b]], [[a], [b]])]
    assert differences([[a, b], [c, d], [e]], [[a, b, c], [d], [e]]) == \
           [([[a, b], [c, d]], [[a, b, c], [d]])]


def test_what_differs_is_highlighted():
    assert highlighted(['א ב'], ['א', 'ב']) == ['א ב', 'א **<ins>/</ins>** ב']
    assert highlighted(['א', 'ב'], ['א', 'ב ג ד']) == ['א / ב', 'א / ב **<ins>ג ד</ins>**']


def test_layouts_are_described_by_how_they_differ_then_in_order():
    text = document([(SAME, (1, 1, 1), 'c'), (SOMEWHAT, (2, 1, 1), 'b'),
                     (SOMEWHAT, (1, 9, 1), 'a')])
    assert text.endswith(f'## {SOMEWHAT}\n\na\nb\n## {SAME}\n\nc')
    assert ENTIRELY not in text


def test_layouts_described_the_same_way_are_combined():
    text = document([(SAME, (i, 1, 1), f'### {title}\n\n{body}\n') for i, (title, body) in
                     enumerate([('A', 'x'), ('B', 'x'), ('C', 'x'), ('D', 'y'), ('E', 'x')])])
    assert text.endswith('### A, B, and C\n\nx\n\n### D\n\ny\n\n### E\n\nx\n')


def test_the_end_of_a_row_belongs_to_the_word_before():
    words = read_verse((1, 1, 1), ['א', t('ר3'), 'ב', t('ר1'), 'ג'])
    assert [ (word.text, word.ends_row) for word in words ] == \
           [('א', True), ('ב', False), ('ג', False)]


def test_the_song_of_asaph():
    words, _ = read_book(1, 'I Chronicles')
    [_, song, *_] = special_layouts['chronicles']
    _, rows = song.find(words)
    written = [ [ ' '.join(word.ktiv for word in fragment) for [fragment] in row ]
                for row in rows ]
    assert len(written) == 31
    assert written[0] == ['הודו ליהוה קראו בשמו', 'הודיעו בעמים עלילתיו']
    # Where the verses start being in the second column
    assert written[22] == ['השתחוו ליהוה בהדרת קדש', 'חילו מלפניו כל הארץ']
    assert written[-1] == ['מן העולם ועד העלם ויאמרו כל העם אמן', 'והלל ליהוה']

    # It's all on one page, and nothing else is, with an empty line before it, after
    # 16:22, and after it
    [page] = [ page for page in own_lines(words, [song])
               if any(len(line.columns) == 2 for line in page) ]
    assert [ line.columns for line in page if line.words ] == rows
    assert [ i for i, line in enumerate(page) if not line.words ] == [0, 16, 33]


def test_the_song_of_david():
    words = read_book(1, 'I Samuel')[0] + read_book(2, 'II Samuel')[0]
    [_, _, song, _] = special_layouts['samuel']
    _, rows = song.find(words)
    written = [ [ ' '.join(word.ktiv for word in fragment) for [fragment] in row ]
                for row in rows ]
    assert len(written) == 57
    assert written[:4] == [['וידבר דוד ליהוה', 'את דברי השירה הזאת'],
                           ['ביום הציל יהוה אתו', 'מכף כל איביו ומכף שאול'],
                           ['ויאמר יהוה סלעי ומצדתי', 'ומפלטי לי'],
                           ['אלהי צורי אחסה בו', 'מגני וקרן ישעי']]
    # Just narrow enough not to be divided
    assert ['יגלו מסדות תבל', 'בגערת יהוה מנשמת רוח אפו'] in written
    assert written[-1] == ['ועשה חסד למשיחו', 'לדוד ולזרעו עד עולם']
    assert all(column_width(column) <= MAX_COLUMN_WIDTH
               for row in rows for [column] in row)

    # It's all on one page, even though that makes it longer than any other, and
    # nothing else is, with an empty line before and after it
    pages = own_lines(words, [song])
    [page] = [ page for page in pages
               if any(len(line.columns) == 2 for line in page) ]
    assert [ line.columns for line in page if line.words ] == rows
    assert [ i for i, line in enumerate(page) if not line.words ] == [0, 58]
    assert all(len(other) <= LINES_PER_PAGE for other in pages if other is not page)


def test_the_lists_of_samuel():
    words, _ = read_book(1, 'I Samuel')
    [tumors, gifts, *_] = special_layouts['samuel']
    def written(special):
        return [ [ ' '.join(word.ktiv for word in fragment) for fragment in column ]
                 for [column] in special.find(words)[1] ]
    assert written(tumors) == [['אשם ליהוה', 'לאשדוד'], ['אחד', 'לעזה'],
                               ['אחד', 'לאשקלון'], ['אחד', 'לגת'], ['אחד', 'לעקרון']]
    rows = written(gifts)
    assert len(rows) == 13
    assert rows[:3] == [['יהוה', 'לאשר'], ['בבית אל', 'ולאשר'], ['ברמות נגב', 'ולאשר']]
    assert rows[-1] == ['בעתך', 'ולאשר']

    # The text carries on after the last row of each, starting on a new line
    lines = [ line for page in own_lines(words, [tumors, gifts]) for line in page ]
    for special, after in [(tumors, 'אחד'), (gifts, 'בחברון')]:
        last = special.find(words)[1][-1]
        [i] = [ i for i, line in enumerate(lines) if line.columns == last ]
        assert lines[i+1].words[0].ktiv == after


def test_the_lots_of_chronicles():
    words, _ = read_book(1, 'I Chronicles')
    [*_, priests, singers] = special_layouts['chronicles']
    def written(special):
        return [ [ ' '.join(word.ktiv for word in fragment) for fragment in column ]
                 for [column] in special.find(words)[1] ]
    rows = written(priests)
    assert len(rows) == 23
    assert rows[:2] == [['ויצא הגורל הראשון ליהויריב', 'לידעיה'], ['השני', 'לחרם']]
    assert rows[-1] == ['שלשה ועשרים', 'למעזיהו']
    rows = written(singers)
    assert len(rows) == 23
    assert rows[:3] == [['ויצא הגורל הראשון לאסף ליוסף', 'גדליהו'],
                        ['השני הוא ואחיו ובניו שנים עשר', 'השלשי'],
                        ['זכור בניו ואחיו שנים עשר', 'הרביעי']]
    assert rows[9] == ['שמעי בניו ואחיו שנים עשר', 'עשתי עשר']
    assert rows[-1] == ['למחזיאות בניו ואחיו שנים עשר', 'לארבעה ועשרים']
    assert all(row[0].endswith(' בניו ואחיו שנים עשר') for row in rows[2:])

    # There's no empty line before either, even though there's a petucha there, and the
    # text carries on after the last row, starting on a new line
    lines = [ line for page in own_lines(words, [priests, singers]) for line in page ]
    for special, after in [(priests, 'ארבעה ועשרים'),
                           (singers, 'לרוממתי עזר בניו ואחיו שנים עשר')]:
        rows = special.find(words)[1]
        [first] = [ i for i, line in enumerate(lines) if line.columns == rows[0] ]
        assert lines[first-1].words and lines[first-1].is_petucha
        last = lines[first + len(rows)]
        assert ' '.join(word.ktiv for word in last.words) == after
        assert last.is_petucha


def test_a_name_then_the_rest_of_its_entry():
    words = words_like('א', 'ב\u0591', 'ג־', 'ד', 'ה', 'ו', 'בני', 'ז', 'ח׃', 'ט', 'י')
    words[4].gap = words[5].gap = SETUMA
    a, b, c, d, e, f, sons, g, h, i, j = words
    # A name goes on after a maqaf or בני, and a word by itself isn't an entry
    assert name_then_rest(words) == [
        [[[a]], [[b]]], [[[c, d]], [[e, f]]], [[[sons, g]], [[h]]], [[[i]], [[j]]]]
    with pytest.raises(Exception, match='only names'):
        name_then_rest([c, d])

    # Several names, then an entry which is only names
    a, b, c, d = words = words_like('א', 'וב', 'וג', 'ד')
    assert name_then_rest(words) == [[[[a, b, c]], [[d]]]]
    b.gap = SETUMA
    assert name_then_rest(words) == [[[[a, b]], [[c, d]]]]


def test_the_warriors_of_david():
    chronicles, _ = read_book(1, 'I Chronicles')
    samuel = read_book(1, 'I Samuel')[0] + read_book(2, 'II Samuel')[0]
    def written(words, special):
        return [ [ ' '.join(word.ktiv for word in fragment) for [fragment] in row ]
                 for row in special.find(words)[1] ]
    in_samuel, in_chronicles = special_layouts['samuel'][-1], special_layouts['chronicles'][0]

    rows = written(samuel, in_samuel)
    assert len(rows) == 31
    # Divided at an etnahta, with no gap there
    assert rows[:2] == [['עשהאל', 'אחי יואב בשלשים'], ['אלחנן', 'בן דדו בית לחם']]
    # Not divided at the gap within it
    assert ['עירא', 'בן עקש התקועי'] in rows
    assert ['אבי עלבון', 'הערבתי'] in rows
    assert ['בני ישן', 'יהונתן'] in rows
    assert ['בני', 'הגדי'] in rows
    assert rows[-1] == ['אוריה', 'החתי']

    rows = written(chronicles, in_chronicles)
    assert len(rows) == 43
    assert rows[0] == ['עשהאל', 'אחי יואב']
    assert ['צלק', 'העמוני'] in rows
    # Divided at a zaqef, only in the verses which say so
    for row in [['אחיה', 'הפלני'], ['ויושפט', 'המתני'], ['ויחא', 'אחיו התיצי'],
                ['ויריבי ויושויה', 'בני אלנעם'], ['נחרי', 'הברתי נשא כלי יואב בן צרויה'],
                ['שמע ויעואל', 'בני חותם הערערי']]:
        assert row in rows
    # The end of a verse with no gap after it, then an entry of only names, along with the next
    assert rows[-2:] == [['ויתמה', 'המואבי'], ['אליאל ועובד', 'ויעשיאל המצביה']]

    # The total is on a line of its own, right after the last row
    lines = [ line for page in own_lines(samuel, [in_samuel]) for line in page ]
    [last] = [ i for i, line in enumerate(lines)
               if line.columns == in_samuel.find(samuel)[1][-1] ]
    assert ' '.join(word.ktiv for word in lines[last+1].words) == 'כל שלשים ושבעה'
    assert lines[last+1].is_petucha

    # The heading is left on the line before, which is on the same page, and there's an
    # empty line after the last row, for its petucha
    [page] = [ page for page in own_lines(chronicles, [in_chronicles])
               if any(len(line.columns) == 2 for line in page) ]
    assert page[0].words[-1].ktiv == 'החילים'
    assert [ line.columns for line in page[1:-1] ] == in_chronicles.find(chronicles)[1]
    assert not page[-1].words


def test_a_verse_is_divided_at_its_main_accent():
    etnahta, zaqef, tipeha = '\u0591', '\u0594', '\u0596'
    def lengths(*texts):
        [[[first], [second]]] = halves_of_verses(words_like(*texts))
        return len(first), len(second)
    assert lengths('א' + tipeha, 'ב' + zaqef, 'ג' + etnahta, 'ד') == (3, 1)
    assert lengths('א' + tipeha, 'ב' + zaqef, 'ג' + zaqef, 'ד') == (2, 2)
    assert lengths('א' + tipeha, 'ב', 'ג') == (1, 2)
    # A gap within the verse comes before any accent, but one at its end doesn't count
    words = words_like('א', 'ב' + etnahta, 'ג')
    words[0].gap = words[2].gap = SETUMA
    assert halves_of_verses(words) == [[[words[:1]], [words[1:]]]]
    with pytest.raises(Exception, match='no accent'):
        halves_of_verses(words_like('א', 'ב' + tipeha))


def test_the_acrostic_of_lamentations():
    words, _ = read_book(1, 'Lamentations')
    [acrostic] = special_layouts['lamentations']
    start, rows = acrostic.find(words)
    assert words[start].verse == (1, 3, 1)
    assert len(rows) == 66
    for verse, [[first], [second]] in enumerate(rows, 1):
        assert { word.verse for word in first + second } == {(1, 3, verse)}
        # None of these need a page of their own
        assert column_width(first) + 2 + column_width(second) <= page_width()
    written = [ [ ' '.join(word.ktiv for word in column) for [column] in row ]
                for row in rows ]
    # Divided at a zaqef, a tipeha, and the only etnahta
    assert written[0] == ['אני הגבר ראה עני', 'בשבט עברתו']
    assert written[1] == ['אותי נהג וילך', 'חשך ולא אור']
    # Divided at a tevir, only in the verses which say so
    assert written[2] == ['אך בי ישב', 'יהפך ידו כל היום']
    assert written[30] == ['כי לא יזנח', 'לעולם אדני']
    assert written[57] == ['רבת אדני ריבי נפשי', 'גאלת חיי']
    assert written[55] == ['קולי שמעת', 'אל תעלם אזנך לרוחתי לשועתי']


def test_every_line_of_a_psalm_ends_a_stich():
    words = read_verse((1, 1, 1), ['א', t('ר0'), 'ב', t('ר1'), 'ג ד', t('ר2'), 'ה',
                                   LEGARMEH, t('ר3'), 'ו'])
    assert [ (word.text, word.ends_stich, word.ends_row, word.line) for word in words ] == \
           [('א', False, False, False), ('ב', True, False, False),
            ('ג', False, False, False), ('ד', True, False, False),
            ('ה', True, True, True), ('ו', False, False, False)]


def test_couplets_and_triplets():
    a, b, c, d, e, f = words = words_like(*'אבגדהו')
    f.verse = (1, 1, 2)
    b.ends_stich = d.ends_stich = True
    assert couplets_and_triplets(words) == [*triplet_rows([[a, b], [c, d], [e]], LAST_ALONE), [[[f]]]]
    # An even number are all pairs, and a triplet comes after any pairs
    a.ends_stich = True
    assert couplets_and_triplets(words) == [[[[a]], [[b]]], [[[c, d]], [[e]]], [[[f]]]]
    c.ends_stich = True
    assert couplets_and_triplets(words) == [[[[a]], [[b]]], *triplet_rows([[c], [d], [e]], LAST_ALONE), [[[f]]]]
    # Nothing goes with a title
    a.ends_row = True
    assert couplets_and_triplets(words) == [[[[a]]], [[[b]], [[c]]], [[[d]], [[e]]], [[[f]]]]


def triplet_of(verse, *lengths):
    stichs = [ words_like(*['אבגד'] * n) for n in lengths ]
    for stich in stichs:
        for word in stich:
            word.verse = (1, 1, verse)
    return stichs


def test_a_triplet_has_its_first_or_last_stich_alone():
    first, second, third = triplet = triplet_of(1, 1, 1, 1)
    assert triplet_rows(triplet, FIRST_ALONE) == [[[first]], [[second], [third]]]
    assert triplet_rows(triplet, LAST_ALONE) == [[[first], [second]], [[[], third]]]


def test_a_triplet_matches_those_close_to_it_if_it_can():
    either, wide_start, wide_end = (1, 1, 1), (9, 1, 1), (1, 1, 9)
    def chosen(*triplets):
        return choose_triplets([ triplet_of(verse, *lengths) for verse, lengths in triplets ])
    assert column_width(triplet_of(1, *wide_start)[0]) > MAX_COUPLET_WIDTH
    # By itself, the last is alone unless this would be much wider, even if it'd fit
    assert chosen((1, either)) == [LAST_ALONE]
    assert chosen((1, (3, 1, 1))) == [FIRST_ALONE]
    # One which can go either way matches one which can't, before or after it
    assert chosen((1, wide_start), (2, either), (5, either)) == [FIRST_ALONE] * 3
    assert chosen((1, either), (4, wide_start)) == [FIRST_ALONE] * 2
    # But not if it's too far away, or if neither can change
    assert chosen((1, wide_start), (6, either)) == [FIRST_ALONE, LAST_ALONE]
    assert chosen((1, wide_start), (2, wide_end)) == [FIRST_ALONE, LAST_ALONE]
    # If neither fits, the narrower one is chosen
    assert chosen((1, (9, 9, 8))) == [FIRST_ALONE]
    assert chosen() == []


def poetry(title, scroll):
    words, _ = read_book(1, title)
    [layout] = special_layouts[scroll]
    start, rows = layout.find(words)
    by_verse = {}
    for row in rows:
        [verse] = { word.verse[1:] for column in row for part in column for word in part }
        by_verse.setdefault(verse, []).append(
            [ ' '.join(word.ktiv for word in part) for column in row for part in column ])
    return words, start, rows, by_verse


def test_the_stichs_of_psalms():
    words, _, rows, verses = poetry('Psalms', 'psalms')
    assert len(verses) == 2527
    # A pair before a new line with no indent, then a pair after it
    assert verses[1, 1] == [['אשרי האיש', 'אשר לא הלך בעצת רשעים'],
                            ['ובדרך חטאים לא עמד', 'ובמושב לצים לא ישב']]
    # A title which is a whole verse, one which isn't, and an odd number of stichs
    assert verses[4, 1] == [['למנצח בנגינות מזמור לדוד']]
    assert verses[16, 1] == [['מכתם לדוד'], ['שמרני אל', 'כי חסיתי בך']]
    assert verses[146, 8] == [['יהוה פקח עורים', 'יהוה זקף כפופים'],
                              ['', 'יהוה אהב צדיקים']]
    assert verses[28, 4] == [['תן להם כפעלם וכרע מעלליהם'],
                             ['כמעשה ידיהם תן להם', 'השב גמולם להם']]

    # A row with one column isn't spread out over its line, and there's an empty line
    # between any two psalms but 114 and 115, where MAM has no break
    lines = [ line for page in own_lines(words, special_layouts['psalms'])
              for line in page ]
    assert all(line.is_petucha == (sum(map(len, line.columns)) == 1)
               for line in lines if line.words)
    empty = [ i for i, line in enumerate(lines) if not line.words ]
    before_psalm = { line.words[0].verse[1] for i in empty if i + 1 < len(lines)
                     for line in [lines[i+1]] if line.words[0].verse[2] == 1 }
    assert set(range(2, 151)) - before_psalm == {115}


def test_the_title_of_every_psalm_ends_a_row():
    _, _, _, verses = poetry('Psalms', 'psalms')
    assert verses[15, 1] == [['מזמור לדוד'], ['יהוה מי יגור באהלך', 'מי ישכן בהר קדשך']]
    assert verses[23, 1] == [['מזמור לדוד'], ['יהוה רעי לא אחסר']]
    assert verses[28, 1] == [['לדוד'], ['אליך יהוה אקרא', 'צורי אל תחרש ממני'],
                             ['פן תחשה ממני', 'ונמשלתי עם יורדי בור']]
    # The only ones which start with "of David" and more on the same row are where that's
    # also part of the title
    of_david = [ psalm for psalm in range(1, 151)
                 for first in [' '.join(verses[psalm, 1][0])]
                 if re.match('(מזמור )?לדוד ', first) and first != 'לדוד מזמור'
                 and first != 'לדוד משכיל' ]
    assert of_david == [3, 34, 38, 63]


def test_a_title_has_to_be_at_the_start_of_its_verse():
    [psalms] = special_layouts['psalms']
    with pytest.raises(Exception, match='does not start with'):
        replace(psalms, titles={ (1, 1, 1): 'מזמור' }).find(read_book(1, 'Psalms')[0])


def test_job_is_only_poetry_in_the_middle():
    words, start, rows, verses = poetry('Job', 'job')
    assert words[start].verse == (1, 3, 2)
    assert rows[-1][-1][0][-1].verse == (1, 42, 6)
    # The prose before and after it is on pages of its own, which aren't as wide
    pages = own_lines(words, special_layouts['job'])
    [fixed] = fixed_width_pages(pages, special_layouts['job'])
    first, last = [ { word.verse[1:] for line in pages[i-1] for word in line.words }
                    for i in (fixed["first"], fixed["last"]) ]
    assert min(first) == (3, 2) and max(last) == (42, 6)
    assert 1 < fixed["first"] and fixed["last"] < len(pages)
    assert all(len(page) <= LINES_PER_PAGE for page in pages)
    assert verses[3, 3] == [['יאבד יום אולד בו', 'והלילה אמר הרה גבר']]


def test_the_last_word_of_each_column_is_apart():
    a, b, c, d = words = words_like(*'אבגד')
    b.gap = SETUMA
    assert last_word_apart(words) == [[[[a], [b]], [[c], [d]]]]


def test_the_kings_of_joshua():
    words, _ = read_book(1, 'Joshua')
    [kings] = special_layouts['joshua']
    _, rows = kings.find(words)
    written = [ [ [ ' '.join(word.ktiv for word in fragment) for fragment in column ]
                  for column in row ] for row in rows ]
    assert len(written) == 16
    assert written[0] == [['מלך יריחו', 'אחד'], ['מלך העי אשר מצד בית אל', 'אחד']]
    assert written[-1] == [['מלך תרצה', 'אחד'], ['כל מלכים שלשים', 'ואחד']]


def test_brick():
    a, b, c, d, e, f, *wide, z = words = words_like(
        *'אבגדהו', *['אבגד'] * 4, 'אבגד\u0594', *['אבגד'] * 4, 'ת')
    for word in [a, c, d, f, wide[-1]]:
        word.gap = SETUMA
    # The second to last segment is divided at its accent, not before its last word
    assert brick(words) == [[[[a], [b]]], [[[c], [d], [e]]],
                            [[[f], wide[:5]]], [[wide[5:], [z]]]]
    f.gap = None
    with pytest.raises(Exception, match='5 segments'):
        brick(words)


def test_the_song_of_deborah():
    words, _ = read_book(1, 'Judges')
    [song] = special_layouts['judges']
    _, rows = song.find(words)
    written = [ [ ' '.join(word.ktiv for word in fragment) for fragment in column ]
                for [column] in rows ]
    assert [ len(row) for row in written ] == [2, 3] * 28 + [2, 2]
    assert written[:3] == [['ותשר דבורה וברק בן אבינעם', 'ביום ההוא'],
                           ['לאמר', 'בפרע פרעות בישראל', 'בהתנדב'],
                           ['עם ברכו יהוה', 'שמעו מלכים האזינו']]
    # Where we follow MAM's table and not its tag
    assert written[32] == ['עם חרף נפשו למות', 'ונפתלי על מרומי']
    assert written[-2:] == [['רקמתים לצוארי שלל', 'כן יאבדו כל אויביך יהוה'],
                            ['ואהביו כצאת השמש בגברתו', 'ותשקט הארץ ארבעים שנה']]


def test_matching_sees_past_differences():
    same = lambda *words: [ (word, word) for word in words ]
    # A kri, a word divided in two, and a missing word
    ours = [('אב', 'גד'), *same('הוז', 'חטי', 'כלמ', 'נסע', 'פצק', 'רשת')]
    theirs = ['גד', 'הו', 'ז', 'חטי', 'כלמ', 'נסע', 'אאא', 'פצק', 'רשת']
    assert match(ours, theirs) == \
           [[0], [1], [1], [2], [3], [4], [], [5], [6]]


def test_a_nun_hafucha_on_either_side_of_a_verse():
    nun, gap = t('מ:נו״ן הפוכה', '׆'), t('ססס')
    [before] = read_verse((1, 1, 1), [nun, gap, 'אב׃'])
    [after] = read_verse((1, 1, 1), ['אב׃', gap, nun])
    assert (before.nun, before.text, before.gap) == (True, 'אב׃', None)
    assert (after.nun, after.text, after.gap) == (False, 'אב׃ ׆', None)
