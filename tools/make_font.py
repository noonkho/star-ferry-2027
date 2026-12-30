"""Build a small web font and dot patterns from Cubic 11 (SIL OFL 1.1).
Run: uv run --with pillow --with fonttools --with brotli tools/make_font.py"""
import json, pathlib, string, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

root = pathlib.Path(__file__).resolve().parent.parent
ttf = root / "tools/font/Cubic_11.ttf"
srcs = [root / "index.html", *(root / "src").rglob("*.js"), *(root / "src").rglob("*.css")]
text = "".join(p.read_text("utf8") for p in srcs if p.exists())
ui = "".join(sorted({c for c in text if ord(c) > 126} | set(string.printable[:95])))

subprocess.run([sys.executable, "-m", "fontTools.subset", str(ttf), f"--text={ui}", "--flavor=woff2",
                f"--output-file={root / 'public/cubic11.woff2'}"], check=True)

# The licence says: a changed font must have a different name.
from fontTools.ttLib import TTFont
f = TTFont(root / "public/cubic11.woff2")
for r in list(f["name"].names):
    if r.nameID in (1, 3, 4, 6, 16): f["name"].setName("FerryPixel" if r.nameID == 6 else "Ferry Pixel", r.nameID, r.platformID, r.platEncID, r.langID)
f.flavor = "woff2"; f.save(root / "public/cubic11.woff2")
have = set(TTFont(ttf).getBestCmap()); print("not in font:", "".join(c for c in ui if ord(c) not in have and ord(c) > 126))

words = (root / "src/words.js").read_text("utf8")
chars = sorted({c for c in words if ord(c) > 0x2E7F and ord(c) < 0xFF00} | set(string.ascii_letters + string.digits + ":!&+-' "))
font = ImageFont.truetype(str(ttf), 12)
out = {}
for c in chars:
    w = round(font.getlength(c))
    im = Image.new("1", (max(w, 1), 14), 0)
    d = ImageDraw.Draw(im); d.fontmode = "1"
    d.text((0, 0), c, font=font, fill=1)
    out[c] = {"w": w, "r": ["".join("#" if im.getpixel((x, y)) else "." for x in range(im.width)) for y in range(14)]}
# Cut empty rows that all glyphs share.
rows = [y for y in range(14) if any("#" in g["r"][y] for g in out.values())]
for g in out.values():
    g["r"] = g["r"][rows[0]:rows[-1] + 1]
(root / "src/glyphs.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf8")
print(len(ui), "font chars;", len(out), "dot glyphs; rows", len(rows), "; woff2", (root / "public/cubic11.woff2").stat().st_size)
if "-v" in sys.argv:
    for c in "攜樂愛康與N2":
        print(c); print("\n".join(out[c]["r"]).replace(".", "·"))
