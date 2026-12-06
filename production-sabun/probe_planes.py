#!/usr/bin/env python3
"""Probe Sabun720 plane/prop sheets: key them, list components, detect
wall window glass. Saves keyed PNGs to production-sabun/sprites/ for
visual mapping before cut_planes.py assigns names."""
import glob
import os
import numpy as np
from PIL import Image
from scipy import ndimage

BASE = os.path.dirname(os.path.abspath(__file__))
SHEETS = os.path.join(BASE, "sheets")
SPRITES = os.path.join(BASE, "sprites")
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


def components(rgba, min_frac=0.004):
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
        found.append({"cx": xs.mean() / W, "cy": ys.mean() / H,
                      "bbox": (int(x0), int(y0), int(x1), int(y1)),
                      "area": len(xs), "size": (int(x1 - x0), int(y1 - y0))})
    return found


for name in ["fg-all", "mids-all", "props-kedai", "props-padang",
             "props-sufi", "props-mekkah", "props-lloyd", "props-teras",
             "counter-kedai", "floor-kedai", "floor-padang", "floor-karpet",
             "floor-mekkah", "floor-lloyd", "floor-teras"]:
    rgba = key_sheet(sheet(name))
    rgba.save(os.path.join(SPRITES, f"_keyed_{name}.png"))
    comps = components(rgba, min_frac=0.001)
    print(f"== {name} ({rgba.size}): {len(comps)} comps")
    for c in sorted(comps, key=lambda c: (round(c["cy"], 1), c["cx"])):
        print(f"   cx={c['cx']:.3f} cy={c['cy']:.3f} bbox={c['bbox']} size={c['size']} area={c['area']}")

# ---- walls: light-blue window glass detection ----
for name in ["wall-kedai", "wall-bukit", "wall-masjid", "wall-moor",
             "wall-lloyd", "wall-teras", "wall-biara"]:
    im = Image.open(sheet(name)).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    H, W = r.shape
    win = (b > r + 22) & (b > g + 6) & (r > 95)
    win = ndimage.binary_opening(win, structure=np.ones((5, 5)))
    lab, n = ndimage.label(win)
    print(f"== {name} ({W}x{H}): light-blue regions")
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < 0.004 * H * W:
            continue
        print(f"   win bbox=({xs.min()},{ys.min()},{xs.max()},{ys.max()}) "
              f"frac=({xs.min()/W:.3f},{ys.min()/H:.3f},{xs.max()/W:.3f},{ys.max()/H:.3f}) area={len(xs)}")
