import { aliyotOf, MAFTIR, type BookData, type HolidayAliases,
         type HolidayLookup, type Reading } from './data';

/**
 * The readings `hebcal-leyning` lists as having muliple alternate maftirim
 * instead of breaking them up into separate holidays - split up by the Python
 * code (see `MAFTIR_CHOICES` in `aliyot.py`), so we must split them up here too
 */
const MAFTIR_CHOICES: { key: string, maftirim: Record<string, string> }[] = [
  { key: "Sukkot Shabbat Chol ha-Moed",
    maftirim: {
      "M-day1": "Sukkot Shabbat Chol ha-Moed Day 1",
      "M-day2": "Sukkot Shabbat Chol ha-Moed Day 2",
      "M-day3": "Sukkot Shabbat Chol ha-Moed Day 3",
      "M-day4": "Sukkot Shabbat Chol ha-Moed Day 4",
      "M-day5": "Sukkot Shabbat Chol ha-Moed Day 5",
    } },
];

type RenamedHoliday = [string, string | null, string | null];

// Holdays that are kept and (possibly) renamed
const HOLIDAYS: Record<string, RenamedHoliday> = {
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
const SPECIAL_SHABBATOT: Record<string, RenamedHoliday> = {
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
const IGNORED_HOLIDAYS = new Set([
  // Holidays that don't add any aliyot (i.e. only a haftarah)
  "Erev Tish'a B'Av",
  "Erev Purim",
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

// ========================================================
//  [EVERYTHING BELOW THIS POINT GENERATED ENTIRELY BY AI]
// ========================================================

/** The name of a day or occasion when there's nothing to distinguish it from */
export const NONE = '';

/**
 * Every holiday reading, by holiday, day, and occasion (e.g. whether it falls
 * on Shabbat), in the same order as above
 */
export type Readings =
  Partial<Record<string,           // holiday
  Partial<Record<string,           // day
  Partial<Record<string, Reading>>>>>>; // occasion

/**
 * Throw an error if `numbered` is true but the aliyot of a reading aren't
 * numbered consecutively from 1, not including any maftir
 */
function checkAliyot(key: string, aliyot: Reading, numbered: boolean) {
  const found = aliyotOf(aliyot).filter((n) => n !== MAFTIR).map(Number);
  if (numbered && found.some((n, i) => n !== i + 1)) {
    throw new Error(`${key} is read as aliyot ${found.join(', ')}, which are ` +
                    `not 1 through ${found.length}`);
  }
}

/**
 * The holiday readings of a book. An error is thrown if these don't exactly
 * match the names above, in case hebcal-leyning is ever updated.
 */
export class Holidays {
  readonly holidays: Readings = {};
  /** The special shabbatot, which only add a maftir */
  readonly special: Readings = {};
  private readonly aliases: HolidayAliases;

  constructor(data: BookData) {
    const { holidayLookup } = data;
    this.aliases = data.holidayAliases;
    if (Object.keys(holidayLookup).length === 0) { return; }

    for (const key of Object.keys(holidayLookup)) {
      if (!IGNORED_HOLIDAYS.has(key) && !(key in HOLIDAYS) &&
          !(key in SPECIAL_SHABBATOT)) {
        throw new Error(`hebcal reads ${key}, which holidays.ts does not name`);
      }
    }
    for (const key of IGNORED_HOLIDAYS) {
      if (!(key in holidayLookup)) {
        throw new Error(`holidays.ts names ${key}, which hebcal does not read`);
      }
    }

    this.file(this.holidays, HOLIDAYS, holidayLookup, true);
    this.file(this.special, SPECIAL_SHABBATOT, holidayLookup, false);
  }

  /** Add each reading in `namings` to `readings` */
  private file(readings: Readings, namings: Record<string, RenamedHoliday>,
               lookup: HolidayLookup, numbered: boolean) {
    for (const [key, [holiday, day, occasion]] of Object.entries(namings)) {
      const aliyot = lookup[key];
      if (aliyot === undefined) {
        throw new Error(`holidays.ts names ${key}, which hebcal does not read`);
      }
      checkAliyot(key, aliyot, numbered);
      ((readings[holiday] ??= {})[day ?? NONE] ??= {})[occasion ?? NONE] =
        aliyot;
    }
  }

  /**
   * The holiday, day, and occasion of the reading hebcal calls `key`, or `null`
   * if it's ignored - given which day of chol hamoed it's on, if any
   */
  place(key: string, cholHaMoedDay?: number): [string, string, string] | null {
    let under = this.aliases[key] ?? key;
    // See `MAFTIR_CHOICES`
    const choice = MAFTIR_CHOICES.find((c) => c.key === under);
    if (choice !== undefined) {
      const split = choice.maftirim[`M-day${cholHaMoedDay}`];
      if (split === undefined) { return null; }
      under = split;
    }
    const naming = HOLIDAYS[under] ?? SPECIAL_SHABBATOT[under];
    if (naming === undefined) { return null; }
    const [holiday, day, occasion] = naming;
    return [holiday, day ?? NONE, occasion ?? NONE];
  }
}
