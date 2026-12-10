"""Fits the panel's glass to the reference: for each kind of region (the frame between cards, the
capsules, the cards) finds the blur of the bare wallpaper and the per-channel gain and offset that
best give the real pixels, so the CSS can be set from them.
  .venv/bin/python tests/tools/fit-panel-glass.py"""
import os, sys
import numpy as np
from scipy.ndimage import gaussian_filter, uniform_filter, binary_erosion
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from accuracy import load, HERE
ref = load(os.path.join(HERE, "ref/mac/panel.png"), [0, 0, 760, 1848], None).astype(float)
desk = load(os.path.join(HERE, "out/shots/desk.png"), [0, 0, 3024, 1964], None).astype(float)
mdl = load(os.path.join(HERE, "out/shots/panel.png"), [2208, 0, 760, 1848], None).astype(float)
OX = 1104
def box(x0, y0, x1, y1):  # screen points -> mask in crop px
    m = np.zeros(ref.shape[:2], bool); m[int(y0 * 2):int(y1 * 2), int((x0 - OX) * 2):int((x1 - OX) * 2)] = True; return m
L, R = 1144.5, 1444.5
cards = {"head": (L, 49, R, 83), "tools": (L, 91, R, 129), "batt": (L, 137, R, 256), "agents": (L, 418, R, 763), "foot": (L, 831, R, 869)}
tw = (300 - 16) / 3
tiles = [(L + k * (tw + 8), y, L + k * (tw + 8) + tw, y + 69) for k in range(3) for y in (264, 341)]
panel = box(1134.5, 39, 1454.5, 873.5)
inside = np.zeros_like(panel)
for c in list(cards.values()) + tiles + [(L, 771, R, 818)]: inside |= box(*c)
flat = uniform_filter(ref.mean(2), 7) ; var = uniform_filter(ref.mean(2) ** 2, 7) - flat ** 2
calm = var < 6
regions = {"frame": binary_erosion(panel & ~inside, iterations=8) & calm}
for k, c in cards.items(): regions[k] = binary_erosion(box(*c), iterations=10) & calm
t = np.zeros_like(panel)
for c in tiles: t |= box(*c)
regions["tiles"] = binary_erosion(t, iterations=10) & calm
wall = desk[:1848, OX * 2:OX * 2 + 760]
for sig in (15, 20, 30, 40, 60):
    B = np.stack([gaussian_filter(wall[..., c], sig * 2) for c in range(3)], -1)
    out = []
    for name, m in regions.items():
        if m.sum() < 50: continue
        b, r_ = B[m], ref[m]
        res = 0; fit = []
        for c in range(3):
            A = np.stack([b[:, c], np.ones(len(b))], 1)
            coef, rs, *_ = np.linalg.lstsq(A, r_[:, c], rcond=None)
            res += np.sqrt(((A @ coef - r_[:, c]) ** 2).mean()); fit.append(coef)
        out.append(f"{name}: rms {res / 3:4.1f} gain {' '.join(f'{f[0]:.2f}' for f in fit)} off {' '.join(f'{f[1]:5.1f}' for f in fit)} | ref mean {r_.mean(0).round(0)} mdl mean {mdl[m].mean(0).round(0)}")
    print(f"sigma {sig}"); print("  " + "\n  ".join(out))
