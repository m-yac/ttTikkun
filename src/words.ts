import type { TaamimName } from 'havarotjs/utils/charMap';
import type { Consonant } from 'havarotjs/syllablePart';
import type { Syllable } from 'havarotjs/syllable';
import type { Word } from 'havarotjs/word';
import type { Transliteration } from './transliteration';

// ===================================
//  Forming words and transliterating
// ===================================

export interface WordParts {
  heSyls: string[];
  tlSyls: string[];
  tlSeps: string[];
  tlStressed: boolean[];
  // [GENERATED ENTIRELY BY AI] Each of `tlSyls`, divided up by which consonant
  // of the word each part of it comes from
  tlParts: TlPart[][];
}

// Part of a transliterated syllable, and the index of the consonant it is from,
// where a vowel or mark is from the consonant it's written on
export interface TlPart { text: string; consonant: number }

export function syllabifyAndTransliterate(
  word: Word, src: string, translit: Transliteration,
  hints: StressHints = {}
): WordParts {

  // First, try to transliterate syllable-by-syllable
  try {
    const [heSyls, tlSyls]: [string[], string[]] = [[], []];
    for (const syl of word.syllables) {
      heSyls.push(syl.text);
      tlSyls.push(syl.apply(translit));
    }
    const tlSeps = translit.syllableSeparators(tlSyls);
    const heStress = stressedSyllable(word, hints);
    // In the transliteration, we don't display stress on the
    // final syllable, since it's so common
    const tlStressed = heSyls.map((_, i) => i === heStress &&
                                            i < heSyls.length - 1);
    return { heSyls: matchSyls(src, heSyls), tlSyls, tlSeps, tlStressed,
             tlParts: transliteratedParts(word, tlSyls, translit) };
  } catch (e) {
    console.error(
      `Failed to transliterate by syllable: ${word.text}`)
    console.error(e);
  }

  // If that failed, try to transliterate the entire word as one unit
  try {
    const tl = word.apply(translit);
    return { heSyls: [src], tlSyls: [tl], tlSeps: [], tlStressed: [false],
             tlParts: [[{ text: tl, consonant: 0 }]] };
  } catch (e) {
    console.error(
      `Failed to transliterate: ${word.text}`)
    console.error(e);
  }

  // If that still failed, just pass along the word without transliterating
  return { heSyls: [src], tlSyls: [word.text],
           tlSeps: [], tlStressed: [false],
           tlParts: [[{ text: word.text, consonant: 0 }]] };
}

// [THIS FUNCTION GENERATED ENTIRELY BY AI]
// Divide up the transliteration of each syllable by consonant. Any which isn't
// just the transliteration of each of its parts in order is left whole, as if
// it was all from its first consonant.
function transliteratedParts(word: Word, tlSyls: readonly string[],
                             translit: Transliteration): TlPart[][] {
  const count = (text: string) => text.match(/[א-ת]/g)?.length ?? 0;
  let before = 0;
  return word.syllables.map((syl, i) => {
    const first = before;
    before += count(syl.text);
    if (syl.hasDivineName) {
      return divineNameParts(syl, tlSyls[i], first, translit);
    }
    let seen = first;
    const parts = syl.parts.map((part): TlPart => {
      // A doubled consonant is also a part of the syllable before it, but isn't
      // written there
      if (part.kind !== 'consonant' || !(part as Consonant).fromGemination) {
        seen += count(part.text);
      }
      return { text: part.apply(translit), consonant: Math.max(first, seen - 1) };
    });
    const isWhole = seen !== before ||
                    parts.map(({ text }) => text).join('') !== tlSyls[i];
    return isWhole ? [{ text: tlSyls[i], consonant: first }] : parts;
  });
}

// [THIS FUNCTION GENERATED ENTIRELY BY AI]
// As `transliteratedParts`, but for a syllable read as the divine name, where
// `first` consonants of the word come before it. What is transliterated is how
// the name is read, whose consonants aren't those which are written, so all of
// it is from the first consonant of the name. Any prefix is still kept apart.
function divineNameParts(syl: Syllable, tlSyl: string, first: number,
                         translit: Transliteration): TlPart[] {
  const count = (text: string) => text.match(/[א-ת]/g)?.length ?? 0;
  // The name itself is always written with four consonants
  const name = first + count(syl.text) - 4;
  let [seen, tl] = [first, ''];
  const parts: TlPart[] = [];
  for (const read of syl.replaceDivineName(translit.divineName)) {
    const next = translit.onSyllable(tl, read);
    const separator = next.slice(tl.length, next.length -
                                            read.apply(translit).length);
    if (separator !== '') {
      parts.push({ text: separator, consonant: Math.min(name, seen) });
    }
    for (const part of read.parts) {
      if (part.kind !== 'consonant' || !(part as Consonant).fromGemination) {
        seen += count(part.text);
      }
      parts.push({ text: part.apply(translit),
                   consonant: Math.min(name, Math.max(first, seen - 1)) });
    }
    tl = next;
  }
  return parts.map(({ text }) => text).join('') === tlSyl
    ? parts : [{ text: tlSyl, consonant: first }];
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


// ============================================
//  Determining syllable stress based on hints
//  [THIS SECTION GENERATED ENTIRELY BY AI]
// ============================================

// What is known about where the stress of a word is, besides its text
export interface StressHints {
  // Whether any dehi which isn't on the stressed syllable of its word is
  // repeated there, as in MAM
  repeatsDehi?: boolean;
  // Whether the first of two metegs is the word's silluq, instead of the last
  earlySilluq?: boolean;
}

// Get the index of the stressed syllable of a word, or -1 if there is none. This
// is the final syllable havarotjs says is accented, except for some cases it
// gets wrong, where an accent isn't (or isn't only) on the stressed syllable.
function stressedSyllable(word: Word, hints: StressHints): number {
  const { syllables } = word;
  const withTaam = (taam: TaamimName): number[] => syllables.flatMap(
    (syl, i) => syl.taamimNames.includes(taam) ? [i] : []);

  if (hints.earlySilluq) {
    return syllables.findIndex((syl) => syl.text.includes('\u05BD'));
  }
  // A dehi is always written at the start of a word, and a tsinnor at the end,
  // but if one is repeated then the other is on the stressed syllable
  const dehis = withTaam('DEHI');
  if (dehis.length > (hints.repeatsDehi ? 0 : 1)) {
    return dehis[dehis.length - 1];
  }
  const tsinnors = withTaam('ZINOR');
  if (tsinnors.length > 1) {
    return tsinnors[0];
  }
  // An ole or geresh muqdam isn't what marks the stress if the word has another
  // accent, even if that is on the same syllable, or an earlier one
  if (withTaam('OLE').length > 0 || withTaam('GERESH_MUQDAM').length > 0) {
    const others = syllables.map((syl) => syl.taamimNames.some(
      (taam) => !['OLE', 'GERESH_MUQDAM', 'ZARQA' /* i.e. a tsinnorit */]
                  .includes(taam)));
    if (others.includes(true)) {
      return others.lastIndexOf(true);
    }
  }
  return syllables.map((syl) => syl.isAccented).lastIndexOf(true);
}
