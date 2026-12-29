import type { HighlightingOptions } from './accents';
import { HAFTARAH, MAFTIR, MEGILLAH, type Aliyah, type Book,
         type Custom } from './data';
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


// ================
//  Holiday names
// ================

/**
 * The readings `hebcal-leyning` lists as having muliple alternate maftirim
 * instead of breaking them up into separate holidays - split up by the Python
 * code (see `MAFTIR_CHOICES` in `constants.py`), so we must split them up here too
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
  "Yom HaAtzma'ut":                    ["Yom HaAtzma'ut", null, null],
};

// The same, but for the days which are listed separately from the holidays above
export const MINOR_DAYS: Record<string, RenamedHoliday> = {
  "Rosh Chodesh":         ["Rosh Chodesh", null, "Weekday"],
  "Fast Day (Morning)":   ["Fast Day", "Morning", null],
  "Fast Day (Afternoon)": ["Fast Day", "Afternoon", null],
};

// Holdays that are kept and renamed, but only add a maftir and/or haftarah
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
  "Shabbat Machar Chodesh":              ["Shabbat Machar Chodesh", null, null],
  "Shabbat HaGadol":                     ["Shabbat HaGadol", null, null],
  "Shabbat Shuva (with Vayeilech)":      ["Shabbat Shuva", null, "Vayeilech"],
  "Shabbat Shuva (with Ha'azinu)":       ["Shabbat Shuva", null, "Ha'azinu"],
};

// Holidays that are ignored for now
export const IGNORED_HOLIDAYS = new Set([
  // Evenings that only add a megillah reading which is also read later
  "Erev Tish'a B'Av",
  "Erev Purim",
  // Never read, since it's always with either Vayeilech or Ha'azinu
  "Shabbat Shuva",
  // Replacements for the haftarah of one particular parashah
  "Pinchas occurring after 17 Tammuz",
  "Kedoshim following Special Shabbat",
  "Ki Teitzei with 3rd Haftarah of Consolation",
]);


// ======================================
//  Display names of aliyot, books, etc.
// ======================================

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
 * The display name of each Haftarah custom
 */
export const CUSTOM_TITLES: Record<Custom, string> = {
  ashkenazi: "Ashkenazi",
  sephardic: "Sephardic",
  chabad: "Chabad",
};

/**
 * A function generating the display name of each part of a multi-part haftarah
 */
export const haftarahPartTitle = (part: number) => `pt. ${part}`;

/**
 * Each section of the Tanakh and its `Book`s' titles
 */
export const SECTION_BOOK_TITLES:
  [section: string, books: Partial<Record<Book, Record<number, string>>>][]
= [
  ['Torah', {
    torah: { 1: 'Genesis', 2: 'Exodus', 3: 'Leviticus',
             4: 'Numbers', 5: 'Deuteronomy' },
  }],
  ['Nevi’im • Former Prophets', {
    joshua: { 1: 'Joshua' },
    judges: { 1: 'Judges' },
    samuel: { 1: 'I Samuel', 2: "II Samuel" },
    kings: { 1: 'I Kings', 2: "II Kings" },
  }],
  ['Nevi’im • Major Prophets', {
    isaiah: { 1: 'Isaiah' },
    jeremiah: { 1: 'Jeremiah' },
    ezekiel: { 1: 'Ezekiel' },
  }],
  ['Nevi’im • Minor Prophets', {
    hosea: { 1: 'Hosea' },
    joel: { 1: 'Joel' },
    amos: { 1: 'Amos' },
    obadiah: { 1: 'Obadiah' },
    jonah: { 1: 'Jonah' },
    micah: { 1: 'Micah' },
    nahum: { 1: 'Nahum' },
    habakkuk: { 1: 'Habakkuk' },
    zephaniah: { 1: 'Zephaniah' },
    haggai: { 1: 'Haggai' },
    zechariah: { 1: 'Zechariah' },
    malachi: { 1: 'Malachi' },
  }],
  ['K’tuvim • Poetic Books', {
    psalms: { 1: 'Psalms' },
    proverbs: { 1: 'Proverbs' },
    job: { 1: 'Job' },
  }],
  ['K’tuvim • Megillot', {
    songs: { 1: 'Song of Songs' },
    ruth: { 1: 'Ruth' },
    lamentations: { 1: 'Lamentations' },
    ecclesiastes: { 1: 'Ecclesiastes' },
    esther: { 1: 'Esther' },
  }],
  ['K’tuvim • Other Writings', {
    daniel: { 1: 'Daniel' },
    ezra: { 1: 'Ezra' },
    nehemiah: { 1: 'Nehemiah' },
    chronicles: { 1: 'I Chronicles', 2: 'II Chronicles' },
  }],
];

/**
 * The name of each of the actual books making up a `Book`
 * [GENERATED ENTIRELY BY AI]
 */
export const BOOK_TITLES: Record<Book, Record<number, string>> =
  Object.assign({}, ...SECTION_BOOK_TITLES.map(([, books]) => books));

/**
 * The section of the Tanakh each `Book` is listed under
 * [GENERATED ENTIRELY BY AI]
 */
export const BOOK_SECTIONS: Record<Book, string> =
  Object.assign({}, ...SECTION_BOOK_TITLES.map(([section, books]) =>
    Object.fromEntries(Object.keys(books).map((book) => [book, section]))));


// ==================
//  Morphology codes
// ==================

/**
 * Based on: https://hb.openscriptures.org/parsing/HebrewMorphologyCodes.html
 */
export const MORPHOLOGY_NAMES = {
  partsOfSpeech: {
    A: 'adj.', Aa: 'adj.',
               Ac: 'cardinal number',
               Ag: 'adj. (gentilic)',
               Ao: 'ordinal number',
    C: 'conj.',
    D: 'adv.',
    N: 'noun', Nc: 'noun',
               Ng: 'noun (gentilic)',
               Np: 'proper noun',
    P: 'pronoun', Pd: 'demonstrative pronoun',
                  Pf: 'indefinite pronoun',
                  Pi: 'interrogative pronoun',
                  Pp: 'personal pronoun',
                  Pr: 'relative pronoun',
    R: 'preposition', Rd: 'preposition with definite article',
    S: 'suffix', Sd: 'directional he suffix',
                 Sh: 'paragogic he suffix',
                 Sn: 'paragogic nun suffix',
                 Sp: 'pronominal suffix',
    T: 'particle', Ta: 'affirmation particle',
                   Td: 'definite article',
                   Te: 'exhortation particle',
                   Ti: 'interrogative particle',
                   Tj: 'interjection',
                   Tm: 'demonstrative particle',
                   Tn: 'negative particle',
                   To: 'direct object marker',
                   Tr: 'relative particle',
    V: 'verb',
  },
  hebrewStems: {
    q: 'qal', N: 'niphal', p: 'piel', P: 'pual', h: 'hiphil', H: 'hophal',
    t: 'hithpael', o: 'polel', O: 'polal', r: 'hithpolel', m: 'poel',
    M: 'poal', k: 'palel', K: 'pulal', Q: 'qal passive', l: 'pilpel',
    L: 'polpal', f: 'hithpalpel', D: 'nithpael', j: 'pealal', i: 'pilel',
    u: 'hothpaal', c: 'tiphil', v: 'hishtaphel', w: 'nithpalel',
    y: 'nithpoel', z: 'hithpoel',
  },
  aramaicStems: {
    q: 'peal', Q: 'peil', u: 'hithpeel', p: 'pael', P: 'ithpaal',
    M: 'hithpaal', a: 'aphel', h: 'haphel', s: 'saphel', e: 'shaphel',
    H: 'hophal', i: 'ithpeel', t: 'hishtaphel', v: 'ishtaphel',
    w: 'hithaphel', o: 'polel', z: 'ithpoel', r: 'hithpolel',
    f: 'hithpalpel', b: 'hephal', c: 'tiphel', m: 'poel', l: 'palpel',
    L: 'ithpalpel', O: 'ithpolel', G: 'ittaphal',
  },
  conjugations: {
    p: ' · perf. · ',
    q: ' · seq. perf. · ',
    i: ' · impf. · ',
    w: ' · seq. impf. · ',
    h: ' · cohort. · ',
    j: ' · juss. · ',
    v: ' · imperative · ',
    r: ' · active participle · ',
    s: ' · passive participle · ',
    a: ' · inf. absolute · ',
    c: ' · inf. construct · ',
  },
  persons: { 1: '1p.',
             2: '2p.',
             3: '3p.' },
  genders: { b: 'm./f.',
             c: 'm./f.',
             f: 'f.',
             m: 'm.' },
  numbers: { d: 'dual',
             p: 'pl.',
             s: 'sing.' },
  states: { a: '',
            c: 'construct',
            d: 'determined' },
} as const;


// ====================================
//  Nav bar [GENERATED ENTIRELY BY AI]
// ====================================

/** The name of each page type, for tooltips and screen readers */
export const PAGE_NAMES: Record<PageType, string> = {
  ketiv: 'Ketiv', kri: 'Kri', tl: 'Transliteration', en: 'English',
};

/**
 * The hebcal page of any holiday whose page isn't its own name, or `null` if it
 * doesn't have one
 */
export const HOLIDAY_PAGES: Record<string, string | null> = {
  'Shabbat Chanukah': 'chanukah',
  'Rosh Chodesh': null,
  'Fast Day': null,
  'Shabbat Rosh Chodesh': null,
  'Shabbat Machar Chodesh': null,
};

/**
 * The doubled parashiyot which are shown as two separate parashiyot by default,
 * since they are more often read that way
 */
export const SEPARATE_BY_DEFAULT = ['Chukat-Balak'];
