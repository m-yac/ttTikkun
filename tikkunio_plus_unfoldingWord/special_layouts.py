"""The passages which are traditionally written in some special layout, like songs,
for each scroll laid out by `layout.py`. (Those of the Torah and Esther are already
part of what we read from tikkun.io.)

Each of these is where a passage is, and a rule for dividing its words into rows,
where any rule may be shared by several passages. To add one, add it to
`special_layouts`, along with a new rule if none of these fit.
"""

from collections.abc import Callable
from dataclasses import dataclass

from .miqra import PETUCHA, Word

# The words of each fragment of each column of a line, as in `layout.Line`
Row = list[list[list[Word]]]


@dataclass
class SpecialLayout:
    # The first and last verses the rows are made from, each as its book, chapter,
    # and verse
    first: tuple[int, int, int]
    last: tuple[int, int, int]
    # Divides the words of these verses into rows. This may leave out some words at
    # the end, which are then laid out as usual, starting on a new line.
    rows: Callable[[list[Word]], list[Row]]
    # Whether nothing else goes on the same pages, for one whose rows may be wider
    # than the lines around it, since the site sizes each page by itself
    own_pages: bool = False

    def find(self, words):
        """Where this starts in the words of its scroll, and its rows"""
        inside = [ i for i, word in enumerate(words)
                   if self.first <= word.verse <= self.last ]
        if len(inside) == 0:
            raise Exception(f'there is nothing from {self.first} to {self.last}')
        return inside[0], self.rows(words[inside[0]:inside[-1]+1])


# =======
#  Rules
# =======

def one_word_after_each_gap(words):
    """Rows which each have one gap, with a single word after it. As the words on
    either side of a gap are pushed to the edges of the page, this makes a column of
    single words down the left. Whatever comes after the last such row is left out."""
    rows, start = [], 0
    # A gap after the very last word has nothing to go on the other side of it
    for i, word in enumerate(words[:-1]):
        if word.gap is not None and i >= start:
            rows.append([[words[start:i+1], [words[i+1]]]])
            start = i + 2
    return rows


def two_columns(words):
    """Rows of two columns, divided by the gap in each, where MAM marks the end of
    every row, unless there's a petucha there"""
    rows, row = [], [[[]]]
    for i, word in enumerate(words):
        row[-1][0].append(word)
        if word.ends_row or word.gap == PETUCHA or i + 1 == len(words):
            if len(row) != 2:
                raise Exception(f'the row ending in {word.verse} has {len(row)} '
                                f'column(s), not 2')
            rows.append(row)
            row = [[[]]]
        elif word.gap is not None:
            row.append([[]])
    return rows


# ==========
#  Passages
# ==========

# In order, for each scroll which has any
special_layouts = {
    'ecclesiastes': [
        # "A time to be born...", as in the Aleppo Codex, where the last row ends
        # with the first word of 3:9
        SpecialLayout((1, 3, 2), (1, 3, 9), one_word_after_each_gap),
    ],
    'chronicles': [
        # The song of Asaph, with its rows divided as in the Aleppo Codex. From 16:29
        # on, each verse starts in the second column.
        SpecialLayout((1, 16, 8), (1, 16, 36), two_columns, own_pages=True),
    ],
}
