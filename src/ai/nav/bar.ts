// ===============================================
//  The bottom nav bar [GENERATED ENTIRELY BY AI]
// ===============================================

import { PAGE_NAMES } from "../../constants";
import type { TikkunBook } from "../book";
import { KRI_HEBREW, pageTypes, type PageType, pageAttrs } from "../../page";
import type { Transliteration } from "../../transliteration";
import { makeWord, syllabifyText } from "../makeWord";
import { AliyahChoice } from "./aliyah";
import type { Start } from "./readings";
import { RefHistory } from "./url";
import { VerseChoice } from "./verse";

/** The label of each page type's button, which is a sample of that page */
const labels:
    Record<PageType, (translit: Transliteration) => string | Node> = {
  ketiv: () => 'כתיב',
  kri: () => KRI_HEBREW,
  tl: (translit) => {
    const { tlSyls, tlSeps, tlStressed } = syllabifyText(KRI_HEBREW, translit);
    return makeWord('', tlSyls, {
      seps: tlSeps, capitalize: true,
      bold: translit.boldAccents ? tlStressed : [],
    });
  },
  en: () => 'Translation',
};

/** Wrap `content` in the same style as the given type of page */
function inPageStyle(type: PageType, translit: Transliteration,
                     content: string | Node): HTMLSpanElement {
  const span = document.createElement('span');
  span.className = type;
  span.classList.toggle('boldAccents', translit.boldAccents);
  span.dir = pageAttrs[type].dir;
  span.append(content);
  return span;
}

/** The name of a page type, in the same style as the page itself */
export function pageSample(type: PageType,
                           translit: Transliteration): HTMLSpanElement {
  return inPageStyle(type, translit, labels[type](translit));
}

/**
 * The transliteration of some Hebrew without any of its accents, in the style of
 * that type of page
 */
export function transliterated(hebrew: string,
                               translit: Transliteration): HTMLSpanElement {
  const unaccented = hebrew.replace(/[\u0591-\u05AF]/g, '');
  const { tlSyls, tlSeps } = syllabifyText(unaccented, translit);
  return inPageStyle('tl', translit, makeWord('', tlSyls, { seps: tlSeps }));
}

/** The buttons for choosing which page to show on one side */
class PageChoice {
  readonly element: HTMLDivElement;
  private readonly inputs = {} as Record<PageType, HTMLInputElement>;
  private readonly labels = {} as Record<PageType, HTMLLabelElement>;

  constructor(side: 'left' | 'right', translit: Transliteration,
              choose: (page: PageType) => void) {
    this.element = document.createElement('div');
    this.element.className = 'checkboxContainer';
    this.element.setAttribute('role', 'radiogroup');
    this.element.setAttribute('aria-label', `${side} page`);

    for (const type of pageTypes) {
      const input = document.createElement('input');
      input.type = 'radio';
      input.id = `nav-${side}-${type}`;
      input.name = `nav-${side}`;
      input.setAttribute('aria-label', PAGE_NAMES[type]);
      input.addEventListener('change', () => choose(type));

      const label = document.createElement('label');
      label.htmlFor = input.id;
      label.title = PAGE_NAMES[type];

      this.element.append(input, label);
      this.inputs[type] = input;
      this.labels[type] = label;
    }
    this.updateLabels(translit);
  }

  /** Update the sample of each page, for when the transliteration changes */
  updateLabels(translit: Transliteration) {
    for (const type of pageTypes) {
      this.labels[type].replaceChildren(pageSample(type, translit));
    }
  }

  /**
   * Update which page is shown on this side, and disable the button for the
   * page shown on the other side
   */
  update(shown: PageType, other: PageType) {
    for (const type of pageTypes) {
      this.inputs[type].checked = type === shown;
      this.inputs[type].disabled = type === other;
    }
  }
}

/**
 * The bar along the bottom of the book, with which verse and aliyah are being
 * read in the middle, and which page to show on either side
 */
export class NavBar {
  readonly element: HTMLElement;
  private readonly book: TikkunBook;
  private readonly history = new RefHistory();
  private readonly verse: VerseChoice;
  private readonly aliyah: AliyahChoice;
  private readonly left: PageChoice;
  private readonly right: PageChoice;
  private frame: number | null = null;
  private fitted: number | null = null;

  constructor(element: HTMLElement, book: TikkunBook,
              translit: Transliteration, start: Start) {
    this.element = element;
    this.book = book;
    this.element.classList.add('nav-bar');

    this.left = new PageChoice('left', translit,
                               (page) => book.updateLeftPage(page));
    this.right = new PageChoice('right', translit,
                                (page) => book.updateRightPage(page));
    this.aliyah = new AliyahChoice(book, start, this.history);
    this.verse = new VerseChoice(book, this.history);

    const ref = document.createElement('div');
    ref.className = 'nav-ref';
    ref.append(this.verse.element, this.aliyah.element);
    this.element.append(this.left.element, ref, this.right.element);

    // Update at most once per frame, since this can be on every scroll event
    book.onChange(() => {
      this.frame ??= requestAnimationFrame(() => {
        this.frame = null;
        this.update();
      });
    });
    this.update();
    // This must be done first, since it can move the line being read
    this.fit();
    if (!this.verse.restore()) { this.aliyah.restore(); }
    window.addEventListener('popstate', () => {
      // Anything not yet written was for the entry we just left
      this.history.cancel();
      if (!this.verse.goToUrl()) { this.aliyah.back(); }
    });

    new ResizeObserver(() => this.fit()).observe(this.element);
    void document.fonts.ready.then(() => this.fit(true));
  }

  /** Update every label, for when the options of `translit` change */
  updateTransliteration(translit: Transliteration) {
    this.left.updateLabels(translit);
    this.right.updateLabels(translit);
    this.fit(true);
  }

  /**
   * Scale down the bar if it doesn't fit in the window. Since this can change
   * its height, which is itself a resize, do nothing if the width hasn't changed
   * unless `remeasure` is true.
   */
  private fit(remeasure = false) {
    const room = this.element.clientWidth;
    if (room === this.fitted && !remeasure) { return; }
    this.fitted = room;

    this.element.style.setProperty('--fit', '1');
    const needed = this.fullWidth();
    if (room > 0 && needed > room) {
      this.element.style.setProperty('--fit', `${room / needed}`);
    }
    this.book.onBoxResize();
  }

  /**
   * The width of the bar's contents - which isn't its `scrollWidth`, since that
   * wouldn't include anything overflowing its start
   */
  private fullWidth() {
    const style = getComputedStyle(this.element);
    const parts = [...this.element.children];
    const gap = parseFloat(style.columnGap) || 0;
    const gaps = Math.max(parts.length - 1, 0) * gap;
    const padding =
      parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    return parts.reduce((width, part) =>
      width + part.getBoundingClientRect().width, gaps + padding);
  }

  private update() {
    const { leftPage, rightPage, currentLine } = this.book;
    this.left.update(leftPage, rightPage);
    this.right.update(rightPage, leftPage);
    this.verse.update(this.book.currentVerse);
    this.aliyah.update(currentLine);
    // The aliyah writes itself to the URL, but there might not be one here
    if (this.history.kind === 'verse' || !this.aliyah.hasReading) {
      this.verse.write();
    }
  }
}
