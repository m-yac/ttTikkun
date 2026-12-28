"""Work out which Hebrew word a broken link was meant for.

Each link from the ULT to the UHB names a word and which of its occurrences in
the verse is meant, and is broken if there is no such occurrence. The word it
was meant for should be:

1. one that looks like the word named,
2. one that no other English is linked to, since nearly every word is
   translated - unless there is none, as one word can also be translated by
   English in several places,
3. the nearest to the words that the English around it is linked to, and
4. if that's not enough, the one that looks the most like the word named.

If two words are equally good even then, the link is left broken.
"""

import re
import unicodedata
from difflib import SequenceMatcher
from functools import cache

# The most that the consonants of two words that look alike can differ, from 0
# to 1. This allows for one extra letter in a word of two or more (e.g. את and
# ואת), but not for a different letter in a word of two (e.g. על and אל).
LOOKS_ALIKE = 0.35


@cache
def difference(a, b):
    return 1 - SequenceMatcher(None, a, b, autojunk=False).ratio()

@cache
def plain(word):
    """A word with its marks in a standard order"""
    return unicodedata.normalize('NFD', word.replace('\u2060', ''))

@cache
def consonants(word):
    return re.sub('[^א-ת]', '', word)


def distance(word, entry, linked):
    """How far a word is from those that an entry, and the nearest entry on
    either side of it, are linked to. `linked` is the indices for each entry."""
    around = [ linked[entry],
               next((at for at in reversed(linked[:entry]) if at), []),
               next((at for at in linked[entry+1:] if at), []) ]
    return sum(min(abs(word - i) for i in at) for at in around if at)


def repair(broken, linked, uhb_words):
    """The index into the verse's `uhb_words` for each of `broken` which has a
    best one, by its position in `broken`. Each of those is a word and the index
    of the entry which is linked to it, and `linked` is the indices of the words
    that each entry of the verse is already linked to."""
    # Every way to repair every link, as what makes it better than another
    options = {}
    for n, (word, entry) in enumerate(broken):
        for i, uhb_word in enumerate(uhb_words):
            if difference(consonants(word), consonants(uhb_word)) <= LOOKS_ALIKE:
                options[n, i] = (distance(i, entry, linked),
                                 difference(plain(word), plain(uhb_word)))

    # Repair whichever link has the best option first, so that no other link can
    # be given the same word unless there's nothing else for it
    repaired, taken = {}, { i for at in linked for i in at }
    left = { n for n, _ in options }
    while left:
        ranked = sorted(((i in taken, *how_good), n, i)
                        for (n, i), how_good in options.items() if n in left)
        best, n, i = ranked[0]
        left.remove(n)
        if any(rank == best and m == n for rank, m, _ in ranked[1:]):
            continue
        repaired[n] = i
        taken.add(i)
    return repaired
