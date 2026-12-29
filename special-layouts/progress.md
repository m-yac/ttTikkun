# Special layouts

Temporary notes on giving each specially formatted passage its proper layout.
`special-layouts/download_wikisource.py` saves the Wikisource pages these are based on, as
HTML and wikitext, next to itself.

## Progress

| Passage | Layout on Wikisource | Source of ours | Aleppo | Leningrad | Sassoon 1053 | Status |
|---|---|---|---|---|---|---|
| **Exodus 15:1–19, Song of the Sea** | brick | tikkun.io | lost | [40a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_040a.jpg), [40b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_040b.jpg) | [p. 17](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-02-Exodus.pdf?page=17) | **done** (layout comes from tikkun.io) |
| **Deuteronomy 32:1–43, Ha'azinu** | 2 columns | tikkun.io | [p. 7](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes1-Torah.pdf?page=7), [p. 8](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes1-Torah.pdf?page=8), [p. 9](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes1-Torah.pdf?page=9) | [118b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_118b.jpg), [119a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_119a.jpg) | [p. 27](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-05-Deuteronomy.pdf?page=27), [p. 28](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-05-Deuteronomy.pdf?page=28) | **done** (layout comes from tikkun.io) |
| **Esther 9:7–10, Haman's sons** | word at each edge | tikkun.io | lost | [437a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_437a.jpg) | missing (about 9:4–18) | **done** (layout comes from tikkun.io) |
| **Ecclesiastes 3:2–8, the times** | word(s) at right, one word at left, 28 rows | `special_layouts.py` | lost | [426a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_426a.jpg) | missing (3:2–22) | **done** |
| **I Chronicles 16:8–36, Asaph's song** | 2 columns, 31 rows, with an empty row after 16:22 | `special_layouts.py` | [p. 19](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=19), [p. 20](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=20) | [337a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_337a.jpg), [337b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_337b.jpg) | [p. 10](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=10) | **done** (missing from the StackExchange question) |
| **II Samuel 22, David's song** | 2 columns in all 47 rows, *not* a brick (ours has 57) | `special_layouts.py` | [p. 31](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=31), [p. 32](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=32) | [182a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_182a.jpg), [182b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_182b.jpg) | [p. 35](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-08-Samuel.pdf?page=35), [p. 36](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-08-Samuel.pdf?page=36) | **done** |
| **Joshua 12:9–24, the kings** | 4 columns (`מלך X`, `אחד`, twice), as 2 columns with a gap in each | `special_layouts.py` | [p. 15](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim1-Joshua.pdf?page=15) | [128b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_128b.jpg) | [p. 9](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-06-Joshua.pdf?page=9) | **done** |
| **Judges 5, Deborah's song** | brick, 58 rows | `special_layouts.py` | [p. 46](https://commons.wikimedia.org/wiki/File:1_Aleppo_Codex_FULL_high-resolution.pdf?page=46), [p. 47](https://commons.wikimedia.org/wiki/File:1_Aleppo_Codex_FULL_high-resolution.pdf?page=47), [p. 48](https://commons.wikimedia.org/wiki/File:1_Aleppo_Codex_FULL_high-resolution.pdf?page=48) | [138b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_138b.jpg), [139a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_139a.jpg), [139b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_139b.jpg) | [p. 4](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-07-Judges.pdf?page=4) | **done** |
| Psalms, Proverbs, most of Job | a new line for each clause, some indented, *not* 2 columns | `special_layouts.py`, as 2 columns | Psalms 1: [p. 1](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim2-Psalms.pdf?page=1); Proverbs 1: [p. 24](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim3-Job-Proverbs-Ruth-Song.pdf?page=24), [p. 26](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim3-Job-Proverbs-Ruth-Song.pdf?page=26); Job 3: [p. 2](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim3-Job-Proverbs-Ruth-Song.pdf?page=2), [p. 3](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim3-Job-Proverbs-Ruth-Song.pdf?page=3) | Psalms 1: [366a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_366a.jpg); Proverbs 1: [409b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_409b.jpg), [410a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_410a.jpg); Job 3: [397b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_397b.jpg), [398a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_398a.jpg) | Psalms 1: [p. 1](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-15-Psalms.pdf?page=1); Proverbs 1: [p. 1](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-17-Proverbs.pdf?page=1); Job 3: [p. 2](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-16-Job.pdf?page=2) (from about 3:9) | implemented as 2 jagged columns from MAM's tags, to be approved, see below |

The links are to scans of the codices on Wikimedia Commons, as explained in the next
section. Aleppo's Judges 5 is linked in the scan of the whole codex, since the
separate PDF of Judges stops at chapter 3.

The source for the starting list is
https://judaism.stackexchange.com/questions/95500. MAM has `מ:ששש` in exactly the
first eight passages above, so outside the three poetic books that list should be
complete as far as MAM goes.

Not special layouts, at least on Wikisource: lists with many `ססס`. In I Samuel 6
and 30, II Samuel 23, I Kings 4, Lamentations 3, Ezra 2, 8, and 10, Nehemiah 3 and
7, and I Chronicles 11, 24, 25, and 27 there is no table, just running text with gaps.
Some of them do have a special layout in the codices, see below.

## Lists with many gaps, in the codices

Wikisource shows all of these as running text with gaps, but some have a special layout
in the codices, meaning rows split into aligned columns. The columns are given right to
left. The links are to scans on Wikimedia Commons of the Aleppo Codex (A), the Leningrad
Codex (L, by folio), and Sassoon 1053 (S). A page number is that of the PDF, not of the
manuscript.

| Passage | Layout in the codices | Description | Aleppo | Leningrad | Sassoon 1053 | Status |
|---|---|---|---|---|---|---|
| **I Samuel 6:17** | **special** (A, L, S) | `אחד` \| `לעזה`, one city per row | [p. 5](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3a-Samuel1.pdf?page=5) | [153a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_153a.jpg) | [p. 4](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-08-Samuel.pdf?page=4) | **done** |
| **I Samuel 30:27–31** | **special** (A, L, S) | place \| `ולאשר` | [p. 2](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=2) | [168a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_168a.jpg) | [p. 22](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-08-Samuel.pdf?page=22) | **done** |
| **II Samuel 23:24–39** | **special** in A, mixed in S, gaps in L | in A, end of one entry \| next name | [p. 33](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=33), [p. 34](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim3b-Samuel2.pdf?page=34) | [183a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_183a.jpg), [183b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_183b.jpg) | [p. 36](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-08-Samuel.pdf?page=36) | **done** |
| I Kings 4 | gaps | irregular | [p. 7](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim4a-Kings1.pdf?page=7), [p. 8](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes2-Neviim4a-Kings1.pdf?page=8) | [187a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_187a.jpg) | [p. 5](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-09-Kings.pdf?page=5) (from 4:6) | nothing to do |
| Ezekiel 48:2–7, 23–27 | no gaps (A, L, S) | running text | [p. 378](https://commons.wikimedia.org/wiki/File:1_Aleppo_Codex_FULL_high-resolution.pdf?page=378), [p. 379](https://commons.wikimedia.org/wiki/File:1_Aleppo_Codex_FULL_high-resolution.pdf?page=379) | [303a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_303a.jpg), [303b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_303b.jpg) | [p. 26](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-12-Ezekiel.pdf?page=26), [p. 27](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-12-Ezekiel.pdf?page=27) | nothing to do |
| **Lamentations 3** | gaps | irregular, but each verse has two parts | lost | [431a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_431a.jpg), [431b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_431b.jpg) | [p. 2](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-21-Lamentations.pdf?page=2), [p. 3](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-21-Lamentations.pdf?page=3) (missing 3:17 to most of 3:62) | **done** |
| Ezra 2 | gaps, borderline | in L and S, rows of name \| `בני` from v. 43 to about v. 57, but see Decisions | lost | [447b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_447b.jpg), [448a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_448a.jpg), [448b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_448b.jpg) | [p. 1](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-24-Ezra.pdf?page=1), [p. 3](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-24-Ezra.pdf?page=3) (missing about 2:16–48) | nothing to do |
| Ezra 8 | gaps | seen in L only | lost | [452a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_452a.jpg) | list missing (about 7:25–8:14) | nothing to do |
| Ezra 10 | gaps | irregular | lost | [453b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_453b.jpg), [454a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_454a.jpg) | [p. 11](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-24-Ezra.pdf?page=11) | nothing to do |
| Nehemiah 3 | gaps | irregular | lost | [455a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_455a.jpg), [455b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_455b.jpg) | [p. 13](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-24-Ezra.pdf?page=13) (missing about 3:20–35) | nothing to do |
| Nehemiah 7 | gaps, borderline | in L, some rows of the `בני` list end in `בני`, but not in clean columns | lost | [457b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_457b.jpg), [458a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_458a.jpg) | [p. 17](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-24-Ezra.pdf?page=17) (missing about 7:43–61) | nothing to do |
| Nehemiah 12:12–21 | no gaps (L) | running text | lost | [461b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_461b.jpg) | list missing (about 12:1–28) | nothing to do |
| **I Chronicles 11:26–47** | **special** in A, mixed in S, mostly gaps in L | like II Samuel 23, less regular toward the end | [p. 14](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=14), [p. 15](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=15) | [334b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_334b.jpg) | [p. 7](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=7) | **done** |
| I Chronicles 12:10–13 | gaps in S, none in A, L | in S, a gap after each name and number, but not in columns; in A and L, running text | [p. 15](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=15) | [335a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_335a.jpg) | [p. 7](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=7) | nothing to do |
| I Chronicles 15:5–10 | gaps, borderline | in A and most of L, two lines per entry, an indented line and then a full one, like L in I Chronicles 25; in S, irregular | [p. 18](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=18) | [336a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_336a.jpg), [336b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_336b.jpg) | [p. 8](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=8) | nothing to do |
| **I Chronicles 24:7–18** | **special** (A, L), mixed in S | number \| `ל` + name | [p. 27](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=27) | [341a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_341a.jpg) | [p. 14](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=14), [p. 15](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=15) | **done** |
| **I Chronicles 25:9–31** | gaps, borderline | two lines per entry: in A, a full line, then `עשר` \| next number; in L and most of S, an indented line, then a full one | [p. 28](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=28), [p. 29](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=29) | [341b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_341b.jpg), [342a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_342a.jpg) | [p. 15](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=15) | **done** |
| I Chronicles 27:2–15 | gaps | a new line for most months | [p. 30](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=30), [p. 31](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=31) | [342b](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_342b.jpg), [343a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_343a.jpg) | [p. 16](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=16) | nothing to do |
| I Chronicles 27:16–22 | gaps (A, L, S) | irregular, as is the rest of the chapter | [p. 31](https://commons.wikimedia.org/wiki/File:Aleppo-HighRes3-Ketuvim1-Chronicles.pdf?page=31) | [343a](https://commons.wikimedia.org/wiki/File:Leningrad_Codex_Folio_343a.jpg) | [p. 16](https://commons.wikimedia.org/wiki/File:Tanakh-Sassoon1053-14-Chronicles.pdf?page=16) | nothing to do |

Ezekiel 48, Nehemiah 12:12–21, and I Chronicles 12:10–13, 15:5–10, and 27:16–22 are here
since their text is as formulaic as that of the lists which are done, going by a search for
repeated wording in everything outside the Torah, Psalms, Proverbs, and Job. The first
three have no gaps within them in MAM. Aleppo's Ezekiel is linked in the scan of the whole
codex, since it has no separate PDF.

These were judged by eye. "Mixed" means that some rows line up and others don't. The
missing parts of Sassoon 1053 are missing from the black-and-white PDFs linked here; for
Ezra and Nehemiah, the
[color scan](https://commons.wikimedia.org/wiki/File:Tanakh_(MS_Sassoon_1053)_full_scan_in_color.pdf) hasn't been checked.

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
  `ר2` with one of 4em. `ר0` is shown as only a space, but is there for layouts like
  ours: MAM's [docs](https://bdenckla.github.io/MAM-basics/MAM-parsed/plus/html/mpplus_poetic_spacing.html)
  call it an "extra division point when a verse has an odd number of stiches, for
  even-column display".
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
Ha'azinu. For a list which is part of the text around it, `space_before=False` leaves
out the one before the first row. One after a row is always there, since the row fills its line,
so nothing else would show the petucha. `offset` and `leave_out` are for rows which start or end partway through
a verse, and `gaps_at_zaqef` and `gaps_at_tevir` list verses to treat as if they had a gap at
their zaqef or tevir.

The site sizes each page by itself, so a passage whose rows may be wider than the
lines around it can be given a page of its own, with `own_page`. This holds all of it,
however long, so that its size doesn't change partway through. The page before it is
then cut short, and pages have their usual number of lines again after it.

A row is a list of columns, each a list of fragments, as in tikkun.io. Two fragments
in one column are pushed to the edges of the page (as for Haman's sons), while two
columns are lined up from row to row for Ha'azinu, and jagged in every other book. Each
of two columns can also have several fragments, as for Joshua 12.

Rules so far:
- `one_word_after_each_gap`: for Ecclesiastes 3, I Samuel 6 and 30, and I Chronicles 24. It'd also suit Esther 9, if that
  weren't from tikkun.io.
- `number_after_each_gap`: for I Chronicles 25. This is the same, but keeps a number of two words
  (e.g. `עשתי עשר`) together.
- `name_then_rest`: for II Samuel 23 and I Chronicles 11. Each entry of a list has a row of
  two columns, its name or names and then the rest of it.
- `halves_of_verses`: for Lamentations 3. Each verse is a row of two columns, divided at its main
  accent, or at a gap within it (as from `gaps_at_tevir`).
- `two_columns`: for I Chronicles 16.
- `last_word_apart`: for Joshua 12.
- `couplets_and_triplets`: for Psalms, Proverbs, and Job.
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
    is before `למות`. So the table and the tags of the same page disagree. The table is
    right (see Decisions), so `late_gaps` moves this gap one word later.
  - 5:31 (the last 2 rows): the last segment to be divided is divided after `יהוה`,
    and not before its last word, `בגברתו`. `divide_column` gives exactly this, so
    using it for that one segment, along with `late_gaps`, gives all 58 rows.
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

## Findings for Psalms, Proverbs, and Job

These are from all 4,465 verses with poetic accents, i.e. without Job 1:1–3:1 and
42:7–17. The layout below is implemented, as `couplets_and_triplets`, but its look is still to
be approved.

### Tags

- Split at every tag, including `ר0`, 4,287 verses (96%) have an even number of stichs.
  The other 178 are:
  - 65 with a single stich;
  - 33 with `ר3` then `ר1`, mostly a psalm's title and then a pair of stichs;
  - 80 others, mostly with three stichs.
- MAM has a tag after all 423 oleh veyoreds and 4,211 of 4,216 etnahtas. Below those,
  its choices can't be worked out from the accents: e.g. it has one after 522 of 802
  revias, and 18 after conjunctive accents. So follow the tags, not the accents.
- `miqra.py` reads `ר0` as a space, and keeps `ר1`–`ר4` as `Word.ends_stich`, and `ר3` and `ר4` also as
  `Word.ends_row`.

### Layout

- Each verse starts on a new row, and is split at `ר1`–`ר4`. Every two stichs are a couplet, i.e.
  a row of two jagged columns. A single stich, or a title before `ר3`, gets a row of its own.
- If a verse has an odd number of stichs, the last three are a triplet: a couplet and a stich on
  a line of its own. There are 592 of these, in 591 verses.
  - The stich by itself is either the first, at the start of the line before the couplet, or the
    third, at the end of the line after. So it's always clear which couplet it goes with.
  - Either is acceptable if its couplet is at most 23em wide (`MAX_COUPLET_WIDTH`). If neither is,
    the narrower one is used. This leaves no choice for 85 of them, e.g. Psalms 28:4.
  - For the rest, triplets at most 3 verses apart (`CLOSE_VERSES`) match wherever possible. Of 274
    such pairs only 2 don't, on either side of Psalms 40:11.
  - Where this doesn't decide it, the third is by itself, unless having the first by itself makes
    the couplet at least 2em narrower (`MUCH_NARROWER`).
  - In all, the first is by itself in 304 and the third in 288.
  - Also tried: three staggered lines, a couplet with the third stich centered below it, and
    always having the longer of the first and third by itself.
- `ר0` is ignored. It only divides a stich of a triplet to make an even number, as in Psalms
  146:8 (`יהוה | אהב צדיקים`), so would turn nearly all triplets into two couplets.
- The title of a psalm always ends a row. MAM has a `ר3` after most titles which share a verse
  with what follows, but not in 19 psalms (15, 23, 25–29, 32, 35, 37, 66, 72, 87, 98, 100, 101,
  103, 138, and 144), so these are listed in `TITLES`. A title which is a whole verse is divided as
  MAM has it, so may be a couplet, as in Psalms 39.
- Pairing starts again after any `ר3`, so nothing goes past the end of one of MAM's own rows.
- About 10% of couplets are wider than a page of the Torah (21.7em), so the pages of this layout
  are 26em wide instead (`page_width`). The 38 rows wider than that (at most 30.8em, Psalms 43:3)
  are squeezed by the site, so that the width doesn't change from page to page. The prose of Job
  is on pages of its own, with the usual width.
- Reflowing the wide rows as in II Samuel 22 would move stichs between columns, losing the
  parallelism.
- A petucha leaves an empty line, so there's one between any two psalms except 114 and 115,
  where MAM has no break, and between the sections of Proverbs.

### Accents in `accents.ts`

The page numbers are those of Wickes's
[treatise](https://archive.org/details/treatiseonacpoet00wickuoft) on the accents of
these books.

- U+0596 is a conjunctive accent in these books (pp. 12, 19–20), so is read as
  `TARHA_POETIC`, and not as `TIPEHA`. This removed 1,106 false phrase breaks, in 1,102
  verses.
- Paseqs are told apart from legarmehs using `specialMarks`. This fixed 9 verses in these
  books, and Isaiah 42:5.
- `MAHAPAKH_LEGARMEH` and `AZLA_LEGARMEH` are near, since they mark the smallest division
  of a greater accent's clause (p. 91).
  - The exception is where an azla legarmeh on a verse's first word stands in for an oleh
    veyored, which can't go there (p. 34). Our text has 18 of these: Psalms 45:13, and the
    first verses of Psalms 26, 27, 35, 37, 72, 103, 106, 111–113, 135, 138, 144, and
    147–150. These are read as `AZLA_LEGARMEH_REMOTE`, using `specialMarks`.
  - `miqra.py` finds these 18 from MAM: in 13 a line ends after the legarmeh (`ר1` or
    `ר3`), and in the other 5 a note says there's no gap after the superscription.
  - MAM agrees: only 16 of 581 legarmehs have one of `ר1`–`ר3` after them, and 13 of those
    are among these 18. The others are Proverbs 3:28 and Job 32:2 and 37:12.

## Decisions

- Don't reproduce the layout of a codex exactly where it's messy. Instead, find the general
  principle behind it, and use a rule which follows this throughout, as for the formulaic
  list of Ecclesiastes 3.
- Ezra 2 and Nehemiah 7 are left as running text with gaps. In parts of them, some rows of the
  codices end in `בני`, but this may well be a coincidence of where the lines happened to break.
- I Chronicles 24:7–18 and 25:9–31 are both formulaic, so each has one row per gap:
  - in 24, a number | the next name, which is what most rows of the Aleppo and Leningrad
    Codices have;
  - in 25, a name and `בניו ואחיו שנים עשר` | the next number. Aleppo also ends every other
    line with the next number, but has two lines per entry. The second lot has its name before
    its number, so the first row ends with `גדליהו`, as it does in Aleppo.
  - Neither has an empty line before it, though both follow a petucha (`space_before`). Only
    Leningrad has one, before 25:9.
  - All of these rows fit on a page of the usual width, but 25:30 only just does, so its gap
    is barely wider than a space.
- II Samuel 23:24–39 and I Chronicles 11:26–47 have one row per entry, as two jagged columns:
  the name | the rest of the entry. This follows neither codex: Aleppo has the end of one entry |
  the next name.
  - An entry ends at a gap, an etnachta, or the end of a verse. The last two only matter in 3
    places, where two entries have no gap between them: the etnachtas of II Samuel 23:24 and
    I Chronicles 11:39, and the end of I Chronicles 11:46.
  - A word by itself isn't an entry, so the gap before `התקועי` (II Samuel 23:26) is ignored.
    MAM has it from Aleppo, and notes that Leningrad has none.
  - Four verses of I Chronicles 11 name another person after a zaqef with no gap: 11:36
    (`אחיה הפלני`), 11:43, 11:45, and 11:46 (`ויריבי ויושויה`). These are listed in
    `gaps_at_zaqef`, so are also divided there. Zaqefs can't be used in general, since some are
    within an entry, as in 11:39 (`נחרי הברתי`).
  - The total of II Samuel 23:39 (`כל שלשים ושבעה`) isn't an entry, so starts a line of ordinary
    text (`leave_out`).
  - I Chronicles 11:47 ends with a petucha, so has an empty line after it. The one at the end of
    II Samuel 23:39 is after the total, so is shown as usual.
  - Several names in a row stay together in the first column, i.e. any words right after the
    first name which start with `ו`: `שמע ויעואל` (11:44) and `ויריבי ויושויה` (11:46).
  - 11:47 is one row, `אליאל ועובד | ויעשיאל המצביה`, divided at its gap. Probably only Jaasiel is
    `המצביה`, and the other two just have no description, so nothing of theirs could go in the
    second column.
  - A name goes on after a maqaf (`אבי־עלבון`) and after `בני` (`בני ישן`, `בני השם`), unless
    only one word is left, as in `בני הגדי`.
  - The heading `וגבורי החילים` (11:26) is left on the line before, so there's an `offset`.
    That line is on the same page as the list, so is as wide as it.
  - I Chronicles 11 has its own page, since 11:42 is about 24em wide with its gap.
- I Samuel 6:17 and 30:27–31 have the rows of the Aleppo Codex, checked against the scans.
  Both start partway through a line of text (at `אשם` in 6:17, and at `יהוה`, the last word
  of 30:26), so they have an `offset`. The last `אחד` of 6:17 is followed on its line by
  6:18, as in Aleppo and Sassoon 1053, while Leningrad starts a new line there.
- Lamentations 3 has one row per verse, as two jagged columns, divided at the verse's main accent.
  This follows no codex.
  - That accent is the etnachta in 1 verse (3:56), the zaqef in 45, and the tipcha in the other 20,
    which have neither. No verse has two zaqefs, so there's never a choice between them.
  - Two of those 20, 3:3 and 3:31, are instead divided at the tevir before the tipcha, since the
    tipcha would leave only `כל היום` and `אדני` in the second column. These are listed in
    `gaps_at_tevir`. This can't be used in general, as in 3:58 (`רבת אדני`). 3:56 is also uneven,
    but its etnachta is a real break in sense, so is kept.
  - All of these rows fit on a page of the usual width (3:56 is the widest), so it has no page of
    its own.
  - There's an empty line before and after it, since 2:22 and 3:66 both end with a petucha.
- Ecclesiastes 3 follows Wikisource's main layout of 28 rows, which it says is that of
  the Aleppo Codex, and not the 14 rows of `עת ... | ועת ...` it also offers.
- I Chronicles 16 has its rows divided as in Wikisource's main layout, which it says
  is that of the Aleppo Codex.
- Judges 5 follows Wikisource's main layout. In 5:18 its table and its tag disagree: we
  follow the table, with the gap after `למות`. Checked against the scans, this is where
  both the Aleppo Codex (p. 47) and the Leningrad Codex (139a) have it.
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
