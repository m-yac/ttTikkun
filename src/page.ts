import { type PageData, type VerseRange } from "./data";
import { ketiv, expandAnnotation, pageElement, verseRefElement, verseKey,
         type OnPartArgs, type VerseNumberType } from "./tikkun";
import { Transliteration } from "./transliteration";
import { countConsonants, divideHebrew, withSpecialLetters } from "./ai/specialText";
import { makeGap, makeSegment, makeSpan, makeWord, syllabifyKetiv,
         syllabifyText } from "./ai/makeWord";
import { describe } from "./ai/strongs";
import { getContentWidth, isOneLine } from "./ai/measure";
import { wordElements } from "./ai/wordElements";
import { plainKri, wordKey } from "./ai/wordKeys";

export const KRI_HEBREW = 'קְרִ֫י';

// ==============================
//  Helper functions and classes
// ==============================

/**
 * Wrap every occurrence of the divine name in a `span.divine-name`
 */
function wrapDivineName(nodes: Node[]): Node[] {
  return nodes.flatMap((node) => {
    if (node instanceof Element) {
      node.replaceChildren(...wrapDivineName([...node.childNodes]));
      return [node];
    }
    if (!(node instanceof Text)) { return [node]; }
    return node.data.split(/(יהוה)/g).filter((part) => part !== '')
                    .map((part) => {
      if (part !== 'יהוה') { return new Text(part); }
      const span = makeSpan('divine-name');
      span.append(part);
      return span;
    });
  });
}

/**
 * The superclass for both of the classes in this file (`Page` and
 * `TikkunPage`), consisting of some common abstract methods and an interface
 * that wraps an `HTMLElement`
 */
abstract class PageElement<T extends HTMLElement = HTMLElement> {
  /**
   * Modify this element's style to ensure that no child line-wraps
   */
  abstract ensureNoLineWraps(): void;

  /**
   * The `HTMLElement` representing this element
   */
  abstract get element(): T;

  // Wrappers around some `HTMLElement` methods
  get classList(): DOMTokenList {
    return this.element.classList;
  }
  set isReversed(isReversed: boolean) {
    this.classList.toggle('is-reversed', isReversed);
  }
  get style(): CSSStyleDeclaration {
    return this.element.style;
  }
  get width(): number {
    return this.element.getBoundingClientRect().width;
  }
  querySelectorAll(selectors: string): HTMLElement[] {
    return [...this.element.querySelectorAll<HTMLElement>(selectors)];
  }
}

/**
 * [THIS CONSTANT GENERATED ENTIRELY BY AI]
 * How many percentage points of `font-stretch` it takes to change the width of
 * some text by its entire width at 100%. This was measured from Amstelvar, the
 * only font we stretch, and only affects how good our first guess is.
 */
const STRETCH_PER_WIDTH = 141;

/**
 * [THIS FUNCTION GENERATED ENTIRELY BY AI]
 * Estimate the `font-stretch`, in tenths of a percentage, at which each of
 * `elements` would exactly fill its line - where each must currently be wrapped,
 * with a `font-stretch` of 100%. This is usually within a percent or two.
 */
function estimateFontStretch(elements: readonly HTMLElement[]): number[] {
  const available = elements.map((element) =>
    element.getBoundingClientRect().width);
  for (const { style } of elements) {
    style.whiteSpace = 'nowrap';
    // Otherwise, text which is too short is still as wide as its line
    style.textAlign = style.textAlignLast = 'start';
  }
  const stretches = elements.map(() => 100);
  let fullWidths: number[] | null = null;
  // The second round corrects most of the error of the first
  for (let round = 0; round < 2; round++) {
    elements.forEach(({ style }, i) => {
      style.fontStretch = `${stretches[i]}%`;
    });
    const widths = elements.map((element) =>
      getContentWidth(element, '.fragment'));
    fullWidths ??= widths;
    for (let i = 0; i < elements.length; i++) {
      stretches[i] +=
        (available[i] - widths[i]) / fullWidths[i] * STRETCH_PER_WIDTH;
    }
  }
  for (const { style } of elements) {
    style.whiteSpace = style.textAlign = style.textAlignLast = '';
  }
  return stretches.map((stretch) => Math.floor(stretch * 10));
}

/**
 * [THIS FUNCTION GENERATED MOSTLY BY AI]
 * Squeeze the contents of each of `elements` which would otherwise line-wrap.
 * We start from an estimate of how much, but only ever trust actual line wraps.
 *
 * Measuring anything after changing a style makes the browser lay out the whole
 * page again, which is slow - so instead of fitting one element at a time, every
 * step below changes all of the elements first and only then measures them all.
 */
function ensureEachOnOneLine(elements: readonly HTMLElement[],
                             minFontStretch: number, dir: 'ltr' | 'rtl') {
  // Split into those elements which are on one line and those which aren't
  const measure = (toMeasure: readonly HTMLElement[]) => {
    const [fits, wraps]: [HTMLElement[], HTMLElement[]] = [[], []];
    for (const element of toMeasure) {
      (isOneLine(element, '.fragment') ? fits : wraps).push(element);
    }
    return { fits, wraps };
  };
  const setFontStretch = (element: HTMLElement, pct: number) => {
    element.style.fontStretch = `${pct}%`;
  };

  const { wraps: tooLong } = measure(elements);
  if (tooLong.length === 0) { return; }

  // Find the largest value for `style.fontStretch` which keeps everything on one
  // line, in tenths of a percentage. For each element, `lo` is the largest value
  // known to fit (or if there is none, just below the minimum) and `hi` is the
  // smallest known not to.
  const min = Math.floor(minFontStretch * 10);
  const estimates = min < 1000 ? estimateFontStretch(tooLong) : [];
  const searches = tooLong.map((element, i) => (
    { element, lo: min - 1, hi: 1000, next: estimates[i], step: 1 }));
  for (;;) {
    // While any range is more than one tenth wide...
    const unfinished = searches.filter(({ lo, hi }) => hi - lo > 1);
    if (unfinished.length === 0) { break; }
    for (const search of unfinished) {
      const { element, lo, hi } = search;
      search.next = Math.min(Math.max(search.next, lo + 1), hi - 1);
      setFontStretch(element, search.next / 10);
    }
    const fits = new Set(measure(unfinished.map(({ element }) => element)).fits);
    for (const search of unfinished) {
      if (fits.has(search.element)) { search.lo = search.next; }
      else { search.hi = search.next; }
      const { lo, hi } = search;
      // Take larger and larger steps away from the estimate until we've found
      // both a value which fits and one which doesn't, then binary search
      if (lo >= min && hi < 1000) { search.next = Math.floor((lo + hi) / 2); }
      else {
        search.next += lo >= min ? search.step : -search.step;
        search.step *= 2;
      }
    }
  }
  for (const { element, lo } of searches) {
    setFontStretch(element, Math.max(lo, min) / 10);
  }

  // If we couldn't get everything on one line even with the minimum font
  // stretch, disable wrapping and use a CSS transform to scale the content to
  // fit in the required width
  const tooWide = searches.filter(({ lo }) => lo < min)
                          .map(({ element }) => element);
  for (const element of tooWide) { element.style.whiteSpace = 'nowrap'; }
  // Get the actual width of the fragments in each element - which is surely
  // greater than the width the DOM wants it to occupy (and the width we need to
  // stretch its content into)
  const scales = tooWide.map((element) =>
    element.getBoundingClientRect().width /
    getContentWidth(element, '.fragment'));
  tooWide.forEach((element, i) => {
    element.style.transform = `scaleX(${scales[i]})`;
    element.style.transformOrigin = dir === 'ltr' ? 'left' : 'right';
  });
}


// ================
//  Types of pages
// ================

export const pageTypes = ['ketiv', 'kri', 'tl', 'en'] as const;
export type PageType = typeof pageTypes[number];

export interface PageAttrs {
  dir: 'ltr' | 'rtl';
  verseNumbers: VerseNumberType;
  minFontStretch: number;
  transliterate: string | null;
  /** This and `source` may have markdown-style links and bold */
  description: string;
  /** If `null`, the same as that of the page type before this one */
  source: string | null;
  // [THIS FUNCTION WAS GENERATED ENTIRELY BY AI]
  // Any callbacks added to `onceSyllabified` are called only once this page is
  // first shown beside another which is divided into syllables
  onPart: (args: OnPartArgs, translit: Transliteration,
           onceSyllabified: (() => void)[]) => Node[];
}

export const pageAttrs: Record<PageType, PageAttrs> = {
  ketiv: {
    dir: 'rtl',
    verseNumbers: 'none',
    minFontStretch: 100,
    transliterate: 'כְּתִיב',
    description: 'The Hebrew as it is **written** in a scroll, i.e. without vowels or accents',
    source: '[Miqra according to the Masorah](https://en.wikisource.org/wiki/User:Dovi/Miqra_according_to_the_Masorah) via [MAM-basics](https://github.com/bdenckla/MAM-basics/tree/main/MAM-parsed#readme) (same source as [Sefaria](https://www.sefaria.org/texts/Tanakh)), with the layout for the *Torah* and Esther from [tikkun.io](https://github.com/akivajgordon/tikkun.io)',
    // [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
    onPart: (args, translit, onceSyllabified) => wordElements(args, true, ({ key, he }, special) => {
      const text = ketiv(he).trim();
      if (text === '') { return null; }
      const word = makeSpan('word');
      word.dataset.word = key;
      if (special.segments.length === 0) {
        describe(word, special.codes);
        word.append(...withSpecialLetters(text, special.letters));
      }
      else {
        let before = 0;
        for (const { text: part, segment } of divideHebrew(text, special.segments)) {
          const span = makeSegment(segment, special.codes);
          span.append(...withSpecialLetters(part, special.letters, before));
          word.append(span);
          before += countConsonants(part);
        }
      }
      // Syllabifying is slow, so don't until there's something to match
      onceSyllabified.push(() => {
        const read = plainKri(he).text;
        if (read.trim() === '') { return; }
        const syls = syllabifyKetiv(text, syllabifyText(read, translit));
        if (syls === null) { return; }
        word.replaceChildren(...makeWord(key, syls, { special }).childNodes);
      });
      return word;
    }),
  },
  kri: {
    dir: 'rtl',
    verseNumbers: 'hebrew',
    minFontStretch: 100,
    transliterate: KRI_HEBREW,
    description: 'The Hebrew as it should be **read** aloud, i.e. with vowels and accents',
    source: null,
    // [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
    onPart: (args, translit) => wordElements(args, false, ({ key, he }, special) => {
      const { text, after } = plainKri(he);
      // A word which is written but not read
      if (text.trim() === '') { return null; }
      const { heSyls, heSeps } = syllabifyText(text, translit);
      return makeWord(key, heSyls,
                      { seps: heSeps, special, outsideBox: after?.length });
    }),
  },
  tl: {
    dir: 'ltr',
    verseNumbers: 'hindu-arabic',
    minFontStretch: 100,
    transliterate: null,
    description: 'A [**transliteration**](https://en.wikipedia.org/wiki/Transliteration) of the Hebrew as it should be read aloud, with accents',
    source: '[Customizable](transliterate)',
    // [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
    onPart: (args, translit) => wordElements(args, true, ({ key, he }, special, isFirstWord) => {
      const { text, after } = plainKri(he);
      if (text.trim() === '') { return null; }
      const { tlSyls, tlSeps, tlStressed, tlParts } =
        syllabifyText(text, translit, special.earlySilluq);
      if (tlSyls.join('') === '') { return null; }
      return makeWord(key, tlSyls, {
        seps: tlSeps,
        tlParts,
        capitalize: isFirstWord && args.startsVerse,
        bold: translit.boldAccents ? tlStressed : [],
        outsideBox: after?.length,
        // The letters are only special in Hebrew
        special: { ...special, letters: [] },
      });
    }, translit.decTrope),
  },
  en: {
    dir: 'ltr',
    verseNumbers: 'hindu-arabic',
    minFontStretch: 50,
    transliterate: null,
    description: 'A literal **translation** into English, aligned with the Hebrew as much as possible',
    source: '[unfoldingWord Literal Text](https://git.door43.org/unfoldingWord/en_ult#readme) (ULT), with the [UHB](https://git.door43.org/unfoldingWord/hbo_uhb#readme) for aligning it with the Hebrew',
    // [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
    onPart: ({ data, lineIndex, part, partIndex }) => part.en.flatMap((chunk, i) => {
      const span = makeSpan('chunk');
      span.dataset.chunk = wordKey(data.index, lineIndex, partIndex, i);
      span.append(...wrapDivineName(expandAnnotation(chunk.text, 'implied-word')));
      // Only add a space if we don't end in a hyphen
      if (/-[}\s]*$/.test(chunk.text)) { return [span]; }
      return [span, makeGap(' ')];
    }),
  },
};

/**
 * One of the two pages of a `TikkunPage`, of any type
 */
class Page extends PageElement<HTMLDivElement> {
  readonly element: HTMLDivElement;
  readonly pageTable: HTMLTableElement;
  private readonly type: PageType;
  private onceSyllabified: (() => void)[] = [];

  constructor(data: PageData, type: PageType, translit: Transliteration) {
    super();
    this.type = type;
    const { dir, verseNumbers, onPart } = pageAttrs[type];

    // [THIS REMAINDER OF THIS FUNCTION WAS GENERATED ENTIRELY BY AI]
    // A page with no verse numbers has nothing to dim the verses alongside,
    // and so is built whole rather than a verse at a time
    this.pageTable = pageElement(data, (args) =>
      onPart(args, translit, this.onceSyllabified), verseNumbers !== 'none');
    this.pageTable.dir = dir;
    const verseRefTable = verseRefElement(data, verseNumbers);
    verseRefTable.classList.add('verse-ref');
    this.element = document.createElement('div');
    this.element.classList.add('page', type);
    this.classList.toggle('boldAccents', translit.boldAccents);
    this.element.append(this.pageTable, verseRefTable);
  }

  /**
   * Divide the words of this page into syllables, if they aren't already, and
   * return whether anything was changed
   */
  syllabify(): boolean {
    if (this.onceSyllabified.length === 0) { return false; }
    for (const callback of this.onceSyllabified) { callback(); }
    this.onceSyllabified = [];
    return true;
  }

  /**
   * [THIS FUNCTION GENERATED ENTIRELY BY AI]
   * The elements whose text is squeezed all together. In a continuous book, the
   * width of one of two columns depends on the other's, so fitting each on its
   * own would never squeeze them evenly - instead we fit the whole line. The
   * exception is if they have setuma breaks, since then they're equally wide
   * (this is a special case for Joshua 12:9-24).
   */
  private get fittedElements(): HTMLElement[] {
    const isContinuous = this.element.closest('.is-continuous') !== null;
    return this.querySelectorAll('.line').flatMap((line) => {
      const columns = [...line.querySelectorAll<HTMLElement>('.column')];
      const isJagged = isContinuous && columns.length > 1 &&
        !columns.some((column) => column.classList.contains('has-setuma'));
      return isJagged ? [line] : columns;
    });
  }

  ensureNoLineWraps(): void {
    const { dir, minFontStretch } = pageAttrs[this.type];
    this.whileTemporarilyVisible(() =>
      ensureEachOnOneLine(this.fittedElements, minFontStretch, dir));
  }

  set aliyah(aliyah: VerseRange | null) {
    const from = aliyah === null ? -Infinity : verseKey(aliyah.begin);
    const to = aliyah === null ? Infinity : verseKey(aliyah.end);
    for (const element of this.querySelectorAll('[data-verse]')) {
      const verse = Number(element.dataset.verse);
      element.classList.toggle('is-outside-aliyah',
                               verse < from || verse > to);
    }
  }

  // We override `width` to refer to the width of just the text of this page
  // - or if `display` is `none`, what it would be if that was not the case
  get width(): number {
    return this.whileTemporarilyVisible(() =>
      this.pageTable.getBoundingClientRect().width);
  }

  get fontSize(): number {
    return parseFloat(getComputedStyle(this.element).fontSize);
  }

  set width(width: number) {
    this.pageTable.style.width = `${width}px`;
  }

  private whileTemporarilyVisible<T>(callback: () => T): T {
    // Save the old value of the display style
    const displayBefore = this.style.display;
    // Set the display style to `flex` (i.e. not `none`)
    this.style.display = 'flex';
    const ret = callback();
    // Restore whatever display style we had at the start
    this.style.display = displayBefore;
    return ret;
  }
}


// ==============
//  Tikkun pages
// ==============

/**
 * A set of pages, two of which are shown side-by-side at a time
 */
export class TikkunPage extends PageElement<HTMLDivElement> {
  readonly element: HTMLDivElement;
  readonly data: PageData;
  private readonly translit: Transliteration;
  private readonly layoutWidth: number | null;
  private readonly fixedWidth: number | null;
  // Each type of page is only built once it's needed
  private pages: Partial<Record<PageType, Page>> = {};

  private left: PageType = 'ketiv';
  private right: PageType = 'en';
  private hasNoLineWraps = new Set<PageType>();
  private ketivWidth: number | null = null;
  private unscaled: { width: number, height: number } | null = null;
  private _aliyah: VerseRange | null = null;

  constructor(data: PageData, translit: Transliteration,
              layoutWidth: number | null, fixedWidth: number | null) {
    super();
    this.data = data;
    this.translit = translit;
    this.layoutWidth = layoutWidth;
    this.fixedWidth = fixedWidth;
    this.element = document.createElement('div');
    this.element.classList.add('tikkun-page');
    this.element.dataset.index = String(data.index);
  }

  private page(type: PageType): Page {
    let page = this.pages[type];
    if (page === undefined) {
      page = new Page(this.data, type, this.translit);
      page.aliyah = this._aliyah;
      this.element.append(page.element);
      this.pages[type] = page;
    }
    return page;
  }

  set aliyah(aliyah: VerseRange | null) {
    this._aliyah = aliyah;
    for (const page of Object.values(this.pages)) {
      page.aliyah = aliyah;
    }
  }

  ensureNoLineWraps(): void {
    // This never changes, so only ever needs to be computed once
    this.ketivWidth ??= this.fixedWidth !== null
      ? this.fixedWidth * this.page('ketiv').fontSize
      : Math.max(
          this.page('ketiv').width,
          (this.layoutWidth ?? 0) * this.page('ketiv').fontSize);
    for (const type of [this.left, this.right]) {
      // The result of calling ensureNoLineWraps never changes, so only ever
      // needs to be called once per page type
      if (!this.hasNoLineWraps.has(type)) {
        const page = this.page(type);
        page.width = this.ketivWidth;
        page.ensureNoLineWraps();
        this.hasNoLineWraps.add(type);
      }
    }
  }

  updatePages(left: PageType, right: PageType) {
    // Only change page visibility when the two pages are actually different
    if (left === right) { return; }

    // Reverse the layout of the page on the left so that the verse refs are
    // always on the outside
    this.page(this.left).isReversed = false;
    this.page(left).isReversed = true;

    this.classList.remove(`show-${this.left}`, `show-${this.right}`);
    this.classList.add(`show-${left}`, `show-${right}`);

    // Reverse the entire layout if the page that's supposed to be on the left
    // actually comes after the page that's supposed to be on the right
    this.isReversed = pageTypes.indexOf(left) > pageTypes.indexOf(right);

    if (left !== 'en' && right !== 'en') {
      for (const type of [left, right]) {
        // Check again that nothing wrapped
        if (this.page(type).syllabify()) { this.hasNoLineWraps.delete(type); }
      }
    }

    [this.left, this.right] = [left, right];
    this.ensureNoLineWraps();
    this.updateScale();
  }

  /**
   * [THIS FUNCTION GENERATED ENTIRELY BY AI]
   * Build every page again, for when the options of `translit` change
   */
  rebuild() {
    for (const page of Object.values(this.pages)) { page.element.remove(); }
    this.pages = {};
    this.hasNoLineWraps.clear();
    this.updatePages(this.left, this.right);
  }

  updateScale() {
    // This never changes, so only ever needs to be computed once
    if (this.unscaled === null) {
      this.style.removeProperty('--page-scale');
      this.style.marginBottom = '';
      this.unscaled = {
        width: getContentWidth(this.element, ':scope > .page'),
        height: this.element.offsetHeight
      };
    }
    const { width, height } = this.unscaled;
    const parentWidth = this.element.parentElement!.clientWidth;

    // Only scale if we're actually overflowing our parent
    if (width <= parentWidth) {
      this.style.removeProperty('--page-scale');
      this.style.marginBottom = '';
      return;
    }

    const scale = parentWidth / width;
    this.style.setProperty('--page-scale', String(scale));
    // [GENERATED BY AI] A transform doesn't affect layout, so the page would
    // still take up its full unscaled height in the scroll. We take the
    // difference back out of the gap below the page - we can't just set a
    // height, since that would clip the page's contents, which may overflow it
    // horizontally
    this.style.marginBottom = `calc(var(--page-gap) - ${height*(1-scale)}px)`;
  }

  get leftLines(): HTMLTableRowElement[] {
    return [...this.page(this.left).pageTable.rows];
  }
}
