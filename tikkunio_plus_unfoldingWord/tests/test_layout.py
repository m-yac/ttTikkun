"""Reading, matching, and laying out the books tikkun.io doesn't have."""

from tikkunio_plus_unfoldingWord.layout import (GAP, SPACE, break_lines,
                                                word_width)
from tikkunio_plus_unfoldingWord.match_words import match
from tikkunio_plus_unfoldingWord.miqra import (PETUCHA, SETUMA, Word, notation,
                                               read_verse)


def kq(first, second, between=' '):
    return f'<span class="mam-kq">{first}{between}{second}</span>'

def k(text):
    return f'<span class="mam-kq-k">({text})</span>'

def q(text):
    return f'<span class="mam-kq-q">[{text}]</span>'


def test_ketiv_and_kri_in_either_order():
    assert notation(kq(k('אב'), q('אג'))) == 'אב#[אג]'
    assert notation(kq(q('אג'), k('אב'))) == 'אב#[אג]'


def test_a_maqaf_or_paseq_after_a_kri_is_moved_outside_of_it():
    assert notation(kq(k('אב'), q('אג־')) + 'ד') == 'אב#[אג]־ד'
    assert notation(kq(k('אב'), q('אג&thinsp;<b>׀</b>')) + ' ד') == 'אב#[אג] ׀ ד'


def test_a_ketiv_and_kri_of_several_words():
    assert notation(kq(k('א ב'), q('ג ד'))) == 'א#[ג] ב#[ד]'
    assert notation(kq(k('א ב'), q('ג־ד'))) == 'א#[ג]־ב#[ד]'
    assert notation(kq(k('א ב'), q('אב־')) + 'ג') == 'א#[אב] ב#[]־ג'
    assert notation(kq(k('א'), q('ב ג'))) == 'א#[ב ג]'


def test_words_only_written_or_only_read():
    written, read = read_verse((1, 1, 1), f'{k("אב")} {q("גד")}')
    assert (written.ktiv, written.kri) == ('אב', '')
    assert (read.ktiv, read.kri) == ('', 'גד')
    assert word_width(read) == 0


def test_breaks_and_marks_belong_to_the_word_before():
    words = read_verse((1, 1, 1),
        'א&nbsp;<span class="mam-spi-samekh">{ס}</span>&nbsp;&nbsp;'
        'ב&thinsp;<b>׀</b> ג&nbsp;<span class="mam-spi-pe">{פ}</span><br>')
    assert [ (word.text, word.gap, word.paseq) for word in words ] == \
           [('א', SETUMA, False), ('ב', None, True), ('ג', PETUCHA, False)]


def test_big_letters_are_indexed_by_consonant():
    [word] = read_verse((1, 1, 1), 'אַבְ<big>גּ</big>ד')
    assert (word.text, word.big) == ('אַבְגּד', [2])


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
    nun = '<span class="mam-spi-invnun">׆</span>'
    [before] = read_verse((1, 1, 1), f'{nun}&nbsp;אב׃')
    [after] = read_verse((1, 1, 1), f'אב׃&nbsp;{nun}&nbsp;')
    assert (before.nun, before.text) == (True, 'אב׃')
    assert (after.nun, after.text) == (False, 'אב׃ ׆')
