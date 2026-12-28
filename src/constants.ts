import type { HighlightingOptions } from './accents';
import { HAFTARAH, MAFTIR, MEGILLAH, type Aliyah, type Book } from './data';
import type { PageType } from './page';

// ======================
//  Highlighting colors
// ======================

export const highlightingOpts: HighlightingOptions = {
  defaultTextColor: '#222',
  syllableColor: 'hsl(0 67% 45%)',
  levelColors: {
    word:   { hovered:       'hsl(45 100% 67%)' /* same as phrase below! */ },
    phrase: { hovered:       'hsl(45 100% 67%)',
              parentHovered: 'hsl(45 100% 78.75%)' },
    clause: { hovered:       'hsl(45 100% 85%)' },
    verse:  { hovered:       'hsl(45, 100%, 95%)',
              hoveredText:   '#000' },
  },
};


// ==============
//  Big letters
// ==============

// Source: https://www.sofer.co.uk/large-letters
// Note that except for the ן of משפטן of Num 27:5, which Sefaria includes,
// excluded here were any which the above source lists as being in dispute or
// which otherwise only "may" or "could be" present 
export const bigLetters: 
  Record<Book,
  Record<number, // page index
  Record<number, // line index
  { word: number, consonant: number }[]>>>
= {
  torah: {
    1:   { 0:  [{ word: 0, consonant: 0 }] },  // ב of בראשית of Gen 1:1
    101: { 33: [{ word: 1, consonant: 0 }] },  // נ of נצר of Ex 34:7
    102: { 5:  [{ word: 6, consonant: 2 }] },  // ר of אחר of Ex 34:14
    124: { 22: [{ word: 7, consonant: 2 }] },  // ו of גחון of Lev 11:42
    126: { 27: [{ word: 5, consonant: 3 }] },  // ג of והתגלח of Lev 13:33
    169: { 37: [{ word: 1, consonant: 0 }] },  // י of יגדל of Num 14:17
    188: { 9:  [{ word: 7, consonant: 4 }] },  // ן of משפטן of Num 27:5
    210: { 5:  [{ word: 0, consonant: 2 },     // ע of שמע of Deut 6:4
                { word: 5, consonant: 2 }] },  // ד of אחד of Deut 6:4
    239: { 12: [{ word: 4, consonant: 3 }] },  // ל of וישלכם of Deut 29:27
    242: { 14: [{ word: 0, consonant: 0 }] },  // ה of הליהוה of Deut 32:6
  },
  esther: {},
};


// ================
//  Holiday names
// ================

/**
 * The readings `hebcal-leyning` lists as having muliple alternate maftirim
 * instead of breaking them up into separate holidays - split up by the Python
 * code (see `MAFTIR_CHOICES` in `aliyot.py`), so we must split them up here too
 */
export const MAFTIR_CHOICES: { key: string, maftirim: Record<string, string> }[] = [
  { key: "Sukkot Shabbat Chol ha-Moed",
    maftirim: {
      "M-day1": "Sukkot Shabbat Chol ha-Moed Day 1",
      "M-day2": "Sukkot Shabbat Chol ha-Moed Day 2",
      "M-day3": "Sukkot Shabbat Chol ha-Moed Day 3",
      "M-day4": "Sukkot Shabbat Chol ha-Moed Day 4",
      "M-day5": "Sukkot Shabbat Chol ha-Moed Day 5",
    } },
];

export type RenamedHoliday = [string, string | null, string | null];

// Holdays that are kept and (possibly) renamed
export const HOLIDAYS: Record<string, RenamedHoliday> = {
  "Pesach I":                          ["Pesach", "First Day", "Weekday"],
  "Pesach I (on Shabbat)":             ["Pesach", "First Day", "Shabbat"],
  "Pesach II":                         ["Pesach", "Second Day", null],
  "Pesach Chol ha-Moed Day 1":         ["Pesach", "First Day of Chol Hamoed", null],
  "Pesach Chol ha-Moed Day 2":         ["Pesach", "Second Day of Chol Hamoed", null],
  "Pesach Chol ha-Moed Day 3":         ["Pesach", "Third Day of Chol Hamoed", null],
  "Pesach Chol ha-Moed Day 4":         ["Pesach", "Fourth Day of Chol Hamoed", null],
  "Pesach Shabbat Chol ha-Moed":       ["Pesach", "Shabbat of Chol Hamoed", null],
  "Pesach VII":                        ["Pesach", "Seventh Day", "Weekday"],
  "Pesach VII (on Shabbat)":           ["Pesach", "Seventh Day", "Shabbat"],
  "Pesach VIII":                       ["Pesach", "Eighth Day", "Weekday"],
  "Pesach VIII (on Shabbat)":          ["Pesach", "Eighth Day", "Shabbat"],
  "Shavuot I":                         ["Shavuot", "First Day", null],
  "Shavuot II":                        ["Shavuot", "Second Day", "Weekday"],
  "Shavuot II (on Shabbat)":           ["Shavuot", "Second Day", "Shabbat"],
  "Tish'a B'Av":                       ["Tish'a B'Av", null, null],
  "Rosh Hashana I":                    ["Rosh Hashana", "First Day", "Weekday"],
  "Rosh Hashana I (on Shabbat)":       ["Rosh Hashana", "First Day", "Shabbat"],
  "Rosh Hashana II":                   ["Rosh Hashana", "Second Day", null],
  "Yom Kippur":                        ["Yom Kippur", "Morning", "Weekday"],
  "Yom Kippur (on Shabbat)":           ["Yom Kippur", "Morning", "Shabbat"],
  "Yom Kippur (Mincha, Traditional)":  ["Yom Kippur", "Afternoon", "Traditional"],
  "Yom Kippur (Mincha, Alternate)":    ["Yom Kippur", "Afternoon", "Alternate"],
  "Sukkot I":                          ["Sukkot", "First Day", "Weekday"],
  "Sukkot I (on Shabbat)":             ["Sukkot", "First Day", "Shabbat"],
  "Sukkot II":                         ["Sukkot", "Second Day", null],
  "Sukkot Chol ha-Moed Day 1":         ["Sukkot", "First Day of Chol Hamoed", "Weekday"],
  "Sukkot Chol ha-Moed Day 2":         ["Sukkot", "Second Day of Chol Hamoed", "Weekday"],
  "Sukkot Chol ha-Moed Day 3":         ["Sukkot", "Third Day of Chol Hamoed", "Weekday"],
  "Sukkot Chol ha-Moed Day 4":         ["Sukkot", "Fourth Day of Chol Hamoed", "Weekday"],
  "Sukkot Chol ha-Moed Day 5":         ["Sukkot", "Fifth Day of Chol Hamoed", "Weekday"],
  // NB: The five entries below are from us, not hebcal-leyning (see MAFTIR_CHOICES)
  "Sukkot Shabbat Chol ha-Moed Day 1": ["Sukkot", "First Day of Chol Hamoed", "Shabbat"],
  "Sukkot Shabbat Chol ha-Moed Day 2": ["Sukkot", "Second Day of Chol Hamoed", "Shabbat"],
  "Sukkot Shabbat Chol ha-Moed Day 3": ["Sukkot", "Third Day of Chol Hamoed", "Shabbat"],
  "Sukkot Shabbat Chol ha-Moed Day 4": ["Sukkot", "Fourth Day of Chol Hamoed", "Shabbat"],
  "Sukkot Shabbat Chol ha-Moed Day 5": ["Sukkot", "Fifth Day of Chol Hamoed", "Shabbat"],
  "Sukkot Final Day (Hoshana Raba)":   ["Sukkot", "Final Day (Hoshana Raba)", null],
  "Shmini Atzeret":                    ["Shmini Atzeret", null, "Weekday"],
  "Shmini Atzeret (on Shabbat)":       ["Shmini Atzeret", null, "Shabbat"],
  "Erev Simchat Torah":                ["Simchat Torah", "Evening", null],
  "Simchat Torah":                     ["Simchat Torah", "Morning", "Weekday"],
  "Simchat Torah (on Shabbat)":        ["Simchat Torah", "Morning", "Shabbat"],
  "Chanukah Day 1":                    ["Chanukah", "First Day", "Weekday"],
  "Chanukah Day 2":                    ["Chanukah", "Second Day", "Weekday"],
  "Chanukah Day 3":                    ["Chanukah", "Third Day", "Weekday"],
  "Chanukah Day 4":                    ["Chanukah", "Fourth Day", "Weekday"],
  "Chanukah Day 5":                    ["Chanukah", "Fifth Day", "Weekday"],
  "Chanukah Day 6":                    ["Chanukah", "Sixth Day", "Rosh Chodesh"],
  "Chanukah Day 7":                    ["Chanukah", "Seventh Day", "Weekday"],
  "Chanukah Day 7 (on Rosh Chodesh)":  ["Chanukah", "Seventh Day", "Rosh Chodesh"],
  "Chanukah Day 8":                    ["Chanukah", "Eighth Day", "Weekday"],
  "Purim":                             ["Purim", null, null],
  "Rosh Chodesh":                      ["Rosh Chodesh", null, "Weekday"],
  "Yom HaAtzma'ut":                    ["Yom HaAtzma'ut", null, null],
};

// Holdays that are kept and renamed, but only add a maftir
export const SPECIAL_SHABBATOT: Record<string, RenamedHoliday> = {
  "Chanukah Day 1 (on Shabbat)":         ["Shabbat Chanukah", "First Day", null],
  "Chanukah Day 2 (on Shabbat)":         ["Shabbat Chanukah", "Second Day", null],
  "Chanukah Day 3 (on Shabbat)":         ["Shabbat Chanukah", "Third Day", null],
  "Chanukah Day 4 (on Shabbat)":         ["Shabbat Chanukah", "Fourth Day", null],
  "Chanukah Day 5 (on Shabbat)":         ["Shabbat Chanukah", "Fifth Day", null],
  "Chanukah Day 7 (on Shabbat)":         ["Shabbat Chanukah", "Seventh Day", null],
  "Shabbat Rosh Chodesh Chanukah":       ["Shabbat Chanukah", "Rosh Chodesh", null],
  "Chanukah Day 8 (on Shabbat)":         ["Shabbat Chanukah", "Eighth Day", null],
  "Shabbat HaChodesh":                   ["Shabbat HaChodesh", null, "–"],
  "Shabbat HaChodesh (on Rosh Chodesh)": ["Shabbat HaChodesh", null, "Rosh Chodesh"],
  "Shabbat Parah":                       ["Shabbat Parah", null, null],
  "Shabbat Shekalim":                    ["Shabbat Shekalim", null, "–"],
  "Shabbat Shekalim (on Rosh Chodesh)":  ["Shabbat Shekalim", null, "Rosh Chodesh"],
  "Shabbat Zachor":                      ["Shabbat Zachor", null, null],
  "Shabbat Rosh Chodesh":                ["Shabbat Rosh Chodesh", null, "–"],
  "Masei on Shabbat Rosh Chodesh":       ["Shabbat Rosh Chodesh", null, "Masei"],
};

// Holdays that are ignored for now
export const IGNORED_HOLIDAYS = new Set([
  // Evenings that only add a megillah reading which is also read later
  "Erev Tish'a B'Av",
  "Erev Purim",
  // Holidays that don't add any aliyot (i.e. only a haftarah)
  "Shabbat HaGadol",
  "Shabbat Shuva (with Vayeilech)",
  "Shabbat Shuva (with Ha'azinu)",
  "Shabbat Shuva",
  "Pinchas occurring after 17 Tammuz",
  "Kedoshim following Special Shabbat",
  "Ki Teitzei with 3rd Haftarah of Consolation",
  "Shabbat Machar Chodesh",
  // Holidays that don't have a particular date
  "Fast Day (Morning)",
  "Fast Day (Afternoon)",
]);


// ==================================
//  Aliyah, book, and section titles
// ==================================

/**
 * The display name of each of each aliyah code
 */
export const ALIYAH_TITLES: Record<Aliyah, string> = {
  '1': '1', '2': '2', '3': '3', '4': '4',
  '5': '5', '6': '6', '7': '7', '8': '8',
  [MAFTIR]: "Maftir",
  [HAFTARAH]: "Haftarah",
  [MEGILLAH]: "Megillah",
};

/**
 * The name of each of the actual books making up a `Book`
 */
export const BOOK_TITLES: Record<Book, Record<number, string>> = {
  torah: { 1: 'Genesis', 2: 'Exodus', 3: 'Leviticus',
           4: 'Numbers', 5: 'Deuteronomy' },
  esther: { 1: 'Esther' },
};

/**
 * The sections of the Tanakh
 */
export const bookSections = [
  'Torah',
  'Writings - Megillot'
] as const;
export type BookSection = typeof bookSections[number];

/**
 * The section of the Tanakh each `Book` is listed under
 */
export const BOOK_SECTIONS: Record<Book, BookSection> = {
  torah: 'Torah',
  esther: 'Writings - Megillot',
};


// ====================================
//  Nav bar [GENERATED ENTIRELY BY AI]
// ====================================

/** The name of each page type, for tooltips and screen readers */
export const PAGE_NAMES: Record<PageType, string> = {
  ketiv: 'Ketiv', kri: 'Kri', tl: 'Transliteration', en: 'English',
};

/** Where the text of each page type comes from */
export const PAGE_SOURCES: Record<PageType, string> = {
  ketiv: 'https://github.com/akivajgordon/tikkun.io#readme',
  kri: 'https://github.com/akivajgordon/tikkun.io#readme',
  tl: 'transliterate',
  en: 'https://git.door43.org/unfoldingWord/en_ult/#readme',
};

/**
 * The hebcal page of any holiday whose page isn't its own name, or `null` if it
 * doesn't have one
 */
export const HOLIDAY_PAGES: Record<string, string | null> = {
  'Shabbat Chanukah': 'chanukah',
  'Rosh Chodesh': null,
  'Shabbat Rosh Chodesh': null,
};

/**
 * The doubled parashiyot which are shown as two separate parashiyot by default,
 * since they are more often read that way
 */
export const SEPARATE_BY_DEFAULT = ['Chukat-Balak'];
