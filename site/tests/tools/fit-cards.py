"""Solves each capsule's and card's tint: real = (1 - a) * frame + a * C, with the frame taken from the
model rendered bare (fit-cards.mjs), over the calm pixels of each region. Prints a and C (rgba).
  .venv/bin/python tests/tools/fit-cards.py"""
import os, sys
import numpy as np
from scipy.ndimage import uniform_filter, binary_erosion
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from accuracy import load, HERE
ref = load(os.path.join(HERE, "ref/mac/panel.png"), [0, 0, 760, 1848], None).astype(float)
bare = load(os.path.join(HERE, "out/shots/panel-bare.png"), [2208, 0, 760, 1848], None).astype(float)
mdl = load(os.path.join(HERE, "out/shots/panel.png"), [2208, 0, 760, 1848], None).astype(float)
OX = 1104
def box(x0, y0, x1, y1):
    m = np.zeros(ref.shape[:2], bool); m[int(y0 * 2):int(y1 * 2), int((x0 - OX) * 2):int((x1 - OX) * 2)] = True; return m
L, R = 1144.5, 1444.5
tw = (300 - 16) / 3
regs = {"head": [(L, 49, R, 83)], "tools": [(L, 91, R, 129)], "batt": [(L, 137, R, 256)], "agents": [(L, 418, R, 763)], "foot": [(L, 831, R, 869)],
        "tiles": [(L + k * (tw + 8), y, L + k * (tw + 8) + tw, y + 69) for k in range(3) for y in (264, 341)],
        "chips": [(L + k * 61.6, 771, L + k * 61.6 + 53.6, 806) for k in range(5)]}
flat = uniform_filter(ref.mean(2), 7); var = uniform_filter(ref.mean(2) ** 2, 7) - flat ** 2
frame_m = box(1134.5, 39, 1454.5, 873.5)
for k in regs: 
    for c in regs[k]: frame_m &= ~box(*c)
frame_m = binary_erosion(frame_m, iterations=8) & (var < 6)
print(f"frame: ref {ref[frame_m].mean(0).round(1)} model {mdl[frame_m].mean(0).round(1)}")
for name, boxes in regs.items():
    m = np.zeros_like(frame_m)
    for c in boxes: m |= binary_erosion(box(*c), iterations=10)
    m &= var < 6
    F, Y = bare[m], ref[m]
    # Y_c = u * F_c + v_c  (u = 1 - a, v_c = a * C_c), u shared
    n = len(F); A = np.zeros((3 * n, 4)); y = np.zeros(3 * n)
    for c in range(3): A[c * n:(c + 1) * n, 0] = F[:, c]; A[c * n:(c + 1) * n, 1 + c] = 1; y[c * n:(c + 1) * n] = Y[:, c]
    coef, *_ = np.linalg.lstsq(A, y, rcond=None)
    u, v = coef[0], coef[1:]; a = 1 - u
    C = v / a if a > 1e-3 else v
    rms = np.sqrt(((A @ coef - y) ** 2).mean())
    print(f"{name:7s} a {a:.3f} C {C.round(1)} rms {rms:.1f} | ref {Y.mean(0).round(1)} model {mdl[m].mean(0).round(1)} bare {F.mean(0).round(1)}")
