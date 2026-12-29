"""Generate the compressed fonts in `src/fonts/web` which the website uses."""

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

from .constants import en_font_p, fonts_p, he_font_p

web_fonts_p = fonts_p / 'web'

# The only characters kept in Amstelvar: Latin, and general punctuation
EN_CHARS = [*range(0x20, 0x180), *range(0x2010, 0x2040)]

# The only axis kept is `wdth`, for squeezing lines (see `minFontStretch` in
# `src/page.ts`). `opsz` is the size in px of the text of a page, which is what
# browsers would set it to, and the axes not listed here keep their defaults.
EN_AXES = {'wdth': (50, 100), 'opsz': 18, 'XOPQ': 150, 'YOPQ': 95, 'GRAD': 160}


def save(font: TTFont, name: str) -> None:
    font.flavor = 'woff2'
    path = web_fonts_p / f'{name}.woff2'
    font.save(path)
    print(f'{path.name}: {path.stat().st_size / 1000:.0f} kB')


def english_font() -> TTFont:
    font = TTFont(en_font_p)
    options = subset.Options()
    options.layout_features = ['*']
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=EN_CHARS)
    subsetter.subset(font)
    # `None` pins an axis to its default
    axes = {axis.axisTag: None for axis in font['fvar'].axes}
    return instancer.instantiateVariableFont(font, axes | EN_AXES)


def main() -> None:
    web_fonts_p.mkdir(exist_ok=True)
    # The Hebrew fonts are only compressed, and otherwise unchanged
    save(TTFont(he_font_p), 'ShlomoStam')
    save(TTFont(fonts_p / 'Shlomo' / 'Shlomo.ttf'), 'Shlomo')
    save(TTFont(fonts_p / 'Bitter-Hebrew-Regular.ttf'), 'Bitter-Hebrew-Regular')
    save(english_font(), 'Amstelvar')


if __name__ == '__main__':
    main()
