// =====================================
//  The popup [GENERATED ENTIRELY BY AI]
// =====================================

import { pageAttrs, pageTypes, type PageType } from "../page";
import type { Transliteration } from "../transliteration";
import { makeSpan } from "./makeWord";
import { pageSample, transliterated } from "./nav/bar";

/**
 * Some markdown-style bold text, or a markdown-style link - whose URL may itself
 * have (unnested) parentheses
 */
const MARKDOWN =
  /\*((?:\*(.+?)\*|.)+?)\*|\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g;

/**
 * Replace the markdown-style bold text and links in `text` with actual elements,
 * where either may be inside the other
 */
function fromMarkdown(text: string): (string | Node)[] {
  const nodes: (string | Node)[] = [];
  let end = 0;
  for (const match of text.matchAll(MARKDOWN)) {
    const [whole, italic, bold, linkText, url] = match;
    nodes.push(text.slice(end, match.index));
    end = match.index + whole.length;
    if (bold !== undefined) {
      const strong = document.createElement('strong');
      strong.append(...fromMarkdown(bold));
      nodes.push(strong);
      continue;
    }
    else if (italic !== undefined) {
      const em = document.createElement('em');
      em.append(...fromMarkdown(italic));
      nodes.push(em);
      continue;
    }
    const link = document.createElement('a');
    link.append(...fromMarkdown(linkText));
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    nodes.push(link);
  }
  return [...nodes, text.slice(end)];
}

/**
 * Fill in the table describing each type of page, with a column for each and
 * rows for its name, description, and source - where a source of `null` means the
 * previous column's source is stretched to cover this one too
 */
export function fillPageTypesTable(table: HTMLTableElement,
                                   translit: Transliteration) {
  const rows: ((type: PageType) => (string | Node)[] | null)[] = [
    (type) => {
      const button = makeSpan('page-type-button');
      button.append(pageSample(type, translit));
      return [button];
    },
    (type) => {
      const { transliterate, description } = pageAttrs[type];
      return transliterate === null ? fromMarkdown(description)
           : ['(', transliterated(transliterate, translit), ') ',
              ...fromMarkdown(description)];
    },
    (type) => {
      const { source } = pageAttrs[type];
      return source === null ? null : fromMarkdown("**Source:** " + source);
    },
  ];
  table.tBodies[0].replaceChildren(...rows.map((contents, i) => {
    const row = document.createElement('tr');
    for (const type of pageTypes) {
      const content = contents(type);
      const previous = row.cells[row.cells.length - 1];
      if (content === null && previous !== undefined) {
        previous.colSpan += 1;
        continue;
      }
      const cell = document.createElement(i === 0 ? 'th' : 'td');
      cell.append(...content ?? []);
      row.append(cell);
    }
    return row;
  }));
}

/**
 * Show the popup whenever the page is opened or navigated to without any URL
 * parameters, and hide it when navigating to a URL which has some. Otherwise,
 * clicking outside the popup hides it, and `button` shows it again (see
 * `index.html`).
 */
export function setUpPopup(popup: HTMLElement, button: HTMLElement) {
  const hasParams = () => window.location.search.length > 0;

  // Unlike `toggle`, this is before the button could be seen without animating
  popup.addEventListener('beforetoggle', (event) => {
    // See `main.css` for the animation itself
    button.classList.toggle('fade-in', event.newState === 'closed');
  });
  popup.togglePopover(!hasParams());
  window.addEventListener('popstate', () => popup.togglePopover(!hasParams()));
  // Coming back from another site may restore this page just as it was left
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && !hasParams()) { popup.togglePopover(true); }
  });
}
