// ==================================================
//  Highlighting on hover [GENERATED ENTIRELY BY AI]
// ==================================================

import { groupsOf, highlightColors, type Colors, type Grouping,
         type Hovered } from '../accents';
import { highlightingOpts } from '../constants';

// This works on any element whose text is marked up as follows, where each
// key names a word of some `HighlightText`:
// - `span.word[data-word=key]` for each word, containing a
//   `span.syl[data-syl=index]` for each of its syllables, if it has any. If the
//   word is divided into segments which are translated separately, these are in
//   a `span.seg[data-seg=index]` for each segment, where a syllable which is in
//   more than one segment has a `span.syl` in each.
// - `span.gap[data-gap=key]` for the space before the word with that key
// - `span.chunk[data-chunk=key]` for each chunk of English, with a `span.gap`
//   for any space between two chunks

/** A word, by its key, or if `segment` is given, only that segment of it */
export interface WordPart { key: string, segment?: number }

/** Whether two parts of words have anything in common */
function overlaps(a: WordPart, b: WordPart): boolean {
  return a.key === b.key && (a.segment === undefined ||
    b.segment === undefined || a.segment === b.segment);
}

/** Some text which can be highlighted */
export interface HighlightText {
  grouping: Grouping;
  /**
   * The key of each word of `grouping` - where consecutive words may share a
   * key, in which case the last of them determines how they are highlighted
   */
  keys: readonly string[];
  /** What each chunk of English translates, by its own key */
  chunks?: ReadonlyMap<string, readonly WordPart[]>;
}

/**
 * Something which can be hovered, and which of its syllables and segments is,
 * if any
 */
type HoverTarget =
  | { on: 'word', key: string, syl?: string, segment?: number }
  | { on: 'gap' | 'chunk', key: string }
  // The space between two chunks
  | { on: 'chunkGap', key: string, nextKey: string };

/**
 * Call `show` whenever something within `root` is hovered or tapped, or with
 * `null` when nothing is
 */
export function onHover(root: HTMLElement,
                        show: (target: HoverTarget | null) => void): void {
  const showAt = (e: Event) => {
    const el = e.target as HTMLElement;
    const within = el.closest<HTMLElement>('.word, .gap, .chunk');
    const { word, gap, chunk } = within?.dataset ?? {};
    const [prev, next] =
      [within?.previousElementSibling, within?.nextElementSibling]
        .map((sibling) => (sibling as HTMLElement | null)?.dataset.chunk);
    const syl = el.closest<HTMLElement>('.syl')?.dataset.syl;
    const seg = el.closest<HTMLElement>('.seg')?.dataset.seg;
    const segment = seg === undefined ? undefined : Number(seg);
    show(word  !== undefined ? { on: 'word', key: word, syl, segment }
       : gap   !== undefined ? { on: 'gap', key: gap }
       : chunk !== undefined ? { on: 'chunk', key: chunk }
       : prev  !== undefined && next !== undefined
           ? { on: 'chunkGap', key: prev, nextKey: next }
       : null);
  };
  root.addEventListener('mouseover', showAt);
  root.addEventListener('mouseleave', () => show(null));
  root.addEventListener('touchstart', showAt, { passive: true });
  // A tap anywhere else clears the highlighting
  document.addEventListener('touchstart', (e) => {
    if (!root.contains(e.target as Node)) { show(null); }
  }, { passive: true });
}

/**
 * Everything coloring a word, from outer to inner. Two words are inside the
 * same highlighted group only if they share the very same `Colors` object.
 */
type Layers = readonly Colors[];

/** The layers which two neighbors, and so the gap between them, share */
function shared(a: Layers = [], b: Layers = []): Layers {
  const end = a.findIndex((layer, i) => layer !== b[i]);
  return end === -1 ? a : a.slice(0, end);
}

/** The innermost value set by any of the given layers */
function innermost(layers: Layers, prop: keyof Colors): string | undefined {
  return layers.findLast((layer) => layer[prop] !== undefined)?.[prop];
}

/**
 * A gap which is in exactly the groups that two words share, or `null` if they
 * share none - used for the space between two chunks of English, since the
 * words they translate need not be next to each other
 */
function gapSharedBy(grouping: Grouping, a: number, b: number): Hovered | null {
  const [first, last] = a < b ? [a, b] : [b, a];
  const outer = new Set(groupsOf(grouping, last).map(({ id }) => id));
  const groups = groupsOf(grouping, first);
  const inner = groups.find(({ id }) => !outer.has(id));
  if (inner === groups[0]) { return null; }
  // The gap after the outermost group containing only the first word - or if
  // both are in the same phrase, any gap between them
  return { on: 'gap', after: inner?.end ?? first };
}

/**
 * The index of the word which determines the groups a chunk of English is in:
 * the last it translates. This can't depend on what is hovered, since a chunk
 * can translate words in different phrases (e.g. an object marker and its
 * object), and would then seem to move between them.
 */
function chunkIndex({ keys, chunks }: HighlightText, key?: string): number {
  const words = key === undefined ? [] : chunks?.get(key) ?? [];
  return Math.max(-1, ...words.map((word) => keys.lastIndexOf(word.key)));
}

/**
 * The segments of a word's element which are among the given parts, or the whole
 * element if all of it is (or if it isn't divided into segments)
 */
function hoveredSegments(el: HTMLElement,
                         parts: readonly WordPart[]): HTMLElement[] {
  const ofWord = parts.filter(({ key }) => key === el.dataset.word);
  const segments = [...el.querySelectorAll<HTMLElement>('.seg')];
  if (segments.length === 0 ||
      ofWord.some(({ segment }) => segment === undefined)) { return [el]; }
  return segments.filter((seg) =>
    ofWord.some(({ segment }) => String(segment) === seg.dataset.seg));
}

export class Highlighter {
  private lit: HTMLElement[] = [];

  constructor(private readonly root: HTMLElement) {}

  clear(): void {
    this.root.style.color = '';
    for (const el of this.lit) {
      el.classList.remove('lit', 'leftmost', 'rightmost');
      el.style.color = '';
      el.style.removeProperty('--fill');
      el.style.removeProperty('--left');
      el.style.removeProperty('--right');
    }
    this.lit = [];
  }

  /**
   * Highlight whatever should be when `target` is hovered - where `accents` is
   * as in `highlightColors`, and `bySyllable` is whether to color the text of
   * only the hovered syllable instead of the whole word - which is ignored if
   * the word isn't divided into syllables everywhere it is shown. Otherwise, if
   * the word is divided into segments, only the hovered segment and its English
   * are colored.
   */
  show(text: HighlightText, target: HoverTarget, accents: boolean,
       bySyllable: boolean): void {
    this.clear();
    const { grouping, keys, chunks } = text;

    const hoveredParts: readonly WordPart[] =
        target.on === 'word' ? [{ key: target.key,
                                  segment: bySyllable ? undefined
                                                      : target.segment }]
      : target.on === 'chunk' ? chunks?.get(target.key) ?? []
      : [];
    const hovered = keys.flatMap((key, i) =>
      hoveredParts.some((part) => part.key === key) ? [i] : []);
    const at = this.hoveredAt(text, target);
    if (at === null) { return; }
    const colors = highlightColors(highlightingOpts, grouping, at, accents);
    if (colors === null) { return; }

    // The groups each word is in, and separately, the word's own block
    const groups: Colors[][] = keys.map(() => []);
    const blocks: Colors[][] = keys.map(() => []);
    for (const group of colors.groups) {
      const { start, end } = grouping.groups[group.id];
      for (let i = start; i <= end; i++) { groups[i].push(group); }
    }
    for (const { indices, ...color } of colors.words) {
      const isHovered = at.on === 'word' && indices.includes(at.index);
      // A chunk of English can translate more words than the one in `at`
      const all = isHovered ? [...new Set([...indices, ...hovered])] : indices;
      let block = color;
      for (const i of all) {
        // Give each word its own block, unless it shares its accent with the
        // last or they are all hovered together
        if (!isHovered && grouping.boundaries[i - 1]?.loc !== 'sameAccent') {
          block = { ...color };
        }
        blocks[i].push(block);
      }
    }

    this.root.style.color = colors.defaultText ?? '';
    // Without accents, a word's block is only for what is hovered, so if that
    // isn't the whole word, then only those segments of it are given the block
    const inPart = new Set(accents ? [] : keys.flatMap((key, i) =>
      hovered.includes(i) && hoveredParts.every((part) =>
        part.key !== key || part.segment !== undefined) ? [i] : []));
    this.paintWords(keys, groups.map((layers, i) =>
      inPart.has(i) ? layers : [...layers, ...blocks[i]]));
    this.paintSegments(keys, groups, blocks, inPart, hoveredParts);
    if (chunks !== undefined) {
      this.paintChunks(text, groups, blocks, hovered, inPart, hoveredParts);
    }
    // Without accents, the background of a hovered word already sets it apart,
    // but with them it is the same color as the rest of its phrase
    if (accents || bySyllable) {
      this.colorText(target, hoveredParts, chunks, bySyllable);
    }
  }

  /** The place in `grouping` which is hovered when `target` is, if any */
  private hoveredAt(text: HighlightText, target: HoverTarget): Hovered | null {
    const { grouping, keys } = text;
    if (target.on === 'gap') {
      const next = keys.indexOf(target.key);
      return next === -1 ? null : { on: 'gap', after: next - 1 };
    }
    if (target.on === 'chunkGap') {
      const prev = chunkIndex(text, target.key);
      const next = chunkIndex(text, target.nextKey);
      return prev === -1 || next === -1 ? null
                                        : gapSharedBy(grouping, prev, next);
    }
    const index = target.on === 'chunk' ? chunkIndex(text, target.key)
                                        : keys.lastIndexOf(target.key);
    return index === -1 ? null : { on: 'word', index };
  }

  /** Color the text of whatever is hovered, and whatever corresponds to it */
  private colorText(target: HoverTarget, hoveredParts: readonly WordPart[],
                    chunks: HighlightText['chunks'],
                    bySyllable: boolean): void {
    const all = this.root.querySelectorAll<HTMLElement>('.word, .chunk');
    const hovered = [...all].filter((el) => {
      const { word, chunk } = el.dataset;
      return word !== undefined
        ? hoveredParts.some(({ key }) => key === word)
        : chunks?.get(chunk!)?.some((part) =>
            hoveredParts.some((other) => overlaps(part, other)));
    });
    // Ignore any element which isn't displayed, i.e. has no `offsetParent`
    const isWhole = !bySyllable || hovered.some((el) =>
      el.querySelector('.syl') === null && el.offsetParent !== null);
    const hoveredSyl = target.on === 'word' ? target.syl : undefined;
    const colored = isWhole
                  ? hovered.flatMap((el) => hoveredSegments(el, hoveredParts))
                  : hovered.flatMap((el) =>
      [...el.querySelectorAll<HTMLElement>('.syl')]
        .filter((syl) => syl.dataset.syl === hoveredSyl));
    for (const el of colored) {
      el.style.color = highlightingOpts.syllableColor;
      this.lit.push(el);
    }
  }

  /** Paint only the hovered segments of each of the given words */
  private paintSegments(keys: readonly string[], groups: readonly Layers[],
                        blocks: readonly Layers[], words: ReadonlySet<number>,
                        hoveredParts: readonly WordPart[]): void {
    if (words.size === 0) { return; }
    for (const el of this.root.querySelectorAll<HTMLElement>('.word')) {
      const index = keys.lastIndexOf(el.dataset.word!);
      if (!words.has(index)) { continue; }
      for (const seg of hoveredSegments(el, hoveredParts)) {
        // The rest of the word shows behind its rounded corners
        this.paint(seg, [...groups[index], ...blocks[index]], [], []);
      }
    }
  }

  private paintWords(keys: readonly string[], layers: readonly Layers[]): void {
    for (const el of this.root.querySelectorAll<HTMLElement>('.word, .gap')) {
      const { word, gap } = el.dataset;
      if (word !== undefined) {
        const last = keys.lastIndexOf(word);
        if (last === -1) { continue; }
        this.paint(el, layers[last],
                   shared(layers[keys.indexOf(word) - 1], layers[last]),
                   shared(layers[last], layers[last + 1]));
      }
      // Ignore any space which begins or ends a line
      else if (gap !== undefined && el.previousElementSibling !== null &&
                                    el.nextElementSibling !== null) {
        const next = keys.indexOf(gap);
        if (next === -1) { continue; }
        const both = shared(layers[next - 1], layers[next]);
        this.paint(el, both, both, both);
      }
    }
  }

  /**
   * English need not be in the same order as the Hebrew, so each chunk is put
   * in the groups of just one of its words (see `chunkIndex`), and the space
   * between two chunks is colored by whatever those two chunks share. If any of
   * a chunk's words are hovered, it is also given their block - except if only
   * part of the word is, and the chunk translates some other part of it.
   */
  private paintChunks(text: HighlightText, groups: readonly Layers[],
                      blocks: readonly Layers[],
                      hovered: readonly number[],
                      inPart: ReadonlySet<number>,
                      hoveredParts: readonly WordPart[]): void {
    const chunks = text.chunks!;
    const layersOf = (el: Element | null | undefined): Layers => {
      const key = (el as HTMLElement | null | undefined)?.dataset.chunk;
      const index = chunkIndex(text, key);
      if (index === -1) { return []; }
      const parts = chunks.get(key!)!;
      const hoveredIndex = hovered.find((i) => parts.some((part) =>
        part.key === text.keys[i] && (!inPart.has(i) ||
          hoveredParts.some((other) => overlaps(part, other)))));
      if (hoveredIndex === undefined && inPart.has(index)) {
        return groups[index];
      }
      return [...groups[index], ...blocks[hoveredIndex ?? index]];
    };
    for (const el of this.root.querySelectorAll<HTMLElement>('.chunk')) {
      if (!chunks.has(el.dataset.chunk!)) { continue; }
      const [prev, next] = [el.previousElementSibling, el.nextElementSibling];
      const isGap = next?.classList.contains('gap') === true;
      const own = layersOf(el);
      const before = shared(
        layersOf(prev?.classList.contains('gap') ? prev.previousElementSibling
                                                 : prev), own);
      const after = shared(own, layersOf(isGap ? next.nextElementSibling
                                               : next));
      this.paint(el, own, before, after);
      if (isGap) { this.paint(next as HTMLElement, after, after, after); }
    }
  }

  /**
   * Color an element, given its own layers and those it shares with whatever
   * is on either side of it - which show behind its rounded corners (see
   * `.lit` in `common.css`)
   */
  private paint(el: HTMLElement, own: Layers, before: Layers,
                after: Layers): void {
    if (own.length === 0) { return; }
    const isRtl = el.closest<HTMLElement>('[dir]')?.dir === 'rtl';
    const fill = innermost(own, 'background');
    const [left, right] = (isRtl ? [after, before] : [before, after])
      .map((layers) => innermost(layers, 'background'));
    el.classList.add('lit');
    el.classList.toggle('leftmost', left === undefined);
    el.classList.toggle('rightmost', right === undefined);
    el.style.setProperty('--fill', fill ?? 'transparent');
    el.style.setProperty('--left', left ?? 'transparent');
    el.style.setProperty('--right', right ?? 'transparent');
    el.style.color = innermost(own, 'text') ?? '';
    this.lit.push(el);
  }
}
