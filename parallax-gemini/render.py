#!/usr/bin/env python3
"""Parallax seperti video Iris Ogli, aset layer Nano Banana (Gemini), stickman Voigt.
Layer: far 0,15 / mid 0,45 / tanah seamless 1,0 / foreground chroma 1,6.
Walk loop 8 dtk + idle 4 dtk, 720x1280 30fps. Arg: start end outdir"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps

W, H, FPS, DUR = 720, 1280, 30, 12.0
BASE = os.path.dirname(os.path.abspath(__file__))
DESIGN = os.path.join(BASE, "design")
PARTS = os.path.join(BASE, "parts")

def load_part(n, h):
    im = Image.open(os.path.join(PARTS, n)).convert("RGBA")
    return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)

head = load_part("head.png", 230); body = load_part("body_captain.png", 275)
arm = load_part("v3c_arm.png", 205); legl = load_part("v3c_leg_l.png", 240)
legr = load_part("v3c_leg_r.png", 240)
face_h = load_part("face_happy_1.png", 96); face_n = load_part("face_neutral_0.png", 96)
hand = load_part("hand_open_c.png", 66)

def scaled(name, width, crop=None):
    im = Image.open(os.path.join(DESIGN, name)).convert("RGBA")
    if crop: im = im.crop(crop)
    h = int(im.height * width / im.width)
    return im.resize((width, h), Image.LANCZOS)

far = scaled("far.jpg", 2160, crop=(0, 0, 1920, 830))                      # langit + skyline
mid = scaled("mid.jpg", 1850, crop=(0, 200, 1920, 950))
_alpha = mid.split()[3]
for _y in range(70):
    _row = _alpha.crop((0, _y, mid.width, _y + 1)).point(lambda a, k=_y: int(a * k / 70))
    _alpha.paste(_row, (0, _y))
mid.putalpha(_alpha)  # deretan toko, buang border kertas
ground = scaled("ground.jpg", 960)                  # tekstur paving
fg_raw = Image.open(os.path.join(DESIGN, "foreground.png")).convert("RGBA")
# chroma key magenta -> alpha (dengan feather sederhana)
px = fg_raw.load()
for y in range(fg_raw.height):
    for x in range(fg_raw.width):
        r, g, b, a = px[x, y]
        m = min(r, b) - g  # kekuatan magenta
        if m > 90:
            px[x, y] = (r, g, b, 0)
        elif m > 15:
            a = 255 if m <= 35 else int(255 * (90 - m) / 55)
            px[x, y] = (min(r, g + 18), g, min(b, g + 18), a)
fg = fg_raw.resize((2880, int(fg_raw.height * 2880 / fg_raw.width)), Image.LANCZOS)
fg = fg.filter(ImageFilter.GaussianBlur(1.4))

def paste_mirror(base, layer, y, off):
    """Tile horizontal mirror-wrap supaya tidak ada seam."""
    lw = layer.width
    total = int(off) % (2 * lw)
    x = -total
    flip = ImageOps.mirror(layer)
    seq = [layer, flip, layer, flip]
    # mulai dari posisi x, gambar berurutan sampai menutup lebar frame
    start_idx = 0
    xx = x
    while xx < W:
        base.alpha_composite(seq[start_idx % 2], (xx, y))
        xx += lw; start_idx += 1

def rot_paste(base, im, cx, cy, ang, pivot=0.5):
    pad = im.height
    canvas = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    canvas.alpha_composite(im, (pad, pad))
    px, py = pad + im.width / 2, pad + im.height * pivot
    r = canvas.rotate(ang, expand=False, resample=Image.BICUBIC, center=(px, py))
    base.alpha_composite(r, (int(cx - px), int(cy - py)))

def render_frame(f):
    t = f / FPS
    walk = t < 8.0
    # easing berhenti: kecepatan melambat 7,2-8,0
    if t < 7.2: dist = 175 * t
    elif t < 8.0:
        u = (t - 7.2) / 0.8
        dist = 175 * 7.2 + 175 * 0.8 * (u - u * u / 2)
    else: dist = 175 * 7.2 + 175 * 0.4
    im = Image.new("RGBA", (W, H), (190, 215, 235, 255))
    paste_mirror(im, far, -130, dist * 0.15)
    paste_mirror(im, mid, 305, dist * 0.45)
    # tanah: strip bawah, tile mirror, gelap halus di tepi atas
    gy0 = 1010
    strip = ground.resize((960, 300), Image.LANCZOS)
    paste_mirror(im, strip, gy0, dist * 1.0)
    d = ImageDraw.Draw(im, "RGBA")
    d.rectangle([0, gy0, W, gy0 + 10], fill=(90, 75, 60, 90))
    # karakter
    cx, gy = 360, 1135
    ph = t * 2 * math.pi * 1.7
    amp = 1.0 if t < 7.2 else max(0.0, 1 - (t - 7.2) / 0.8) if t < 8.0 else 0.0
    bob = abs(math.sin(ph)) * 12 * amp + (math.sin(t * 2) * 3 if not walk else 0)
    hip_y = gy - 235 - bob; sho_y = hip_y - 245
    swing = math.sin(ph) * 27 * amp + (4 if not walk else 0)
    # bayangan kontak
    d.ellipse([cx - 95, gy - 16, cx + 95, gy + 14], fill=(60, 50, 40, 70))
    rot_paste(im, legr, cx + 33, hip_y + 10, swing, pivot=0.04)
    rot_paste(im, legl, cx - 33, hip_y + 10, -swing, pivot=0.04)
    rot_paste(im, arm, cx + 100, sho_y + 34, -swing * 0.9, pivot=0.05)
    rot_paste(im, body, cx, hip_y - 112, math.sin(ph) * 2 * amp)
    rot_paste(im, arm, cx - 100, sho_y + 34, swing * 0.9, pivot=0.05)
    rot_paste(im, hand, cx - 100 - math.sin(math.radians(swing * 0.9)) * 95, sho_y + 198, 0)
    rot_paste(im, head, cx, sho_y - 82, math.sin(ph) * 3 * amp + (math.sin(t * 1.5) * 2 if not walk else 0))
    rot_paste(im, face_n if walk else face_h, cx, sho_y - 60, 0)
    paste_mirror(im, fg, -300, dist * 1.6 + 1150)
    return im.convert("RGB")

if __name__ == "__main__":
    start, end, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    os.makedirs(out, exist_ok=True)
    for f in range(start, end):
        render_frame(f).save(os.path.join(out, f"f{f:04d}.jpg"), quality=90)
    print("frames", start, end)
