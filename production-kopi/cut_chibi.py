#!/usr/bin/env python3
"""Cut Kopi720 CHIBI magenta sheets into transparent PNG sprites.

Adapted from production-hiduptest3/cut_chibi.py (proven pattern):
magenta chroma key (score = min(R,B)-G) -> soft alpha ramp -> despill
-> 1px erosion -> connected components -> per-sprite crop with padding.

Differences vs hiduptest3: head sheets carry full output stems
(combined sheets hold 2-3 characters), so cut_heads takes explicit
stem rows; kambing gets its own cutter (body + 4 legs in one sheet).
Output: public/kopi/. Keyed intermediates: production-kopi/sprites/.
"""
import glob
import os
import shutil
import numpy as np
from PIL import Image, ImageOps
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
# keyed body sheets (qa/contact_limbs.png): the generator drew most
# sleeves/forearms horizontal or diagonal, but the rig (hiduptest3
# convention: upperarm-a 233x549, forearm-a 342x542 — vertical, joint
# at top) needs every limb vertical with the joint end at the top.
# Shoulder = wide flat sleeve end; elbow = cuff end of a sleeve,
# cut end of a forearm (hand = fingers end).
ROTATIONS = {
    ("kaldi", "upperarm"): 45,          # shoulder top-right -> top
    ("sufi", "upperarm"): -135,         # shoulder bottom-left -> top
    ("sufi", "forearm"): 90,           # elbow right -> top
    ("lloyd", "upperarm"): 90,         # shoulder right -> top
    ("lloyd", "forearm"): -90,         # elbow left -> top
    ("pengunjung1", "upperarm"): -90,  # shoulder left -> top
    ("pengunjung1", "forearm"): -90,   # elbow left -> top
    ("pengunjung2", "forearm"): 90,    # elbow right -> top
    ("penjaga", "upperarm"): 90,       # shoulder right -> top
    ("penjaga", "forearm"): -90,       # elbow left -> top
    ("barista", "upperarm"): -90,      # shoulder left -> top
    ("barista", "forearm"): 45,        # elbow top-right -> top
    ("finlandia", "upperarm"): 90,     # shoulder right -> top
    ("finlandia", "forearm"): -90,     # elbow left -> top
    ("penjamin", "upperarm"): -90,     # shoulder left -> top
    ("penjamin", "forearm"): 90,       # elbow right -> top
    ("musisi", "upperarm"): -90,       # shoulder left -> top
    ("musisi", "forearm"): 45,         # elbow top-right -> top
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
    save(upperarm, f"upperarm-{tag}.png")
    print(f"     ua pivot-top-x = {pivot_frac(upperarm, 'top'):.3f}")
    save(forearm, f"forearm-{tag}.png")
    print(f"     fa pivot-top-x = {pivot_frac(forearm, 'top'):.3f}")
    leg = ImageOps.mirror(leg)
    w, h = leg.size
    knee = int(h * 0.52)
    ov = int(h * 0.08)
    thigh = leg.crop((0, 0, w, knee + ov))
    shin = leg.crop((0, knee - ov, w, h))
    save(thigh, f"thigh-{tag}.png")
    print(f"     th pivot-top-x = {pivot_frac(thigh, 'top'):.3f}")
    save(shin, f"shin-{tag}.png")
    print(f"     sh pivot-top-x = {pivot_frac(shin, 'top'):.3f}")


def cut_kambing():
    print("== digi-body-kambing (goat body + 4 legs)")
    rgba = key_sheet(sheet("body-kambing"))
    rgba.save(os.path.join(SPRITES, "_keyed_body_kambing.png"))
    sp = split_sprites(rgba, min_frac=0.003)
    for s in sp:
        print(f"   comp cx={s['cx']:.3f} cy={s['cy']:.3f} size={s['img'].size} area={s['area']}")
    assert len(sp) == 5, f"kambing: {len(sp)} components (want body + 4 legs)"
    body = max(sp, key=lambda s: s["area"])
    legs = sorted([s for s in sp if s is not body], key=lambda s: s["cx"])
    save(body["img"], "body-kambing.png")
    for i, s in enumerate(legs, 1):
        save(s["img"], f"kaki-kambing-{i}.png")


if __name__ == "__main__":
    # ---- heads (DENAH.md file list) ----
    cut_heads("heads-kaldi", "kaldi",
              [["head-kaldi-neutral", "head-kaldi-blink", "head-kaldi-look", "head-kaldi-surprise"],
               ["head-kaldi-smile", "head-kaldi-happy", "head-kaldi-determined", "head-kaldi-thinking"]])
    cut_heads("heads-sufi", "sufi",
              [["head-sufi-neutral", "head-sufi-blink", "head-sufi-thinking", "head-sufi-surprise"],
               ["head-sufi-smile", "head-sufi-sad", "head-sufi-determined", "head-sufi-calm"]])
    cut_heads("heads-lloyd", "lloyd",
              [["head-lloyd-neutral", "head-lloyd-blink", "head-lloyd-smile", "head-lloyd-thinking"],
               ["head-lloyd-determined", "head-lloyd-happy", "head-lloyd-laugh", "head-lloyd-surprise"]])
    cut_heads("heads-pengunjung", "pengunjung",
              [["head-pengunjung1-neutral", "head-pengunjung1-blink", "head-pengunjung1-thinking",
                "head-pengunjung1-laugh", "head-pengunjung1-sad"],
               ["head-pengunjung2-neutral", "head-pengunjung2-blink", "head-pengunjung2-thinking",
                "head-pengunjung2-laugh", "head-pengunjung2-sad"]])
    cut_heads("heads-barista-pelanggan", "barista-pelanggan",
              [["head-barista-neutral", "head-barista-blink", "head-barista-smile", "head-barista-sleepy"],
               ["head-pelanggan-neutral", "head-pelanggan-blink", "head-pelanggan-sleepy", "head-pelanggan-happy"]])
    cut_heads("heads-finlandia-kapal", "finlandia-kapal",
              [["head-finlandia-neutral", "head-finlandia-blink", "head-finlandia-smile", "head-finlandia-bliss"],
               ["head-pemilik-kapal-neutral", "head-pemilik-kapal-blink", "head-pemilik-kapal-smile",
                "head-pemilik-kapal-thinking"]])
    cut_heads("heads-penjaga-musisi-penj", "penjaga-musisi-penjamin",
              [["head-penjaga-stern", "head-penjaga-blink", "head-musisi-neutral", "head-musisi-blink",
                "head-musisi-smile"],
               ["head-musisi-happy", "head-penjamin-neutral", "head-penjamin-blink", "head-penjamin-smile",
                "head-penjamin-thinking"]])
    cut_heads("heads-kambing", "kambing",
              [["head-kambing-a-neutral", "head-kambing-a-happy"],
               ["head-kambing-b-neutral", "head-kambing-b-happy"]])
    # DENAH lists head-kambing-{neutral,happy} (single set): A is the
    # canonical set; keep copies under the DENAH names.
    shutil.copy(os.path.join(OUT, "head-kambing-a-neutral.png"),
                os.path.join(OUT, "head-kambing-neutral.png"))
    shutil.copy(os.path.join(OUT, "head-kambing-a-happy.png"),
                os.path.join(OUT, "head-kambing-happy.png"))
    print("head-kambing-neutral/happy.png := copies of kambing-a set")

    # ---- bodies (2x2 grid: torso, upperarm, forearm, leg) ----
    for tag in ["kaldi", "sufi", "lloyd", "pengunjung1", "pengunjung2",
                "penjaga", "barista", "pelanggan", "finlandia",
                "pemilik-kapal", "penjamin", "musisi"]:
        cut_body(f"body-{tag}", tag)
    cut_kambing()

    print("== aspects (w/h) ==")
    for name in sorted(os.listdir(OUT)):
        if name.endswith(".png"):
            im = Image.open(os.path.join(OUT, name))
            print(f"  {name}: {im.size} asp={im.size[0] / im.size[1]:.3f}")
