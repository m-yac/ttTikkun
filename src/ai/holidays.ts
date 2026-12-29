// ============================================================
//  The holiday readings of a book [GENERATED ENTIRELY BY AI]
// ============================================================

import { aliyotOf, combineHaftarot, inBook, MAFTIR, MEGILLAH, type Aliyah,
         type Book, type BookData, type HolidayAliases, type ReadingInBooks } from '../data';
import { HOLIDAYS, IGNORED_HOLIDAYS, MAFTIR_CHOICES, MINOR_DAYS,
         SPECIAL_SHABBATOT, type RenamedHoliday } from '../constants';

/** The name of a day or occasion when there's nothing to distinguish it from */
export const NONE = '';

/**
 * Every holiday reading, by holiday, day, and occasion (e.g. whether it falls
 * on Shabbat), in the same order as in `../constants.ts`
 */
export type Readings =
  Partial<Record<string,           // holiday
  Partial<Record<string,           // day
  Partial<Record<string, ReadingInBooks>>>>>>; // occasion

/** The reading for each hebcal holiday, combined from every `Book` */
type ScrollLookup = Record<string, ReadingInBooks>;

const UNNUMBERED: readonly Aliyah[] = [MAFTIR, MEGILLAH];

/**
 * Throw an error if `numbered` is true but the aliyot of a reading aren't
 * numbered consecutively from 1, not including any maftir or megillah
 */
function checkAliyot(key: string, aliyot: ReadingInBooks, numbered: boolean) {
  const found = aliyotOf(aliyot)
    .filter((n) => !UNNUMBERED.includes(n)).map(Number);
  if (numbered && found.some((n, i) => n !== i + 1)) {
    throw new Error(`${key} is read as aliyot ${found.join(', ')}, which are ` +
                    `not 1 through ${found.length}`);
  }
}

/**
 * The holiday readings of every book. An error is thrown if these don't exactly
 * match the names in `../constants.ts`, in case hebcal-leyning is ever updated.
 */
export class Holidays {
  readonly holidays: Readings = {};
  /** Rosh Chodesh and the fast days */
  readonly minor: Readings = {};
  /** The special shabbatot, which only add a maftir and/or haftarah */
  readonly special: Readings = {};
  private readonly aliases: HolidayAliases = {};

  constructor(books: Record<Book, BookData>) {
    const holidayLookup: ScrollLookup = {};
    for (const data of Object.values(books)) {
      Object.assign(this.aliases, data.holidayAliases);
      for (const [key, aliyot] of Object.entries(data.holidayLookup)) {
        Object.assign(holidayLookup[key] ??= {},
                      inBook(data.book, aliyot ?? {}));
      }
    }

    for (const [key, reading] of Object.entries(holidayLookup)) {
      reading.haftarot = combineHaftarot(Object.values(books).map((data) =>
        [data.book, data.holidayHaftarahLookup[key]]));
    }

    for (const key of Object.keys(holidayLookup)) {
      if (!IGNORED_HOLIDAYS.has(key) && !(key in HOLIDAYS) &&
          !(key in MINOR_DAYS) && !(key in SPECIAL_SHABBATOT)) {
        throw new Error(`hebcal reads ${key}, which constants.ts does not name`);
      }
    }
    for (const key of IGNORED_HOLIDAYS) {
      if (!(key in holidayLookup)) {
        throw new Error(`constants.ts names ${key}, which hebcal does not read`);
      }
    }

    this.file(this.holidays, HOLIDAYS, holidayLookup, true);
    this.file(this.minor, MINOR_DAYS, holidayLookup, true);
    this.file(this.special, SPECIAL_SHABBATOT, holidayLookup, false);
  }

  /** Add each reading in `namings` to `readings` */
  private file(readings: Readings, namings: Record<string, RenamedHoliday>,
               lookup: ScrollLookup, numbered: boolean) {
    for (const [key, [holiday, day, occasion]] of Object.entries(namings)) {
      const aliyot = lookup[key];
      if (aliyot === undefined) {
        throw new Error(`constants.ts names ${key}, which hebcal does not read`);
      }
      checkAliyot(key, aliyot, numbered);
      ((readings[holiday] ??= {})[day ?? NONE] ??= {})[occasion ?? NONE] =
        aliyot;
    }
  }

  /** Every way of reading a holiday, minor day, or special shabbat */
  daysOf(name: string): Readings[string] {
    return this.holidays[name] ?? this.minor[name] ?? this.special[name];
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
    const naming = HOLIDAYS[under] ?? MINOR_DAYS[under] ??
                   SPECIAL_SHABBATOT[under];
    if (naming === undefined) { return null; }
    const [holiday, day, occasion] = naming;
    return [holiday, day ?? NONE, occasion ?? NONE];
  }
}
