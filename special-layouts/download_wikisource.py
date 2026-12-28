"""Download how Hebrew Wikisource lays out each chapter of MAM with (or possibly
with) a special layout, as both rendered HTML and wikitext, into `html/` and
`wikitext/` next to this file. Files which already exist are skipped.

    $ python3 special-layouts/download.py
"""

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

here = Path(__file__).parent
HE, EN = 'he.wikisource.org', 'en.wikisource.org'

# The site and title of each page, by the name to save it as
PAGES = {
    '_about-mam': (EN, 'User:Dovi/Miqra according to the Masorah'),
    **{ name: (HE, f'{title}/טעמים') for name, title in {
        # Every chapter with מ:ששש, the space within a song
        'exodus-15': 'שמות טו',
        'deuteronomy-32': 'דברים לב',
        'joshua-12': 'יהושע יב',
        'judges-5': 'שופטים ה',
        '2-samuel-22': 'שמואל ב כב',
        'ecclesiastes-3': 'קהלת ג',
        'esther-9': 'אסתר ט',
        '1-chronicles-16': 'דברי הימים א טז',
        # Chapters with many ססס, which may be laid out as lists
        '1-samuel-6': 'שמואל א ו',
        '1-samuel-30': 'שמואל א ל',
        '2-samuel-23': 'שמואל ב כג',
        '1-kings-4': 'מלכים א ד',
        'lamentations-3': 'איכה ג',
        'ezra-2': 'עזרא ב',
        'ezra-8': 'עזרא ח',
        'ezra-10': 'עזרא י',
        'nehemiah-3': 'נחמיה ג',
        'nehemiah-7': 'נחמיה ז',
        '1-chronicles-11': 'דברי הימים א יא',
        '1-chronicles-24': 'דברי הימים א כד',
        '1-chronicles-25': 'דברי הימים א כה',
        '1-chronicles-27': 'דברי הימים א כז',
        # A sample of each of the poetic books, which use ר0 to ר4
        'psalms-1': 'תהלים א',
        'proverbs-1': 'משלי א',
        'job-3': 'איוב ג',
    }.items() },
}


def parse(site, title):
    query = urllib.parse.urlencode({
        'action': 'parse', 'page': title, 'prop': 'text|wikitext',
        'redirects': 1, 'format': 'json', 'formatversion': 2 })
    request = urllib.request.Request(f'https://{site}/w/api.php?{query}',
                                     headers={'User-Agent': 'layout-research/1.0'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                result = json.load(response)
            break
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 3:
                raise
            # We're being rate limited, so wait as long as we're told to
            wait = e.headers.get('Retry-After', '')
            time.sleep(int(wait) if wait.isdigit() else 30)
    if 'error' in result:
        raise LookupError(result['error']['info'])
    return result['parse']


for name, (site, title) in PAGES.items():
    html_p = here / 'html' / f'{name}.html'
    wiki_p = here / 'wikitext' / f'{name}.txt'
    if html_p.exists() and wiki_p.exists():
        continue
    try:
        page = parse(site, title)
    except (LookupError, urllib.error.URLError) as e:
        print(f'FAILED {name} ({title}): {e}')
        continue
    html_p.parent.mkdir(exist_ok=True)
    wiki_p.parent.mkdir(exist_ok=True)
    html_p.write_text(f'<!DOCTYPE html>\n<meta charset="utf-8">\n'
                      f'<!-- https://{site}/wiki/{page["title"]} -->\n'
                      f'{page["text"]}\n', encoding='utf-8')
    wiki_p.write_text(page['wikitext'], encoding='utf-8')
    print(f'{name}: {page["title"]}, {len(page["text"])} characters', flush=True)
    time.sleep(5)
