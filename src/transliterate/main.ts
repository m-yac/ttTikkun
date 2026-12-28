import { Text } from 'havarotjs';
import type { Word } from 'havarotjs/word';
import { groupingOf } from '../accents';
import { Highlighter, onHover, type HighlightText } from '../highlight';
import { Transliteration } from '../transliteration';
import { makeGap, makeWord, matchWords, syllabifyAndTransliterate } from '../words';
import { EditableText } from './editable';
import { setupOptions } from './options';

// =========================
//  Constants and variables
// =========================

// The Hebrew text that loads when you first visit the page
const DEFAULT_TEXT =
  'שְׁמַ֖ע יִשְׂרָאֵ֑ל יְהֹוָ֥ה אֱלֹהֵ֖ינוּ יְהֹוָ֥ה ׀ אֶחָֽד׃\n' +
  'וְאָ֣הַבְתָּ֔ אֵ֖ת יְהֹוָ֣ה אֱלֹהֶ֑יךָ בְּכׇל־לְבָבְךָ֥ וּבְכׇל־נַפְשְׁךָ֖ וּבְכׇל־מְאֹדֶֽךָ׃ ' +
  'וְהָי֞וּ הַדְּבָרִ֣ים הָאֵ֗לֶּה אֲשֶׁ֨ר אָנֹכִ֧י מְצַוְּךָ֛ הַיּ֖וֹם עַל־לְבָבֶֽךָ׃ ' +
  'וְשִׁנַּנְתָּ֣ם לְבָנֶ֔יךָ וְדִבַּרְתָּ֖ בָּ֑ם בְּשִׁבְתְּךָ֤ בְּבֵיתֶ֙ךָ֙ וּבְלֶכְתְּךָ֣ בַדֶּ֔רֶךְ וּֽבְשׇׁכְבְּךָ֖ וּבְקוּמֶֽךָ׃ ' +
  'וּקְשַׁרְתָּ֥ם לְא֖וֹת עַל־יָדֶ֑ךָ וְהָי֥וּ לְטֹטָפֹ֖ת בֵּ֥ין עֵינֶֽיךָ׃ ' +
  'וּכְתַבְתָּ֛ם עַל־מְזֻז֥וֹת בֵּיתֶ֖ךָ וּבִשְׁעָרֶֽיךָ׃';

// URL parameter constants
const HE_TEXT_PARAM = 'q';
const MIN_URL_CHANGE_MS = 400;

// Printing constants
const PRINT_WIDTH = '7.5in'; // 8.5in - 2 * 0.5in (see @page)
const PRINT_SCALE = 12 / 13.5;
const PRINT_LETTER_SPACING = '-0.035em';
const PRINT_WORD_SPACING = '0.34em';
const PRINT_EDGE = '5%';

// Relevant `HTMLDivElement`s
const bodyContainer =
  document.querySelector('.bodyContainer') as HTMLDivElement;
const heAndTl = document.querySelector('.heAndTl') as HTMLDivElement;
const he = document.getElementById('he') as HTMLDivElement;
const tl = document.getElementById('tl') as HTMLDivElement;

// The transliteration options
const translit = new Transliteration();

// The object that controls edits to the Hebrew text
const heText = new EditableText(he, {
  changed: (caret) => {
    render(caret);
    save();
  },
});

// Suppress re-rendering on resize once
let dontResize = false;

// Saved values across rendering passes
let lastWidth = 0;
let lastText: HighlightText = { grouping: groupingOf([]), keys: [] };


// =========================
//  Rendering `he` and `tl`
// =========================

// Called whenever the content or formatting of `he` and `tl` changes (see
// below)
function render(caret: number | null): void {
  // Convert the text into words and group them
  let words: Word[] = [];
  try {
    words = new Text(heText.text, translit.syllabificationOptions).words;
  } catch (e) {
    console.error(`Failed to syllabify Hebrew text!`)
    console.error(e);
  }
  lastText = { grouping: groupingOf(words), keys: words.map((_, i) => String(i)) };
  const { wsStart, srcWords, wsEnd } = matchWords(heText.text, words);
  const hasVerses = heText.text.includes('׃');

  // Clear the two divs
  he.replaceChildren();
  tl.replaceChildren();

  // Add any classes needed by the options
  tl.classList.toggle('boldAccents', translit.boldAccents);

  // Add any initial whitespace
  if (wsStart !== '') {
    he.append(wsStart);
    tl.append(wsStart);
  }

  // Add the words
  for (let i = 0; i < words.length; i++) {
    const key = String(i);
    const { heSyls, tlSyls, tlSeps, tlStressed } =
      syllabifyAndTransliterate(words[i], srcWords[i].text, translit);

    // Only capitalize if the text contains verses, and this word is either the
    // very first word, or the first word after the end of a verse
    const startsVerse = hasVerses && (i === 0 || words[i - 1].text.includes('׃'));

    he.append(makeWord(key, heSyls));
    tl.append(makeWord(key, tlSyls, {
      seps: tlSeps, capitalize: startsVerse,
      bold: translit.boldAccents ? tlStressed : [],
    }));

    const heSep = srcWords[i].wsAfter;
    // Add a space after a maqaf in the transliteration
    const afterMaqaf = heSep === '' && words[i].text.endsWith('־');
    const tlSep = afterMaqaf ? ' ' : heSep;

    // Each gap is named by the word after it
    const nextKey = String(i + 1);
    if (heSep !== '') {
      he.append(makeGap(heSep, nextKey));
    }
    if (tlSep !== '') {
      tl.append(makeGap(tlSep, nextKey));
    }
  }

  // Add any final whitespace
  if (wsEnd !== '') {
    he.append(wsEnd);
    tl.append(wsEnd);
  }

  // Break and/or stretch `tl` to match the lines of `he`
  alignLines();

  if (caret !== null) {
    heText.setCaret(caret);
  }
}

// Re-render whenever a transliteration option is changed
setupOptions(translit, () => render(heText.caret));

// Re-render whenever a webfont finishes loading
document.fonts.addEventListener('loadingdone', () => render(heText.caret));

// Re-render on resize
new ResizeObserver(([entry]) => {
  if (dontResize) {
    dontResize = false;
    return;
  }
  const width = entry.contentRect.width;
  if (width !== lastWidth) {
    lastWidth = width;
    render(heText.caret);
  }
}).observe(he);

// When printing, sneakily re-render everything on-screen according to the size
// of our page so we know how to break/stretch `tl`, then set everything back
window.addEventListener('beforeprint', () => {
  bodyContainer.style.width = PRINT_WIDTH;
  heAndTl.style.setProperty('--scale', String(PRINT_SCALE));
  heAndTl.style.setProperty('--letter-spacing', PRINT_LETTER_SPACING);
  heAndTl.style.setProperty('--word-spacing', PRINT_WORD_SPACING);
  heAndTl.style.setProperty('--edge', PRINT_EDGE);
  dontResize = true;
  render(null);
});
window.addEventListener('afterprint', () => {
  bodyContainer.style.width = '';
  heAndTl.style.setProperty('--scale', '');
  heAndTl.style.setProperty('--letter-spacing', '');
  heAndTl.style.setProperty('--word-spacing', '');
  heAndTl.style.setProperty('--edge', '');
  dontResize = true;
  render(null);
});


// ====================================================================
//  Ensuring word/line alignment [THIS SECTION GENERATED MOSTLY BY AI]
// ====================================================================

function alignLines(): void {
  const heWords = [...he.querySelectorAll<HTMLElement>(':scope > .word')];
  if (heWords.length === 0) {
    showEmptyLastLine();
    return;
  }

  const starts: number[] = [];
  let top = -Infinity;
  heWords.forEach((word, i) => {
    if (word.offsetTop > top) {
      starts.push(i);
      top = word.offsetTop;
    }
  });

  const heLines = groupIntoLines(he, starts);
  const tlLines = groupIntoLines(tl, starts);

  // This must be done before measuring anything
  showEmptyLastLine();

  for (const line of tlLines) {
    squeezeToFit(line);
  }

  for (let i = 0; i < heLines.length; i++) {
    // A line only ends with a newline if the text does, so it ends a paragraph
    if (/\n\s*$/.test(heLines[i].textContent ?? '')) {
      heLines[i].classList.add('endsParagraph');
      tlLines[i].classList.add('endsParagraph');
    }
    const height = Math.max(heLines[i].offsetHeight, tlLines[i].offsetHeight);
    heLines[i].style.minHeight = `${height}px`;
    tlLines[i].style.minHeight = `${height}px`;
  }
}

function showEmptyLastLine(): void {
  if (!heText.text.endsWith('\n')) {
    return;
  }
  const lines = he.querySelectorAll(':scope > .line');
  (lines[lines.length - 1] ?? he).append(document.createElement('br'));
}

function groupIntoLines(heOrTl: HTMLElement, starts: number[]): HTMLDivElement[] {
  const nodes = [...heOrTl.childNodes];
  const lines: HTMLDivElement[] = [];

  let cursor = 0;
  for (let i = 0; i < starts.length; i++) {
    const next = starts[i + 1];
    const end = next === undefined ? nodes.length : nodes.findIndex((node) => {
      return node instanceof HTMLElement && node.classList.contains('word') &&
             node.dataset.word === String(next);
    });
    if (next !== undefined) {
      splitAtBreak(nodes, end);
    }
    const line = document.createElement('div');
    line.className = 'line';
    line.append(...nodes.slice(cursor, end));
    lines.push(line);
    cursor = end;
  }

  // Leave the last line so there's somewhere to put the caret after it
  lines.slice(0, -1).forEach(markEnd);
  heOrTl.append(...lines);
  return lines;
}

// Split the whitespace between two lines just after its last newline
function splitAtBreak(nodes: Node[], end: number): void {
  const node = nodes[end - 1];
  if (node === undefined || !isBlank(node)) {
    return;
  }
  const gap = node.textContent ?? '';
  const nl = gap.lastIndexOf('\n');
  if (nl < 0 || nl === gap.length - 1) {
    return;
  }
  const indent = node.cloneNode(true);
  node.textContent = gap.slice(0, nl + 1);
  indent.textContent = gap.slice(nl + 1);
  nodes.splice(end, 0, indent);
}

// Add an `.endLine` class to a line that ends with a newline
function markEnd(line: HTMLDivElement): void {
  const last = line.lastChild;
  if (last instanceof HTMLElement && isBlank(last) &&
      (last.textContent ?? '').includes('\n')) {
    last.classList.add('endsLine');
  }
}

function isBlank(node: Node): boolean {
  return (node.textContent ?? '').trim() === '';
}

// Tighten the letter spacing of a line of `tl` until it's no wider than the
// corresponding line of `he`, or if that would be too tight, let it wrap
const MAX_SQUEEZE_EM = 0.03;
const SQUEEZE_STEPS = 3;
// Ignore overflow this small, which is just `scrollWidth` rounding to whole px
const SQUEEZE_SLACK_PX = 1;

function squeezeToFit(line: HTMLDivElement): void {
  // Drop any whitespace at the end of the line, which would take up space once
  // the line can't wrap
  let last = line.lastChild;
  while (last !== null && isBlank(last)) {
    line.removeChild(last);
    last = line.lastChild;
  }

  const chars = line.textContent?.length ?? 0;
  if (chars === 0) {
    return;
  }

  line.style.whiteSpace = 'pre';
  const style = getComputedStyle(line);
  const spacing = parseFloat(style.letterSpacing) || 0;
  const minSpacing = spacing - MAX_SQUEEZE_EM * parseFloat(style.fontSize);

  let current = spacing;
  for (let i = 0; i < SQUEEZE_STEPS; i++) {
    const overflow = line.scrollWidth - line.clientWidth;
    if (overflow <= SQUEEZE_SLACK_PX) {
      return;
    }
    if (current <= minSpacing) {
      break;
    }
    current = Math.max(minSpacing, current - overflow / chars);
    line.style.letterSpacing = `${current}px`;
  }

  if (line.scrollWidth - line.clientWidth > SQUEEZE_SLACK_PX) {
    line.style.whiteSpace = '';
    line.style.letterSpacing = '';
  }
}

// ==========================================
//  Highlighting [GENERATED ENTIRELY BY AI]
// ==========================================

const highlighter = new Highlighter(heAndTl);

onHover(heAndTl, (target) => {
  if (target === null) { highlighter.clear(); }
  else { highlighter.show(lastText, target, !translit.boldAccents, true); }
});


// ==================================
//  URL parameters and initial setup
// ==================================

function loadFromURL(): string {
  return new URL(window.location.href).searchParams
                                      .get(HE_TEXT_PARAM) ?? DEFAULT_TEXT;
}

let saveTimer = 0;

function save(): void {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveTimeout, MIN_URL_CHANGE_MS);
}

function saveTimeout(): void {
  clearTimeout(saveTimer);
  const url = new URL(window.location.href);
  if (heText.text === '' || heText.text === DEFAULT_TEXT) {
    url.searchParams.delete(HE_TEXT_PARAM);
  } else {
    url.searchParams.set(HE_TEXT_PARAM, heText.text);
  }
  if (url.href !== window.location.href) {
    history.replaceState(null, '', url);
  }
}

// Make sure the URL is up to date before the page is left or copied from
he.addEventListener('blur', saveTimeout);
window.addEventListener('pagehide', saveTimeout);

// Show a caret-cursor over `tl` only when selecting
tl.addEventListener('mousedown', () => tl.classList.add('selecting'));
document.addEventListener('mouseup', () => tl.classList.remove('selecting'));

heText.reset(loadFromURL());
render(null);
