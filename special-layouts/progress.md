# Special layouts

Temporary notes on giving each specially formatted passage its proper layout.
`special-layouts/download_wikisource.py` saves the Wikisource pages these are based on, as
HTML and wikitext, next to itself.

## Progress

| Passage | Layout on Wikisource | Source of ours | Status |
|---|---|---|---|
| **Exodus 15:1–19, Song of the Sea** | brick | tikkun.io | **done** (layout comes from tikkun.io) |
| **Deuteronomy 32:1–43, Ha'azinu** | 2 columns | tikkun.io | **done** (layout comes from tikkun.io) |
| **Esther 9:7–10, Haman's sons** | word at each edge | tikkun.io | **done** (layout comes from tikkun.io) |
| **Ecclesiastes 3:2–8, the times** | word(s) at right, one word at left, 28 rows | `special_layouts.py` | **done** |
| **I Chronicles 16:8–36, Asaph's song** | 2 columns, 31 rows, with an empty row after 16:22 | `special_layouts.py` | **done** (missing from the StackExchange question) |
| **II Samuel 22, David's song** | 2 columns in all 47 rows, *not* a brick (ours has 57) | `special_layouts.py` | **done** |
| Joshua 12:9–24, the kings | 4 columns (`מלך X`, `אחד`, twice) | `layout.py` | to do |
| Judges 5, Deborah's song | brick | `layout.py` | to do |
| Psalms, Proverbs, most of Job | a new line for each clause, some indented, *not* 2 columns | `layout.py` | to do; needs a decision on which to follow |

The source for the starting list is
https://judaism.stackexchange.com/questions/95500. MAM has `מ:ששש` in exactly the
first eight passages above, so outside the three poetic books that list should be
complete as far as MAM goes.

Not special layouts, at least on Wikisource: lists with many `ססס`. In I Samuel 6
and 30, II Samuel 23, I Kings 4, Lamentations 3, Ezra 2, 8, and 10, Nehemiah 3 and
7, and I Chronicles 11, 24, 25, and 27 there is no table, just running text with gaps.

## What we know about MAM's tags

- A chapter's page (`<chapter>/טעמים`) shows a song twice over: laid out as a table,
  and as running text with gaps ("באמצעות רווחים"). `MAM-parsed` matches the second.
- The table is transcluded from its own page, `<song>/צורת השיר`, with alternatives
  on `<song>/צורות נוספות`. For Ecclesiastes 3 the song is `שירת העתים`. None of this
  is in `MAM-parsed`, so a layout has to be worked out from the tags or copied.
- `מ:ששש` is a gap *within* a row. It never says where a row ends.
- `ר3` and `ר4` do end a row in Joshua 12, II Samuel 22, Deuteronomy 32, and
  I Chronicles 16: `ר4` between verses, `ר3` within one. These are read as
  `Word.ends_row`. A petucha also ends a row, as after I Chronicles 16:22, and has no
  `ר` tag of its own.
- In the poetic books `ר1`–`ר4` start a new line, going by Psalms 1: `ר4` before a
  verse and `ר3` within one, both with no indent, `ר1` with an indent of 2em, and
  `ר2` with one of 4em. `ר0` is only a space, going by Proverbs 1.
- Exodus 15, Judges 5, Ecclesiastes 3, and Esther 9 have no `ר` tags, so nothing
  marks where their rows end.
- In Ecclesiastes 3 and Esther 9 the row ends follow from the gaps anyway: each gap
  is followed by exactly one word (e.g. `עת` or `ואת`), and then the row ends.
- The `סס` before Ecclesiastes 3:9 is the last such gap, so the last row is
  `שלום׃ | מה־`, and the text carries on at `יתרון`. The `סס` before 3:2 falls where
  the table starts, so isn't shown as a gap.
- In Joshua 12, the space between a king and his `אחד` has no tag.

## How a special layout is made

`special_layouts.py` has, for each scroll, a list of `SpecialLayout`s: the verses a
passage is in, and a rule which divides their words into rows. To add a passage, add
it there, with a new rule if none fit. `poetry run combine` then describes it in
`SPECIAL_LAYOUTS.md`, along with how it differs from MAM. `layout.py` fits the rows into the text around
them: unless there's a petucha before the first row, the line before it is filled, and
any words the rule leaves out at the end start a new line. If there is a petucha
before the first row, or after any row, a whole line is left empty there, as around
Ha'azinu.

The site sizes each page by itself, so a passage whose rows may be wider than the
lines around it can be given a page of its own, with `own_page`. This holds all of it,
however long, so that its size doesn't change partway through. The page before it is
then cut short, and pages have their usual number of lines again after it.

A row is a list of columns, each a list of fragments, as in tikkun.io. Two fragments
in one column are pushed to the edges of the page (as for Haman's sons), while two
columns are lined up from row to row for Ha'azinu, and jagged in every other book. The site doesn't yet have
anything like the 4 columns of Joshua 12.

Rules so far:
- `one_word_after_each_gap`: for Ecclesiastes 3. It'd also suit Esther 9, if that
  weren't from tikkun.io.
- `two_columns`: for I Chronicles 16.
- `narrow_columns`: for II Samuel 22. This takes the columns of `two_columns`, divides
  any wider than `MAX_COLUMN_WIDTH` at its first accent in `remoteAccents` (or the one
  closest to the center, if there are several), then lays them all out again in order.

## Decisions

- Ecclesiastes 3 follows Wikisource's main layout of 28 rows, which it says is that of
  the Aleppo Codex, and not the 14 rows of `עת ... | ועת ...` it also offers.
- I Chronicles 16 has its rows divided as in Wikisource's main layout, which it says
  is that of the Aleppo Codex.
- II Samuel 22 starts from the columns of Wikisource's main layout, from 22:1, but has
  the wide ones divided, inspired by the more tightly laid out Cairo Codex. This gives
  57 rows, so with an empty line on either side, its page has 59 lines. It isn't an
  exact copy: e.g. the codex has all of `וידבר ... הזאת` on a line of its own, and also
  divides `מנגה נגדו | בערו גחלי אש`.
- Outside the Torah and Esther, two columns are jagged, as in the Aleppo Codex: the
  first is aligned to the start of the line and the second to its end, with at least
  some gap between. This is the rule for `.is-continuous .column.is-two-column` in
  `main.css`. If a row is too long, `page.ts` squeezes both of its columns equally.
  Only Ha'azinu has its columns aligned from row to row.
