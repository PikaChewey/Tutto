"""Real versus model, surface by surface. For each surface in tests/surfaces.json it crops the
reference (tests/ref, gitignored) and the model's screenshot (tests/out/shots) to the same rectangle
at 2x and reports:
  SSIM   luminance SSIM (gaussian window, sigma 1.5) at 2x, averaged over the pixels not masked;
  dE     mean CIEDE2000 colour difference over the same pixels;
  edge   the largest offset, in points, between where an edge is in the reference and in the model:
         the crop is cut into 48 x 48 px tiles; each tile with edges in it is matched (normalised
         cross-correlation of the two edge maps, +-12 px) and its shift is that tile's offset (the
         smallest shift scoring within 3.5 % of the best, so a slide along a straight edge isn't one);
         tiles that match nowhere (corr < .5) are counted as 'miss'.
Masked rectangles are icon interiors that can't be Apple's or another company's artwork (licences in
tests/accuracy-log.md); their frames stay in. Writes a side-by-side and a diff heat map per surface to
tests/out/round-N/ and appends the table to tests/accuracy-log.md.
  .venv/bin/python tests/accuracy.py <round> [surface…] [--no-log]"""
import json, sys, os, math, io
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageCms
from skimage.metrics import structural_similarity
from skimage.color import rgb2lab, deltaE_ciede2000
from scipy.ndimage import gaussian_filter, sobel
from skimage.feature import match_template

HERE = os.path.dirname(os.path.abspath(__file__))
TARGET = {"macos": 0.90, "tutto": 0.92}

SRGB = ImageCms.createProfile("sRGB")

def load(path, rect, bg=None):
    im = Image.open(path)
    # screencapture tags its PNGs with the display's profile; the browser's shots are sRGB. Compare
    # both in sRGB (the wallpaper file and its capture then differ by < 0.3 per channel).
    icc = im.info.get("icc_profile")
    if icc:
        src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
        im = ImageCms.profileToProfile(im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB"), src, SRGB, renderingIntent=0)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        base = Image.new("RGBA", im.size, tuple(bg) + (255,) if bg else (0, 0, 0, 255))
        base.alpha_composite(im)
        im = base
    im = im.convert("RGB")
    x, y, w, h = rect
    if x < 0 or y < 0 or x + w > im.width or y + h > im.height:
        pad = Image.new("RGB", (max(im.width, x + w) - min(0, x), max(im.height, y + h) - min(0, y)), tuple(bg) if bg else (0, 0, 0))
        pad.paste(im, (-min(0, x), -min(0, y)))
        im, x, y = pad, x - min(0, x), y - min(0, y)
    return np.asarray(im.crop((x, y, x + w, y + h))).astype(np.float32)

def luminance(a): return a[..., 0] * .2126 + a[..., 1] * .7152 + a[..., 2] * .0722

def edge_map(l):
    s = gaussian_filter(l, 1.0)
    return np.hypot(sobel(s, 0), sobel(s, 1))

def edge_offsets(lr, lm, keep, tile=48, search=12):
    # masked pixels carry no edges in either image, as they carry no SSIM or colour error
    er, em = edge_map(lr) * keep, edge_map(lm) * keep
    h, w = er.shape
    worst, misses, tiles = 0.0, 0, 0
    for ty in range(0, h - tile + 1, tile):
        for tx in range(0, w - tile + 1, tile):
            if keep[ty:ty + tile, tx:tx + tile].mean() < .6: continue
            a = er[ty:ty + tile, tx:tx + tile]
            if a.max() < 40 or (a > 25).mean() < .02: continue      # a flat tile: nothing to place
            tiles += 1
            y0, x0 = max(0, ty - search), max(0, tx - search)
            region = em[y0:min(h, ty + tile + search), x0:min(w, tx + tile + search)]
            ncc = np.clip(np.nan_to_num(match_template(region, a)), -1, 1)   # an edgeless window scores 0
            # prefer the smallest shift among near-equal peaks: along a straight edge every shift
            # matches about as well (the aperture problem), so a tie within 3.5 % is not a move;
            # a real shift across an edge costs far more than that (tests/tools/edges.py --selftest)
            peak = ncc.max()
            cand = np.argwhere(ncc >= peak - abs(peak) * .035)
            dys, dxs = cand[:, 0] + y0 - ty, cand[:, 1] + x0 - tx
            k = np.argmin(np.abs(dys) + np.abs(dxs))
            best, bd = float(peak), (int(dxs[k]), int(dys[k]))
            if best < .5: misses += 1; continue
            worst = max(worst, math.hypot(*bd) / 2)                # 2x px to points
    return worst, misses, tiles

def heat(diff):
    d = np.clip(diff / 20.0, 0, 1)
    r = np.clip(d * 3, 0, 1); g = np.clip(d * 3 - 1, 0, 1); b = np.clip(d * 3 - 2, 0, 1)
    return (np.stack([r, g, b], -1) * 255).astype(np.uint8)

def measure(s, shots, outdir):
    bg = s.get("bg")
    ref = load(os.path.join(HERE, "ref", s["ref"]), s["ref_rect"], bg)
    mdl = load(os.path.join(shots, s["model"]), s["model_rect"], bg)
    keep = np.ones(ref.shape[:2], bool)
    for x, y, w, h in s.get("mask", []):
        keep[max(0, y):y + h, max(0, x):x + w] = False
    lr, lm = luminance(ref), luminance(mdl)
    _, smap = structural_similarity(lr, lm, data_range=255, gaussian_weights=True, sigma=1.5, use_sample_covariance=False, full=True)
    ssim = float(smap[keep].mean())
    de = deltaE_ciede2000(rgb2lab(ref / 255), rgb2lab(mdl / 255))
    dE = float(de[keep].mean())
    edge, miss, tiles = edge_offsets(lr, lm, keep)
    # side-by-side: reference | model | difference (masked areas hatched)
    h, w = ref.shape[:2]
    sheet = Image.new("RGB", (w * 3 + 40, h + 34), (24, 24, 26))
    d = ImageDraw.Draw(sheet)
    for i, (img, label) in enumerate([(ref, "real"), (mdl, "model"), (heat(de), f"dE  SSIM {ssim:.3f}")]):
        im = Image.fromarray(img.astype(np.uint8))
        if i == 2:
            dd = ImageDraw.Draw(im)
            for x, y, mw, mh in s.get("mask", []): dd.rectangle([x, y, x + mw, y + mh], outline=(90, 160, 255), width=2)
        sheet.paste(im, (i * (w + 20), 34))
        d.text((i * (w + 20) + 6, 8), f"{s['name']}  {label}", fill=(230, 230, 230))
    sheet.save(os.path.join(outdir, f"{s['name']}.png"))
    Image.fromarray(heat(de)).save(os.path.join(outdir, f"{s['name']}-diff.png"))
    return {"name": s["name"], "kind": s["kind"], "ssim": ssim, "dE": dE, "edge": edge, "miss": miss, "tiles": tiles}

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    rnd = args[0] if args else "0"
    pick = set(args[1:])
    spec = json.load(open(os.path.join(HERE, "surfaces.json")))
    shots = os.path.join(HERE, "out", "shots")
    outdir = os.path.join(HERE, "out", f"round-{rnd}")
    os.makedirs(outdir, exist_ok=True)
    rows = []
    for s in spec["surfaces"]:
        if pick and s["name"] not in pick: continue
        try:
            rows.append(measure(s, shots, outdir))
        except FileNotFoundError as e:
            print(f"skip {s['name']}: {e}")
    lines = [f"| surface | kind | SSIM | target | ΔE2000 | edge pt | tiles missed | pass |", "|---|---|---|---|---|---|---|---|"]
    for r in rows:
        ok = r["ssim"] >= TARGET[r["kind"]] and r["dE"] <= 3 and r["edge"] <= 2
        r["pass"] = ok
        lines.append(f"| {r['name']} | {r['kind']} | {r['ssim']:.3f} | {TARGET[r['kind']]:.2f} | {r['dE']:.2f} | {r['edge']:.1f} | {r['miss']}/{r['tiles']} | {'yes' if ok else 'no'} |")
    mean = sum(r["ssim"] for r in rows) / max(1, len(rows))
    lines.append(f"\nMean SSIM {mean:.4f} over {len(rows)} surfaces; {sum(r['pass'] for r in rows)} of {len(rows)} pass.")
    table = "\n".join(lines)
    print(table)
    json.dump({"round": rnd, "mean": mean, "rows": rows}, open(os.path.join(outdir, "result.json"), "w"), indent=1)
    if "--no-log" not in sys.argv:
        with open(os.path.join(HERE, "accuracy-log.md"), "a") as f:
            f.write(f"\n## Round {rnd}\n\n{table}\n")

if __name__ == "__main__":
    main()
