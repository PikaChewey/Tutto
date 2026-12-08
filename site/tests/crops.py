"""Six pairs of system-chrome crops, real capture and model at the same 2x scale, in random
left/right order. The answer key goes to a separate file the judge never sees.
  python3 tests/crops.py <macref dir> <model shots dir> <out dir> [seed]"""
import json, random, sys
from PIL import Image

ref, shots, out = sys.argv[1], sys.argv[2], sys.argv[3]
rnd = random.Random(int(sys.argv[4]) if len(sys.argv) > 4 else None)
R = lambda n: Image.open(f'{ref}/{n}').convert('RGBA')
S = lambda n: Image.open(f'{shots}/{n}').convert('RGBA')
rects = json.load(open(f'{shots}/rects.json'))
px = lambda r: {k: round(v * 2) for k, v in r.items()}

desk = R('desk-full.png'); s1, s2, s3 = S('shot1.png'), S('shot2.png'), S('shot3.png')
pairs = {}
# 1 the right half of the menu bar
pairs['menubar'] = (desk.crop((3024 - 1300, 0, 3024, 66)), s1.crop((2880 - 1300, 0, 2880, 66)))
# 2 a window's title bar with its traffic lights (the front window's top-left corner)
n = px(rects['notes'])
pairs['titlebar'] = (desk.crop((1508, 72, 1508 + 420, 72 + 130)), s1.crop((n['x'] - 10, n['y'] - 10, n['x'] + 410, n['y'] + 120)))
wall = S('wall.png')
def on_wall(img, x, y):
    """A real capture (with its transparent corners and shadow) laid on the model's own wallpaper."""
    w = wall.crop((x, y, x + img.width, y + img.height)).copy(); w.alpha_composite(img); return w
# 3 a Finder-style sidebar (inactive window)
f = px(rects['files'])
pairs['sidebar'] = (on_wall(R('finder-ns.png').crop((0, 0, 480, 820)), f['x'], f['y']), s2.crop((f['x'], f['y'], f['x'] + 480, f['y'] + 820)))
# 4 a TextEdit-style document window (inactive)
d = px(rects['doc']); real = R('textedit-ns.png')
pairs['textedit'] = (on_wall(real, d['x'], d['y']), s2.crop((d['x'], d['y'], d['x'] + real.width, d['y'] + real.height)))
# 5 the Dock's glass shelf: its left end
k = px(rects['dock'])
pairs['dock'] = (desk.crop((200, 1764, 1100, 1964)), s1.crop((k['x'] - 12, k['y'] - 22, k['x'] - 12 + 900, k['y'] - 22 + 200)))
# 6 the desktop's right-click menu (a real system menu), on the same wallpaper
m = px(rects['menu']); real = R('ctxmenu.png'); x0, y0 = m['x'] - 47, m['y'] - 38
pairs['menu'] = (on_wall(real, x0, y0), s3.crop((x0, y0, x0 + real.width, y0 + real.height)))

key = {}
for i, (name, (r, mdl)) in enumerate(pairs.items(), 1):
    a, b = (r, mdl) if rnd.random() < .5 else (mdl, r)
    key[f'pair{i}'] = {'name': name, 'real': 'A' if a is r else 'B'}
    a.convert('RGB').save(f'{out}/pair{i}-A.png'); b.convert('RGB').save(f'{out}/pair{i}-B.png')
json.dump(key, open(f'{out}/../answer-key.json', 'w'), indent=1)
print('wrote', len(pairs), 'pairs')
