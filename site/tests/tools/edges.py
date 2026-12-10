"""Lists the tiles whose edges sit more than 2 pt from the reference's, worst first.
  .venv/bin/python tests/tools/edges.py surface [shots-dir]"""
import sys, os, json, math
import numpy as np
from skimage.feature import match_template
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from accuracy import load, luminance, edge_map, HERE
if sys.argv[1] == "--selftest":
    # the reference against itself shifted by 1, 2 and 3 pt: the metric must report those shifts
    from accuracy import edge_offsets
    for sname in ("menubar", "dock", "finder"):
        s = next(s for s in json.load(open(os.path.join(HERE, "surfaces.json")))["surfaces"] if s["name"] == sname)
        ref = load(os.path.join(HERE, "ref", s["ref"]), s["ref_rect"], s.get("bg")); keep = np.ones(ref.shape[:2], bool); l = luminance(ref)
        for px in (2, 4, 6):
            sh = np.roll(np.roll(l, px, 0), px, 1)
            print(sname, f"shift {px/2:.0f} pt diagonal -> worst {edge_offsets(l, sh, keep)[0]:.1f} pt;", f"x only -> {edge_offsets(l, np.roll(l, px, 1), keep)[0]:.1f} pt")
    sys.exit()
name = sys.argv[1]; shots = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "out", "shots")
s = next(s for s in json.load(open(os.path.join(HERE, "surfaces.json")))["surfaces"] if s["name"] == name)
ref = load(os.path.join(HERE, "ref", s["ref"]), s["ref_rect"], s.get("bg")); mdl = load(os.path.join(shots, s["model"]), s["model_rect"], s.get("bg"))
keep = np.ones(ref.shape[:2], bool)
for x, y, w, h in s.get("mask", []): keep[max(0, y):y + h, max(0, x):x + w] = False
er, em = edge_map(luminance(ref)) * keep, edge_map(luminance(mdl)) * keep; h, w = er.shape; tile, search = 48, 12; out = []
for ty in range(0, h - tile + 1, tile):
    for tx in range(0, w - tile + 1, tile):
        if keep[ty:ty + tile, tx:tx + tile].mean() < .6: continue
        a = er[ty:ty + tile, tx:tx + tile]
        if a.max() < 40 or (a > 25).mean() < .02: continue
        y0, x0 = max(0, ty - search), max(0, tx - search)
        ncc = np.clip(np.nan_to_num(match_template(em[y0:min(h, ty + tile + search), x0:min(w, tx + tile + search)], a)), -1, 1)
        peak = ncc.max(); cand = np.argwhere(ncc >= peak - abs(peak) * .035)
        dys, dxs = cand[:, 0] + y0 - ty, cand[:, 1] + x0 - tx; k = np.argmin(np.abs(dys) + np.abs(dxs))
        d = math.hypot(dxs[k], dys[k]) / 2
        if peak < .5: out.append((99, tx, ty, peak, 0, 0))
        elif d > 2: out.append((d, tx, ty, peak, dxs[k] / 2, dys[k] / 2))
for d, tx, ty, p, dx, dy in sorted(out, reverse=True)[:20]:
    print(f"tile at {tx/2:.0f},{ty/2:.0f} pt (crop)  offset {d:.1f} pt  dx {dx:+.1f} dy {dy:+.1f}  ncc {p:.2f}{'  MISS' if d == 99 else ''}")
