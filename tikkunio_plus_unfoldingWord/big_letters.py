"""Find the big letters in the scrolls whose text is from tikkun.io, which doesn't
mark them, using the text from Sefaria, which does."""

from difflib import SequenceMatcher

from .match_words import match
from .miqra import Word, read_book
from .NoIndentEncoder import NoIndent
from .scrolls import tikkun_io_books


def letter_at(theirs, at, ours):
    """The index in `ours` of the letter at an index of `theirs`, given two ways
    to write the same word or words"""
    for i, j, size in SequenceMatcher(None, theirs, ours,
                                      autojunk=False).get_matching_blocks():
        if i <= at < i + size:
            return j + at - i
    raise Exception(f'the big {theirs[at]} of {theirs} is not in {ours}')


def add_big_letters(scroll, pages):
    """Add `bigLetters` to every line which has any, as in `layout.py`"""
    # Each word, along with its line and index within it
    ours = []
    for lines in pages:
        for line in lines:
            words = [ word for column in line["text"] for fragment in column
                      for part in fragment for word in part["he"].value ]
            ours += [ (Word(text, ()), line, i) for i, text in enumerate(words) ]
    theirs = [ word for number, (_, title) in enumerate(tikkun_io_books[scroll], 1)
               for word in read_book(number, title)[0] ]
    matched = match([ (word.ktiv, word.kri) for word, _, _ in ours ],
                    [ word.ktiv for word in theirs ])

    for j, word in enumerate(theirs):
        for big in word.big:
            if len(matched[j]) != 1:
                raise Exception(f'{word.text} of {word.verse} is not one word in '
                                f'the tikkun.io text')
            [i] = matched[j]
            our_word, line, index = ours[i]
            # Theirs may be only a part of ours, as with the ה of הליהוה
            parts = [ k for k in range(len(theirs)) if i in matched[k] ]
            before = sum(len(theirs[k].ktiv) for k in parts if k < j)
            line.setdefault("bigLetters", NoIndent([])).value.append({
                "word": index,
                "consonant": letter_at(''.join(theirs[k].ktiv for k in parts),
                                       before + big, our_word.ktiv) })
