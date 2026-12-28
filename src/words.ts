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
