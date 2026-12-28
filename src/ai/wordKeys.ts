// ================================================================
//  The words of a page and their keys [GENERATED ENTIRELY BY AI]
// ================================================================

import { kri } from '../tikkun';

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
