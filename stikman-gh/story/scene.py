# Scene uji 10 detik: setup MODERN gaya lukis tangan stickman yang sama.
# Supermarket + jalan kota masa kini menggantikan pasar Eropa 1900.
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

# --- tanah: trotoar terang + aspal + zebra cross ---
box((30, 11, 0.12), V(0, 1.5, 0), mat=M("#cfc8b8", "paint"), name="sidewalk")
box((30, 5.5, 0.10), V(0, -6.2, 0), mat=M("#4a4d55", "paint"), name="asphalt")
box((30, 0.35, 0.22), V(0, -3.55, 0), mat=M("#e8e2d2", "paint"), name="curb")
for i in range(7):  # zebra cross
    box((0.62, 4.6, 0.03), V(-3.3 + i * 1.1, -6.2, 0.10), mat=M("#f4f1e6", "paint"), name="zebra")
for i in range(9):  # garis putus-putus jalan
    box((1.1, 0.16, 0.03), V(-11 + i * 2.7, -8.6, 0.10), mat=M("#f2c94c", "paint"), name="roadline")
for i in range(11):  # nat ubin trotoar
    box((0.05, 10.6, 0.02), V(-12.5 + i * 2.5, 1.5, 0.12), mat=M("#b3ab98", "paint"), name="tileline")

def glass_panel(x, y, z, w, h, color="#9fd4e8"):
    box((w, 0.08, h), V(x, y, z), mat=M(color, "paint"), name="glass")
    box((w + 0.08, 0.05, 0.09), V(x, y - 0.03, z + h), mat=M("#2e3a42", "paint"), name="glassframe")
    box((0.07, 0.05, h), V(x - w / 2, y - 0.03, z), mat=M("#2e3a42", "paint"), name="glassframe")
    box((0.07, 0.05, h), V(x + w / 2, y - 0.03, z), mat=M("#2e3a42", "paint"), name="glassframe")

# --- SUPERMARKET tengah ---
box((11, 4.5, 5.2), V(0, 8.2, 0), mat=M("#f2ead8", "paint"), name="market")
box((11.4, 4.9, 0.45), V(0, 8.2, 5.2), mat=M("#177e70", "paint"), name="parapet")
box((11.05, 0.18, 1.15), V(0, 5.92, 3.95), mat=M("#15917b", "paint"), name="signband")
text3d("SUPERMARKET", V(0, 5.78, 4.52), size=0.78, mat=M("#ffffff", "paint"), name="signtext")
box((3.4, 0.14, 0.55), V(3.6, 5.9, 3.28), mat=M("#f2c94c", "paint"), name="openband")
text3d("BUKA 24 JAM", V(3.6, 5.8, 3.56), size=0.34, mat=M("#24313a", "paint"), name="opentext")
# etalase kaca + rak warna-warni di baliknya
for gx in (-4.2, -2.5, 2.5, 4.2):
    glass_panel(gx, 5.93, 0.55, 1.5, 2.7)
    for r in range(3):
        box((1.3, 0.06, 0.34), V(gx, 5.86, 0.85 + r * 0.78),
            mat=M(["#e4572e", "#f2c94c", "#3f9d63"][r], "paint"), name="shelfgoods")
# pintu otomatis tengah
box((2.2, 0.12, 2.9), V(0, 5.93, 0.12), mat=M("#7fc4de", "paint"), name="autodoor")
box((0.08, 0.06, 2.9), V(0, 5.86, 0.12), mat=M("#2e3a42", "paint"), name="doorseam")
box((2.6, 0.7, 0.12), V(0, 5.6, 3.05), mat=M("#15917b", "paint"), name="canopy")
# unit AC atap
for ax in (-3.5, 0.5, 3.8):
    box((1.3, 1.0, 0.7), V(ax, 8.6, 5.65), mat=M("#b9c2c9", "paint"), name="acunit")

# --- menara kantor kiri ---
box((5.5, 5, 11), V(-9.5, 8.5, 0), mat=M("#d9e2e8", "paint"), name="office")
box((5.9, 5.4, 0.4), V(-9.5, 8.5, 11), mat=M("#33566b", "paint"), name="officeroof")
for floor in range(4):
    for col in range(3):
        glass_panel(-11.2 + col * 1.7, 5.97, 1.1 + floor * 2.45, 1.25, 1.8,
                    color="#8fc7e0" if (floor + col) % 2 else "#b7dfee")
text3d("KANTOR", V(-9.5, 5.9, 10.35), size=0.5, mat=M("#33566b", "paint"), name="officetext")

# --- kafe kanan ---
box((6, 4.5, 4.2), V(9.3, 8.2, 0), mat=M("#f6e3c5", "paint"), name="cafe")
box((6.4, 4.9, 0.4), V(9.3, 8.2, 4.2), mat=M("#8a4b2a", "paint"), name="caferoof")
box((6.05, 0.18, 0.95), V(9.3, 5.92, 3.1), mat=M("#6b3a22", "paint"), name="cafeband")
text3d("KOPI SENJA", V(9.3, 5.78, 3.58), size=0.55, mat=M("#ffe9c9", "paint"), name="cafetext")
for gx in (7.6, 11.0):
    glass_panel(gx, 5.93, 0.5, 1.7, 2.3, color="#c9e6ef")
box((1.1, 0.12, 2.5), V(9.3, 5.93, 0.1), mat=M("#5a3a26", "paint"), name="cafedoor")
for i in range(6):  # awning garis
    box((0.95, 1.1, 0.07), V(6.9 + i * 0.97, 5.45, 2.78),
        mat=M("#c0392b" if i % 2 else "#f7f0dd", "paint"), rot=(-18, 0, 0), name="awning")

# gedung latar jauh
for bx, bh, bc in ((-16, 14, "#b9cdd9"), (16.5, 12, "#cdbfae"), (-4, 16, "#a9c3d4"), (6, 15, "#c4d3da")):
    box((5, 5, bh), V(bx, 17, 0), mat=M(bc, "paint"), name="tower")

# --- properti jalan modern ---
def cart(x, y, rot=0):
    g = []
    g.append(box((0.95, 0.6, 0.5), V(x, y, 0.42), mat=M("#c7d0d6", "paint"), rot=(0, 0, rot), name="cartbasket"))
    g.append(box((0.8, 0.45, 0.3), V(x, y, 0.78), mat=M("#e4572e", "paint"), rot=(0, 0, rot), name="cartgoods"))
    for dx, dy in ((-0.38, -0.22), (0.38, -0.22), (-0.38, 0.22), (0.38, 0.22)):
        g.append(cyl(0.09, 0.06, V(x + dx, y + dy, 0.02), mat=M("#2e3a42", "paint"), axis="Y", name="cartwheel"))
    return g

cart(-3.4, 4.6); cart(-2.2, 4.9); cart(3.1, 4.7)
# mobil parkir
car = []
car.append(box((3.4, 1.55, 0.62), V(7.6, -4.9, 0.28), mat=M("#2f7fc1", "paint"), bevel=0.16, name="carbody"))
car.append(box((1.9, 1.4, 0.58), V(7.45, -4.9, 0.88), mat=M("#b7dfee", "paint"), bevel=0.14, name="carcabin"))
for dx, dy in ((-1.15, -0.78), (1.15, -0.78), (-1.15, 0.78), (1.15, 0.78)):
    car.append(cyl(0.34, 0.18, V(7.6 + dx, -4.9 + dy, 0.02), mat=M("#22262b", "paint"), axis="Y", name="carwheel"))
    car.append(cyl(0.15, 0.2, V(7.6 + dx, -4.9 + dy, 0.18), mat=M("#d7dee3", "paint"), axis="Y", name="hubcap"))
# lampu lalu lintas
cyl(0.07, 3.4, V(-4.6, -3.1, 0), mat=M("#2e3a42", "paint"), name="tlpole")
box((0.42, 0.3, 1.05), V(-4.6, -3.1, 2.55), mat=M("#22262b", "paint"), name="tlbox")
ball(0.13, V(-4.6, -3.3, 3.32), mat=M("#e23b2e", "paint"), name="tlred")
ball(0.13, V(-4.6, -3.3, 3.02), mat=M("#f2c94c", "paint"), name="tlyellow")
ball(0.13, V(-4.6, -3.3, 2.72), mat=M("#37b24d", "paint"), name="tlgreen")
# lampu jalan modern + pohon pot + bangku + tong sampah + ATM + papan promo
for lx in (-6.5, 6.5):
    cyl(0.06, 3.6, V(lx, -2.9, 0), mat=M("#5a6a73", "paint"), name="streetlamp")
    box((0.9, 0.16, 0.12), V(lx + (0.4 if lx < 0 else -0.4), -2.9, 3.6), mat=M("#5a6a73", "paint"), name="lamp arm")
    ball(0.14, V(lx + (0.8 if lx < 0 else -0.8), -2.9, 3.52), mat=M("#ffe9a8", "paint"), name="lampbulb")
for tx in (-6.2, 6.2):
    cyl(0.55, 0.6, V(tx, 3.4, 0), mat=M("#b56545", "paint"), name="planter")
    tree(V(tx, 3.4, 0.5), kind="round", h=3.0, seed=int(abs(tx)))
bench(V(-5.6, 0.6, Z), rot=8)
cyl(0.34, 0.85, V(5.4, 0.4, 0), mat=M("#37b24d", "paint"), name="trashbin")
box((0.95, 0.55, 1.7), V(5.9, 5.55, 0), mat=M("#2456a6", "paint"), name="atm")
text3d("ATM", V(5.9, 5.24, 1.45), size=0.34, mat=M("#ffffff", "paint"), name="atmtext")
box((1.7, 0.1, 2.3), V(-5.9, 5.2, 0.1), mat=M("#f2c94c", "paint"), name="promoboard")
text3d("PROMO", V(-5.9, 5.1, 1.95), size=0.42, mat=M("#c0392b", "paint"), name="promotext")
text3d("50%", V(-5.9, 5.1, 1.15), size=0.62, mat=M("#c0392b", "paint"), name="promotext2")
for i, bc in enumerate(("#e4572e", "#3f9d63", "#f2c94c")):  # kantong belanja
    box((0.42, 0.3, 0.55), V(1.7 + i * 0.55, 3.9, 0.12), mat=M(bc, "paint"), name="shopbag")

# --- karakter stickman kit ---
hero = char("voigt_v3", V(-2.8, -1.2, Z), face=1, expr="determined", shadow=False)
mayor = char("mayor", V(2.4, 2.2, Z), face=-1, expr="neutral", shadow=False)
folk1 = char("crowd_01_v3", V(-4.2, 2.6, Z), face=1, expr="happy", shadow=False)
folk2 = char("crowd_02_v3", V(4.1, 3.4, Z), face=-1, expr="neutral", shadow=False)
folk3 = char("crowd_03_v3", V(0.8, 4.2, Z), face=1, expr="happy", shadow=False)

hero.walk(0.4, 4.6, V(0.2, 0.6, Z))
hero.expr(4.8, "grin"); hero.gesture(4.8, 6.4, "point")
mayor.expr(5.0, "shocked"); mayor.gesture(5.2, 6.8, "shrug")
folk1.gesture(6.6, 8.2, "wave"); folk1.expr(6.6, "laugh")
folk2.expr(7.0, "happy"); folk3.gesture(7.4, 9.0, "wave")
hero.walk(7.2, 9.8, V(1.6, 2.6, Z))
hero.expr(8.6, "happy")

c1 = Cam(0.0, 3.4, hero, size="full", height="chest", yaw=22, look="story_day", name="hook").follow(hero).hook(0.9).arc(-10)
c2 = Cam(3.4, 6.8, hero, size="full", height="chest", yaw=-6, dist=4.6, screen=(0.42, 0.5), look="story_day", name="point", into="cut").push(0.5)
c3 = Cam(6.8, 10.0, V(0.4, 2.4, 1.2), size="wide", height="chest", yaw=8, look="story_gold", name="wide").arc(14)
ink_outlines()

bpy.context.scene.frame_step = 2  # preview 15 fps efektif, sama uji sebelumnya
