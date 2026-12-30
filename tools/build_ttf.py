"""Turns tools/.build/fonts.json into installable .ttf files in fonts/ttf."""
import json, pathlib, re, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'fonts' / 'ttf'; out.mkdir(parents=True, exist_ok=True)
gn = lambda c: 'u%04X' % ord(c)
def draw(loops):
    pen = TTGlyphPen(None)
    for l in loops:
        l = [((x, y), on) for x, y, on in reversed(l)]  # TrueType wants outer outlines clockwise
        k = next((i for i, p in enumerate(l) if p[1]), None)
        if k is None:
            pen.qCurveTo(*[p[0] for p in l], None); pen.closePath(); continue
        l = l[k:] + l[:k]; pen.moveTo(l[0][0]); off = []
        for p, on in l[1:] + l[:1]:
            if not on: off.append(p)
            elif off: pen.qCurveTo(*off, p); off = []
            else: pen.lineTo(p)
        pen.closePath()
    return pen.glyph()
for F in json.loads((root / 'tools/.build/fonts.json').read_text('utf8')):
    chars = F['glyphs']; order = ['.notdef', 'space'] + [gn(c) for c in chars]
    fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order)
    fb.setupCharacterMap({32: 'space', **{ord(c): gn(c) for c in chars}})
    empty = TTGlyphPen(None).glyph()
    fb.setupGlyf({'.notdef': empty, 'space': empty, **{gn(c): draw(g['loops']) for c, g in chars.items()}})
    glyf = fb.font['glyf']
    adv = {'.notdef': F['space'], 'space': F['space'], **{gn(c): g['adv'] for c, g in chars.items()}}
    fb.setupHorizontalMetrics({n: (a, getattr(glyf[n], 'xMin', 0) or 0) for n, a in adv.items()})
    fb.setupHorizontalHeader(ascent=1000, descent=-300)
    fam = f"UOmega {F['id']:02d} {F['name']}"; ps = re.sub(r'\W', '', fam)
    fb.setupNameTable({'familyName': fam, 'styleName': 'Regular', 'uniqueFontIdentifier': ps + '-1', 'fullName': fam, 'psName': ps, 'version': 'Version 1.000'})
    fb.setupOS2(sTypoAscender=1000, sTypoDescender=-300, usWinAscent=1050, usWinDescent=320, sCapHeight=700, sxHeight=520); fb.setupPost()
    fea = 'feature kern {\n' + ''.join(f'pos {gn(k[0])} {gn(k[1])} {v};\n' for k, v in F['kern'].items()) + '} kern;'
    addOpenTypeFeaturesFromString(fb.font, fea); fb.save(out / f"{ps}.ttf")
print(len(list(out.glob('*.ttf'))), 'ttf files')
