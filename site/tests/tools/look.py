"""Stacks the reference over the model (and their difference) for one region of a surface, to look at.
  .venv/bin/python tests/tools/look.py surface x y w h [scale] -> scratch PNG path"""
import sys, json, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from accuracy import load, HERE
name, x, y, w, h = sys.argv[1], *map(int, sys.argv[2:6])
scale = float(sys.argv[6]) if len(sys.argv) > 6 else 1
s = next(s for s in json.load(open(os.path.join(HERE, "surfaces.json")))["surfaces"] if s["name"] == name)
ref = load(os.path.join(HERE, "ref", s["ref"]), s["ref_rect"], s.get("bg"))
mdl = load(os.path.join(HERE, "out", "shots", s["model"]), s["model_rect"], s.get("bg"))
r, m = ref[y:y + h, x:x + w], mdl[y:y + h, x:x + w]
d = np.clip(np.abs(r - m).mean(2) * 4, 0, 255)
out = np.concatenate([r, m, np.stack([d] * 3, -1)], 0).astype(np.uint8)
im = Image.fromarray(out)
if scale != 1: im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
p = os.environ.get("LOOK", "/tmp/look.png")
im.save(p); print(p)
