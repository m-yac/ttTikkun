"""Splitting up Hebrew text, and measuring it in the fonts it is shown in."""

from fontTools.ttLib import TTFont
from num2words import num2words
from pathlib import Path
import re

top_level = Path(__file__).parent.parent

heFont = TTFont(top_level / 'src' / 'fonts' / 'ShlomoStam' / 'ShlomoStam.ttf')
enFont = TTFont(top_level / 'src' / 'fonts' / 'amstelvar-v1' / 'Amstelvar-Roman[GRAD,XOPQ,XTRA,YOPQ,YTAS,YTDE,YTFI,YTLC,YTUC,wdth,wght,opsz].ttf')

char_widths = {}
def text_width(font, s, fallback=None):
    """Width of `s` in em units, so widths from different fonts are comparable.

    Characters the font has no glyph for are measured in `fallback` -- Garamond
    carries no Hebrew, and ult_by_book writes יהוה into the English.
    """
    if id(font) not in char_widths:
        upem, hmtx = font['head'].unitsPerEm, font['hmtx']
        char_widths[id(font)] = { chr(c): hmtx[glyph][0] / upem
                                  for c, glyph in font.getBestCmap().items() }
    widths, width = char_widths[id(font)], 0
    for c in s:
        if c in widths:
            width += widths[c]
        elif fallback is not None:
            width += text_width(fallback, c)
    return width

def ktiv(s):
    s = s.replace(r'־', ' ')
    s = re.sub(r'#\[[^]]*\]', '', s)
    s = re.sub(r'[^א-ת\s׆]', '', s)
    s = re.sub(r'\s{2,}', ' ', s)
    return s

def split_words(s):
    """The words of some text in tikkun.io's notation, each with whatever comes
    before it (and for the last, whatever is left over)."""
    words_with_seps = re.split(r'([^\s׀־׆#]+(?:#\[[^]]*\][^\sא-ת׀־׆#]*)?־?)', s)
    words = [ words_with_seps[i-1] + words_with_seps[i]
              for i in range(1, len(words_with_seps), 2) ]
    if len(words_with_seps) > 1:
        words[-1] += words_with_seps[-1]
    return words

def clean_english(en):
    """The ULT's English as it is shown: with every number written out, and with
    the divine name in Hebrew"""
    # What's left of an alignment which is closed more times than it's opened
    en = en.replace('</zaln>', '')
    en = re.sub(r'[0-9][0-9,]*',
                lambda m: num2words(int(m[0].replace(',', ''))), en)
    return en.replace('Yahweh', 'יהוה')
