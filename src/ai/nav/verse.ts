// ==========================================================
//  The verse line of the nav bar [GENERATED ENTIRELY BY AI]
// ==========================================================

import { BOOK_SECTIONS, BOOK_TITLES } from "../../constants";
import { bookNames, type Book, type VerseRef } from "../../data";
import type { TikkunBook } from "../book";
import { RefLine, setOptions } from "./refLine";

type VersePart = 'book' | 'chapter' | 'verse';

function keysOf(record: Record<number, unknown> | undefined): number[] {
  return Object.keys(record ?? {}).map(Number).sort((a, b) => a - b);
}

/** An actual book within a `Book`, as the value of an option */
function bookKey(book: Book, idx: number): string {
  return `${book}.${idx}`;
}

/** Every book of every `Book`, by its `bookKey` */
const allBooks = new Map(bookNames.flatMap((book) =>
  keysOf(BOOK_TITLES[book]).map((i) =>
    [bookKey(book, i), { book, i }] as const)));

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
    this.show(this.book.data.book, verse);
  }

  private show(book: Book, verse: VerseRef) {
    const { verseLookup } = this.book.books[book];
    const at = (key: string) => allBooks.get(key)!;

    setOptions(this.selects.book, [...allBooks.keys()],
               (key) => BOOK_TITLES[at(key).book][at(key).i],
               (key) => BOOK_SECTIONS[at(key).book]);
    this.selects.book.value = bookKey(book, verse.book);

    setOptions(this.selects.chapter, keysOf(verseLookup[verse.book]), String);
    this.selects.chapter.value = String(verse.chapter);

    setOptions(this.selects.verse,
               keysOf(verseLookup[verse.book]?.[verse.chapter]), String);
    this.selects.verse.value = String(verse.verse);

    this.showSelected();
  }

  private choose(changed: VersePart) {
    const chosen = allBooks.get(this.selects.book.value);
    if (chosen === undefined) { return; }
    const { book, i } = chosen;
    const { verseLookup } = this.book.books[book];
    const chapters = verseLookup[i];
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
    const chosenVerse = { book: i, chapter, verse };
    this.show(book, chosenVerse);
    this.jumping();
    void this.book.goTo({ book, ...at }, chosenVerse);
  }
}
