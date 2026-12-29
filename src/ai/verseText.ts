// =======================================================
//  Highlighting in the book [GENERATED ENTIRELY BY AI]
// =======================================================

import { Text as HavarotjsText, type SylOpts } from 'havarotjs';
import type { Word } from 'havarotjs/word';
import { groupingOf, type PaseqType } from '../accents';
import { loadPage, loadVerses, lookupVerseRef, type Book, type BookData, type DecTrope,
         type LineData, type PageData, type Part, type VerseRef } from '../data';
import { Highlighter, onHover, type HighlightText, type WordPart } from './highlight';
import { verseKey } from '../tikkun';
import { describe } from './strongs';
import { inDecTrope, lineType } from './specialText';
import { piecesOf, plainKri, wordKey } from './wordKeys';
import type { TikkunBook } from './book';
import type { Transliteration } from '../transliteration';

/**
 * Whether a verse uses the accents only found in Psalms, Proverbs, and Job -
 * except for the narrative at the beginning and end of Job
 */
function isPoetic(book: Book, verse: VerseRef): boolean {
  if (book !== 'job') { return book === 'psalms' || book === 'proverbs'; }
  const key = verseKey(verse);
  return key >= verseKey({ book: 1, chapter: 3, verse: 2 }) &&
         key <= verseKey({ book: 1, chapter: 42, verse: 6 });
}

function partsOf(line: LineData): Part[] {
  return line.text.columns.flat(2);
}

/** A part of a verse, and where it is */
interface VersePart {
  part: Part;
  pageData: PageData;
  page: number;
  line: number;
  partIndex: number;
  /** The index of its first word within the line */
  wordOffset: number;
}

/** Every part of a verse, which may be spread over several lines or pages */
async function partsOfVerse(data: BookData,
                            verse: VerseRef): Promise<VersePart[]> {
  const found: VersePart[] = [];
  const lookup = await loadVerses(data.book);
  for (const { page, line, index } of
       lookupVerseRef(lookup, verse) ?? []) {
    const pageData = await loadPage(data.book, page);
    let wordOffset = 0;
    partsOf(pageData.lines[line]).forEach((part, partIndex) => {
      if (part.verseIndex === index) {
        found.push({ part, pageData, page, line, partIndex, wordOffset });
      }
      wordOffset += part.he.length;
    });
  }
  return found;
}

/**
 * The verses which have to be grouped along with the given one, including itself.
 * This is only ever more than one where there are two sets of accents, since each
 * divides the text into verses differently, but both are numbered the same.
 */
async function versesWith(data: BookData, verse: VerseRef,
                          decTrope: DecTrope): Promise<VerseRef[]> {
  const continues = async (ref: VerseRef): Promise<boolean> => {
    const parts = await partsOfVerse(data, ref);
    return parts.length > 0 && !parts.some(
      ({ part, pageData, line, wordOffset }) => part.he.some((he, i) =>
        inDecTrope(he, pageData.lines[line], wordOffset + i, decTrope)
          .includes('׃')));
  };
  const verses = [verse];
  const offset = (ref: VerseRef, by: number): VerseRef =>
    ({ ...ref, verse: ref.verse + by });
  while (await continues(offset(verses[0], -1))) {
    verses.unshift(offset(verses[0], -1));
  }
  while (await continues(verses.at(-1)!)) {
    verses.push(offset(verses.at(-1)!, 1));
  }
  return verses;
}

/** The text of a verse, and what `Part.uhb` says about each word, by its key */
interface VerseText extends HighlightText {
  chunks: ReadonlyMap<string, readonly WordPart[]>;
  codes: ReadonlyMap<string, readonly string[]>;
}

/**
 * Describe every chunk of English of a verse by the words it translates, or
 * by just the segments of them that it does, in the order of the Hebrew. If there
 * are several, clicking opens the last, as that is what the chunk is highlighted
 * with (and as an object marker comes before its object).
 */
function describeChunks(root: HTMLElement,
                        { keys, chunks, codes }: VerseText): void {
  for (const el of root.querySelectorAll<HTMLElement>('.chunk')) {
    const parts = chunks.get(el.dataset.chunk!);
    if (parts === undefined) { continue; }
    const order = ({ key, segment = 0 }: WordPart) =>
      keys.lastIndexOf(key) + segment / 10;
    const texts = [...parts].sort((a, b) => order(a) - order(b))
      .flatMap(({ key, segment }) => {
        const ofWord = codes.get(key) ?? [];
        return segment === undefined ? ofWord
                                     : ofWord.slice(segment, segment + 1);
      });
    describe(el, texts, 'last');
  }
}

/**
 * Collect the words, accents, and English of some whole consecutive verses,
 * using the given set of accents if they have two
 */
async function loadVerseText(
  data: BookData, verses: VerseRef[], opts: SylOpts, decTrope: DecTrope
): Promise<VerseText> {
  const words: Word[] = [];
  const keys: string[] = [];
  // The type of each vertical line in `words`
  const lineTypes = new Map<number, PaseqType>();
  const chunks = new Map<string, readonly WordPart[]>();
  const codes = new Map<string, readonly string[]>();
  // The words of the last chunk seen, if it continues into the next part
  let continued: WordPart[] | null = null;

  const parts = (await Promise.all(
    verses.map((verse) => partsOfVerse(data, verse)))).flat();
  for (const { part, pageData, page, line, partIndex, wordOffset } of parts) {
    part.he.forEach((he, i) => {
      const key = wordKey(page, line, partIndex, i);
      codes.set(key, part.uhb[i]);
      const chosen = piecesOf(inDecTrope(
        he, pageData.lines[line], wordOffset + i, decTrope), key);
      for (const piece of piecesOf(he, key)) {
        const inChosen = chosen.find((other) => other.key === piece.key);
        // A line which only the other set of accents has is still shown in the
        // Hebrew, so include it, but as a paseq so that it's not in any accent
        const type = inChosen === undefined
          ? 'paseq' : lineType(piece, pageData, line, wordOffset + i);
        const { text } = plainKri((inChosen ?? piece).he);
        // A word which is written but not read
        if (text.trim() === '') { continue; }
        for (const word of new HavarotjsText(text, opts).words) {
          if (word.text.trim() === '') { continue; }
          if (type !== undefined) { lineTypes.set(words.length, type); }
          words.push(word);
          keys.push(piece.key);
        }
      }
    });

    part.en.forEach(({ refs }, i) => {
      const isContinuation =
        continued !== null && refs[0]?.type === 'continued';
      // Every piece of a broken up chunk shares the same array
      const chunk: WordPart[] = isContinuation ? continued! : [];
      for (const ref of refs) {
        if (ref.type === 'word') {
          chunk.push({ key: wordKey(page, line, partIndex, ref.word),
                       segment: ref.segment });
        }
        else if (ref.type === 'ref') {
          chunk.push({ key: wordKey(ref.page, ref.line, ref.part, ref.word),
                       segment: ref.segment });
        }
      }
      chunks.set(wordKey(page, line, partIndex, i), chunk);
      const rest = isContinuation ? refs.slice(1) : refs;
      continued = rest.at(-1)?.type === 'continued' ? chunk : null;
    });
  }
  return { grouping: groupingOf(words, isPoetic(data.book, verses[0]), lineTypes),
           keys, chunks, codes };
}

/**
 * Highlight the text of a book when it is hovered. This returns a function which
 * must be called whenever the options of `translit` change.
 */
export function highlightBook(book: TikkunBook,
                              translit: Transliteration): () => void {
  const verses = new Map<string, Promise<VerseText>>();
  const highlighter = new Highlighter(book.element);

  const textAt = async (key: string): Promise<VerseText> => {
    const { data } = book;
    const [page, lineIndex, partIndex] = key.split('.').map(Number);
    const line = (await loadPage(data.book, page)).lines[lineIndex];
    const verse = line.verses[partsOf(line)[partIndex].verseIndex];
    const verseId = `${data.book}.${verseKey(verse)}`;
    let text = verses.get(verseId);
    if (text === undefined) {
      const { syllabificationOptions, decTrope } = translit;
      text = versesWith(data, verse, decTrope).then((verses) =>
        loadVerseText(data, verses, syllabificationOptions, decTrope));
      verses.set(verseId, text);
    }
    return text;
  };

  // Ignore any text which arrives after something else has been hovered
  let latest = 0;
  onHover(book.element, async (target) => {
    latest += 1;
    if (target === null) { highlighter.clear(); return; }
    const current = latest;
    const text = await textAt(target.key);
    describeChunks(book.element, text);
    if (current !== latest) { return; }
    const { leftPage, rightPage } = book;
    // Only the kri and its transliteration have accents
    const hasAccents = [leftPage, rightPage].some(
      (page) => page === 'kri' || page === 'tl');
    highlighter.show(text, target, hasAccents && !translit.boldAccents,
                     leftPage !== 'en' && rightPage !== 'en');
  });

  return () => {
    latest += 1;
    verses.clear();
    highlighter.clear();
  };
}
