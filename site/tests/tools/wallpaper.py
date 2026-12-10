"""Draws the model Mac's wallpapers: original abstract glass ribbons in the manner of macOS 26's
dark wallpapers (no Apple artwork). Writes public/wall-<n>.webp at the model's 2x size.
  .venv/bin/python tests/tools/wallpaper.py [out dir]"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

W, H = 3024, 1964
out = sys.argv[1] if len(sys.argv) > 1 else "public"
rng = np.random.default_rng(7)
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = x / W, y / H

def lerp(a, b, t): return a + (b - a) * t
def rgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def smooth(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)

def ribbon_field(c, amp, freq, phase, slope):
    """Signed distance (in v units) from a wavy curve across the screen."""
    curve = c + slope * (u - .5) + amp[0] * np.sin(2 * np.pi * (freq[0] * u + phase[0])) + amp[1] * np.sin(2 * np.pi * (freq[1] * u + phase[1]))
    return v - curve

def paint(palette, ribbons, glow_at):
    deep, mid, lit, rim, warm = (rgb(c) for c in palette)
    img = np.zeros((H, W, 3), np.float32)
    # sky: deep at the top, lifting toward a lit band low on the screen
    t = smooth(v * 1.05)
    img[:] = (deep * (1 - t)[..., None] + mid * t[..., None])
    gx, gy, gr = glow_at
    g = np.exp(-(((u - gx) * 1.5) ** 2 + ((v - gy) * 1.9) ** 2) / gr)
    img += (lit - mid) * (g * .75)[..., None]
    for i, (c, amp, freq, phase, slope, width, tint) in enumerate(ribbons):
        d = ribbon_field(c, amp, freq, phase, slope)
        band = smooth(d / width + 1) * (1 - smooth(d / width))          # inside the ribbon, soft both sides
        shade = smooth((d / width + 1) / 2)                              # dark at the top edge, light below
        col = lerp(deep * .6, rgb(tint), (shade ** 1.6)[..., None])
        a = band * .82
        img = img * (1 - a[..., None]) + col * a[..., None]
        edge = np.exp(-((d + width * .015) / (width * .022)) ** 2)       # a lit rim along its upper edge
        halo = np.exp(-((d + width * .02) / (width * .16)) ** 2)
        img += rim * (edge * .32 + halo * .07)[..., None]
        sheen = np.exp(-((d - width * .3) / (width * .22)) ** 2) * band   # a soft fold of light inside
        img += (rim * .6 + warm * .4) * (sheen * .16)[..., None]
        shadow = np.exp(-((d - width * 1.05) / (width * .18)) ** 2)      # it casts on the next one down
        img *= (1 - .25 * shadow)[..., None]
    img = gaussian_filter(img, sigma=(2.2, 2.2, 0))
    vign = 1 - .35 * (((u - .5) * 1.2) ** 2 + ((v - .45) * 1.1) ** 2)
    img *= vign[..., None]
    img += rng.normal(0, .006, img.shape).astype(np.float32)             # grain: no banding
    return Image.fromarray((np.clip(img, 0, 1) ** (1 / 1.0) * 255 + .5).astype(np.uint8))

walls = [
    (("#030716", "#0b1d4a", "#2f5fc4", "#9cc4ff", "#b9a8ff"), [
        (.34, (.07, .02), (.5, 1.4), (.1, .3), -.34, .34, "#2550b8"),
        (.56, (.08, .025), (.45, 1.1), (.55, .7), -.26, .30, "#3468d8"),
        (.79, (.06, .02), (.42, 1.3), (.25, .9), -.18, .26, "#4f86f2"),
    ], (.62, .78, .20)),
    (("#050a12", "#0c2a33", "#2b8a8e", "#a6f0e6", "#ffd9a8"), [
        (.42, (.05, .02), (.5, 1.2), (.3, .1), -.14, .30, "#1f6f78"),
        (.66, (.05, .03), (.45, 1.0), (.7, .4), -.08, .24, "#2f9c9a"),
    ], (.35, .8, .22)),
    (("#0b0614", "#22123f", "#7a45c8", "#e0c6ff", "#ffb0a0"), [
        (.40, (.06, .02), (.5, 1.3), (.2, .5), -.2, .28, "#5a2fa8"),
        (.64, (.05, .025), (.55, 1.0), (.6, .2), -.1, .26, "#8a52e0"),
        (.84, (.04, .02), (.4, 1.2), (.1, .8), -.05, .2, "#b07cff"),
    ], (.7, .75, .2)),
]
for n, (pal, rib, glow) in enumerate(walls):
    im = paint(pal, rib, glow)
    im.save(f"{out}/wall-{n}.webp", quality=88, method=6)
    im.resize((W // 2, H // 2), Image.LANCZOS).save(f"{out}/wall-{n}-1x.webp", quality=86, method=6)
    print("wrote", n)
