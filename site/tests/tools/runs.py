"""Ink runs along the menu bar, real vs model: .venv/bin/python tests/tools/runs.py [shot]"""
import sys
import numpy as np
from PIL import Image
def runs(a, thr=60, merge=10):
    bright=(a.mean(axis=2)>thr).any(axis=0); r=[]; s=None
    for x,b in enumerate(bright):
        if b and s is None: s=x
        if not b and s is not None: r.append((s,x)); s=None
    m=[]
    for q in r:
        if m and q[0]-m[-1][1]<merge: m[-1]=(m[-1][0],q[1])
        else: m.append(q)
    return m
shot = sys.argv[1] if len(sys.argv) > 1 else "desk"
ref=np.asarray(Image.open('tests/ref/srgb/menubar.png').convert('RGB')).astype(int)[:66]
mdl=np.asarray(Image.open(f'tests/out/shots/{shot}.png').convert('RGB')).astype(int)[:66]
for lo,hi in [(0,1900),(1900,3024)]:
    R=runs(ref[:,lo:hi]); M=runs(mdl[:,lo:hi]); print(len(R),len(M))
    for a,b in zip(R,M): print(f"ref {(a[0]+lo)/2:7.1f}-{(a[1]+lo)/2:7.1f}  model {(b[0]+lo)/2:7.1f}-{(b[1]+lo)/2:7.1f}  dx {(b[0]-a[0])/2:+.1f} dw {((b[1]-b[0])-(a[1]-a[0]))/2:+.1f}")
