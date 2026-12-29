"""That the build runs at all, before anything asks what it produced.

Collected before test_pages.py, which reads what the build wrote: if the sources
have drifted far enough to raise -- an unparseable ULT, an alignment the
tikkun.io text can't hold -- it is reported here, once, and the tests that would
only have gone on to fail over missing pages stand aside.
"""

from tikkunio_plus_unfoldingWord.main import data_p
from tikkunio_plus_unfoldingWord.scrolls import all_scrolls


def test_combine_builds_the_data(build):
    if build is not None:
        raise build
    assert (data_p / 'books.json').exists()
    for scroll in all_scrolls:
        assert (data_p / 'pages' / scroll / '1.json').exists()
        assert (data_p / 'verses' / f'{scroll}.json').exists()
