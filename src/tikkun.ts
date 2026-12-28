import { type VerseRef, type Part, type LineData, type PageData } from "./data"

// ================================================
//  Adapted from `tikkun.io/src/hebrew-numeral.ts`
// ================================================

const hebrewNumeralLetters = [
  { glyph: 'א', value: 1 },
  { glyph: 'ב', value: 2 },
  { glyph: 'ג', value: 3 },
  { glyph: 'ד', value: 4 },
  { glyph: 'ה', value: 5 },
  { glyph: 'ו', value: 6 },
  { glyph: 'ז', value: 7 },
  { glyph: 'ח', value: 8 },
  { glyph: 'ט', value: 9 },
  { glyph: 'י', value: 10 },
  { glyph: 'כ', value: 20 },
  { glyph: 'ל', value: 30 },
  { glyph: 'מ', value: 40 },
  { glyph: 'נ', value: 50 },
  { glyph: 'ס', value: 60 },
  { glyph: 'ע', value: 70 },
  { glyph: 'פ', value: 80 },
  { glyph: 'צ', value: 90 },
  { glyph: 'ק', value: 100 },
  { glyph: 'ר', value: 200 },
  { glyph: 'ש', value: 300 },
  { glyph: 'ת', value: 400 },
].reverse();

export function hebrewNumeral(n: number): string {
  if (n <= 0) return '';
  if (n === 15) return 'טו';
  if (n === 16) return 'טז';

  let i = 0;
  while (n < hebrewNumeralLetters[i].value) {
    ++i;
  }

  const letter = hebrewNumeralLetters[i];

  return `${letter.glyph}${hebrewNumeral(n - letter.value)}`;
}


// =============================================
//  Adapted from `tikkun.io/src/text-filter.ts`
// =============================================

const NUN_HAFUCHA = '׆';

/** NOTE: In `tikkun.io`, this name is mistakenly swapped with `ketiv` */
export function kri(text: string): string {
  return text
    .replace('#(פ)', '')
    .replace(`(${NUN_HAFUCHA})#`, `${NUN_HAFUCHA} `)
    .replace(`#(${NUN_HAFUCHA})`, ` ${NUN_HAFUCHA}`)
    .split(' ')
    .map((maqafSeparatedWord) =>
      maqafSeparatedWord
        .split('־')
        .map((word) => {
          const parts = word.split('#');

          if (parts.length <= 1) {
            // i.e. there is no `#`, so just take the word
            return parts[0];
          }
          return parts.slice(1);
        })
        .join('־'),
    )
    .join(' ')
    .replace(/\[/g, '{')
    .replace(/\]/g, '}');
}

/** NOTE: In `tikkun.io`, this name is mistakenly swapped with `kri` */
export function ketiv(text: string): string {
  return text
    .replace('#(פ)', '')
    .replace(`(${NUN_HAFUCHA})#`, `${NUN_HAFUCHA} `)
    .replace(`#(${NUN_HAFUCHA})`, ` ${NUN_HAFUCHA}`)
    .replace(/־/g, ' ')
    .replace(/#\[.+?\]/g, ' ')
    .replace(new RegExp(`[^א-ת\\s${NUN_HAFUCHA}]`, 'g'), '')
    .replace(/\s{2,}/g, ' ');
}


// =================================================
//  Adapted from `tikkun.io/src/components/Line.ts`
// =================================================

export function expandAnnotation(text: string, cssClass: string): Node[] {
  return text.trim().split(/[{}]/g).map((part, i) => {
    // used to be delimited by `{` and `}`
    if (i % 2 === 1) {
      const span = document.createElement('span');
      span.classList.add(cssClass);
      span.append(part);
      return span;
    }
    return new Text(part);
  });
}


// ========================================================
//  Originally based on `tikkun.io/src/components/Line.ts`
// ========================================================

function buildLine(
  data: PageData, lineIndex: number,
  onLineTd: (line: LineData, lineTd: HTMLTableCellElement) => void
): HTMLTableRowElement {
  const lineTd = document.createElement('td');
  lineTd.classList.add('line');
  onLineTd(data.lines[lineIndex], lineTd);

  const lineTr = document.createElement('tr');
  lineTr.dataset.lineIndex = String(lineIndex);
  lineTr.append(lineTd);
  return lineTr;
}

// Arguments to the callback passed to `pageElement`
export interface OnPartArgs {
  data: PageData;
  lineIndex: number;
  part: Part;
  // The index of this part, and of its first word, within the line
  partIndex: number;
  wordOffset: number;
  // Whether this is the first part of its fragment
  isFirst: boolean;
  // Whether this part begins its verse
  startsVerse: boolean;
}

// A unique key for each verse, in order, so they can be quickly compared
export function verseKey({book, chapter, verse}: VerseRef): number {
  return (book * 1000 + chapter) * 1000 + verse;
}

/**
 * Build the text of a page, one line at a time.
 */
export function pageElement(
  data: PageData, onPart: (args: OnPartArgs) => Node[],
  splitVerses: boolean
): HTMLTableElement {
  const pageTable = document.createElement('table');
  data.lines.forEach((_, lineIndex) =>
    pageTable.append(buildLine(data, lineIndex, (line, lineTd) => {
      if (line.isPetucha) {
        lineTd.classList.add('is-petucha');
      }
      let partIndex = 0;
      let wordOffset = 0;
      const seenVerses = new Set<number>();
      // Add each column
      line.text.columns.forEach((column) => {
        const columnDiv = document.createElement('div');
        columnDiv.classList.add('column');
        if (line.text.format === 'columns') {
          columnDiv.classList.add('is-two-column');
        }
        // Add each fragment
        column.forEach((fragment) => {
          const fragmentSpan = document.createElement('span');
          fragmentSpan.classList.add('fragment');
          if (line.text.format === 'setuma') {
            fragmentSpan.classList.add('is-setuma');
          }
          // [LOGIC INVOLVING PARTS BELOW GENERATED ALMOST ENTIRELY BY AI]
          // Add each part - which always has a different verse than any other
          // part of the same fragment
          fragment.forEach((part, i) => {
            const verse = line.verses[part.verseIndex];
            const nodes = onPart({
              data, lineIndex, part, partIndex, wordOffset, isFirst: i === 0,
              startsVerse: verse.indexOfFirstWord === 0 &&
                           !seenVerses.has(part.verseIndex),
            });
            seenVerses.add(part.verseIndex);
            partIndex += 1;
            wordOffset += part.he.length;
            if (!splitVerses) {
              fragmentSpan.append(...nodes);
              return;
            }
            const partSpan = document.createElement('span');
            partSpan.classList.add('verse-part');
            partSpan.dataset.verse = String(verseKey(verse));
            partSpan.append(...nodes);
            fragmentSpan.append(partSpan);
          });
          columnDiv.append(fragmentSpan);
        });
        lineTd.append(columnDiv);
      });
    }))
  );
  return pageTable;
}

export type VerseNumberType = 'hindu-arabic' | 'hebrew' | 'none';

export function verseRefElement(data: PageData,
                                type: VerseNumberType): HTMLTableElement {
  const verseRefTable = document.createElement('table');
  data.lines.forEach((_, lineIndex) =>
    verseRefTable.append(buildLine(data, lineIndex, (line, lineTd) => {
        if (type === 'none') { return; }

        for (let i = 0; i < line.verses.length; i++) {
          if (line.verses[i].indexOfFirstWord !== 0) { continue; }
          const [cls, n] = line.verses[i].verse === 1
                         ? ['chapter-number', line.verses[i].chapter]
                         : ['verse-number', line.verses[i].verse];

          if (i > 0) {
            lineTd.append(new Text(' '));
          }

          const refSpan = document.createElement('span');
          refSpan.classList.add(cls);
          refSpan.dataset.verse = String(verseKey(line.verses[i]));
          refSpan.append(type === 'hebrew' ? hebrewNumeral(n) : String(n));
          lineTd.append(refSpan);
        }
    }))
  );
  return verseRefTable;
}


// ==============================================================
//  The words of a page and their keys [GENERATED ENTIRELY BY AI]
// ==============================================================

/**
 * The key of a word (or of a chunk of English), which identifies it across
 * every type of page - the same four numbers as a `WordRef` of type `'ref'`
 */
export function wordKey(page: number, line: number, part: number,
                        word: number): string {
  return `${page}.${line}.${part}.${word}`;
}

/**
 * A piece of one of the strings in `Part.he`: either the word itself, or a
 * paseq or nun hafucha written before or after it. These are kept apart since
 * they need not be in the same phrase as the word.
 */
export interface Piece {
  key: string;
  he: string;
}

export function piecesOf(he: string, key: string): Piece[] {
  const [, before, word, after] =
    /^(?:([׀׆])\s+)?(.*?)(?:\s+([׀׆]))?$/s.exec(he.trim())!;
  return [
    ...(before === undefined ? [] : [{ key: `${key}.before`, he: before }]),
    { key, he: word },
    ...(after === undefined ? [] : [{ key: `${key}.after`, he: after }]),
  ];
}

/**
 * The kri of a piece without any annotation, and if it was annotated as
 * differing from the ketiv, the punctuation which came after the annotation
 */
export function plainKri(he: string): { text: string, after?: string } {
  const [before, annotated, after] = kri(he).split(/[{}]/);
  return annotated === undefined
    ? { text: before }
    : { text: before + annotated.trim() + after, after };
}
