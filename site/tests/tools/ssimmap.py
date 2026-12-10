"""Where a surface loses SSIM: the mean SSIM per band of rows and columns (in points of the crop),
and the share of the loss each band carries.
  .venv/bin/python tests/tools/ssimmap.py surface [band_pt]"""
import sys, os, json
import numpy as np
from skimage.metrics import structural_similarity
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from accuracy import load, luminance, HERE
name = sys.argv[1]; band = int(float(sys.argv[2]) * 2) if len(sys.argv) > 2 else 24
s = next(s for s in json.load(open(os.path.join(HERE, "surfaces.json")))["surfaces"] if s["name"] == name)
ref = load(os.path.join(HERE, "ref", s["ref"]), s["ref_rect"], s.get("bg"))
mdl = load(os.path.join(HERE, "out", "shots", s["model"]), s["model_rect"], s.get("bg"))
keep = np.ones(ref.shape[:2], bool)
for x, y, w, h in s.get("mask", []): keep[max(0, y):y + h, max(0, x):x + w] = False
_, sm = structural_similarity(luminance(ref), luminance(mdl), data_range=255, gaussian_weights=True, sigma=1.5, use_sample_covariance=False, full=True)
loss = (1 - sm) * keep; tot = loss.sum()
print(f"SSIM {sm[keep].mean():.4f}")
for axis, lab in ((1, "rows"), (0, "cols")):
    prof = loss.sum(axis); n = len(prof)
    out = []
    for i in range(0, n, band):
        out.append((prof[i:i + band].sum() / tot, i / 2))
    print(lab + ": " + "  ".join(f"{p / 1:.0f}:{v * 100:.0f}%" for v, p in out))
