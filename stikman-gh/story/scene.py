# Uji kombinasi stickman +-15 dtk (perintah deaji 2026-12-14 22:31):
# paruh 1 LUAR ruangan modern (supermarket/jalan), paruh 2 DALAM ruangan
# (ruang tamu modern) gaya lukis tangan yang sama. Set dalam di x=+60 agar
# tidak bocor ke frame luar; karakter kit yang sama di kedua setup.
from studio import *

use_painted(True)
OPTS["toon"] = True
OPTS["house_extras"] = False
use_v3_look(patch=0.1)
ink_comp()
haze(0.3, start=14, depth=130, falloff="LINEAR"); haze_reach(400)
OPTS["paint_drawn"] = 0.5
OPTS["head_warm"] = True
use_art(round=2)

Z = 0.06
terrain(V(0, 0, -0.4), size=(120, 120), hills=0.4, seed=3)
clouds(V(0, 0, 0), n=8)

# ================= SET 1: LUAR — supermarket + jalan modern =================
box((30, 11, 0.12), V(0, 1.5, 0), mat=M("#cfc8b8", "paint"), name="sidewalk")
box((30, 5.5, 0.10), V(0, -6.2, 0), mat=M("#4a4d55", "paint"), name="asphalt")
box((30, 0.35, 0.22), V(0, -3.55, 0), mat=M("#e8e2d2", "paint"), name="curb")
for i in range(7):
    box((0.62, 4.6, 0.03), V(-3.3 + i * 1.1, -6.2, 0.10), mat=M("#f4f1e6", "paint"), name="zebra")
for i in range(11):
    box((0.05, 10.6, 0.02), V(-12.5 + i * 2.5, 1.5, 0.12), mat=M("#b3ab98", "paint"), name="tileline")

def glass_panel(x, y, z, w, h, color="#9fd4e8"):
    box((w, 0.08, h), V(x, y, z), mat=M(color, "paint"), name="glass")
    box((w + 0.08, 0.05, 0.09), V(x, y - 0.03, z + h), mat=M("#2e3a42", "paint"), name="glassframe")
    box((0.07, 0.05, h), V(x - w / 2, y - 0.03, z), mat=M("#2e3a42", "paint"), name="glassframe")
    box((0.07, 0.05, h), V(x + w / 2, y - 0.03, z), mat=M("#2e3a42", "paint"), name="glassframe")

box((11, 4.5, 5.2), V(0, 8.2, 0), mat=M("#f2ead8", "paint"), name="market")
box((11.4, 4.9, 0.45), V(0, 8.2, 5.2), mat=M("#177e70", "paint"), name="parapet")
box((11.05, 0.18, 1.15), V(0, 5.92, 3.95), mat=M("#15917b", "paint"), name="signband")
text3d("SUPERMARKET", V(0, 5.78, 4.52), size=0.78, mat=M("#ffffff", "paint"), name="signtext")
box((3.4, 0.14, 0.55), V(3.6, 5.9, 3.28), mat=M("#f2c94c", "paint"), name="openband")
text3d("BUKA 24 JAM", V(3.6, 5.8, 3.56), size=0.34, mat=M("#24313a", "paint"), name="opentext")
for gx in (-4.2, -2.5, 2.5, 4.2):
    glass_panel(gx, 5.93, 0.55, 1.5, 2.7)
    for r in range(3):
        box((1.3, 0.06, 0.34), V(gx, 5.86, 0.85 + r * 0.78),
            mat=M(["#e4572e", "#f2c94c", "#3f9d63"][r], "paint"), name="shelfgoods")
box((2.2, 0.12, 2.9), V(0, 5.93, 0.12), mat=M("#7fc4de", "paint"), name="autodoor")
box((0.08, 0.06, 2.9), V(0, 5.86, 0.12), mat=M("#2e3a42", "paint"), name="doorseam")
box((2.6, 0.7, 0.12), V(0, 5.6, 3.05), mat=M("#15917b", "paint"), name="canopy")
for ax in (-3.5, 0.5, 3.8):
    box((1.3, 1.0, 0.7), V(ax, 8.6, 5.65), mat=M("#b9c2c9", "paint"), name="acunit")

box((5.5, 5, 11), V(-9.5, 8.5, 0), mat=M("#d9e2e8", "paint"), name="office")
box((5.9, 5.4, 0.4), V(-9.5, 8.5, 11), mat=M("#33566b", "paint"), name="officeroof")
for floor in range(4):
    for col in range(3):
        glass_panel(-11.2 + col * 1.7, 5.97, 1.1 + floor * 2.45, 1.25, 1.8,
                    color="#8fc7e0" if (floor + col) % 2 else "#b7dfee")
text3d("KANTOR", V(-9.5, 5.9, 10.35), size=0.5, mat=M("#33566b", "paint"), name="officetext")

box((6, 4.5, 4.2), V(9.3, 8.2, 0), mat=M("#f6e3c5", "paint"), name="cafe")
box((6.4, 4.9, 0.4), V(9.3, 8.2, 4.2), mat=M("#8a4b2a", "paint"), name="caferoof")
box((6.05, 0.18, 0.95), V(9.3, 5.92, 3.1), mat=M("#6b3a22", "paint"), name="cafeband")
text3d("KOPI SENJA", V(9.3, 5.78, 3.58), size=0.55, mat=M("#ffe9c9", "paint"), name="cafetext")
for gx in (7.6, 11.0):
    glass_panel(gx, 5.93, 0.5, 1.7, 2.3, color="#c9e6ef")
box((1.1, 0.12, 2.5), V(9.3, 5.93, 0.1), mat=M("#5a3a26", "paint"), name="cafedoor")
for i in range(6):
    box((0.95, 1.1, 0.07), V(6.9 + i * 0.97, 5.45, 2.78),
        mat=M("#c0392b" if i % 2 else "#f7f0dd", "paint"), rot=(-18, 0, 0), name="awning")
for bx, bh, bc in ((-16, 14, "#b9cdd9"), (16.5, 12, "#cdbfae"), (-4, 16, "#a9c3d4"), (6, 15, "#c4d3da")):
    box((5, 5, bh), V(bx, 17, 0), mat=M(bc, "paint"), name="tower")

def cart(x, y):
    box((0.95, 0.6, 0.5), V(x, y, 0.42), mat=M("#c7d0d6", "paint"), name="cartbasket")
    box((0.8, 0.45, 0.3), V(x, y, 0.78), mat=M("#e4572e", "paint"), name="cartgoods")
    for dx, dy in ((-0.38, -0.22), (0.38, -0.22), (-0.38, 0.22), (0.38, 0.22)):
        cyl(0.09, 0.06, V(x + dx, y + dy, 0.02), mat=M("#2e3a42", "paint"), axis="Y", name="cartwheel")

cart(-3.4, 4.6); cart(3.1, 4.7)
box((3.4, 1.55, 0.62), V(7.6, -4.9, 0.28), mat=M("#2f7fc1", "paint"), bevel=0.16, name="carbody")
box((1.9, 1.4, 0.58), V(7.45, -4.9, 0.88), mat=M("#b7dfee", "paint"), bevel=0.14, name="carcabin")
for dx, dy in ((-1.15, -0.78), (1.15, -0.78), (-1.15, 0.78), (1.15, 0.78)):
    cyl(0.34, 0.18, V(7.6 + dx, -4.9 + dy, 0.02), mat=M("#22262b", "paint"), axis="Y", name="carwheel")
cyl(0.07, 3.4, V(-4.6, -3.1, 0), mat=M("#2e3a42", "paint"), name="tlpole")
box((0.42, 0.3, 1.05), V(-4.6, -3.1, 2.55), mat=M("#22262b", "paint"), name="tlbox")
ball(0.13, V(-4.6, -3.3, 3.32), mat=M("#e23b2e", "paint"), name="tlred")
ball(0.13, V(-4.6, -3.3, 3.02), mat=M("#f2c94c", "paint"), name="tlyellow")
ball(0.13, V(-4.6, -3.3, 2.72), mat=M("#37b24d", "paint"), name="tlgreen")
for lx in (-6.5, 6.5):
    cyl(0.06, 3.6, V(lx, -2.9, 0), mat=M("#5a6a73", "paint"), name="streetlamp")
    box((0.9, 0.16, 0.12), V(lx + (0.4 if lx < 0 else -0.4), -2.9, 3.6), mat=M("#5a6a73", "paint"), name="lamp arm")
    ball(0.14, V(lx + (0.8 if lx < 0 else -0.8), -2.9, 3.52), mat=M("#ffe9a8", "paint"), name="lampbulb")
cyl(0.34, 0.85, V(5.4, 0.4, 0), mat=M("#37b24d", "paint"), name="trashbin")
box((0.95, 0.55, 1.7), V(5.9, 5.55, 0), mat=M("#2456a6", "paint"), name="atm")
text3d("ATM", V(5.9, 5.24, 1.45), size=0.34, mat=M("#ffffff", "paint"), name="atmtext")
box((1.7, 0.1, 2.3), V(-5.9, 5.2, 0.1), mat=M("#f2c94c", "paint"), name="promoboard")
text3d("PROMO", V(-5.9, 5.1, 1.95), size=0.42, mat=M("#c0392b", "paint"), name="promotext")
text3d("50%", V(-5.9, 5.1, 1.15), size=0.62, mat=M("#c0392b", "paint"), name="promotext2")
for i, bc in enumerate(("#e4572e", "#3f9d63", "#f2c94c")):
    box((0.42, 0.3, 0.55), V(1.7 + i * 0.55, 3.9, 0.12), mat=M(bc, "paint"), name="shopbag")

# ================= SET 2: DALAM — ruang tamu modern (x=+60) =================
OX = 60.0
# lantai kayu + nat papan + karpet
box((11.5, 8.5, 0.12), V(OX, 0.4, 0), mat=M("#b07a4a", "paint"), name="floor")
for i in range(9):
    box((11.5, 0.05, 0.02), V(OX, -3.4 + i * 0.95, 0.12), mat=M("#8a5a34", "paint"), name="plankline")
box((5.6, 3.6, 0.04), V(OX - 0.3, 0.9, 0.12), mat=M("#c0392b", "paint"), name="rug")
box((5.0, 3.0, 0.02), V(OX - 0.3, 0.9, 0.16), mat=M("#e8dcc0", "paint"), name="rug_in")
box((4.4, 2.4, 0.02), V(OX - 0.3, 0.9, 0.18), mat=M("#177e70", "paint"), name="rug_core")
# dinding belakang + kiri + lis + balok atas
box((11.5, 0.3, 4.8), V(OX, 3.7, 0), mat=M("#f2e4c8", "paint"), name="backwall")
box((11.5, 0.34, 0.9), V(OX, 3.68, 0), mat=M("#7fae9b", "paint"), name="wainscot")
box((0.3, 8.5, 4.8), V(OX - 5.6, 0.4, 0), mat=M("#dce8d8", "paint"), name="leftwall")
box((0.34, 8.5, 0.9), V(OX - 5.58, 0.4, 0), mat=M("#7fae9b", "paint"), name="wainscot_l")
box((11.5, 0.4, 0.35), V(OX, 3.65, 4.45), mat=M("#8a5a34", "paint"), name="beam")
# jendela besar kiri belakang: langit, matahari, bukit, kusen, gorden
box((2.6, 0.1, 2.2), V(OX - 3.3, 3.52, 1.5), mat=M("#bfe3f2", "paint"), name="window_sky")
ball(0.34, V(OX - 4.1, 3.44, 3.25), mat=M("#f2c94c", "paint"), squash=(1, 0.18, 1), name="window_sun")
box((2.6, 0.08, 0.55), V(OX - 3.3, 3.46, 1.5), mat=M("#7fbf6a", "paint"), name="window_hill")
box((2.85, 0.14, 0.16), V(OX - 3.3, 3.48, 3.7), mat=M("#5a3a26", "paint"), name="win_top")
box((2.85, 0.2, 0.14), V(OX - 3.3, 3.44, 1.36), mat=M("#5a3a26", "paint"), name="win_sill")
box((0.14, 0.14, 2.35), V(OX - 4.68, 3.48, 1.42), mat=M("#5a3a26", "paint"), name="win_side")
box((0.14, 0.14, 2.35), V(OX - 1.92, 3.48, 1.42), mat=M("#5a3a26", "paint"), name="win_side")
box((0.09, 0.12, 2.2), V(OX - 3.3, 3.46, 1.5), mat=M("#5a3a26", "paint"), name="win_mull_v")
box((2.6, 0.12, 0.09), V(OX - 3.3, 3.46, 2.55), mat=M("#5a3a26", "paint"), name="win_mull_h")
for cx in (OX - 4.95, OX - 1.65):
    box((0.5, 0.16, 2.7), V(cx, 3.42, 1.25), mat=M("#c0392b", "paint"), name="curtain")
    box((0.5, 0.18, 0.22), V(cx, 3.42, 3.82), mat=M("#96281b", "paint"), name="curtain_top")
cyl(0.16, 0.3, V(OX - 2.2, 3.3, 1.5), mat=M("#b56545", "paint"), name="sillpot")
ball(0.26, V(OX - 2.2, 3.3, 2.05), mat=M("#3f9d63", "paint"), name="sillplant")
# lukisan + jam dinding
for px, pc in ((OX + 0.6, "#2f7fc1"), (OX + 2.0, "#e4572e")):
    box((1.05, 0.1, 1.3), V(px, 3.5, 2.5), mat=M("#5a3a26", "paint"), name="frame")
    box((0.88, 0.06, 1.13), V(px, 3.44, 2.58), mat=M(pc, "paint"), name="painting")
    ball(0.2, V(px - 0.15, 3.38, 3.35), mat=M("#f7f0dd", "paint"), squash=(1, 0.15, 1), name="paint_sun")
cyl(0.42, 0.09, V(OX + 3.6, 3.5, 3.3), mat=M("#f7f0dd", "paint"), axis="Y", name="clock")
box((0.06, 0.05, 0.34), V(OX + 3.6, 3.42, 3.55), mat=M("#24313a", "paint"), name="clock_h")
box((0.3, 0.05, 0.06), V(OX + 3.72, 3.42, 3.68), mat=M("#24313a", "paint"), name="clock_m")
# pintu kiri + kantong belanja (kontinuitas dari supermarket)
box((0.12, 1.25, 2.6), V(OX - 5.42, 2.2, 0.12), mat=M("#8a5a34", "paint"), name="door")
ball(0.07, V(OX - 5.32, 1.75, 1.25), mat=M("#f2c94c", "paint"), name="doorknob")
for i, bc in enumerate(("#e4572e", "#3f9d63", "#f2c94c")):
    box((0.42, 0.3, 0.55), V(OX - 4.7 + i * 0.5, 1.15, 0.12), mat=M(bc, "paint"), name="homebag")
# sofa tengah: alas, sandaran, lengan, bantal
SX, SY = OX - 0.3, 2.15
box((3.6, 1.15, 0.55), V(SX, SY, 0.18), mat=M("#177e70", "paint"), bevel=0.09, name="sofa_base")
box((3.6, 0.35, 1.15), V(SX, SY + 0.48, 0.55), mat=M("#12806e", "paint"), bevel=0.09, name="sofa_back")
for ax in (SX - 1.72, SX + 1.72):
    box((0.42, 1.2, 0.95), V(ax, SY, 0.18), mat=M("#0f6e5e", "paint"), bevel=0.09, name="sofa_arm")
for i, cc in enumerate(("#1b9a85", "#1b9a85")):
    box((1.45, 0.95, 0.22), V(SX - 0.78 + i * 1.56, SY - 0.05, 0.72), mat=M(cc, "paint"), bevel=0.08, name="cushion")
for px, pc, rz in ((SX - 1.25, "#f2c94c", 12), (SX + 1.25, "#e4572e", -12)):
    box((0.55, 0.18, 0.55), V(px, SY + 0.3, 0.95), mat=M(pc, "paint"), bevel=0.07, rot=(0, 0, rz), name="pillow")
for lx in (SX - 1.55, SX + 1.55):
    cyl(0.06, 0.18, V(lx, SY - 0.4, 0), mat=M("#5a3a26", "paint"), name="sofa_leg")
# meja kopi + cangkir + buku + mangkuk buah
box((1.9, 0.85, 0.1), V(SX, 0.75, 0.52), mat=M("#8a5a34", "paint"), name="table_top")
for dx, dy in ((-0.82, -0.32), (0.82, -0.32), (-0.82, 0.32), (0.82, 0.32)):
    cyl(0.05, 0.52, V(SX + dx, 0.75 + dy, 0), mat=M("#5a3a26", "paint"), name="table_leg")
cyl(0.13, 0.16, V(SX + 0.45, 0.62, 0.62), mat=M("#c0392b", "paint"), name="mug")
cyl(0.11, 0.03, V(SX + 0.45, 0.62, 0.76), mat=M("#4a2c17", "paint"), name="coffee")
box((0.55, 0.4, 0.07), V(SX - 0.45, 0.78, 0.62), mat=M("#2f7fc1", "paint"), rot=(0, 0, 14), name="book")
box((0.48, 0.34, 0.06), V(SX - 0.43, 0.78, 0.69), mat=M("#f2c94c", "paint"), rot=(0, 0, -8), name="book2")
cyl(0.3, 0.14, V(SX + 0.05, 0.95, 0.62), mat=M("#f7f0dd", "paint"), r2=0.2, name="bowl")
for fx, fc in ((-0.14, "#e4572e"), (0.12, "#f2c94c"), (0.0, "#37b24d")):
    ball(0.11, V(SX + 0.05 + fx, 0.95, 0.82), mat=M(fc, "paint"), name="fruit")
# lampu lantai kanan + cahaya hangat
cyl(0.3, 0.08, V(OX + 2.75, 2.3, 0.12), mat=M("#2e3a42", "paint"), name="lamp_base")
cyl(0.045, 1.85, V(OX + 2.75, 2.3, 0.18), mat=M("#2e3a42", "paint"), name="lamp_pole")
cyl(0.42, 0.55, V(OX + 2.75, 2.3, 1.95), mat=M("#f2c94c", "paint"), r2=0.28, name="lamp_shade")
ball(0.16, V(OX + 2.75, 2.3, 2.05), mat=M("#ffe9a8", "paint"), name="lamp_bulb")
light("POINT", (OX + 2.75, 2.0, 2.1), energy=150, color=(1.0, 0.78, 0.5), radius=0.25, reach=11, name="floorlamp_light")
# lampu gantung tengah
cyl(0.03, 0.85, V(SX, 1.7, 3.85), mat=M("#2e3a42", "paint"), name="pendant_cord")
cyl(0.38, 0.38, V(SX, 1.7, 3.5), mat=M("#e4572e", "paint"), r2=0.15, name="pendant_shade")
ball(0.13, V(SX, 1.7, 3.56), mat=M("#ffe9a8", "paint"), name="pendant_bulb")
light("POINT", (SX, 1.4, 3.4), energy=130, color=(1.0, 0.82, 0.58), radius=0.3, reach=12, name="pendant_light")
light("POINT", (OX - 3.3, 2.6, 2.6), energy=95, color=(0.85, 0.92, 1.0), radius=0.4, reach=10, name="window_light")
# rak buku kanan belakang
RX = OX + 4.35
box((1.5, 0.4, 2.7), V(RX, 3.25, 0.12), mat=M("#8a5a34", "paint"), name="shelf_frame")
book_cols = ["#c0392b", "#2f7fc1", "#37b24d", "#f2c94c", "#e4572e", "#7d4fa6"]
for sh in range(4):
    box((1.34, 0.34, 0.07), V(RX, 3.22, 0.35 + sh * 0.62), mat=M("#6b4423", "paint"), name="shelf_board")
    for b in range(6):
        bh = 0.38 + ((b * 7 + sh * 3) % 3) * 0.06
        box((0.15, 0.26, bh), V(RX - 0.55 + b * 0.21, 3.2, 0.42 + sh * 0.62),
            mat=M(book_cols[(b + sh) % 6], "paint"), name="bookspine")
# tanaman sudut + kursi santai kiri
cyl(0.34, 0.5, V(OX - 4.85, 3.0, 0.12), mat=M("#b56545", "paint"), name="plantpot")
cyl(0.05, 0.9, V(OX - 4.85, 3.0, 0.55), mat=M("#5a3a26", "paint"), name="plantstem")
ball(0.55, V(OX - 4.85, 3.0, 1.85), mat=M("#3f9d63", "paint"), squash=(1, 0.8, 1.15), name="planttop")
ball(0.4, V(OX - 4.45, 2.9, 1.45), mat=M("#37b24d", "paint"), name="planttop2")

# ================= KARAKTER =================
hero = char("voigt_v3", V(-2.8, -1.2, Z), face=1, expr="determined", shadow=False)
mayor = char("mayor", V(2.4, 2.2, Z), face=-1, expr="neutral", shadow=False)
folk1 = char("crowd_01_v3", V(-4.2, 2.6, Z), face=1, expr="happy", shadow=False)
folk2 = char("crowd_02_v3", V(4.1, 3.4, Z), face=-1, expr="neutral", shadow=False)

hero.walk(0.3, 3.0, V(0.1, 0.7, Z))
hero.expr(3.1, "grin"); hero.gesture(3.1, 4.6, "point")
mayor.expr(3.4, "shocked"); mayor.gesture(3.6, 5.0, "shrug")
folk1.gesture(4.4, 6.0, "wave"); folk1.expr(4.4, "laugh")
folk2.expr(4.8, "happy")
hero.walk(4.7, 6.4, V(0.9, 3.6, Z))
hero.expr(5.4, "happy")

# hero yang sama di dalam ruangan (masuk dari pintu kiri, duduk di sofa)
hero_in = char("voigt_v3", V(OX - 4.5, 1.9, Z), face=1, expr="happy", shadow=False)
folk_in = char("crowd_03_v3", V(OX + 1.5, 1.55, Z), face=-1, expr="happy", shadow=False)
hero_in.walk(6.6, 9.6, V(SX - 0.55, 1.35, Z))
hero_in.gesture(9.7, 11.0, "wave"); hero_in.expr(9.7, "grin")
folk_in.gesture(8.6, 10.2, "wave"); folk_in.expr(8.6, "laugh")
hero_in.move(11.1, 11.8, V(SX - 0.55, 1.78, 0.88))  # duduk di sofa
hero_in.tilt(11.1, 15.2, 7)
hero_in.expr(12.0, "laugh"); hero_in.gesture(12.0, 14.6, "hold")
hero_in.gag(12.6, 14.8, "heart")
folk_in.expr(12.4, "happy"); folk_in.gesture(13.2, 14.8, "wave")

LOOKS["komb_room"] = dict(LOOKS["story_room"], world=1.25,
    zen=(0.42, 0.34, 0.26), hor=(0.48, 0.40, 0.32), gnd=(0.28, 0.22, 0.16),
    char=(1.05, 1.0, 0.92), haze=(0.5, 0.42, 0.34))

# ================= KAMERA =================
c1 = Cam(0.0, 3.2, hero, size="full", height="chest", yaw=22, look="story_day", name="luar_hook").follow(hero).hook(0.9).arc(-10)
c2 = Cam(3.2, 6.5, V(0.4, 2.2, 1.2), size="wide", height="chest", yaw=6, look="story_day", name="luar_wide", into="cut").arc(12)
c3 = Cam(6.5, 10.8, hero_in, size="full", height="chest", yaw=14, dist=3.4, look="komb_room", name="dalam_masuk", into="cut").follow(hero_in).arc(-12)
c4 = Cam(10.8, 15.2, V(SX - 0.2, 1.7, 1.15), size="medium", height="chest", yaw=-8, dist=3.4, look="komb_room", name="dalam_sofa", into="cut").push(0.45).arc(10)
ink_outlines()

bpy.context.scene.frame_step = 2  # preview 15 fps efektif, sama uji sebelumnya
