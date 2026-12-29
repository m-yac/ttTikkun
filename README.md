# [ttTikkun](https://www.yacavone.net/ttTikkun/)

An online [<ins>Tikkun</ins>](https://en.wikipedia.org/wiki/Tikkun_(book)) with <ins>t</ins>ransliteration and <ins>t</ins>ranslation!

At its heart, this project is just a very careful combination of the following excellent sources:
- [tikkun.io](https://github.com/akivajgordon/tikkun.io#readme) for the layout of the Torah and Esther
- [Miqra according to the Masorah](https://en.wikisource.org/wiki/User:Dovi/Miqra_according_to_the_Masorah) from Hebrew Wikisource, via [MAM-basics](https://github.com/bdenckla/MAM-basics/tree/main/MAM-parsed#readme), for the Hebrew text of every book
- [havarotjs](https://github.com/charlesLoder/havarotjs#readme) for generating the [custom transliteration](https://www.yacavone.net/ttTikkun/transliterate)
- The [unfoldingWord Literal Text](https://git.door43.org/unfoldingWord/en_ult#readme) for the English translation, here split up and re-aligned to match the Hebrew word-by-word (The original work by unfoldingWord is available from [unfoldingword.org/ult](https://www.unfoldingword.org/ult))
- [hebcal-leyning](https://github.com/hebcal/hebcal-leyning#readme) and [hebcal-triennial](https://github.com/hebcal/hebcal-triennial#readme) for the weekly and holiday readings

Information about layout decisions which may differ from the sources above can be found in [`SPECIAL_LAYOUTS.md`](SPECIAL_LAYOUTS.md).

## AI Disclosure

Generative AI was used in the creation of this project.

For the typescript files in `./src`, I tried very hard to clearly delineate code which is my work (often with help from googling, of course) and code which the machine wrote and I just briefly reviewed. Sections in the latter category usually either derive more-or-less mindlessly from a spec or in some way manage the user's interactions with things like hovering, infinite scrolling, or the nav bar - which if I had to deal with myself I think would have resulted in me quitting the project.

Most AI-written code is kept in the `src/ai` and `src/transliterate/ai` directories. In a few other places, AI-generated code is marked with comments, for example in `src/page.ts`:
```ts
// [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
```

For the Python sub-project (see below), there is no clear line - although a careful reader could probably pick out most of the AI code based on its comments. The reason for this is that using AI to revive some old (extremely messy) code I wrote years ago which I never wanted to touch again was how this project got started.

## Sub-project: tikkunio_plus_unfoldingWord

The text of [Miqra according to the Masorah](https://en.wikisource.org/wiki/User:Dovi/Miqra_according_to_the_Masorah), laid out as in [akivajgordon/tikkun.io](https://github.com/akivajgordon/tikkun.io), and combined word-by-word with the [unfoldingWord](https://unfoldingword.org/for-translators/content/) [Literal Text](https://git.door43.org/unfoldingWord/en_ult) translation and [Hebrew Bible](https://git.door43.org/unfoldingWord/hbo_uhb) text.

### Dependencies

- Python 3
- Poetry

### Installation

```
$ poetry install
```

The Hebrew text is from `MAM-basics`, which is over 1 GB, but we only need 13 MB of it. So before getting the rest of the submodules, run:
```
$ git clone --depth 1 --filter=blob:none --sparse https://github.com/bdenckla/MAM-basics textSources/MAM-basics
$ git -C textSources/MAM-basics sparse-checkout set MAM-parsed/plus
$ git submodule update --init
```

### Usage

To update every source to its latest version, run:
```
$ git submodule update --init --remote
```

Then run the following to re-generate `src/data`:
```
$ poetry run combine
```
