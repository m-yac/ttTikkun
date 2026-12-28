"""Every scroll there is, and which of the two layout systems each one uses.

The Torah and Esther are always written with the same words on the same lines,
so their layout is read from tikkun.io. No other book has a standard layout, so
those are laid out by `layout.py`. The text of every scroll is from Miqra
according to the Masorah (MAM), see `miqra.py`.

A scroll is keyed the same as `Book` in `data.ts`, and may be made up of several
actual books, numbered from 1.
"""

# The unfoldingWord name and the title of each book of the scrolls whose layout is
# from tikkun.io
tikkun_io_books = {
    'torah': [('01-GEN', 'Genesis'), ('02-EXO', 'Exodus'), ('03-LEV', 'Leviticus'),
              ('04-NUM', 'Numbers'), ('05-DEU', 'Deuteronomy')],
    'esther': [('17-EST', 'Esther')],
}

# The same for every other scroll
other_books = {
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

all_books = { **tikkun_io_books, **other_books }
all_scrolls = [*all_books]

# The file of MAM each book is in, by its title, and its index within that file
mam_files = {
    'Genesis': ('A1-Genesis', 0), 'Exodus': ('A2-Exodus', 0),
    'Leviticus': ('A3-Levit', 0), 'Numbers': ('A4-Numbers', 0),
    'Deuteronomy': ('A5-Deuter', 0),
    'Joshua': ('B1-Joshua', 0), 'Judges': ('B2-Judges', 0),
    'I Samuel': ('BA-Samuel', 0), 'II Samuel': ('BA-Samuel', 1),
    'I Kings': ('BC-Kings', 0), 'II Kings': ('BC-Kings', 1),
    'Isaiah': ('C1-Isaiah', 0), 'Jeremiah': ('C2-Jeremiah', 0),
    'Ezekiel': ('C3-Ezekiel', 0),
    **{ title: ('CA-The-12-Minor-Prophets', i) for i, title in enumerate(
        ['Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum',
         'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi']) },
    'Psalms': ('D1-Psalms', 0), 'Proverbs': ('D2-Proverbs', 0),
    'Job': ('D3-Job', 0),
    'Song of Songs': ('E1-Song of Songs', 0), 'Ruth': ('E2-Ruth', 0),
    'Lamentations': ('E3-Lamentations', 0),
    'Ecclesiastes': ('E4-Ecclesiastes', 0), 'Esther': ('E5-Esther', 0),
    'Daniel': ('F1-Daniel', 0),
    'Ezra': ('FA-Ezra-Nexemiah', 0), 'Nehemiah': ('FA-Ezra-Nexemiah', 1),
    'I Chronicles': ('FC-Chronicles', 0), 'II Chronicles': ('FC-Chronicles', 1),
}
