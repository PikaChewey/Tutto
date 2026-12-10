"""Fits a font size and weight to a word as the reference draws it: renders the candidates in Chrome
(tests/tools/ink.mjs), measures each one's ink box at 2x and prints the closest.
  .venv/bin/python tests/tools/fit-type.py 'word' ink_w_pt ink_h_pt 'family' [sizes] [weights]"""
import sys, json, subprocess, os, tempfile
import numpy as np
from PIL import Image
word, iw, ih = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
fam = sys.argv[4] if len(sys.argv) > 4 else "system-ui"
sizes = json.loads(sys.argv[5]) if len(sys.argv) > 5 else [11, 12, 12.5, 13, 13.5, 14, 15, 16, 17]
weights = json.loads(sys.argv[6]) if len(sys.argv) > 6 else [400, 500, 600, 700]
cands = [(s, w) for s in sizes for w in weights]
html = "".join(f'<div style="height:40px;font:{w} {s}px {fam};white-space:nowrap;padding-left:10px;line-height:40px">{word}</div>' for s, w in cands)
out = os.path.join(tempfile.mkdtemp(), "fit.png")
subprocess.run(["node", os.path.join(os.path.dirname(__file__), "ink.mjs"), out, "900", str(40 * len(cands)), html], check=True)
a = np.asarray(Image.open(out).convert("L")).astype(int)
res = []
for i, (s, w) in enumerate(cands):
    seg = a[i * 80:(i + 1) * 80] > 60
    xs, ys = np.where(seg.any(0))[0], np.where(seg.any(1))[0]
    if not len(xs): continue
    W, H = (xs.max() - xs.min() + 1) / 2, (ys.max() - ys.min() + 1) / 2
    res.append((abs(W - iw) + abs(H - ih) * .5, s, w, W, H))
for r in sorted(res)[:6]: print(f"size {r[1]} weight {r[2]}: ink {r[3]} x {r[4]} (err {r[0]:.2f})")
