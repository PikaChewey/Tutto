"""Card edges of a panel picture (640 px wide, 2x): a luminance scan down x = 60, 320, 580.
On a grey backdrop the glass cards are darker than the frame between them; an edge is where a
smoothed column crosses the midpoint between card and gap brightness.
  python3 edges.py real.png            # print edges
  python3 edges.py real.png html.png   # compare, write overlay.png beside html.png"""
import sys, json
from PIL import Image

COLS = (60, 320, 580)

def lum(im, x, y):
    r, g, b = im.getpixel((x, y))[:3]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def edges(path):
    """Cards are the runs between gap rows. A gap row is the frame's glass between cards: its
    luminance sits in the gap band and it is even across 21 px (text and icons never are)."""
    im = Image.open(path).convert('L')
    w, h = im.size
    px = im.load()
    out = {}
    for x in COLS:
        gap = []
        for y in range(h):
            row = [px[xx, y] for xx in range(x - 10, x + 11)]
            m = sum(row) / len(row)
            sd = (sum((v - m) ** 2 for v in row) / len(row)) ** 0.5
            gap.append(135 <= m <= 185 and sd < 6)
        runs, start = [], None
        for y in range(h):
            if not gap[y] and start is None: start = y
            if gap[y] and start is not None:
                if y - start > 30: runs.append((start, y))
                start = None
        if start is not None and h - start > 30: runs.append((start, h))
        out[x] = runs
    return out

# Text baselines: the lowest row of white glyph pixels in a box (pt; digits and "Disk almost full"
# have no descenders), compared across both pictures.
BOXES = {
    'verdict': (60, 14, 160, 40),
    'battery %': (64, 104, 98, 140),
    'CPU': (18, 238, 50, 278), 'Memory': (120, 238, 152, 278), 'GPU': (222, 238, 254, 278),
    'Network': (128, 315, 160, 355), 'Temp': (222, 315, 254, 355),
}

def baselines(path):
    im = Image.open(path).convert('L'); px = im.load()
    out = {}
    for name, (x0, y0, x1, y1) in BOXES.items():
        rows = [y for y in range(y0 * 2, y1 * 2) if sum(1 for x in range(x0 * 2, x1 * 2) if px[x, y] > 215) >= 2]
        out[name] = max(rows) if rows else None
    return out

if __name__ == '__main__':
    a = edges(sys.argv[1])
    if len(sys.argv) == 2:
        print(json.dumps(a)); sys.exit()
    b = edges(sys.argv[2])
    worst = 0; ok = True
    for x in COLS:
        ra, rb = a[x], b[x]
        print(f'x={x}: real {len(ra)} cards, html {len(rb)} cards')
        if len(ra) != len(rb): ok = False
        for (t1, b1), (t2, b2) in zip(ra, rb):
            d = max(abs(t1 - t2), abs(b1 - b2)); worst = max(worst, d)
            flag = '' if d <= 4 else '  <-- off'
            if d > 4: ok = False
            print(f'   top {t1:4d} vs {t2:4d}   bottom {b1:4d} vs {b2:4d}   off {d}{flag}')
    ia = Image.open(sys.argv[1]).convert('RGB'); ib0 = Image.open(sys.argv[2]).convert('RGB')
    ib = Image.new('RGB', ia.size, (128, 128, 128)); ib.paste(ib0.crop((0, 0, min(ib0.width, ia.width), min(ib0.height, ia.height))), (0, 0))
    Image.blend(ia, ib, 0.5).save(sys.argv[2].rsplit('.', 1)[0] + '-overlay.png')
    ba, bb = baselines(sys.argv[1]), baselines(sys.argv[2])
    for k in BOXES:
        d = abs((ba[k] or 0) - (bb[k] or 0)) if ba[k] and bb[k] else 99
        if d > 3: ok = False
        print(f'   baseline {k:10s} real {ba[k]} html {bb[k]} off {d}{"" if d <= 3 else "  <-- off"}')
    print('worst edge off:', worst, 'px;', 'PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)
