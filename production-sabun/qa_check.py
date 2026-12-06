#!/usr/bin/env python3
"""Final QA for Sabun720 sprites in public/sabun/:
1. magenta residue on opaque pixels (must be ~0)
2. interior holes in alpha (flood-fill from border; must be 0)
3. head colour consistency per character (mean RGB spread)
4. puppet assembly contact sheet (Kaldi/Sufi/Lloyd standing, goat)
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "sabun")
QA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "qa")


def load(name):
    return Image.open(os.path.join(OUT, name))


print("== 1. magenta residue (opaque px with min(R,B)-G > 76) ==")
worst = []
for name in sorted(os.listdir(OUT)):
    if not name.endswith(".png"):
        continue
    im = np.asarray(load(name).convert("RGBA")).astype(np.float32)
    rgb, a = im[..., :3], im[..., 3]
    opaque = a > 128
    if opaque.sum() == 0:
        print(f"  !! {name}: NO opaque pixels")
        continue
    score = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
    bad = ((score > 76) & opaque).sum() / opaque.sum()
    worst.append((bad, name))
    if bad > 0.002:
        print(f"  !! {name}: magenta residue {bad:.4f}")
worst.sort(reverse=True)
print("  worst 5:", [(n, round(b, 4)) for b, n in worst[:5]])

print("== 2. interior holes (alpha=0 enclosed by opaque) ==")
for name in sorted(os.listdir(OUT)):
    if not name.endswith(".png"):
        continue
    im = np.asarray(load(name).convert("RGBA"))
    a = im[..., 3] > 128
    inv = ~a
    # flood fill background from the border
    bg = np.zeros_like(inv)
    bg[0, :] = inv[0, :]
    bg[-1, :] = inv[-1, :]
    bg[:, 0] = inv[:, 0]
    bg[:, -1] = inv[:, -1]
    bg = ndimage.binary_propagation(bg, structure=np.ones((3, 3)), mask=inv)
    holes = inv & ~bg
    if holes.sum() > 20:
        ys, xs = np.where(holes)
        print(f"  !! {name}: {holes.sum()} interior-hole px, "
              f"bbox x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}")
print("  (no output above = no holes >20px)")

print("== 3. head colour consistency (mean RGB of opaque px) ==")
import collections
groups = collections.defaultdict(list)
for name in sorted(os.listdir(OUT)):
    if name.startswith("head-"):
        stem = name[5:-4]
        char = stem.rsplit("-", 1)[0]
        groups[char].append(name)
for char, names in sorted(groups.items()):
    means = []
    for n in names:
        im = np.asarray(load(n).convert("RGBA")).astype(np.float32)
        m = im[..., 3] > 128
        means.append(im[..., :3][m].mean(axis=0))
    means = np.array(means)
    spread = means.max(axis=0) - means.min(axis=0)
    print(f"  {char}: {len(names)} heads, mean-RGB spread "
          f"R{spread[0]:.0f} G{spread[1]:.0f} B{spread[2]:.0f}")

# ---- 4. puppet assembly (rough DENAH metrics) ----
def scale_to_h(img, h):
    w, hh = img.size
    return img.resize((max(1, int(w * h / hh)), h), Image.LANCZOS)


def assemble(tag, head_name, canvas_w=520, canvas_h=560):
    cv = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    cx = canvas_w // 2
    feet = canvas_h - 30
    thigh = scale_to_h(load(f"thigh-{tag}.png"), 56)
    shin = scale_to_h(load(f"shin-{tag}.png"), 72)
    torso = scale_to_h(load(f"torso-{tag}.png"), 155)
    head = scale_to_h(load(head_name), 175)
    ua = scale_to_h(load(f"upperarm-{tag}.png"), 64)
    fa = scale_to_h(load(f"forearm-{tag}.png"), 68)
    # legs (two, slightly apart)
    cv.alpha_composite(shin, (cx - shin.size[0] // 2 - 16, feet - shin.size[1]))
    cv.alpha_composite(shin, (cx - shin.size[0] // 2 + 16, feet - shin.size[1]))
    cv.alpha_composite(thigh, (cx - thigh.size[0] // 2 - 16, feet - shin.size[1] - thigh.size[1] + 10))
    cv.alpha_composite(thigh, (cx - thigh.size[0] // 2 + 16, feet - shin.size[1] - thigh.size[1] + 10))
    hip_y = feet - 118
    cv.alpha_composite(torso, (cx - torso.size[0] // 2, hip_y - torso.size[1] + 18))
    torso_top = hip_y - torso.size[1] + 18
    # arms hang at torso sides
    cv.alpha_composite(ua, (cx - torso.size[0] // 2 - ua.size[0] + 14, torso_top + 26))
    cv.alpha_composite(ua.transpose(Image.FLIP_LEFT_RIGHT),
                       (cx + torso.size[0] // 2 - 14, torso_top + 26))
    cv.alpha_composite(fa, (cx - torso.size[0] // 2 - fa.size[0] + 14,
                            torso_top + 26 + ua.size[1] - 8))
    cv.alpha_composite(fa.transpose(Image.FLIP_LEFT_RIGHT),
                       (cx + torso.size[0] // 2 - 14,
                        torso_top + 26 + ua.size[1] - 8))
    cv.alpha_composite(head, (cx - head.size[0] // 2, torso_top - head.size[1] + 22))
    return cv


from PIL import ImageDraw
cells = []
for tag, head in [("anak", "head-anak-neutral.png"),
                  ("babilonia", "head-babilonia-neutral.png"),
                  ("semmelweis", "head-semmelweis-neutral.png")]:
    im = assemble(tag, head)
    bg = Image.new("RGBA", im.size, (255, 243, 224, 255))
    bg.alpha_composite(im)
    cells.append((bg.convert("RGB"), tag))
W = 3 * 520
H = 560 + 28
canvas = Image.new("RGB", (W, H), (255, 255, 255))
d = ImageDraw.Draw(canvas)
for i, (im, txt) in enumerate(cells):
    canvas.paste(im, (i * 520, 28))
    bar = Image.new("RGB", (520, 28), (20, 20, 20))
    dd = ImageDraw.Draw(bar)
    dd.text((8, 8), txt, fill=(255, 255, 0))
    canvas.paste(bar, (i * 520, 0))
canvas.save(os.path.join(QA, "assembly.png"))
print("assembly.png", canvas.size)
