// ===================================================
//  The reading in the URL [GENERATED ENTIRELY BY AI]
// ===================================================

import { NONE } from "../holidays";

/** The parts of a reference to an aliyah */
export type AliyahPart = 'reading' | 'day' | 'aliyah' | 'division';
export type SavedRef = Partial<Record<AliyahPart, string>>;

/** The URL parameter for each part, in the order they are written */
const refParams: Record<AliyahPart, string> = {
  reading: 'reading',
  day: 'day',
  aliyah: 'aliyah',
  division: 'var',
};
const savedParts = Object.keys(refParams) as AliyahPart[];

/** The reference in the URL, which may not be valid */
export function readRef(): SavedRef {
  const params = new URLSearchParams(window.location.search);
  const ref: SavedRef = {};
  for (const part of savedParts) {
    const value = params.get(refParams[part]);
    if (value !== null) { ref[part] = value; }
  }
  return ref;
}

/** What the URL's parameters would be with the given reference */
function refSearch(ref: SavedRef): string {
  const params = new URLSearchParams(window.location.search);
  // Delete them all first, so that they always end up in the same order
  for (const part of savedParts) { params.delete(refParams[part]); }
  for (const part of savedParts) {
    const value = ref[part];
    if (value === undefined || value === NONE) { continue; }
    params.set(refParams[part], value);
  }
  return params.toString();
}

/**
 * Keeps the URL up to date with the reading being shown. Usually this replaces
 * the current history entry, but a new one is added when leaving a reading that
 * scrolling back wouldn't return to (see `keep`), or the page as it was opened.
 */
export class RefHistory {
  /** Whether to write anything at all */
  private active = false;
  /** Whether the current history entry is one we can replace */
  private ownEntry = false;
  private keepEntry = false;
  /** The parameters for the reading the page opened at */
  private opened: string | null = null;

  /** Add a new history entry the next time the reading changes */
  keep() { this.keepEntry = true; }

  /** Stop writing to the URL until `resume` is called */
  pause() { this.active = false; }

  /** Start writing to the URL, without replacing the current history entry */
  resume() { [this.active, this.ownEntry] = [true, false]; }

  /** Start writing to the URL, if we haven't already */
  start() { this.active = true; }

  /** Run `show`, replacing the current history entry with what it writes */
  overwriting(show: () => void) {
    [this.active, this.ownEntry] = [true, true];
    show();
    this.ownEntry = false;
  }

  write(ref: SavedRef) {
    if (!this.active) { return; }
    const search = refSearch(ref);
    this.opened ??= search;
    // Leave a URL with no reference alone until a different reading is shown
    if (search === this.opened && Object.keys(readRef()).length === 0) {
      return;
    }
    const { pathname, hash } = window.location;
    if (search === window.location.search.replace(/^\?/, '')) { return; }
    const url = `${pathname}${search === '' ? '' : `?${search}`}${hash}`;
    if (this.keepEntry || !this.ownEntry) {
      window.history.pushState(null, '', url);
    }
    else { window.history.replaceState(null, '', url); }
    [this.keepEntry, this.ownEntry] = [false, true];
  }
}
