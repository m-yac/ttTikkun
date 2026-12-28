"""Match up the words of two versions of the same Hebrew text.

The Sefaria text and the UHB differ in spelling, in whether the ketiv or the kri
is the main text, in where words are divided, and in where verses and chapters
begin. So rather than verse by verse, a whole book is matched at once.
"""

from difflib import SequenceMatcher
from functools import cache

# How many words in a row must agree to be sure that the two are back in step,
# and how far ahead to look for them
IN_STEP = 3
LOOK_AHEAD = 80

# The cost of leaving a word unmatched. Two words are never matched if leaving
# them both out would be cheaper.
UNMATCHED = 0.35


@cache
def difference(a, b):
    """How different two words are, from 0 to 1"""
    return 1 - SequenceMatcher(None, a, b, autojunk=False).ratio()


def match_block(ours, theirs):
    """The best matching of two short runs of words, as pairs of indices. A word
    can also be matched with two, if they are the same but for the space."""
    def cost(i, m, j, n):
        their = ''.join(theirs[j:j+n])
        return min(difference(''.join(word[k] for word in ours[i:i+m]), their)
                   for k in range(2))

    best = { (0, 0): (0, None, []) }
    for i in range(len(ours) + 1):
        for j in range(len(theirs) + 1):
            if (i, j) == (0, 0):
                continue
            options = []
            for m, n in [(1, 1), (1, 2), (2, 1), (1, 0), (0, 1)]:
                if i < m or j < n:
                    continue
                paired = m > 0 and n > 0
                step = cost(i-m, m, j-n, n) if paired else UNMATCHED
                options.append((best[i-m, j-n][0] + step, (i-m, j-n),
                                [ (i-m+a, j-n+b) for a in range(m)
                                  for b in range(n) ] if paired else []))
            best[i, j] = min(options, key=lambda option: option[0])
    pairs, at = [], (len(ours), len(theirs))
    while at != (0, 0):
        _, at, step = best[at]
        pairs = step + pairs
    return pairs


def match(ours, theirs):
    """Match our words, each given as its ketiv and its kri, with theirs, which
    are each only one or the other. Returns the indices of ours that each of
    theirs is matched with, in order."""
    def agree(i, j):
        # Running off the end of both at once also counts
        if i >= len(ours) or j >= len(theirs):
            return i - len(ours) == j - len(theirs)
        return theirs[j] in ours[i]

    matched = [ [] for _ in theirs ]
    i = j = 0
    while i < len(ours) or j < len(theirs):
        if i < len(ours) and j < len(theirs) and agree(i, j):
            matched[j].append(i)
            i, j = i + 1, j + 1
            continue
        # Find the nearest place where the two are back in step
        for ahead in range(1, 2 * LOOK_AHEAD):
            found = [ (m, ahead - m) for m in range(ahead + 1)
                      if i + m <= len(ours) and j + ahead - m <= len(theirs) and
                         all(agree(i + m + k, j + ahead - m + k)
                             for k in range(IN_STEP)) ]
            if found:
                break
        else:
            raise Exception(f'nothing after {ours[i:i+5]} matches {theirs[j:j+5]}')
        m, n = min(found, key=lambda mn: abs(mn[0] - mn[1]))
        for a, b in match_block(ours[i:i+m], theirs[j:j+n]):
            matched[j+b].append(i+a)
        i, j = i + m, j + n
    return matched
