#!/usr/bin/env python3
"""Turns the bitmap letters of public/hud.js into a web font for text fields: python3 dev/font.py (needs fonttools and brotli)

One pixel of a letter is a tenth of the font size, so sizes of 10, 20, 30... pixels are sharp."""
import re
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parent.parent / "public"
PX = 100
table = (ROOT / "hud.js").read_text().split("const HEX = {", 1)[1].split("\n};", 1)[0]
letters = {}
for quoted, plain, bits in re.findall(r"""(?:(?<=['"])(.)['"]|([^\s,'"]))\s*:\s*'([0-9a-f ]+)'""", table):
    letters[quoted or plain] = [int(bits.replace(" ", "")[i:i + 2], 16) for i in range(0, 14, 2)]


def draw(rows):
    pen = TTGlyphPen(None)
    for y, row in enumerate(rows):
        x = 0
        while x < 5:
            end = x
            while end < 5 and row & (16 >> end):
                end += 1
            if end > x:
                a, b, top, low = x * PX, end * PX, (7 - y) * PX, (6 - y) * PX
                pen.moveTo((a, low)); pen.lineTo((a, top)); pen.lineTo((b, top)); pen.lineTo((b, low)); pen.closePath()
            x = max(end, x + 1)
    return pen.glyph()


names, glyphs, cmap = [".notdef"], {".notdef": draw([31, 17, 17, 17, 17, 17, 31])}, {}
for char, rows in letters.items():
    name = f"uni{ord(char):04X}"
    names.append(name); glyphs[name] = draw(rows); cmap[ord(char)] = name
    if len(char.lower()) == 1:
        cmap[ord(char.lower())] = name
for other, same in {"’": "'", "–": "-", "\u00a0": " "}.items():
    cmap[ord(other)] = cmap[ord(same)]

font = FontBuilder(10 * PX, isTTF=True)
font.setupGlyphOrder(names)
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics({name: (6 * PX, getattr(glyphs[name], "xMin", 0)) for name in names})
font.setupHorizontalHeader(ascent=8 * PX, descent=-2 * PX)
font.setupNameTable({"familyName": "Night Ride", "styleName": "Regular"})
font.setupOS2(sTypoAscender=8 * PX, sTypoDescender=-2 * PX, usWinAscent=8 * PX, usWinDescent=2 * PX)
font.setupPost()
font.font.flavor = "woff2"
font.save(ROOT / "assets/core/letters.woff2")
print(len(letters), "letters:", "".join(letters))
