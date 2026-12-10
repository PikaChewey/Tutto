"""Writes tests/surfaces.json: each surface's crop of the reference and of the model's shot, and the
rectangles left out of SSIM. A mask covers only an icon's interior where the real one is Apple's or
another company's artwork (or an SF Symbol) and can't be used here, or a word that is the owner's
own (his user name, a disk name); frames, capsules and text around them stay in.
  .venv/bin/python tests/tools/make-surfaces.py"""
import json, os
from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(HERE, "ref")

def size(p):
    with Image.open(os.path.join(REF, p)) as im: return im.size

def px(r, ox=0, oy=0):
    x, y, w, h = r
    return [round((x + ox) * 2), round((y + oy) * 2), round(w * 2), round(h * 2)]

surfaces = []

# ---- menu bar: the Apple logo's place and the status glyphs' interiors
status = [(980.5, 8.5, 18.5, 15), (1020.5, 9, 15, 14), (1058, 9.5, 14, 13.5), (1095, 9.5, 12, 13), (1132, 9.5, 14, 13.5), (1169.5, 9.5, 8.5, 14),
          (1201, 8.5, 22, 15.5), (1244.5, 10, 17, 12), (1280, 10.5, 25.5, 11.5), (1327, 9.5, 13.5, 13)]
mb_mask = [px((20, 7, 14.5, 18))] + [px((x - .5, y - .5, w + 1, h + 1)) for x, y, w, h in status]
surfaces.append({"name": "menubar", "kind": "macos", "ref": "mac/menubar.png", "ref_rect": [0, 0, 3024, 80], "model": "desk.png", "model_rect": [0, 0, 3024, 80], "mask": mb_mask})

# ---- Dock: every icon's interior (the squircles stay), not the badges or dots
cx = [249 + 68 * k for k in range(11)] + [1028, 1096, 1164, 1263]
dock_mask = [px((c - 23, 912 - 860, 46, 46)) for c in cx]
dock_mask[-1] = px((cx[-1] - 25, 912 - 860 - 12, 50, 60))  # the Trash: the real one is full, its papers stand above the can
surfaces.append({"name": "dock", "kind": "macos", "ref": "mac/dock.png", "ref_rect": [0, 0, 3024, 244], "model": "desk.png", "model_rect": [0, 1720, 3024, 244], "mask": dock_mask})

def window(name, frame, masks):
    fx, fy, fw, fh = frame
    ox, oy = max(0, fx - 40), max(0, fy - 40)
    w, h = size(f"mac/{name}.png")
    # masks are in the window's own points; the crop starts at (ox, oy) on the screen
    m = [px(r, fx - ox, fy - oy) for r in masks]
    surfaces.append({"name": name, "kind": "macos", "ref": f"mac/{name}.png", "ref_rect": [0, 0, w, h], "model": f"{name}.png", "model_rect": [ox * 2, oy * 2, w, h], "mask": m})

# Finder: grid icons, sidebar glyphs, toolbar glyphs, the home folder's and a disk's names
fm = [(260 + 112 * c + 3, 71 + 113 * r + 3, 46, 46) for r in range(4) for c in range(6)]
fm += [(25.5, y - 10.5, 23, 21) for y in (68.5, 100.5, 164.5, 196.5, 228.5, 260.5, 324.5, 356.5, 388.5, 420.5)]
fm += [(184, 314.5, 20, 20), (184, 410.5, 20, 20), (50, 346.5, 70, 20), (50, 410.5, 60, 20)]
fm += [(236, 16, 16, 20), (278, 16, 16, 20), (621, 14, 38, 24), (685, 14, 40, 24), (756, 13, 94, 26), (883, 15, 22, 22)]
window("finder", (296, 139, 920, 436), fm)
# Safari: the address's text and its selection (a path on the owner's disk), the toolbar's SF Symbols,
# the banner's Safari icon and its close glyph
window("safari", (94, 33, 1324, 859), [(416, 10.5, 490, 27), (401, 14, 15, 15), (907, 14, 16, 16),
       (104, 16, 22, 21), (137, 19, 14, 14), (180, 16, 16, 21), (215, 16, 16, 21), (1212, 15, 20, 23), (1248, 16, 20, 20), (1284, 16, 21, 21),
       (59, 69, 46, 46), (18, 84, 19, 19)])
# its crop takes in the menu bar and the Dock's top: mask their glyphs and icons as on their own surfaces
sf = surfaces[-1]; sf["mask"] += [[x - 108, y + 14, w, h] for x, y, w, h in mb_mask]
sf["mask"] += [px((c - 23 - 54, 912 - 23, 46, 46)) for c in cx]
# System Settings: the account's name and initial (the owner's), every sidebar and list icon's interior, the
# hero's gear
rows = [218.5 + 32 * k for k in range(5)] + [391.5 + 32 * k for k in range(9)]
lis = [247.5, 290.5, 333.5, 386.5, 439.5, 492.5, 535.5, 578.5, 621.5, 664.5]
window("settings", (395, 128, 723, 669), [(30, 106, 28, 28), (70, 104, 80, 17)] + [(24.75, y - 9.5, 19, 19) for y in rows] + [(253.5, y - 9, 18, 18) for y in lis] + [(447, 80, 44, 44)])
window("textedit", (152, 73, 656, 422), [(83, 6, 16, 19), (213, 9, 13, 13)])
window("terminal", (8, 41, 860, 499), [(82, 7, 17, 16), (100, 5, 42, 21)])

# ---- Tutto's panel (reference crop starts at screen x 1104; panel at 1134.5..1454.5, 39..873.5).
# Masked: SF Symbols (tools, chips, the warning, earbuds, the footer's ellipsis) and other apps' icons
# (busiest apps, agents, limits); the capsules, cards and text around them stay in.
# The desktop's context menu: the crop is the menu plus 40 pt of desktop around it, at screen (520, 375)
surfaces.append({"name": "menu", "kind": "macos", "ref": "mac/ctxmenu.png", "ref_rect": [0, 0, 528, 582], "model": "menu.png", "model_rect": [1040, 750, 528, 582], "mask": []})

# Tutto's switcher and clipboard, each alone on the grey its render was drawn on. The switcher's render has
# 11 pt of margin above and below the panel; icons (the apps' own, drawn by us in the model) are masked.
sw_cards = [22 + 222 * k for k in range(5)]
sw_mask = [(c + 104 - 29, 11 + 8 + 40 + 5 + 4 + 65 - 29, 58, 58) for c in sw_cards] + [(c, 209, 22, 20) for c in sw_cards]
surfaces.append({"name": "switcher", "kind": "tutto", "ref": "tutto/demo/switcher-demo-dark.png", "ref_rect": [0, 22, 2280, 528], "model": "switcher.png", "model_rect": [372, 718, 2280, 528], "mask": [px(r, 0, -11) for r in sw_mask]})
cb_rows = [59 + 35 * k for k in range(7)]
cb_mask = [(16, y + 5, 24, 24) for y in cb_rows] + [(14, 16, 21, 21)]
surfaces.append({"name": "clipboard", "kind": "tutto", "ref": "tutto/demo/clipboard-palette-dark.png", "ref_rect": [0, 0, 1560, 960], "model": "clipboard.png", "model_rect": [732, 300, 1560, 960], "mask": [px(r) for r in cb_mask]})

def panel(name, y0, y1, masks, x0=30, x1=351):
    r = [round(x0 * 2), round(y0 * 2), round((x1 - x0) * 2), round((y1 - y0) * 2)]
    m = [px((x - x0, y - y0, w, h)) for x, y, w, h in masks]
    surfaces.append({"name": name, "kind": "tutto", "ref": "mac/panel.png", "ref_rect": r, "model": "panel.png", "model_rect": [2208 + r[0], r[1], r[2], r[3]], "mask": m})
tools = [(45.5 + 16 + 32 * k - 11, 99, 22, 22) for k in range(9)]
panel("panel-top", 39, 262, [(79, 61, 13, 12)] + tools + [(110, 188, 16, 16), (189, 188, 16, 16), (268, 188, 16, 16), (51, 227, 18, 16)])
panel("readings", 260, 414, [])
agents = [(51, 458 + 27 * k, 19, 19) for k in range(6)] + [(52, 649, 33, 19), (52, 709, 13, 13), (196, 709, 13, 13)]
panel("agents", 414, 767, agents)
chips = [(67.3 + 61.6 * k - 12, 778, 24, 22) for k in range(5)]
panel("controls", 767, 878, chips + [(312, 845, 18, 9)])

json.dump({"surfaces": surfaces}, open(os.path.join(HERE, "surfaces.json"), "w"), indent=1)
print(len(surfaces), "surfaces")
