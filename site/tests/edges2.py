"""Edge positions of a Tutto surface against its render: luminance scans down fixed columns and
across fixed rows (2x px), each listing where brightness steps by more than 10. Every edge in the
render must have one in the model within 4 px (and the other way round).
  python3 edges2.py <render.png> <model.png> <cols,...> <rows,...> [out overlay.png]"""
import sys
from PIL import Image

def load(p):
    im = Image.open(p).convert('RGBA')
    bb = im.getchannel('A').getbbox()
    bg = Image.new('RGBA', im.size, (75, 75, 75, 255)); bg.alpha_composite(im)
    return bg.crop(bb).convert('L')

def steps(vals, thr=10):
    out, last = [], -99
    for i in range(1, len(vals)):
        if abs(vals[i] - vals[i - 1]) > thr and i - last > 3:
            out.append(i); last = i
    return out

def scan(im, cols, rows):
    px = im.load(); w, h = im.size
    res = {}
    for x in cols:
        res[f'x={x}'] = steps([sum(px[min(max(x + d, 0), w - 1), y] for d in (-1, 0, 1)) / 3 for y in range(h)])
    for y in rows:
        res[f'y={y}'] = steps([sum(px[x, min(max(y + d, 0), h - 1)] for d in (-1, 0, 1)) / 3 for x in range(w)])
    return res

real, model = load(sys.argv[1]), load(sys.argv[2])
cols = [int(c) for c in sys.argv[3].split(',')]; rows = [int(r) for r in sys.argv[4].split(',')]
print('size real', real.size, 'model', model.size)
a, b = scan(real, cols, rows), scan(model, cols, rows)
worst, ok = 0, True
for k in a:
    ea, eb = a[k], b[k]
    miss = [e for e in ea if not eb or min(abs(e - f) for f in eb) > 4] + [f for f in eb if not ea or min(abs(f - e) for e in ea) > 4]
    d = max([min(abs(e - f) for f in eb) for e in ea] + [0]) if eb else 99
    worst = max(worst, d)
    if miss: ok = False
    print(f'{k:7s} real {ea}\n        model {eb}  {"PASS" if not miss else "unmatched " + str(miss)}')
if len(sys.argv) > 5:
    Image.blend(real.convert('RGB'), model.resize(real.size).convert('RGB'), .5).save(sys.argv[5])
print('size match', 'PASS' if abs(real.size[0] - model.size[0]) <= 4 and abs(real.size[1] - model.size[1]) <= 4 else 'FAIL', '| edges', 'PASS' if ok else 'FAIL')
