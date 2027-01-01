"""Makes the fonts that come along for the pages, and works out the size that lets each take the room of the site's own font.

    pip install fonttools brotli
    python tools/fonts.py ORIGINALS     the folder with the files that SOURCES names, from https://github.com/google/fonts

Writes app/src/main/assets/fonts/, and the line WIDE in font.js and in settings/themes.js.

Two things keep a page from falling apart in another font. Its letters are as wide on average as those of the site's font, in
ordinary and in bold text, and a line is exactly as high. Fonts whose letters are all as wide as an m would get tiny that way, so
they sit closer together here, and the widest ones become narrower. The browser does the rest with size-adjust and its relatives.
"""
import collections, json, os, re, sys
from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', 'app', 'src', 'main', 'assets', 'fonts')
ASSETS = os.path.join(FONTS, '..')
# What the average letter is measured with, the same as in the browser.
TEXT = re.search(r"SAMPLE = '(.*?)';", open(os.path.join(ASSETS, 'font.js'), encoding='utf8').read())[1]
# What the files from Fontsource have, and Turkish. The euro sign is in there.
LETTERS = [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x131, 0x152, 0x153, 0x2C6, 0x2DA, 0x2DC, *range(0x2013, 0x2015), *range(0x2018, 0x201B), *range(0x201C, 0x201F), 0x2020, 0x2022, 0x2026, 0x2039,
           0x203A, 0x2044, 0x20AC, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x11E, 0x11F, 0x130, 0x15E, 0x15F]
# id: {weight: (file, the font's own axes)}, closer: how much of the space between letters goes, narrower: how wide they stay
SOURCES = {
    'terminal': ({400: ('VT323-Regular.ttf', {})}, 0, 1),
    'tech': ({400: ('ShareTechMono-Regular.ttf', {})}, .03, 1),
    'mainframe': ({400: ('IBMPlexMono-Regular.ttf', {}), 700: ('IBMPlexMono-Bold.ttf', {})}, .05, 1),
    'space': ({400: ('SpaceMono-Regular.ttf', {}), 700: ('SpaceMono-Bold.ttf', {})}, .05, 1),
    'dossier': ({400: ('SpecialElite-Regular.ttf', {})}, .02, 1),
    'hardware': ({400: ('Tektur[wdth,wght].ttf', {'wght': 400, 'wdth': 100}), 700: ('Tektur[wdth,wght].ttf', {'wght': 700, 'wdth': 100})}, 0, 1),
    'cyberpunk': ({400: ('ChakraPetch-Regular.ttf', {}), 700: ('ChakraPetch-Bold.ttf', {})}, 0, 1),
    'home-computer': ({400: ('Sixtyfour[BLED,SCAN].ttf', {'SCAN': -53, 'BLED': 0})}, 0, .62),
    'arcade': ({400: ('Silkscreen-Regular.ttf', {}), 700: ('Silkscreen-Bold.ttf', {})}, 0, .8),
    'dot-matrix': ({400: ('Doto[ROND,wght].ttf', {'wght': 900, 'ROND': 0})}, .05, .92),
    # These were here before. Only the space between their letters changes.
    'courier-prime': ({400: ('CourierPrime-Regular.ttf', {}), 700: ('CourierPrime-Bold.ttf', {})}, .05, 1),
    'jetbrains-mono': ({400: ('JetBrainsMono[wght].ttf', {'wght': 400}), 700: ('JetBrainsMono[wght].ttf', {'wght': 700})}, .05, 1),
}


def width(font):
    """Of the average letter in TEXT, in parts of the text size."""
    letters, sizes = font.getBestCmap(), font['hmtx']
    found = {c: n for c, n in collections.Counter(TEXT).items() if ord(c) in letters}
    return sum(sizes[letters[ord(c)]][0] * n for c, n in found.items()) / sum(found.values()) / font['head'].unitsPerEm


def reshape(font, closer, narrower):
    """Letters that sit closer, by a part of the text size, and are narrower. Strokes going up and down get thinner with it."""
    if not closer and narrower == 1: return
    glyphs, table, sizes, off = font.getGlyphSet(), font['glyf'], font['hmtx'], round(closer * font['head'].unitsPerEm)
    new = {}
    for name in font.getGlyphOrder():
        wide = sizes[name][0]
        pen = TTGlyphPen(None) # parts that are used in several letters become part of each
        flat = DecomposingRecordingPen(glyphs); glyphs[name].draw(flat)
        flat.replay(TransformPen(pen, (narrower, 0, 0, 1, -off / 2 if wide else 0, 0)))
        new[name] = pen.glyph(), max(0, round(wide * narrower) - off) if wide else 0
    for name, (glyph, wide) in new.items():
        table[name] = glyph
        glyph.recalcBounds(table)
        sizes[name] = wide, getattr(glyph, 'xMin', 0) or 0
    for gone in ('GPOS', 'GSUB', 'kern', 'fpgm', 'prep', 'cvt ', 'gasp', 'hdmx', 'LTSH', 'VDMX'):
        if gone in font: del font[gone]


def make(name, weight, file, axes, closer, narrower, source):
    font = TTFont(os.path.join(source, file))
    if axes: font = instantiateVariableFont(font, axes)
    options = subset.Options(hinting=False, name_IDs=['*'], notdef_outline=True, layout_features=['kern', 'mark', 'mkmk', 'ccmp', 'locl'])
    cut = subset.Subsetter(options); cut.populate(unicodes=LETTERS); cut.subset(font)
    reshape(font, closer, narrower)
    # Some of these may not keep their name once they are changed, so none does. Who made them stays in there.
    for record in list(font['name'].names):
        if record.nameID in (1, 3, 4, 6, 16, 17, 18, 21, 22, 25): font['name'].removeNames(nameID=record.nameID)
    title = 'Bazaar ' + name.replace('-', ' ').title()
    for number, text in ((1, title), (2, 'Bold' if weight > 400 else 'Regular'), (3, f'{title} {weight}'), (4, title), (6, title.replace(' ', '') + f'-{weight}')): font['name'].setName(text, number, 3, 1, 0x409)
    font['head'].modified = font['head'].created # the same file each time
    font.recalcTimestamp = False
    font.flavor = 'woff2'
    font.save(os.path.join(FONTS, f'{name}-{weight}.woff2'))


if __name__ == '__main__':
    for name, (weights, closer, narrower) in SOURCES.items():
        for weight, (file, axes) in weights.items(): make(name, weight, file, axes, closer, narrower, sys.argv[1])
    wide = {}
    for name in sorted({re.sub(r'-\d+\.woff2$', '', f) for f in os.listdir(FONTS) if f.endswith('.woff2')} - {'vt323', 'press-start-2p'}):
        files = sorted(f for f in os.listdir(FONTS) if re.fullmatch(name + r'-\d+\.woff2', f))
        wide[name] = [round(width(TTFont(os.path.join(FONTS, f))), 4) for f in files]
        font = TTFont(os.path.join(FONTS, files[0])); glyphs = font.getGlyphSet(); pen = BoundsPen(glyphs); glyphs[font.getBestCmap()[ord('x')]].draw(pen)
        size = min(1.15, .46 / wide[name][0])
        print(f"{name}: {sum(os.path.getsize(os.path.join(FONTS, f)) for f in files) / 1024:.0f} KB, {size:.0%} of its size, a small x is {pen.bounds[3] / font['head'].unitsPerEm * size:.0%} of the text size, Arial's 52%")
    line = json.dumps(wide).replace('"', "'")
    for file in ('font.js', os.path.join('settings', 'themes.js')):
        path = os.path.join(ASSETS, file); text = open(path, encoding='utf8').read()
        text, n = re.subn(r'((?:var|const) WIDE = ).*?;\n', lambda m: m[1] + line + ';\n', text, count=1); assert n
        open(path, 'w', encoding='utf8', newline='\n').write(text)
