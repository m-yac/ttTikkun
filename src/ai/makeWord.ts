// ============================================================
//  Building the elements of words [GENERATED ENTIRELY BY AI]
// ============================================================

import { Text as HavarotjsText } from 'havarotjs';
import type { Word } from 'havarotjs/word';
import type { Transliteration } from '../transliteration';
import { matchWords, syllabifyAndTransliterate, type WordParts } from '../words';
import { describe } from './strongs';
import { countConsonants, divideHebrew, joinSegments, NOT_SPECIAL, segmentOf,
         withSpecialLetters, type SegmentText, type SpecialText } from './specialText';

/**
 * As `syllabifyAndTransliterate`, but for text which may be several words (as
 * the kri of a single ketiv word can be), with what separates each syllable
 * from the next in both the Hebrew and the transliteration - where the text is
 * from MAM, and `earlySilluq` is as in `SpecialText`
 */
export function syllabifyText(text: string, translit: Transliteration,
                              earlySilluq = false): TextParts {
  let cache = syllabified.get(translit);
  if (cache === undefined) {
    cache = new Map();
    syllabified.set(translit, cache);
  }
  const cacheKey = earlySilluq ? `${text} early` : text;
  let parts = cache.get(cacheKey);
  if (parts === undefined) {
    parts = syllabifyUncached(text, translit, earlySilluq);
    cache.set(cacheKey, parts);
  }
  return parts;
}

type TextParts = WordParts & { heSeps: string[] };

// Parsing is by far the slowest part of building a page, and words repeat
// often. Note that `forgetSyllabified` must be called if the options of
// `translit` ever change!
const syllabified = new WeakMap<Transliteration, Map<string, TextParts>>();

/** Forget everything cached for `translit`, for when its options change */
export function forgetSyllabified(translit: Transliteration): void {
  syllabified.delete(translit);
}

function syllabifyUncached(text: string, translit: Transliteration,
                           earlySilluq: boolean): TextParts {
  let words: Word[];
  try {
    words = new HavarotjsText(text, translit.syllabificationOptions).words
              .filter((word) => word.text.trim() !== '');
  } catch (e) {
    console.error(`Failed to syllabify: ${text}`);
    console.error(e);
    return { heSyls: [text], heSeps: [], tlSyls: [text], tlSeps: [],
             tlStressed: [false], tlParts: [[{ text, consonant: 0 }]] };
  }
  const { srcWords } = matchWords(text, words);
  const all: TextParts =
    { heSyls: [], heSeps: [], tlSyls: [], tlSeps: [], tlStressed: [],
      tlParts: [] };
  let consonants = 0;
  words.forEach((word, i) => {
    const parts = syllabifyAndTransliterate(word, srcWords[i].text, translit,
                                            { repeatsDehi: true, earlySilluq });
    if (i > 0) {
      all.heSeps.push(srcWords[i - 1].wsAfter);
      all.tlSeps.push(' ');
    }
    all.heSyls.push(...parts.heSyls);
    all.heSeps.push(...parts.heSyls.slice(1).map(() => ''));
    all.tlSyls.push(...parts.tlSyls);
    all.tlSeps.push(...parts.tlSeps);
    all.tlStressed.push(...parts.tlStressed);
    all.tlParts.push(...parts.tlParts.map((syl) => syl.map(
      ({ text, consonant }) => ({ text, consonant: consonants + consonant }))));
    consonants += countConsonants(srcWords[i].text);
  });
  return all;
}

// The most letters by which a ketiv can differ from its kri and still be
// divided into syllables
const MAX_EDITS = 2;

// The dots written over (and in one place, also under) a few words
const DOTS = '\u05C4\u05C5';

/**
 * As `divideKetiv`, but for a word which may have dots, each of which stays with
 * its letter
 */
export function syllabifyKetiv(ketiv: string, kri: TextParts): string[] | null {
  const letters = ketiv.match(new RegExp(`[^${DOTS}][${DOTS}]*`, 'g')) ?? [];
  const syls = divideKetiv(letters.map((letter) => letter[0]).join(''), kri);
  if (syls === null) { return null; }
  let i = 0;
  return syls.map(({ length }) => letters.slice(i, i += length).join(''));
}

/**
 * Divide up the letters of a ketiv word to match the syllables of its kri, or
 * return `null` if the two are too different. A letter which is only in the
 * ketiv, e.g. a mater lectionis, is put in the same syllable as the letter
 * before it.
 */
function divideKetiv(ketiv: string, { heSyls, tlSyls }: TextParts
                     ): string[] | null {
  // If the kri itself isn't divided like its transliteration, neither can we be
  if (heSyls.length !== tlSyls.length) { return null; }
  const sylLetters = heSyls.map((syl) => syl.replace(/[^א-ת]/g, ''));
  const kri = sylLetters.join('');
  if (kri === ketiv) { return sylLetters; }

  // `edits[i][j]` is the least number of letters to add, remove, or replace to
  // get from the first `i` letters of the ketiv to the first `j` of the kri
  const edits = Array.from({ length: ketiv.length + 1 }, (_, i) =>
    Array.from({ length: kri.length + 1 }, (_, j) => i === 0 ? j : i));
  for (let i = 1; i <= ketiv.length; i++) {
    for (let j = 1; j <= kri.length; j++) {
      edits[i][j] = Math.min(
        edits[i - 1][j - 1] + (ketiv[i - 1] === kri[j - 1] ? 0 : 1),
        edits[i - 1][j] + 1, edits[i][j - 1] + 1);
    }
  }
  const total = edits[ketiv.length][kri.length];
  if (total > MAX_EDITS || 2 * total > kri.length) { return null; }

  // Walk back through the edits, adding each letter of the ketiv to the
  // syllable of the letter of the kri it was matched with
  const sylOf = sylLetters.flatMap((letters, syl) => [...letters].map(() => syl));
  const syls = sylLetters.map(() => '');
  let [i, j] = [ketiv.length, kri.length];
  while (i > 0) {
    const here = edits[i][j];
    const isSame = j > 0 && ketiv[i - 1] === kri[j - 1];
    if (j > 0 && here === edits[i][j - 1] + 1) { j -= 1; continue; }
    const syl = sylOf[Math.max(0, j - 1)];
    syls[syl] = ketiv[i - 1] + syls[syl];
    if (j > 0 && here === edits[i - 1][j - 1] + (isSame ? 0 : 1)) { j -= 1; }
    i -= 1;
  }
  // Every syllable needs something to highlight
  return syls.includes('') ? null : syls;
}

export interface WordStyle {
  /** What to write between each syllable and the next */
  seps?: readonly string[];
  /** Which syllables to make bold */
  bold?: readonly boolean[];
  capitalize?: boolean;
  /** If its syllables are transliterated, which consonants each is from */
  tlParts?: WordParts['tlParts'];
  /** Its special letters and marks */
  special?: SpecialText;
  /**
   * If set, put the word in a `span.ketiv-kri`, except for this many
   * characters at its end
   */
  outsideBox?: number;
}

/**
 * Build the `span.word` with the given key (see `highlight.ts`), from either
 * its Hebrew or its transliterated syllables
 */
export function makeWord(key: string, syllables: readonly string[],
                         style: WordStyle = {}): HTMLSpanElement {
  const { seps = [], bold = [], capitalize = false, special = NOT_SPECIAL,
          tlParts, outsideBox } = style;
  const wordSpan = makeSpan('word');
  if (special.paseq) { wordSpan.classList.add('paseq'); }
  wordSpan.dataset.word = key;
  if (special.segments.length === 0) { describe(wordSpan, special.codes); }
  const box = outsideBox === undefined ? wordSpan : makeSpan('ketiv-kri');
  if (box !== wordSpan) { wordSpan.append(box); }

  let consonants = 0;
  const addSyllable = (to: HTMLElement, text: string, i: number) => {
    const sylSpan = makeSpan('syl');
    sylSpan.dataset.syl = String(i);
    const hasImplied = special.impliedMaqaf && text.endsWith('־');
    const nodes = withSpecialLetters(hasImplied ? text.slice(0, -1) : text,
                                     special.letters, consonants);
    if (hasImplied) {
      const maqaf = makeSpan('implied-maqaf');
      maqaf.append('־');
      nodes.push(maqaf);
    }
    consonants += countConsonants(text);
    if (bold[i]) {
      const b = document.createElement('b');
      b.append(...nodes);
      sylSpan.append(b);
    }
    else { sylSpan.append(...nodes); }
    to.append(sylSpan);
  };

  // The segment being added to, if this word is divided into segments
  let open: { span: HTMLSpanElement, parent: HTMLElement, index: number } | null = null;
  const segmentSpan = (parent: HTMLElement, index: number): HTMLElement => {
    if (special.segments.length === 0) { return parent; }
    if (open?.parent !== parent || open.index !== index) {
      open = { span: makeSegment(index, special.codes), parent, index };
      parent.append(open.span);
    }
    return open.span;
  };

  let before = 0;
  syllables.forEach((syllable, i) => {
    const pieces = segmentsOfSyllable(syllable, special.segments, before,
                                      tlParts?.[i]);
    before += countConsonants(syllable);
    pieces.forEach(({ text: piece, segment }, j) => {
      const isFirst = j === 0;
      const isLast = i === syllables.length - 1 && j === pieces.length - 1;
      const text = i === 0 && isFirst && capitalize ? capitalized(piece) : piece;
      if (i > 0 && isFirst && seps[i - 1]) {
        // What separates two syllables is only in a segment if both of them are
        (open?.parent === box && open.index === segment ? open.span : box)
          .append(seps[i - 1]);
      }
      const end = Math.max(0, text.length - (isLast ? outsideBox ?? 0 : 0));
      addSyllable(segmentSpan(box, segment), text.slice(0, end), i);
      if (end < text.length) {
        addSyllable(segmentSpan(wordSpan, segment), text.slice(end), i);
      }
    });
  });
  return wordSpan;
}

/**
 * Divide a syllable into the segments of its word, where `before` consonants
 * come before it, and `tlParts` is given if it's transliterated. There is always
 * at least one, even if it's empty.
 */
function segmentsOfSyllable(syllable: string, starts: readonly number[],
                            before: number,
                            tlParts?: WordParts['tlParts'][number]
                            ): SegmentText[] {
  if (starts.length === 0) { return [{ text: syllable, segment: 0 }]; }
  const pieces = tlParts === undefined
    ? divideHebrew(syllable, starts, before)
    : joinSegments(tlParts.map(({ text, consonant }) =>
        ({ text, segment: segmentOf(consonant, starts) })));
  return pieces.length > 0 ? pieces
       : [{ text: syllable, segment: segmentOf(before, starts) }];
}

/**
 * Build the `span.seg` for a segment of a word (see `highlight.ts`), given the
 * codes of all of them
 */
export function makeSegment(index: number,
                            codes: readonly string[]): HTMLSpanElement {
  const span = makeSpan('seg');
  span.dataset.seg = String(index);
  describe(span, codes.slice(index, index + 1));
  return span;
}

/**
 * Build the `span.gap` for the space before the word with the given key, or
 * for a space between two chunks of English if no key is given
 */
export function makeGap(text: string, key?: string): HTMLSpanElement {
  const gap = makeSpan('gap');
  if (key !== undefined) { gap.dataset.gap = key; }
  gap.append(text);
  return gap;
}

export function makeSpan(className: string): HTMLSpanElement {
  const span = document.createElement('span');
  span.className = className;
  return span;
}

/** Uppercase the first lowercase (unicode!) character */
function capitalized(text: string): string {
  return text.replace(/\p{Ll}/u, (c) => c.toUpperCase());
}
