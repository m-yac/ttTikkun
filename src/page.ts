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
 * The superclass for all the classes in this file (`FittedElement`, `Page`, and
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
 * A wrapper for a `div` containing elements which together must be stretched
 * to fit their container
 */
class FittedElement extends PageElement {
  readonly element: HTMLElement;
  private readonly minFontStretch: number;
  private readonly dir: 'ltr' | 'rtl'

  constructor(element: HTMLElement, minFontStretch: number,
                                    dir: 'ltr' | 'rtl') {
    super();
    this.element = element;
    this.minFontStretch = minFontStretch;
    this.dir = dir;
  }

  set fontStretch(pct: number) {
    this.style.fontStretch = `${pct}%`;
  }

  ensureNoLineWraps() {
    if (isOneLine(this.element, '.fragment')) { return; }

    // If we wouldn't get everything on one line even with the minimum font
    // stretch, disable wrapping and use a CSS transform to scale our content
    // to fit in the required width
    this.fontStretch = this.minFontStretch;
    if (!isOneLine(this.element, '.fragment')) {
      this.style.whiteSpace = 'nowrap';
      // Get the actual width of the fragments in this element - which is surely
      // greater than `this.width`, the width the DOM wants us to occupy (and
      // the width we need to stretch our content into)
      const contentWidth = getContentWidth(this.element, '.fragment');
      this.style.transform = `scaleX(${this.width / contentWidth})`;
      this.style.transformOrigin = this.dir === 'ltr' ? 'left' : 'right';
      return;
    }

    // Otherwise, binary search for the largest value for `style.fontStretch`
    // which keeps everything on one line, in tenths of a percentage
    let loTenths = Math.floor(this.minFontStretch * 10)
    let hiTenths = 1000;
    // While our range is more than at least one tenth wide...
    while (hiTenths - loTenths > 1) {
      const midTenths = Math.floor((loTenths + hiTenths) / 2);
      this.fontStretch = midTenths / 10;
      if (!isOneLine(this.element, '.fragment')) {
        // We must to go lower, so move our range down by half:
        // [lo, hi] -> [lo, mid]
        hiTenths = midTenths;
      }
      else {
        // We're able to go higher still, so move our range up by half:
        // [lo, hi] -> [mid, hi]
        loTenths = midTenths;
      }
    }
    this.fontStretch = loTenths / 10;
  }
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
   * width of one of two columns depends on the other's, so fitting them one at a
   * time would only ever squeeze the first - instead we fit the whole line. The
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
      this.fittedElements.forEach((element) =>
        new FittedElement(element, minFontStretch, dir).ensureNoLineWraps()));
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
