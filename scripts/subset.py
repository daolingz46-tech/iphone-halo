"""Optional rebuild of the local Noto Sans SC subset. Normal builds use the committed WOFF2."""

import argparse
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


ROOT = Path(__file__).resolve().parents[1]
CHARACTERS = re.compile(r'[\u3000-\u303f\u4e00-\u9fff\uff01-\uff1f\u2014\u201c\u201d]')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("font", type=Path, help="Noto Sans SC variable TTF, wght axis")
    parser.add_argument("--out", type=Path, default=ROOT / "assets" / "HaloCN.woff2")
    args = parser.parse_args()

    text = "\n".join(
        p.read_text(encoding="utf-8")
        for p in sorted((ROOT / "src").iterdir())
        if p.suffix in (".html", ".css", ".js")
    )
    chars = "".join(sorted(set(CHARACTERS.findall(text))))
    font = TTFont(args.font, recalcTimestamp=False)
    family = font["name"].getDebugName(1)
    if "Noto Sans SC" not in family or "fvar" not in font:
        parser.error("Choose a variable Noto Sans SC TTF.")
    missing = sorted(set(chars) - {chr(x) for x in font.getBestCmap()})
    if missing:
        parser.error("Missing characters: " + "".join(missing))

    options = subset.Options()
    options.hinting = False
    options.layout_features = ["kern", "ccmp"]
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    job = subset.Subsetter(options=options)
    job.populate(text=chars)
    job.subset(font)
    font = instantiateVariableFont(font, {"wght": (400, 400, 680)}, inplace=True)
    font.flavor = "woff2"
    args.out.parent.mkdir(parents=True, exist_ok=True)
    font.save(args.out)
    print(f"{args.out.name} - {len(chars)} characters")


if __name__ == "__main__":
    main()
