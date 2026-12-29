"""Which of a word's English is given to each of its prefixes and its suffix."""

from tikkunio_plus_unfoldingWord.main import ult_by_verse
from tikkunio_plus_unfoldingWord.NoIndentEncoder import NoIndent
from tikkunio_plus_unfoldingWord.affixes import (affixes_of, balance_braces, divide,
                                                 groups_of, read_affixes)
from tikkunio_plus_unfoldingWord.miqra import Word


def verse(words, chunks):
    """Divide some English, where each word is given as in the UHB, but with `|` between
    its segments, along with its morphology, and each chunk as its text and the indices of
    the words it translates. Returns the parts of each chunk, each with its Hebrew."""
    uhb = [ (word.replace('|', '\u2060'), f'He,{morph}') for word, morph in words ]
    ours = [ Word(word.replace('|', ''), (1, 1, 1)) for word, _ in words ]
    entries = [ { "en": en, "he": he, "footnotes": [] } for en, he in chunks ]
    divided = divide(entries, affixes_of(uhb, [ [i] for i in range(len(uhb)) ], ours))

    def hebrew(part):
        out = []
        for i in part["he"]:
            text = ours[i].text
            if i in part["segments"]:
                ends = [0, *divided[i], len(text)]
                k = part["segments"][i]
                text = text[ends[k]:ends[k+1]]
            out.append(text)
        return ' '.join(out)
    return [ [ (part["en"], hebrew(part)) for part in entry["parts"] ]
             for entry in entries ]


def test_each_affix_gets_its_own_english():
    assert verse([('ו|ב|בית|ו', 'C:R:Ncmsc:Sp3ms')], [("and in his house", [0])]) == \
        [[("and", 'ו'), ("in", 'ב'), ("his", 'ו'), ("house", 'בית')]]


def test_english_can_be_in_several_chunks():
    assert verse([('ו|יאמר', 'C:Vqw3ms'), ('אלהים', 'Ncmpa')],
                 [("Then", [0]), ("God", [1]), ("said,", [0])]) == \
        [[("Then", 'ו')], [("God", 'אלהים')], [("said,", 'יאמר')]]


def test_an_article_within_a_preposition_goes_with_it():
    assert verse([('ב|בית', 'Rd:Ncmsa')], [("in the house", [0])]) == \
        [[("in the", 'ב'), ("house", 'בית')]]
    # ...but there is none here
    assert verse([('ב|ימי', 'R:Ncmpc')], [("in the days of", [0])]) == \
        [[("in", 'ב'), ("the days of", 'ימי')]]


def test_an_object_marker_stays_with_its_object():
    assert verse([('את', 'To'), ('ה|שמים', 'Td:Ncmpa')], [("the heavens", [0, 1])]) == \
        [[("the", 'ה'), ("heavens", 'את שמים')]]
    assert verse([('ו|את', 'C:To')], [("and", [0])]) == [[("and", 'ו')]]


def test_a_prefix_with_no_english_stays_with_what_follows_it():
    assert verse([('ו|ה|לשנות', 'C:Td:Ncfpa')], [("and languages", [0])]) == \
        [[("and", 'ו'), ("languages", 'הלשנות')]]


def test_a_word_isnt_divided_if_all_of_its_english_could_be_a_prefix():
    assert verse([('כ|אשר', 'R:Tr')], [("when", [0])]) == [[("when", 'כאשר')]]
    assert verse([('ל|אמר', 'R:Vqc')], [("saying,", [0])]) == [[("saying,", 'לאמר')]]


def test_words_hebrew_has_nothing_for_are_skipped():
    assert verse([('כ|חלום', 'R:Ncmsa')], [("{will be} like a dream", [0])]) == \
        [[("{will be}", 'חלום'), ("like", 'כ'), ("a dream", 'חלום')]]
    assert verse([('ה|שמימ|ה', 'Td:Ncmpa:Sd')], [("to the heavens", [0])]) == \
        [[("to", 'ה'), ("the", 'ה'), ("heavens", 'שמימ')]]


def test_a_suffix_can_be_an_object_or_a_subject():
    assert verse([('ו|ישלח|הו', 'C:Vqw3ms:Sp3ms')], [("and it sent it", [0])]) == \
        [[("and", 'ו'), ("it sent", 'ישלח'), ("it", 'הו')]]
    assert verse([('ב|שמע|ו', 'R:Vqc:Sp3ms')], [("when he heard", [0])]) == \
        [[("when", 'ב'), ("he", 'ו'), ("heard", 'שמע')]]
    # ...but this "he" isn't that of the suffix
    assert verse([('ישלח|הו', 'Vqi3ms:Sp3ms')], [("he will send", [0])]) == \
        [[("he will send", 'ישלחהו')]]


def test_a_suffix_prefers_english_of_its_own_gender():
    assert verse([('ל|יולדת|ו', 'R:Vqrfsc:Sp3ms')], [("to her who bore him", [0])]) == \
        [[("to", 'ל'), ("her who bore", 'יולדת'), ("him", 'ו')]]
    assert verse([('קומת|ו', 'Ncfsc:Sp3ms')], [("her height", [0])]) == \
        [[("her", 'ו'), ("height", 'קומת')]]


def test_the_suffixes_of_a_chunk_are_in_order():
    assert verse([('בני|ו', 'Ncmpc:Sp3ms'), ('ו|בנתי|ו', 'C:Ncfpc:Sp3ms')],
                 [("his sons and his daughters", [0, 1])]) == \
        [[("his", 'ו'), ("sons and", 'בני ובנתי'), ("his", 'ו'),
          ("daughters", 'בני ובנתי')]]


def test_a_suffix_with_no_english_of_its_own_stays_with_what_precedes_it():
    assert verse([('את|ו', 'To:Sp3ms')], [("him", [0])]) == [[("him", 'אתו')]]
    assert verse([('ו|את|ו', 'C:To:Sp3ms')], [("and him", [0])]) == \
        [[("and", 'ו'), ("him", 'אתו')]]
    assert verse([('אדנ|י', 'Ncmpc:Sp1cs')], [("the Lord", [0])]) == \
        [[("the Lord", 'אדני')]]


def test_a_preposition_can_be_the_english_of_all_but_the_suffix():
    assert verse([('ו|ל|פני|ו', 'C:R:Ncbpc:Sp3ms')], [("and before him", [0])]) == \
        [[("and", 'ו'), ("before", 'לפני'), ("him", 'ו')]]


def test_implied_english_isnt_that_of_a_suffix():
    assert verse([('אי|ו', 'Ti:Sp3ms')], [("Where {is he}?", [0])]) == \
        [[("Where {is he}?", 'איו')]]


def test_words_which_are_read_with_no_prefix_arent_divided():
    uhb = [('ב\u2060ירדן', 'He,R:Np')]
    assert affixes_of(uhb, [[0]], [Word('בירדן#[הירדן]', (1, 1, 1))]) == {}
    assert affixes_of(uhb, [[0]], [Word('בירדן', (1, 1, 1))]).keys() == {0}


def test_a_suffix_has_to_start_at_the_same_place_however_a_word_is_read():
    uhb = [('יד\u2060ו', 'He,Ncbsc:Sp3ms')]
    assert affixes_of(uhb, [[0]], [Word('ידו#[ידיו]', (1, 1, 1))]) == {}
    # It can still be spelled differently than in the UHB
    assert affixes_of(uhb, [[0]], [Word('ידיו', (1, 1, 1))])[0].suffix.start == 3


def test_only_prefixes_are_read_as_prefixes():
    assert read_affixes('עמ\u2060ו', 'He,R:Sp3ms').prefixes == []
    assert read_affixes('בית\u2060ו', 'He,Ncmsc:Sp3ms').prefixes == []
    assert [ letter for letter, _ in read_affixes('ל\u2060ו', 'He,R:Sp3ms').prefixes ] \
        == ['ל']


def test_only_suffixes_with_english_are_read_as_suffixes():
    assert read_affixes('בית\u2060ו', 'He,Ncmsc:Sp3ms').suffix.letters == 'ו'
    # This is what's left of the word after its prefix, and these have no English
    assert read_affixes('ל\u2060ו', 'He,R:Sp3ms').suffix is None
    assert read_affixes('תדעו\u2060ן', 'He,Vqi2mp:Sn') is None
    assert read_affixes('לכ\u2060ה', 'He,Vqv2ms:Sh') is None


def test_braces_are_closed_wherever_they_are_divided():
    assert balance_braces(["{in", "the}", "house"]) == ["{in}", "{the}", "house"]


def test_entries_are_grouped_by_any_word_in_common():
    a, b, c, d = [ { "he": he } for he in [[0], [1], [0, 1], [2]] ]
    assert [ group for group in groups_of([a, b, c, d]) ] == [[a, b, c], [d]]


def test_segments_are_written_last_in_each_ref():
    """From the fragment a word is in, and from another"""
    entries = [ { "en": "and he said", "he": [1], "footnotes": ["note"] },
                { "en": "God", "he": [0], "footnotes": [] } ]
    divide(entries, affixes_of([('אלהים', 'He,N'), ('ו\u2060יאמר', 'He,C:V')],
                                [[0], [1]],
                                [Word('אלהים', (1, 1, 1)), Word('ויאמר', (1, 1, 1))]))
    near, far = [ { "he": NoIndent([word]), "en": NoIndent([]) }
                  for word in ['אלהים', 'ויאמר'] ]
    ult_by_verse(entries, { 0: [1, 0, 0, 0], 1: [1, 1, 0, 0] },
                 { 0: (near, [1, 0, 0]), 1: (far, [1, 1, 0]) })
    written = near["en"].value + far["en"].value
    assert [ text for text, *_ in written ] == ["and", "he said", "God"]
    assert { tuple(he[0]) if isinstance(he[0], list) else he[0]
             for _, he, *_ in written[:2] } in [ { (0, 0), (0, 1) },
                                                 { (1, 1, 0, 0, 0), (1, 1, 0, 0, 1) } ]
    assert [ rest for _, _, *rest in written ] == [[], [["note"]], []]
