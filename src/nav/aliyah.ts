// ===========================================================
//  The aliyah line of the nav bar [GENERATED ENTIRELY BY AI]
// ===========================================================

import { aliyahName, aliyotOf, bookTitles, divisionName, divisionOrder,
         divisionPatternName, divisionYear, Aliyah, FULL_KRIYAH,
         type Division, type LineVersesRef } from "../data";
import { holidayYears, loadCalendar, parashahYears } from "../calendar";
import { NONE } from "../holidays";
import type { Position, TikkunBook } from "../book";
import { aliyahIn, BookReadings, ReadingTracker, type Kind,
         type Portion } from "./readings";
import { RefLine, setOptions, SourceLink } from "./refLine";
import { RefHistory, type AliyahPart } from "./url";

const HOLIDAYS = 'Holidays';
const SPECIAL_SHABBATOT = 'Additions for Special Shabbatot';

const HEBCAL_PARASHIYOT = 'https://www.hebcal.com/sedrot/';
const HEBCAL_HOLIDAYS = 'https://www.hebcal.com/holidays/';

/**
 * The hebcal page of any holiday whose page isn't its own name, or `null` if it
 * doesn't have one
 */
const holidayPages: Record<string, string | null> = {
  'Shabbat Chanukah': 'chanukah',
  'Rosh Chodesh': null,
  'Shabbat Rosh Chodesh': null,
};

function sourceUrl(reading: string, kind: Kind): string {
  // The same as `urlFriendly` in `@hebcal/core`
  const name = reading.toLowerCase().replace(/'/g, '').replace(/ +/g, '-');
  if (kind === 'parashah') { return `${HEBCAL_PARASHIYOT}${name}`; }
  const page = reading in holidayPages ? holidayPages[reading] : name;
  return page === null ? HEBCAL_HOLIDAYS : `${HEBCAL_HOLIDAYS}${page}#reading`;
}

/** The heading for an option which is next read in the given years */
function yearsHeading(years: number[]): string {
  return years.length === 0 ? '...' : `${years.join(', ')}, …`;
}

/**
 * Which aliyah is being read, as four dropdowns which jump to whichever aliyah
 * is chosen, e.g. 'Bereshit 1 (Year 1)' or 'Yom Kippur Morning, 3 (Shabbat)'
 */
export class AliyahChoice extends RefLine<AliyahPart> {
  private readonly book: TikkunBook;
  /** Where the book opens if there's no reading in the URL */
  private readonly start: LineVersesRef;
  private readonly readings: BookReadings;
  private readonly tracker: ReadingTracker;
  private readonly history = new RefHistory();
  private readonly source = new SourceLink();

  /** Whether we're in the middle of a jump, and so should ignore any scrolling */
  private jumping = false;
  private hasCalendar = false;
  /** The reading whose years are listed in the day and division dropdowns */
  private dated: string | null = null;

  constructor(book: TikkunBook, start: LineVersesRef) {
    super(['reading', 'day',
           { text: ', ', className: 'nav-ref-comma', with: 'aliyah' },
           'aliyah',
           { text: '(', className: 'nav-ref-open', with: 'division' },
           'division',
           { text: ')', className: 'nav-ref-close', with: 'division' }],
          (which) => this.choose(which));
    this.book = book;
    this.start = start;
    this.readings = new BookReadings(book.data);
    this.tracker = new ReadingTracker(this.readings);
    this.element.append(this.source.element);

    // The calendar is large, so only load it once it's about to be needed
    for (const which of ['day', 'division'] as const) {
      this.onReach(which, () => loadCalendar(() => {
        this.hasCalendar = true;
        this.update(this.book.currentLine);
      }));
    }
  }

  /** Add a new history entry the next time the reading changes */
  keepEntry() { this.history.keep(); }

  /** Show the aliyah which the given line is in */
  update(at: Position | null) {
    this.element.hidden = !this.readings.hasParashiyot;
    if (this.element.hidden) { return this.book.setAliyah(null); }
    if (at === null || this.jumping) { return; }

    const { current, left } = this.tracker.moveTo(at);
    if (left) { this.history.keep(); }
    if (current !== null) { this.show(current.portion, current.aliyah); }
  }

  private show(portion: Portion, aliyah: Aliyah) {
    const { reading, day, division } = portion;
    const kind = this.readings.kindOf(reading);
    const aliyot = this.readings.aliyotIn(portion);

    const titles = bookTitles[this.book.data.book];
    const headings: Record<Kind, (reading: string) => string> = {
      parashah: (r) => titles[this.readings.bookOf(r) ?? 0] ?? '',
      holiday: () => HOLIDAYS,
      special: () => SPECIAL_SHABBATOT,
    };
    setOptions(this.selects.reading, this.readings.names, (r) => r,
               (r) => headings[this.readings.kindOf(r)](r));
    this.selects.reading.value = reading;
    this.source.update(sourceUrl(reading, kind), 'Reading source');

    setOptions(this.selects.aliyah, aliyotOf(aliyot), aliyahName);
    this.selects.aliyah.value = aliyah;

    // Two readings can have the same days and divisions but in different
    // years, so force `setOptions` to rebuild these when the reading changes
    if (this.hasCalendar && this.dated !== reading) {
      this.dated = reading;
      this.selects.day.replaceChildren();
      this.selects.division.replaceChildren();
    }
    if (kind === 'parashah') { this.setDivisions(reading); }
    else { this.setOccasions(reading, day); }
    this.selects.day.value = day;
    this.selects.division.value = division;
    // Hide either if the only thing it could say is nothing
    for (const which of ['day', 'division'] as const) {
      const { options } = this.selects[which];
      this.setShown(which, options.length > 1 || options[0]?.value !== NONE);
    }

    this.book.setAliyah(aliyot[aliyah] ?? null);
    this.history.write({ reading, day, aliyah, division });
    this.showSelected();
  }

  /** List the divisions of a parashah, ordered by when each is next read */
  private setDivisions(parashah: string) {
    const divisions = this.readings.divisions(parashah);
    const patterns = this.readings.patterns(parashah);
    const years = parashahYears(parashah, divisions);
    const soonest = (d: Division) =>
      d === FULL_KRIYAH ? -1 : years.get(d)?.[0] ?? Number.MAX_SAFE_INTEGER;
    const order = divisionOrder(patterns);

    setOptions(this.selects.day, [NONE], (d) => d, () => yearsHeading([]));
    setOptions(this.selects.division,
               [...divisions].sort((a, b) => soonest(a) - soonest(b) ||
                                             order(a, b)),
               (d) => divisionName(d, patterns),
               (d) => d === FULL_KRIYAH ? '' : yearsHeading(years.get(d) ?? []),
               (d) => `${divisionYear(d)} ${divisionPatternName(d)}`);
  }

  /** List the days of a holiday, and the occasions of one of them */
  private setOccasions(holiday: string, day: string) {
    const days = this.readings.daysOf(holiday) ?? {};
    const years = holidayYears(this.readings.holidays);
    const heading = (...at: string[]) =>
      yearsHeading(years.get([holiday, ...at].join('\n')) ?? []);

    setOptions(this.selects.day, Object.keys(days), (d) => d,
               (d) => heading(d));
    setOptions(this.selects.division, Object.keys(days[day] ?? {}), (d) => d,
               (d) => heading(day, d));
  }

  private choose(changed: AliyahPart) {
    const reading = this.selects.reading.value;
    if (this.readings.daysOf(reading) === undefined) { return; }
    // Only the dropdown which changed is up to date with the new choice
    const portion = this.tracker.portionOf(reading, {
      day: changed === 'day' ? this.selects.day.value : undefined,
      division: changed === 'division' ? this.selects.division.value
                                       : undefined,
    });
    const aliyah = Aliyah.safeParse(this.selects.aliyah.value);
    this.history.keep();
    this.goTo(portion, changed === 'reading' ? undefined : aliyah.data);
  }

  /** Jump to an aliyah (see `aliyahIn`) */
  private goTo(portion: Portion, wanted: Aliyah | undefined) {
    const aliyot = this.readings.aliyotIn(portion);
    const aliyah = aliyahIn(aliyot, wanted);
    const range = aliyah === undefined ? undefined : aliyot[aliyah];
    const to = range === undefined ? undefined
                                   : this.readings.lineOf(range.begin);
    if (aliyah === undefined || to === undefined) { return; }

    // Show the new aliyah immediately, since jumping to it takes a moment
    this.ask(portion, aliyah);
    this.jumping = true;
    void this.book.goTo(to).finally(() => {
      this.jumping = false;
      this.update(this.book.currentLine);
    });
  }

  private ask(portion: Portion, aliyah: Aliyah) {
    this.tracker.ask(portion, aliyah);
    this.show(portion, aliyah);
  }

  /** Show the aliyah in the URL, if any, once the book has been opened */
  restore() {
    this.goToUrl();
    this.history.start();
  }

  /** Go to the aliyah in the URL, returning false if there is none */
  private goToUrl(): boolean {
    const found = this.readings.fromUrl();
    if (found === null) { return false; }
    const { portion, aliyah } = found;
    const line = this.book.currentLine;
    this.history.overwriting(() => {
      // Don't jump if we're already there
      if (line !== null && this.readings.withinAliyah(portion, aliyah, line)) {
        this.ask(portion, aliyah);
      }
      else { this.goTo(portion, aliyah); }
    });
    return true;
  }

  /**
   * Go to the aliyah in the URL after going back or forward in the history, or
   * if there is none, to where the book was opened
   */
  back() {
    if (this.goToUrl()) { return; }
    this.tracker.reset();
    this.history.pause();
    this.jumping = true;
    void this.book.goTo(this.start).finally(() => {
      this.jumping = false;
      this.history.resume();
      this.update(this.book.currentLine);
    });
  }
}
