// ==========================================================
//  Building the words of a part [GENERATED ENTIRELY BY AI]
// ==========================================================

import type { OnPartArgs } from '../tikkun';
import { bigConsonants } from './bigLetters';
import { makeGap } from './makeWord';
import { piecesOf, wordKey, type Piece } from './wordKeys';

/**
 * Build each word of a part using `make`, with a space before every one except
 * the first of a fragment - and if `splitMaqaf` is false, except any after a
 * maqaf. `big` is the indices of the word's big consonants.
 */
export function wordElements(
  { data, lineIndex, part, partIndex, wordOffset, isFirst }: OnPartArgs,
  splitMaqaf: boolean,
  make: (piece: Piece, big: number[], isFirstWord: boolean) => Node | null
): Node[] {
  const nodes: Node[] = [];
  let needsGap = !isFirst;
  part.he.forEach((he, i) => {
    const big = bigConsonants(data, lineIndex, wordOffset + i);
    const key = wordKey(data.index, lineIndex, partIndex, i);
    for (const piece of piecesOf(he, key)) {
      const isWord = piece.key === key;
      const word = make(piece, isWord ? big : [], isWord && i === 0);
      if (word === null) { continue; }
      if (needsGap) { nodes.push(makeGap(' ', piece.key)); }
      nodes.push(word);
      needsGap = splitMaqaf || !piece.he.endsWith('־');
    }
  });
  return nodes;
}
