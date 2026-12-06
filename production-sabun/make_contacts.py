#!/usr/bin/env python3
"""Build labelled contact sheets for visual QA of sabun sheets/sprites."""
import os
from PIL import Image, ImageDraw

BASE = os.path.dirname(os.path.abspath(__file__))
SHEETS = os.path.join(BASE, "sheets")
SPRITES = os.path.join(BASE, "sprites")
QA = os.path.join(BASE, "qa")
os.makedirs(QA, exist_ok=True)


def labelled(im, text, width):
    w, h = im.size
    im = im.convert("RGB").resize((width, int(h * width / w)), Image.LANCZOS)
    bar = Image.new("RGB", (width, 28), (20, 20, 20))
    d = ImageDraw.Draw(bar)
    d.text((8, 8), text, fill=(255, 255, 0))
    out = Image.new("RGB", (width, 28 + im.size[1]), (255, 255, 255))
    out.paste(bar, (0, 0))
    out.paste(im, (0, 28))
    return out


def grid(pairs, cols, width, out_name):
    cells = [labelled(im, txt, width) for im, txt in pairs]
    rows = [cells[i:i + cols] for i in range(0, len(cells), cols)]
    W = cols * width
    H = sum(max(c.size[1] for c in row) for row in rows)
    canvas = Image.new("RGB", (W, H), (255, 255, 255))
    y = 0
    for row in rows:
        rh = max(c.size[1] for c in row)
        for j, c in enumerate(row):
            canvas.paste(c, (j * width, y))
        y += rh
    canvas.save(os.path.join(QA, out_name))
    print(out_name, canvas.size)


def webp(name):
    import glob
    hits = sorted(glob.glob(os.path.join(SHEETS, f"media-generation-digi-{name}-0-*.webp")))
    return Image.open(hits[0])


# walls (raw, to judge windows)
grid([(webp(n), n) for n in ["wall-kamar-mandi", "wall-babilonia",
                             "wall-mesir", "wall-romawi", "wall-arab",
                             "wall-lab", "wall-wina", "wall-kota"]],
     2, 576, "contact_walls.png")

# keyed multi-component sheets
grid([(Image.open(os.path.join(SPRITES, f"_keyed_{n}.png")), n) for n in
      ["fg-all", "fg-all2", "mids-all", "mids2-all", "props-kamar-mandi",
       "props-babilonia", "props-mesir", "props-romawi", "props-arab",
       "props-lab", "props-wina"]],
     2, 640, "contact_planes.png")

# keyed heads
grid([(Image.open(os.path.join(SPRITES, f"_keyed_heads_{t}.png")), f"heads-{t}") for t in
      ["anak", "babilonia", "ibu-penenun", "tabib-romawi",
       "arab-semmelweis", "leblanc-chevreul", "pasar", "kerja"]],
     2, 700, "contact_heads.png")

# keyed bodies
grid([(Image.open(os.path.join(SPRITES, f"_keyed_body_{t}.png")), f"body-{t}") for t in
      ["anak", "ibu", "babilonia", "penenun", "tabib", "romawi", "arab",
       "leblanc", "chevreul", "semmelweis", "pedagang", "pelayan",
       "pekerja", "perawat"]],
     3, 560, "contact_bodies.png")
