"""Scores variants from variants.mjs on a surface (SSIM over its unmasked pixels), best first.
  .venv/bin/python tests/tools/varscore.py surface scene n"""
import sys, os, json
import numpy as np
from skimage.metrics import structural_similarity
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from accuracy import load, luminance, HERE
from skimage.color import rgb2lab, deltaE_ciede2000
name, scene, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
for nm in name.split(","):
    s = next(s for s in json.load(open(os.path.join(HERE, "surfaces.json")))["surfaces"] if s["name"] == nm)
    ref = load(os.path.join(HERE, "ref", s["ref"]), s["ref_rect"], s.get("bg"))
    keep = np.ones(ref.shape[:2], bool)
    for x, y, w, h in s.get("mask", []): keep[max(0, y):y + h, max(0, x):x + w] = False
    out = []
    for i in range(n):
        mdl = load(os.path.join(HERE, "out", "var", f"{scene}-{i}.png"), s["model_rect"], s.get("bg"))
        _, sm = structural_similarity(luminance(ref), luminance(mdl), data_range=255, gaussian_weights=True, sigma=1.5, use_sample_covariance=False, full=True)
        de = deltaE_ciede2000(rgb2lab(ref / 255), rgb2lab(mdl / 255))
        out.append((sm[keep].mean(), de[keep].mean(), i))
    print(nm, "  ".join(f"#{i} {a:.4f}/{d:.2f}" for a, d, i in out))
