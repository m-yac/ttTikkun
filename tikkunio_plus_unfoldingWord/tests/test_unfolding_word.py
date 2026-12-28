"""Which versions of the ULT can be used."""

import pytest

from tikkunio_plus_unfoldingWord.unfolding_word import translation


def ult(*links):
    """A verse for each of `links`, as the word it names and which occurrence"""
    return '\\c 1\n' + ''.join(
        f'\\v {n} \\zaln-s |x-occurrence="{occurrence}" x-occurrences="1" '
        f'x-content="{word}"\\*\\w word|x-occurrence="1"\\w*\\zaln-e\\*\n'
        for n, (word, occurrence) in enumerate(links, 1))


def uhb(*words):
    return '\\c 1\n' + ''.join(f'\\v {n} \\w {word}|lemma=""\\w*\n'
                              for n, word in enumerate(words, 1))


def test_a_sound_translation_has_nothing_to_note():
    [[entry]], notes = translation('BOOK', ult(('אב', 1)), uhb('אב'))
    assert (entry["he"], notes) == ([0], [])


def test_a_repaired_link_is_noted():
    [[entry]], [note] = translation('BOOK', ult(('אב', 2)), uhb('אב'))
    assert entry["he"] == [0]
    assert note.startswith('BOOK 1:1 "word":') and note.endswith('אב (word 1)')


def test_every_link_which_cannot_be_repaired_is_an_error():
    with pytest.raises(Exception, match='2 problem') as e:
        translation('BOOK', ult(('אב', 1), ('גד', 1), ('הו', 1)),
                    uhb('אב', 'אב', 'אב'))
    assert '1:2' in str(e.value) and '1:3' in str(e.value)


def test_a_missing_verse_is_an_error():
    with pytest.raises(Exception, match='1:2: not translated'):
        translation('BOOK', ult(('אב', 1)), uhb('אב', 'גד'))
