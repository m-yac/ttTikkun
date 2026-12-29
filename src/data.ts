import * as z from 'zod'; 

// ======================================
//  Schema for `src/data/pages/*/*.json`
// ======================================

/**
 * A reference that links an `EnChunk` to a Hebrew word - either:
 * - A word at a specific index within this part
 * - A word at a specific index in a different part
 * - An indicator that this `EnChunk` either continues in the next part or
 *   is continued from the previous part (depending on its position)
 * In either of the first two cases, if this `EnChunk` only translates one of
 * the segments of that word, `segment` is its index (see `LineData.segments`)
 */
export type WordRef 
  = { type: 'word', word: number, segment?: number }
  | { type: 'ref', page: number, line: number, part: number, word: number,
      segment?: number }
  | { type: 'continued' };
const WordRef = z.union([
  z.int(),
  z.tuple([z.int(), z.int()]),
  z.tuple([z.int(), z.int(), z.int(), z.int()]),
  z.tuple([z.int(), z.int(), z.int(), z.int(), z.int()]),
  z.tuple([])
]).transform((v): WordRef => {
  if (typeof v === 'number') {
    return { type: 'word', word: v };
  }
  if (v.length === 2) {
    return { type: 'word', word: v[0], segment: v[1] };
  }
  if (v.length !== 0) {
    return { type: 'ref', page: v[0], line: v[1], part: v[2], word: v[3],
             segment: v[4] };
  }
  return { type: 'continued' };
});

/**
 * A chunk of English text that is linked to some number of Hebrew words
 */
export type EnChunk = z.infer<typeof EnChunk>;
const EnChunk =
  z.tuple([z.string(), z.array(WordRef)], z.array(z.string()))
   .transform(([text, refs, ...footnotes]) => ({
    text, refs, footnotes: footnotes.flat(),
   }));

/**
 * A sequence where each is a strong's number and/or UHB morphology code
 */
export type Morph = z.infer<typeof Morph>;
const Morph = z.string().transform((codes) => codes.split('|'));

/**
 * A run of Hebrew words and linked English words, along with:
 * - The `Morph` for each segment of each Hebrew word (see `LineData.segments`)
 * - The index of the `VersesEntry` in `Line.verses` that it is a part of
 */
export type Part = z.infer<typeof Part>;
const Part = z.object({
  he: z.array(z.string()),
  en: z.array(EnChunk),
  uhb: z.array(Morph),
  verseIndex: z.int().nonnegative(),
});

/**
 * A fragment of text which is not broken up by columns, setuma breaks, or line
 * breaks - consisting of some number of `Part`s (may be zero)
 */
export type Fragment = z.infer<typeof Fragment>;
const Fragment = z.array(Part);

/**
 * Some number of `Fragment`s, formatted either as two columns (each of which may
 * itself have setuma breaks), as a single column with setuma break(s), or as a
 * single unbroken line
 */
export type Text
  = { format: 'columns', columns: [ Fragment[], Fragment[] ] }
  | { format: 'setuma',  columns: [ [Fragment, Fragment, ...Fragment[]] ] }
  | { format: 'line',    columns: [ [Fragment] ] };
const Text = z.union([
  z.tuple([z.array(Fragment).nonempty(), z.array(Fragment).nonempty()]),
  z.tuple([z.array(Fragment).nonempty()])
]).transform((columns): Text => {
  if (columns.length === 2) {
    return { format: 'columns', columns: columns }
  }
  const [[fragment0, ...fragments1]] = columns;
  if (fragments1.length === 0) {
    return { format: 'line', columns: [[fragment0]] }    
  }
  const [fragment1, ...fragments2] = fragments1;
  return { format: 'setuma', columns: [[fragment0, fragment1, ...fragments2]] }
});

/**
 * A verse, as an aliyah's first or last
 */
export interface VerseRef {
  book: number;
  chapter: number;
  verse: number;
}

/**
 * A reference to a verse within a `Line`:
 * - The verse's book, chapter, and verse
 * - The index into the full verse's words that corresponds to the first word
 *   of this verse in the `Line` (i.e. `indexOfFirstWord` is `0` only when the
 *   first word of the `Line` is also the first word of the verse, and
 *   otherwise is higher)
 */
export interface VersesEntry extends VerseRef {
  indexOfFirstWord: number;
};
const VersesEntry = z.object({
  book: z.int().positive(),
  chapter: z.int().positive(),
  verse: z.int().positive(),
  indexOfFirstWord: z.int().nonnegative(),
});

/**
 * Trope option for the decalogue 
 */
export type DecTrope = 'lower' | 'upper';

/**
 * A line, consisting of:
 * - Text broken into columns, setuma breaks, and fragments
 * - The list of `VersesEntry`s that this line includes
 * - Whether this line ends in a petucha break
 * - Any words divided into segments, as the index of the word in the line and
 *   the index of the consonant each segment but the first starts at
 * - Any letters with a special appearance, as the index of their word in the
 *   line and of their consonant in that word
 * - Any marks with a special attribute, namely a paseq (as opposed to a
 *   legarmeh), a paseq character representing a remote legarmeh, a silluq
 *   which comes before another meteg in its word, or an implied maqaf
 * - For the decalogue, how to replace words with just lower or upper trope
 */
export type LineData = z.infer<typeof LineData>;
const LineData = z.object({
  text: Text,
  verses: z.array(VersesEntry),
  isPetucha: z.boolean(),
  segments: z.array(z.object({
    word: z.int().nonnegative(),
    starts: z.array(z.int().positive()),
  })).default([]),
  specialLetters: z.array(z.object({
    word: z.int().nonnegative(),
    consonant: z.int().nonnegative(),
    type: z.enum(['big', 'small', 'raised']),
  })).default([]),
  specialMarks: z.array(z.object({
    word: z.int().nonnegative(),
    type: z.enum(['paseq', 'remote-legarmeh', 'early-silluq',
                  'implied-maqaf']),
  })).default([]),
  decTrope: z.array(z.object({
    word: z.int().nonnegative(),
    lower: z.string(),
    upper: z.string(),
  })).default([]),
});

/**
 * A page is an array of `Line`s, but we also store its book and index
 */
export type PageData = {
  book: Book,
  index: number,
  lines: LineData[],
};


// =================================================
//  Helper types and functions for aliyah divisions
// =================================================

export const FULL_KRIYAH = 'full';
export const TRIENNIAL_NO_PATTERN_NAME = 'Y';
export const TRIENNIAL_PATTERN_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export const ALT_PREFIX = 'alt';

/**
 * A year in the triennial system, i.e. either '1', '2', or '3'
 */
export type TriennialYear = z.infer<typeof TriennialYear>;
export const TriennialYear = z.literal(['1', '2', '3']);

/**
 * A possible name for a pattern in the triennial system, as per
 * `hebcal-triennial`
 */
export type TriennialPatternName = z.infer<typeof TriennialPatternName>;
export const TriennialPatternName = z.literal(TRIENNIAL_PATTERN_NAMES);

/**
 * A pattern in the triennial system, as per `hebcal-triennial`, where each
 * character indicates whether the two portions are read together ('T') or
 * separately ('S') during that year in the triennium
 */
export type TriennialPattern = z.infer<typeof TriennialPattern>;
export const TriennialPattern = z.templateLiteral([
  z.literal(['T', 'S']), z.literal(['T', 'S']), z.literal(['T', 'S']),
]);

/**
 * A map from `TriennialPatternName`s to `TriennialPattern`s for a particular
 * pair of parashiyot
 */
export type TriennialPatternMap = z.infer<typeof TriennialPatternMap>;
export const TriennialPatternMap =
  z.partialRecord(z.literal(TRIENNIAL_PATTERN_NAMES), TriennialPattern);

// Used internally below
const TRIENNIAL_DIVISION_NAMES =
  [TRIENNIAL_NO_PATTERN_NAME, `${ALT_PREFIX}.${TRIENNIAL_NO_PATTERN_NAME}`,
   ...TRIENNIAL_PATTERN_NAMES] as const;
const TRIENNIAL_DIVISION_INFO = {} as Record<TriennialDivision, {
  year: number,
  patternName: 'Y' | TriennialPatternName,
  isAlt: boolean,
}>;
for (const name of TRIENNIAL_DIVISION_NAMES) {
  for (const year of ['1', '2', '3'] as const) {
    TRIENNIAL_DIVISION_INFO[`${name}.${year}`] = {
      year: Number(year),
      patternName: name === 'alt.Y' ? 'Y' : name,
      isAlt: name === 'alt.Y',
    };
  }
}

/**
 * A division within the triennial system, as per `hebcal-triennial`:
 * - a `TriennialPatternName` if this is a parashah that can be combined *and*
 *   which actually changes depending on whether it is combined in other years
 *   in the triennium
 * - `TRIENNIAL_NO_PATTERN_NAME` otherwise, possibly with `ALT_PREFIX` followed
 *   by a period prepended to it
 */
export type TriennialDivision = z.infer<typeof TriennialDivision>;
export const TriennialDivision =
  z.templateLiteral([z.literal(TRIENNIAL_DIVISION_NAMES), ".", TriennialYear]);

/**
 * A division of a parashah: either `FULL_KRIYAH` or a `TriennialDivision`
 */
export type Division = z.infer<typeof Division>;
export const Division = z.union([z.literal(FULL_KRIYAH), TriennialDivision]);

/**
 * Returns the number of the `TriennialYear` associated with the given
 * `TriennialDivision`, or 0 if given `FULL_KRIYAH`
 */
export function divisionYear(division: Division): number {
  return division === FULL_KRIYAH ? 0 :
         TRIENNIAL_DIVISION_INFO[division].year;
}

/**
 * Returns the `TriennialPatternName` associated with the given
 * `TriennialDivision` or `TRIENNIAL_NO_PATTERN_NAME` if it doesn't have one,
 * or `''` if given `FULL_KRIYAH`
 */
export function divisionPatternName(division: Division):
  '' | 'Y' | TriennialPatternName {
  return division === FULL_KRIYAH ? '' :
         TRIENNIAL_DIVISION_INFO[division].patternName;
}

/**
 * Returns true if given a `TriennialDivision` with `ALT_PREFIX` in its
 * associated `TriennialDivision`
 */
export function divisionIsAlt(division: Division): boolean {
  return division !== FULL_KRIYAH &&
         TRIENNIAL_DIVISION_INFO[division].isAlt;
}

/**
 * Given a `TriennialDivision` with a `TriennialPatternName` and a
 * `TriennialPatternMap` containing this division's pattern, returns the
 * indices of the years in the triennium which are split (i.e. read separately,
 * "S") besides the current year in the current pattern, or returns an empty
 * array otherwise
 */
export function splitYearIndices(
  division: Division, patterns: TriennialPatternMap
): number[] {
  const year = divisionYear(division);
  const name = divisionPatternName(division);
  const pattern = name !== '' && name !== 'Y' ? patterns[name] : undefined;
  return [...pattern ?? ''].flatMap((pattern_i, i) =>
    // if `i+1` is a split year which is not `year`, include `i+1`
    pattern_i === 'S' && i+1 !== year ? [i+1] : []);
}

/**
 * A human-readable name for a `Division`, ignoring the `TriennialPatternName`
 * when it is the only year split in its triennium as per the given map
 */
export function divisionName(
  division: Division, patterns: TriennialPatternMap
): string {
  if (division === FULL_KRIYAH) { return "Full"; }
  const patternSuffix =
    splitYearIndices(division, patterns).length !== 0 ?
    ` (${divisionPatternName(division)})` : '';
  const altSuffix = divisionIsAlt(division) ? ` Alternate` : '';
  return `Year ${divisionYear(division)}${patternSuffix}${altSuffix}`;
}

/**
 * The comparator callback function to use when ordering `Division` array:
 * always put `FULL_KRIYAH` first, then sort first by `divisionYear`, then by
 * the number of splits in that year's pattern as per `splitYearIndices`, then
 * by whether `divisionIsAlt`, then finally by `divisionPatternName`
 */
export function divisionOrder(
  patterns: TriennialPatternMap
): (a: Division, b: Division) => number {
  return (a, b) => {
    if ((a === FULL_KRIYAH) !== (b === FULL_KRIYAH)) {
      return a === FULL_KRIYAH ? -1 : 1;
    }
    return divisionYear(a) - divisionYear(b) ||
           splitYearIndices(a, patterns).length -
           splitYearIndices(b, patterns).length ||
           Number(divisionIsAlt(a)) - Number(divisionIsAlt(b)) ||
           divisionPatternName(a).localeCompare(divisionPatternName(b));
  };
}


// ===================================================
//  Helper types and functions for aliyah identifiers
// ===================================================

export const MAFTIR = 'M';
export const HAFTARAH = 'H';
export const MEGILLAH = 'G';

// Used internally below
export const ALIYOT = ['1', '2', '3', '4', '5', '6', '7', '8',
                       MAFTIR, HAFTARAH, MEGILLAH] as const;

/**
 * An aliyah: either a number from 1 to 8, `MAFTIR`, `HAFTARAH`, or `MEGILLAH`
 */
export type Aliyah = z.infer<typeof Aliyah>;
export const Aliyah = z.literal(ALIYOT);

/**
 * The comparator callback function to use when ordering an `Aliyah` array,
 * based on the order in `ALIYOT`
 */
export function aliyahOrder(a: Aliyah, b: Aliyah): number {
  return ALIYOT.indexOf(a) - ALIYOT.indexOf(b);
}

/**
 * Haftarah customs
 */
export const CUSTOMS = ['ashkenazi', 'sephardic', 'chabad'] as const;
export type Custom = z.infer<typeof Custom>;
export const Custom = z.literal(CUSTOMS);


// ======================================
//  Schema for `src/data/verses/*.json`
// ======================================

/**
 * An index into `Line.verses` for a particular line on a page
 */
export type LineVersesRef = z.infer<typeof LineVersesRef>;
const LineVersesRef = z.tuple([
  z.int().positive(),    // page
  z.int().nonnegative(), // line
  z.int().nonnegative(), // index
]).transform(([page, line, index]) => ({ page, line, index }));

/**
 * For each book, chapter, and verse, a `LineVersesRef` for each line it
 * appears in
 */
export type Verses = z.infer<typeof VerseLookup>;
const VerseLookup =
  z.partialRecord(z.int().positive(), // book
    z.partialRecord(z.int().positive(), // chapter
      z.partialRecord(z.int().positive(), // verse
        z.array(LineVersesRef))));

/**
 * Look up a `VerseRef` in a `VerseLookup`
 */
export function lookupVerseRef(
  lookup: Verses, { book, chapter, verse }: VerseRef
): LineVersesRef[] | undefined {
  return lookup[book]?.[chapter]?.[verse];
}


// ==================================
//  Schema for `src/data/books.json`
// ==================================

/**
 * The range of verses (inclusive) that define a reading
 */
export interface VerseRange {
  begin: VerseRef;
  end: VerseRef;
}
const VerseRange = z.tuple([
  z.int().positive(),            // book
  z.tuple([z.int().positive(),   // begin chapter
           z.int().positive()]), // begin verse
  z.tuple([z.int().positive(),   // end chapter
           z.int().positive()]), // end verse
]).transform(([book, [chapter0, verse0], [chapter1, verse1]]): VerseRange => ({
  begin: { book, chapter: chapter0, verse: verse0 },
  end:   { book, chapter: chapter1, verse: verse1 },
}));

/**
 * A reading, as a mapping from each `Aliyah` it has to its `VerseRange`
 */
export type Reading = z.infer<typeof Reading>;
const Reading = z.partialRecord(Aliyah, VerseRange);

/**
 * Given a `Reading`, returns the array containing each valid `Aliyah`
 */
export function aliyotOf(reading: Reading): Aliyah[] {
  return ALIYOT.filter((n) => reading[n] !== undefined);
}

/**
 * For each parashah, a map from the set of valid `Division`s of that parashah
 * to the `Reading` which that division of the parashah defines
 */
export type AliyahLookup = z.infer<typeof AliyahLookup>;
const AliyahLookup =
  z.partialRecord(z.string(), // parashah
    z.partialRecord(Division, // division
      Reading));

/**
 * Given an `AliyahLookup` and a parashah, returns the array containing each
 * valid `Division`
 */
export function divisionsOf(
  lookup: AliyahLookup, parashah: string
): Division[] {
  return Object.keys(lookup[parashah] ?? {}) as Division[];
}

/**
 * For each parashah which can be combined, its `TriennialPatternMap`
 */
export type Patterns = z.infer<typeof Patterns>;
const Patterns =
  z.partialRecord(z.string(), // parashah
    TriennialPatternMap);

/**
 * A map which associates a `Reading` with each `hebcal-leyning` holiday,
 * except for 'Sukkot Shabbat Chol ha-Moed', which is broken up into separate
 * entries as per `MAFTIR_CHOICES` in `aliyot.py` and `constants.ts`. A holiday
 * with a megillah is listed in both the Torah's and that megillah's `BookData`.
 */
export type HolidayLookup = z.infer<typeof HolidayLookup>;
const HolidayLookup =
  z.partialRecord(z.string(), // hebcal holiday
    Reading);

/**
 * Aliases listed for certain holidays in `hebcal-leyning` - for example,
 * 'Rosh Chodesh Nisan' is listed as an alias for 'Rosh Chodesh', since the
 * same general Rosh Chodesh reading is used for all months
 */
export type HolidayAliases = z.infer<typeof HolidayAliases>;
const HolidayAliases = z.partialRecord(z.string(), z.string());

/**
 * For each haftarah custom, the range of each of its parts, numbered from 1.
 * A part in a different `Book` is only listed in that book's `BookData`.
 */
export type HaftarahParts = z.infer<typeof HaftarahParts>;
const HaftarahParts =
  z.partialRecord(Custom,
    z.partialRecord(z.int().positive(), // part
      VerseRange));

/**
 * For each parashah and year of the triennial cycle (where 0 is the full
 * kriyah, see `divisionYear`), its haftarah.
 */
export type HaftarahLookup = z.infer<typeof HaftarahLookup>;
const HaftarahLookup =
  z.partialRecord(z.string(), // parashah
    z.partialRecord(z.int().nonnegative(), // year
      HaftarahParts));

/**
 * The haftarah of each holiday
 */
export type HolidayHaftarahLookup = z.infer<typeof HolidayHaftarahLookup>;
const HolidayHaftarahLookup =
  z.partialRecord(z.string(), // hebcal holiday
    HaftarahParts);

/**
 * Data about a book, specifically:
 * - How many pages it has
 * - How many lines a page normally has
 * - Which pages have a different number of lines
 * - How wide its pages were laid out to be (in em) or `null` if this needs to be
 * calculated
 * - Any runs of pages which instead all have some fixed width (in em), where any
 * wider line is squeezed to fit
 * - A mapping from aliyot of parashiyot to their readings
 * - A mapping of triennial pattern names to their patterns
 * - A mapping of `hebcal-leyning` holiday names to their readings
 * - Aliases for `hebcal-leyning` holidays
 * - A mapping from parashiyot to the parts of their haftarot
 * - A mapping from holidays to the parts of their haftarot
 */
export type BookData = z.infer<typeof BookData> & { book: Book };
const BookData = z.object({
  pageCount: z.int().positive(),
  standardNumLines: z.int().positive(),
  variantNumLines: z.record(z.int().positive(), z.int()),
  pageWidth: z.number().positive().nullable(),
  fixedWidthPages: z.array(z.object({
    first: z.int().positive(),
    last: z.int().positive(),
    width: z.number().positive(),
  })).default([]),
  aliyahLookup: AliyahLookup,
  patterns: Patterns,
  holidayLookup: HolidayLookup,
  holidayAliases: HolidayAliases,
  haftarahLookup: HaftarahLookup,
  holidayHaftarahLookup: HolidayHaftarahLookup,
});


// ==============================
//  Types for loading data files
// ==============================

/**
 * All available books
 */
export const bookNames = [
  'torah',
  'joshua', 'judges', 'samuel', 'kings',
  'isaiah', 'jeremiah', 'ezekiel',
  'hosea', 'joel', 'amos', 'obadiah', 'jonah', 'micah', 'nahum', 'habakkuk',
  'zephaniah', 'haggai', 'zechariah', 'malachi',
  'psalms', 'proverbs', 'job',
  'songs', 'ruth', 'lamentations', 'ecclesiastes', 'esther',
  'daniel', 'ezra', 'nehemiah', 'chronicles',
] as const;
export type Book = typeof bookNames[number];

/**
 * A `VerseRange` along with the `Book` it's in
 */
export type VerseRangeInBook = VerseRange & { book: Book };

/**
 * For each haftarah custom, the `VerseRangeInBook` of each of its parts
 */
export type Haftarot = Partial<Record<Custom, VerseRangeInBook[]>>;

/**
 * A bundle of a `Reading` where each `Aliyah` it contains maps to a
 * `VerseRangeInBook` instead of just a `VerseRange`, along with an entry for
 * its `Haftarot`
 */
export interface ReadingInBooks
  extends Partial<Record<Aliyah, VerseRangeInBook>> { haftarot?: Haftarot }


// =======================================
//  Loading data files
//  [THIS SECTION GENERATED MOSTLY BY AI]
// =======================================

/**
 * Convert a `Reading` from the given `Book` to a `ReadingInBooks`
 */
export function inBook(book: Book, reading: Reading): ReadingInBooks {
  const ranges: ReadingInBooks = {};
  for (const n of aliyotOf(reading)) {
    ranges[n] = { ...reading[n]!, book };
  }
  return ranges;
}

/**
 * Combine the parts of a haftarah listed in each `Book` into a single
 * `Haftarot`, or `undefined` if there are none
 */
export function combineHaftarot(
  found: readonly (readonly [Book, HaftarahParts | undefined])[]
): Haftarot | undefined {
  const haftarot: Haftarot = {};
  for (const [book, customs] of found) {
    for (const custom of CUSTOMS) {
      for (const [part, range] of Object.entries(customs?.[custom] ?? {})) {
        if (range === undefined) { continue; }
        (haftarot[custom] ??= [])[Number(part) - 1] = { ...range, book };
      }
    }
  }
  return Object.keys(haftarot).length === 0 ? undefined : haftarot;
}

/**
 * Load the `BookData` for all available books
 */
export async function loadBooks(): Promise<Record<Book, BookData>> {
  const module = await import('./data/books.json');
  const books: Record<string, unknown> = module.default;
  return Object.fromEntries(bookNames.map((book) =>
    [book, { ...BookData.parse(books[book]), book }])) as
    Record<Book, BookData>;
}

/**
 * Download the verses of a `Book` without doing anything else with them, so that
 * `loadVerses` is quick if they're ever needed
 */
export async function downloadVerses(book: Book): Promise<unknown> {
  return (await import(`./data/verses/${book}.json`)).default;
}

const verseLookups = new Map<Book, Verses>();

/**
 * Load the `VerseLookup` for a `Book`
 */
export async function loadVerses(book: Book): Promise<Verses> {
  let lookup = verseLookups.get(book);
  if (lookup === undefined) {
    const verses = await downloadVerses(book);
    // We may have been called again in the meantime
    lookup = verseLookups.get(book) ?? VerseLookup.parse(verses);
    verseLookups.set(book, lookup);
  }
  return lookup;
}

/**
 * The `VerseLookup` for a `Book`, or `undefined` if `loadVerses` hasn't finished
 * loading it. This is always loaded for any book which is being shown.
 */
export function loadedVerses(book: Book): Verses | undefined {
  return verseLookups.get(book);
}

/**
 * Given a `BookData` object, return many lines are on the given page (indexed
 * from 1)
 */
export function numLines(data: BookData, index: number): number {
  return data.variantNumLines[index] ?? data.standardNumLines;
}

/**
 * The fixed width of the given page in em (where pages are numbered from 1), or
 * `null` if it doesn't have one
 */
export function fixedPageWidth(data: BookData, index: number): number | null {
  return data.fixedWidthPages.find(({ first, last }) =>
    first <= index && index <= last)?.width ?? null;
}

const loadedPages = new Map<string, Promise<PageData>>();

/**
 * Load the `PageData` for given page (indexed from 1) from a `Book`
 */
export function loadPage(book: Book, index: number): Promise<PageData> {
  const key = `${book}/${index}`;
  let page = loadedPages.get(key);
  if (page === undefined) {
    page = import(`./data/pages/${book}/${index}.json`).then((module) =>
      z.array(LineData).transform((lines) => ({ book, index, lines }))
                       .parse(Array.from(module.default)));
    loadedPages.set(key, page);
    // Allow a page which failed to load to be tried again
    page.catch(() => loadedPages.delete(key));
  }
  return page;
}

/**
 * Returns the error thrown if any of the data does not match this scheme
 */
export async function validateData(): Promise<Error | null> {
  let books: Record<Book, BookData>;
  try {
    books = await loadBooks();
  }
  catch (e) {
    return e instanceof Error ? e : new Error(`Failed to load books:\n ${e}`);
  }
  for (const book of bookNames) {
    const data = books[book];
    try {
      await loadVerses(book);
    }
    catch (e) {
      if (e instanceof Error) {
        e.message = `Failed to load ${book}:\n` + e.message;
        return e;
      }
      return new Error(`Failed to load ${book}:\n ${e}`);
    }
    for (let i = 1; i <= data.pageCount; i++) {
      try {
        const page = await loadPage(book, i);
        if (page.lines.length !== numLines(data, i)) {
          return new Error(`Failed to load ${book} page ${i}:\n ` +
                           `expected ${numLines(data, i)} lines, ` +
                           `found ${page.lines.length}`);
        }
      }
      catch (e) {
        if (e instanceof Error) {
          e.message = `Failed to load ${book} page ${i}:\n` + e.message;
          return e;
        }
        return new Error(`Failed to load ${book} page ${i}:\n ${e}`);
      }
    }
  }
  return null;
}
