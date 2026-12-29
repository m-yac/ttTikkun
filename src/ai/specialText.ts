// =================================================================
//  Letters and marks written specially [GENERATED ENTIRELY BY AI]
// =================================================================

import type { DecTrope, LineData, PageData } from '../data';
import type { PaseqType } from '../accents';
import type { Piece } from './wordKeys';

type SpecialLetter = LineData['specialLetters'][number];

/** Everything about how a word is written which isn't in its text */
export interface SpecialText {
  /**
   * The index of the consonant each of its segments but the first starts at
   * (see `LineData.segments`)
   */
  segments: readonly number[];
  /** What to say about each of its segments (see `Part.uhb`) */
  codes: readonly string[];
  /** Its big, small, and raised letters */
  letters: readonly SpecialLetter[];
  /** Whether the maqaf at its end is only implied */
  impliedMaqaf: boolean;
  /** Whether the vertical line after it is a paseq, not part of a legarmeh */
  paseq: boolean;
  /** Whether its silluq, and so its stress, is the first of its two metegs */
  earlySilluq: boolean;
}

export const NOT_SPECIAL: SpecialText =
  { segments: [], codes: [], letters: [], impliedMaqaf: false, paseq: false, earlySilluq: false };

// A Hebrew letter together with any marks (niqqud, taamim, ...) attached to it
// - note that this excludes the Hebrew punctuation in the same unicode block
// (maqaf, paseq, sof pasuq, and nun hafucha)
const CONSONANT =
  /([\u05D0-\u05EA][\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]*)/;

export function countConsonants(text: string): number {
  return text.match(/[\u05D0-\u05EA]/g)?.length ?? 0;
}

/** Part of the text of a word, and the index of the segment it is in */
export interface SegmentText { text: string; segment: number }

/** The index of the segment which the given consonant of a word is in */
export function segmentOf(consonant: number, starts: readonly number[]): number {
  return starts.filter((start) => start <= consonant).length;
}

/**
 * Divide some Hebrew text of a word into its segments, where `before`
 * consonants of the word come before `text`
 */
export function divideHebrew(text: string, starts: readonly number[],
                             before = 0): SegmentText[] {
  // Since `CONSONANT` is a capture group, every odd element is a consonant.
  // Anything else is kept with the consonant before it.
  return joinSegments(text.split(CONSONANT).map((part, i) => ({
    text: part,
    segment: segmentOf(Math.max(0, before + Math.ceil(i / 2) - 1), starts),
  })));
}

/** Join any consecutive pieces of text which are in the same segment */
export function joinSegments(pieces: readonly SegmentText[]): SegmentText[] {
  const joined: SegmentText[] = [];
  for (const { text, segment } of pieces) {
    if (text === '') { continue; }
    const last = joined.at(-1);
    if (last?.segment === segment) { last.text += text; }
    else { joined.push({ text, segment }); }
  }
  return joined;
}

/** What is special about a word, given its index in its line, and its codes */
export function specialText(data: PageData, lineIndex: number, word: number,
                            codes: readonly string[]): SpecialText {
  const { segments, specialLetters, specialMarks } = data.lines[lineIndex];
  const hasMark = (type: string) => specialMarks.some(
    (entry) => entry.word === word && entry.type === type);
  return {
    segments: segments.find((entry) => entry.word === word)?.starts ?? [],
    codes,
    letters: specialLetters.filter((entry) => entry.word === word),
    impliedMaqaf: hasMark('implied-maqaf'),
    paseq: hasMark('paseq'),
    earlySilluq: hasMark('early-silluq'),
  };
}

/**
 * A string of `Part.he` with only the given set of accents, if it has two, given
 * its index in its line
 */
export function inDecTrope(he: string, line: LineData, word: number,
                           decTrope: DecTrope): string {
  return line.decTrope.find((entry) => entry.word === word)
           ?.[decTrope] ?? he;
}

/**
 * If a piece of a word is a vertical line, which type it is, given the word's
 * index in its line - one before the word is listed as being after the previous
 * one, and one which isn't listed is part of a (usual) legarmeh
 */
export function lineType(piece: Piece, data: PageData, lineIndex: number,
                         word: number): PaseqType | undefined {
  if (piece.he !== '׀') { return undefined; }
  const index = piece.key.endsWith('.before') ? word - 1 : word;
  for (const mark of data.lines[lineIndex].specialMarks) {
    if (mark.word === index &&
        (mark.type === 'paseq' || mark.type === 'remote-legarmeh')) {
      return mark.type;
    }
  }
  return 'legarmeh';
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
