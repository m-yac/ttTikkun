// ===============================================================
//  Finding and enlarging big letters [GENERATED ENTIRELY BY AI]
// ===============================================================

import { bigLetters } from '../constants';
import type { PageData } from '../data';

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
