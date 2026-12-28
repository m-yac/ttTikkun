"""Download the Hebrew text of every book from Sefaria.

The version used is 'Miqra according to the Masorah', which is where the
tikkun.io text comes from as well, and which marks every petucha, setuma, and big letter. For
the Torah and Esther, only the big letters are used (see `big_letters.py`). It
is kept in `textSources/sefaria` exactly as Sefaria gives it, HTML and all; see
`miqra.py` for what is made of that.

    poetry run pull-sefaria
"""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote

import requests

from .scrolls import sefaria_books, tikkun_io_books

dst_p = Path(__file__).parent.parent / 'textSources' / 'sefaria'
version = 'Miqra according to the Masorah'


def pull(title):
    res = requests.get(f'https://www.sefaria.org/api/v3/texts/{quote(title)}',
                       params={'version': f'hebrew|{version}'}, timeout=60)
    res.raise_for_status()
    found = [ v for v in res.json()['versions'] if v['versionTitle'] == version ]
    if len(found) != 1:
        raise Exception(f'Sefaria has no {version!r} of {title}')
    return { 'title': title,
             **{ key: found[0][key]
                 for key in ['versionTitle', 'versionSource', 'license'] },
             'chapters': found[0]['text'] }


def main():
    titles = [ title for scrolls in [tikkun_io_books, sefaria_books]
               for books in scrolls.values() for _, title in books ]
    # Everything is downloaded before anything is written, so that a failure
    # can't leave behind a mix of old and new
    with ThreadPoolExecutor(4) as pool:
        texts = list(pool.map(pull, titles))
    dst_p.mkdir(parents=True, exist_ok=True)
    for text in texts:
        with (dst_p / f'{text["title"]}.json').open('w') as f:
            json.dump(text, f, ensure_ascii=False, indent=1)
            f.write('\n')
    print(f'{len(texts)} books written to {dst_p}')


if __name__ == '__main__':
    main()
