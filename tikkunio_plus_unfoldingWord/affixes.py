"""Match the English of each word with only the part of it that it translates: one of its
prefixes, its suffix, or the rest of it.

The ULT aligns its English with whole Hebrew words, so ובביתו is all of "and in his
house". The UHB does say which letters of a word are prefixes though, so from the start of
the English of a word, we look for something each prefix could mean (see
`PREFIX_ENGLISH`), in order. The word is then divided into segments: each prefix which was
found, the rest of the word, and its suffix if that was found:

    ו | ב | בית | ו        and | in | house | his

The UHB also says which letters are a suffix, and which person it is (see
`SUFFIX_ENGLISH`). Its English can be on either side of that of the rest of the word, so it
is looked for anywhere in the English of that word which isn't that of a prefix.

A prefix which isn't found (usually because English has no word for it) is left in the
same segment as whatever comes after it, and a suffix which isn't found in the same segment
as whatever comes before it.
"""

import re
from collections import Counter
from dataclasses import dataclass

from .constants import (ARTICLE_BEFORE_NOUN, ARTICLE_BEFORE_VERB, BEFORE_ARTICLE,
                        BEFORE_PREFIX, DIRECTIONAL_ENGLISH, MAX_BEFORE_PREFIX,
                        PREFIX_ENGLISH, QUESTION_ENGLISH, SUFFIX_ENGLISH)

# How the UHB marks a prefix which asks a question, a preposition along with an article, and
# the marker of a direct object (את)
QUESTION, WITH_ARTICLE, OBJECT_MARKER = 'Ti', 'Rd', 'To'

# The prefixes which are prepositions
PREPOSITIONS = 'בכלמ'

# How the UHB marks a suffix which is a pronoun, as its person, gender, and number, and the
# ה which means "to". Any other suffix has no English.
PRONOUN, DIRECTIONAL = re.compile('Sp([123])([mfcb]*)([sp])'), 'Sd'


@dataclass
class Suffix:
    """The suffix of a word"""
    letters: str
    # What it can mean, as sets of tuples of words, from the most to the least preferred
    meanings: list[set[tuple[str, ...]]]
    # Whether its English comes after that of the rest of the word, i.e. it's an object
    comes_last: bool
    # The index of the consonant of our word which it starts at (see `affixes_of`)
    start: int | None = None


@dataclass
class Affixes:
    """The prefixes and suffix of a word"""
    # The letter of each, and what it can mean, as tuples of words
    prefixes: list[tuple[str, set[tuple[str, ...]]]]
    # The index of any which asks a question
    questions: set[int]
    # Whether the rest of the word is just את, which has no English
    only_marks_object: bool
    suffix: Suffix | None = None


def consonants(word):
    return re.sub('[^א-ת]', '', word)


def meanings(letter, morph, rest, rest_morph):
    """Everything a prefix can mean, given what comes after it in the word"""
    if morph == QUESTION:
        return { (word,) for word in QUESTION_ENGLISH }
    phrases = list(PREFIX_ENGLISH[letter])
    if letter == 'ה':
        phrases += ARTICLE_BEFORE_NOUN if rest_morph[0] == 'N' else \
                   ARTICLE_BEFORE_VERB if rest_morph[0] == 'V' else []
    # This is all of לפי and כפי
    if rest == 'פי':
        phrases = [ phrase for phrase in phrases if phrase != 'according to' ]
    if morph == WITH_ARTICLE:
        phrases += [ f'{phrase} the' for phrase in phrases ]
    return { tuple(phrase.split()) for phrase in phrases }


def read_suffix(letters, morph, stem_morph):
    """The `Suffix` with the given letters, or `None` if it has no English, given the
    morphology of what comes before it in the word"""
    if morph == DIRECTIONAL:
        return Suffix(letters, [{ (word,) for word in DIRECTIONAL_ENGLISH }], False)
    pronoun = PRONOUN.match(morph)
    if pronoun is None:
        return None
    person, gender, number = pronoun.groups()
    # A verb's form is the third letter: `r` and `s` are participles, which can be used as
    # nouns, and `a` and `c` are infinitives. Except after any other verb or את, a suffix
    # can be translated as a subject (e.g. "when he heard" for בשמעו).
    is_verb, form = stem_morph[0] == 'V', stem_morph[2:3]
    if stem_morph[0] in ['N', 'A'] or (is_verb and form in ['r', 's']):
        uses = ['possessive', 'object', 'subject']
    elif stem_morph == OBJECT_MARKER or (is_verb and form not in ['a', 'c']):
        uses = ['object', 'possessive']
    else:
        uses = ['object', 'possessive', 'subject']
    # The ULT doesn't always keep the number or gender of the third person, and ממנו is always
    # marked as "from us", even where it's "from him"
    people = [person + (gender if person == '3' and number == 's' else '') + number]
    if person == '3' or (people == ['1p'] and stem_morph[0] == 'R'):
        people.append('3')
    phrases = [ [ phrase for key, english in SUFFIX_ENGLISH.items() if key.startswith(who)
                  for phrase in english[use] ] for who in people for use in uses ]
    return Suffix(letters, [ { tuple(phrase.split()) for phrase in tier }
                             for tier in phrases ], uses[0] == 'object')


def read_affixes(word, morph):
    """The `Affixes` of a word of the UHB, or `None` if it has none"""
    segments = [ consonants(segment) for segment in word.split('\u2060') ]
    morphs = morph.split(',', 1)[-1].split(':')
    # These don't match for a few ketivs
    if len(segments) != len(morphs):
        return None
    n = 0
    while n < len(segments) - 1 and segments[n] in PREFIX_ENGLISH and \
          morphs[n][:1] in ['C', 'R', 'T']:
        n += 1
    # If there's nothing between them (e.g. לו), the suffix is just the rest of the word
    suffix = read_suffix(segments[-1], morphs[-1], morphs[-2]) \
        if n < len(segments) - 1 and segments[-1] != '' else None
    if n == 0 and suffix is None:
        return None
    return Affixes([ (segments[k], meanings(segments[k], morphs[k],
                                            segments[n], morphs[n])) for k in range(n) ],
                   { k for k in range(n) if morphs[k] == QUESTION },
                   morphs[n] == OBJECT_MARKER, suffix)


def affixes_of(uhb_words, matched, words):
    """The `Affixes` of each of our words which has any, by its index in `words`, given
    each word of the UHB as `(word, morphology)`, and which of ours it is matched with"""
    times_matched = Counter(i for indices in matched for i in indices)
    found = {}
    for (word, morph), indices in zip(uhb_words, matched):
        affixes = read_affixes(word, morph)
        # Leave out any word which is divided from others differently in our text
        if affixes is None or len(indices) != 1 or times_matched[indices[0]] != 1:
            continue
        # Our word can be spelled differently, or be read differently than it's written
        letters = ''.join(letter for letter, _ in affixes.prefixes)
        ours = words[indices[0]]
        texts = [consonants(ours.ktiv), consonants(ours.kri)]
        if not all(len(text) > len(letters) and text.startswith(letters)
                   for text in texts):
            continue
        # As segments are counted from the start of a word, its suffix also has to start at
        # the same place in both
        suffix = affixes.suffix
        if suffix is not None and not (len(texts[0]) == len(texts[1]) and all(
                len(text) > len(letters) + len(suffix.letters) and
                text.endswith(suffix.letters) for text in texts)):
            affixes.suffix = suffix = None
        if suffix is not None:
            suffix.start = len(texts[0]) - len(suffix.letters)
        if affixes.prefixes or suffix is not None:
            found[indices[0]] = affixes
    return found


def groups_of(entries):
    """The entries which are linked, directly or not, by having a word in common"""
    groups = []
    for entry in entries:
        joined, words = [entry], set(entry["he"])
        apart = []
        for others, in_others in groups:
            if words & in_others:
                joined, words = others + joined, words | in_others
            else:
                apart.append((others, in_others))
        groups = apart + [(joined, words)]
    order = { id(entry): n for n, entry in enumerate(entries) }
    return [ sorted(group, key=lambda entry: order[id(entry)]) for group, _ in groups ]


def in_braces(tokens):
    """Whether each token is at least partly in braces, i.e. is only implied"""
    found, depth = [], 0
    for token in tokens:
        found.append(depth > 0 or '{' in token)
        depth += token.count('{') - token.count('}')
    return found


def plain_text(token):
    """A token of English without any punctuation around it"""
    return re.sub(r"[^a-zא-ת'’-]", '', token.lower()).strip("'’-")


def find_prefixes(chunks, prefixes):
    """Where the English of each prefix is, as (start, end) or `None`, given the tokens of
    each chunk of English, and for each prefix, its letter, its meanings, and whether it
    asks a question.

    What is found is always in order, and always starts a chunk or comes right after the
    last prefix, except for any words in between which Hebrew has nothing for. Of every way
    to do this, this finds the most prefixes, and then the earliest."""
    tokens = [ token for chunk in chunks for token in chunk ]
    plain = [ plain_text(token) for token in tokens ]
    implied = in_braces(tokens)
    chunk_starts = [ sum(map(len, chunks[:n])) for n in range(len(chunks)) ]

    def can_skip(j, letter, asks):
        return implied[j] or (not asks and (
            plain[j] in BEFORE_PREFIX or (letter == 'ה' and plain[j] in BEFORE_ARTICLE)))

    def places(prefix, at):
        letter, phrases, asks = prefix
        for start in sorted({at, *(start for start in chunk_starts if start > at)}):
            for begin in range(start, min(start + MAX_BEFORE_PREFIX + 1, len(plain))):
                if begin > start and not can_skip(begin - 1, letter, asks):
                    break
                longest = max((len(phrase) for phrase in phrases
                               if tuple(plain[begin:begin+len(phrase)]) == phrase),
                              default=0)
                if longest > 0:
                    yield begin, begin + longest
                    break

    # The best way to find each prefix from the kth on, from each token on
    best = {}
    def find(k, at):
        if k == len(prefixes):
            return (0, 0), []
        if (k, at) not in best:
            score, rest = find(k + 1, at)
            options = [(score, [None, *rest])]
            for start, end in places(prefixes[k], at):
                (count, skipped), rest = find(k + 1, end)
                options.append(((count + 1, skipped - (start - at)),
                                [(start, end), *rest]))
            best[k, at] = max(options, key=lambda option: option[0])
        return best[k, at]
    return find(0, 0)[1]


def find_suffixes(tokens, suffixes, taken):
    """Where the English of each suffix is, as (start, end) or `None`, given every token of
    English, and for each suffix, the `Suffix`, the indices of the tokens which translate its
    word, and where the English of that word's prefixes ends. None of the tokens in `taken`,
    or which are only implied, are used."""
    plain = [ plain_text(token) for token in tokens ]
    implied = in_braces(tokens)

    def places(meanings, within):
        """Everywhere any of some meanings is, leaving out any within a longer one"""
        found = []
        for start in within:
            if len(found) > 0 and start < found[-1][1]:
                continue
            ends = [ start + len(phrase) for phrase in meanings
                     if tuple(plain[start:start+len(phrase)]) == phrase and
                        all(j in within and j not in used and not implied[j]
                            for j in range(start, start + len(phrase))) ]
            if ends:
                found.append((start, max(ends)))
        return found

    used, found = set(taken), []
    for n, (suffix, within, after) in enumerate(suffixes):
        options = next((options for meanings in suffix.meanings
                        if (options := places(meanings, within))), [])
        # English which comes before that of a prefix is unlikely to be that of the suffix
        options = [ place for place in options if place[0] >= after ] or options
        if len(options) == 0:
            found.append(None)
            continue
        place = options[0]
        if suffix.comes_last:
            # Leave enough for each later word which could also be translated by these
            others = sum(any(start in later for start, _ in options)
                         for _, later, _ in suffixes[n+1:])
            place = options[max(0, len(options) - 1 - others)]
        used |= set(range(*place))
        found.append(place)
    return found


def balance_braces(texts):
    """The pieces of a chunk of English, where any braces which are open at the end of one
    are closed there, and opened again at the start of the next"""
    balanced, is_open = [], False
    for text in texts:
        text = ('{' if is_open else '') + text
        is_open = text.count('{') > text.count('}')
        balanced.append(text + ('}' if is_open else ''))
    return balanced


def divide_group(entries, affixes):
    """As `divide`, but for entries which are all linked"""
    chunks = [ entry["en"].split() for entry in entries ]
    starts = [ sum(map(len, chunks[:n])) for n in range(len(chunks)) ]
    words = sorted({ i for entry in entries for i in entry["he"] })
    listed = [ (i, k) for i in words if i in affixes
               for k in range(len(affixes[i].prefixes)) ]
    found = dict(zip(listed, find_prefixes(
        chunks, [ (*affixes[i].prefixes[k], k in affixes[i].questions)
                  for i, k in listed ])))
    found = { key: place for key, place in found.items() if place is not None }

    def taken():
        """Every token which is the English of a prefix or suffix"""
        return { j for places in [found, suffixes] for place in places.values()
                 for j in range(*place) }

    def tokens_of(i):
        return [ start + j for start, chunk, entry in zip(starts, chunks, entries)
                 if i in entry["he"] for j in range(len(chunk)) ]

    def english_left(i):
        """Whether a word has any English which isn't that of a prefix or suffix"""
        return not taken().issuperset(tokens_of(i))

    suffixes = {}
    with_suffix = [ i for i in words if i in affixes and affixes[i].suffix is not None ]
    places = find_suffixes(
        [ token for chunk in chunks for token in chunk ],
        [ (affixes[i].suffix, tokens_of(i),
           max((end for (j, _), (_, end) in found.items() if j == i), default=0))
          for i in with_suffix ], taken())
    suffixes = { i: place for i, place in zip(with_suffix, places) if place is not None }
    # If there's no English for the rest of a word, then either that of a preposition is that
    # of both (e.g. "before" for all but the suffix of לפניו), or that of its suffix is (e.g.
    # "him" for אתו). All of these are found first, since the words of a chunk share what is
    # left.
    for i in [ i for i in suffixes if not english_left(i) ]:
        k = max((k for j, k in found if j == i), default=None)
        if k is not None and affixes[i].prefixes[k][0] in PREPOSITIONS:
            del found[i, k]
        else:
            del suffixes[i]

    # If there's no English for the rest of a word, then what we found is that of the whole
    # word (e.g. "when" for כאשר), except for את
    whole = { i for i, _ in found
              if not english_left(i) and not affixes[i].only_marks_object }
    found = { (i, k): place for (i, k), place in found.items() if i not in whole }

    divided, owners = {}, {}
    # Which segment of each word is neither a prefix nor a suffix
    rest = {}
    for i in dict.fromkeys([*(i for i, _ in found), *suffixes]):
        ks = [ k for j, k in found if j == i ]
        divided[i] = [ k + 1 for k in ks ]
        rest[i] = len(ks)
        for segment, k in enumerate(ks):
            owners.update({ j: (i, segment) for j in range(*found[i, k]) })
        if i in suffixes:
            divided[i].append(affixes[i].suffix.start)
            owners.update({ j: (i, rest[i] + 1) for j in range(*suffixes[i]) })

    for start, chunk, entry in zip(starts, chunks, entries):
        # Each run of tokens which translate the same thing
        runs = []
        for j, token in enumerate(chunk, start):
            owner = owners.get(j)
            if len(runs) == 0 or runs[-1][0] != owner:
                runs.append((owner, []))
            runs[-1][1].append(token)
        if all(owner is None for owner, _ in runs) and not divided.keys() & entry["he"]:
            continue
        texts = balance_braces([ ' '.join(run) for _, run in runs ]) or [entry["en"]]
        rests = { i: rest[i] for i in entry["he"] if i in divided }
        entry["parts"] = [
            { "en": text, "footnotes": [],
              "he": entry["he"] if owner is None else [owner[0]],
              "segments": rests if owner is None else { owner[0]: owner[1] } }
            for (owner, _), text in zip(runs or [(None, [])], texts) ]
        # Any other word this translates which would otherwise have no English at all
        if all(owner is not None for owner, _ in runs):
            entry["parts"][-1]["he"] = entry["parts"][-1]["he"] + [
                i for i in entry["he"] if i not in divided and not english_left(i) ]
        entry["parts"][-1]["footnotes"] = entry["footnotes"]
    return divided


def divide(entries, affixes):
    """Divide the entries of a verse between the segments of its words, given the `Affixes`
    of each word that has any. Returns the words which are divided, each with the index of
    the consonant which each segment but the first starts at.

    What each entry is divided into is its "parts", which are entries themselves, except
    that each also has "segments": which segment it translates of each word it translates
    only one segment of. An entry which isn't divided is its own only part."""
    for entry in entries:
        entry["segments"] = {}
        entry["parts"] = [ { key: entry[key]
                             for key in ["en", "he", "footnotes", "segments"] } ]
    divided = {}
    for group in groups_of(entries):
        if any(i in affixes for entry in group for i in entry["he"]):
            divided.update(divide_group(group, affixes))
    return divided
