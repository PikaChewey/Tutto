"""Fits each menu-bar status glyph's CSS box so its ink lands on the real one's ink box.
Reads the model's shot and os.css, prints and (with --write) rewrites the .mb .g.<id> rules."""
import re, sys
import numpy as np
from PIL import Image
CSS = 'src/mac/os.css'
ref = np.asarray(Image.open('tests/ref/srgb/menubar.png').convert('RGB')).astype(int)[:66]
mdl = np.asarray(Image.open('tests/out/shots/desk.png').convert('RGB')).astype(int)[:66]
# slot left edges in the model = ink start measured before; ranges to look in
items = {'ext': (976, 1004), 'tg': (1016, 1040), 'play': (1053, 1077), 'wave': (1090, 1112), 'moon': (1127, 1151), 'bt': (1165, 1183),
         'wifi': (1240, 1266), 'battery': (1276, 1310), 'cc': (1322, 1345)}
def box(a, x0, x1, thr=70):
    sub = a[:, x0 * 2:x1 * 2].mean(2) > thr
    ys, xs = np.where(sub)
    return (x0 + xs.min() / 2, x0 + (xs.max() + 1) / 2, ys.min() / 2, (ys.max() + 1) / 2)
css = open(CSS).read()
for k, (x0, x1) in items.items():
    R, M = box(ref, x0, x1), box(mdl, x0, x1)
    m = re.search(r'\.mb \.g\.%s \{ top: ([\d.]+)px; width: ([\d.]+)px; height: ([\d.]+)px;' % k, css) if k != 'tg' else re.search(r'\.mb \.tg \{ top: ([\d.]+)px; width: ([\d.]+)px; height: ([\d.]+)px;', css)
    if not m: print('no rule', k); continue
    top, w, h = map(float, m.groups())
    sx = (R[1] - R[0]) / (M[1] - M[0]); sy = (R[3] - R[2]) / (M[3] - M[2])
    s = (sx + sy) / 2
    nw, nh = w * s, h * s
    # ink offset inside the box scales with it; shift so ink top matches
    ntop = top + (R[2] - (top + (M[2] - top) * s))
    dx = R[0] - (M[0] - (M[0] - 0) * 0)  # horizontal: report only
    print(f"{k:8s} ref {R} model {M} scale {s:.3f} -> top {ntop:.2f} w {nw:.2f} h {nh:.2f}  dx {R[0]-M[0]:+.1f}")
    if '--write' in sys.argv:
        old = m.group(0); new = old.replace(f'top: {m.group(1)}px; width: {m.group(2)}px; height: {m.group(3)}px;', f'top: {round(ntop*4)/4}px; width: {round(nw*4)/4}px; height: {round(nh*4)/4}px;')
        css = css.replace(old, new)
if '--write' in sys.argv: open(CSS, 'w').write(css)
