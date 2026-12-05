#!/usr/bin/env python3
"""Cut Kopi720 set planes + props into transparent PNG sprites.

Adapted from production-hiduptest3/cut_planes3.py (proven pattern):
magenta chroma key + despill + 1px erosion + alpha hardening +
connected components for counter / floors / fg / mids / props;
walls are full-bleed — window glass is detected by colour and
punched to alpha=0 with a small feather so the far plane shows
through REAL holes; far planes are plain conversions.

Differences vs hiduptest3:
- Wall holes are punched with the PIXEL MASK (eroded 3px +
  feathered), not bbox rects — this preserves the Lloyd window's
  wooden muntin grid (panes punched, bars survive) and the arched
  window shapes of masjid/moor.
- masjid window = light-blue glass PLUS the dark-navy night arch
  above it (union mask).
- bukit wall is NOT punched (its light-blue patches are sky).
- props-teras: the big mug's steam detached into 2 tiny components
  during keying; they are merged back into the mug crop.
Output: public/kopi/. Keyed intermediates: production-kopi/sprites/.
"""
import glob
import os
import numpy as np
from PIL import Image
from scipy import ndimage

BASE = os.path.dirname(os.path.abspath(__file__))
SHEETS = os.path.join(BASE, "sheets")
SPRITES = os.path.join(BASE, "sprites")
OUT = os.path.join(BASE, "..", "public", "kopi")
os.makedirs(OUT, exist_ok=True)
os.makedirs(SPRITES, exist_ok=True)


def sheet(name):
    hits = sorted(glob.glob(os.path.join(SHEETS, f"media-generation-digi-{name}-0-*.webp")))
    assert hits, name
    return hits[0]


def key_sheet(path):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    score = (np.minimum(r, b) - g) / 255.0
    alpha = np.clip((0.38 - score) / 0.28, 0.0, 1.0)
    out = a.copy()
    semi = (alpha > 0.0) & (alpha < 1.0)
    cap = g + (1.0 - alpha) * 90.0
    out[..., 0] = np.where(semi, np.minimum(r, np.maximum(cap, g)), r)
    out[..., 2] = np.where(semi, np.minimum(b, np.maximum(cap, g)), b)
    alpha_er = ndimage.grey_erosion(alpha, size=(3, 3))
    alpha = np.minimum(alpha, np.where(alpha > 0.98, alpha, alpha_er + 0.15))
    alpha = np.where(alpha < 0.45, 0.0, alpha)
    rgba = np.dstack([out, alpha * 255.0]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def components(rgba, min_frac=0.004, pad=6):
    alpha = np.asarray(rgba)[..., 3]
    mask = alpha > 110
    mask = ndimage.binary_opening(mask, structure=np.ones((3, 3)))
    lab, n = ndimage.label(mask)
    H, W = mask.shape
    total = H * W
    found = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < min_frac * total:
            continue
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        crop = rgba.crop((max(0, x0 - pad), max(0, y0 - pad),
                          min(W, x1 + pad), min(H, y1 + pad)))
        found.append({"img": crop, "cx": xs.mean() / W, "cy": ys.mean() / H,
                      "area": len(xs), "bbox": (int(x0), int(y0), int(x1), int(y1))})
    return found


def save(img, name):
    p = os.path.join(OUT, name)
    img.save(p, optimize=True)
    print(f"  {name}: {img.size} {os.path.getsize(p)} bytes")


def rows_of(comps):
    ss = sorted(comps, key=lambda c: c["cy"])
    gaps = [(ss[i + 1]["cy"] - ss[i]["cy"], i) for i in range(len(ss) - 1)]
    _, cut = max(gaps)
    return [sorted(ss[: cut + 1], key=lambda c: c["cx"]),
            sorted(ss[cut + 1:], key=lambda c: c["cx"])]


# ---- far planes: plain conversion ----
for src, dst in [("far-kedai", "jendela-langit-pagi.jpg"),
                 ("far-ethiopia", "langit-ethiopia.jpg"),
                 ("far-mekkah", "jalan-mekkah.jpg"),
                 ("far-london", "pelabuhan-london.jpg"),
                 ("far-salju", "langit-salju.jpg")]:
    im = Image.open(sheet(src)).convert("RGB")
    p = os.path.join(OUT, dst)
    im.save(p, quality=90)
    print(f"  {dst}: {im.size} {os.path.getsize(p)} bytes")
im = Image.open(sheet("far-bulan")).convert("RGB")
p = os.path.join(OUT, "jendela-bulan.png")
im.save(p, optimize=True)
print(f"  jendela-bulan.png: {im.size} {os.path.getsize(p)} bytes")

# ---- counter / floors: single largest component ----
for src, dst in [("counter-kedai", "konter-kayu.png"),
                 ("floor-kedai", "lantai-kedai.png"),
                 ("floor-padang", "padang-rumput.png"),
                 ("floor-karpet", "karpet-merah.png"),
                 ("floor-mekkah", "lantai-kedai-mekkah.png"),
                 ("floor-lloyd", "lantai-kayu-gelap.png"),
                 ("floor-teras", "teras-salju.png")]:
    rgba = key_sheet(sheet(src))
    comps = sorted(components(rgba), key=lambda c: -c["area"])
    print(src, "components:", [(c["bbox"], c["area"]) for c in comps[:2]])
    save(comps[0]["img"], dst)

# ---- foreground: 2 rows x 3 (verified on qa/contact_planes.png) ----
rgba = key_sheet(sheet("fg-all"))
rgba.save(os.path.join(SPRITES, "_keyed_fg-all.png"))
comps = components(rgba, min_frac=0.001)
assert len(comps) == 6, f"fg-all: {len(comps)} comps"
rows = rows_of(comps)
names = [["fg-daun-jendela.png", "fg-dahan.png", "fg-tirai.png"],
         ["fg-tirai-mekkah.png", "fg-lampu-gantung.png", "fg-dahan-salju.png"]]
for row, nms in zip(rows, names):
    for c, nm in zip(row, nms):
        save(c["img"], nm)

# ---- mids: one row of 5, left -> right (verified visually) ----
rgba = key_sheet(sheet("mids-all"))
rgba.save(os.path.join(SPRITES, "_keyed_mids-all.png"))
comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
assert len(comps) == 5, f"mids-all: {len(comps)} comps"
for c, nm in zip(comps, ["semak-kopi.png", "rak-buku.png", "rak-rempah.png",
                         "rak-pipa.png", "pagar-salu.png"]):
    save(c["img"], nm)

# ---- props: mapped by cx order (verified on qa/contact_planes.png) ----
PROP_MAP = {
    "props-kedai": ["kursi-kosong.png", "meja-depan.png", "cangkir-kosong.png",
                    "cangkir-isi.png", "cangkir-teh.png"],
    "props-padang": ["tongkat-gembala.png", "keranjang-buah.png",
                     "dahan-buah.png", "pintu-biara.png"],
    "props-sufi": ["meja-rendah.png", "lampu-minyak.png", "teko-kecil.png",
                   "cangkir-sufi.png"],
    "props-mekkah": ["meja-bundar.png", "papan-catur.png", "bantal-lantai.png",
                     "cangkir-mekkah-1.png", "cangkir-mekkah-2.png"],
    "props-lloyd": ["meja-panjang.png", "peta-laut-kertas.png", "lilin.png",
                    "cangkir-lloyd-1.png", "cangkir-lloyd-2.png"],
}
for src, names in PROP_MAP.items():
    rgba = key_sheet(sheet(src))
    rgba.save(os.path.join(SPRITES, f"_keyed_{src}.png"))
    comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
    assert len(comps) == len(names), f"{src}: {len(comps)} comps vs {len(names)} names"
    for c, nm in zip(comps, names):
        save(c["img"], nm)

# ---- props-teras: steam fragments merge back into the big mug ----
rgba = key_sheet(sheet("props-teras"))
rgba.save(os.path.join(SPRITES, "_keyed_props-teras.png"))
comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
print("props-teras comps:", [(round(c["cx"], 3), c["bbox"], c["area"]) for c in comps])
assert len(comps) == 5, f"props-teras: {len(comps)} comps"
table = min(comps, key=lambda c: c["cx"])
cup = max(comps, key=lambda c: c["cx"])
rest = [c for c in comps if c not in (table, cup)]
mug = max(rest, key=lambda c: c["area"])
steam = [c for c in rest if c is not mug]
save(table["img"], "meja-teras.png")
save(cup["img"], "cangkir-kecil.png")
# mug crop = union bbox of mug body + its detached steam wisps
x0 = min([mug["bbox"][0]] + [s["bbox"][0] for s in steam])
y0 = min([mug["bbox"][1]] + [s["bbox"][1] for s in steam])
x1 = max([mug["bbox"][2]] + [s["bbox"][2] for s in steam])
y1 = max([mug["bbox"][3]] + [s["bbox"][3] for s in steam])
pad = 6
W, H = rgba.size
mug_img = rgba.crop((max(0, x0 - pad), max(0, y0 - pad),
                     min(W, x1 + pad), min(H, y1 + pad)))
save(mug_img, "cangkir-besar.png")

# ---- walls: mask-based window punching ----
def light_blue(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (b > r + 22) & (b > g + 6) & (r > 95)


def punch_wall(src, dst, extra_mask_fn=None, min_frac=0.002):
    im = Image.open(sheet(src)).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    H, W = a.shape[:2]
    mask = light_blue(a)
    if extra_mask_fn is not None:
        mask = mask | extra_mask_fn(a, H, W)
    mask = ndimage.binary_opening(mask, structure=np.ones((5, 5)))
    lab, n = ndimage.label(mask)
    areas = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        areas.append((len(xs), i))
    # keep only substantial pieces: >= min_frac of the image AND
    # >= 5% of the largest piece (drops the pale clock-face specks on
    # wall-kedai, which are ~0.5% of the real window; keeps all 36
    # similar-sized Lloyd panes).
    max_area = max(a for a, _ in areas) if areas else 0
    keep = np.zeros_like(mask)
    for area, i in areas:
        if area < min_frac * H * W:
            continue
        if area < 0.05 * max_area:
            continue
        keep[lab == i] = True
    ys, xs = np.where(keep)
    if len(xs):
        print(f"  {dst}: hole union frac "
              f"({xs.min()/W:.3f},{ys.min()/H:.3f},{xs.max()/W:.3f},{ys.max()/H:.3f}) "
              f"area={len(xs)}")
    else:
        print(f"  {dst}: no hole punched")
    m = ndimage.binary_erosion(keep, structure=np.ones((3, 3)), iterations=3)
    m = ndimage.gaussian_filter(m.astype(np.float32), 1.6)
    alpha = (1.0 - m) * 255.0
    rgba = np.dstack([a, alpha]).astype(np.uint8)
    p = os.path.join(OUT, dst)
    img = Image.fromarray(rgba, "RGBA")
    img.save(p, optimize=True)
    print(f"  {dst}: {img.size} {os.path.getsize(p)} bytes")
    if os.path.getsize(p) > 2_500_000:
        q = img.quantize(colors=256, method=Image.FASTOCTREE)
        q.save(p, optimize=True)
        print(f"  {dst} quantized -> {os.path.getsize(p)} bytes")


def masjid_extra(a, H, W):
    # dark-navy night arch above the light-blue glass
    mean = a.mean(axis=2)
    dark = (mean < 110) & (a[..., 2] > a[..., 0] + 15) & (a[..., 2] > a[..., 1] + 10)
    dark[:, :int(W * 0.25)] = False
    dark[:, int(W * 0.75):] = False
    dark[int(H * 0.45):, :] = False
    return dark


punch_wall("wall-kedai", "dinding-kedai.png")
punch_wall("wall-masjid", "dinding-masjid.png", extra_mask_fn=masjid_extra)
punch_wall("wall-moor", "dinding-moor.png")
punch_wall("wall-lloyd", "dinding-lloyd.png")
punch_wall("wall-teras", "dinding-kayu-teras.png")
punch_wall("wall-biara", "biara-batu.png")
# bukit: NO punch — its light-blue patches are sky, not a window
im = Image.open(sheet("wall-bukit")).convert("RGB")
p = os.path.join(OUT, "bukit-hijau.png")
im.save(p, optimize=True)
print(f"  bukit-hijau.png: {im.size} {os.path.getsize(p)} bytes (no holes)")

# ---- props-extra: S11 passing silhouette + S7 oud (not named as
# files in DENAH, but the script beats need them: "SATU bayangan
# Sufi melintas" S11, "musisi memetik oud" S7) ----
rgba = key_sheet(sheet("props-extra"))
rgba.save(os.path.join(SPRITES, "_keyed_props-extra.png"))
comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
assert len(comps) == 2, f"props-extra: {len(comps)} comps"
save(comps[0]["img"], "silhouette-sufi.png")
save(comps[1]["img"], "oud.png")
