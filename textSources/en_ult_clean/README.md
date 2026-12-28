# `en_ult_clean`

The most recent version of each ULT book that successfully matches against some version of the unfoldingWord Hebrew Bible. To regenerate all the files in this directory, including this one, use `poetry run pull-clean-ult`.

- Generated: 2026-12-28 18:45 UTC
- Searched: `en_ult` up to `d8fb7fcaaf`, `hbo_uhb` up to `b3a5dbf6bb`
- The version of each repository used for every book is in `pairs.json`

## Not at the latest versions

The latest versions of these books cannot be used together, so an older version of the unfoldingWord Literal Text (ULT), the unfoldingWord Hebrew Bible (UHB), or both is being used. "Behind" counts the later commits to that book which were passed over.

### 10 or more commits behind

| Book | ULT behind | ULT date | ULT SHA | ULT commit message | UHB behind | UHB date | UHB SHA |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `13-1CH.usfm` | 125 | 2020-06-09 | `9b97edaf5d` | Prepare for publishing version 11 (#2185) | 0 | 2026-08-14 | `aad8ce31d3` |
| `24-JER.usfm` | 484 | 2026-04-02 | `d43594d9d5` | Merge auto-Grant_Ailie-JER into master by Grant_Ailie (#5627 | 0 | 2021-08-23 | `07ec4ea95e` |
| `33-MIC.usfm` | 45 | 2026-05-28 | `fedc120b0c` | Merge auto-pjoakes-MIC into master by pjoakes (#6133) | 1 | 2021-06-16 | `ec27f561ae` |

The first problem between the latest versions of each:

| Book | First problem |
| --- | --- |
| `13-1CH.usfm` | 22:19 occurrences-mismatch: 'הָֽ\u2060אֱלֹהִ֔ים' claims 1 occurrence(s), the Hebrew has 2 |
| `24-JER.usfm` | 31:32 occurrences-mismatch: 'אֶת' claims 1 occurrence(s), the Hebrew has 2 |
| `33-MIC.usfm` | 5:7 occurrence-out-of-bounds: 'וְ\u2060הָיָ֣ה' is occurrence 2 of only 1 |

### Fewer than 10 commits behind

| Book | ULT behind | ULT date | ULT SHA | ULT commit message | UHB behind | UHB date | UHB SHA |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `02-EXO.usfm` | 2 | 2026-07-16 | `3ab39e578c` | bible-editor export: EXO ult → EXO-be (export-2026-07-16T05- | 1 | 2022-06-24 | `4c668c0a2a` |
| `05-DEU.usfm` | 3 | 2026-08-11 | `4109ae2d1c` | bible-editor: DEU ult → master (#6666) | 1 | 2022-05-30 | `60dcca38f6` |
| `12-2KI.usfm` | 4 | 2026-08-01 | `c98e9ecbd9` | bible-editor: 2KI ult → master (#6601) | 1 | 2022-05-28 | `68644f9033` |
| `19-PSA.usfm` | 6 | 2026-08-16 | `8455902031` | bible-editor: PSA ult → master (#6743) | 0 | 2026-08-14 | `aad8ce31d3` |
| `20-PRO.usfm` | 2 | 2026-05-28 | `21e8627f1d` | Fixes numbers and paragrahs | 1 | 2021-08-23 | `07ec4ea95e` |
| `31-OBA.usfm` | 0 | 2026-11-13 | `17bb66558d` | Changes Negev to Negeb | 1 | 2021-06-16 | `ec27f561ae` |
| `35-HAB.usfm` | 0 | 2026-11-12 | `beb276d6a0` | Fixes \b markers | 1 | 2021-06-16 | `ec27f561ae` |

The first problem between the latest versions of each:

| Book | First problem |
| --- | --- |
| `02-EXO.usfm` | 21:8 occurrences-mismatch: 'לֹא' claims 2 occurrence(s), the Hebrew has 1 |
| `05-DEU.usfm` | 22:15 occurrences-mismatch: 'ה\u2060נער' claims 1 occurrence(s), the Hebrew has 2 |
| `12-2KI.usfm` | 16:17 occurrences-mismatch: 'ו\u2060את' claims 2 occurrence(s), the Hebrew has 1 |
| `19-PSA.usfm` | 39:0 content-not-in-verse: 'לִֽידוּת֗וּן' is not a word of this verse |
| `20-PRO.usfm` | 8:35 content-not-in-verse: 'מֹצְאַי' is not a word of this verse |
| `31-OBA.usfm` | 1:11 content-not-in-verse: 'שְׁעָרָ֗יו' is not a word of this verse |
| `35-HAB.usfm` | 3:14 content-not-in-verse: 'פְּרָזָ֔יו' is not a word of this verse |
