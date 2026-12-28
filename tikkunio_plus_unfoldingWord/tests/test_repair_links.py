"""Which word a broken link is taken to be for."""

from tikkunio_plus_unfoldingWord.repair_links import repair


def test_the_unclaimed_word_that_looks_the_same():
    # As in I Chronicles 22:19, where the second of two is already linked to
    assert repair([('ב', 1)], [[0], [], [2], [3]], ['א', 'ב', 'ג', 'ב']) == {0: 1}


def test_repeated_words_are_told_apart_by_their_neighbors():
    # As in Deuteronomy 22:15
    words = ['א', 'נער', 'ב', 'ג', 'נער', 'ד']
    assert repair([('נער', 1), ('נער', 4)],
                  [[0], [], [2], [3], [], [5]], words) == {0: 1, 1: 4}
    # Whatever order the English puts them in
    assert repair([('נער', 1), ('נער', 4)],
                  [[3], [], [5], [0], [], [2]], words) == {0: 4, 1: 1}


def test_a_link_takes_the_word_that_is_best_for_it_first():
    # As in II Kings 16:17, where both say ואת but only one is
    words = ['א', 'את', 'ב', 'ג', 'ואת', 'ד']
    assert repair([('ואת', 0), ('ואת', 2)], [[2], [3], [5]], words) == \
           {0: 1, 1: 4}


def test_a_word_can_be_shared_if_there_is_no_other():
    assert repair([('ב', 2)], [[0], [1], []], ['א', 'ב']) == {0: 1}


def test_nothing_is_guessed_without_a_reason():
    # Nothing looks like it
    assert repair([('על', 1)], [[0], []], ['א', 'אל']) == {}
    # Two are equally good
    assert repair([('ב', 1)], [[1], []], ['ב', 'א', 'ב']) == {}
