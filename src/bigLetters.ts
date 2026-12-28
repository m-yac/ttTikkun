import { type Book, type PageData } from "./data";

// Source: https://www.sofer.co.uk/large-letters
// Note that except for the ן of משפטן of Num 27:5, which Sefaria includes,
// excluded here were any which the above source lists as being in dispute or
// which otherwise only "may" or "could be" present 
const bigLetters: 
  Record<Book,
  Record<number, // page index
  Record<number, // line index
  { word: number, consonant: number }[]>>>
= {
  torah: {
    1:   { 0:  [{ word: 0, consonant: 0 }] },  // ב of בראשית of Gen 1:1
    101: { 33: [{ word: 1, consonant: 0 }] },  // נ of נצר of Ex 34:7
    102: { 5:  [{ word: 6, consonant: 2 }] },  // ר of אחר of Ex 34:14
    124: { 22: [{ word: 7, consonant: 2 }] },  // ו of גחון of Lev 11:42
    126: { 27: [{ word: 5, consonant: 3 }] },  // ג of והתגלח of Lev 13:33
    169: { 37: [{ word: 1, consonant: 0 }] },  // י of יגדל of Num 14:17
    188: { 9:  [{ word: 7, consonant: 4 }] },  // ן of משפטן of Num 27:5
    210: { 5:  [{ word: 0, consonant: 2 },     // ע of שמע of Deut 6:4
                { word: 5, consonant: 2 }] },  // ד of אחד of Deut 6:4
    239: { 12: [{ word: 4, consonant: 3 }] },  // ל of וישלכם of Deut 29:27
    242: { 14: [{ word: 0, consonant: 0 }] },  // ה of הליהוה of Deut 32:6
  },
  esther: {},
};

// =======================================================
//  [THE REMAINDER OF THIS FILE GENERATED ENTIRELY BY AI]
// =======================================================

// A Hebrew letter together with any marks (niqqud, taamim, ...) attached to it
// - note that this excludes the Hebrew punctuation in the same unicode block
// (maqaf, paseq, sof pasuq, and nun hafucha)
const CONSONANT =
  /([\u05D0-\u05EA][\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]*)/;

export function countConsonants(text: string): number {
  return text.match(/[\u05D0-\u05EA]/g)?.length ?? 0;
}

/**
 * The indices of the big consonants in a word, given its index in its line
 */
export function bigConsonants(data: PageData, lineIndex: number,
                              word: number): number[] {
  return (bigLetters[data.book][data.index]?.[lineIndex] ?? [])
           .filter((entry) => entry.word === word)
           .map((entry) => entry.consonant);
}

/**
 * Wrap in a `span.big` every consonant of `text` whose index is in `big`,
 * where `before` consonants of the word come before `text`
 */
export function withBigLetters(text: string, big: readonly number[],
                               before = 0): (string | Node)[] {
  if (big.length === 0) { return [text]; }
  // Since `CONSONANT` is a capture group, every odd element is a consonant
  return text.split(CONSONANT).map((part, i) => {
    if (i % 2 === 0 || !big.includes(before + (i - 1) / 2)) { return part; }
    const span = document.createElement('span');
    span.classList.add('big');
    span.append(part);
    return span;
  });
}
