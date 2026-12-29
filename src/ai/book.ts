// ============================================================
//  A scrolling view of a book [GENERATED ENTIRELY BY AI]
// ============================================================

import { readCookie, writeCookie } from "./cookies";
import { bookNames, downloadVerses, fixedPageWidth, loadedVerses, loadPage,
         loadVerses, numLines, type Book, type BookData, type LineVersesRef,
         type Verses, type VerseRange, type VerseRef } from "../data";
import { pageTypes, TikkunPage, type PageType } from "../page";
import { Transliteration } from "../transliteration";

/** Which pages the reader last chose to show, as `left,right` */
const PAGES_COOKIE = 'pages';
const defaultPages: { left: PageType, right: PageType } =
  { left: 'ketiv', right: 'en' };

function loadPages(): { left: PageType, right: PageType } {
  const [left, right] = (readCookie(PAGES_COOKIE) ?? '').split(',');
  const isPage = (type: string): type is PageType =>
    (pageTypes as readonly string[]).includes(type);
  return isPage(left) && isPage(right) && left !== right
    ? { left, right } : defaultPages;
}

/**
 * The fonts of each type of page (and of some special text within one), as the
 * CSS variable which names each, along with some text it's used for - since a
 * font may be split into several files by `unicode-range`, only those needed
 * for the text given to `document.fonts.load` are loaded
 */
type Font = { variable: string, text: string, weight?: number };
const fonts: Record<PageType, Font[]> = {
  ketiv: [{ variable: '--ketiv-font', text: 'א' }],
  kri: [{ variable: '--kri-font', text: 'א' }],
  tl: [{ variable: '--tl-font', text: 'a' },
       { variable: '--tl-bold-font', text: 'aḥ’', weight: 600 }],
  en: [{ variable: '--en-font', text: 'a' },
       { variable: '--divine-name-font', text: 'יהוה' }],
};

/** Wait for every stylesheet, as `document.fonts` only has the fonts of those */
async function stylesheetsLoaded(): Promise<void> {
  const links =
    document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]');
  if (document.readyState === 'complete' ||
      [...links].every((link) => link.sheet !== null)) { return; }
  await new Promise((resolve) =>
    window.addEventListener('load', resolve, { once: true }));
}

/** The types of pages whose fonts have been loaded, or at least tried to be */
const typesWithFonts = new Set<PageType>();

/**
 * Load the fonts of the given types of pages - which must be done before any of
 * them is laid out, since that involves measuring its text
 */
async function loadFonts(types: readonly PageType[]): Promise<void> {
  await stylesheetsLoaded();
  const style = getComputedStyle(document.body);
  await Promise.all(types.map(async (type) => {
    await Promise.all(fonts[type].map(({ variable, text, weight = 400 }) =>
      document.fonts.load(
        `${weight} 1em ${style.getPropertyValue(variable)}`, text)
        // Without it, the page can still be shown in another font
        .catch(() => {})));
    typesWithFonts.add(type);
  }));
}

/**
 * Load the fonts needed to show the pages the reader last chose. This can be
 * called early, before there's a book to show, so that they're ready sooner.
 */
export function loadShownFonts(): Promise<void> {
  const { left, right } = loadPages();
  // The width of every page is that of its ketiv, even if that isn't shown
  return loadFonts(['ketiv', left, right]);
}

/**
 * Download the verses of every book, so that jumping to one is quick. To stay out
 * of the way, this is only one at a time, and only while the browser is idle.
 */
export async function downloadAllVerses(): Promise<void> {
  for (const book of bookNames) {
    await idle();
    // If this fails, it's tried again once the book is needed
    await downloadVerses(book).catch(() => {});
  }
}

/** Start loading the text of a page and those next to it, for `loadPage` later */
function preloadPages({ pageCount }: BookData, { book, page }: Position) {
  for (const index of [page, page + 1, page - 1]) {
    if (index < 1 || index > pageCount) { continue; }
    // If this fails, it's tried again once the page is needed
    loadPage(book, index).catch(() => {});
  }
}

/**
 * A line to keep in place while the pages around it change size. This is not
 * an element, since those are replaced when a different page type is shown.
 */
type Anchor = {
  page: TikkunPage,
  lineIndex: number,
  /** Where the line's center was, relative to the center of the viewport */
  offsetFromCenter: number,
};

/**
 * How much to keep loaded above and below the visible area, as a multiple of
 * its height
 */
const loadMargin = 0.5;

/** How long after the last `resize` event a resize is over, in ms */
const resizeIdleMs = 200;

/**
 * One page of the book: either a `TikkunPage`, or if it hasn't been loaded, a
 * blank placeholder of about the same height
 */
class Slot {
  readonly pageIndex: number;
  private placeholder: HTMLElement;
  private tikkunPage: TikkunPage | null = null;

  constructor(pageIndex: number, numLines: number) {
    this.pageIndex = pageIndex;
    this.placeholder = document.createElement('div');
    this.placeholder.classList.add('placeholder-tikkun-page');
    this.placeholder.style.setProperty('--numLines', String(numLines));
  }

  /** The page in this slot, or `null` if it is still a placeholder */
  get page(): TikkunPage | null { return this.tikkunPage; }

  /** Whatever is currently standing in this slot */
  get element(): HTMLElement {
    return this.tikkunPage?.element ?? this.placeholder;
  }

  /** Replace the placeholder with `page`, which must then be laid out */
  fill(page: TikkunPage) {
    this.placeholder.replaceWith(page.element);
    this.tikkunPage = page;
  }

  /**
   * Replace the page with its placeholder, which is given the page's height so
   * that nothing moves
   */
  empty() {
    const page = this.tikkunPage;
    if (page === null) { return; }
    // The margin accounts for any scaling (see `updateScale` in `page.ts`)
    const margin = parseFloat(getComputedStyle(page.element).marginBottom);
    this.placeholder.style.height =
      `${page.element.offsetHeight + margin}px`;
    page.element.replaceWith(this.placeholder);
    this.tikkunPage = null;
  }

  /** Forget the height set by `empty`, for when the layout changes */
  forgetHeight() {
    this.placeholder.style.removeProperty('height');
  }
}

/** A line of one of the books */
export type Position = { book: Book } & Pick<LineVersesRef, 'page' | 'line'>;

/** A line, along with one of the verses on it */
type VerseLine = LineVersesRef & { verse: VerseRef };

/** The inverse of a `VerseLookup`, in reading order */
function verseLines(lookup: Verses): VerseLine[] {
  const lines: VerseLine[] = [];
  for (const [book, chapters] of Object.entries(lookup)) {
    for (const [chapter, verses] of Object.entries(chapters ?? {})) {
      for (const [verse, refs] of Object.entries(verses ?? {})) {
        const at: VerseRef = { book: Number(book), chapter: Number(chapter),
                               verse: Number(verse) };
        for (const ref of refs ?? []) { lines.push({ ...ref, verse: at }); }
      }
    }
  }
  return lines.sort(compareVerseLines);
}

function compareVerseLines(a: LineVersesRef, b: LineVersesRef): number {
  return a.page - b.page || a.line - b.line || a.index - b.index;
}

/**
 * The first verse on a line, or if there is none, the last verse before it -
 * where `lines` is from `verseLines`
 */
function verseOnLine(lines: VerseLine[],
                     { page, line }: Omit<Position, 'scroll'>): VerseRef | null {
  // Binary search for the last entry at or before the first of this line
  let low = 0;
  let high = lines.length;
  const target = { page, line, index: 0 };
  while (low < high) {
    const middle = (low + high) >> 1;
    if (compareVerseLines(lines[middle], target) <= 0) { low = middle + 1; }
    else { high = middle; }
  }
  return lines[low - 1]?.verse ?? null;
}

/**
 * A scrolling view of a whole book, which can be switched to any other of
 * `books` (see `goTo`). Every page starts out as a placeholder, and
 * only those near the visible area are ever loaded. Anything which changes the
 * height of the content also corrects the scroll position, so the browser's own
 * scroll anchoring is turned off (see `overflow-anchor` in `main.css`).
 */
export class TikkunBook {
  readonly element: HTMLElement;
  readonly books: Record<Book, BookData>;
  private shown: BookData;
  private readonly translit: Transliteration;

  /** Every page of the book, in order: `slots[i]` holds page `i + 1` */
  private slots: Slot[] = [];
  /**
   * The space before the first page and after the last, so that the first and
   * last lines can be centered
   */
  private readonly startSpace = document.createElement('div');
  private readonly endSpace = document.createElement('div');
  /** Which page type is shown on each side */
  private left: PageType;
  private right: PageType;
  /** The page types to show once their fonts have loaded, if any */
  private awaited: { left: PageType, right: PageType } | null = null;

  /** See `onChange` */
  private readonly listeners: (() => void)[] = [];

  /** The `fill` currently in progress, if any */
  private filling: Promise<void> | null = null;

  private verseLines: VerseLine[] = [];

  /** The aliyah being read - everything else is dimmed */
  private aliyah: VerseRange | null = null;

  /**
   * The verse last jumped to, and the line that was at our center once we got
   * there, or `null` if we haven't yet (see `currentVerse`)
   */
  private jumpedTo: { verse: VerseRef, settledAt: Position | null } | null =
    null;

  /** Which line to keep in place, during a `goTo` or a resize */
  private anchor: Anchor | null = null;
  /** Our size as of the last scroll correction (see `onBoxResize`) */
  private placedWidth: number | null = null;
  private placedHeight: number | null = null;
  /** The height of `startSpace` as of then */
  private placedStart = 0;
  private resizeFrame: number | null = null;
  private resizeIdleTimer: ReturnType<typeof setTimeout> | null = null;

  private constructor(element: HTMLElement, books: Record<Book, BookData>,
                      translit: Transliteration, book: Book) {
    this.element = element;
    this.books = books;
    this.shown = books[book];
    this.translit = translit;
    ({ left: this.left, right: this.right } = loadPages());

    this.element.classList.add('tikkun-book');
    this.startSpace.classList.add('start-space');
    this.endSpace.classList.add('end-space');

    this.showBook(this.shown);

    this.element.addEventListener('scroll', () => {
      void this.fill();
      this.changed();
    }, { passive: true });
    // Not just a `resize` event, since we also change size with the nav bar
    new ResizeObserver(() => this.onBoxResize()).observe(this.element);
  }

  /** The book which is currently shown */
  get data(): BookData { return this.shown; }

  /** Replace every page with placeholders for the pages of `data` */
  private showBook(data: BookData) {
    this.shown = data;
    // Only a standard layout has any page divisions to show
    this.element.classList.toggle('is-continuous', data.pageWidth !== null);
    // Nothing could have asked for a line of this book without its verses
    this.verseLines = verseLines(loadedVerses(data.book)!);
    this.slots = [];
    for (let pageIndex = 1; pageIndex <= data.pageCount; pageIndex++) {
      this.slots.push(new Slot(pageIndex, numLines(data, pageIndex)));
    }
    this.element.replaceChildren(this.startSpace,
                                 ...this.slots.map((slot) => slot.element),
                                 this.endSpace);
  }

  /**
   * Create a `TikkunBook` in `element` and scroll it to the given line, and if
   * given, `verse` (see `goTo`)
   */
  static async open(element: HTMLElement, books: Record<Book, BookData>,
                    translit: Transliteration,
                    at: Position,
                    verse: VerseRef | null = null): Promise<TikkunBook> {
    const tikkunBook = new TikkunBook(element, books, translit, at.book);
    preloadPages(books[at.book], at);
    await loadShownFonts();
    await tikkunBook.goTo(at, verse);
    // Now that there's something to read, get ready to show any other page
    void loadFonts(pageTypes);
    return tikkunBook;
  }

  /** How many times `versesReady` has been called */
  private jumps = 0;

  /**
   * Load the verses of `book`, which must be done before jumping to any of them
   * with `goTo`. This returns false if they couldn't be loaded, or if this was
   * called again in the meantime, i.e. for a jump to somewhere else.
   */
  async versesReady(book: Book): Promise<boolean> {
    const jump = ++this.jumps;
    try { await loadVerses(book); }
    catch (e) {
      console.error(e);
      return false;
    }
    return jump === this.jumps;
  }

  /**
   * Scroll to the given line, centering it vertically, after switching to its
   * book if a different one is shown. If `verse` is given, it's what is said to
   * be the current verse until we're scrolled away from there.
   */
  async goTo(at: Position, verse: VerseRef | null = null) {
    const jumpedTo = verse === null ? null : { verse, settledAt: null };
    this.jumpedTo = jumpedTo;
    await this.scrollTo(at);
    // Unless we were asked to go somewhere else in the meantime
    if (this.jumpedTo === jumpedTo && verse !== null) {
      this.jumpedTo = { verse, settledAt: this.currentLine };
    }
  }

  private async scrollTo({ book, page, line }: Position) {
    // Our current size doesn't need to be corrected for (see `onBoxResize`)
    this.placedHeight = this.element.clientHeight;
    this.placedStart = this.startSpace.offsetHeight;
    this.anchor = null;
    if (book !== this.shown.book) { this.showBook(this.books[book]); }
    for (const slot of this.renderedSlots) { this.unrender(slot); }

    const slot = this.slots[page - 1];
    if (slot === undefined) { return; }
    this.element.scrollTop = this.topOf(slot);
    const tikkunPage = await this.render(slot);
    if (tikkunPage === null) { return; }

    this.anchor = { page: tikkunPage, lineIndex: line, offsetFromCenter: 0 };
    try {
      this.restoreAnchor();
      await this.fill();
      this.restoreAnchor();
    }
    finally { this.anchor = null; }
    // Now fill in whatever that last correction uncovered
    await this.fill();
    this.changed();
  }

  private get renderedSlots(): Slot[] {
    return this.slots.filter((slot) => slot.page !== null);
  }

  private get rendered(): TikkunPage[] {
    return this.renderedSlots.map((slot) => slot.page!);
  }

  /**
   * Change which page types are shown, as soon as their fonts have loaded -
   * which never changes the height of a page
   */
  updatePages(left: PageType, right: PageType) {
    if (left === right) { return; }
    this.awaited = null;
    if (!typesWithFonts.has(left) || !typesWithFonts.has(right)) {
      const awaited = this.awaited = { left, right };
      void loadFonts([left, right]).then(() => {
        // Unless something else was chosen in the meantime
        if (this.awaited === awaited) { this.updatePages(left, right); }
      });
      return;
    }
    this.left = left;
    this.right = right;
    writeCookie(PAGES_COOKIE, `${left},${right}`);
    for (const page of this.rendered) { page.updatePages(left, right); }
    this.changed();
  }

  /**
   * Rebuild every page, for when the options of our transliteration change -
   * which also never changes the height of a page
   */
  updateTransliteration() {
    // Pages are briefly empty while being rebuilt, which could move us
    const { scrollTop } = this.element;
    for (const page of this.rendered) { page.rebuild(); }
    this.element.scrollTop = scrollTop;
    this.changed();
  }

  updateLeftPage(left: PageType) {
    this.updatePages(left, this.awaited?.right ?? this.right);
  }
  updateRightPage(right: PageType) {
    this.updatePages(this.awaited?.left ?? this.left, right);
  }

  get leftPage(): PageType { return this.left; }
  get rightPage(): PageType { return this.right; }

  /**
   * The line nearest the center of the visible area, which is only an estimate
   * if its page hasn't been loaded yet
   */
  get currentLine(): Position | null {
    const slot = this.slotAt(this.scrollCenter);
    if (slot === undefined) { return null; }
    const nearest =
      slot.page === null ? null : this.lineNearest(this.viewportCenter);
    if (nearest !== null) {
      return { book: this.shown.book, page: nearest.page.data.index,
               line: nearest.lineIndex };
    }
    const top = this.topOf(slot);
    const height = Math.max(this.bottomOf(slot) - top, 1);
    const lines = numLines(this.shown, slot.pageIndex);
    const line = Math.floor((this.scrollCenter - top) / height * lines);
    return { book: this.shown.book, page: slot.pageIndex,
             line: Math.min(lines - 1, Math.max(0, line)) };
  }

  /**
   * The verse being read: the one last jumped to, if we haven't scrolled since,
   * and otherwise the first on the current line, or the last before it if there
   * is none. These can differ since a verse can begin partway through a line.
   */
  get currentVerse(): VerseRef | null {
    const at = this.currentLine;
    if (this.jumpedTo !== null) {
      const { verse, settledAt } = this.jumpedTo;
      if (settledAt === null ||
          (at !== null && at.book === settledAt.book &&
           at.page === settledAt.page && at.line === settledAt.line)) {
        return verse;
      }
    }
    return at && verseOnLine(this.verseLines, at);
  }

  /**
   * Dim everything outside of `aliyah`, or nothing if it is `null`
   */
  setAliyah(aliyah: VerseRange | null) {
    if (aliyah === this.aliyah) { return; }
    this.aliyah = aliyah;
    for (const page of this.rendered) {
      page.aliyah = aliyah;
    }
  }

  /**
   * Call `listener` whenever `currentLine` or which pages are shown might have
   * changed - which includes every scroll event
   */
  onChange(listener: () => void) { this.listeners.push(listener); }

  private changed() { for (const listener of this.listeners) { listener(); } }


  // ============================================================
  //  Loading pages in
  //
  //  Everything here is measured in scroll coordinates, using
  //  `offsetTop`, which scrolling and transforms don't affect
  // ============================================================

  /** The center of the visible area, in scroll coordinates */
  private get scrollCenter(): number {
    return this.element.scrollTop + this.element.clientHeight / 2;
  }

  private slotAt(y: number): Slot | undefined {
    return this.slots[this.firstSlotEndingBelow(y)];
  }

  private topOf(slot: Slot): number { return slot.element.offsetTop; }

  /** The top of whatever is next, i.e. including the gap after this slot */
  private bottomOf(slot: Slot): number {
    const next = this.slots[slot.pageIndex];
    return next === undefined ? this.endSpace.offsetTop : this.topOf(next);
  }

  /**
   * Load every page within `loadMargin` of the visible area. Only one of these
   * runs at a time, but it rechecks the scroll position after every page.
   */
  private fill(): Promise<void> {
    if (this.filling !== null) { return this.filling; }
    this.filling = this.fillUntilFull().finally(() => { this.filling = null; });
    return this.filling;
  }

  private async fillUntilFull(): Promise<void> {
    for (;;) {
      this.unrenderDistantPages();

      const slot = this.nextToRender();
      if (slot === null) { break; }
      await this.render(slot);
      // Laying out a page is slow, so don't block scrolling between them
      await nextFrame();
    }
  }

  /** The placeholder within `loadMargin` nearest the visible area, if any */
  private nextToRender(): Slot | null {
    const { top, bottom, center } = this.loadRegion();

    let nearest: Slot | null = null;
    let nearestDistance = Infinity;
    for (let i = this.firstSlotEndingBelow(top); i < this.slots.length; i++) {
      const slot = this.slots[i];
      const slotTop = this.topOf(slot);
      if (slotTop >= bottom) { break; }
      if (slot.page !== null) { continue; }
      const distance =
        Math.max(slotTop - center, center - this.bottomOf(slot), 0);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = slot;
      }
    }
    return nearest;
  }

  /** The visible area with `loadMargin` added to either side */
  private loadRegion(): { top: number, bottom: number, center: number } {
    const { scrollTop, clientHeight } = this.element;
    const margin = loadMargin * clientHeight;
    return {
      top: scrollTop - margin,
      bottom: scrollTop + clientHeight + margin,
      center: this.scrollCenter,
    };
  }

  /** The index of the first slot which ends below `y`, by binary search */
  private firstSlotEndingBelow(y: number): number {
    let low = 0;
    let high = this.slots.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.bottomOf(this.slots[middle]) <= y) { low = middle + 1; }
      else { high = middle; }
    }
    return low;
  }

  /**
   * Load and lay out the page of a slot, without moving anything on screen -
   * or return `null` if a different book was shown in the meantime
   */
  private async render(slot: Slot): Promise<TikkunPage | null> {
    const pageData = await loadPage(this.shown.book, slot.pageIndex);
    if (this.slots[slot.pageIndex - 1] !== slot) { return null; }
    // `goTo` and `fill` can both be waiting on the same page
    if (slot.page !== null) { return slot.page; }
    const page = new TikkunPage(pageData, this.translit,
                                this.shown.pageWidth,
                                fixedPageWidth(this.shown, slot.pageIndex));
    page.aliyah = this.aliyah;

    this.changeHeightOf(slot, () => {
      slot.fill(page);
      page.updatePages(this.left, this.right);
    });
    this.changed();
    return page;
  }

  private unrender(slot: Slot) {
    this.changeHeightOf(slot, () => slot.empty());
  }

  /**
   * Run `change`, which may change the height of `slot`, without moving
   * anything on screen
   */
  private changeHeightOf(slot: Slot, change: () => void) {
    const below = this.slots[slot.pageIndex];
    // Only a slot starting above the visible area moves everything on screen
    if (below === undefined || this.topOf(slot) >= this.element.scrollTop) {
      change();
      return;
    }
    const before = this.topOf(below);
    change();
    this.element.scrollTop += this.topOf(below) - before;
  }

  /**
   * Unload every page outside of `loadRegion`, except the anchored one
   */
  private unrenderDistantPages() {
    for (const slot of this.renderedSlots) {
      if (this.anchor?.page === slot.page) { continue; }
      // Recomputed each time, since `unrender` can change the scroll position
      const { top, bottom } = this.loadRegion();
      if (this.bottomOf(slot) > top && this.topOf(slot) < bottom) { continue; }
      this.unrender(slot);
    }
  }


  // ==========================================================
  //  Resizing, while keeping our place fixed
  //
  //  Everything here is measured in client coordinates, since
  //  a line's `offsetTop` is relative to its own page
  // ==========================================================

  /**
   * Keep the same line at our center when our size changes. Changing our height
   * moves only our center and the start of the first page, but changing our width
   * rescales every page. This can be called early by whatever changed our size, so
   * that `currentLine` is never wrong in the meantime.
   */
  onBoxResize() {
    const { clientWidth, clientHeight } = this.element;
    const [width, height] = [this.placedWidth, this.placedHeight];
    [this.placedWidth, this.placedHeight] = [clientWidth, clientHeight];
    const start = this.placedStart;
    this.placedStart = this.startSpace.offsetHeight;

    if (height !== null && clientHeight !== height) {
      this.element.scrollTop +=
        (height - clientHeight) / 2 + (this.placedStart - start);
      void this.fill();
      this.changed();
    }
    if (width !== null && clientWidth !== width) { this.onResize(); }
  }

  /**
   * Rescale at most once per frame, keeping the line which was at the center
   * when the resize began in place until it's over
   */
  private onResize() {
    if (this.resizeIdleTimer === null) { this.captureAnchor(); }
    else { clearTimeout(this.resizeIdleTimer); }
    this.resizeIdleTimer = setTimeout(() => {
      this.resizeIdleTimer = null;
      this.anchor = null;
    }, resizeIdleMs);

    if (this.resizeFrame !== null) { return; }
    this.resizeFrame = requestAnimationFrame(() => {
      this.resizeFrame = null;
      this.relayout();
    });
  }

  private relayout() {
    for (const page of this.rendered) { page.updateScale(); }
    // These were all measured at the old size
    for (const slot of this.slots) { slot.forgetHeight(); }
    this.restoreAnchor();
    void this.fill();
    this.changed();
  }

  /** The y coordinate of the center of the visible area, on screen */
  private get viewportCenter(): number {
    return this.element.getBoundingClientRect().top
         + this.element.clientHeight / 2;
  }

  /** Anchor the line nearest the center of the screen */
  private captureAnchor() {
    const center = this.viewportCenter;
    const nearest = this.lineNearest(center);
    this.anchor = nearest === null ? null : {
      ...nearest,
      offsetFromCenter: lineCenter(nearest.page.leftLines[nearest.lineIndex])
                      - center,
    };
  }

  /** Scroll so that the anchored line is back where it was */
  private restoreAnchor() {
    if (this.anchor === null) { return; }
    const { page, lineIndex, offsetFromCenter } = this.anchor;
    const line: HTMLTableRowElement | undefined = page.leftLines[lineIndex];
    if (line === undefined || !line.isConnected) { return; }
    this.element.scrollTop +=
      lineCenter(line) - (this.viewportCenter + offsetFromCenter);
  }

  /** The rendered line whose center is closest to `y`, in client coordinates */
  private lineNearest(y: number):
      { page: TikkunPage, lineIndex: number } | null {
    let nearest: { page: TikkunPage, lineIndex: number } | null = null;
    let nearestDistance = Infinity;
    for (const page of this.rendered) {
      page.leftLines.forEach((line, lineIndex) => {
        const distance = Math.abs(lineCenter(line) - y);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = { page, lineIndex };
        }
      });
    }
    return nearest;
  }
}

function lineCenter(line: HTMLElement): number {
  const box = line.getBoundingClientRect();
  return box.top + box.height / 2;
}

/** Wait until the browser has nothing better to do */
function idle(): Promise<void> {
  return new Promise((resolve) => {
    // Not every version of Safari has this
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => resolve());
    }
    else { setTimeout(resolve, 200); }
  });
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
