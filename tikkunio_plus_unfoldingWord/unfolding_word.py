"""Read the unfoldingWord Literal Text (ULT) and the unfoldingWord Hebrew Bible
(UHB) it's aligned to, at whichever versions the submodules are at.

unfoldingWord edits both in place, so in any version there may be a few links
from the English to the Hebrew which are broken. These are repaired, but if any
can't be, or if a verse isn't translated at all, then that version of the book
can't be used. If so, either `repair_links.py` has to be improved, or `en_ult`
has to be moved back to an earlier commit.
"""

from pathlib import Path

from .usfm import missing_verses, parse_loosely, parse_uhb

sources_p = Path(__file__).parent.parent / 'textSources'
ult_p = sources_p / 'en_ult'
uhb_p = sources_p / 'hbo_uhb'


def read_uhb(fnm):
    return (uhb_p / f'{fnm}.usfm').read_text()


def translation(fnm, ult_text, uhb_text):
    """The translation of a book as `usfm.parse` gives it, along with a note
    about each link which was repaired"""
    verses, broken = parse_loosely(ult_text, uhb_text)
    problems = [ f'{c}:{v}: not translated'
                 for c, v in missing_verses(verses, parse_uhb(uhb_text)) ]
    problems += [ f'{link["verse"]} "{link["en"]}": {link["problem"]}'
                  for link in broken if link["linkedTo"] is None ]
    if problems:
        raise Exception('\n  '.join(
            [f'{fnm} has {len(problems)} problem(s) which can\'t be repaired:',
             *problems]))
    return verses, [ f'{fnm} {link["verse"]} "{link["en"]}": {link["problem"]}, '
                     f'so linked to {link["linkedTo"]}' for link in broken ]


def read_ult(fnm):
    return translation(fnm, (ult_p / f'{fnm}.usfm').read_text(), read_uhb(fnm))
