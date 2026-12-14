# Episode penuh stickman: "Bagaimana Jika Manusia Tidak Butuh Uang Sama Sekali?"
# Seri Uang & Hidup #1 — kit stickman-advanced apa adanya, satu set alun-alun pasar.
# Timing mengikuti narasi Narator Dalam V2 episode clay (10 baris, 56,97 dtk).
from studio import *

use_painted(True)
OPTS["toon"] = True
OPTS["house_extras"] = True
use_v3_look(patch=0.1)
ink_comp()
haze(0.3, start=14, depth=130, falloff="LINEAR"); haze_reach(400)
OPTS["paint_drawn"] = 0.5
OPTS["win_dress"] = 2
OPTS["head_warm"] = True
OPTS["paint_cobble"] = "stones"
OPTS["art_calm"] = {"brick": (0.62, 0.74), "cobble": (0.66, 0.85, 1.12)}
OPTS["art_swap"] = {"coat_stand": ("coat_stand_b", 0.9), "drum": "drum_b", "dog": "dog_b"}
OPTS["art_blob"] = 0.6
use_art(sheets={"brick": ("brick_wall", 2.9), "cobble": ("cobble_ground", 1.7)}, round=2)

Z = 0.06
terrain(V(0, 0, -0.4), size=(120, 120), hills=0.4, seed=3)
box((26, 16, 0.12), V(0, 0, 0), mat=M("#9a8d7d", "cobble"), name="plaza")
house_row(V(-13, 7.5, 0), n=5, seed=6)
house_row(V(-14.5, -6, 0), n=3, facing=90, seed=4)
house_row(V(14.5, 2, 0), n=3, facing=-90, seed=9)
skyline(V(0, 0, 0), n=16)
clouds(V(0, 0, 0), n=8)

# Pasar barter: lapak-lapak di latar, jauh dari jalur kamera (tanpa siluet foreground)
art_card("crate_apples", V(-3.4, 2.6, Z), h=0.9, billboard=True)
art_card("sack", V(3.5, 2.7, Z), h=0.9, billboard=True)
art_card("hen", V(-2.2, 1.4, Z), h=0.45, billboard=True)
art_card("hen", V(2.4, 1.2, Z), h=0.45, billboard=True)
art_card("dog_b", V(-5.6, 0.6, Z), h=0.6, billboard=True)
art_card("cat", V(5.7, 0.8, Z), h=0.5, billboard=True)
lamp_post(V(-6.8, 4.4, Z)); lamp_post(V(6.8, 4.6, Z))
barrel(V(-5.9, 2.9, Z)); barrel(V(5.8, 3.0, Z))
crate(V(-4.1, 1.9, Z), rot=20); crate(V(4.2, 2.0, Z), rot=-15)
pigeon(V(1.6, 0.9, Z), rot=40); pigeon(V(-1.7, 0.7, Z), rot=-70)
art_scatter(("tuft_a", "weed"), V(0, 6.4, Z), size=(16, 1.2), n=14, h=(0.18, 0.34), seed=31)

# Papan angka payoff (teks besar di set, zona atas frame saat kamera dekat)

hero = char("voigt_v3", V(-1.6, 0.2, Z), face=1, expr="happy", shadow=False)
seller = char("shopkeeper", V(1.7, 1.9, Z), face=-1, expr="neutral", shadow=False)
clerk = char("clerk", V(-3.6, 2.4, Z), face=1, expr="neutral", shadow=False)
treas = char("treasurer", V(3.7, 2.5, Z), face=-1, expr="neutral", shadow=False)
mayor = char("mayor", V(0.4, 3.9, Z), face=1, expr="neutral", shadow=False)
folk = [char(f"crowd_0{i}_v3", V(x, y, Z), face=f, expr="happy", shadow=False)
        for i, (x, y, f) in enumerate([(-5.4, 2.2, 1), (5.5, 2.3, -1), (-2.6, 3.8, 1),
                                        (2.8, 4.0, -1), (-6.4, 3.4, 1), (6.5, 3.5, -1)], start=1)]

# --- Koreografi per baris narasi ---
# L1 0-3.9 hook sarapan tanpa uang
hero.gesture(0.2, 2.2, "hold"); hero.expr(2.4, "worried"); hero.gag(2.6, 3.8, "question")
seller.gesture(1.0, 3.4, "wave")
# L2 3.9-9.2 ditolak, maunya kayu
hero.walk(3.9, 6.2, V(0.7, 0.9, Z)); hero.gesture(6.3, 8.0, "reach"); hero.expr(7.6, "shocked")
seller.gesture(6.4, 8.6, "shrug"); seller.expr(6.4, "smug"); hero.gag(8.2, 9.2, "sweat")
# L3 9.2-14.7 rantai tukar telur-ikan-kayu-nasi
hero.walk(9.2, 11.4, V(-2.7, 1.5, Z)); clerk.gesture(10.6, 12.2, "point"); clerk.expr(10.6, "happy")
hero.walk(11.6, 13.4, V(2.8, 1.6, Z)); treas.gesture(12.8, 14.2, "hold")
hero.walk(13.5, 14.7, V(0.7, 0.9, Z)); hero.expr(14.2, "grin"); seller.expr(14.2, "happy")
# L4 14.7-22.0 Jevons 4.950 kurs
hero.expr(15.2, "shocked"); hero.gesture(15.2, 17.4, "point"); hero.gag(17.6, 19.4, "exclaim")
mayor.gesture(17.8, 20.2, "raise"); mayor.expr(17.8, "determined")
for i, f in enumerate(folk): f.gesture(19.0 + i * 0.3, 21.4, "shrug"); f.expr(19.2, "worried")
hero.tilt(20.4, 21.9, -8)
# L5 22.0-29.7 supermarket 450 juta kurs
hero.walk(22.0, 24.6, V(-0.6, 0.4, Z)); hero.expr(24.8, "shocked"); hero.gesture(24.8, 27.0, "cover")
for i, f in enumerate(folk): f.walk(22.4 + i * 0.25, 26.5, V(-4.5 + i * 1.8, 2.9, Z))
seller.gesture(27.2, 29.4, "fist"); hero.gag(27.6, 29.4, "dizzy") if False else hero.expr(27.6, "worried")
# L6 29.7-36.4 gaji 3 babi 44 ayam 5.000 kelapa
hero.expr(30.0, "laugh"); hero.gesture(30.0, 32.2, "wave"); hero.bounce(32.4, 34.6, amp=0.06)
for i, f in enumerate(folk): f.expr(30.4 + i * 0.2, "laugh"); f.gesture(31.0 + i * 0.3, 34.8, "wave")
clerk.gesture(34.0, 36.2, "shrug"); hero.expr(35.2, "happy")
# L7 36.4-42.2 Inca pajak tenaga
for i, f in enumerate(folk): f.walk(36.6 + i * 0.2, 40.6, V(-4.8 + i * 1.9, 1.7, Z), phase=0)
hero.walk(37.0, 40.2, V(0.2, 0.7, Z)); hero.expr(40.4, "happy"); mayor.gesture(40.0, 42.0, "salute")
# L8 42.2-47.6 uang jembatan percaya
hero.gesture(42.4, 44.8, "reach"); seller.gesture(42.6, 45.0, "reach")
seller.expr(43.0, "happy"); hero.expr(43.0, "grin"); hero.gag(45.2, 47.2, "sparkle")
for i, f in enumerate(folk): f.expr(44.0, "happy")
# L9 47.6-52.3 pertanyaan diskusi
hero.turn(47.6, 1); hero.gesture(47.8, 50.2, "point"); hero.expr(47.8, "determined")
hero.gag(50.4, 52.2, "question")
for i, f in enumerate(folk): f.gesture(49.0 + i * 0.25, 51.8, "shrug")
# L10 52.3-57.0 godaan uang tak terbatas + poster penutup
treas.gesture(52.6, 54.8, "raise"); treas.expr(52.6, "grin"); hero.expr(53.2, "shocked")
hero.walk(54.2, 56.4, V(0.0, -0.4, Z)); hero.gesture(55.4, 56.9, "wave"); hero.expr(55.4, "happy")
for i, f in enumerate(folk): f.gesture(54.6 + i * 0.2, 56.9, "wave"); f.expr(54.8, "happy")

# --- Kamera film: shot 2-3,5 dtk, tidak pernah diam ---
def C(t0, t1, at, size="full", yaw=14, look="story_day", into="cut", name="s"):
    return Cam(t0, t1, at, size=size, height="chest", yaw=yaw, look=look, into=into, name=name)

C(0.0, 3.9, hero, size="full", yaw=18, name="hook").follow(hero).hook(0.9).arc(-10)
C(3.9, 6.6, hero, size="full", yaw=-14, name="walk1").follow(hero).arc(12)
C(6.6, 9.2, seller, size="full", yaw=10, name="reject").push(0.5)
C(9.2, 11.8, hero, size="full", yaw=20, name="chain1").follow(hero).arc(-12)
C(11.8, 14.7, hero, size="full", yaw=-18, name="chain2").follow(hero).arc(12)
C(14.7, 18.2, hero, size="full", yaw=6, name="kurs").follow(hero).push(0.6)
C(18.2, 22.0, hero, size="full", yaw=-10, name="jevons").push(0.5).arc(10)
C(22.0, 25.8, hero, size="full", yaw=-6, name="super").follow(hero).push(0.6)
C(25.8, 29.7, hero, size="full", yaw=12, name="kewalahan").arc(-12)
C(29.7, 33.2, hero, size="full", yaw=-14, name="gaji").follow(hero).arc(12)
C(33.2, 36.4, V(0, 2.4, 1.2), size="wide", yaw=8, name="gaji2").push(0.5)
C(36.4, 39.6, V(0, 2.2, 1.2), size="wide", yaw=-8, look="story_gold", name="inca").arc(12)
C(39.6, 42.2, hero, size="full", yaw=14, look="story_gold", name="inca2").follow(hero).push(0.5)
C(42.2, 45.2, hero, size="full", yaw=-10, look="story_gold", name="percaya").push(0.5)
C(45.2, 47.6, V(0.6, 1.6, 1.2), size="full", yaw=10, look="story_gold", name="percaya2").arc(-10)
C(47.6, 50.4, hero, size="full", yaw=8, look="story_gold", name="tanya").push(0.5)
C(50.4, 52.3, V(0, 2.4, 1.2), size="wide", yaw=-8, look="story_gold", name="tanya2").arc(10)
C(52.3, 54.6, treas, size="full", yaw=12, look="story_gold", name="godaan").push(0.5)
C(54.6, 56.97, hero, size="full", yaw=0, look="story_gold", name="poster").follow(hero).pull(0.4)

ink_outlines()
bpy.context.scene.frame_step = 2  # preview 15 fps efektif, sama seperti uji terbukti
