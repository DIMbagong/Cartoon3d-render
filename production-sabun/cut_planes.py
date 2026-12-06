#!/usr/bin/env python3
"""Cut Sabun720 set planes + props into transparent PNG sprites.

Adapted from production-kopi/cut_planes.py (proven pattern):
magenta chroma key + despill + 1px erosion + alpha hardening +
connected components for counter / floors / fg / mids / props;
walls are full-bleed — window glass is detected by colour and
punched to alpha=0 with a small feather so the far plane shows
through REAL holes; far planes are plain conversions.

Differences vs Kopi:
- Wall holes are punched with the PIXEL MASK (eroded 3px +
  feathered), not bbox rects — preserves arched window shapes.
- wall-kota is NOT punched (dark-grey glass, not light blue) —
  like Kopi's bukit wall.
- wall-kamar-mandi mirror is silver-grey (NOT light blue) so only the
  window is punched.
- fg-all2 has 2 items (1 row); mids-all has 4, mids2-all has 3.
Output: public/sabun/. Keyed intermediates: production-sabun/sprites/.
"""
import glob
import os
import numpy as np
from PIL import Image
from scipy import ndimage

BASE = os.path.dirname(os.path.abspath(__file__))
SHEETS = os.path.join(BASE, "sheets")
SPRITES = os.path.join(BASE, "sprites")
OUT = os.path.join(BASE, "..", "public", "sabun")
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


def merge_contained(rgba, comps, pad=6):
    """Absorb any component whose bbox is fully inside another's bbox
    (keying can detach small parts, e.g. olives off their branch).
    Re-crops from the full keyed RGBA so no pixels are lost."""
    W, H = rgba.size
    kept = []
    used = [False] * len(comps)
    for i, c in enumerate(comps):
        if used[i]:
            continue
        x0, y0, x1, y1 = c["bbox"]
        for j, d in enumerate(comps):
            if j == i or used[j]:
                continue
            dx0, dy0, dx1, dy1 = d["bbox"]
            if dx0 >= x0 and dy0 >= y0 and dx1 <= x1 and dy1 <= y1:
                used[j] = True
                print(f"  merged fragment {d['bbox']} (area {d['area']}) into {c['bbox']}")
        crop = rgba.crop((max(0, x0 - pad), max(0, y0 - pad),
                          min(W, x1 + pad), min(H, y1 + pad)))
        kept.append({"img": crop, "cx": (x0 + x1) / 2 / W, "cy": (y0 + y1) / 2 / H,
                     "area": c["area"], "bbox": (x0, y0, x1, y1)})
    return kept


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
for src, dst in [("far-kamar-mandi", "jendela-langit-pagi.jpg"),
                 ("far-babilonia", "langit-babilonia.jpg"),
                 ("far-mesir", "langit-mesir.jpg"),
                 ("far-romawi", "langit-romawi.jpg"),
                 ("far-arab", "langit-arab.jpg"),
                 ("far-lab", "langit-lab.jpg"),
                 ("far-wina", "langit-wina.jpg"),
                 ("far-kota", "langit-kota.jpg")]:
    im = Image.open(sheet(src)).convert("RGB")
    p = os.path.join(OUT, dst)
    im.save(p, quality=90)
    print(f"  {dst}: {im.size} {os.path.getsize(p)} bytes")

# ---- counter / floors: single largest component ----
for src, dst in [("floor-kamar-mandi", "lantai-kamar-mandi.png"),
                 ("floor-babilonia", "lantai-babilonia.png"),
                 ("floor-mesir", "lantai-mesir.png"),
                 ("floor-romawi", "lantai-romawi.png"),
                 ("floor-arab", "lantai-arab.png"),
                 ("floor-lab", "lantai-lab.png"),
                 ("floor-wina", "lantai-wina.png"),
                 ("floor-kota", "lantai-kota.png")]:
    rgba = key_sheet(sheet(src))
    comps = sorted(components(rgba), key=lambda c: -c["area"])
    print(src, "components:", [(c["bbox"], c["area"]) for c in comps[:2]])
    save(comps[0]["img"], dst)

# ---- foreground: 2 rows x 3 (verified on qa/contact_planes.png) ----
rgba = key_sheet(sheet("fg-all"))
rgba.save(os.path.join(SPRITES, "_keyed_fg-all.png"))
comps = components(rgba, min_frac=0.001)
comps = merge_contained(rgba, comps)
assert len(comps) == 6, f"fg-all: {len(comps)} comps"
rows = rows_of(comps)
names = [["fg-tanaman.png", "fg-dahan-palem.png", "fg-kolom-mesir.png"],
         ["fg-daun-zaitun.png", "fg-lentera-arab.png", "fg-tirai-wina.png"]]
for row, nms in zip(rows, names):
    for c, nm in zip(row, nms):
        save(c["img"], nm)

# ---- foreground 2: 1 row x 2 ----
rgba = key_sheet(sheet("fg-all2"))
rgba.save(os.path.join(SPRITES, "_keyed_fg-all2.png"))
comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
assert len(comps) == 2, f"fg-all2: {len(comps)} comps"
for c, nm in zip(comps, ["fg-lampu-lab.png", "fg-dahan-kota.png"]):
    save(c["img"], nm)

# ---- mids: one row, left -> right (verified visually) ----
rgba = key_sheet(sheet("mids-all"))
rgba.save(os.path.join(SPRITES, "_keyed_mids-all.png"))
comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
assert len(comps) == 4, f"mids-all: {len(comps)} comps"
for c, nm in zip(comps, ["karung-gandum.png", "rak-papirus.png",
                         "kolom-tengah.png", "rak-rempah.png"]):
    save(c["img"], nm)
rgba = key_sheet(sheet("mids2-all"))
rgba.save(os.path.join(SPRITES, "_keyed_mids2-all.png"))
comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
assert len(comps) == 3, f"mids2-all: {len(comps)} comps"
for c, nm in zip(comps, ["rak-botol.png", "rak-obat.png",
                         "lampu-jalan.png"]):
    save(c["img"], nm)

# ---- props: mapped by cx order (verified on qa/contact_planes.png) ----
PROP_MAP = {
    "props-kamar-mandi": ["wastafel.png", "sabun-batang.png",
                          "sabun-cair.png", "handuk.png"],
    "props-babilonia": ["kuali-besar.png", "tongkat-aduk.png",
                        "karung-lemak.png", "bak-wol.png", "kain-wol.png"],
    "props-mesir": ["meja-batu.png", "papirus-gulung.png",
                    "mangkuk-salep.png", "botol-trona.png"],
    "props-romawi": ["bangku-marmer.png", "botol-minyak.png",
                     "strigil.png", "handuk-romawi.png"],
    "props-arab": ["meja-pasar.png", "sabun-wangi.png",
                   "botol-wangi.png", "timbangan.png"],
    "props-lab": ["meja-lab.png", "labu-kimia.png",
                  "botol-alkali.png", "tumpukan-sabun.png"],
    "props-wina": ["meja-periksa.png", "baskom-klorin.png",
                   "handuk-wina.png", "botol-klorin.png"],
}
for src, names in PROP_MAP.items():
    rgba = key_sheet(sheet(src))
    rgba.save(os.path.join(SPRITES, f"_keyed_{src}.png"))
    comps = sorted(components(rgba, min_frac=0.001), key=lambda c: c["cx"])
    assert len(comps) == len(names), f"{src}: {len(comps)} comps vs {len(names)} names"
    for c, nm in zip(comps, names):
        save(c["img"], nm)

# ---- walls: mask-based window punching ----
def light_blue(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (b > r + 22) & (b > g + 6) & (r > 95)


def vivid_blue(a, H, W):
    # vivid medium-blue glass (r < 95, so light_blue misses it) —
    # only the window panes of wall-kamar-mandi match this.
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (b > r + 60) & (b > g + 20)


def punch_wall(src, dst, extra_mask_fn=None, min_frac=0.001):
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
    # Cluster the surviving pieces by bbox proximity (gap <= 40 px):
    # window panes sit a muntin-width apart and chain together, while
    # stray marble veins / frame shadows sit far from the window.
    # Keep only the cluster with the largest total area.
    boxes = {}
    for area, i in areas:
        if area < min_frac * H * W:
            continue
        if area < 0.05 * max_area:
            continue
        ys, xs = np.where(lab == i)
        x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())
        fill = area / ((x1 - x0 + 1) * (y1 - y0 + 1))
        if fill < 0.5:
            # irregular streak (marble vein / frame shadow), not a
            # window pane: panes fill >= 0.56 (arched fan panes) and
            # arches ~0.96; veins/smears sit at <= 0.43.
            print(f"  {dst}: dropped low-fill piece area={area} fill={fill:.2f} "
                  f"bbox=({x0/W:.2f},{y0/H:.2f},{x1/W:.2f},{y1/H:.2f})")
            continue
        boxes[i] = (x0, y0, x1, y1, area)
    ids = list(boxes)
    parent = {i: i for i in ids}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def gap(b1, b2):
        dx = max(b2[0] - b1[2], b1[0] - b2[2], 0)
        dy = max(b2[1] - b1[3], b1[1] - b2[3], 0)
        return max(dx, dy)

    for a_i in range(len(ids)):
        for b_i in range(a_i + 1, len(ids)):
            if gap(boxes[ids[a_i]], boxes[ids[b_i]]) <= 40:
                ra, rb = find(ids[a_i]), find(ids[b_i])
                if ra != rb:
                    parent[rb] = ra
    clusters = {}
    for i in ids:
        clusters.setdefault(find(i), []).append(i)
    best = max(clusters.values(),
               key=lambda members: sum(boxes[m][4] for m in members))
    dropped = [i for i in ids if i not in best]
    if dropped:
        print(f"  {dst}: dropped {len(dropped)} stray piece(s) "
              f"area={sum(boxes[i][4] for i in dropped)}")
    keep = np.zeros_like(mask)
    for i in best:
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


punch_wall("wall-kamar-mandi", "dinding-kamar-mandi.png", extra_mask_fn=vivid_blue)
punch_wall("wall-babilonia", "dinding-babilonia.png")
punch_wall("wall-mesir", "dinding-mesir.png")
punch_wall("wall-romawi", "dinding-romawi.png")
punch_wall("wall-arab", "dinding-arab.png")
punch_wall("wall-lab", "dinding-lab.png")
punch_wall("wall-wina", "dinding-wina.png")
# wall-kota: NO punch — its glass is dark grey, not light blue
im = Image.open(sheet("wall-kota")).convert("RGB")
p = os.path.join(OUT, "dinding-kota.png")
im.save(p, optimize=True)
print(f"  dinding-kota.png: {im.size} {os.path.getsize(p)} bytes (no holes)")
