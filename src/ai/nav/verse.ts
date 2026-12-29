// ==========================================================
//  The verse line of the nav bar [GENERATED ENTIRELY BY AI]
// ==========================================================

import { BOOK_SECTIONS, BOOK_TITLES } from "../../constants";
import { bookNames, loadedVerses, type Book, type VerseRef } from "../../data";
import type { Position, TikkunBook } from "../book";
import { RefLine, setOptions } from "./refLine";
import { readRef, type RefHistory, type SavedRef,
         type VersePart } from "./url";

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

/** A verse and the line it begins on */
type VersePlace = { at: Position, verse: VerseRef };

/**
 * Find a verse of an actual book within a `Book`, or `null` if it doesn't exist,
 * where the chapter and verse are each the first one if not given. The book's
 * verses must have been loaded.
 */
function findVerse(book: Book, i: number, wantedChapter?: number, wantedVerse?: number):
    VersePlace | null {
  const chapters = loadedVerses(book)?.[i];
  const chapter = wantedChapter ?? keysOf(chapters)[0];
  const verses = chapters?.[chapter];
  const verse = wantedVerse ?? keysOf(verses)[0];
  const at = verses?.[verse]?.[0];
  return at === undefined
    ? null : { at: { book, page: at.page, line: at.line },
               verse: { book: i, chapter, verse } };
}

/** The book in the URL, or `undefined` if there isn't a valid one */
export function bookFromUrl(): { book: Book, i: number } | undefined {
  const ref = readRef();
  return [...allBooks.values()].find(({ book, i }) =>
    BOOK_TITLES[book][i] === ref.book);
}

/**
 * The verse in the URL, or `null` if there isn't a valid one - where the verses
 * of `bookFromUrl` must have been loaded
 */
export function verseFromUrl(): VersePlace | null {
  const ref = readRef();
  const found = bookFromUrl();
  if (found === undefined) { return null; }
  const { book, i } = found;
  const [chapter, verse] = [ref.chapter, ref.verse].map((n) =>
    n === undefined ? undefined : Number(n));
  return findVerse(book, i, chapter, verse) ??
         findVerse(book, i, chapter) ?? findVerse(book, i);
}

function savedVerse(book: Book, verse: VerseRef): SavedRef {
  return { book: BOOK_TITLES[book][verse.book],
           chapter: String(verse.chapter), verse: String(verse.verse) };
}

/**
 * Which verse is being read, as three dropdowns which jump to whichever verse
 * is chosen
 */
export class VerseChoice extends RefLine<VersePart> {
  private readonly book: TikkunBook;
  private readonly history: RefHistory;

  constructor(book: TikkunBook, history: RefHistory) {
    super(['book', 'chapter',
           { text: ':', className: 'nav-ref-colon' }, 'verse'],
          (which) => void this.choose(which));
    this.book = book;
    this.history = history;
  }

  update(verse: VerseRef | null) {
    if (verse === null) { return; }
    this.show(this.book.data.book, verse);
  }

  /** Write the verse being read to the URL */
  write() {
    const verse = this.book.currentVerse;
    if (verse === null) { return; }
    this.history.write(savedVerse(this.book.data.book, verse));
  }

  private show(book: Book, verse: VerseRef) {
    const verseLookup = loadedVerses(book) ?? {};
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

  private async choose(changed: VersePart) {
    const chosen = allBooks.get(this.selects.book.value);
    if (chosen === undefined) { return; }
    const { book, i } = chosen;
    // Go to the first chapter/verse of a newly chosen book/chapter
    const chapter =
      changed === 'book' ? undefined : Number(this.selects.chapter.value);
    const verse =
      changed === 'verse' ? Number(this.selects.verse.value) : undefined;
    if (!await this.book.versesReady(book)) {
      // Go back to showing where we still are
      this.update(this.book.currentVerse);
      return;
    }
    const place = findVerse(book, i, chapter, verse);
    if (place === null) { return; }
    // This may have interrupted a `goToUrl`
    this.history.start();
    this.history.keep();
    this.goTo(place);
  }

  /** Jump to a verse, which the URL then refers to */
  private goTo({ at, verse }: VersePlace) {
    // Show the new verse immediately, since jumping to it takes a moment
    this.show(at.book, verse);
    this.history.kind = 'verse';
    this.history.write(savedVerse(at.book, verse));
    void this.book.goTo(at, verse);
  }

  /** Go to the verse in the URL, returning false if there is none */
  goToUrl(): boolean {
    const found = bookFromUrl();
    if (found === undefined) { return false; }
    // Until we get there, leave the URL as it is
    this.history.pause();
    const { search } = window.location;
    void this.book.versesReady(found.book).then((ready) => {
      const place = ready ? verseFromUrl() : null;
      if (place !== null) {
        this.history.overwriting(() => this.goTo(place));
      }
      // Unless we've since gone back or forward again
      else if (window.location.search === search) { this.history.resume(); }
    });
    return true;
  }

  /**
   * The same as `goToUrl`, but for when the book was just opened to the verse
   * in the URL, and so there's no need to jump
   */
  restore(): boolean {
    if (bookFromUrl() === undefined) { return false; }
    this.history.kind = 'verse';
    this.history.overwriting(() => this.write());
    return true;
  }
}
