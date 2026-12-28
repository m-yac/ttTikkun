import { Text as HavarotjsText } from 'havarotjs';
import type { Word } from 'havarotjs/word';
import { withBigLetters, countConsonants } from './bigLetters';
import type { Transliteration } from './transliteration';

// ===================================
//  Forming words and transliterating
// ===================================

export interface WordParts {
  heSyls: string[];
  tlSyls: string[];
  tlSeps: string[];
  tlStressed: boolean[];
}

export function syllabifyAndTransliterate(
  word: Word, src: string, translit: Transliteration
): WordParts {

  // First, try to transliterate syllable-by-syllable
  try {
    const [heSyls, tlSyls]: [string[], string[]] = [[], []];
    for (const syl of word.syllables) {
      heSyls.push(syl.text);
      tlSyls.push(syl.apply(translit));
    }
    const tlSeps = translit.syllableSeparators(tlSyls);
    // The stressed syllable is the final accented syllable
    const heStress = word.syllables.map((syl) => syl.isAccented)
                                   .lastIndexOf(true);
    // In the transliteration, we don't display stress on the
    // final syllable, since it's so common
    const tlStressed = heSyls.map((_, i) => i === heStress &&
                                            i < heSyls.length - 1);
    return { heSyls: matchSyls(src, heSyls), tlSyls, tlSeps, tlStressed };
  } catch (e) {
    console.error(
      `Failed to transliterate by syllable: ${word.text}`)
    console.error(e);
  }

  // If that failed, try to transliterate the entire word as one unit
  try {
    return { heSyls: [src], tlSyls: [word.apply(translit)],
             tlSeps: [], tlStressed: [false] };
  } catch (e) {
    console.error(
      `Failed to transliterate: ${word.text}`)
    console.error(e);
  }

  // If that still failed, just pass along the word without transliterating
  return { heSyls: [src], tlSyls: [word.text],
           tlSeps: [], tlStressed: [false] };
}

// Divide up a source string into syllables to match the way the given
// syllables are divided, since the two strings will usually, but in theory
// may not always, match
function matchSyls(src: string, syls: readonly string[]): string[] {
  const sylsLength = syls.reduce((n, part) => n + part.length, 0);
  if (sylsLength !== src.length) {
    return [src];
  }
  let pos = 0;
  return syls.map((part) => {
    pos += part.length;
    return src.slice(pos - part.length, pos);
  });
}

interface SrcWord { text: string; wsAfter: string }

// Divide up a source string into words to match the way the given words are
// divided - the two will likely not match up due to whitespace before,
// between, and after each word
export function matchWords(src: string, words: readonly Word[]): {
  wsStart: string; srcWords: SrcWord[]; wsEnd: string
} {
  let pos = 0;
  const whitespace = (): string => {
    const start = pos;
    while (pos < src.length && /\s/.test(src[pos])) {
      pos += 1;
    }
    return src.slice(start, pos);
  };

  const lead = whitespace();
  const pieces = words.map((word) => {
    // A word of the parse is as long as the word it was made from, unless the
    // two have somehow fallen out of step, in which case take the run of
    // non-whitespace written here and continue
    let len = word.text.length;
    if (/\s/.test(src.slice(pos, pos + len))) {
      len = (/^\S*/.exec(src.slice(pos)) ?? [''])[0].length;
    }
    pos += len;
    return { text: src.slice(pos - len, pos), wsAfter: whitespace() };
  });
  return { wsStart: lead, srcWords: pieces, wsEnd: src.slice(pos) };
}


// ===========================================================
//  Building the elements of words [GENERATED ENTIRELY BY AI]
// ===========================================================

/**
 * As `syllabifyAndTransliterate`, but for text which may be several words (as
 * the kri of a single ketiv word can be), with what separates each syllable
 * from the next in both the Hebrew and the transliteration
 */
export function syllabifyText(text: string,
                              translit: Transliteration): TextParts {
  let cache = syllabified.get(translit);
  if (cache === undefined) {
    cache = new Map();
    syllabified.set(translit, cache);
  }
  let parts = cache.get(text);
  if (parts === undefined) {
    parts = syllabifyUncached(text, translit);
    cache.set(text, parts);
  }
  return parts;
}

type TextParts = WordParts & { heSeps: string[] };

// Parsing is by far the slowest part of building a page, and words repeat
// often. Note that this assumes the options of `translit` won't change!
const syllabified = new WeakMap<Transliteration, Map<string, TextParts>>();

function syllabifyUncached(text: string,
                           translit: Transliteration): TextParts {
  let words: Word[];
  try {
    words = new HavarotjsText(text, translit.syllabificationOptions).words
              .filter((word) => word.text.trim() !== '');
  } catch (e) {
    console.error(`Failed to syllabify: ${text}`);
    console.error(e);
    return { heSyls: [text], heSeps: [], tlSyls: [text], tlSeps: [],
             tlStressed: [false] };
  }
  const { srcWords } = matchWords(text, words);
  const all: TextParts =
    { heSyls: [], heSeps: [], tlSyls: [], tlSeps: [], tlStressed: [] };
  words.forEach((word, i) => {
    const parts = syllabifyAndTransliterate(word, srcWords[i].text, translit);
    if (i > 0) {
      all.heSeps.push(srcWords[i - 1].wsAfter);
      all.tlSeps.push(' ');
    }
    all.heSyls.push(...parts.heSyls);
    all.heSeps.push(...parts.heSyls.slice(1).map(() => ''));
    all.tlSyls.push(...parts.tlSyls);
    all.tlSeps.push(...parts.tlSeps);
    all.tlStressed.push(...parts.tlStressed);
  });
  return all;
}

// The most letters by which a ketiv can differ from its kri and still be
// divided into syllables
const MAX_EDITS = 2;

/**
 * Divide up the letters of a ketiv word to match the syllables of its kri, or
 * return `null` if the two are too different. A letter which is only in the
 * ketiv, e.g. a mater lectionis, is put in the same syllable as the letter
 * before it.
 */
export function syllabifyKetiv(ketiv: string, { heSyls, tlSyls }: TextParts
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
  /** The indices of the word's big consonants (see `bigLetters.ts`) */
  big?: readonly number[];
  /**
   * If set, put the word in a `span.ketiv-kri`, except for this many
   * characters at its end
   */
  outsideBox?: number;
}

/** Build the `span.word` with the given key (see `highlight.ts`) */
export function makeWord(key: string, syllables: readonly string[],
                         style: WordStyle = {}): HTMLSpanElement {
  const { seps = [], bold = [], capitalize = false, big = [],
          outsideBox } = style;
  const wordSpan = makeSpan('word');
  wordSpan.dataset.word = key;
  const box = outsideBox === undefined ? wordSpan : makeSpan('ketiv-kri');
  if (box !== wordSpan) { wordSpan.append(box); }

  let consonants = 0;
  const addSyllable = (to: HTMLElement, text: string, i: number) => {
    const sylSpan = makeSpan('syl');
    sylSpan.dataset.syl = String(i);
    const nodes = withBigLetters(text, big, consonants);
    consonants += countConsonants(text);
    if (bold[i]) {
      const b = document.createElement('b');
      b.append(...nodes);
      sylSpan.append(b);
    }
    else { sylSpan.append(...nodes); }
    to.append(sylSpan);
  };

  syllables.forEach((syllable, i) => {
    const text = i === 0 && capitalize ? capitalized(syllable) : syllable;
    if (i > 0 && seps[i - 1]) { box.append(seps[i - 1]); }
    const end = text.length -
                (i === syllables.length - 1 ? outsideBox ?? 0 : 0);
    addSyllable(box, text.slice(0, end), i);
    if (end < text.length) { addSyllable(wordSpan, text.slice(end), i); }
  });
  return wordSpan;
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
