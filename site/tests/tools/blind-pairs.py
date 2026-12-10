"""The blind test's pairs: real versus model, cut from the same rectangles accuracy.py scores, with
the same icon interiors masked out of both sides in one flat colour (so neither side gives itself
away by artwork it may not carry). Pairs are shuffled, and each pair's sides are in random order.
Writes OUT/pair-NN-a.png and -b.png for the judge, and the answer key to KEY (keep it out of OUT).
  .venv/bin/python tests/tools/blind-pairs.py OUT KEY [seed]"""
import json, os, random, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from accuracy import load

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out, keyp = sys.argv[1], sys.argv[2]
rnd = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else None)
S = json.load(open(f"{HERE}/surfaces.json")); S = S["surfaces"] if isinstance(S, dict) else S
by = {s["name"]: s for s in S}

# pair name -> (surface, sub-rectangle of its crop in px or None for all of it)
PAIRS = {
    "menu bar": ("menubar", None),
    "window chrome": ("textedit", (0, 0, 1472, 300)),
    "Finder sidebar": ("finder", (0, 0, 560, 1032)),
    "Notes": ("notes", None),
    "Dock": ("dock", None),
    "panel top": ("panel-top", None),
    "Agents card": ("agents", None),
    "controls row": ("controls", None),
    "switcher": ("switcher", None),
    "clipboard": ("clipboard", None),
}

def crops(s):
    r = np.asarray(load(f"{HERE}/ref/{s['ref']}", s["ref_rect"]), float)
    m = np.asarray(load(f"{HERE}/out/shots/{s['model']}", s["model_rect"]), float)
    for x, y, w, h in s.get("mask", []):  # padded 4 px: a glyph may spill a pixel or two on one side
        x0, y0 = max(0, int(x) - 4), max(0, int(y) - 4); x1, y1 = int(x + w) + 4, int(y + h) + 4
        c = (r[y0:y1, x0:x1].reshape(-1, 3).mean(0) + m[y0:y1, x0:x1].reshape(-1, 3).mean(0)) / 2
        r[y0:y1, x0:x1] = c; m[y0:y1, x0:x1] = c
    return r, m

os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    if f.startswith("pair-"): os.remove(os.path.join(out, f))
names = list(PAIRS); rnd.shuffle(names)
key, skipped, k = {}, [], 0
for name in names:
    surf, sub = PAIRS[name]
    if surf not in by: skipped.append(name); continue
    r, m = crops(by[surf])
    if sub:
        x0, y0, x1, y1 = sub; r, m = r[y0:y1, x0:x1], m[y0:y1, x0:x1]
    k += 1
    real_first = rnd.random() < 0.5
    a, b = (r, m) if real_first else (m, r)
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(f"{out}/pair-{k:02d}-a.png")
    Image.fromarray(b.clip(0, 255).astype(np.uint8)).save(f"{out}/pair-{k:02d}-b.png")
    key[f"{k:02d}"] = {"what": name, "real": "a" if real_first else "b"}
json.dump({"pairs": key, "skipped": skipped}, open(keyp, "w"), indent=1)
print(f"{k} pairs in {out}; skipped (no reference): {', '.join(skipped) or 'none'}")
