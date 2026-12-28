// ==========================================================
//  The verse line of the nav bar [GENERATED ENTIRELY BY AI]
// ==========================================================

import { bookTitles, type VerseRef } from "../../data";
import type { TikkunBook } from "../book";
import { RefLine, setOptions } from "./refLine";

type VersePart = 'book' | 'chapter' | 'verse';

function keysOf(record: Record<number, unknown> | undefined): number[] {
  return Object.keys(record ?? {}).map(Number).sort((a, b) => a - b);
}

/**
 * Which verse is being read, as three dropdowns which jump to whichever verse
 * is chosen
 */
export class VerseChoice extends RefLine<VersePart> {
  private readonly book: TikkunBook;
  private readonly jumping: () => void;

  /** `jumping` is called just before jumping to a verse */
  constructor(book: TikkunBook, jumping: () => void) {
    super(['book', 'chapter',
           { text: ':', className: 'nav-ref-colon' }, 'verse'],
          (which) => this.choose(which));
    this.book = book;
    this.jumping = jumping;
  }

  update(verse: VerseRef | null) {
    if (verse === null) { return; }
    const { verseLookup } = this.book.data;
    const titles = bookTitles[this.book.data.book];

    setOptions(this.selects.book, keysOf(verseLookup),
               (b) => titles[b] ?? String(b));
    this.selects.book.value = String(verse.book);

    setOptions(this.selects.chapter, keysOf(verseLookup[verse.book]), String);
    this.selects.chapter.value = String(verse.chapter);

    setOptions(this.selects.verse,
               keysOf(verseLookup[verse.book]?.[verse.chapter]), String);
    this.selects.verse.value = String(verse.verse);

    this.showSelected();
  }

  private choose(changed: VersePart) {
    const { verseLookup } = this.book.data;
    const book = Number(this.selects.book.value);
    const chapters = verseLookup[book];
    if (chapters === undefined) { return; }

    // Go to the first chapter/verse of a newly chosen book/chapter
    const chapter = changed === 'book' ? keysOf(chapters)[0]
                                       : Number(this.selects.chapter.value);
    const verses = chapters[chapter];
    if (verses === undefined) { return; }
    const verse = changed === 'verse' ? Number(this.selects.verse.value)
                                      : keysOf(verses)[0];
    const at = verses[verse]?.[0];
    if (at === undefined) { return; }

    // Show the new verse immediately, since jumping to it takes a moment
    this.update({ book, chapter, verse });
    this.jumping();
    void this.book.goTo(at);
  }
}
