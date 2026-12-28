import type { SylOpts } from 'havarotjs';
import type { Syllable, SyllableMap } from 'havarotjs/syllable';
import type { Consonant, HebrewMark, NonHebrew, SyllablePart, SyllablePartMap, SyllablePartMatcher, Vowel } from 'havarotjs/syllablePart';
import { adonaiOrElohim } from 'havarotjs/utils/divineName';
import { punctuation, taamim } from 'havarotjs/utils/regularExpressions';
import { readCookie, writeCookie } from './cookies';

// ===================================
//  Types for transliteration options
// ===================================

// A label for an option: either a string or an array consisting of
// strings render as English, strings rendered as Hebrew (with tooltip
// text), or strings wrapped in an HTML tag
export type Label =
  string | readonly (string | HebrewSegment | TaggedSegment)[];

export interface HebrewSegment {
  readonly he: string;
  readonly name: string;
}

export interface TaggedSegment {
  readonly tag: string;
  readonly text: string
}

// An option - consisting of a label, some number of choices, optional 
// tooltip text for those choices, a default value, and whether this option
// is always visible at the top
export interface OptionSpec {
  label: Label;
  choices: readonly string[];
  names?: Readonly<Record<string, string>>;
  default: string;
  alwaysVisible?: boolean;
};

// =========================
//  Transliteration options
// =========================

// Some complex `choice` names used below - note that the identifiers that are
// resolved in the strings below come from the keys of `Options` and the keys
// of `Transliteration`
const ACCENT_BOLD = '<b>ta</b>${betweenSyllables}am';
const ACCENT_TAAM = 'ta\u{05AB}${betweenSyllables}am';
const WAW_SHUREQ_ONE = 'uv';
const WAW_SHUREQ_TWO = 'u${syllableSeparator}v${vocalSheva}';

export const optionSpecs = {
  accents: {
    label: ["Show accents, ", {he: 'טַ֫עַם', name: 'word accented with a trope marking'}, ' as:'],
    choices: [ACCENT_BOLD, ACCENT_TAAM],
    names: {
      [ACCENT_BOLD]: 'bold accented syllables',
      [ACCENT_TAAM]: 'keep trope marking on accented syllables',
    },
    default: ACCENT_TAAM,
    alwaysVisible: true,
  },
  betweenSyllables: {
    label: ["Between syllables:"],
    choices: ['’', '·'],
    names: {
      '’': 'apostrophe, only when necessary',
      '·': 'middle dot, always',
    },
    default: '·',
    alwaysVisible: true,
  },
  tsere: {
    label: [{ he: 'אֵ', name: 'tsere' }, ' as:'],
    choices: ['e', 'ei'],
    default: 'e',
  },
  tsereYod: {
    label: [{ he: 'אֵי', name: 'tsere yod' }, ' as:'],
    choices: ['e', 'ei'],
    default: 'ei',
  },
  vocalSheva: {
    label: ['Vocal ', { he: 'אְ', name: 'sheva' }, ' as:'],
    choices: ['e', '’'],
    names: { 'e': 'e', '’': 'apostrophe' },
    default: '’',
  },
  ashkenazi: {
    label: [{he: 'ת/אָ/אֹ', name: 'tav/qamats/holam'}, ' as:'],
    choices: ['t/a/o', 's/o/oi'],
    default: 't/a/o',
  },
  het: {
    label: [{he: 'ח', name: 'het'}, ' as:'],
    choices: ['ḥ', 'ch', 'kh'],
    default: 'ch',
  },
  khaf: {
    label: [{he: 'כ/ך', name: 'khaf (with no dagesh)'}, ' as:'],
    choices: ['ch', 'kh'],
    default: 'ch',
  },
  wawShureq: {
    label: [{he: 'וּבְ', name: 'shureq followed by a consonant with a sheva'}, ' as:'],
    choices: [WAW_SHUREQ_ONE, WAW_SHUREQ_TWO],
    names: {
      [WAW_SHUREQ_ONE]: 'one syllable with a silent sheva',
      [WAW_SHUREQ_TWO]: 'two syllables with a vocal sheva',
    },
    default: 'uv',
  },
} as const satisfies Record<string, OptionSpec>; // see below for this type

type OptionSpecs = typeof optionSpecs;

// An object that picks a choice for each option in `optionSpecs`
export type Options = {
  [O in keyof OptionSpecs]: OptionSpecs[O]['choices'][number];
};

// The set of default options
export const optionDefaults = Object.fromEntries(
  Object.entries(optionSpecs).map(([key, spec]) => [key, spec.default]),
) as Options;

// Option choices which if you choose them, cause other options' choices
// to be overridden
export const optionOverrides: {
  [O in keyof Options]?: { [C in Options[O]]?: Partial<Options> }
} = {
  ashkenazi: {
    's/o/oi': { tsere: 'ei', tsereYod: 'ei', vocalSheva: '’' }
  },
};

// ==============================================
//  The transliteration defined by these options
// ==============================================

export class Transliteration implements SyllablePartMap<string>,
                                        SyllableMap<string> {
  private digraphs = new Set<string>();

  // The currently set `Options` - note that any time an option is changed,
  // you must call `update` in order for it to be reflected in the
  // transliteration!
  opts: Options = { ...optionDefaults };

  // --------------------------------------------
  //  SyllablePartMap and SyllableMap properties
  // --------------------------------------------

  readonly syllabificationOptions: SylOpts = {
    allowNoNiqqud: true,
    article: true,
    longVowels: false,
    shevaAfterMeteg: false,
    sqnmlvy: true,
    strict: false,
    wawShureq: false,
  };

  readonly onConsonant: SyllablePartMatcher<Consonant, string> = {
    'א': (c) => this.alephAyin(c),
    'בּ': 'b', 'ב': 'v',
    'ג': 'g',
    'ד': 'd',
    'ה': 'h',
    'ו': 'v',
    'ז': 'z',
    'ח': 'ch',
    'ט': 't',
    'י': (c) => this.yod(c),
    'כּ': 'k', 'ךּ': 'k', 'כ': 'ch', 'ך': 'ch',
    'ל': 'l',
    'מ': 'm', 'ם': 'm',
    'נ': 'n', 'ן': 'n',
    'ס': 's',
    'ע': (c) => this.alephAyin(c),
    'פּ': 'p', 'ףּ': 'p', 'פ': 'f', 'ף': 'f',
    'צ': 'tz', 'ץ': 'tz',
    'ק': 'k',
    'ר': 'r',
    'ש': 'sh', 'שׁ': 'sh', 'שׂ': 's',
    'ת': 't', 'תּ': 't',
  };

  readonly onGeminatedConsonant: SyllablePartMatcher<Consonant, string> = {
    '': '', // Always ignore gemination
  };

  readonly onVowel: SyllablePartMatcher<Vowel, string, 'א'> = {
    'אְ': '’',
    'אֲ': 'a', 'אַ': 'a', 'אָ': 'a',
    'אֱ': 'e', 'אֶ': 'e', 'אֵ': 'e', 'אֵי': 'ei',
    'אִ': 'i',
    'אֳ': 'o', 'אׇ': 'o', 'אֺ': 'o', 'אֹ': 'o',
    'אֻ': 'u', 'אוּ': 'u',
  };

  readonly onHebrewMark: SyllablePartMatcher<HebrewMark, string, 'א'> = {
    'אֽ': 'ֽ', // preserve a meteg
    '': (m) => this.mark(m),
  };

  readonly onNonHebrew: SyllablePartMatcher<NonHebrew, string, 'א'> = {
    '': (n) => n.text, // pass along anything non-Hebrew
  };

  readonly onSyllablePart = (acc?: string, part?: SyllablePart): string => {
    return (acc ?? '') + (part?.apply(this) ?? '');
  };

  readonly onSyllable = (acc?: string, syl?: Syllable): string => {
    const [lhs, rhs] = [acc ?? '', syl?.apply(this) ?? ''];
    return lhs + this.separator(lhs, rhs) + rhs;
  };

  readonly divineName = adonaiOrElohim;

  // -----------------------------------------------------------------
  //  Helper functions for SyllablePartMap and SyllableMap properties
  // -----------------------------------------------------------------

  private yod(c: Consonant): string {
    if (c.text === 'י' && c.partOfCoda) {
      // word-final 'יו' as 'v' instead of 'yv'
      if (c.syllable.isFinal && c.syllable.coda.length === 2 &&
          c.syllable.coda[1].text === 'ו') {
        return '';
      }
      // syllable-final 'ay' as 'ai'
      const v = c.syllable.nucleus;
      if (v.at(-1)?.apply(this) === 'a') {
        return 'i';
      }
    }
    // Otherwise, always 'y'
    return 'y';
  }

  private alephAyin(c: Consonant): string {
    // Don't transliterate if all syllables are already separated, we're in
    // the coda, or we're in the first syllable of the word
    if (this.syllableSeparator || c.partOfCoda || !c.syllable.prev) {
      return '';
    }
    // Don't transliterate if the previous syllable already ends in an
    // apostrophe due to a vocal sheva
    if (c.syllable.prev.coda.length == 0 &&
        c.syllable.prev.nucleus.at(-1)?.apply(this).at(-1) === '’') {
      return '';
    }
    // Otherwise, always an apostrophe
    return '’';
  }

  private ashkenaziHoylem(v: Vowel): string {
    // Just 'o' if the remainder of this syllable already starts with a 'y'
    if (v.syllable.coda[0]?.apply(this).startsWith('y')) {
      return 'o';
    }
    // Just 'o' if not all syllables are separated and the next syllable
    // already starts with a 'y'
    if (!this.syllableSeparator &&
        v.syllable.next?.onset[0]?.apply(this).startsWith('y')) {
      return 'o';
    }
    // Otherwise, always 'oy'
    return 'oy';
  }

  private mark(m: HebrewMark): string {
    // Only preserve taamim and punctuation
    const re = `[${taamim.source.slice(1, -1)}` +
                `${punctuation.source.slice(1, -1)}]`;
    return new RegExp(re, 'u').test(m.text) ? m.text : '';
  }

  // The separator between two transliterated syllables - usually
  // `syllableSeparator`, but always a middle dot if simply concatenating the
  // two would result in a `digraph` that already exists in `onConsonant`
  // (which would have created ambiguity)
  private separator(lhs: string, rhs: string): string {
    if (lhs.length == 0 || rhs.length == 0) { return ''; }
    const possibleDigraph = lhs[lhs.length - 1] + rhs[0];
    return this.digraphs.has(possibleDigraph) ? '·' : this.syllableSeparator;
  }

  // ------------------
  //  Managing options
  // ------------------

  constructor() {
    this.update();
  }

  // Update the transliteration after changing `opts`
  update(): void {
    const boldAccents = this.boldAccents;
    const isAshkenazi = this.isAshkenazi;

    this.syllabificationOptions.wawShureq =
      this.opts.wawShureq !== optionDefaults.wawShureq;

    this.onConsonant['ח'] = this.opts.het;
    this.onConsonant['כ'] = this.opts.khaf;
    this.onConsonant['ך'] = this.opts.khaf;
    this.onConsonant['ת'] = isAshkenazi ? 's' : 't';

    this.onVowel['אְ']  = this.opts.vocalSheva;
    this.onVowel['אֵ']  = this.opts.tsere;
    this.onVowel['אֵי'] = this.opts.tsereYod;
    this.onVowel['אָ']  = isAshkenazi ? 'o' : 'a';
    this.onVowel['אֺ']  = isAshkenazi ? (v) => this.ashkenaziHoylem(v) : 'o';
    this.onVowel['אֹ']  = isAshkenazi ? (v) => this.ashkenaziHoylem(v) : 'o';

    this.onHebrewMark['־'] = boldAccents ? ''  : '־';
    this.onHebrewMark['׀'] = boldAccents ? '|' : '׀';
    this.onHebrewMark['׃'] = boldAccents ? ':' : '׃';
    this.onHebrewMark['׆'] = boldAccents ? ''  : '׆';
    this.onHebrewMark['']  = boldAccents ? ''  : (m) => this.mark(m);

    this.digraphs = new Set(Object.values(this.onConsonant).filter(
      (c): c is string => typeof c === 'string' && c.length === 2));
  }

  // Some properties derived from options
  get syllableSeparator() {
    return this.opts.betweenSyllables !== '’' ? this.opts.betweenSyllables
                                              : '';
  }
  get boldAccents() {
    return this.opts.accents === ACCENT_BOLD;
  }
  get isAshkenazi() {
    return this.opts.ashkenazi !== optionDefaults.ashkenazi;
  }

  // ---------------------------------------------------
  //  Utility functions for other parts of the codebase
  // ---------------------------------------------------

  // Gets the syllable separators between each syllable and its next neighbor,
  // given a list of already-transliterated syllables
  syllableSeparators(syls: readonly string[]): string[] {
    return syls.slice(1).map((syl, i) =>
      this.separator(syls[i].slice(-1), syl.slice(0, 1)));
  }

  // Expand within a label any strings of the form `${key}`, where `key` can
  // refer to the current value of another option or one of this object's
  // properties
  expandLabel(label: Label): Label {
    return (typeof label === 'string' ? [label] : label).map((segment) => {
      if (typeof segment !== 'string') { return segment; }
      const schemeValues = this as Record<string, any>;
      const optionsValues = this.opts as Record<string, any>;
      return segment.replace(/\$\{(\w+)\}/g, (_, key: string) =>
        String(key in this ? schemeValues[key] : optionsValues[key]));
    });
  }
}

// =========================================================
//  Saving and restoring options [GENERATED ENTIRELY BY AI]
// =========================================================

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

// Apply the saved options to `scheme`, for a page with no options panel
export function loadSavedOptions(scheme: Transliteration): void {
  loadState(scheme.opts);
  scheme.update();
}
