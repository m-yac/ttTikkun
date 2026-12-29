// ==============================================================
//  Strong's numbers and morphology [GENERATED ENTIRELY BY AI]
// ==============================================================

import { MORPHOLOGY_NAMES } from '../constants';

type Names = Readonly<Record<string, string>>;

/**
 * The names of what each letter of a code can be, in order, after its part of
 * speech and type - or for a verb, which has a stem instead, after just the first
 */
function namesOfDetails(code: string, isAramaic: boolean): Names[] {
  const { hebrewStems, aramaicStems, conjugations, persons, genders, numbers,
          states } = MORPHOLOGY_NAMES;
  const [part, , conjugation] = code;
  if (part === 'V') {
    return [isAramaic ? aramaicStems : hebrewStems, conjugations,
            // Participles have no person, and infinitives only have a state
            ...('rs'.includes(conjugation) ? [genders, numbers, states]
              : 'ac'.includes(conjugation) ? [states]
              : [persons, genders, numbers, states])];
  }
  return part === 'N' || part === 'A' ? [genders, numbers, states]
                                      : [persons, genders, numbers];
}

/**
 * What a single morphology code means, e.g. "Noun m. pl. abs." for `Ncmpa` - or
 * just the code itself if it isn't a valid one, since the UHB has a few mistakes
 */
function unpackCode(code: string, isAramaic: boolean): string {
  const start = code[0] === 'V' ? 1 : 2;
  // An `x` is a placeholder for something unknown or which doesn't apply
  const part = (MORPHOLOGY_NAMES.partsOfSpeech as Names)[
    code.slice(0, start).replace('x', '')];
  const names = namesOfDetails(code, isAramaic);
  const details = [...code.slice(start)].map((letter, i) =>
    letter === 'x' ? '' : names[i]?.[letter]);
  if (part === undefined || details.some((name) => name === undefined)) {
    return code;
  }
  const title = isAramaic ? `Aramaic ${part}`
                          : part[0].toUpperCase() + part.slice(1);
  const shown = details.filter((name) => name !== '');
  return title + (shown.length == 0 ? '' : ' · ' + shown.join(' '))
}

/**
 * Unpack what `Part.uhb` says about a word, or about one segment of it, with a
 * line for each of its codes
 */
export function unpackCodes(text: string): string[] {
  // Our word can be more than one word of the UHB
  return text.split(' + ').filter((word) => word !== '').flatMap((word) => {
    const [, number, language, codes] = /^(?:(H\w+) )?(?:(Ar),)?(.*)$/.exec(word)!;
    const all = codes.split(':');
    // A number is always that of the last code which isn't a suffix's
    const main = all.findLastIndex((code) => !code.startsWith('S'));
    return all.map((code, i) =>
      (number !== undefined && i === main ? `${number} • ` : '') +
      unpackCode(code, language !== undefined));
  });
}

/**
 * Given what `Part.uhb` says about a word, about one segment of it, or about each
 * one that some English translates, show it when the given element is hovered,
 * and mark the element with a Strong's number to open, if there are any
 */
export function describe(el: HTMLElement, texts: readonly string[],
                         which: 'first' | 'last' = 'first'): void {
  const lines = texts.flatMap(unpackCodes);
  if (lines.length === 0) { return; }
  el.title = lines.join('\n');
  const numbers = texts.flatMap((text) =>
    [...text.matchAll(/\bH(\d+)/g)].map(([, number]) => number));
  const number = numbers.at(which === 'first' ? 0 : -1);
  if (number !== undefined) { el.dataset.strongs = number; }
}

function lexiconUrl(number: string): string {
  return `https://www.blueletterbible.org/lexicon/h${number}/kjv/wlc/0-1/`;
}

// The furthest the mouse can move, in pixels, during what is still a click
const MAX_MOVE = 3;

/**
 * Open the Blue Letter Bible's page for any word (or segment of one), or any
 * English, within `root` which is clicked, if it has a Strong's number. This excludes selecting
 * text, and also tapping, since that is how to highlight a word on a touch screen.
 */
export function openOnClick(root: HTMLElement): void {
  let down: { x: number, y: number } | null = null;
  root.addEventListener('pointerdown', (e) => {
    // A click outside the popup is only meant to close it
    down = e.pointerType === 'touch' || !e.isPrimary || e.button !== 0 ||
           document.querySelector(':popover-open') !== null
         ? null : { x: e.clientX, y: e.clientY };
  });
  root.addEventListener('click', (e) => {
    const from = down;
    down = null;
    if (from === null || Math.hypot(e.clientX - from.x,
                                    e.clientY - from.y) > MAX_MOVE) { return; }
    const { strongs } = (e.target as HTMLElement)
      .closest<HTMLElement>('[data-strongs]')?.dataset ?? {};
    if (strongs === undefined) { return; }
    window.open(lexiconUrl(strongs), '_blank', 'noopener,noreferrer');
  });
}

// About how long the mouse has to be still, in milliseconds, before a browser
// shows a `title` - there is no way to know exactly when it does
const TITLE_DELAY = 500;

/**
 * Give `root` the class `is-mouse-still` for as long as the mouse is over it and
 * hasn't moved for `TITLE_DELAY`, i.e. about when a `title` would be shown
 */
export function markWhenStill(root: HTMLElement): void {
  let timer = 0;
  let last = { x: NaN, y: NaN };
  const reset = () => {
    clearTimeout(timer);
    root.classList.remove('is-mouse-still');
  };
  const restart = ({ clientX: x, clientY: y }: MouseEvent) => {
    last = { x, y };
    reset();
    timer = setTimeout(() => root.classList.add('is-mouse-still'), TITLE_DELAY);
  };
  root.addEventListener('mousemove', (e) => {
    // Browsers can send this without the mouse having moved
    if (e.clientX !== last.x || e.clientY !== last.y) { restart(e); }
  });
  // Something else can also be scrolled under the mouse
  root.addEventListener('mouseover', restart);
  root.addEventListener('mouseleave', reset);
}
