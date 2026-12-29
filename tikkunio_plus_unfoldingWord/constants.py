"""Every setting of this sub-project which isn't part of how a single file works, like
`src/constants.ts` for the site. The scrolls and their books are in `scrolls.py`, and the
passages with a special layout are in `special_layouts.py`.
"""

from pathlib import Path


# =======
#  Paths
# =======

top_level = Path(__file__).parent.parent

# Where a run writes when nothing else is asked for; `main()` takes a path
data_p = top_level / 'src' / 'data'

# The Hebrew text, the translation, and the Hebrew which it's aligned to
sources_p = top_level / 'textSources'
mam_p = sources_p / 'MAM-basics' / 'MAM-parsed' / 'plus'
ult_p = sources_p / 'en_ult'
uhb_p = sources_p / 'hbo_uhb'

# The layout of the Torah and Esther
pages_p = sources_p / 'tikkun.io' / 'src' / 'data' / 'pages'

# The full kriyah, the holidays, and the megillot from hebcal-leyning, the
# triennial divisions from hebcal-triennial
leyning_p = sources_p / 'hebcal-leyning' / 'src'
triennial_p = sources_p / 'hebcal-triennial' / 'src'

# The fonts text is measured in, which are those the site shows it in
fonts_p = top_level / 'src' / 'fonts'
he_font_p = fonts_p / 'ShlomoStam' / 'ShlomoStam.ttf'
en_font_p = fonts_p / 'amstelvar-v1' / 'Amstelvar-Roman[GRAD,XOPQ,XTRA,YOPQ,YTAS,YTDE,YTFI,YTLC,YTUC,wdth,wght,opsz].ttf'


# ============================
#  Laying out lines and pages
# ============================

# These books are shown without any page divisions, so their pages are only for
# loading a part of a book at a time - this is the same as most of the Torah's
LINES_PER_PAGE = 42

# How many lines are left empty between two books, as in the Torah
LINES_BETWEEN_BOOKS = 5

# The least space which marks a setuma or petucha is as wide as these letters,
# traditionally nine. The narrowest setuma in the Torah pages is just wider than this.
GAP_LETTERS = 'אשר' * 3

# How bad it is for a line to have extra space next to a setuma compared to
# between its words, and for a petucha to not have enough space after it
GAP_STRETCH = 0.25
NO_PETUCHA = 100


# =================
#  Special layouts
# =================

# The widest a column can be before `narrow_columns` divides it, in ems. This is
# narrow enough to divide ומפלטי לי אלהי צורי אחסה בו (II Samuel 22:2-3), but not
# בגערת יהוה מנשמת רוח אפו (22:16), as in the Cairo Codex.
MAX_COLUMN_WIDTH = 13

# The width of the gap between two columns, i.e. the `--column-gap` of `main.css`, in ems
COLUMN_GAP = 2

# The widest the couplet of a triplet can be, in ems, if there's a choice. As a page is
# `POETIC_PAGE_WIDTH`, this leaves a clear gap between its two columns.
MAX_COUPLET_WIDTH = 23

# How much narrower the couplet has to be, in ems, for the first stich to be the one alone
# where nothing else decides it
MUCH_NARROWER = 2

# How many verses apart two triplets can be to be given the same layout if possible
CLOSE_VERSES = 3

# Many rows of Psalms, Proverbs, and Job are wider than a page of the Torah, but very few
# are wider than this
POETIC_PAGE_WIDTH = 26


# =======================
#  Matching up two texts
# =======================

# How many words in a row must agree to be sure that the two are back in step,
# and how far ahead to look for them
IN_STEP = 3
LOOK_AHEAD = 80

# The cost of leaving a word unmatched. Two words are never matched if leaving
# them both out would be cheaper.
UNMATCHED = 0.35

# The most that the consonants of two words that look alike can differ, from 0
# to 1. This allows for one extra letter in a word of two or more (e.g. את and
# ואת), but not for a different letter in a word of two (e.g. על and אל).
LOOKS_ALIKE = 0.35


# ============================================
#  The English of a Hebrew prefix or suffix
# ============================================

# What each prefix can be translated as (see `affixes.py`), where any longer phrase is
# preferred to a shorter one
PREFIX_ENGLISH = {
    'ו': ['and', 'but', 'then', 'now', 'so', 'so that', 'or', 'that', 'for', 'yet', 'when',
          'even', 'indeed', 'also', 'both', 'since', 'though', 'although', 'therefore',
          'however', 'while', 'because', 'if', 'as', 'with', 'yes', 'thus', 'still',
          'moreover', 'instead', 'whether', 'until'],
    'ב': ['in', 'with', 'by', 'on', 'when', 'into', 'at', 'against', 'among', 'to', 'for',
          'because', 'because of', 'of', 'within', 'over', 'through', 'throughout', 'upon',
          'before', 'as', 'from', 'while', 'onto', 'about', 'inside', 'during',
          'concerning', 'regarding', 'after', 'under', 'using', 'toward'],
    'ל': ['to', 'for', 'of', 'as', 'in', 'in order to', 'so as to', 'so that', 'belonging to',
          'belongs to', 'belonged to', 'belong to', 'according to', 'by', 'into', 'against',
          'with', 'at', 'from', 'on', 'onto', 'about', 'over', 'toward', 'towards',
          'concerning', 'regarding', 'until', 'before', 'among', 'upon', 'per', 'because of',
          'throughout', 'like'],
    'מ': ['from', 'than', 'more than', 'rather than', 'away from', 'out of', 'of', 'because',
          'because of', 'some', 'some of', 'any of', 'one of', 'more', 'on', 'at', 'without',
          'by', 'since', 'to', 'for', 'with', 'in', 'against', 'among', 'beyond', 'after',
          'before'],
    'כ': ['like', 'as', 'according to', 'just as', 'as soon as', 'as if', 'such as', 'when',
          'about', 'how', 'because', 'at', 'after', 'in', 'while', 'around'],
    'ש': ['that', 'who', 'whom', 'which', 'that which', 'the one who', 'the one whom',
          'him whom', 'when', 'where', 'because', 'whose', 'for'],
    'ה': ['the', 'o'],
}

# What else the article can be translated as before a noun, or before a participle
ARTICLE_BEFORE_NOUN = ['this']
ARTICLE_BEFORE_VERB = ['the one', 'the ones', 'the one who', 'the ones who', 'those',
                       'those who', 'he who', 'who', 'that', 'which']

# What a question can start with
QUESTION_ENGLISH = ['is', 'are', 'was', 'were', 'am', 'will', 'do', 'does', 'did', 'have',
                    'has', 'had', 'shall', 'should', 'would', 'can', 'could', 'may', 'must',
                    'whether', 'if']

# Words which can come before the English of a prefix but which are no part of it, as Hebrew
# has nothing for them: before any prefix but one which asks a question, and before an article
BEFORE_PREFIX = ['is', 'are', 'was', 'were', 'be', 'am', 'been']
BEFORE_ARTICLE = ['to', 'of', 'on', 'in', 'at', 'into', 'with', 'by', 'for', 'from', 'toward',
                  'onto', 'over', 'against', 'upon', 'all']

# The most words which can come before the English of a prefix, including any in braces
MAX_BEFORE_PREFIX = 4

# What a suffix which is a pronoun can be translated as, by its person and number, and in the
# third person singular, its gender
SUFFIX_ENGLISH = {
    '1s': { 'possessive': ['my', 'my own', 'mine'],
            'object': ['me', 'myself'], 'subject': ['i'] },
    '1p': { 'possessive': ['our', 'our own', 'ours'],
            'object': ['us', 'ourselves'], 'subject': ['we'] },
    '2s': { 'possessive': ['your', 'your own', 'yours'],
            'object': ['you', 'yourself', 'yourselves'], 'subject': ['you'] },
    '2p': { 'possessive': ['your', 'your own', 'yours'],
            'object': ['you', 'yourselves', 'yourself'], 'subject': ['you'] },
    '3ms': { 'possessive': ['his', 'his own', 'its', 'its own'],
             'object': ['him', 'himself', 'it', 'itself'], 'subject': ['he', 'it'] },
    '3fs': { 'possessive': ['her', 'her own', 'hers', 'its', 'its own'],
             'object': ['her', 'herself', 'it', 'itself'], 'subject': ['she', 'it'] },
    '3p': { 'possessive': ['their', 'their own', 'theirs'],
            'object': ['them', 'themselves'], 'subject': ['they'] },
}

# What the ה at the end of e.g. ההרה can be translated as
DIRECTIONAL_ENGLISH = ['to', 'toward', 'towards', 'into', 'onto', 'on', 'at', 'in',
                       'through', 'for']


# ==========
#  Readings
# ==========

# The readings hebcal lists as one which are read as several here, each given
# as the key hebcal files it under and the name each of the maftirim it offers
# a choice of is read under.
#
# hebcal lists the Shabbat of chol ha-moed once, with a maftir for each day of
# chol ha-moed that Shabbat can fall on ('M-day1'); which of them is read is a
# property of the day rather than of the reading, so each is split out into a
# reading of its own, reading that maftir as its maftir. Every other reading
# is read exactly one way and needs no splitting, and any which hebcal comes
# to offer a choice of maftir in an update has to be added here -- which a
# reading turning up with a maftir keyed anything but `MAFTIR` is what catches
# (see `checkAliyot` in `ai/holidays.ts`).
#
# `constants.ts` names each of the readings this makes, and carries the same
# list so that it can name a day of hebcal's back to the reading it takes (see
# `MAFTIR_CHOICES` there).
MAFTIR_CHOICES = [
    { 'key': 'Sukkot Shabbat Chol ha-Moed',
      'maftirim': {
          'M-day1': 'Sukkot Shabbat Chol ha-Moed Day 1',
          'M-day2': 'Sukkot Shabbat Chol ha-Moed Day 2',
          'M-day3': 'Sukkot Shabbat Chol ha-Moed Day 3',
          'M-day4': 'Sukkot Shabbat Chol ha-Moed Day 4',
          'M-day5': 'Sukkot Shabbat Chol ha-Moed Day 5',
      } },
]

# Mistakes in hebcal's haftarot, as (reading, year, book, begin, end) against
# the begin and end which were meant
HAFTARAH_FIXES = {
    # There is no Isaiah 4:20, and 48:20 is the verse this repeats to end on
    # a good note
    ('Ki Teitzei', 3, 'Isaiah', '4:20', '4:20'): ('48:20', '48:20'),
}
