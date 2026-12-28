"""Reading, matching, and laying out the words of MAM."""

import pytest

from tikkunio_plus_unfoldingWord.layout import (GAP, SPACE, break_lines,
                                                word_width)
from tikkunio_plus_unfoldingWord.match_words import match
from tikkunio_plus_unfoldingWord.miqra import (PETUCHA, SETUMA, Word, notation,
                                               read_verse)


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
