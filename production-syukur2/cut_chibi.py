#!/usr/bin/env python3
"""Cut Syukur2-720 CHIBI magenta sheets into transparent PNG sprites.

Adapted from production-kopi/cut_chibi.py (proven pattern, itself from
production-hiduptest3): magenta chroma key (score = min(R,B)-G) ->
soft alpha ramp -> despill -> 1px erosion -> connected components ->
per-sprite crop with padding.

Syukur2 differences vs kopi:
- 5 characters: ibu (10 heads), anak (10 heads), ayah (4), tetangga1 (4),
  tetangga2 (4); body sheets 2x2 grid each (torso, upperarm, forearm, leg).
- DENAH lists limbs as "L/R (8)" per character, so each limb part is
  saved as -L (as cut, joint at top) and -R (horizontal mirror) plus an
  unsuffixed copy (kopi convention, rig mirrors in code).
- ROTATIONS filled after visual inspection of keyed body sheets
  (qa/contact_limbs.png); see DELIVERY-ASET.md table.
Output: public/syukur2/. Keyed intermediates: production-syukur2/sprites/.
"""
import glob
import os
import numpy as np
from PIL import Image, ImageOps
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
    rgba = np.dstack([out, alpha * 255.0]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def split_sprites(rgba, min_frac=0.0025, pad=6):
    alpha = np.asarray(rgba)[..., 3]
    mask = alpha > 110
    mask = ndimage.binary_opening(mask, structure=np.ones((3, 3)))
    lab, n = ndimage.label(mask)
    H, W = mask.shape
    total = H * W
    sprites = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < min_frac * total:
            continue
        x0, x1 = xs.min(), xs.max()
        y0, y1 = ys.min(), ys.max()
        crop = rgba.crop(
            (max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad))
        )
        sprites.append(
            {"img": crop, "cx": xs.mean() / W, "cy": ys.mean() / H,
             "ox": max(0, x0 - pad), "oy": max(0, y0 - pad),
             "bbox": (int(x0), int(y0), int(x1), int(y1)), "area": len(xs)}
        )
    return sprites


def save(img, name):
    p = os.path.join(OUT, name)
    img.save(p, optimize=True)
    print(f"  {name}: {img.size}")


def save_limb(img, stem):
    """Save a limb part as unsuffixed (kopi convention) + -L / -R pair
    (DENAH literal L/R files; R = horizontal mirror of L)."""
    save(img, f"{stem}.png")
    save(img, f"{stem}-L.png")
    save(ImageOps.mirror(img), f"{stem}-R.png")


def pivot_frac(img, where):
    a = np.asarray(img)[..., 3].astype(np.float32)
    h = a.shape[0]
    band = a[: max(2, h // 6)] if where == "top" else a[-max(2, h // 6):]
    colmass = band.sum(axis=0)
    if colmass.sum() <= 0:
        return 0.5
    xs = np.arange(a.shape[1])
    return float((colmass * xs).sum() / colmass.sum() / a.shape[1])


def split_wide(sprites, sheet_w, pad=6):
    if len(sprites) < 2:
        return sprites
    med = float(np.median([s["img"].size[0] for s in sprites]))
    out = []
    for s in sprites:
        img = s["img"]
        w, h = img.size
        if w <= 1.5 * med:
            out.append(s)
            continue
        a = np.asarray(img)[..., 3].astype(np.float32)
        colsum = a.sum(axis=0)
        lo, hi = int(w * 0.3), int(w * 0.7)
        cut = lo + int(np.argmin(colsum[lo:hi]))
        print(f"   splitting wide comp {img.size} at x={cut}")
        for j, part in enumerate((img.crop((0, 0, cut, h)), img.crop((cut, 0, w, h)))):
            pa = np.asarray(part)[..., 3]
            ys, xs = np.where(pa > 110)
            pox = s["ox"] + (0 if j == 0 else cut)
            cx = (pox + float(xs.mean())) / sheet_w
            out.append({"img": part, "cx": cx, "cy": s["cy"],
                        "ox": pox, "oy": s["oy"],
                        "bbox": s["bbox"], "area": len(xs)})
    if len(out) > len(sprites) and any(
            s["img"].size[0] > 1.5 * med for s in out):
        return split_wide(out, sheet_w, pad)
    return out


def rows_of(sprites):
    ss = sorted(sprites, key=lambda s: s["cy"])
    if len(ss) < 2:
        return [ss]
    gaps = [(ss[i + 1]["cy"] - ss[i]["cy"], i) for i in range(len(ss) - 1)]
    _, cut = max(gaps)
    return [sorted(ss[: cut + 1], key=lambda s: s["cx"]),
            sorted(ss[cut + 1:], key=lambda s: s["cx"])]


def cut_heads(sheet_name, tag, names_rows):
    print(f"== {sheet_name} (heads {tag})")
    rgba = key_sheet(sheet(sheet_name))
    rgba.save(os.path.join(SPRITES, f"_keyed_heads_{tag}.png"))
    sp = split_sprites(rgba, min_frac=0.01)
    for s in sp:
        print(f"   comp cx={s['cx']:.3f} cy={s['cy']:.3f} size={s['img'].size}")
    sp = split_wide(sp, rgba.size[0])
    rows = rows_of(sp)
    flat = [s for row in rows for s in row]
    names = [n for row in names_rows for n in row]
    assert len(flat) == len(names), f"{tag}: {len(flat)} heads vs {len(names)} names"
    for s, nm in zip(flat, names):
        save(s["img"], f"{nm}.png")
        print(f"     pivot-bottom-x = {pivot_frac(s['img'], 'bottom'):.3f}")


def rot_limb(img, angle):
    """Rotate a limb so its joint (shoulder/elbow) end lands at the top
    and the hand/foot end at the bottom. angle = PIL CCW degrees.
    90-degree steps use lossless transpose; other angles use expand."""
    if angle == 0:
        return img
    if angle == 90:
        return img.transpose(Image.ROTATE_90)
    if angle == -90:
        return img.transpose(Image.ROTATE_270)
    if angle == 180:
        return img.transpose(Image.ROTATE_180)
    return img.rotate(angle, expand=True, resample=Image.BICUBIC,
                      fillcolor=(0, 0, 0, 0))


# (tag, part) -> CCW degrees. Decided by visual inspection of the
# keyed body sheets (qa/contact_limbs.png): the generator draws most
# sleeves/forearms horizontal or diagonal, but the rig (hiduptest3
# convention) needs every limb vertical with the joint end at the top.
# Shoulder = wide flat sleeve end; elbow = cuff end of a sleeve,
# cut end of a forearm (hand = fingers end).
ROTATIONS = {
}


def cut_body(sheet_name, tag):
    print(f"== {sheet_name} (body {tag})")
    rgba = key_sheet(sheet(sheet_name))
    rgba.save(os.path.join(SPRITES, f"_keyed_body_{tag}.png"))
    sp = split_sprites(rgba, min_frac=0.005)
    for s in sp:
        print(f"   comp cx={s['cx']:.3f} cy={s['cy']:.3f} size={s['img'].size}")
    assert len(sp) == 4, f"{tag}: {len(sp)} body parts"
    top = sorted(sorted(sp, key=lambda s: s["cy"])[:2], key=lambda s: s["cx"])
    bot = sorted(sorted(sp, key=lambda s: s["cy"])[2:], key=lambda s: s["cx"])
    torso, upperarm, forearm, leg = [top[0]["img"], top[1]["img"],
                                     bot[0]["img"], bot[1]["img"]]
    upperarm = rot_limb(upperarm, ROTATIONS.get((tag, "upperarm"), 0))
    forearm = rot_limb(forearm, ROTATIONS.get((tag, "forearm"), 0))
    save(torso, f"torso-{tag}.png")
    save_limb(upperarm, f"upperarm-{tag}")
    print(f"     ua pivot-top-x = {pivot_frac(upperarm, 'top'):.3f}")
    save_limb(forearm, f"forearm-{tag}")
    print(f"     fa pivot-top-x = {pivot_frac(forearm, 'top'):.3f}")
    leg = ImageOps.mirror(leg)
    w, h = leg.size
    knee = int(h * 0.52)
    ov = int(h * 0.08)
    thigh = leg.crop((0, 0, w, knee + ov))
    shin = leg.crop((0, knee - ov, w, h))
    save_limb(thigh, f"thigh-{tag}")
    print(f"     th pivot-top-x = {pivot_frac(thigh, 'top'):.3f}")
    save_limb(shin, f"shin-{tag}")
    print(f"     sh pivot-top-x = {pivot_frac(shin, 'top'):.3f}")


if __name__ == "__main__":
    # ---- heads (DENAH.md file list) ----
    cut_heads("heads-ibu", "ibu",
              [["head-ibu-neutral", "head-ibu-blink", "head-ibu-look",
                "head-ibu-smile", "head-ibu-happy"],
               ["head-ibu-bliss", "head-ibu-thinking", "head-ibu-sad",
                "head-ibu-surprised", "head-ibu-determined"]])
    cut_heads("heads-anak", "anak",
              [["head-anak-neutral", "head-anak-blink", "head-anak-look",
                "head-anak-smile", "head-anak-happy"],
               ["head-anak-bliss", "head-anak-sad", "head-anak-surprised",
                "head-anak-thinking", "head-anak-tired"]])
    cut_heads("heads-ayah", "ayah",
              [["head-ayah-neutral", "head-ayah-blink", "head-ayah-smile",
                "head-ayah-happy"]])
    cut_heads("heads-tetangga1", "tetangga1",
              [["head-tetangga1-neutral", "head-tetangga1-blink",
                "head-tetangga1-smile", "head-tetangga1-laugh"]])
    cut_heads("heads-tetangga2", "tetangga2",
              [["head-tetangga2-neutral", "head-tetangga2-blink",
                "head-tetangga2-tired", "head-tetangga2-smile"]])

    # ---- bodies (2x2 grid: torso, upperarm, forearm, leg) ----
    for tag in ["ibu", "anak", "ayah", "tetangga1", "tetangga2"]:
        cut_body(f"body-{tag}", tag)

    print("== aspects (w/h) ==")
    for name in sorted(os.listdir(OUT)):
        if name.endswith(".png"):
            im = Image.open(os.path.join(OUT, name))
            print(f"  {name}: {im.size} asp={im.size[0] / im.size[1]:.3f}")
