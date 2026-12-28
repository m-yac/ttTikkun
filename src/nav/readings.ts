// ========================================================
//  Which reading is being read [GENERATED ENTIRELY BY AI]
// ========================================================

import { aliyahOrder, aliyotOf, divisionIsAlt, divisionPatternName,
         divisionsOf, divisionYear, lookupVerseRef, splitYearIndices, Aliyah,
         Division, FULL_KRIYAH, MAFTIR, type BookData, type LineVersesRef,
         type Reading, type TriennialPatternMap, type VerseRange,
         type VerseRef } from "../data";
import { neverFalls } from "../calendar";
import { Holidays, NONE } from "../holidays";
import type { Position } from "../book";
import { readRef } from "./url";

/**
 * The kinds of readings, where `'special'` is a special shabbat, which only
 * adds a maftir to that week's parashah
 */
export type Kind = 'parashah' | 'holiday' | 'special';

/**
 * One way of reading something: for a holiday, on which day and what occasion
 * it falls on, and for a parashah, its `Division` (with `NONE` for its day)
 */
export type Portion = { reading: string, day: string, division: string };
type ParashahPortion = Portion & { division: Division };

/** Every way of reading something, by day and then by division/occasion */
export type Days = Partial<Record<string, Partial<Record<string, Reading>>>>;

/** A doubled parashah and the two parashiyot it combines */
type Pair = { doubled: string, singles: [string, string] };

/**
 * The doubled parashiyot which are shown as two separate parashiyot by default,
 * since they are more often read that way
 */
const SEPARATE_BY_DEFAULT = ['Chukat-Balak'];

function atOrBefore(a: Position, b: Position): boolean {
  return a.page !== b.page ? a.page < b.page : a.line <= b.line;
}

/** Compare two ranks, where earlier numbers matter more than later ones */
function ranksBefore(a: number[], b: number[]): boolean {
  const at = a.findIndex((term, i) => term !== b[i]);
  return at !== -1 && a[at] < b[at];
}

/** The range of an aliyah in an array, or an empty array if there is none */
function rangeOf(aliyot: Reading, n: Aliyah): VerseRange[] {
  const range = aliyot[n];
  return range === undefined ? [] : [range];
}

/**
 * The aliyah `wanted` if it exists, otherwise the last one before it, otherwise
 * the first one
 */
export function aliyahIn(aliyot: Reading,
                         wanted: Aliyah | undefined): Aliyah | undefined {
  const numbers = aliyotOf(aliyot);
  return wanted === undefined ? numbers[0]
    : aliyot[wanted] !== undefined ? wanted
    : numbers.filter((n) => aliyahOrder(n, wanted) < 0).pop() ?? numbers[0];
}

/** Everything about the readings of a book which doesn't depend on the reader */
export class BookReadings {
  readonly holidays: Holidays;
  /** The name of every reading, in order */
  readonly names: string[];
  private readonly data: BookData;
  /** Each pair, under all three of its names */
  private readonly pairs = new Map<string, Pair>();
  private readonly days = new Map<string, Days>();

  constructor(data: BookData) {
    this.data = data;
    this.holidays = new Holidays(data);
    const parashiyot = Object.keys(data.aliyahLookup);
    this.names = [...parashiyot, ...Object.keys(this.holidays.holidays),
                  ...Object.keys(this.holidays.special)];
    // A doubled parashah always comes just before the two it combines
    parashiyot.forEach((doubled, i) => {
      const singles: [string, string] = [parashiyot[i + 1], parashiyot[i + 2]];
      if (doubled !== `${singles[0]}-${singles[1]}`) { return; }
      const pair = { doubled, singles };
      for (const name of [doubled, ...singles]) { this.pairs.set(name, pair); }
    });
  }

  get hasParashiyot(): boolean {
    return Object.keys(this.data.aliyahLookup).length !== 0;
  }

  kindOf(reading: string): Kind {
    if (reading in this.data.aliyahLookup) { return 'parashah'; }
    return reading in this.holidays.holidays ? 'holiday' : 'special';
  }

  pairOf(parashah: string): Pair | undefined {
    return this.pairs.get(parashah);
  }

  prefersDoubled(pair: Pair): boolean {
    return !SEPARATE_BY_DEFAULT.includes(pair.doubled);
  }

  /** Whether a parashah is the side of its pair which is shown by default */
  isDefaultSide(parashah: string): boolean {
    const pair = this.pairOf(parashah);
    return pair === undefined ||
           (parashah === pair.doubled) === this.prefersDoubled(pair);
  }

  patterns(parashah: string): TriennialPatternMap {
    return this.data.patterns[parashah] ?? {};
  }

  divisions(parashah: string): Division[] {
    return divisionsOf(this.data.aliyahLookup, parashah);
  }

  /**
   * Whether a division is the default for its year: the one where the pair is
   * combined in every other year, or if the pair is separate by default, the
   * one where it's separate in every other year
   */
  isPreferredDivision(parashah: string, division: Division): boolean {
    const pair = this.pairOf(parashah);
    const splits = splitYearIndices(division, this.patterns(parashah)).length;
    return pair !== undefined && parashah !== pair.doubled &&
           !this.prefersDoubled(pair) ? splits === 2 : splits === 0;
  }

  /**
   * Every way a reading can be read, leaving out any holidays which never fall
   * on the given day
   */
  daysOf(reading: string): Days | undefined {
    const found = this.days.get(reading);
    if (found !== undefined) { return found; }

    const parashah = this.data.aliyahLookup[reading];
    let days: Days = {};
    if (parashah !== undefined) { days = { [NONE]: parashah }; }
    else {
      const all = this.holidays.holidays[reading] ??
                  this.holidays.special[reading];
      if (all === undefined) { return undefined; }
      for (const [day, occasions] of Object.entries(all)) {
        const kept = Object.entries(occasions ?? {}).filter(([occasion]) =>
          !neverFalls(reading, day, occasion));
        if (kept.length > 0) { days[day] = Object.fromEntries(kept); }
      }
    }
    this.days.set(reading, days);
    return days;
  }

  aliyotIn({ reading, day, division }: Portion): Reading {
    return this.daysOf(reading)?.[day]?.[division] ?? {};
  }

  /**
   * The portion of a holiday with the given day and occasion, falling back to
   * the first of either if it doesn't exist
   */
  holidayPortion(reading: string, day: string | undefined,
                 division: string | undefined): Portion {
    const days = this.daysOf(reading) ?? {};
    const on = day !== undefined && days[day] !== undefined
      ? day : Object.keys(days)[0];
    const divisions = days[on] ?? {};
    return { reading, day: on,
             division: division !== undefined && divisions[division] !== undefined
               ? division : Object.keys(divisions)[0] };
  }

  lineOf(verse: VerseRef): LineVersesRef | undefined {
    return lookupVerseRef(this.data.verseLookup, verse)?.[0];
  }

  /** Whether a line is within a list of consecutive ranges */
  within(run: readonly VerseRange[], at: Position): boolean {
    if (run.length === 0) { return false; }
    const firstLine = this.lineOf(run[0].begin);
    const lastLine = lookupVerseRef(this.data.verseLookup,
                                    run[run.length - 1].end)?.at(-1);
    return firstLine !== undefined && lastLine !== undefined &&
           atOrBefore(firstLine, at) && atOrBefore(at, lastLine);
  }

  withinAliyah(portion: Portion, aliyah: Aliyah, at: Position): boolean {
    return this.within(rangeOf(this.aliyotIn(portion), aliyah), at);
  }

  withinParashah(parashah: string, division: Division, at: Position): boolean {
    const aliyot =
      this.aliyotIn({ reading: parashah, day: NONE, division });
    // The maftir is always a part of the last aliyah
    return this.within(aliyotOf(aliyot).flatMap((n) =>
      n === MAFTIR ? [] : rangeOf(aliyot, n)), at);
  }

  /** Which book of the Torah a parashah is in */
  bookOf(parashah: string): number | undefined {
    const aliyot =
      this.aliyotIn({ reading: parashah, day: NONE, division: FULL_KRIYAH });
    return aliyot['1']?.begin.book;
  }

  /**
   * The parashiyot a line is in - which is two if it's in one of a pair, with
   * the default side of that pair first
   */
  parashiyotAt(at: Position): string[] {
    let found: string | null = null;
    for (const [name, divisions] of Object.entries(this.data.aliyahLookup)) {
      const begin = divisions?.[FULL_KRIYAH]?.['1']?.begin;
      const firstLine = begin === undefined ? undefined : this.lineOf(begin);
      if (firstLine === undefined || !atOrBefore(firstLine, at)) { break; }
      found = name;
    }
    if (found === null) { return []; }
    const pair = this.pairOf(found);
    if (pair === undefined || pair.doubled === found) { return [found]; }
    return this.prefersDoubled(pair) ? [pair.doubled, found]
                                     : [found, pair.doubled];
  }

  /** The last aliyah of a parashah, except its maftir, beginning by a line */
  lastAliyahBy(portion: Portion, at: Position): Aliyah {
    const aliyot = this.aliyotIn(portion);
    let found: Aliyah = '1';
    for (const n of aliyotOf(aliyot)) {
      if (n === MAFTIR) { continue; }
      const begin = aliyot[n]?.begin;
      const firstLine = begin === undefined ? undefined : this.lineOf(begin);
      if (firstLine === undefined || !atOrBefore(firstLine, at)) { break; }
      found = n;
    }
    return found;
  }

  /**
   * The aliyah in the URL and the line it begins on, or `null` if there isn't a
   * valid one. Anything missing besides the reading is given a default.
   */
  fromUrl(): { portion: Portion, aliyah: Aliyah, at: LineVersesRef } | null {
    const ref = readRef();
    const { reading } = ref;
    if (reading === undefined || this.daysOf(reading) === undefined) {
      return null;
    }

    let portion: Portion;
    if (this.kindOf(reading) === 'parashah') {
      const chosen = Division.safeParse(ref.division);
      portion = { reading, day: NONE, division:
        chosen.success && this.divisions(reading).includes(chosen.data)
          ? chosen.data : FULL_KRIYAH };
    }
    else { portion = this.holidayPortion(reading, ref.day, ref.division); }

    const aliyot = this.aliyotIn(portion);
    const asked = Aliyah.safeParse(ref.aliyah);
    const aliyah = aliyahIn(aliyot, asked.success ? asked.data : undefined);
    const begin = aliyah === undefined ? undefined : aliyot[aliyah]?.begin;
    const at = begin === undefined ? undefined : this.lineOf(begin);
    return aliyah === undefined || at === undefined
      ? null : { portion, aliyah, at };
  }
}

/** The line to open a book at according to the URL, if it has a valid reading */
export function refStart(data: BookData): LineVersesRef | null {
  return new BookReadings(data).fromUrl()?.at ?? null;
}

/**
 * Keeps track of which aliyah is being read. Every line is in several portions,
 * so the current one is kept until the reader leaves it, and then the best one
 * to follow it is chosen (see `rank`). Holidays are only shown if asked for,
 * and only until the reader leaves the aliyah they're in.
 */
export class ReadingTracker {
  private readonly readings: BookReadings;
  private parashah: string | null = null;
  private division: Division = FULL_KRIYAH;
  /** The holiday being shown, if any, in place of the parashah above */
  private holiday: Portion | null = null;
  private holidayAliyah: Aliyah = '1';
  /**
   * Whether the maftir of the parashah was asked for, since otherwise the
   * aliyah it's a part of is shown
   */
  private maftir = false;

  constructor(readings: BookReadings) { this.readings = readings; }

  reset() {
    [this.parashah, this.division] = [null, FULL_KRIYAH];
    [this.holiday, this.maftir] = [null, false];
  }

  /** Set the current aliyah to one which was asked for */
  ask(portion: Portion, aliyah: Aliyah) {
    const isParashah = this.readings.kindOf(portion.reading) === 'parashah';
    this.maftir = isParashah && aliyah === MAFTIR;
    if (isParashah) { this.holiday = null; }
    this.set(portion, aliyah);
  }

  private set(portion: Portion, aliyah: Aliyah) {
    if (this.readings.kindOf(portion.reading) === 'parashah') {
      this.parashah = portion.reading;
      this.division = Division.parse(portion.division);
    }
    else {
      this.holiday = portion;
      this.holidayAliyah = aliyah;
    }
  }

  /**
   * The portion of a reading to show, given what was chosen (if anything) and
   * otherwise staying as close as possible to the current one
   */
  portionOf(reading: string,
            chosen: { day?: string, division?: string }): Portion {
    if (this.readings.kindOf(reading) !== 'parashah') {
      return this.readings.holidayPortion(
        reading, chosen.day ?? this.holiday?.day,
        chosen.division ?? this.holiday?.division);
    }
    const division = Division.safeParse(chosen.division);
    return { reading, day: NONE, division: this.divisionFor(
      reading, division.success ? division.data : this.division) };
  }

  /**
   * Update and return the current aliyah given the line being read, along with
   * whether scrolling back wouldn't return to the last one
   */
  moveTo(at: Position): {
    current: { portion: Portion, aliyah: Aliyah } | null, left: boolean
  } {
    let left = false;
    if (this.holiday !== null) {
      const aliyah = this.holidayAliyahAt(this.holiday, at);
      if (aliyah !== null) {
        this.holidayAliyah = aliyah;
        return { current: { portion: this.holiday, aliyah }, left };
      }
      this.holiday = null;
      left = true;
    }

    const portion = this.portionAt(at);
    if (portion === null) { return { current: null, left }; }
    if (portion.reading !== this.parashah ||
        portion.division !== this.division) {
      this.maftir = false;
    }
    left ||= this.leavesPairApart(portion.reading);
    const aliyah =
      this.maftir && this.readings.withinAliyah(portion, MAFTIR, at)
        ? MAFTIR : this.readings.lastAliyahBy(portion, at);
    this.set(portion, aliyah);
    return { current: { portion, aliyah }, left };
  }

  /**
   * The aliyah of a holiday a line is in, if any - preferring the current one,
   * since the aliyot of a holiday can overlap
   */
  private holidayAliyahAt(portion: Portion, at: Position): Aliyah | null {
    const within = (n: Aliyah) => this.readings.withinAliyah(portion, n, at);
    if (within(this.holidayAliyah)) { return this.holidayAliyah; }
    return aliyotOf(this.readings.aliyotIn(portion)).find(within) ?? null;
  }

  /**
   * The current portion if the line is still in it, otherwise the best one the
   * line is in - where the full kriyah is only ever followed by itself
   */
  private portionAt(at: Position): ParashahPortion | null {
    if (this.parashah !== null &&
        this.readings.withinParashah(this.parashah, this.division, at)) {
      return { reading: this.parashah, day: NONE, division: this.division };
    }
    const isFull = this.division === FULL_KRIYAH;
    const parashiyot = this.readings.parashiyotAt(at);
    let best: ParashahPortion | null = null;
    let bestRank: number[] = [];
    for (const parashah of parashiyot) {
      for (const division of this.readings.divisions(parashah)) {
        if ((division === FULL_KRIYAH) !== isFull ||
            !this.readings.withinParashah(parashah, division, at)) {
          continue;
        }
        const portion = { reading: parashah, day: NONE, division };
        const rank = this.rank(portion);
        if (best === null || ranksBefore(rank, bestRank)) {
          [best, bestRank] = [portion, rank];
        }
      }
    }
    if (best !== null) { return best; }
    // A triennial division might not include this line
    const parashah = parashiyot[0] ?? this.parashah;
    return parashah === null
      ? null : { reading: parashah, day: NONE,
                 division: this.divisionFor(parashah, this.division) };
  }

  /** How well a portion follows the current one, where lower is better */
  private rank({ reading: parashah, division }: ParashahPortion): number[] {
    const year = divisionYear(division);
    return [
      this.continuesSingle(parashah, division) ? 0 : 1,
      this.readings.isDefaultSide(parashah) ? 0 : 1,
      divisionIsAlt(division) === divisionIsAlt(this.division) ? 0 : 1,
      this.readings.isPreferredDivision(parashah, division) ? 0 : 1,
      Math.abs(year - divisionYear(this.division)),
      year,
    ];
  }

  /**
   * Whether the current parashah is one of a pair, and this is the other (or
   * the same) one with the same pattern
   */
  private continuesSingle(parashah: string, division: Division): boolean {
    const pair = this.readings.pairOf(parashah);
    return pair !== undefined && parashah !== pair.doubled &&
           this.parashah !== null && pair.singles.includes(this.parashah) &&
           divisionPatternName(division) === divisionPatternName(this.division);
  }

  /**
   * Whether `next` leaves a pair which isn't being shown the default way, and
   * so which scrolling back would show differently
   */
  private leavesPairApart(next: string): boolean {
    const parashah = this.parashah;
    if (parashah === null || parashah === next ||
        this.readings.isDefaultSide(parashah)) {
      return false;
    }
    const { singles } = this.readings.pairOf(parashah)!;
    return !(singles.includes(parashah) && singles.includes(next));
  }

  /**
   * The division of a parashah closest to `wanted`: itself, then the same year
   * and pattern, then the default for the same year, then the same year, then
   * the full kriyah
   */
  private divisionFor(parashah: string, wanted: Division): Division {
    const divisions = this.readings.divisions(parashah);
    if (divisions.includes(wanted)) { return wanted; }
    const ofYear = divisions.filter((d) =>
      d !== FULL_KRIYAH && divisionYear(d) === divisionYear(wanted));
    return ofYear.find((d) =>
             divisionPatternName(d) === divisionPatternName(wanted)) ??
           ofYear.find((d) => this.readings.isPreferredDivision(parashah, d)) ??
           ofYear[0] ?? FULL_KRIYAH;
  }
}
