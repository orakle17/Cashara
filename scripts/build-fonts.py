"""Rebuild the self-hosted Plus Jakarta Sans files in src/app/fonts/.

Each output file is the font's Latin subset plus the naira sign (U+20A6),
which Fontsource only ships in its larger latin-ext subset. One small file
per weight keeps the page light on slow connections.

Run from the repository root after `pnpm add -D @fontsource/plus-jakarta-sans`:
    pip install fonttools brotli
    python scripts/build-fonts.py
"""

from pathlib import Path

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "node_modules/@fontsource/plus-jakarta-sans/files"
OUT = ROOT / "src/app/fonts"
TMP = ROOT / ".font-build"
NAIRA = 0x20A6

TMP.mkdir(exist_ok=True)
for weight in ("400", "600", "800"):
    naira = TTFont(SRC / f"plus-jakarta-sans-latin-ext-{weight}-normal.woff2")
    options = subset.Options()
    options.layout_features = ["*"]
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=[NAIRA])
    subsetter.subset(naira)
    naira.flavor = None
    naira.save(TMP / f"naira-{weight}.ttf")

    latin = TTFont(SRC / f"plus-jakarta-sans-latin-{weight}-normal.woff2")
    latin.flavor = None
    latin.save(TMP / f"latin-{weight}.ttf")

    merged = Merger().merge([str(TMP / f"latin-{weight}.ttf"), str(TMP / f"naira-{weight}.ttf")])
    merged.flavor = "woff2"
    target = OUT / f"plus-jakarta-sans-{weight}.woff2"
    merged.save(target)
    assert NAIRA in TTFont(target).getBestCmap(), f"₦ missing from {target}"
    print(f"wrote {target.relative_to(ROOT)}")

for file in TMP.iterdir():
    file.unlink()
TMP.rmdir()
