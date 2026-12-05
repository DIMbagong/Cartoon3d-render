#!/usr/bin/env python3
"""Cut Syukur2-720 set planes + props into transparent PNG sprites.

Adapted from production-kopi/cut_planes.py (proven pattern):
magenta chroma key + despill + 1px erosion + alpha hardening +
connected components for floors / fg / mids / props;
walls are full-bleed — window glass is detected by colour and
punched to alpha=0 with a small feather so the far plane shows
through REAL holes; far planes are plain conversions.

Syukur2 differences vs kopi:
- 3 sets (dapur / halaman / kamar mandi), one combined fg sheet,
  4 prop sheets. No counter plane.
- props-extra: the 10-glass row and the footprint trail are NOT single
  components (row = 9 singles + 1 touching pair; trail = 10 separate
  footprints), so they are composited as union sprites from their
  component crops instead of per-component mapping.
- wall-kamarmandi is light-blue tile ALL OVER, so the light-blue glass
  detector would punch the whole wall: its window is punched via the
  WHITE frame bbox instead (frame kept, glass punched).
- wall-halaman (bamboo fence + neighbour wall) has no window: plain
  conversion, no punch.
Output: public/syukur2/. Keyed intermediates: production-syukur2/sprites/.
"""
import glob
import os
import numpy as np
from PIL import Image
from scipy import ndimage

BASE = os.path.dirname(os.path.abspath(__file__))
SHEETS = os.path.join(BASE, "sheets")
SPRITES = os.path.join(BASE, "sprites")
OUT = os.path.join(BASE, "..", "public", "syukur2")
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


def union_sprite(rgba, comps, name, pad=6):
    """Composite several components into ONE sprite on a transparent
    canvas sized to their union bbox (each comp pasted at its own
    bbox offset, so nothing outside the components leaks in)."""
    W, H = rgba.size
    x0 = max(0, min(c["bbox"][0] for c in comps) - pad)
    y0 = max(0, min(c["bbox"][1] for c in comps) - pad)
    x1 = min(W, max(c["bbox"][2] for c in comps) + pad)
    y1 = min(H, max(c["bbox"][3] for c in comps) + pad)
    cv = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0))
    for c in comps:
        bx0, by0 = c["bbox"][0], c["bbox"][1]
        cv.alpha_composite(c["img"], (bx0 - pad - x0, by0 - pad - y0))
    save(cv, name)
    return cv


# ---- far planes: plain conversion ----
for src, dst in [("far-dapur", "jendela-langit-pagi.jpg"),
                 ("far-halaman", "langit-halaman.jpg")]:
    im = Image.open(sheet(src)).convert("RGB")
    p = os.path.join(OUT, dst)
    im.save(p, quality=90)
    print(f"  {dst}: {im.size} {os.path.getsize(p)} bytes")
im = Image.open(sheet("far-kamarmandi")).convert("RGB")
p = os.path.join(OUT, "jendela-kecil.png")
im.save(p, optimize=True)
print(f"  jendela-kecil.png: {im.size} {os.path.getsize(p)} bytes")

# ---- floors / mids: single largest component ----
for src, dst in [("floor-dapur", "lantai-dapur.png"),
                 ("floor-halaman", "tanah-halaman.png"),
                 ("floor-kamarmandi", "lantai-kamar-mandi.png"),
                 ("mid-dapur", "rak-piring.png"),
                 ("mid-halaman", "pohon-mangga.png"),
                 ("mid-kamarmandi", "rak-kamar-mandi.png")]:
    rgba = key_sheet(sheet(src))
    comps = sorted(components(rgba), key=lambda c: -c["area"])
    print(src, "components:", [(c["bbox"], c["area"]) for c in comps[:2]])
    save(comps[0]["img"], dst)

# ---- foreground: 2 rows (verified on qa/contact_planes.png) ----
rgba = key_sheet(sheet("fg-all"))
rgba.save(os.path.join(SPRITES, "_keyed_fg-all.png"))
comps = components(rgba, min_frac=0.001)
assert len(comps) == 3, f"fg-all: {len(comps)} comps"
rows = rows_of(comps)
names = [["fg-tanaman-gantung.png", "fg-dahan-mangga.png"],
         ["fg-handuk.png"]]
for row, nms in zip(rows, names):
    for c, nm in zip(row, nms):
        save(c["img"], nm)

# ---- props: mapped by rows (verified on qa/contact_planes.png) ----
PROP_MAP = {
    "props-dapur": [["wastafel-keran.png", "meja-makan.png", "teko-teh.png",
                     "gelas-anak.png"],
                    ["ember-setengah.png", "kursi.png", "kucing-tidur.png"]],
    "props-halaman": [["sumur-timba.png", "ember.png", "gayung.png"],
                      ["batu-duduk.png", "jam-dinding-halaman.png",
                       "ember-ibu.png"]],
}
for src, names_rows in PROP_MAP.items():
    rgba = key_sheet(sheet(src))
    rgba.save(os.path.join(SPRITES, f"_keyed_{src}.png"))
    comps = components(rgba, min_frac=0.001)
    want = sum(len(r) for r in names_rows)
    assert len(comps) == want, f"{src}: {len(comps)} comps vs {want} names"
    rows = rows_of(comps)
    for row, nms in zip(rows, names_rows):
        assert len(row) == len(nms), f"{src}: row {len(row)} vs {len(nms)}"
        for c, nm in zip(row, nms):
            save(c["img"], nm)

# ---- props-kamarmandi: by cx ----
rgba = key_sheet(sheet("props-kamarmandi"))
rgba.save(os.path.join(SPRITES, "_keyed_props-kamarmandi.png"))
comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
assert len(comps) == 2, f"props-kamarmandi: {len(comps)} comps"
save(comps[0]["img"], "bak-mandi.png")
save(comps[1]["img"], "bangku-kecil.png")

# ---- props-extra: union sprites (see header note) ----
rgba = key_sheet(sheet("props-extra"))
rgba.save(os.path.join(SPRITES, "_keyed_props-extra.png"))
comps = components(rgba, min_frac=0.001)
print("props-extra comps:", [(round(c["cx"], 3), round(c["cy"], 3), c["area"]) for c in comps])
tower = [c for c in comps if c["area"] > 100000]
assert len(tower) == 1, f"props-extra tower: {len(tower)}"
save(tower[0]["img"], "menara-gelas.png")
glasses = sorted([c for c in comps
                  if abs(c["cy"] - 0.522) < 0.02 and c["area"] > 10000],
                 key=lambda c: c["cx"])
assert len(glasses) == 10, f"props-extra glasses row: {len(glasses)} comps"
union_sprite(rgba, glasses, "gelas-sepuluh.png")
prints = [c for c in comps if c["area"] < 3000]
assert len(prints) == 10, f"props-extra footprints: {len(prints)} comps"
union_sprite(rgba, prints, "jejak-langkah.png")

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
    # >= 5% of the largest piece (drops pale clock-face specks).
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


def punch_wall_frame(src, dst, inset=12):
    """Punch a window whose glass cannot be colour-separated from the
    wall (wall-kamarmandi: light-blue tile everywhere). Detect the
    WHITE frame, punch the interior rect (frame kept)."""
    im = Image.open(sheet(src)).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    H, W = a.shape[:2]
    white = (a[..., 0] > 225) & (a[..., 1] > 225) & (a[..., 2] > 225)
    white = ndimage.binary_opening(white, structure=np.ones((3, 3)))
    lab, n = ndimage.label(white)
    best = None
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < 0.001 * H * W:
            continue
        if best is None or len(xs) > best[0]:
            best = (len(xs), xs.min(), ys.min(), xs.max(), ys.max())
    assert best, f"{src}: no white frame found"
    _, x0, y0, x1, y1 = best
    print(f"  {dst}: frame bbox frac "
          f"({x0/W:.3f},{y0/H:.3f},{x1/W:.3f},{y1/H:.3f}) area={best[0]}")
    keep = np.zeros((H, W), dtype=bool)
    keep[y0 + inset:y1 - inset + 1, x0 + inset:x1 - inset + 1] = True
    ys, xs = np.where(keep)
    print(f"  {dst}: hole frac "
          f"({xs.min()/W:.3f},{ys.min()/H:.3f},{xs.max()/W:.3f},{ys.max()/H:.3f})")
    m = ndimage.binary_erosion(keep, structure=np.ones((3, 3)), iterations=3)
    m = ndimage.gaussian_filter(m.astype(np.float32), 1.6)
    alpha = (1.0 - m) * 255.0
    rgba = np.dstack([a, alpha]).astype(np.uint8)
    p = os.path.join(OUT, dst)
    img = Image.fromarray(rgba, "RGBA")
    img.save(p, optimize=True)
    print(f"  {dst}: {img.size} {os.path.getsize(p)} bytes")


punch_wall("wall-dapur", "dinding-dapur.png")
# wall-halaman: NO punch — bamboo fence + neighbour wall, no window
im = Image.open(sheet("wall-halaman")).convert("RGB")
p = os.path.join(OUT, "pagar-bambu.png")
im.save(p, optimize=True)
print(f"  pagar-bambu.png: {im.size} {os.path.getsize(p)} bytes (no holes)")
punch_wall_frame("wall-kamarmandi", "dinding-biru.png")
