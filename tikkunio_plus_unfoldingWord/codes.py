"""Describe each segment of a word (see `affixes.py`) by its Strong's number, if it has
one, and its morphology code, both from the UHB.

The UHB gives a word like ובביתו as strong="c:b:H1004b" x-morph="He,C:R:Ncmsc:Sp3ms", i.e.
a code for each of its prefixes, the rest of the word, and its suffix, but only a number
for the rest of the word. If it's divided into all four, these are:

    C | R | H1004b Ncmsc | Sp3ms
"""

import re
from itertools import pairwise


def segment_codes(strong, morph, starts=()):
    """What to say about each segment of a word of the UHB, given the index of the code
    which each segment but the first starts at"""
    language, _, rest = morph.partition(',')
    codes = rest.split(':')
    # Without any leading zeros, but with any letter the UHB adds to tell apart words which
    # share a number. A word which is only a prefix and a suffix (e.g. לו) has none.
    number = re.search(r'H0*([1-9][0-9]*[a-z]?)', strong)
    # The number is that of the last code which isn't a suffix's
    main = max((k for k, code in enumerate(codes) if code[:1] != 'S'), default=0)
    described = []
    for start, end in pairwise([0, *starts, len(codes)]):
        text = ':'.join(codes[start:end])
        # The same code can mean something different in Aramaic
        if language != 'He':
            text = f'{language},{text}'
        if number is not None and start <= main < end:
            text = f'H{number.group(1)} {text}'
        described.append(text)
    return described


def codes_of(uhb_codes, matched, affixes, divided):
    """What to say about each segment of each of our words, by its index, given the Strong's
    number and morphology of each word of the UHB, which of ours it is matched with, and
    what `affixes_of` and `divide` return"""
    found = {}
    for (strong, morph), indices in zip(uhb_codes, matched):
        for i in indices:
            if morph != '':
                found.setdefault(i, []).append((strong, morph))
    codes = {}
    for i, uhb_words in found.items():
        if i in divided:
            # Only a word which is matched with exactly one other is ever divided. Each of
            # its prefixes is one letter, so any other start is that of its suffix.
            [(strong, morph)] = uhb_words
            last = morph.count(':')
            codes[i] = segment_codes(strong, morph, [
                start if start <= len(affixes[i].prefixes) else last
                for start in divided[i] ])
        else:
            codes[i] = [' + '.join(text for word in uhb_words
                                   for text in segment_codes(*word))]
    return codes
