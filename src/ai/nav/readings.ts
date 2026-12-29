// ========================================================
//  Which reading is being read [GENERATED ENTIRELY BY AI]
// ========================================================

import { SEPARATE_BY_DEFAULT, BOOK_TITLES } from "../../constants";
import { aliyahOrder, aliyotOf, combineHaftarot, CUSTOMS, divisionIsAlt,
         divisionPatternName, divisionsOf, divisionYear, loadedVerses, lookupVerseRef,
         splitYearIndices, Aliyah, Custom, Division, FULL_KRIYAH, HAFTARAH,
         inBook, MAFTIR, type Book, type BookData, type Patterns, type VerseRangeInBook, type ReadingInBooks,
         type TriennialPatternMap, type VerseRef } from "../../data";
import { neverFalls } from "../calendar";
import { Holidays, NONE } from "../holidays";
import type { Position } from "../book";
import { readRef } from "./url";

/**
 * The kinds of readings, where `'minor'` is Rosh Chodesh or a fast day, and
 * `'special'` is a special shabbat, which only
 * adds a maftir and/or replaces the haftarah of that week's parashah
 */
export type Kind = 'parashah' | 'holiday' | 'minor' | 'special';

/**
 * One way of reading something: for a holiday, on which day and what occasion
 * it falls on, and for a parashah, its `Division` (with `NONE` for its day).
 * Also, which version of its haftarah and which part of that, numbered from 1,
 * where the default for each is the first.
 */
export type Portion = { reading: string, day: string, division: string,
                        custom?: Custom, part?: number };
/** Something being read: a portion and which of its aliyot */
export type Current = { portion: Portion, aliyah: Aliyah };
/** A verse to start reading at */
export type Start = { book: Book, verse: VerseRef };
type ParashahPortion = Portion & { division: Division };

/** Every way of reading something, by day and then by division/occasion */
export type Days =
  Partial<Record<string, Partial<Record<string, ReadingInBooks>>>>;

/** A doubled parashah and the two parashiyot it combines */
type Pair = { doubled: string, singles: [string, string] };

/** Whether `a` is at or before `b`, which is never true in different scrolls */
function atOrBefore(a: Position, b: Position): boolean {
  return a.book === b.book &&
         (a.page !== b.page ? a.page < b.page : a.line <= b.line);
}

/** Compare two ranks, where earlier numbers matter more than later ones */
function ranksBefore(a: number[], b: number[]): boolean {
  const at = a.findIndex((term, i) => term !== b[i]);
  return at !== -1 && a[at] < b[at];
}

/** The range of an aliyah in an array, or an empty array if there is none */
function rangeOf(aliyot: ReadingInBooks, n: Aliyah): VerseRangeInBook[] {
  const range = aliyot[n];
  return range === undefined ? [] : [range];
}

/**
 * The aliyah `wanted` if it exists, otherwise the last one before it, otherwise
 * the first one
 */
export function aliyahIn(aliyot: ReadingInBooks,
                         wanted: Aliyah | undefined): Aliyah | undefined {
  const numbers = aliyotOf(aliyot);
  return wanted === undefined ? numbers[0]
    : aliyot[wanted] !== undefined ? wanted
    : numbers.filter((n) => aliyahOrder(n, wanted) < 0).pop() ?? numbers[0];
}

/** The versions of a portion's haftarah which there are to choose from */
export function customsOf({ haftarot }: ReadingInBooks): Custom[] {
  return CUSTOMS.filter((custom) => haftarot?.[custom] !== undefined);
}

/** An aliyah outside of the Torah, and the first and last lines it's on */
type Passage = Current & { first: Position, last: Position };

/** Everything about the readings of every book which doesn't depend on the reader */
export class BookReadings {
  readonly holidays: Holidays;
  /** The name of every reading, in order */
  readonly names: string[];
  private readonly books: Record<Book, BookData>;
  /** Every division of every parashah, in order */
  private readonly parashiyot:
    Record<string, Partial<Record<Division, ReadingInBooks>>> = {};
  private readonly allPatterns: Patterns = {};
  /** Each pair, under all three of its names */
  private readonly pairs = new Map<string, Pair>();
  private readonly days = new Map<string, Days>();
  /** See `passagesIn` */
  private readonly passages = new Map<Book, Passage[]>();

  constructor(books: Record<Book, BookData>) {
    this.books = books;
    this.holidays = new Holidays(books);
    for (const { book, aliyahLookup, patterns } of Object.values(books)) {
      Object.assign(this.allPatterns, patterns);
      for (const [name, divisions] of Object.entries(aliyahLookup)) {
        this.parashiyot[name] = Object.fromEntries(
          Object.entries(divisions ?? {}).map(([division, aliyot]) =>
            [division, inBook(book, aliyot)]));
      }
    }
    const parashiyot = Object.keys(this.parashiyot);
    for (const name of parashiyot) {
      const ofYear = (year: number) =>
        combineHaftarot(Object.values(books).map((data) =>
          [data.book, data.haftarahLookup[name]?.[year]]));
      const years = [0, 1, 2, 3].map(ofYear);
      for (const [division, aliyot] of Object.entries(this.parashiyot[name])) {
        aliyot.haftarot = years[divisionYear(division as Division)] ?? years[0];
      }
    }
    this.names = [...parashiyot, ...Object.keys(this.holidays.holidays),
                  ...Object.keys(this.holidays.minor),
                  ...Object.keys(this.holidays.special)];
    // A doubled parashah always comes just before the two it combines
    parashiyot.forEach((doubled, i) => {
      const singles: [string, string] = [parashiyot[i + 1], parashiyot[i + 2]];
      if (doubled !== `${singles[0]}-${singles[1]}`) { return; }
      const pair = { doubled, singles };
      for (const name of [doubled, ...singles]) { this.pairs.set(name, pair); }
    });
  }

  hasParashiyot(book: Book): boolean {
    return Object.keys(this.books[book].aliyahLookup).length !== 0;
  }

  kindOf(reading: string): Kind {
    if (reading in this.parashiyot) { return 'parashah'; }
    if (reading in this.holidays.holidays) { return 'holiday'; }
    return reading in this.holidays.minor ? 'minor' : 'special';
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
    return this.allPatterns[parashah] ?? {};
  }

  divisions(parashah: string): Division[] {
    return divisionsOf(this.parashiyot, parashah);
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

    let days: Days = {};
    if (reading in this.parashiyot) {
      days = { [NONE]: this.parashiyot[reading] };
    }
    else {
      const all = this.holidays.daysOf(reading);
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

  /** The aliyot of a portion, including the part of the haftarah it's at */
  aliyotIn(portion: Portion): ReadingInBooks {
    const { reading, day, division, part = 1 } = portion;
    const aliyot = this.daysOf(reading)?.[day]?.[division] ?? {};
    const range = this.partsOf(portion)[part - 1];
    return range === undefined ? aliyot : { ...aliyot, [HAFTARAH]: range };
  }

  /** Every part of the haftarah of a portion, given its custom */
  partsOf({ reading, day, division, custom }: Portion): VerseRangeInBook[] {
    const aliyot = this.daysOf(reading)?.[day]?.[division] ?? {};
    return aliyot.haftarot?.[custom ?? customsOf(aliyot)[0]] ?? [];
  }

  /**
   * A portion with the given custom and part, leaving out either if it's not
   * one of the choices for this portion
   */
  withHaftarah({ reading, day, division }: Portion,
               custom: Custom | undefined, part: number | undefined): Portion {
    const portion: Portion = { reading, day, division };
    if (custom !== undefined &&
        customsOf(this.aliyotIn(portion)).includes(custom)) {
      portion.custom = custom;
    }
    if (part !== undefined && this.partsOf(portion)[part - 1] !== undefined) {
      portion.part = part;
    }
    return portion;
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

  /** The first line of a verse, if the verses of its book have been loaded */
  lineOf(book: Book, verse: VerseRef): Position | undefined {
    return this.linesOf(book, verse)[0];
  }

  private linesOf(book: Book, verse: VerseRef): Position[] {
    const refs = lookupVerseRef(loadedVerses(book) ?? {}, verse) ?? [];
    return refs.map(({ page, line }) => ({ book, page, line }));
  }

  /** The line a range begins on */
  startOf({ book, begin }: VerseRangeInBook): Position | undefined {
    return this.lineOf(book, begin);
  }

  /** Whether a line is within a list of consecutive ranges */
  within(run: readonly VerseRangeInBook[], at: Position): boolean {
    if (run.length === 0) { return false; }
    const last = run[run.length - 1];
    const firstLine = this.startOf(run[0]);
    const lastLine = this.linesOf(last.book, last.end).at(-1);
    return firstLine !== undefined && lastLine !== undefined &&
           atOrBefore(firstLine, at) && atOrBefore(at, lastLine);
  }

  withinAliyah(portion: Portion, aliyah: Aliyah, at: Position): boolean {
    return this.within(rangeOf(this.aliyotIn(portion), aliyah), at);
  }

  /** The first part of the haftarah of a portion a line is in, if any */
  partAt(portion: Portion, at: Position): Current | null {
    const i = this.partsOf(portion).findIndex((range) =>
      this.within([range], at));
    return i === -1 ? null
      : { portion: { ...portion, part: i + 1 }, aliyah: HAFTARAH };
  }

  /** Whether a line is between two parts of the haftarah of a portion */
  betweenParts(portion: Portion, at: Position): boolean {
    const lines = this.partsOf(portion)
      .flatMap(({ book, begin, end }) =>
        [...this.linesOf(book, begin), ...this.linesOf(book, end)]);
    return lines.some((line) => atOrBefore(line, at)) &&
           lines.some((line) => atOrBefore(at, line));
  }

  /** The first aliyah of a portion a line is in, if any */
  aliyahAt(portion: Portion, at: Position): Aliyah | null {
    return aliyotOf(this.aliyotIn(portion)).find((n) =>
      this.withinAliyah(portion, n, at)) ?? null;
  }

  withinParashah(parashah: string, division: Division, at: Position): boolean {
    const aliyot =
      this.aliyotIn({ reading: parashah, day: NONE, division });
    // The maftir is always a part of the last aliyah
    return this.within(aliyotOf(aliyot).flatMap((n) =>
      n === MAFTIR || n === HAFTARAH ? [] : rangeOf(aliyot, n)), at);
  }

  /** The title of the book a parashah is in */
  titleOf(parashah: string): string {
    const first = this.parashiyot[parashah]?.[FULL_KRIYAH]?.['1'];
    if (first === undefined) return '';
    const title = BOOK_TITLES[first.book][first.begin.book];
    if (title === undefined) return '';
    return 'Weekly Readings • ' + title;
  }

  /**
   * Everything read from a book without any parashiyot - that is, every part of
   * every haftarah, and every megillah - in the order the readings are listed.
   * The verses of the book must have been loaded.
   */
  private passagesIn(book: Book): Passage[] {
    let passages = this.passages.get(book);
    if (passages === undefined) {
      passages = this.hasParashiyot(book) ? [] : this.findPassages(book);
      this.passages.set(book, passages);
    }
    return passages;
  }

  private findPassages(book: Book): Passage[] {
    const passages: Passage[] = [];
    const add = (portion: Portion, aliyah: Aliyah, range: VerseRangeInBook) => {
      if (range.book !== book) { return; }
      const first = this.startOf(range);
      const last = this.linesOf(book, range.end).at(-1);
      if (first === undefined || last === undefined) { return; }
      passages.push({ portion, aliyah, first, last });
    };
    for (const reading of this.names) {
      for (const [day, divisions] of Object.entries(this.daysOf(reading) ?? {})) {
        for (const [division, aliyot] of Object.entries(divisions ?? {})) {
          if (aliyot === undefined) { continue; }
          const portion = { reading, day, division };
          for (const n of aliyotOf(aliyot)) { add(portion, n, aliyot[n]!); }
          for (const custom of customsOf(aliyot)) {
            aliyot.haftarot![custom]!.forEach((range, i) =>
              add({ ...portion, custom, part: i + 1 }, HAFTARAH, range));
          }
        }
      }
    }
    return passages;
  }

  /** Everything read from a line of a book without any parashiyot */
  passagesAt(at: Position): Current[] {
    return this.passagesIn(at.book).filter(({ first, last }) =>
      atOrBefore(first, at) && atOrBefore(at, last));
  }

  /**
   * The parashiyot a line is in - which is two if it's in one of a pair, with
   * the default side of that pair first
   */
  parashiyotAt(at: Position): string[] {
    let found: string | null = null;
    for (const [name, divisions] of Object.entries(this.parashiyot)) {
      const first = divisions[FULL_KRIYAH]?.['1'];
      const firstLine = first === undefined ? undefined : this.startOf(first);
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
      if (n === MAFTIR || n === HAFTARAH) { continue; }
      const range = aliyot[n];
      const firstLine = range === undefined ? undefined : this.startOf(range);
      if (firstLine === undefined || !atOrBefore(firstLine, at)) { break; }
      found = n;
    }
    return found;
  }

  /**
   * The aliyah in the URL and the verses it's of, or `null` if there isn't a
   * valid one. Anything missing besides the reading is given a default.
   */
  fromUrl(): Current & { range: VerseRangeInBook } | null {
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
    const custom = Custom.safeParse(ref.custom);
    portion = this.withHaftarah(portion, custom.data, Number(ref.part ?? 1));

    const aliyot = this.aliyotIn(portion);
    const asked = Aliyah.safeParse(ref.aliyah);
    const aliyah = aliyahIn(aliyot, asked.success ? asked.data : undefined);
    const range = aliyah === undefined ? undefined : aliyot[aliyah];
    return aliyah === undefined || range === undefined
      ? null : { portion, aliyah, range };
  }
}

/** The verse to open at according to the URL, if it has a valid reading */
export function refStart(books: Record<Book, BookData>): Start | null {
  const range = new BookReadings(books).fromUrl()?.range;
  return range === undefined ? null : { book: range.book, verse: range.begin };
}

/**
 * Keeps track of which aliyah is being read. Every line is in several portions,
 * so the current one is kept until the reader leaves it, and then the best one
 * to follow it is chosen (see `rank`). Holidays are only shown if asked for,
 * and only until the reader leaves the aliyah they're in, except in a book
 * without any parashiyot, where the best haftarah or megillah for the line is
 * chosen instead (see `rankPassage`), if there is one.
 */
export class ReadingTracker {
  private readonly readings: BookReadings;
  private parashah: string | null = null;
  private division: Division = FULL_KRIYAH;
  /** The custom which was last asked for */
  private custom: Custom = CUSTOMS[0];
  /**
   * The holiday, haftarah, or megillah being shown, if any, in place of the
   * parashah above - and whether it was asked for
   */
  private held: (Current & { asked: boolean }) | null = null;
  /**
   * Whether the maftir of the parashah was asked for, since otherwise the
   * aliyah it's a part of is shown
   */
  private maftir = false;

  constructor(readings: BookReadings) { this.readings = readings; }

  reset() {
    [this.parashah, this.division] = [null, FULL_KRIYAH];
    [this.held, this.maftir] = [null, false];
  }

  /** Set the current aliyah to one which was asked for */
  ask(portion: Portion, aliyah: Aliyah) {
    const isParashah = this.readings.kindOf(portion.reading) === 'parashah';
    this.maftir = isParashah && aliyah === MAFTIR;
    if (isParashah) { this.setParashah(portion); }
    if (aliyah === HAFTARAH && portion.custom !== undefined) {
      this.custom = portion.custom;
    }
    this.held = isParashah && aliyah !== HAFTARAH
      ? null : { portion, aliyah, asked: true };
  }

  private setParashah({ reading, division }: Portion) {
    this.parashah = reading;
    this.division = Division.parse(division);
  }

  /**
   * The portion of a reading to show, given what was chosen (if anything) and
   * otherwise staying as close as possible to the current one
   */
  portionOf(reading: string,
            chosen: { day?: string, division?: string,
                      custom?: string, part?: string }): Portion {
    const custom = Custom.safeParse(chosen.custom);
    // Only a different part of the same version keeps the version being shown,
    // which might not be the one last asked for
    const shown = chosen.part === undefined
      ? undefined : this.held?.portion.custom;
    return this.readings.withHaftarah(
      this.portionWithoutHaftarah(reading, chosen),
      custom.data ?? shown ?? this.custom, Number(chosen.part ?? 1));
  }

  private portionWithoutHaftarah(
    reading: string, chosen: { day?: string, division?: string }
  ): Portion {
    const held = this.held?.portion;
    if (this.readings.kindOf(reading) !== 'parashah') {
      return this.readings.holidayPortion(
        reading, chosen.day ?? held?.day, chosen.division ?? held?.division);
    }
    const division =
      [chosen.division, held?.division].map((d) => Division.safeParse(d).data)
                                       .find((d) => d !== undefined);
    return { reading, day: NONE,
             division: this.divisionFor(reading, division ?? this.division) };
  }

  /**
   * Update and return the current aliyah given the line being read, along with
   * whether scrolling back wouldn't return to the last one
   */
  moveTo(at: Position): { current: Current | null, left: boolean } {
    let left = false;
    if (this.held !== null) {
      const { portion, aliyah, asked } = this.held;
      const current = this.heldAt(this.held, at);
      if (current !== null) {
        this.held = { ...current, asked };
        return { current, left };
      }
      // Nothing is read here, but we might be about to enter the next part
      if (aliyah === HAFTARAH && this.readings.betweenParts(portion, at)) {
        return { current: null, left };
      }
      this.held = null;
      left = asked;
    }

    if (!this.readings.hasParashiyot(at.book)) {
      const current = this.passageAt(at);
      this.held = current && { ...current, asked: false };
      return { current, left };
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
    this.setParashah(portion);
    return { current: { portion, aliyah }, left };
  }

  /**
   * The aliyah a line is in of the portion being shown, if any - preferring the
   * current one, since the aliyot of a holiday can overlap, as can the parts of
   * a haftarah
   */
  private heldAt({ portion, aliyah }: Current, at: Position): Current | null {
    if (this.readings.withinAliyah(portion, aliyah, at)) {
      return { portion, aliyah };
    }
    const part = this.readings.partAt(portion, at);
    // The rest of a parashah is kept track of separately
    if (part !== null || this.readings.kindOf(portion.reading) === 'parashah') {
      return part;
    }
    const found = this.readings.aliyahAt(portion, at);
    return found === null ? null : { portion, aliyah: found };
  }

  /** The best haftarah or megillah a line is in, if any */
  private passageAt(at: Position): Current | null {
    let best: Current | null = null;
    let bestRank: number[] = [];
    for (const { portion, aliyah } of this.readings.passagesAt(at)) {
      const rank = this.rankPassage(portion);
      if (best === null || ranksBefore(rank, bestRank)) {
        [best, bestRank] = [{ portion, aliyah }, rank];
      }
    }
    return best;
  }

  /**
   * How good of a choice a haftarah or megillah is when none was asked for, where
   * lower is better: those of the triennial year being read (if any), then of
   * the full kriyah or a holiday, then of any other year - and among those, the
   * custom last asked for, then parashiyot, then holidays, then minor
   * days, then special shabbatot, with any ties going to whichever is listed first
   */
  private rankPassage({ reading, division, custom }: Portion): number[] {
    const kind = this.readings.kindOf(reading);
    const parsed = kind === 'parashah' ? Division.parse(division) : FULL_KRIYAH;
    const year = divisionYear(parsed);
    return [
      year !== 0 && year === divisionYear(this.division) ? 0
        : year === 0 ? 1 : 2,
      custom === undefined || custom === this.custom ? 0
        : 1 + CUSTOMS.indexOf(custom),
      ['parashah', 'holiday', 'minor', 'special'].indexOf(kind),
      kind !== 'parashah' || this.readings.isDefaultSide(reading) ? 0 : 1,
      divisionIsAlt(parsed) ? 1 : 0,
      kind !== 'parashah' || this.readings.isPreferredDivision(reading, parsed)
        ? 0 : 1,
    ];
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
