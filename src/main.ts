import { Book, loadBooks, lookupVerseRef, type VerseRef } from "./data"
import { TikkunBook } from "./ai/book";
import { pageTypes } from "./page";
import { NavBar } from "./ai/nav/bar";
import { refStart } from "./ai/nav/readings";
import { verseFromUrl } from "./ai/nav/verse";
import { fillPageTypesTable, setUpPopup } from "./ai/popup";
import { forgetSyllabified } from "./ai/makeWord";
import { loadSavedOptions, watchSavedOptions } from "./ai/savedOptions";
import { Transliteration } from "./transliteration";
import { markWhenStill, openOnClick } from "./ai/strongs";
import { highlightBook } from "./ai/verseText";

// import { validateData } from "./data";
// const e = await validateData();
// if (e !== null) { throw e; }
// console.log("No errors!")

const translit = new Transliteration();
loadSavedOptions(translit);

// Load the fonts necessary to show the popup
for (const font of ['bold 1em "Crimson Text"', 'italic 1em "Crimson Text"']) {
  document.fonts.load(font).catch(() => {});
}

const pageTypesTable =
  document.getElementById('page-types') as HTMLTableElement;
fillPageTypesTable(pageTypesTable, translit);
setUpPopup(document.getElementById('popup')!,
           document.getElementById('popup-button')!);

const books = await loadBooks();
const verse = verseFromUrl(books);

// The default starting place
const [book, ref]: [Book, VerseRef] =
  ['torah', { book: 5, chapter: 6, verse: 4 }];
  // ['torah', { book: 2, chapter: 15, verse: 1 }];
  // ['torah', { book: 5, chapter: 32, verse: 1 }];
  // ['esther', { book: 1, chapter: 9, verse: 7 }];
const defaultStart = {
  book, ...lookupVerseRef(books[book].verseLookup, ref)![0]
};

const pagesDiv = document.getElementById('pages')!;
const tikkunBook = await TikkunBook.open(
  pagesDiv, books, translit, verse?.at ?? refStart(books) ?? defaultStart,
  verse?.verse);

const navDiv = document.getElementById('nav')!;
const navBar = new NavBar(navDiv, tikkunBook, translit, defaultStart);

const resetHighlighting = highlightBook(tikkunBook, translit);
openOnClick(tikkunBook.element);
markWhenStill(tikkunBook.element);

// Update everything if the options are changed in another tab
watchSavedOptions(translit, () => {
  forgetSyllabified(translit);
  resetHighlighting();
  fillPageTypesTable(pageTypesTable, translit);
  tikkunBook.updateTransliteration();
  navBar.updateTransliteration(translit);
});

// For now, press 1,2,3,4 to choose the left page and 7,8,9,0 the right page
const leftKeys = ['1', '2', '3', '4'];
const rightKeys = ['7', '8', '9', '0'];

window.addEventListener('keydown', (event) => {
  // Ignore browser shortcuts, e.g. resetting the zoom
  if (event.metaKey || event.ctrlKey || event.altKey) { return; }
  const left = pageTypes[leftKeys.indexOf(event.key)];
  const right = pageTypes[rightKeys.indexOf(event.key)];
  if (left != undefined) { tikkunBook.updateLeftPage(left); }
  if (right != undefined) { tikkunBook.updateRightPage(right); }
});
