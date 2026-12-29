// ============================================
//  Building the UI [GENERATED ENTIRELY BY AI]
// ============================================

import { taamim } from 'havarotjs/utils/regularExpressions';
import { loadState, saveState } from '../../ai/savedOptions';
import { optionDefaults, optionOverrides, optionSpecs, type Label,
         type Options, type OptionSpec, type TaggedSegment,
         type Transliteration } from '../../transliteration';

// The keys and values of these correspond by construction, so only their
// shapes matter here
type Values = Record<string, string>;
const specs: Record<string, OptionSpec> = optionSpecs;
const overrides:
  Record<string, Record<string, Values | undefined> | undefined> =
    optionOverrides;

function segmentsOf(label: Label) {
  return typeof label === 'string' ? [label] : label;
}

// Split any markup in a choice, written inline as `<tag>text</tag>`, into
// segments
function parseTags(choice: string): Label {
  const segments: (string | TaggedSegment)[] = [];
  let cursor = 0;
  for (const m of choice.matchAll(/<(\w+)>(.*?)<\/\1>/g)) {
    if (m.index > cursor) {
      segments.push(choice.slice(cursor, m.index));
    }
    segments.push({ tag: m[1], text: m[2] });
    cursor = m.index + m[0].length;
  }
  if (cursor < choice.length) {
    segments.push(choice.slice(cursor));
  }
  return segments;
}

// What the options overridden by the currently chosen values were before they
// were overridden. A key is removed as soon as its option is set by hand, so
// that only an untouched override is ever undone.
const overrideStash = new Map<string, string>();

// Set `key` to `value`, undoing the overrides of the value it replaces and
// applying those of the new value
function setOption(values: Values, key: string, value: string): void {
  overrideStash.delete(key);

  for (const [k, v] of Object.entries(overrides[key]?.[values[key]] ?? {})) {
    const stashed = overrideStash.get(k);
    if (stashed !== undefined && values[k] === v) {
      values[k] = stashed;
    }
    overrideStash.delete(k);
  }

  values[key] = value;

  for (const [k, v] of Object.entries(overrides[key]?.[value] ?? {})) {
    overrideStash.set(k, values[k]);
    values[k] = v;
  }
}

// Whether a label contains a Hebrew accent outside of any Hebrew segments,
// which have their own font
function hasTaam(label: Label): boolean {
  return segmentsOf(label).some((s) =>
    typeof s === 'string' ? taamim.test(s)
                          : !('he' in s) && taamim.test(s.text));
}

function renderLabel(el: HTMLElement, label: Label): void {
  el.replaceChildren(...segmentsOf(label).map((segment) => {
    if (typeof segment === 'string') {
      return segment;
    }
    if ('he' in segment) {
      const he = document.createElement('span');
      he.className = 'inlineHe';
      he.dir = 'rtl';
      he.lang = 'he';
      he.title = segment.name;
      he.textContent = segment.he;
      return he;
    }
    const tagged = document.createElement(segment.tag);
    tagged.textContent = segment.text;
    return tagged;
  }));
}

// How a label is spoken by a screen reader, with Hebrew segments by name
function spokenLabel(label: Label): string {
  return segmentsOf(label).map((segment) =>
    typeof segment === 'string' ? segment
      : 'he' in segment ? segment.name : segment.text).join('');
}

// Build a label and a set of radio buttons for the option `key`. The returned
// `update` must be called whenever any option changes, since labels can refer
// to the values of other options, and returns whether any contains a taam.
function makeGroup(
  scheme: Transliteration, key: string, changed: () => void,
): { el: HTMLDivElement; update: () => boolean } {
  const values = scheme.opts as Values;
  const spec = specs[key];

  const groupDiv = document.createElement('div');
  groupDiv.className = 'optionGroup';
  const groupLabel = document.createElement('span');
  groupLabel.className = 'optionLabel';
  const container = document.createElement('div');
  container.className = 'checkboxContainer';
  container.setAttribute('role', 'radiogroup');
  groupDiv.append(groupLabel, container);

  const buttons = spec.choices.map((value, i) => {
    const input = document.createElement('input');
    input.type = 'radio';
    input.id = `opt-${key}-${i}`;
    input.name = `opt-${key}`;
    input.addEventListener('change', () => {
      setOption(values, key, value);
      changed();
    });

    const label = document.createElement('label');
    label.htmlFor = input.id;
    label.className = 'tlSample';

    const name = spec.names?.[value];
    if (name !== undefined) {
      input.setAttribute('aria-label', name);
      label.title = name;
    }
    container.append(input, label);
    return { value, input, label, text: parseTags(value) };
  });

  const update = () => {
    const label = scheme.expandLabel(spec.label);
    renderLabel(groupLabel, label);
    container.setAttribute('aria-label', spokenLabel(label));

    let anyTaam = false;
    for (const button of buttons) {
      const text = scheme.expandLabel(button.text);
      renderLabel(button.label, text);
      button.input.checked = values[key] === button.value;
      anyTaam ||= hasTaam(text);
    }
    // Makes room for the taam in every button, so they have the same height
    container.classList.toggle('hasTaam', anyTaam);
    return anyTaam || hasTaam(label);
  };
  return { el: groupDiv, update };
}

// Fill in the options panel with the options of `scheme`, which is updated
// before `changed` is called
export function setupOptions(scheme: Transliteration, changed: () => void): void {
  const options: Options = scheme.opts;
  const toggle = document.getElementById('optionsToggle') as HTMLButtonElement;
  const alwaysPanel =
    document.getElementById('alwaysOptionsPanel') as HTMLDivElement;
  const panel = document.getElementById('optionsPanel') as HTMLDivElement;

  // The cookie is only read as the page loads, so that two tabs of this page may
  // have different options without affecting each other
  let expanded = loadState(options);
  const save = () => saveState(options, expanded);
  scheme.update();

  const updates: (() => boolean)[] = [];
  const update = () => {
    const anyTaam = updates.map((u) => u()).includes(true);
    alwaysPanel.classList.toggle('hasTaam', anyTaam);
    panel.classList.toggle('hasTaam', anyTaam);
  };
  const onChange = () => {
    scheme.update();
    // Saved right away so any open tikkun sees it (see `watchSavedOptions`)
    save();
    update();
    changed();
  };

  for (const [key, spec] of Object.entries(specs)) {
    const group = makeGroup(scheme, key, onChange);
    updates.push(group.update);
    (spec.alwaysVisible ? alwaysPanel : panel).append(group.el);
  }
  update();

  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'optionsToggle';
  reset.textContent = 'Reset to defaults';
  reset.addEventListener('click', () => {
    Object.assign(options, optionDefaults);
    overrideStash.clear();
    onChange();
  });
  panel.append(reset);

  const setExpanded = (shown: boolean) => {
    expanded = shown;
    panel.hidden = !shown;
    toggle.setAttribute('aria-expanded', String(shown));
    toggle.textContent =
      `${shown ? 'Show fewer' : 'Show more'} transliteration options`;
  };
  setExpanded(expanded);
  toggle.addEventListener('click', () => setExpanded(!expanded));

  // Also save as the page is left, so the last of these tabs to be used wins.
  // `pagehide` covers leaving the page, including a refresh; `visibilitychange`
  // is what a mobile browser fires when it discards the page without warning
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      save();
    }
  });
}
