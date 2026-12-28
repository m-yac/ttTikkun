import { type PageData, type VerseRange } from "./data";
import { ketiv, plainKri, piecesOf, expandAnnotation, pageElement, verseRefElement, verseKey, wordKey, type OnPartArgs, type Piece, type VerseNumberType } from "./tikkun";
import { Transliteration } from "./transliteration";
import { bigConsonants, withBigLetters } from "./bigLetters";
import { makeGap, makeSpan, makeWord, syllabifyKetiv, syllabifyText } from "./words";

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
 * The superclass for all the classes in this file (`Column`, `Page`, and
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

  /**
   * [THIS FUNCTION WAS GENERATED ENTIRELY BY AI]
   * The horizontal extent, in pixels, of the actual contents of the elements
   * matching `selectors`, ignoring any of their pseudo-elements. Unlike the
   * elements' own bounding boxes, this includes any content overflowing them,
   * and elements which are not currently displayed contribute nothing, since
   * their contents have no client rects.
   *
   * Note that this measures the contents as they are currently laid out, so
   * any scaling transform must be removed before calling this.
   */
  getContentWidth(selectors: string): number {
    let left = Infinity;
    let right = -Infinity;
    for (const element of this.querySelectorAll(selectors)) {
      const range = document.createRange();
      range.selectNodeContents(element);
      for (const rect of range.getClientRects()) {
        if (rect.width <= 0 || rect.height <= 0) { continue; }
        left = Math.min(left, rect.left);
        right = Math.max(right, rect.right);
      }
    }
    return right > left ? right - left : 0;
  }
}

/**
 * A wrapper for a `div` with class `.column`
 */
class Column extends PageElement {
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
    if (this.isOneLine()) { return; }

    // If we wouldn't get everything on one line even with the minimum font
    // stretch, disable wrapping and use a CSS transform to scale our content
    // to fit in the required width
    this.fontStretch = this.minFontStretch;
    if (!this.isOneLine()) {
      this.style.whiteSpace = 'nowrap';
      // Get the actual width of the fragments in this column - which is surely
      // greater than `this.width`, the width the DOM wants us to occupy (and
      // the width we need to stretch our content into)
      const contentWidth = this.getContentWidth('.fragment');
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
      if (!this.isOneLine()) {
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

  /**
   * [THIS FUNCTION WAS GENERATED ENTIRELY BY AI]
   * Whether the contents of `element` are laid out on at most one line. Only
   * the element's actual contents are measured, not any of its
   * pseudo-elements.
   */
  isOneLine(selectors='.fragment'): boolean {
    for (const element of this.querySelectorAll(selectors)) {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rects = [...range.getClientRects()]
        .filter((rect) => rect.width > 0 && rect.height > 0)
        .sort((a, b) => a.top - b.top);
      // Rects on the same line need not have the same top or height - e.g. a
      // `.divine-name` is set in another font - so instead of comparing tops,
      // count a rect as starting a new line only if it fails to overlap the
      // line so far by more than a pixel
      let bottom = -Infinity;
      for (const rect of rects) {
        if (rect.top >= bottom - 1) {
          if (bottom !== -Infinity) { return false; }
          bottom = rect.bottom;
        }
        else {
          bottom = Math.max(bottom, rect.bottom);
        }
      }
    }
    return true;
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
    // [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
    onPart: (args, translit, onceSyllabified) => wordElements(args, true, ({ key, he }, big) => {
      const text = ketiv(he).trim();
      if (text === '') { return null; }
      const word = makeSpan('word');
      word.dataset.word = key;
      word.append(...withBigLetters(text, big));
      // Syllabifying is slow, so don't until there's something to match
      onceSyllabified.push(() => {
        const syls = syllabifyKetiv(
          text, syllabifyText(plainKri(he).text, translit));
        if (syls === null) { return; }
        word.replaceChildren(...makeWord(key, syls, { big }).childNodes);
      });
      return word;
    }),
  },
  kri: {
    dir: 'rtl',
    verseNumbers: 'hebrew',
    minFontStretch: 100,
    // [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
    onPart: (args, translit) => wordElements(args, false, ({ key, he }, big) => {
      const { text, after } = plainKri(he);
      const { heSyls, heSeps } = syllabifyText(text, translit);
      return makeWord(key, heSyls,
                      { seps: heSeps, big, outsideBox: after?.length });
    }),
  },
  tl: {
    dir: 'ltr',
    verseNumbers: 'hindu-arabic',
    minFontStretch: 100,
    // [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
    onPart: (args, translit) => wordElements(args, true, ({ key, he }, _, isFirstWord) => {
      const { text, after } = plainKri(he);
      const { tlSyls, tlSeps, tlStressed } = syllabifyText(text, translit);
      if (tlSyls.join('') === '') { return null; }
      return makeWord(key, tlSyls, {
        seps: tlSeps,
        capitalize: isFirstWord && args.startsVerse,
        bold: translit.boldAccents ? tlStressed : [],
        outsideBox: after?.length,
      });
    }),
  },
  en: {
    dir: 'ltr',
    verseNumbers: 'hindu-arabic',
    minFontStretch: 50,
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
 * [THIS FUNCTION WAS GENERATED ENTIRELY BY AI]
 * Build each word of a part using `make`, with a space before every one except
 * the first of a fragment - and if `splitMaqaf` is false, except any after a
 * maqaf. `big` is the indices of the word's big consonants.
 */
function wordElements(
  { data, lineIndex, part, partIndex, wordOffset, isFirst }: OnPartArgs,
  splitMaqaf: boolean,
  make: (piece: Piece, big: number[], isFirstWord: boolean) => Node | null
): Node[] {
  const nodes: Node[] = [];
  let needsGap = !isFirst;
  part.he.forEach((he, i) => {
    const big = bigConsonants(data, lineIndex, wordOffset + i);
    const key = wordKey(data.index, lineIndex, partIndex, i);
    for (const piece of piecesOf(he, key)) {
      const isWord = piece.key === key;
      const word = make(piece, isWord ? big : [], isWord && i === 0);
      if (word === null) { continue; }
      if (needsGap) { nodes.push(makeGap(' ', piece.key)); }
      nodes.push(word);
      needsGap = splitMaqaf || !piece.he.endsWith('־');
    }
  });
  return nodes;
}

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

  ensureNoLineWraps(): void {
    const { dir, minFontStretch } = pageAttrs[this.type];
    this.whileTemporarilyVisible(() =>
      this.querySelectorAll('.column').map((col) =>
        new Column(col, minFontStretch, dir).ensureNoLineWraps()));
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
  // Each type of page is only built once it's needed
  private readonly pages: Partial<Record<PageType, Page>> = {};

  private left: PageType = 'ketiv';
  private right: PageType = 'en';
  private hasNoLineWraps = new Set<PageType>();
  private ketivWidth: number | null = null;
  private unscaled: { width: number, height: number } | null = null;
  private _aliyah: VerseRange | null = null;

  constructor(data: PageData, translit: Transliteration) {
    super();
    this.data = data;
    this.translit = translit;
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
    this.ketivWidth ??= this.page('ketiv').width;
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

  updateScale() {
    // This never changes, so only ever needs to be computed once
    if (this.unscaled === null) {
      this.style.removeProperty('--page-scale');
      this.style.marginBottom = '';
      this.unscaled = {
        width: this.getContentWidth(':scope > .page'),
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
