"""Every scroll there is, and which of the two layout systems each one uses.

The Torah and Esther are always written with the same words on the same lines,
so theirs is read from tikkun.io. No other book has a standard layout, so those
are laid out by `layout.py`, from the text `pull_sefaria.py` downloads.

A scroll is keyed the same as `Book` in `data.ts`, and may be made up of several
actual books, numbered from 1.
"""

# The unfoldingWord and Sefaria names of each book of the scrolls whose text and
# layout is from tikkun.io. Only the big letters in these are from Sefaria.
tikkun_io_books = {
    'torah': [('01-GEN', 'Genesis'), ('02-EXO', 'Exodus'), ('03-LEV', 'Leviticus'),
              ('04-NUM', 'Numbers'), ('05-DEU', 'Deuteronomy')],
    'esther': [('17-EST', 'Esther')],
}

# The same for every other scroll, whose text is from Sefaria
sefaria_books = {
    'joshua': [('06-JOS', 'Joshua')],
    'judges': [('07-JDG', 'Judges')],
    'samuel': [('09-1SA', 'I Samuel'), ('10-2SA', 'II Samuel')],
    'kings': [('11-1KI', 'I Kings'), ('12-2KI', 'II Kings')],
    'isaiah': [('23-ISA', 'Isaiah')],
    'jeremiah': [('24-JER', 'Jeremiah')],
    'ezekiel': [('26-EZK', 'Ezekiel')],
    'hosea': [('28-HOS', 'Hosea')],
    'joel': [('29-JOL', 'Joel')],
    'amos': [('30-AMO', 'Amos')],
    'obadiah': [('31-OBA', 'Obadiah')],
    'jonah': [('32-JON', 'Jonah')],
    'micah': [('33-MIC', 'Micah')],
    'nahum': [('34-NAM', 'Nahum')],
    'habakkuk': [('35-HAB', 'Habakkuk')],
    'zephaniah': [('36-ZEP', 'Zephaniah')],
    'haggai': [('37-HAG', 'Haggai')],
    'zechariah': [('38-ZEC', 'Zechariah')],
    'malachi': [('39-MAL', 'Malachi')],
    'psalms': [('19-PSA', 'Psalms')],
    'proverbs': [('20-PRO', 'Proverbs')],
    'job': [('18-JOB', 'Job')],
    'songs': [('22-SNG', 'Song of Songs')],
    'ruth': [('08-RUT', 'Ruth')],
    'lamentations': [('25-LAM', 'Lamentations')],
    'ecclesiastes': [('21-ECC', 'Ecclesiastes')],
    'daniel': [('27-DAN', 'Daniel')],
    'ezra': [('15-EZR', 'Ezra')],
    'nehemiah': [('16-NEH', 'Nehemiah')],
    'chronicles': [('13-1CH', 'I Chronicles'), ('14-2CH', 'II Chronicles')],
}

all_scrolls = [*tikkun_io_books, *sefaria_books]
