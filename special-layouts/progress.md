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
| **Joshua 12:9–24, the kings** | 4 columns (`מלך X`, `אחד`, twice), as 2 columns with a gap in each | `special_layouts.py` | **done** |
| **Judges 5, Deborah's song** | brick, 58 rows | `special_layouts.py` | **done** |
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
  marks where their rows end. In Judges 5 they follow from the gaps, as below.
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
columns are lined up from row to row for Ha'azinu, and jagged in every other book. Each
of two columns can also have several fragments, as for Joshua 12.

Rules so far:
- `one_word_after_each_gap`: for Ecclesiastes 3. It'd also suit Esther 9, if that
  weren't from tikkun.io.
- `two_columns`: for I Chronicles 16.
- `last_word_apart`: for Joshua 12.
- `brick`: for Judges 5.
- `narrow_columns`: for II Samuel 22. This takes the columns of `two_columns`, divides
  any wider than `MAX_COLUMN_WIDTH` at its first accent in `remoteAccents` (or the one
  closest to the center, if there are several), then lays them all out again in order.

## Findings from Judges 5 and Joshua 12

### Judges 5

- Wikisource's table says (in a comment) that it follows the Aleppo Codex. It has 58
  rows, alternating between 2 and 3 fragments, starting and ending with 2.
- MAM's gaps divide the song into 87 segments. Counting from 0, the table's rows are
  given by going through these in threes, where a row ends inside a segment, never at a
  gap:
  - segment 0 is whole, and starts the first row;
  - segments 1, 4, 7, ... have their *last* word moved to the start of the next row;
  - segments 2, 5, 8, ... are whole, in the middle of a row of 3;
  - segments 3, 6, 9, ... have only their *first* word at the end of a row of 3, and the
    rest starts the next row.

  A word here is one of our `Word`s, so a row can end at a maqaf (`בן־ / ענת`).
- This gives the same words in 55 of the 58 rows. The other 3 are from two places:
  - 5:18 (1 row): the table has `עם חרף נפשו למות | ונפתלי על מרומי`, but MAM's own gap
    is before `למות`. So the table and the tags of the same page disagree.
  - 5:31 (the last 2 rows): the last segment to be divided is divided after `יהוה`,
    and not before its last word, `בגברתו`. `divide_column` gives exactly this, so
    using it for that one segment leaves only 5:18 different.
- It needs `own_page`, but nothing new on the site: it's one column of 2 or 3 fragments,
  as in the Song of the Sea. Without the gaps, its median row is as wide as that song's
  (15.1em). The widest is 5:28, at 26.7em (25.6em there), which Wikisource also gives a
  wider cell.

### Joshua 12

- Before this, no line in `src/data` had more than two columns, or had both two columns
  and a setuma break. The only shapes were one column of 1 to 3 fragments (some of which are empty,
  for a gap at the start or end of a line), and two columns of 1 fragment each.
  `Text` in `data.ts` now allows several fragments in each of two columns.
- Two columns which each have a gap in them are enough for this layout:
  `[[מלך X], [אחד]], [[מלך Y], [אחד]]`. If the columns are equally wide, each `אחד` is
  pushed to the end of its column, so they line up. Four actual columns would be worse,
  since each line is laid out by itself, so all four would need fixed widths.
- The rows are those of `two_columns`, since MAM has `ר4` after each verse, and the last
  word of each column (`אחד`, or `ואחד` in 12:24) is its second fragment.
- Such a column has the class `has-setuma`, which in `main.css` makes the two equally
  wide, and at least 14em. 12:23 needs at least 11.5em, but at that width
  `מלך העי אשר מצד בית אל` (12:9), which is about 14.4em with its `אחד`, is squeezed
  much more.
- What's left of that squeezing (to about 98% in ketiv) is only of 12:9's second column,
  so every `אחד` still lines up. This is since `page.ts` fits each column with a gap in
  it by itself, unlike jagged columns, which are fitted a whole line at a time.
- The space between two columns is `--column-gap` in `main.css`: 5em for Ha'azinu, and
  2em outside the Torah and Esther.

## Decisions

- Ecclesiastes 3 follows Wikisource's main layout of 28 rows, which it says is that of
  the Aleppo Codex, and not the 14 rows of `עת ... | ועת ...` it also offers.
- I Chronicles 16 has its rows divided as in Wikisource's main layout, which it says
  is that of the Aleppo Codex.
- Judges 5 follows Wikisource's main layout, except in 5:18, where its table and its
  tag disagree: we follow the tag, with the gap before `למות`. The table, which has it
  after, is what's said to follow the Aleppo Codex, but we haven't checked the codex.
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
