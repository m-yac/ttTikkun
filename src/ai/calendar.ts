// ==========================================================
//  When each reading is next read [GENERATED ENTIRELY BY AI]
// ==========================================================

import type { HDate } from '@hebcal/core';
import { divisionYear, divisionPatternName, FULL_KRIYAH, MAFTIR,
         TriennialDivision, type Division } from '../data';
import { NONE, type Holidays } from './holidays';

/**
 * Whether to use Israel's calendar - whose readings are left out of our data
 * (see `aliyot.py`), besides those in `ONLY_IN_ISRAEL`
 */
const IL = false;

/** How many years to list for each reading */
const AHEAD = 2;

/**
 * How many triennial cycles ahead to look - which is exactly enough to find
 * `AHEAD` years for the rarest division (Vayakhel and Pekudei as `SSS`)
 */
const CYCLES = 263;

/**
 * How many years ahead to look for holidays - which is enough to find `AHEAD`
 * years for the rarest (about every twenty years)
 */
const YEARS = 25;

/** The key for a holiday and day, and possibly an occasion */
function place(...parts: readonly string[]): string {
  return parts.join('\n');
}

/**
 * The readings which only happen in Israel but which hebcal doesn't mark as
 * such, checked against two thousand years of the diaspora's calendar
 */
const ONLY_IN_ISRAEL: ReadonlySet<string> = new Set([
  place('Sukkot', 'Fifth Day of Chol Hamoed', 'Weekday'),
  place('Sukkot', 'Fifth Day of Chol Hamoed', 'Shabbat'),
  place('Sukkot', 'Second Day of Chol Hamoed', 'Shabbat'),
  place('Simchat Torah', 'Morning', 'Shabbat'),
]);

/**
 * The readings which hebcal lists but which never happen, checked against three
 * hundred years - the fifth day of Chanukah can't be on Shabbat
 */
const NEVER_FALLS: ReadonlySet<string> = new Set([
  place('Shabbat Chanukah', 'Fifth Day', NONE),
]);

/** Whether a holiday reading never happens in our calendar */
export function neverFalls(holiday: string, day: string, occasion: string):
    boolean {
  const at = place(holiday, day, occasion);
  return ONLY_IN_ISRAEL.has(at) || NEVER_FALLS.has(at);
}

/**
 * Readings which hebcal has no event for, since they aren't in the morning, and
 * the readings which are always on the same day
 */
const SAME_DAY: Record<string, readonly string[]> = {
  [place('Yom Kippur', 'Afternoon')]: [place('Yom Kippur', 'Morning')],
  [place('Simchat Torah', 'Evening')]: [place('Simchat Torah', 'Morning')],
};

/** The hebcal modules, which are large so are only loaded by `loadCalendar` */
type Hebcal = {
  core: typeof import('@hebcal/core'),
  leyning: typeof import('@hebcal/leyning'),
  triennial: typeof import('@hebcal/triennial'),
};
let hebcal: Hebcal | null = null;

/** The date when the calendar was loaded */
let today: HDate;

/**
 * Load the calendar then call `ready` - before which, or if this fails, no
 * reading has any years
 */
export function loadCalendar(ready: () => void) {
  if (hebcal !== null) { return ready(); }
  void Promise.all([import('@hebcal/core'), import('@hebcal/leyning'),
                    import('@hebcal/triennial')])
    .then(([core, leyning, triennial]) => {
      hebcal = { core, leyning, triennial };
      today = new core.HDate(new Date());
      ready();
    })
    .catch(() => {});
}

/** The civil year of a date, or `null` if it's in the past */
function yearOf(date: HDate | undefined): number | null {
  return date !== undefined && date.abs() >= today.abs()
    ? date.greg().getFullYear() : null;
}


// ================
//  The parashiyot
// ================

const cache = new Map<string, Map<string, number[]>>();

/**
 * The name hebcal uses for a division - divisions with the
 * same key are always read in the same years
 */
function readingKey(division: Division): string {
  return `${divisionPatternName(division)}.${divisionYear(division)}`;
}

/** The next years in which `parashah` is read as each of `divisions` */
export function parashahYears(parashah: string,
                              divisions: readonly Division[]):
    Map<string, number[]> {
  if (hebcal === null) { return new Map(); }
  const found = cache.get(parashah);
  if (found !== undefined) { return found; }

  const { getTriennial, Triennial } = hebcal.triennial;
  // The years for each `readingKey`
  const readings = new Map<string, number[]>();
  for (const division of divisions) {
    if (division === FULL_KRIYAH) { continue; }
    readings.set(readingKey(division), []);
  }

  const start = Triennial.getCycleStartYear(today.getFullYear());
  const wanting = () =>
    [...readings.values()].some((years) => years.length < AHEAD);
  for (let n = 0; n < CYCLES && wanting(); n++) {
    let cycle;
    try { cycle = getTriennial(start + 3 * n); }
    catch { break; }

    try {
      for (let yr = 0; yr < 3; yr++) {
        const reading = cycle.getReading(parashah, yr);
        // Skip any year where the pair is read the other way
        if (reading.aliyot === undefined) { continue; }
        const year = yearOf(reading.date);
        // The year in hebcal's name may not be this one, if the parashah is
        // read the same way every year, so only use its pattern
        const named = TriennialDivision.safeParse(reading.variation);
        if (!named.success) { continue; }
        const key = `${divisionPatternName(named.data)}.${yr + 1}`;
        const years = readings.get(key);
        if (year !== null && years !== undefined && years.length < AHEAD) {
          years.push(year);
        }
      }
    }
    catch { break; }
  }

  const years = new Map<string, number[]>();
  for (const division of divisions) {
    const read = readings.get(readingKey(division));
    if (read !== undefined) { years.set(division, read); }
  }
  cache.set(parashah, years);
  return years;
}


// ==============
//  The holidays
// ==============

/** See `holidayYears` */
let scanned: Map<string, number[]> | null = null;

/** Add a year for a key, keeping them sorted */
function remember(years: Map<string, number[]>, at: string, year: number) {
  const found = years.get(at) ?? [];
  if (found.includes(year)) { return; }
  found.push(year);
  found.sort((a, b) => a - b);
  years.set(at, found);
}

/**
 * Add the year of `date` for the reading hebcal calls `key`, if it's one of
 * ours - both for its day and for its day and occasion
 */
function found(holidays: Holidays, years: Map<string, number[]>, key: string,
               cholHaMoedDay: number | undefined, date: HDate | undefined) {
  const year = yearOf(date);
  if (year === null) { return; }
  const at = holidays.place(key, cholHaMoedDay);
  if (at === null) { return; }
  const [holiday, day, occasion] = at;
  remember(years, place(holiday, day), year);
  remember(years, place(holiday, day, occasion), year);
}

/**
 * Find the next years for every holiday. Most are events in hebcal, but special
 * shabbatot can only be found by the reason hebcal gives for their maftir.
 */
function scanHolidays(holidays: Holidays): Map<string, number[]> {
  const { HDate, HebrewCalendar } = hebcal!.core;
  const { getLeyningKeyForEvent, getLeyningOnDate } = hebcal!.leyning;
  const years = new Map<string, number[]>();

  for (let i = 0; i < YEARS; i++) {
    const year = today.getFullYear() + i;
    for (const event of HebrewCalendar.getHolidaysForYearArray(year, IL)) {
      const key = getLeyningKeyForEvent(event, IL);
      if (key !== undefined) {
        found(holidays, years, key, event.cholHaMoedDay, event.getDate());
      }
    }
    // Check every Shabbat, starting from the first after 1 Tishrei
    let date = new HDate(1, 7, year);
    while (date.getDay() !== 6) { date = date.next(); }
    for (; date.getFullYear() === year; date = new HDate(date.abs() + 7)) {
      const reading = getLeyningOnDate(date, IL, false);
      const maftir = reading !== undefined && 'reason' in reading
        ? reading.reason?.[MAFTIR] : undefined;
      if (maftir !== undefined) {
        found(holidays, years, maftir, undefined, date);
      }
    }
  }

  for (const [at, sources] of Object.entries(SAME_DAY)) {
    const read = [...new Set(sources.flatMap((from) => years.get(from) ?? []))]
                   .sort((a, b) => a - b);
    const [holiday, day] = at.split('\n');
    years.set(at, read);
    for (const occasion of Object.keys(holidays.holidays[holiday]?.[day] ?? {})) {
      years.set(place(at, occasion), read);
    }
  }

  for (const [at, read] of years) { years.set(at, read.slice(0, AHEAD)); }
  return years;
}

/**
 * The next years for each holiday reading, both by day (`'Pesach\nFirst Day'`)
 * and by day and occasion (`'Pesach\nFirst Day\nShabbat'`)
 */
export function holidayYears(holidays: Holidays): Map<string, number[]> {
  if (hebcal === null) { return new Map(); }
  return scanned ??= scanHolidays(holidays);
}
