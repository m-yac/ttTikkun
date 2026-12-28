// ===============================================
//  The bottom nav bar [GENERATED ENTIRELY BY AI]
// ===============================================

import type { LineVersesRef } from "../data";
import type { TikkunBook } from "../book";
import { pageTypes, type PageType, pageAttrs } from "../page";
import type { Transliteration } from "../transliteration";
import { makeWord, syllabifyText } from "../words";
import { AliyahChoice } from "./aliyah";
import { SourceLink } from "./refLine";
import { VerseChoice } from "./verse";

/** Includes an accent so that its transliteration does too */
const KRI_SAMPLE = 'קְרִ֫י';

/** The label of each page type's button, which is a sample of that page */
const labels:
    Record<PageType, (translit: Transliteration) => string | Node> = {
  ketiv: () => 'כתיב',
  kri: () => KRI_SAMPLE,
  tl: (translit) => {
    const { tlSyls, tlSeps, tlStressed } = syllabifyText(KRI_SAMPLE, translit);
    return makeWord('', tlSyls, {
      seps: tlSeps, capitalize: true,
      bold: translit.boldAccents ? tlStressed : [],
    });
  },
  en: () => 'Translation',
};

const names: Record<PageType, string> = {
  ketiv: 'Ketiv', kri: 'Kri', tl: 'Transliteration', en: 'English',
};

/** Where the text of each page type comes from */
const sources: Record<PageType, string> = {
  ketiv: 'https://github.com/akivajgordon/tikkun.io#readme',
  kri: 'https://github.com/akivajgordon/tikkun.io#readme',
  tl: 'transliterate',
  en: 'https://git.door43.org/unfoldingWord/en_ult/#readme',
};

/** The buttons for choosing which page to show on one side */
class PageChoice {
  readonly element: HTMLDivElement;
  private readonly inputs = {} as Record<PageType, HTMLInputElement>;
  private readonly source = new SourceLink();

  constructor(side: 'left' | 'right', translit: Transliteration,
              choose: (page: PageType) => void) {
    this.element = document.createElement('div');
    this.element.className = 'nav-pages';

    const buttons = document.createElement('div');
    buttons.className = 'checkboxContainer';
    buttons.setAttribute('role', 'radiogroup');
    buttons.setAttribute('aria-label', `${side} page`);

    for (const type of pageTypes) {
      const input = document.createElement('input');
      input.type = 'radio';
      input.id = `nav-${side}-${type}`;
      input.name = `nav-${side}`;
      input.setAttribute('aria-label', names[type]);
      input.addEventListener('change', () => choose(type));

      const label = document.createElement('label');
      label.htmlFor = input.id;
      label.title = names[type];
      // Use the same style as the page itself
      const sample = document.createElement('span');
      sample.className = type;
      sample.classList.toggle('boldAccents', translit.boldAccents);
      sample.dir = pageAttrs[type].dir;
      sample.append(labels[type](translit));
      label.append(sample);

      buttons.append(input, label);
      this.inputs[type] = input;
    }

    const source = this.source.element;
    this.element.append(
      ...(side === 'left' ? [source, buttons] : [buttons, source]));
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
    this.source.update(sources[shown], `${names[shown]} source`);
  }
}

/**
 * The bar along the bottom of the book, with which verse and aliyah are being
 * read in the middle, and which page to show on either side
 */
export class NavBar {
  readonly element: HTMLElement;
  private readonly book: TikkunBook;
  private readonly verse: VerseChoice;
  private readonly aliyah: AliyahChoice;
  private readonly left: PageChoice;
  private readonly right: PageChoice;
  private frame: number | null = null;
  private fitted: number | null = null;

  constructor(element: HTMLElement, book: TikkunBook,
              translit: Transliteration, start: LineVersesRef) {
    this.element = element;
    this.book = book;
    this.element.classList.add('nav-bar');

    this.left = new PageChoice('left', translit,
                               (page) => book.updateLeftPage(page));
    this.right = new PageChoice('right', translit,
                                (page) => book.updateRightPage(page));
    this.aliyah = new AliyahChoice(book, start);
    this.verse = new VerseChoice(book, () => this.aliyah.keepEntry());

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
    this.aliyah.restore();
    window.addEventListener('popstate', () => this.aliyah.back());

    new ResizeObserver(() => this.fit()).observe(this.element);
    void document.fonts.ready.then(() => this.fit(true));
    this.fit();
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
    this.verse.update(currentLine && this.book.verseAt(currentLine));
    this.aliyah.update(currentLine);
  }
}
