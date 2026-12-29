// ==========================================================
//  Building the words of a part [GENERATED ENTIRELY BY AI]
// ==========================================================

import type { DecTrope } from '../data';
import type { OnPartArgs } from '../tikkun';
import { inDecTrope, lineType, NOT_SPECIAL, specialText, type SpecialText } from './specialText';
import { makeGap } from './makeWord';
import { piecesOf, wordKey, type Piece } from './wordKeys';

/**
 * Build each word of a part using `make`, with a space before every one except
 * the first of a fragment - and if `splitMaqaf` is false, except any after a
 * maqaf. `special.paseq` is only set for a piece which is itself a paseq. If
 * `decTrope` is given, only that set of accents is included.
 */
export function wordElements(
  { data, lineIndex, part, partIndex, wordOffset, isFirst }: OnPartArgs,
  splitMaqaf: boolean,
  make: (piece: Piece, special: SpecialText, isFirstWord: boolean) => Node | null,
  decTrope?: DecTrope
): Node[] {
  const nodes: Node[] = [];
  let needsGap = !isFirst;
  part.he.forEach((both, i) => {
    const he = decTrope === undefined ? both : inDecTrope(
      both, data.lines[lineIndex], wordOffset + i, decTrope);
    const special = specialText(data, lineIndex, wordOffset + i, part.uhb[i]);
    const key = wordKey(data.index, lineIndex, partIndex, i);
    for (const piece of piecesOf(he, key)) {
      const isWord = piece.key === key;
      const paseq =
        lineType(piece, data, lineIndex, wordOffset + i) === 'paseq';
      const word = make(piece, { ...(isWord ? special : NOT_SPECIAL), paseq },
                        isWord && i === 0);
      if (word === null) { continue; }
      if (needsGap) { nodes.push(makeGap(' ', piece.key)); }
      nodes.push(word);
      needsGap = splitMaqaf || !piece.he.endsWith('־');
    }
  });
  return nodes;
}
