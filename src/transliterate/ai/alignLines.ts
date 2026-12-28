// ========================================================
//  Ensuring word/line alignment [GENERATED MOSTLY BY AI]
// ========================================================

/**
 * Break `he` and `tl`, whose text is `text`, into lines at the same words, and
 * make each pair of lines the same height
 */
export function alignLines(he: HTMLElement, tl: HTMLElement,
                           text: string): void {
  const heWords = [...he.querySelectorAll<HTMLElement>(':scope > .word')];
  if (heWords.length === 0) {
    showEmptyLastLine(he, text);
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
  showEmptyLastLine(he, text);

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

function showEmptyLastLine(he: HTMLElement, text: string): void {
  if (!text.endsWith('\n')) {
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
