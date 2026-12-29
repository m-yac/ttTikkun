// ==========================================================
//  Saving and restoring options [GENERATED ENTIRELY BY AI]
// ==========================================================

import { optionDefaults, optionSpecs, type Options, type OptionSpec,
         type Transliteration } from '../transliteration';
import { readCookie, writeCookie } from './cookies';

const COOKIE_NAME = 'tlOptions';

// Only the options which differ from their defaults are saved, so that a change
// of defaults is picked up by anyone who never touched that option
interface SavedState {
  opts: Partial<Record<string, unknown>>;
  expanded: boolean;
}

// Apply the saved options, if any, to `options`, and return whether the panel
// was saved as expanded. Anything unrecognized in the cookie is ignored, since
// it may have been written by an older version of the page, or by hand.
export function loadState(options: Options): boolean {
  const cookie = readCookie(COOKIE_NAME);
  if (cookie === undefined) {
    return false;
  }
  let saved: unknown;
  try {
    saved = JSON.parse(cookie);
  } catch {
    return false;
  }
  if (typeof saved !== 'object' || saved === null) {
    return false;
  }
  const state = saved as Partial<SavedState>;

  const specs: Record<string, OptionSpec> = optionSpecs;
  const values = options as Record<string, unknown>;
  if (typeof state.opts === 'object' && state.opts !== null) {
    for (const [key, value] of Object.entries(state.opts)) {
      const spec = specs[key];
      if (spec !== undefined && typeof value === 'string' &&
          spec.choices.includes(value)) {
        values[key] = value;
      }
    }
  }

  return state.expanded === true;
}

export function saveState(options: Options, expanded: boolean): void {
  const values = options as Record<string, unknown>;
  const defaults = optionDefaults as Record<string, unknown>;
  const opts: Record<string, unknown> = {};
  for (const key of Object.keys(optionSpecs)) {
    if (values[key] !== defaults[key]) {
      opts[key] = values[key];
    }
  }
  writeCookie(COOKIE_NAME, JSON.stringify({ opts, expanded } satisfies SavedState));
}

// Set the options of `scheme` to those saved, for a page with no options panel,
// and return whether this changed any of them
export function loadSavedOptions(scheme: Transliteration): boolean {
  const options: Options = { ...optionDefaults };
  loadState(options);
  const keys = Object.keys(optionSpecs) as (keyof Options)[];
  if (keys.every((key) => options[key] === scheme.opts[key])) { return false; }
  scheme.opts = options;
  scheme.update();
  return true;
}

// Reload the saved options whenever this page is returned to, since they may
// have been changed in another tab, and call `changed` if they were
export function watchSavedOptions(scheme: Transliteration,
                                  changed: () => void): void {
  const check = () => {
    if (loadSavedOptions(scheme)) { changed(); }
  };
  // `focus` covers switching between windows which are both visible, and
  // `pageshow` covers going back to a page which was kept in memory
  window.addEventListener('focus', check);
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { check(); }
  });
  // In case they changed while the page was still loading
  check();
}
