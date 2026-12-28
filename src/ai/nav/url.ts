// ===================================================
//  The place in the URL [GENERATED ENTIRELY BY AI]
// ===================================================

import { NONE } from "../holidays";

/** The parts of a reference to an aliyah */
export type AliyahPart =
  'reading' | 'day' | 'aliyah' | 'division' | 'custom' | 'part';
/** The parts of a reference to a verse */
export type VersePart = 'book' | 'chapter' | 'verse';
type RefPart = VersePart | AliyahPart;
/** A reference to either a verse or an aliyah */
export type SavedRef = Partial<Record<RefPart, string>>;
export type RefKind = 'verse' | 'aliyah';

/** The URL parameter for each part, in the order they are written */
const refParams: Record<RefPart, string> = {
  book: 'book',
  chapter: 'chapter',
  verse: 'verse',
  reading: 'reading',
  day: 'day',
  aliyah: 'aliyah',
  division: 'var',
  custom: 'custom',
  part: 'part',
};
const savedParts = Object.keys(refParams) as RefPart[];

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

/** How long to wait before replacing the current history entry, in ms */
const replaceDelayMs = 400;

/**
 * Keeps the URL up to date with the place being shown, as either the verse or
 * the aliyah there - whichever the reader last chose (see `kind`). Usually this
 * replaces the current history entry, but a new one is added when leaving a
 * reading that scrolling back wouldn't return to (see `keep`), or the page as it
 * was opened.
 */
export class RefHistory {
  /** What the URL should refer to, if there's a choice */
  kind: RefKind = 'aliyah';
  /** Whether to write anything at all */
  private active = false;
  /** Whether the current history entry is one we can replace */
  private ownEntry = false;
  private keepEntry = false;
  /** The parameters for the place the page opened at */
  private opened: string | null = null;
  /**
   * What to replace the current history entry with, which is delayed since
   * browsers limit how often this can be done, and the verse being read can
   * change on every frame
   */
  private pending: { url: string, timer: ReturnType<typeof setTimeout> } | null =
    null;

  /** Add a new history entry the next time the place changes */
  keep() { this.keepEntry = true; }

  /** Stop writing to the URL until `resume` is called */
  pause() { this.active = false; }

  /** Start writing to the URL, without replacing the current history entry */
  resume() { [this.active, this.ownEntry] = [true, false]; }

  /** Start writing to the URL, if we haven't already */
  start() { this.active = true; }

  /** Run `show`, replacing the current history entry with what it writes */
  overwriting(show: () => void) {
    [this.active, this.ownEntry, this.keepEntry] = [true, true, false];
    show();
    this.flush();
    this.ownEntry = false;
  }

  write(ref: SavedRef) {
    if (!this.active) { return; }
    const search = refSearch(ref);
    this.opened ??= search;
    // Leave a URL with no reference alone until a different place is shown
    if (search === this.opened && Object.keys(readRef()).length === 0) {
      return;
    }
    if (search === window.location.search.replace(/^\?/, '')) {
      this.cancel();
      return;
    }
    const { pathname, hash } = window.location;
    const url = `${pathname}${search === '' ? '' : `?${search}`}${hash}`;
    if (this.keepEntry || !this.ownEntry) {
      // The entry being left should have the last place shown in it
      this.flush();
      window.history.pushState(null, '', url);
    }
    else if (this.pending !== null) { this.pending.url = url; }
    else {
      const timer = setTimeout(() => this.flush(), replaceDelayMs);
      this.pending = { url, timer };
    }
    [this.keepEntry, this.ownEntry] = [false, true];
  }

  /** Forget any delayed write, e.g. since its history entry has been left */
  cancel() {
    if (this.pending !== null) { clearTimeout(this.pending.timer); }
    this.pending = null;
  }

  /** Do any delayed write now */
  private flush() {
    const url = this.pending?.url;
    this.cancel();
    if (url !== undefined) { window.history.replaceState(null, '', url); }
  }
}
