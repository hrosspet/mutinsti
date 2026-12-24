"""Makes the slanted bold used for the song: Latin Modern Roman Bold with every outline leaned by 10 degrees."""
from fontTools.ttLib import TTFont
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
import math

def slant(src, out, degrees=10):
    f = TTFont(src); glyphs = f.getGlyphSet(); cff = f["CFF "].cff; top = cff.topDictIndex[0]; cs = top.CharStrings; k = math.tan(math.radians(degrees)); new = {}
    for n in f.getGlyphOrder():
        pen = T2CharStringPen(f["hmtx"][n][0], glyphs); glyphs[n].draw(TransformPen(pen, (1, 0, k, 1, 0, 0)))
        new[n] = pen.getCharString(private=cs[n].private, globalSubrs=cff.GlobalSubrs)
    for n, c in new.items(): cs[n] = c
    top.ItalicAngle = -degrees; f["post"].italicAngle = -degrees; f["OS/2"].fsSelection |= 1; f["head"].macStyle |= 2
    for r in f["name"].names:      # a changed font gets its own name
        if r.nameID in (1, 3, 4, 6, 16): r.string = "MutinstiSlanted" if r.nameID in (3, 6) else "Mutinsti Slanted"
    cff.fontNames[0] = "MutinstiSlanted"; f.save(out)
