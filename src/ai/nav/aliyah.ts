// ===========================================================
//  The aliyah line of the nav bar [GENERATED ENTIRELY BY AI]
// ===========================================================

import { ALIYAH_TITLES, CUSTOM_TITLES, haftarahPartTitle,
         HOLIDAY_PAGES } from "../../constants";
import { aliyotOf, divisionName, divisionOrder,
         divisionPatternName, divisionYear, Aliyah, FULL_KRIYAH,
         HAFTARAH, type Division } from "../../data";
import { holidayYears, loadCalendar, parashahYears,
         upcomingReadings } from "../calendar";
import { NONE } from "../holidays";
import type { Position, TikkunBook } from "../book";
import { aliyahIn, BookReadings, customsOf, ReadingTracker,
         type Current, type Kind,
         type Portion, type Start } from "./readings";
import { RefLine, setOptions, SourceLink } from "./refLine";
import type { AliyahPart, RefHistory } from "./url";

const HOLIDAYS = 'Holiday Readings';
const MINOR_DAYS = 'Other Special Readings';
const SPECIAL_SHABBATOT = 'Additions for Special Shabbatot';

const HEBCAL_PARASHIYOT = 'https://www.hebcal.com/sedrot/';
const HEBCAL_HOLIDAYS = 'https://www.hebcal.com/holidays/';

function sourceUrl(reading: string, kind: Kind): string {
  // The same as `urlFriendly` in `@hebcal/core`
  const name = reading.toLowerCase().replace(/'/g, '').replace(/ +/g, '-');
  if (kind === 'parashah') { return `${HEBCAL_PARASHIYOT}${name}`; }
  const page = reading in HOLIDAY_PAGES ? HOLIDAY_PAGES[reading] : name;
  return page === null ? HEBCAL_HOLIDAYS : `${HEBCAL_HOLIDAYS}${page}#reading`;
}

/** The heading for an option which is next read in the given years */
function yearsHeading(years: number[]): string {
  return years.length === 0 ? '...' : `${years.join(', ')}, …`;
}

/**
 * 'NEXT' in Unicode's bold letters, since not every browser lets the options of
 * a dropdown be styled
 */
const NEXT = '𝗡𝗘𝗫𝗧';

/** What's added in the reading dropdown to one which is next read on `date` */
function upcomingMark(date: Date): string {
  const on = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return ` · ${NEXT} (${on})`;
}

/** How long to wait before loading the calendar in the background, in ms */
const CALENDAR_DELAY = 2000;

/** What the reading dropdown says where nothing is read */
const NO_READING = '—';

/** The dropdowns which are listed in parentheses */
const QUALIFIERS = ['division', 'custom', 'part'] as const;

/**
 * Which aliyah is being read, as several dropdowns which jump to whichever
 * aliyah is chosen, e.g. 'Bereshit 1 (Year 1)', 'Yom Kippur Morning, 3
 * (Shabbat)', or 'Masei Haftarah (Full, Sephardic, pt. 2)' - or if nothing is
 * read here, just `NO_READING`, from which a reading can still be chosen
 */
export class AliyahChoice extends RefLine<AliyahPart> {
  private readonly book: TikkunBook;
  /** Where the book opens if there's no reading in the URL */
  private readonly start: Start;
  private readonly readings: BookReadings;
  private readonly tracker: ReadingTracker;
  private readonly history: RefHistory;
  private readonly source = new SourceLink();

  /** Whether we're in the middle of a jump, and so should ignore any scrolling */
  private jumping = false;
  /**
   * The aliyah last jumped to, and the line that was at the center once we got
   * there, or `null` if we haven't yet. It's shown until we're scrolled away from
   * there, whatever else is read on that line (see also `currentVerse` in
   * `../book.ts`).
   */
  private jumpedTo: (Current & { settledAt: Position | null }) | null = null;
  private hasCalendar = false;
  /** The readings to mark in the reading dropdown, once the calendar loads */
  private upcoming: ReadonlyMap<string, Date> = new Map();
  /** The reading whose years are listed in the day and division dropdowns */
  private dated: string | null = null;

  constructor(book: TikkunBook, start: Start, history: RefHistory) {
    super(['reading', 'day',
           { text: ', ', className: 'nav-ref-comma',
             when: (shown) => shown('aliyah') },
           'aliyah',
           { text: '(', className: 'nav-ref-open',
             when: (shown) => QUALIFIERS.some(shown) },
           'division',
           { text: ', ', className: 'nav-ref-comma',
             when: (shown) => shown('division') && shown('custom') },
           'custom',
           { text: ', ', className: 'nav-ref-comma',
             when: (shown) => shown('part') &&
                              (shown('division') || shown('custom')) },
           'part',
           { text: ')', className: 'nav-ref-close',
             when: (shown) => QUALIFIERS.some(shown) }],
          (which) => this.choose(which));
    this.book = book;
    this.start = start;
    this.history = history;
    this.readings = new BookReadings(book.books);
    this.tracker = new ReadingTracker(this.readings);
    this.element.append(this.source.element);

    // The calendar is large, so only load it once it's about to be needed
    for (const which of ['day', 'division'] as const) {
      this.onReach(which, () => loadCalendar(() => {
        this.hasCalendar = true;
        this.update(this.book.currentLine);
      }));
    }
    // On a touchscreen there's no warning before the reading dropdown opens, so
    // also load it in the background
    const mark = () => loadCalendar(() => {
      if (this.upcoming.size > 0) { return; }
      this.upcoming = upcomingReadings(this.readings.holidays);
      this.markUpcoming();
    });
    this.onReach('reading', mark);
    window.setTimeout(mark, CALENDAR_DELAY);
  }

  /** Whether anything is read here */
  hasReading = false;

  /** Show the aliyah which the given line is in */
  update(at: Position | null) {
    if (at === null || this.jumping) { return; }

    if (this.jumpedTo !== null) {
      const { portion, aliyah, settledAt } = this.jumpedTo;
      if (settledAt !== null && at.book === settledAt.book &&
          at.page === settledAt.page && at.line === settledAt.line) {
        return this.show(portion, aliyah);
      }
      this.jumpedTo = null;
    }

    const { current, left } = this.tracker.moveTo(at);
    // Going back to a verse wouldn't return to the reading either way
    if (left && this.history.kind === 'aliyah') { this.history.keep(); }
    if (current === null) { this.showNone(); }
    else { this.show(current.portion, current.aliyah); }
  }

  /** List every reading, along with `NO_READING` if nothing is read here */
  private setReadings() {
    const headings: Record<Kind, (reading: string) => string> = {
      parashah: (r) => this.readings.titleOf(r),
      holiday: () => HOLIDAYS,
      minor: () => MINOR_DAYS,
      special: () => SPECIAL_SHABBATOT,
    };
    const { names } = this.readings;
    setOptions(this.selects.reading,
               this.hasReading ? names : [NONE, ...names],
               (r) => r === NONE ? NO_READING : r,
               (r) => r === NONE ? '' : headings[this.readings.kindOf(r)](r));
    this.markUpcoming();
  }

  /**
   * Mark the upcoming readings in the reading dropdown. This only sets each
   * option's `label`, which is what's listed, and not its text, which is what's
   * shown once it's selected (see `showSelected`).
   */
  private markUpcoming() {
    if (this.upcoming.size === 0) { return; }
    for (const option of this.selects.reading.options) {
      const date = this.upcoming.get(option.value);
      if (date === undefined) { continue; }
      const label = `${option.text}${upcomingMark(date)}`;
      if (option.label !== label) { option.label = label; }
    }
  }

  private showNone() {
    this.hasReading = false;
    this.setReadings();
    this.selects.reading.value = NONE;
    this.source.element.hidden = true;
    for (const which of ['day', 'aliyah', ...QUALIFIERS] as const) {
      this.setShown(which, false);
    }
    this.book.setAliyah(null);
    this.showSelected();
  }

  private show(portion: Portion, aliyah: Aliyah) {
    const { reading, day, division } = portion;
    this.hasReading = true;
    const kind = this.readings.kindOf(reading);
    const aliyot = this.readings.aliyotIn(portion);

    this.setReadings();
    this.selects.reading.value = reading;
    this.source.element.hidden = false;
    this.source.update(sourceUrl(reading, kind), 'About this reading');

    setOptions(this.selects.aliyah, aliyotOf(aliyot), (n) => ALIYAH_TITLES[n]);
    this.selects.aliyah.value = aliyah;
    this.setShown('aliyah', true);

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

    // Only a haftarah has these, and only if there's more than one
    const customs = aliyah === HAFTARAH ? customsOf(aliyot) : [];
    const parts = aliyah === HAFTARAH ? this.readings.partsOf(portion) : [];
    const custom = customs.length > 1 ? portion.custom ?? customs[0] : NONE;
    const part = parts.length > 1 ? String(portion.part ?? 1) : NONE;
    setOptions(this.selects.custom, customs, (c) => CUSTOM_TITLES[c]);
    setOptions(this.selects.part, parts.map((_, i) => i + 1),
               haftarahPartTitle);
    if (custom !== NONE) { this.selects.custom.value = custom; }
    if (part !== NONE) { this.selects.part.value = part; }
    this.setShown('custom', custom !== NONE);
    this.setShown('part', part !== NONE);

    this.book.setAliyah(aliyot[aliyah] ?? null);
    if (this.history.kind === 'aliyah') {
      this.history.write({ reading, day, aliyah, division, custom, part });
    }
    this.showSelected();
  }

  /** List the divisions of a parashah, ordered by when each is next read */
  private setDivisions(parashah: string) {
    const divisions = this.readings.divisions(parashah);
    const patterns = this.readings.patterns(parashah);
    // Finding these is slow, so wait until they're about to be needed
    const years = this.hasCalendar ? parashahYears(parashah, divisions)
                                   : new Map<string, number[]>();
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
    const years = this.hasCalendar ? holidayYears(this.readings.holidays)
                                   : new Map<string, number[]>();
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
      custom: changed === 'custom' ? this.selects.custom.value : undefined,
      part: changed === 'part' ? this.selects.part.value : undefined,
    });
    const aliyah = Aliyah.safeParse(this.selects.aliyah.value);
    this.history.start();
    this.history.keep();
    this.goTo(portion, changed === 'reading' ? undefined : aliyah.data);
  }

  /** Jump to an aliyah (see `aliyahIn`) */
  private goTo(portion: Portion, wanted: Aliyah | undefined) {
    const aliyot = this.readings.aliyotIn(portion);
    const aliyah = aliyahIn(aliyot, wanted);
    const range = aliyah === undefined ? undefined : aliyot[aliyah];
    if (aliyah === undefined || range === undefined) { return; }

    // Show the new aliyah immediately, since jumping to it takes a moment
    this.ask(portion, aliyah);
    this.jumping = true;
    const jumpedTo: typeof this.jumpedTo = { portion, aliyah, settledAt: null };
    this.jumpedTo = jumpedTo;
    void this.jump({ book: range.book, verse: range.begin }).then((arrived) => {
      // Unless another aliyah was jumped to in the meantime
      if (this.jumpedTo !== jumpedTo) { return; }
      this.jumping = false;
      if (arrived) { jumpedTo.settledAt = this.book.currentLine; }
      else { this.jumpedTo = null; }
      this.update(this.book.currentLine);
    });
  }

  /** Go to a verse, returning false if we didn't (see `versesReady`) */
  private async jump({ book, verse }: Start): Promise<boolean> {
    if (!await this.book.versesReady(book)) { return false; }
    const at = this.readings.lineOf(book, verse);
    if (at === undefined) { return false; }
    try { await this.book.goTo(at, verse); }
    catch (e) {
      console.error(e);
      return false;
    }
    return true;
  }

  /** Show an aliyah which was asked for, which the URL then refers to */
  private ask(portion: Portion, aliyah: Aliyah) {
    this.history.kind = 'aliyah';
    this.jumpedTo = null;
    this.tracker.ask(portion, aliyah);
    this.show(portion, aliyah);
  }

  /** Show the aliyah in the URL, if any, once the book has been opened */
  restore() {
    if (this.goToUrl()) { return; }
    this.history.start();
    // So that the history knows which aliyah we opened at
    this.update(this.book.currentLine);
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
        this.jumping = false;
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
    this.jumpedTo = null;
    this.history.kind = 'aliyah';
    this.history.pause();
    this.jumping = true;
    void this.jump(this.start).then(() => {
      this.history.resume();
      // Unless an aliyah was jumped to in the meantime
      if (this.jumpedTo !== null) { return; }
      this.jumping = false;
      this.update(this.book.currentLine);
    });
  }
}
