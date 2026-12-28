# [ttTikkun](https://www.yacavone.net/ttTikkun/)

An online [<ins>Tikkun</ins>](https://en.wikipedia.org/wiki/Tikkun_(book)) with <ins>t</ins>ransliteration and <ins>t</ins>ranslation!

At its heart, this project is just a very careful combination of the following excellent sources:
- [tikkun.io](https://github.com/akivajgordon/tikkun.io#readme) for the Hebrew text and its layout
- [havarotjs](https://github.com/charlesLoder/havarotjs#readme) for generating the [custom transliteration](https://www.yacavone.net/ttTikkun/transliterate)
- The [unfoldingWord Literal Text](https://git.door43.org/unfoldingWord/en_ult.git) for the English translation
- [hebcal-leyning](https://github.com/hebcal/hebcal-leyning#readme) and [hebcal-triennial](https://github.com/hebcal/hebcal-triennial#readme) for the weekly and holiday readings

## AI Disclosure

Generative AI was used in the creation of this project.

For the typescript files in `./src`, I tried very hard to clearly delineate code which is my work (often with help from googling, of course) and code which the machine wrote and I just briefly reviewed. Sections in the latter category usually either derive more-or-less mindlessly from a spec or in some way manage the user's interactions with things like hovering, infinite scrolling, or the nav bar - which if I had to deal with myself I think would have resulted in me quitting the project.

Most AI-written code is kept in the `src/ai` and `src/transliterate/ai` directories. In a few other places, AI-generated code is marked with comments, for example in `src/page.ts`:
```ts
// [THIS FUNCTION WAS GENERATED MOSTLY BY AI]
```

For the Python sub-project (see below), there is no clear line - although a careful reader could probably pick out most of the AI code based on its comments. The reason for this is that using AI to revive some old (extremely messy) code I wrote years ago which I never wanted to touch again was how this project got started.

## Sub-project: tikkunio_plus_unfoldingWord

[akivajgordon/tikkun.io](https://github.com/akivajgordon/tikkun.io) combined word-by-word with the [unfoldingWord](https://unfoldingword.org/for-translators/content/) [Literal Text](https://git.door43.org/unfoldingWord/en_ult) translation and [Hebrew Bible](https://git.door43.org/unfoldingWord/hbo_uhb) text.

### Dependencies

- Python 3
- Poetry

### Installation

```
$ poetry install
```

### Usage

Unless the goal is just to test a change in the main combine script, first run:
```
$ git submodule update --init --remote
$ poetry run pull-clean-ult
```

You can see a summary of the results in [`textSources/en_ult_clean/README.md`](textSources/en_ult_clean/README.md).

Then run the following to re-generate `src/data`:
```
$ poetry run combine
```
