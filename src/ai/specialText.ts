// =================================================================
//  Letters and marks written specially [GENERATED ENTIRELY BY AI]
// =================================================================

import type { LineData, PageData } from '../data';

type SpecialLetter = LineData['specialLetters'][number];

/** Everything about how a word is written which isn't in its text */
export interface SpecialText {
  /** Its big, small, and raised letters */
  letters: readonly SpecialLetter[];
  /** Whether the maqaf at its end is only implied */
  impliedMaqaf: boolean;
  /** Whether the vertical line after it is a paseq, not part of a legarmeh */
  paseq: boolean;
}

export const NOT_SPECIAL: SpecialText =
  { letters: [], impliedMaqaf: false, paseq: false };

// A Hebrew letter together with any marks (niqqud, taamim, ...) attached to it
// - note that this excludes the Hebrew punctuation in the same unicode block
// (maqaf, paseq, sof pasuq, and nun hafucha)
const CONSONANT =
  /([\u05D0-\u05EA][\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]*)/;

export function countConsonants(text: string): number {
  return text.match(/[\u05D0-\u05EA]/g)?.length ?? 0;
}

/** What is special about a word, given its index in its line */
export function specialText(data: PageData, lineIndex: number,
                            word: number): SpecialText {
  const { specialLetters, specialMarks } = data.lines[lineIndex];
  const hasMark = (type: string) => specialMarks.some(
    (entry) => entry.word === word && entry.type === type);
  return {
    letters: specialLetters.filter((entry) => entry.word === word),
    impliedMaqaf: hasMark('implied-maqaf'),
    paseq: hasMark('paseq'),
  };
}

/**
 * Wrap each of the given special letters in `text` in a span with the class
 * `big`, `small`, or `raised`, where `before` consonants of the word come before
 * `text`
 */
export function withSpecialLetters(text: string,
                                   letters: readonly SpecialLetter[],
                                   before = 0): (string | Node)[] {
  if (letters.length === 0) { return [text]; }
  // Since `CONSONANT` is a capture group, every odd element is a consonant
  return text.split(CONSONANT).map((part, i) => {
    const letter = i % 2 === 0 ? undefined : letters.find(
      ({ consonant }) => consonant === before + (i - 1) / 2);
    if (letter === undefined) { return part; }
    const span = document.createElement('span');
    span.classList.add(letter.type);
    span.append(part);
    return span;
  });
}
