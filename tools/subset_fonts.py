"""Cut the Anek variable fonts down to what this site uses.

Run again after adding Nepali text with letters not used before:
    python tools/subset_fonts.py      (needs: pip install fonttools brotli)
"""
import io
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
FILES = ROOT / "node_modules/@fontsource-variable"
OUT = ROOT / "src/assets/fonts"

# Every Devanagari letter in common Nepali use, so ordinary edits never need a rebuild.
DEVANAGARI = [*range(0x0900, 0x0950), 0x0950, *range(0x0964, 0x0970), 0x200C, 0x200D, 0x25CC]
LATIN = [*range(0x20, 0x7F), 0xA0, 0xA9, 0xB7, 0xE9, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026]

# English pages show only the tagline, the company name and the language link in Nepali.
TAGLINE = sorted({ord(c) for c in "सपना तपाईंको, कार्य हाम्रो। शुभकार्य कन्स्ट्रक्सन नेपाली"})

JOBS = [
    ("anek-latin/files/anek-latin-latin-standard-normal.woff2", "anek-latin.woff2", LATIN, {"wght": (400, 700), "wdth": (100, 110)}),
    ("anek-devanagari/files/anek-devanagari-devanagari-standard-normal.woff2", "anek-devanagari.woff2", DEVANAGARI, {"wght": (400, 700), "wdth": 100}),
    ("anek-devanagari/files/anek-devanagari-devanagari-standard-normal.woff2", "anek-tagline.woff2", TAGLINE, {"wght": (400, 700), "wdth": 100}),
]

for src, name, codepoints, limits in JOBS:
    # Subset first (cheap), then trim the axes. The round trip settles lazily loaded tables.
    font = TTFont(FILES / src)
    opts = subset.Options(flavor="woff2", layout_features=["*"], hinting=False, notdef_outline=True)
    s = subset.Subsetter(opts)
    s.populate(unicodes=codepoints)
    s.subset(font)
    buf = io.BytesIO()
    font.flavor = None
    font.save(buf)
    buf.seek(0)
    font = instancer.instantiateVariableFont(TTFont(buf), limits)
    font.flavor = "woff2"
    font.save(OUT / name)
    print(name, round((OUT / name).stat().st_size / 1024), "KB")
