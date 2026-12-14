# Scene uji 10 detik kit stickman-advanced apa adanya: look v3 + art route,
# satu set alun-alun kota Eropa 1900, tiga shot kamera film.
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
art_card("market_stall", V(-4.6, 3.4, Z), h=3.0, billboard=True)
art_card("well", V(4.8, 2.6, Z), h=2.7, billboard=True)
art_card("dog_b", V(2.6, -1.6, Z), h=0.6, billboard=True)
art_card("cat", V(-2.9, 1.2, Z), h=0.5, billboard=True)
bench(V(-3.2, -0.6, Z), rot=15)
lamp_post(V(3.6, 0.8, Z))
lamp_post(V(-5.4, 4.6, Z))
barrel(V(4.2, -0.8, Z)); barrel(V(4.85, -0.5, Z))
crate(V(-4.3, -1.4, Z), rot=20)
pigeon(V(1.4, -2.2, Z), rot=40)
pigeon(V(-1.8, -2.6, Z), rot=-70)
art_scatter(("tuft_a", "weed"), V(0, 5.6, Z), size=(16, 1.2), n=14, h=(0.18, 0.34), seed=31)

hero = char("voigt_v3", V(-2.6, 0.4, Z), face=1, expr="determined", shadow=False)
mayor = char("mayor", V(2.2, 1.6, Z), face=-1, expr="neutral", shadow=False)
folk1 = char("crowd_01_v3", V(-4.0, 2.2, Z), face=1, expr="happy", shadow=False)
folk2 = char("crowd_02_v3", V(3.9, 3.0, Z), face=-1, expr="neutral", shadow=False)
folk3 = char("crowd_03_v3", V(0.6, 3.6, Z), face=1, expr="happy", shadow=False)

hero.walk(0.4, 4.6, V(0.4, 0.2, Z))
hero.expr(4.8, "grin"); hero.gesture(4.8, 6.4, "point")
mayor.expr(5.0, "shocked"); mayor.gesture(5.2, 6.8, "shrug")
folk1.gesture(6.6, 8.2, "wave"); folk1.expr(6.6, "laugh")
folk2.expr(7.0, "happy"); folk3.gesture(7.4, 9.0, "wave")
hero.walk(7.2, 9.8, V(1.8, -0.6, Z))
hero.expr(8.6, "happy")

c1 = Cam(0.0, 3.4, hero, size="full", height="chest", yaw=22, look="story_day", name="hook").follow(hero).hook(0.9).arc(-10)
c2 = Cam(3.4, 6.8, hero, size="full", height="chest", yaw=-6, dist=4.4, screen=(0.42, 0.5), look="story_day", name="point", into="cut").push(0.5)
c3 = Cam(6.8, 10.0, V(0.6, 1.2, 1.0), size="wide", height="chest", yaw=8, look="story_gold", name="wide").arc(14)
ink_outlines()

bpy.context.scene.frame_step = 2  # uji VM tanpa GPU: 15 fps efektif
