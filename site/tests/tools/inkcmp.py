"""Compares the ink of text (or any light marks) in the same box of the reference and the model:
bounding box, and 'weight' = summed brightness above the local background.
  .venv/bin/python tests/tools/inkcmp.py REF.png MODEL.png 'mx,my' 'name:x0,y0,x1,y1' ...
Boxes are in points of the reference image; the model image is read at the same box shifted by
(mx, my) points (its own crop origin). Both images are 2x."""
import sys
import numpy as np
from PIL import Image, ImageCms
import io
SRGB = ImageCms.createProfile("sRGB")
def load(p):
    im = Image.open(p); icc = im.info.get("icc_profile")
    if icc: im = ImageCms.profileToProfile(im.convert("RGB"), ImageCms.ImageCmsProfile(io.BytesIO(icc)), SRGB)
    return np.asarray(im.convert("RGB")).astype(float).mean(2)
ref, mdl = load(sys.argv[1]), load(sys.argv[2])
mx, my = map(float, sys.argv[3].split(","))
for spec in sys.argv[4:]:
    name, box = spec.split(":"); x0, y0, x1, y1 = map(float, box.split(","))
    out = []
    for a, dx, dy in ((ref, 0, 0), (mdl, mx, my)):
        sub = a[int((y0 + dy) * 2):int((y1 + dy) * 2), int((x0 + dx) * 2):int((x1 + dx) * 2)]
        bg = np.median(sub); ink = np.clip(sub - bg - 12, 0, None)
        ys, xs = np.where(ink > 30)
        if not len(xs): out.append("none"); continue
        out.append(f"x {x0 + xs.min() / 2:6.1f}-{x0 + (xs.max() + 1) / 2:6.1f} y {y0 + ys.min() / 2:6.1f}-{y0 + (ys.max() + 1) / 2:6.1f} w {(xs.max() - xs.min() + 1) / 2:5.1f} h {(ys.max() - ys.min() + 1) / 2:4.1f} weight {ink.sum() / 1000:6.1f} max {sub.max():.0f}")
    print(f"{name:14s} ref  {out[0]}\n{'':14s} mdl  {out[1]}")
