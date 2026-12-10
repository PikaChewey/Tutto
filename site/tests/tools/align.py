"""How far each named block of the model sits from the reference, to a quarter point: for each box
the model's crop is shifted in 0.5 px steps (+-10 px at 2x) and the shift with the best normalised
correlation of luminance wins. Positive dx / dy: the model must move right / down by that many points.
  .venv/bin/python tests/tools/align.py REF.png MODEL.png 'mx,my' 'name:x0,y0,x1,y1' ...
Boxes are in points of the reference image; the model is read at the same box plus (mx, my) points."""
import sys, os
import numpy as np
from scipy.ndimage import shift as nshift
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from accuracy import load
ra, ma = sys.argv[1], sys.argv[2]
mx, my = map(float, sys.argv[3].split(","))
def full(p):
    from PIL import Image
    w, h = Image.open(p).size
    return load(p, [0, 0, w, h], None).astype(float).mean(2)
ref, mdl = full(ra), full(ma)
P = 12
for spec in sys.argv[4:]:
    name, b = spec.split(":"); x0, y0, x1, y1 = map(float, b.split(","))
    r = ref[int(y0 * 2):int(y1 * 2), int(x0 * 2):int(x1 * 2)]
    big = mdl[int((y0 + my) * 2) - P:int((y1 + my) * 2) + P, int((x0 + mx) * 2) - P:int((x1 + mx) * 2) + P]
    best = (-2, 0, 0)
    rz = (r - r.mean()) / (r.std() + 1e-6)
    for dy in np.arange(-6, 6.25, .25):
        for dx in np.arange(-6, 6.25, .25):
            s = nshift(big, (dy, dx), order=1, mode="nearest")[P:P + r.shape[0], P:P + r.shape[1]]
            sz = (s - s.mean()) / (s.std() + 1e-6)
            c = (rz * sz).mean()
            if c > best[0]: best = (c, dx, dy)
    c, dx, dy = best
    print(f"{name:12s} dx {dx / 2:+5.2f} dy {dy / 2:+5.2f}  corr {c:.3f}")
