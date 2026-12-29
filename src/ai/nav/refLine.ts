// ==============================================================
//  A line of dropdowns in the nav bar [GENERATED ENTIRELY BY AI]
// ==============================================================

/**
 * Fill `select` with an option per value, unless it already has exactly those
 * options - since rebuilding the list would disrupt an open dropdown.
 *
 * If given, `group` is the heading each option is listed under, where `''` is
 * no heading at all. Consecutive options with the same `key` (by default, the
 * same heading) are listed together.
 */
export function setOptions<T extends string | number>(
    select: HTMLSelectElement, values: readonly T[],
    label: (value: T) => string, group: (value: T) => string = () => '',
    key: (value: T) => string = group) {
  if (select.options.length === values.length &&
      values.every((v, i) => select.options[i].value === String(v))) {
    return;
  }
  const children: (HTMLOptGroupElement | HTMLOptionElement)[] = [];
  let section: HTMLOptGroupElement | null = null;
  let sectionKey: string | null = null;
  for (const value of values) {
    const option = new Option(label(value), String(value));
    const heading = group(value);
    if (heading === '') {
      [section, sectionKey] = [null, null];
      children.push(option);
      continue;
    }
    if (section === null || sectionKey !== key(value)) {
      section = document.createElement('optgroup');
      section.label = heading;
      sectionKey = key(value);
      children.push(section);
    }
    section.append(option);
  }
  select.replaceChildren(...children);
}

/** A link in the shape of a question mark, to the source of something */
export class SourceLink {
  readonly element = document.createElement('a');

  constructor() {
    this.element.className = 'about-button';
    this.element.textContent = '?';
    this.element.target = '_blank';
    this.element.rel = 'noopener noreferrer';
  }

  update(href: string, title: string) {
    this.element.href = href;
    this.element.title = title;
    this.element.setAttribute('aria-label', title);
  }
}

/**
 * Some text between two dropdowns, which is hidden if `when` is given and returns
 * false, given whether each dropdown is shown
 */
type Fixed<Part extends string> =
  { text: string, className: string,
    when?: (shown: (which: Part) => boolean) => boolean };

/**
 * A line of dropdowns with fixed text in between. So that each is only as wide
 * as its selected option and can be copied as text, the dropdowns themselves
 * are invisible, and what's shown instead is a `.nav-ref-sizer` with the same
 * text, which opens the dropdown when clicked (see `main.css`).
 */
export class RefLine<Part extends string> {
  readonly element: HTMLDivElement;
  protected readonly selects = {} as Record<Part, HTMLSelectElement>;
  private readonly sizers = {} as Record<Part, HTMLSpanElement>;
  /** The element containing each dropdown and its sizer */
  private readonly fields = {} as Record<Part, HTMLSpanElement>;
  /** Shows or hides each piece of fixed text */
  private readonly updateFixed: (() => void)[] = [];

  constructor(parts: readonly (Part | Fixed<Part>)[],
              choose: (which: Part) => void) {
    this.element = document.createElement('div');
    this.element.className = 'nav-ref-line';

    for (const part of parts) {
      if (typeof part !== 'string') {
        const fixed = document.createElement('span');
        fixed.className = part.className;
        fixed.textContent = part.text;
        this.element.append(fixed);
        const { when } = part;
        if (when !== undefined) {
          this.updateFixed.push(() => {
            fixed.hidden = !when((which) => !this.fields[which].hidden);
          });
        }
        continue;
      }

      const select = document.createElement('select');
      select.className = `nav-ref-${part}`;
      select.setAttribute('aria-label', part);
      select.addEventListener('change', () => {
        choose(part);
        // In case the choice led nowhere
        this.showSelected();
      });
      this.selects[part] = select;

      const sizer = document.createElement('span');
      sizer.className = 'nav-ref-sizer';
      sizer.setAttribute('aria-hidden', 'true');
      this.sizers[part] = sizer;

      const field = document.createElement('span');
      field.className = 'nav-ref-field';
      field.addEventListener('click', () => this.open(select));
      field.append(select, sizer);
      this.element.append(field);
      this.fields[part] = field;
    }
  }

  private open(select: HTMLSelectElement) {
    // Ignore a click which was the end of selecting some text
    if (window.getSelection()?.isCollapsed === false) { return; }
    select.focus();
    // If this isn't supported, the dropdown can still be used by keyboard
    try { select.showPicker(); } catch { /* nothing else to try */ }
  }

  /**
   * Call `reach` whenever a dropdown is hovered, focused, or clicked, i.e. when
   * it might be about to open
   */
  protected onReach(which: Part, reach: () => void) {
    for (const event of ['pointerenter', 'focusin', 'click']) {
      this.fields[which].addEventListener(event, reach);
    }
  }

  protected setShown(which: Part, shown: boolean) {
    this.fields[which].hidden = !shown;
    for (const update of this.updateFixed) { update(); }
  }

  /** Update the text shown for each dropdown to match its selected option */
  protected showSelected() {
    for (const which of Object.keys(this.sizers) as Part[]) {
      this.sizers[which].textContent =
        this.selects[which].selectedOptions[0]?.textContent ?? '';
    }
  }
}
