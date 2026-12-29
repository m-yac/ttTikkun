"""The Strong's number and morphology code of each segment of a word."""

from tikkunio_plus_unfoldingWord.affixes import affixes_of
from tikkunio_plus_unfoldingWord.codes import codes_of, segment_codes
from tikkunio_plus_unfoldingWord.miqra import Word


def test_only_the_rest_of_a_word_has_a_number():
    assert segment_codes('c:b:H1004b', 'He,C:R:Ncmsc:Sp3ms', [1, 2, 3]) == \
        ['C', 'R', 'H1004b Ncmsc', 'Sp3ms']
    assert segment_codes('m:H8478', 'He,R:R', [1]) == ['R', 'H8478 R']


def test_an_undivided_affix_stays_with_the_rest():
    assert segment_codes('c:d:H0776', 'He,C:Td:Ncbsa', [1]) == ['C', 'H776 Td:Ncbsa']
    assert segment_codes('b:H7225', 'He,R:Ncfsa') == ['H7225 R:Ncfsa']


def test_a_word_can_have_no_number():
    assert segment_codes('l', 'He,R:Sp3mp') == ['R:Sp3mp']


def test_a_preposition_with_a_suffix_can_have_a_number():
    assert segment_codes('m:H4480a', 'He,R:Sp2mp', [1]) == ['H4480a R', 'Sp2mp']


def test_aramaic_is_marked():
    assert segment_codes('c:H1934', 'Ar,C:Vqp3ms', [1]) == ['Ar,C', 'H1934 Ar,Vqp3ms']


def test_codes_follow_how_words_are_divided_and_matched():
    affixes = affixes_of([('ו\u2060ל\u2060פני\u2060ו', 'He,C:R:Ncbpc:Sp3ms')], [[0]],
                         [Word('ולפניו', (1, 1, 1))])
    uhb = [('c:l:H6440', 'He,C:R:Ncbpc:Sp3ms'), ('H1', 'He,Np'), ('H2', 'He,Np'),
           ('H3', 'He,Np')]
    # The last word is two of ours, and the one before it is two of theirs
    assert codes_of(uhb, [[0], [1], [1], [2, 3]], affixes, { 0: [1, 5] }) == {
        0: ['C', 'H6440 R:Ncbpc', 'Sp3ms'], 1: ['H1 Np + H2 Np'],
        2: ['H3 Np'], 3: ['H3 Np'] }
