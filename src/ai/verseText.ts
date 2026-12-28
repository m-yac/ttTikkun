// =======================================================
//  Highlighting in the book [GENERATED ENTIRELY BY AI]
// =======================================================

import { Text as HavarotjsText, type SylOpts } from 'havarotjs';
import type { Word } from 'havarotjs/word';
import { groupingOf } from '../accents';
import { loadPage, lookupVerseRef, type Book, type BookData, type LineData, type Part,
         type VerseRef } from '../data';
import { Highlighter, onHover, type HighlightText } from './highlight';
import { verseKey } from '../tikkun';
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

/**
 * Collect the words, accents, and English of a whole verse, which may be
 * spread over several lines and even two pages
 */
async function loadVerseText(
  data: BookData, verse: VerseRef, opts: SylOpts
): Promise<HighlightText> {
  const words: Word[] = [];
  const keys: string[] = [];
  const chunks = new Map<string, readonly string[]>();
  // The words of the last chunk seen, if it continues into the next part
  let continued: string[] | null = null;

  for (const { page, line, index } of
       lookupVerseRef(data.verseLookup, verse) ?? []) {
    const { lines } = await loadPage(data.book, page);
    partsOf(lines[line]).forEach((part, partIndex) => {
      if (part.verseIndex !== index) { return; }

      part.he.forEach((he, i) => {
        for (const piece of piecesOf(he, wordKey(page, line, partIndex, i))) {
          const { text } = plainKri(piece.he);
          // A word which is written but not read
          if (text.trim() === '') { continue; }
          for (const word of new HavarotjsText(text, opts).words) {
            if (word.text.trim() === '') { continue; }
            words.push(word);
            keys.push(piece.key);
          }
        }
      });

      part.en.forEach(({ refs }, i) => {
        const isContinuation =
          continued !== null && refs[0]?.type === 'continued';
        // Every piece of a broken up chunk shares the same array
        const chunk: string[] = isContinuation ? continued! : [];
        for (const ref of refs) {
          if (ref.type === 'word') {
            chunk.push(wordKey(page, line, partIndex, ref.word));
          }
          else if (ref.type === 'ref') {
            chunk.push(wordKey(ref.page, ref.line, ref.part, ref.word));
          }
        }
        chunks.set(wordKey(page, line, partIndex, i), chunk);
        const rest = isContinuation ? refs.slice(1) : refs;
        continued = rest.at(-1)?.type === 'continued' ? chunk : null;
      });
    });
  }
  return { grouping: groupingOf(words, isPoetic(data.book, verse)), keys,
           chunks };
}

/** Highlight the text of a book when it is hovered */
export function highlightBook(book: TikkunBook,
                              translit: Transliteration): void {
  const verses = new Map<string, Promise<HighlightText>>();
  const highlighter = new Highlighter(book.element);

  const textAt = async (key: string): Promise<HighlightText> => {
    const { data } = book;
    const [page, lineIndex, partIndex] = key.split('.').map(Number);
    const line = (await loadPage(data.book, page)).lines[lineIndex];
    const verse = line.verses[partsOf(line)[partIndex].verseIndex];
    const verseId = `${data.book}.${verseKey(verse)}`;
    let text = verses.get(verseId);
    if (text === undefined) {
      text = loadVerseText(data, verse, translit.syllabificationOptions);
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
    if (current !== latest) { return; }
    const { leftPage, rightPage } = book;
    // Only the kri and its transliteration have accents
    const hasAccents = [leftPage, rightPage].some(
      (page) => page === 'kri' || page === 'tl');
    highlighter.show(text, target, hasAccents && !translit.boldAccents,
                     leftPage !== 'en' && rightPage !== 'en');
  });
}
