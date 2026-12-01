# Asset Library — `src/library/`

**RULE: new videos import from `src/library` FIRST.** Houses, cars, trees,
props, ground, sky pieces and whole street/plaza setups live here once,
parameterized — do not hand-roll them again inside a video's `world.ts`.
Only story-specific one-offs belong in the video folder.

```ts
import { nightBlackoutSet, makeCar, PETUGAS_PLN_WHO } from "../library";
```

Conventions (same as the bridge engine): materials via `lam()` from
`../videos/bridge/build`, canvas textures via `ctex()` with cache keys
prefixed `lib|`, seeded variation via `hashRnd(i, salt)`, glow/sky pieces on
the `NOINK` layer. Everything is additive: no existing video or bridge file
was changed.

---

## util.ts — shared helpers

| Export | Signature | Notes |
|---|---|---|
| `hashRnd` | `(i: number, s?: number) => number` | The worlds' seeded hash random, [0,1). |
| `quadUpGeo` | `(x0, x1, z0, z1, u, v, y) => BufferGeometry` | Flat XZ quad, normal +y. |
| `houseProfileGeo` | `(w, wall, peak, depth) => ExtrudeGeometry` | Gabled house body profile. |
| `roofProfileGeo` | `(w, wall, peak, depth) => ExtrudeGeometry` | Overhanging roof slab profile. |
| `radialTex` | `(key, inner, outer) => CanvasTexture` | Soft radial gradient for glows. |
| `discTex` / `haloTex` | `() => CanvasTexture` | Sun/moon disc + halo sprite textures. |

```ts
const r = hashRnd(seed, 4); // 0..1, stable per seed
```

## houses.ts — houses

### `makeHouse(opts?: HouseOpts): THREE.Group`
One gabled toon house; front facade faces local **+z**, ground at y=0.
Generalized from blackout's `makeHouseBO` + phone45's `makeHouse`.

Options: `w` (7), `wallH` (3.4), `peakH` (wallH+2.1), `depth` (5.5),
`bodyCol` / `roofCol` (seeded palette), `seed` (0),
`windows: "lit" | "dark" | "mixed"` ("mixed"),
`door` (true), `doorCol`, `porch` (wooden deck + posts + roof; default on
when `colonial`), `colonial` (two-storey window rows).

```ts
const hero = makeHouse({ windows: "lit", porch: true, seed: 5, bodyCol: "#8a7a5e" });
```

### `houseRow(opts?: HouseRowOpts): THREE.Group`
A seeded row of varied houses along one street side, fronts facing in.
Options: `count` (4), `seed`, `windows`, `colonial`, `x` (±10.5), `side: 1 | -1`,
`z0` (9), `zStep` (8.6), `skip?: (j) => boolean` for gaps.

```ts
root.add(houseRow({ side: -1, windows: "dark", seed: 3, skip: (j) => j === 2 }));
```

## vehicles.ts — cars

### `makeCar(opts?: CarOpts): CarRig { group, wheels }`
The moon car, parameterized. Nose points local **+x**. Options: `bodyCol`
("#d94f30"), `cabinCol`, `glassCol`, `scale` (1), `openCabin` (convertible:
no roof/far glass), `headlights` (lamp discs + glow + tail lights, true).
Spin `rig.wheels[i].rotation.z` to roll.

```ts
const car = makeCar({ bodyCol: "#3f6fb5" });
car.group.position.set(2.6, 0, -0.5); car.group.rotation.y = Math.PI / 2;
```

## nature.ts — trees & plants

All return `THREE.Object3D | null` with base at y=0, `h` = height in metres.
The kit variants wrap `kitClone()`'s procedural VEG branch, so they work
even without the Kenney GLBs.

| Function | Signature | Source |
|---|---|---|
| `pineTree` | `(h?, {folCol, trunkCol}?) => Group` | moon's hand-built cone pine (no kit) |
| `kitPlant` | `(kit, name, h, seed?) => Object3D \| null` | any Kenney/VEG name |
| `leafyTree` | `(kit, h?, seed?)` | `tree_oak` — round canopy |
| `fatTree` | `(kit, h?, seed?)` | `tree_fat` |
| `tallTree` | `(kit, h?, seed?)` | `tree-high-round` |
| `coneTree` | `(kit, h?, seed?)` | `tree_cone` |
| `bush` | `(kit, h?, seed?)` | `plant_bushLarge` |
| `hedge` | `(kit, h?, seed?)` | `hedge` — 3.3 m segment |

```ts
const t = leafyTree(kit, 6, seed); t?.position.set(-8, 0, -14); root.add(t!);
```

## props.ts — street furniture & hero props

| Function | Signature | Rig / notes |
|---|---|---|
| `streetLamp` | `({on?, h?, col?}) => {group, head, headMat}` | Set `headMat.color` to relight it later. |
| `powerPole` | `({cable?: "intact"\|"cut"\|"none", h?, col?, spanTo?}) => Group` | Cable sags to local `spanTo` (default 5.5 m along −x); `"cut"` = two pieces + dangling end (blackout). |
| `cellTower` | `({beaconOn?, h?, col?}) => {group, beacon, beaconMat}` | Blink/kill `beacon.visible` in update(). |
| `fridge` | `({doorOpen?: 0..1, bodyCol?}) => {group, door, glow}` | Animate `door.rotation.y` between 0 and −1.85. |
| `oilLamp` | `({on?, scale?}) => Group` | Table lamp with flame + glow sprite. |
| `flagPole` | `({h?, poleCol?, tex?}) => {group, flag}` | Indonesian flag by default; wave via `flag.rotation.y = 0.35*sin(t*2.1) + …` (phone45). |
| `bench` | `({w?, col?}) => Group` | |
| `table` | `({w?, d?, col?}) => Group` | |
| `clockTower` | `({stoneCol?, roofCol?}) => {group, bellPivot}` | Parade's tower; swing `bellPivot.rotation.z`. |

```ts
const lamp = streetLamp({ on: false }); lamp.group.position.set(-4.4, 0, 2);
// on day 7: lamp.headMat.color.setRGB(2.2, 1.7, 0.9);
```

## ground.ts — ground & roads

### `makeGround(opts: GroundOpts): THREE.Mesh`
Textured ground lying on y=0 (receiveShadow on). `kind: "asphalt"` (blackout
street), `"dirt"` (phone45 road with wheel ruts), `"plaza"` (parade's stone
rings — returns a **disc**, `w` = diameter). Options: `w`, `h`, `seed`,
`repeat` (tiles along length), `y`.
Also `groundTexture(kind, seed?)` and `underlay({col, size, y})` — a huge
plain base plane so streets never float on void.

```ts
const road = makeGround({ kind: "asphalt", w: 9.2, h: 100 });
```

## sky.ts — sky pieces

| Function | Signature | Notes |
|---|---|---|
| `sunSprites` | `({discColor?}) => {disc, halo}` | Unpositioned; place at `cam.position + sunDir*900`, scale by angular size like the worlds. |
| `moonSprite` | `({scale?}) => Sprite` | Blackout's pale disc moon. |
| `moonGroup` | `({radius?}) => Group` | Moon explainer's cratered disc + halo; re-pin to camera for zero parallax. |
| `starDome` | `({n?, radius?, size?, seed?}) => {points, mat}` | Fade `mat.opacity` by time of day. |

```ts
const stars = starDome({}); root.add(stars.points); stars.mat.opacity = 1; // night
```

## setups.ts — ready scenes

Each returns `SceneSet = { root: THREE.Group, update?: (f: number) => void }`.

### `STREET_ANCHORS`
Blackout's layout constants for staging actors: `HERO_AT [0,0,-9]`,
`PORCH_AT [0,0,-6.2]`, `FRIDGE_AT [-2.3,0,-6]`, `TOWER_AT [-15,0,-30]`,
`POLE_AT [3.4,0,-8.6]`, `ROAD_HALF 4.6`, `HOUSE_X 10.5`.

### `streetSet(opts?: {side?: "day"|"night", seed?, kit?, colonial?}): SceneSet`
Underlay + asphalt road + two house rows + lamps (on by day) + power poles
with intact cables + trees (kit leafy trees, else pines).

### `nightBlackoutSet(opts?: {seed?, kit?, beaconDies?}): SceneSet`
The blackout street: exactly **one lit hero house** (porch, door glow, light
spill, flickering point light) + dark neighbours + back rooftops + dead lamps
+ cell tower + porch fridge + cut-cable pole. `update(f)` blinks the beacon
(dies at f=340 when `beaconDies`, as in the original) and flickers the porch
light/glow.

### `plazaSet(opts?: {seed?, kit?, side?}): SceneSet`
Parade's square: plaza disc + rim + ring of 12 houses facing in (gap at the
back for a clock tower) + lamps + trees.

```ts
const set = nightBlackoutSet({ kit });
root.add(set.root);
// per frame: set.update?.(f);
```

## worlds.ts — whole worlds (city + desa)

Both builders return `WorldBuild<A> = { group, anchors, update? }` and are
assembled **only** from library assets above. Stage actors at the anchors;
call `update(f)` per frame when present.

### `buildCity(opts?: CityOpts): { group, anchors: CityAnchors, update }`
A gridded small city. Roads run along x and z every 26 m (8 m asphalt
between block slabs); each block is one district, claimed in a fixed
sensible pattern — **PASAR** at the centre block (warung row + gerobak +
tenda + a "PASAR" `shopSign`), **SEKOLAH** at a corner (school + pagar +
yard), **MASJID** at the far corner, **TAMAN** beside the school (grass +
plaza disc + benches + palms + flower beds), everything else **PERUMAHAN**
(4 `makeHouse` per block facing the streets, pagar, jemuran yards, trees).
Street dressing: lamps at the main-road crossings (on at night), two
traffic lights at the central intersection, a `halte` + `kotakPos` on the
main road, a power-pole run along the central avenue, sidewalk trees.
Parked: 2 `makeCar`, 1 `angkot`, 2 `motor`. `update(f)` cycles the traffic
lights (270 f period, opposite phases).

Options: `blocksX` (4), `blocksZ` (3), `seed` (0), `night` (lamps on, dark
underlay), `kit` (leafy kit trees, else pines).

Anchors (`CityAnchors`, also exported precomputed for the default grid as
`CITY_ANCHORS`; the pure layout behind them is `cityLayout(blocksX?,
blocksZ?, seed?)`): `SIMPANG` central intersection, `PASAR`, `SEKOLAH`
(the yard by the flag pole), `MASJID`, `TAMAN` (the plaza centre),
`HALTE`, `PERUMAHAN` (first residential block centre).

```ts
const city = buildCity({ night: true, kit });
root.add(city.group);
// stage the mascot at the market front:
stand(out, cam, MASCOT_WHO, city.anchors.PASAR[0], 0, city.anchors.PASAR[2], { expr: "smile" });
// per frame: city.update?.(f);
```

### `buildDesa(opts?: DesaOpts): { group, anchors: DesaAnchors, update }`
A kampung desa on one dirt street (z +16 → −40): `gapura` at the mouth,
mixed `rumahPanggung` + kampung `makeHouse` plots facing the street, the
**balai** (a big colonial house + pagar + flag pole) on the west side,
`posRonda` + a gerobak mid-village, lamps at the gate, a power-pole run,
and **sawah** — three stepped green terraces with grass tufts and a
water-sheen strip — east of a side lane. Palms, banana trees and bamboo
clumps fill the yards. `update(f)` waves the balai flag.

Options: `seed` (0), `night`, `kit`.

Anchors (`DESA_ANCHORS`, constants — the layout is fixed, the seed only
jitters plots): `GAPURA [0,0,13]`, `POS_RONDA [4.2,0,-8]`,
`SAWAH [14.5,0,-17.5]`, `BALAI [-4.8,0,-20]`, `TENGAH [0,0,-6]`.

```ts
const desa = buildDesa({ seed: 2 });
root.add(desa.group);
stand(out, cam, PEJUANG45_WHO, ...desa.anchors.TENGAH, { expr: "grin" });
```

## characters.ts — casts

Re-exports from `bridge/toon.ts`: `MASCOT, OFFICER, KID, PARENT, RIFLEMAN,
SKINS, soldier, townsfolk, kappa` (+ types `Outfit, FrontOpts, SideOpts, Expr`).

Named video casts as `Outfit` + `Who` (`{o, okey, seed}`, the triple every
cast.ts stages with):

| Name | Who | From |
|---|---|---|
| `pejuang45(v?)`, `PEJUANG45` | `PEJUANG45_WHO` | phone45 freedom fighter, red cap |
| `READER45` | `READER45_WHO` | phone45 proclamation reader |
| `PETUGAS_PLN` | `PETUGAS_PLN_WHO` | blackout PLN officer, orange jacket |
| `IBU` | `IBU_WHO` | blackout mother, bonnet |
| `TETANGGA` (= townsfolk(2)) | `TETANGGA_WHO` | blackout neighbour |
| `asingOutfit(v?)`, `ASING[]` | `ASING_WHOS[]` | blackout strangers in the dark |

```ts
stand(out, cam, PETUGAS_PLN_WHO, 1.15, 0, -6.2, { expr: "stern", blink: lidAt(t, 21), look: 1 });
```

## buildings.ts — structures bigger than a house

All front **+z**, ground at y=0.

| Function | Signature | Notes |
|---|---|---|
| `warung` | `({awningCol?, bodyCol?, seed?}) => Group` | Food stall: back box, counter with goods on top, slanted awning with 6 hanging packets along its lip. ~3.7 m wide. |
| `sekolah` | `({bodyCol?, roofCol?, trimCol?}) => Group` | Two-storey school block, 15 m wide: 10 windows, centre door + step, flag pole on a concrete base in the yard (z +6.5). |
| `masjid` | `({domeCol?, bodyCol?}) => {group, dome}` | Prayer hall + arched windows + dome on a drum + slim minaret with cap. |
| `rumahPanggung` | `({bodyCol?, roofCol?, seed?}) => Group` | Stilt house: gabled body on 6 stilts (floor at y≈1.8), 5-step stair to the door. |
| `gapura` | `({stoneCol?, trimCol?}) => Group` | Entrance gate: two tapered towers + stepped lintel, ~2.6 m passage. |
| `pagar` | `({len?, col?, h?}) => Group` | Fence run along x: posts with pointed tips + two rails. |
| `posRonda` | `({roofCol?, col?}) => Group` | Guard post: raised deck (y 0.56), open sides, pyramid roof, bench + hanging kentongan. |

```ts
const stall = warung({ awningCol: "#3f6fb5", seed: 2 });
stall.position.set(-6, 0, -4); root.add(stall);
root.add(gapura({})); // at the street mouth
```

## vehicles2.ts — the rest of the fleet

Ground vehicles face **+x**, ground at y=0; wheeled ones return
`WheelRig { group, wheels }` (spin `wheels[i].rotation.z` to roll).

| Function | Signature | Notes |
|---|---|---|
| `motor` | `({col?}) => WheelRig` | Motorcycle: tank/seat spine, slanted fork, handlebar, headlight. ~1.9 m. |
| `sepeda` | `({col?}) => WheelRig` | Bicycle: thin wheels + diamond tube frame, saddle, crank disc. |
| `becak` | `({col?, canopyCol?}) => WheelRig` | Pedicab: passenger bench + canopy at the FRONT, driver saddle + one wheel behind. |
| `truk` | `({col?, boxCol?}) => WheelRig` | Truck: cab + windshield, cargo box, 6 wheels. ~5.7 m. |
| `angkot` | `({col?}) => WheelRig` | Minibus: window band both sides, sliding-door outline on +z, 4 wheels. |
| `perahu` | `({col?, trimCol?}) => Group` | Wooden boat from an extruded profile, 3 bench seats; hull base y=0, float it at y≈−0.15. |
| `gerobak` | `({col?, umbrellaCol?}) => WheelRig` | Push cart: box + goods, two big wheels, push handles at −x, umbrella on its mount. |

```ts
const bike = motor({ col: "#3f6fb5" });
bike.group.position.set(2, 0, 1); root.add(bike.group);
```

## nature2.ts — hand-built vegetation (kit-free)

All return `THREE.Group` with base at y=0.

| Function | Signature | Notes |
|---|---|---|
| `palmTree` | `(h?, {lean?, trunkCol?, folCol?}) => Group` | Coconut palm: 5 trunk segments curving toward +x, 7 drooping fronds, 3 coconuts. |
| `bananaTree` | `(h?, {folCol?}) => Group` | Green pseudostem + 6 huge drooping leaves. |
| `bambooClump` | `({n?, h?, seed?}) => Group` | Green poles with ring bands + leaf tufts, spread ~0.9 m. |
| `rock` / `rocks` | `({s?, col?, seed?}) / ({n?, seed?, col?}) => Group` | Squashed dodecahedron boulder(s), seeded rotation. |
| `flowerBed` | `({cols?, w?, d?, seed?, n?}) => Group` | Soil patch + flower dots on stems (palette overridable). |
| `grassTufts` | `({n?, seed?, col?, spread?}) => Group` | Crossed green planes in seeded tufts. |

```ts
const palm = palmTree(6.5, { lean: 0.8 }); palm.position.set(-9, 0, -12); root.add(palm);
```

## props2.ts — street props, wave two

| Function | Signature | Rig / notes |
|---|---|---|
| `trafficLight` | `({state?: "red"\|"yellow"\|"green", h?}) => {group, mats, setState}` | Call `rig.setState("green")` to relight; `mats` are the mutable lamp materials. |
| `halte` | `({roofCol?}) => Group` | Bus stop: posts, roof, bench, blue HALTE sign. |
| `shopSign` | `({text, col?, w?}) => Group` | Text board on two posts, moon-label style (dark board, coloured border, auto-fitted bold text). |
| `jemuran` | `({seed?, n?, span?}) => Group` | Clothesline: T poles + sagging line + coloured cloths. |
| `tenda` | `({col?}) => {group, flap}` | Tent prism + ground sheet; `flap` is hinged at its top edge — rotate on x to open. |
| `payungBesar` | `({col?, h?}) => Group` | Big umbrella: pole + open cone canopy. |
| `tempatSampah` | `({col?}) => Group` | Litter bin with rim + domed lid. |
| `kotakPos` | `({col?}) => Group` | Red post box: rounded cap, mail slot, label plate, legs. |
| `potBunga` | `({col?, seed?, potCol?}) => Group` | Terracotta pot + green blob + flower dots (`col` = flower colour). |
| `tangga` | `({h?, col?}) => Group` | Ladder, pre-leaned (rotation.z −0.24) against a wall on +x; zero the rotation to stand it upright. |

```ts
const tl = trafficLight({ state: "red" }); root.add(tl.group);
// later: tl.setState("green");
const sign = shopSign({ text: "WARUNG KOPI", col: "#ffd93b" });
```

## interiors.ts — room sets

Each returns one `THREE.Group`: floor centred on the origin, back wall at
z = −depth/2, room opening toward +z. Anchors are exported per set for
staging actors.

### `ruangTamuSet({sofaCol?, wallCol?})` — living room
Sofa (sit actors at `RUANGTAMU_ANCHORS.SOFA_AT`, seat height
`SOFA_SEAT_Y 0.52`, facing −z) + coffee table (`table()` from props.ts) +
TV on a stand (`TV_AT`) + rug.

### `dapurSet({counterCol?, wallCol?})` — kitchen
Counter run along the back wall (stove + pot at `DAPUR_ANCHORS.STOVE_AT`,
sink + faucet at `SINK_AT`), a rail of 4 hanging pans, wall shelf, and the
library `fridge()` at `FRIDGE_AT`. Stand the cook at `COUNTER_AT`.

### `kelasSet({deskCol?, wallCol?})` — classroom
Blackboard (`KELAS_ANCHORS.BOARD_AT`) + teacher desk (`TEACHER_AT`) + six
student desk/chair pairs at `DESK_POSITIONS` (two rows of three, facing
the board).

```ts
const room = ruangTamuSet({}); root.add(room);
// stage the mascot on the sofa:
stand(out, cam, MASCOT_WHO, RUANGTAMU_ANCHORS.SOFA_AT[0], RUANGTAMU_ANCHORS.SOFA_SEAT_Y, RUANGTAMU_ANCHORS.SOFA_AT[2], { expr: "smile" });
```

## machines.ts — promoted machine builders (2026-12-01)

The good objects from the tech / dcac / robot / press worlds, promoted
and parameterized. Each builder is self-contained (own materials, Mesh
Standard, shadows on) and returns its animation rig where the original
had moving parts. Ground at y=0 unless noted.

| Function | Signature | Rig / notes |
|---|---|---|
| `makeThermostat` | `() => ThermostatRig` | The rice cooker's bimetal thermostat, standalone: lever pivot + spring coil + status lamp. `setSnap(p)` 0→1 = held → snapped (lamp flips red → amber). ~0.85 m tall. |
| `makeRiceCooker` | `({bodyCol?, seed?}) => RiceCookerRig` | Cutaway cooker: swelled rice + bubbles + steam, glowing coil, thermostat on a plinth beside it (local z +2.75). Drive with `update(t, state?)` — `CookerState` = `{water, boil, swell, heat, snapped, lidOpen, steam, coilGlow}`, all optional 0..1 (defaults = mid-cooking). The story-timing coupling of the original is gone; the caller decides the state. |
| `makeDynamo` | `({glowCol?}) => {group, glowMat, rotor}` | DC machine (~1.5 m): copper coil barrel, commutator end (local +x), base glow slot. Spin `rotor.rotation.x`; pulse `glowMat.emissiveIntensity`. |
| `makeAlternator` | `({glowCol?}) => {group, glowMat, rotor}` | AC machine, same grammar (cyan by default). Constants `DC_HEX 0xffb340` / `AC_HEX 0x59d7ff`. |
| `makeKnifeSwitch` | `() => {group, lever, capMatAC, capMatDC, setThrow(p)}` | The DC↔AC knife switch on its board; `setThrow(p)` swings the lever (0 = DC side, 1 = AC side) and cross-fades the cap glows. |
| `makeTransformer` | `() => {group}` | Pole transformer: core box + two copper coils + 3 bushings, on a plinth. |
| `makePylon` | `({height?}) => {group, topY, armHalf}` | Lattice transmission tower (default 10 m); insulators on the crossarm ends at `±armHalf`, wire height `topY`. |
| `makeRobotArm` | `({mainCol?, jointCol?}) => RobotArmRig` | Industrial arm: `slew / shoulder / elbow / wrist` pivots; pose with `poseRobotArm(rig, slew, shoulder, elbow, wrist)`. ~2.6 m reach. |
| `makeTableRobot` | `({bodyCol?, accentCol?, eyeCol?, bulk?, darkCol?}) => TableRobotRig` | The tabletop humanoid (~1.8 m): head / armL / armR / foreL / foreR pivots, `eyeMatL/R` + `chestMat` to light. |
| `makePrintingPress` | `({woodCol?, darkWoodCol?}) => {group, screw}` | Wooden screw press (~3.4 m); animate with `workPrintingPress(rig, t, speed?, amp?)` (screw turns, platen pumps). |
| `makeBook` | `({w?, h?, d?, coverCol?}) => Group` | A bound book: cover + page block + spine band. Used by the press world, figures' read pose and the library set. |
| `makeBalanceScale` | `() => {group, beam, pans, balance(t)}` | Brass balance: two chain-hung pans (parent loads to `pans[i]` at local y ≈ −0.45); `balance(t)` applies the gentle beam sway. |

```ts
const cooker = makeRiceCooker({});
cooker.group.position.set(0, 0, 0); root.add(cooker.group);
// per frame: cooker.update(t, { boil: 0.8, steam: 0.6, snapped: snapP });
const press = makePrintingPress({}); root.add(press.group);
workPrintingPress(press, t);
```

## figures.ts — low-poly human figures (2026-12-01)

Set-dressing PEOPLE for Gaya B explainer scenes — built properly
(tapered torso, two-segment arms/legs with elbow/knee pivots, shoes,
head + hair cap), NOT the press video's capsules. The hero character
system remains `char3d.ts`; these are the listeners, readers and
passers-by around the machines.

### `makeFigure(opts?: FigureOpts): FigureRig`
Origin at the floor under the figure, facing **+z**, built at 1.75 m
and scaled by `height`. Options: `height` (1.75), `shirt` / `pants` /
`skin` / `hair` (colour strings), `pose`, `seed` (tiny stance jitter).

Poses: `"stand"` · `"listen"` (arms loosely folded, head tilted) ·
`"walk"` (mid-stride, arms swung opposite) · `"sit"` (hips dropped to
a 0.46 m seat — put a chair/bench under it) · `"point"` (right arm out)
· `"read"` (holds a `makeBook`, head down).

Returns the pivots (`head, armL/R, foreL/R, legL/R, shinL/R`) for custom
animation on top of the static pose.

### `makeCrowd(n, seed?, palette?): THREE.Group`
`n` figures in rows facing +z, colours/heights/poses varied by seed
(mostly stand/listen, one pointer when n ≥ 5). `palette` can override
the shirt/pants/skin/hair colour lists.

```ts
const guru = makeFigure({ pose: "point", shirt: "#2e6e4e" });
const murid = makeCrowd(6, 3); murid.position.set(0, 0, 2.4); murid.rotation.y = Math.PI;
```

## sets.ts — environment sets (2026-12-01)

Real PLACES for scenes instead of a void stage. Every set returns
`SetBuild = { group, anchors }` with named `THREE.Vector3` staging
points. Space convention matches interiors.ts: floor centred on the
origin, back wall at z = −depth/2, opening toward +z.

### `makeRoom(opts?: RoomOpts): RoomBuild`
The parameterised interior shell: floor (`floorKind: "wood"` planks or
`"tile"` grid, `floorCol`), back wall with an optional `window`
opening + bright light panel + frame/mullions, side walls per
`walls: "back" | "back-left" | "back-right" | "all"`, skirting, and an
optional `door` opening (panel ajar into the room) on `doorWall`.
Sized by `w` / `d` / `h`. Anchors: `CENTRE`, `WINDOW_AT`, `DOOR_AT`,
`BACK_AT`.

### Furnished presets

| Function | Room | Anchors |
|---|---|---|
| `setWorkshop()` | `makeRoom` 10×7.5 + workbench (vice, planks, jars, toolbox), tool shelf with hanging tools, stool, crates | `CENTRE`, `BENCH_AT`, `BENCH_TOP` (y 0.94), `SHELF_AT`, `WINDOW_AT`, `DOOR_AT` |
| `setLibraryRoom()` | `makeRoom` 10×7.5 + 4 bookshelf units full of seeded books + reading table with chairs, a book and a lit oil lamp | `CENTRE`, `TABLE_AT`, `TABLE_TOP` (y = `LIBRARY_TABLE_TOP_Y` 0.78 — put machines here), `SHELF_AT`, `WINDOW_AT`, `DOOR_AT` |
| `setClassroom()` | wraps interiors.ts `kelasSet` | `CENTRE`, `BOARD_AT`, `TEACHER_AT`, `DESK_1`…`DESK_6` |
| `setKitchenRoom()` | wraps interiors.ts `dapurSet` | `CENTRE`, `COUNTER_AT`, `STOVE_AT`, `SINK_AT`, `FRIDGE_AT` |
| `setLivingRoom()` | wraps interiors.ts `ruangTamuSet` | `CENTRE`, `SOFA_AT`, `TV_AT`, `TABLE_AT` |
| `setStreetCorner()` | exterior: grass base, asphalt road with centre dashes (z ≈ +4.6), concrete sidewalk, two `makeHouse` fronts, lit `streetLamp`, pines, bench | `CENTRE`, `SIDEWALK_AT`, `ROAD_AT`, `LAMP_AT`, `HOUSE_A_AT`, `HOUSE_B_AT` |

```ts
const lib = setLibraryRoom(); root.add(lib.group);
const dyn = makeDynamo({}); dyn.group.position.copy(lib.anchors.TABLE_TOP); root.add(dyn.group);
```

## human.ts — NORMAL human characters (2026-12-01)

The third character system, built on deaji's order "karakter yang
normal dan tidak aneh": stylised but normal-proportioned people
(~1.72 m at scale 1, head ≈ 1/7.2 of height — NOT chibi like
`char3d.ts`, NOT faceless like `figures.ts`). Two matching dark-brown
eyes (sclera + iris + pupil + glint), brows, nose, and an expression
mouth; hair `short` (neat cap + fringe, no stray strands), `long`
(cap + back/side panels to the shoulders) or `bald`; accessories
`peci` / `cap` / `glasses`. Face features are placed with an ellipsoid
`faceZ()` so they sit exactly on the head surface.

### `buildHuman(opts?: HumanOpts): HumanChar`
Origin at the floor, facing **+z**. Options: `skinCol`, `shirtCol`,
`pantsCol`, `hairCol`, `shoeCol`, `hair`, `expr`
(`smile|grin|laugh|wow|flat|stern`), `accessory`, `scale`.
Returns pivots: `headGroup`, `left/rightArmPivot` (shoulder),
`left/rightForePivot` (elbow), `left/rightLegPivot` (hip),
`left/rightKneePivot`.

### `poseHuman(ch, t, mode?)`
Modes: `"idle"` (arms down, breathing) · `"talk"` (both forearms
gesturing) · `"wave"` (right arm up) · `"point"` (right arm forward)
· `"walk"` (arms/legs swing opposite, knees bend, slight bob) ·
`"cheer"` (both arms up + hop). Writes `group.position.y` — stage
inside a wrapper group for placement, like char3d.

### `HUMAN_PRESETS`
`pria` (light-blue shirt) · `wanita` (cream blouse, long hair) ·
`bapak` (grey shirt, grey short hair, flat) · `ibu` (green blouse,
long hair, grin) · `anak` (yellow tee, scale 0.72, grin) ·
`petugas` (service blue + cap, stern) · `dokter` (white coat +
glasses). All presets: matching brown/dark eyes, natural varied skin
tones — no heterochromia, no gimmicks. The heterochromia mascot stays
in `char3d.ts` for branding only.

Proof composition: `HumanCast720` (`HumanCast.tsx`, 270 frames,
silent, registered in both index files) — cast lineup, a medium
talk/listen/wave shot with readable faces, and a walk-across shot on
`setStreetCorner`.

```ts
const ayah = buildHuman(HUMAN_PRESETS.bapak);
wrap.add(ayah.group); poseHuman(ayah, t, "talk");
```

## LibrarySets.tsx — proof composition for machines/figures/sets

`LibrarySets720` (720×1280, 270 frames @30fps, silent, registered in
BOTH `src/index.tsx` and `src/index-gh.tsx`): three 90-frame shots
built **only** from the 2026-12-01 modules — (a) `setWorkshop` +
`makePrintingPress` working + `makeBalanceScale` on the bench + a
reading and a pointing figure; (b) `setLibraryRoom` + `makeDynamo`
spinning on the reading table + a `makeCrowd(3)` listening; (c)
`setStreetCorner` + walk/stand/listen figures + the char3d mascot
waving. Shell follows the Robot.tsx pattern (PMREM, ACES, PCFSoft).

## models.ts — REAL .glb people (Kenney Mini Characters, CC0) (2026-12-01)

Model-file people, loaded with GLTFLoader (bridge/world.ts pattern:
shared promise cache + `staticFile`). Deaji's pick order was
Quaternius first ("gunakan salah satu lalu modifikasi dan
sesuaikan"): the **Ultimate Animated Character Pack** could not be
downloaded — its Google Drive folder returns "Quota exceeded" from
this VM on every endpoint, after repeated attempts — and **Universal
Base Characters** (downloaded fine via itch.io, 122 MB) contains only
unclothed superhero base meshes (skin + painted underwear, no
animations), not everyday people. The working source is therefore
**Kenney — Mini Characters** (kenney.nl, **CC0**, direct ZIP), whose
GLBs carry 31 embedded clips each. Note the GLBs are NOT fully
self-contained: all of them reference one shared external atlas,
`Textures/colormap.png`, relative to the .glb file — it lives at
`public/models/Textures/colormap.png` and must travel with them.

Files in `public/models/` (⚠️ `public/` is NOT pushed by the render
pipeline except the Baloo font — the push script's allowlist must be
extended with these six files — 5 GLBs + the shared atlas — before
any GitHub render can load them):

| Library name | File | Source model | Height target |
|---|---|---|---|
| `pria-a` | `pria-a.glb` | character-male-a (green shirt, glasses) | 1.70 m |
| `wanita-a` | `wanita-a.glb` | character-female-a (purple top) | 1.62 m |
| `pria-c` | `pria-c.glb` | character-male-c (**police officer**) | 1.72 m |
| `wanita-c` | `wanita-c.glb` | character-female-c (purple cap) | 1.64 m |
| `pekerja` | `pekerja.glb` | character-worker (overalls + hard hat) | 1.70 m |

Raw heights in the files are 0.66–0.82 units; `loadPerson` measures
the bounding box and scales to the target height, drops the origin
to the feet (y = 0), and the model faces +Z — so instances drop
straight into sets.ts staging coordinates.

### `loadPerson(name, opts?): Promise<PersonRig>`

`opts`: `{ height?, clip?, tint? }`. Returns a fresh, independently
animatable instance (the file itself is cached; materials are cloned
per instance):

- `group` — place this; origin at feet, faces +Z
- `clips: string[]` — all 31: `static, idle, walk, sprint, jump,
  fall, crouch, sit, drive, die, pick-up, emote-yes, emote-no,
  holding-right/left/both (+ -shoot variants), attack-melee-right/
  left, attack-kick-right/left, interact-right/left, wheelchair-*`
- `setClip(name, atTime = 0)` — start a looping clip at a timeline
  time (seconds)
- `update(t)` — pose deterministically at timeline time `t` (sets the
  action's local time, evaluates the mixer at delta 0 — a pure
  function of the frame, Remotion-safe; never wall-clock)
- `setTint(hex | null)` — whole-body colour multiply. The models use
  ONE colormap atlas texture, so per-part recolouring (shirt vs
  pants) is **not** possible; tint affects the whole body.
- `loadPeople(names)` — batch convenience wrapper.

The `walk`/`sprint` clips are in-place (root only bobs) — slide
`group.position` yourself for travel, like the proof does.
Compositions must gate on the load with `delayRender` /
`continueRender` (Bridge.tsx `useKit` pattern).

Proof composition: `PeopleModels720` (`PeopleModels.tsx`, 270
frames, silent, registered in both index files) — street-corner
walk-past + standing worker, a living-room idle conversation, and a
five-character lineup, all in sets.ts environments.

### Second family — Quaternius UAC everyday people via Poly Pizza (CC0) (2026-12-01)

Deaji picked the style of Poly Pizza's **"Animated Woman"** (normal
proportions, everyday clothes) from a preview sheet. These are the
SAME characters as the Drive-blocked Ultimate Animated Character
Pack, uploaded individually to **Poly Pizza** by Quaternius (**CC0**)
and downloadable from its CDN (`static.poly.pizza/<uuid>.glb`) —
no Drive quota involved. Raw downloads are kept in
`downloads-polypizza/`.

⚠️ **Only 2 of the 8 downloads are usable in three.js.** There are
three different rig exports, and two of them are broken at the file
level: the "HumanArmature" family (Man, Woman in Dress, Woman
Casual, Woman in Tank Top, Woman) and the "Armature" family
(Animated Woman) have scrambled skinning — even the bind pose spans
≈4.8 m with body parts smeared along Y (verified by per-vertex
posed-bounds measurement; rebuilding inverse bind matrices does not
fix them). Those six GLBs must NOT be copied into `public/models/`
(they are raw material for a possible future Blender re-export).
The working family is **"CharacterArmature"** (multi-part skins,
vertex-colour materials, no external files):

| Library name | File | Source model (Poly Pizza title) | Raw posed height | Height target | Clips |
|---|---|---|---|---|---|
| `wanita-b` | `wanita-b.glb` | Animated Woman B — white tee, orange pants, blonde bob | 1.81 m | 1.68 m | 24 (below) |
| `wanita-gaun-hijau` | `wanita-gaun-hijau.glb` | Animated Woman C — green dress, red hair | 1.80 m | 1.66 m | 24 (below) |

Clips (both, all prefixed `CharacterArmature|`): `Death, Gun_Shoot,
HitRecieve, HitRecieve_2, Idle, Idle_Gun, Idle_Gun_Pointing,
Idle_Gun_Shoot, Idle_Neutral, Idle_Sword, Interact, Kick_Left,
Kick_Right, Punch_Left, Punch_Right, Roll, Run, Run_Back, Run_Left,
Run_Right, Run_Shoot, Sword_Slash, Walk, Wave`. Use
`pickClip(rig, "walk" | "idle" | "wave")` instead of hardcoding
prefixed names. The `Walk` clip is in-place — slide the group for
travel. Both face +Z after load (verified visually in the proof).

**Loader rule (load-bearing, fixed 2026-12-01):** `loadPerson`
poses the instance with its initial clip BEFORE measuring the
bounding box. Measuring a freshly cloned SKINNED rig before its
skeleton has been evaluated returns garbage bounds (~100× too
large on these exports) and normalises the person to a few
centimetres tall. The Kenney models never exposed this (segmented
hierarchy, not skinned).

New `public/models/` files for the push allowlist:
`public/models/wanita-b.glb`, `public/models/wanita-gaun-hijau.glb`
(plus code: `src/library/models.ts`, `src/library/PeopleModelsB.tsx`).

Proof composition: `PeopleModelsB720` (`PeopleModelsB.tsx`, 270
frames, silent, registered in both index files) — street-corner
walk-past of the two women + a standing instance, a living-room
idle pair in a telephoto medium shot (faces readable), and a
full-body lineup of both models, all in sets.ts environments.
Stillgate frames 45/135/225 PASS (round 2, after the loader fix).

## Showcase.tsx — proof composition

`LibraryShowcase720` (720×1280, 90 frames @30fps, silent, registered in
`src/index.tsx`): one night street built **only** from this library —
`nightBlackoutSet` + a parked `makeCar` + mascot / `PETUGAS_PLN_WHO` /
`TETANGGA_WHO` standing on the street — with a slow camera push-in and the
standard post chain (InkPass / LensBlur / Bloom / NEUTRAL grade, night).
Use it as the starting skeleton for a new video's composition.
