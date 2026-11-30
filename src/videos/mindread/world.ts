// The world of "Semua Orang Bisa Membaca Pikiranmu Selama 7 Hari": a row of
// small sets along x — a bedroom, a street, the same warung twice (morning and
// golden terrace), an office, a house door, a loket, a crowd corner, a family
// ruang tamu (library set, rotated to face the camera) and a window room.
// Day for S1-S8, golden for S9-S12. update(id, f, camera) poses everything.
import * as THREE from "three";
import { lam, V, Kit } from "../bridge/build";
import { cloudHD, ctex } from "../bridge/paint";
import { Pen } from "../bridge/toon";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { warung } from "../../library/buildings";
import { makeHouse } from "../../library/houses";
import { ruangTamuSet } from "../../library/interiors";
import { pineTree } from "../../library/nature";
import { table } from "../../library/props";
import {
  FPS, SHOTS, camAt, ShotDef,
  BED_X, STREET_X, WARUNG_X, OFFICE_X, DOOR_X, LOKET_X, CROWD_X, TAMU_X, TERRACE_X, WINDOW_X,
} from "./story";
import { stageMindread } from "./cast";

const discTex = () => ctex("sunDiscMR", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHaloMR", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const whiteboardTex = () => ctex("wbMR", 512, 332, (g) => {
  const p = new Pen(g);
  p.poly([[0, 0], [512, 0], [512, 332], [0, 332]], "#f7f9fa");
  for (let i = 0; i < 5; i++) p.line([[36, 52 + i * 44], [36 + 240 + (i % 3) * 60, 52 + i * 44]], i % 2 ? "#7ea6c9" : "#b9c2cc", 8, false);
  p.line([[36, 286], [220, 286]], "#c2452e", 9, false);
  g.font = "700 150px 'DejaVu Sans', sans-serif"; g.fillStyle = "#c2452e"; g.textAlign = "center";
  g.fillText("?", 428, 240);
});
const loketSignTex = () => ctex("loketMR", 512, 170, (g) => {
  g.fillStyle = "#2e4a6b"; g.fillRect(0, 0, 512, 170);
  g.font = "700 92px 'DejaVu Sans', sans-serif"; g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("LOKET 3", 256, 90);
});
const sunsetTex = () => ctex("sunsetMR", 512, 368, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 368);
  gr.addColorStop(0, "#ffd08a"); gr.addColorStop(0.55, "#ff9a5c"); gr.addColorStop(1, "#c96a8a");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 368);
  g.beginPath(); g.arc(330, 190, 52, 0, Math.PI * 2); g.fillStyle = "#fff3c8"; g.fill();
  const p = new Pen(g);
  p.poly([[0, 300], [120, 300], [120, 268], [210, 268], [210, 312], [330, 312], [330, 282], [430, 282], [430, 306], [512, 306], [512, 368], [0, 368]], "#5a3a4e");
});
const photoTex = () => ctex("photoMR", 256, 190, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 190);
  gr.addColorStop(0, "#ffe9b0"); gr.addColorStop(1, "#f2b879");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 190);
  const p = new Pen(g);
  for (const [cx, r, col] of [[70, 26, "#8a5a3a"], [128, 30, "#6e4630"], [186, 24, "#a06a44"]] as const) {
    p.ell(cx, 84, r, r, col, 0);
    p.ell(cx, 84 + r + 34, r + 16, 40, col, 0);
  }
});
function quadUpP(x0: number, x1: number, z0: number, z1: number, u: number, v: number, y: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const box = (parent: THREE.Object3D, key: string, col: string, w: number, h: number, d: number, x: number, y: number, z: number) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(key, () => ({ color: col })));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};
/** a simple street lamp (pole + arm + warm head), shared by the street sets */
const streetLampMR = (parent: THREE.Object3D, x: number, z: number) => {
  const poleM = lam("poleMR", () => ({ color: "#2c2e33" }));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 8), poleM);
  pole.position.set(x, 2.2, z); pole.castShadow = true; parent.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), poleM);
  arm.position.set(x + 0.3, 4.35, z); parent.add(arm);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.05, 0.7), fog: false }));
  head.position.set(x + 0.62, 4.28, z); head.layers.set(NOINK); parent.add(head);
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "night", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private hourHand: THREE.Group; private minuteHand: THREE.Group;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
    };
    const anchors = [BED_X, STREET_X, WARUNG_X, OFFICE_X, DOOR_X, LOKET_X, CROWD_X, TAMU_X, TERRACE_X, WINDOW_X];
    anchors.forEach((ax, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + rnd(i, 5) * 70;
      m.position.set(ax + (rnd(i, 1) - 0.5) * 34, 62 + rnd(i, 2) * 30, -170 - rnd(i, 3) * 70); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    });

    // ---- ground everywhere ----
    const ground = new THREE.Mesh(quadUpP(-230, 270, -70, 70, 80, 20, -0.02), lam("groundMR", () => ({ color: "#7fae5c" })));
    ground.receiveShadow = true; R.add(ground);

    // ================= BEDROOM (S1a) =================
    {
      const g = new THREE.Group(); R.add(g);
      box(g, "bedFloorMR", "#c9b18c", 7.4, 0.1, 7, BED_X - 0.3, 0.05, -6.2);
      box(g, "bedWallMR", "#e8ddc8", 7.4, 3.4, 0.25, BED_X - 0.3, 1.7, -9.4);
      box(g, "bedSideMR", "#e0d2b8", 0.25, 3.4, 7, BED_X - 4.0, 1.7, -6.2);
      box(g, "winFrameMR", "#6b5844", 1.5, 1.7, 0.08, BED_X - 1.9, 1.85, -9.26);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.3, 0.8), fog: false }));
      glass.position.set(BED_X - 1.9, 1.85, -9.21); glass.layers.set(NOINK); g.add(glass);
      // the bed: he sits on its front edge
      box(g, "bedBaseMR", "#8a6a4a", 1.5, 0.3, 2.1, BED_X - 1.35, 0.25, -6.3);
      box(g, "bedMattMR", "#f2ede2", 1.5, 0.14, 2.1, BED_X - 1.35, 0.47, -6.3);
      box(g, "bedPillowMR", "#fdfcf6", 0.7, 0.13, 0.45, BED_X - 1.35, 0.60, -7.1);
      box(g, "bedBlanketMR", "#7f9fc4", 1.5, 0.07, 1.05, BED_X - 1.35, 0.575, -5.85);
      box(g, "bedHeadMR", "#6e5232", 1.5, 0.75, 0.08, BED_X - 1.35, 0.75, -7.39);
      box(g, "bedTableMR", "#8a6a4a", 0.5, 0.5, 0.5, BED_X - 2.55, 0.35, -6.9);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), lam("lampPoleMR", () => ({ color: "#4c3a26" })));
      pole.position.set(BED_X - 2.55, 0.78, -6.9); g.add(pole);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 10, 1, true), lam("lampShadeMR", () => ({ color: "#ffd9a0" })));
      shade.position.set(BED_X - 2.55, 1.0, -6.9); g.add(shade);
    }

    // ================= STREET (S1b + S12) =================
    {
      const g = new THREE.Group(); R.add(g);
      box(g, "asphaltMR", "#43454c", 18, 0.06, 11, STREET_X, 0.03, -5.5);
      for (let i = 0; i < 5; i++) box(g, "dashMR", "#e8e4d2", 1.2, 0.012, 0.14, STREET_X - 7.2 + i * 3.6, 0.065, -5.5);
      const h1 = makeHouse({ seed: 2 }); h1.position.set(STREET_X - 5.4, 0, -11.2); g.add(h1);
      const h2 = makeHouse({ seed: 5 }); h2.position.set(STREET_X + 1.6, 0, -11.5); g.add(h2);
      const h3 = makeHouse({ seed: 8 }); h3.position.set(STREET_X + 5.8, 0, -11.2); g.add(h3);
      const h4 = makeHouse({ seed: 11 }); h4.position.set(STREET_X - 9.5, 0, -6.5); h4.rotation.y = Math.PI / 2; g.add(h4);
      const h5 = makeHouse({ seed: 13 }); h5.position.set(STREET_X + 9.5, 0, -6.5); h5.rotation.y = -Math.PI / 2; g.add(h5);
      streetLampMR(g, STREET_X - 3.4, -8.6);
      streetLampMR(g, STREET_X + 3.6, -8.8);
      const t1 = pineTree(3.2); t1.position.set(STREET_X - 6.8, 0, -8.2); g.add(t1);
      const t2 = pineTree(2.8); t2.position.set(STREET_X + 7.0, 0, -8.4); g.add(t2);
    }

    // ================= WARUNG (S2) + TERRACE (S9/S10) =================
    {
      const w1 = warung({ seed: 7 }); w1.position.set(WARUNG_X, 0, -8.2); R.add(w1);
      box(R, "warungSlabMR", "#b8a888", 10, 0.06, 8, WARUNG_X, 0.03, -5.5);
      box(R, "stoolMR", "#8a6a4a", 0.42, 0.45, 0.42, WARUNG_X - 1.9, 0.225, -5.4);
      const w2 = warung({ seed: 9 }); w2.position.set(TERRACE_X + 0.55, 0, -8.2); R.add(w2);
      box(R, "terraceSlabMR", "#b8a888", 11, 0.06, 8.5, TERRACE_X, 0.03, -5.3);
      const tb = table({ w: 1.1, d: 0.7 }); tb.position.set(TERRACE_X, 0, -5.75); R.add(tb);
      box(R, "stoolMR", "#8a6a4a", 0.42, 0.45, 0.42, TERRACE_X - 1.05, 0.225, -5.5);
      box(R, "stoolMR", "#8a6a4a", 0.42, 0.45, 0.42, TERRACE_X + 0.82, 0.225, -5.42);
    }

    // ================= OFFICE (S3) =================
    {
      const g = new THREE.Group(); R.add(g);
      box(g, "offFloorMR", "#b9bdc4", 11, 0.06, 8, OFFICE_X, 0.03, -6.5);
      box(g, "offWallMR", "#dfe3e8", 11, 5.0, 0.25, OFFICE_X, 2.5, -9.6);
      box(g, "deskMR", "#6b5844", 2.3, 0.78, 0.85, OFFICE_X + 0.9, 0.39, -7.5);
      box(g, "deskTopMR", "#7d6850", 2.4, 0.06, 0.95, OFFICE_X + 0.9, 0.81, -7.5);
      box(g, "monMR", "#23242c", 0.55, 0.36, 0.04, OFFICE_X + 1.3, 1.02, -7.72);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.31), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 0.85, 0.95), fog: false }));
      scr.position.set(OFFICE_X + 1.3, 1.02, -7.69); scr.layers.set(NOINK); g.add(scr);
      box(g, "desk2MR", "#77644c", 1.8, 0.75, 0.8, OFFICE_X - 2.2, 0.375, -8.3);
      box(g, "wbFrameMR", "#8a8f98", 2.1, 1.4, 0.05, OFFICE_X - 1.3, 1.95, -9.44);
      const wb = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), new THREE.MeshBasicMaterial({ map: whiteboardTex(), fog: false }));
      wb.position.set(OFFICE_X - 1.3, 1.95, -9.41); wb.layers.set(NOINK); g.add(wb);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.3, 10), lam("potMR", () => ({ color: "#a0522d" })));
      pot.position.set(OFFICE_X - 3.4, 0.15, -6.2); pot.castShadow = true; g.add(pot);
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 8), lam("plantMR", () => ({ color: "#4d7c4d" })));
        cone.position.set(OFFICE_X - 3.4 + (i - 1) * 0.14, 0.55 + (i % 2) * 0.12, -6.2); g.add(cone);
      }
    }

    // ================= HOUSE DOOR (S4) =================
    {
      const g = new THREE.Group(); R.add(g);
      const house = makeHouse({ w: 7.6, seed: 3, door: false }); house.position.set(DOOR_X, 0, -8.6); g.add(house);
      box(g, "porchMR", "#c9b18c", 4.4, 0.12, 2.6, DOOR_X, 0.06, -4.7);
      box(g, "doorPostMR", "#4a3826", 0.12, 2.3, 0.12, DOOR_X - 0.59, 1.15, -5.80);
      box(g, "doorPostMR", "#4a3826", 0.12, 2.3, 0.12, DOOR_X + 0.59, 1.15, -5.80);
      // NOTE: no lintel — its ink outline crossed the S4 thought bubble (the
      // ink pass draws world edges over NOINK fx cards). The glow is OPAQUE:
      // the transparent version showed a moire of the house wall behind it.
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.25),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.05, 0.55), fog: false }));
      glow.position.set(DOOR_X, 1.13, -5.83); glow.layers.set(NOINK); g.add(glow);
      const dg = new THREE.Group(); dg.position.set(DOOR_X - 0.53, 0, -5.78); dg.rotation.y = 0.95; g.add(dg);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.2, 0.06), lam("doorPanelMR", () => ({ color: "#6e5232" })));
      panel.position.set(0.51, 1.1, 0); panel.castShadow = true; dg.add(panel);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), lam("knobMR", () => ({ color: "#d9b23a" })));
      knob.position.set(0.92, 1.05, 0.06); dg.add(knob);
    }

    // ================= LOKET (S5) =================
    {
      const g = new THREE.Group(); R.add(g);
      box(g, "lokFloorMR", "#cfd4da", 11, 0.06, 8.5, LOKET_X, 0.03, -6.8);
      box(g, "lokWallMR", "#e3e7ec", 11, 5.0, 0.25, LOKET_X, 2.5, -9.7);
      box(g, "lokCounterMR", "#7a6a52", 4.6, 1.05, 0.6, LOKET_X + 1.6, 0.52, -9.0);
      box(g, "lokTopMR", "#8a7a5e", 4.8, 0.06, 0.75, LOKET_X + 1.6, 1.08, -9.0);
      box(g, "lokPostMR", "#5a4c38", 0.08, 1.1, 0.08, LOKET_X + 0.2, 1.66, -9.0);
      box(g, "lokPostMR", "#5a4c38", 0.08, 1.1, 0.08, LOKET_X + 3.0, 1.66, -9.0);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.47), new THREE.MeshBasicMaterial({ map: loketSignTex(), fog: false }));
      sign.position.set(LOKET_X + 0.55, 2.45, -9.55); sign.layers.set(NOINK); g.add(sign);
      box(g, "wdeskMR", "#8a6a4a", 1.35, 0.75, 0.62, LOKET_X - 0.7, 0.375, -5.8);
      box(g, "wstoolMR", "#6e5232", 0.45, 0.45, 0.45, LOKET_X - 0.75, 0.225, -6.45);
    }

    // ================= CROWD CORNER (S6 + S7) =================
    {
      const g = new THREE.Group(); R.add(g);
      box(g, "crowdRoadMR", "#43454c", 13, 0.06, 8, CROWD_X, 0.03, -6.5);
      const h1 = makeHouse({ seed: 4 }); h1.position.set(CROWD_X - 4.6, 0, -10.4); g.add(h1);
      const h2 = makeHouse({ seed: 6 }); h2.position.set(CROWD_X + 4.8, 0, -10.5); g.add(h2);
      streetLampMR(g, CROWD_X - 3.2, -8.4);
      const t1 = pineTree(3.4); t1.position.set(CROWD_X + 3.4, 0, -8.6); g.add(t1);
      const t2 = pineTree(2.9); t2.position.set(CROWD_X - 5.6, 0, -8.8); g.add(t2);
    }

    // ================= RUANG TAMU (S8) =================
    {
      // the library set rotated PI: its sofa (local z +1.15, facing -z) lands at
      // world z -6.35 facing the camera; the camera sits INSIDE the room, past
      // the set's own back wall (world z -1.95, behind the lens).
      const rt = ruangTamuSet({}); rt.position.set(TAMU_X, 0, -5.2); rt.rotation.y = Math.PI; R.add(rt);
      box(R, "tamuWallMR", "#e3d5bd", 9.5, 5.0, 0.25, TAMU_X, 2.5, -8.9);
      box(R, "photoFrameMR", "#6b5844", 1.1, 0.85, 0.05, TAMU_X + 0.9, 1.95, -8.76);
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.73), new THREE.MeshBasicMaterial({ map: photoTex(), fog: false }));
      ph.position.set(TAMU_X + 0.9, 1.95, -8.73); ph.layers.set(NOINK); R.add(ph);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.5, 8), lam("floorLampMR", () => ({ color: "#4c3a26" })));
      pole.position.set(TAMU_X - 2.3, 0.75, -8.2); R.add(pole);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.3, 10, 1, true), lam("lampShadeMR", () => ({ color: "#ffd9a0" })));
      shade.position.set(TAMU_X - 2.3, 1.62, -8.2); R.add(shade);
    }

    // ================= WINDOW ROOM (S11) =================
    {
      const g = new THREE.Group(); R.add(g);
      box(g, "winFloorMR", "#cbb894", 9, 0.06, 8, WINDOW_X, 0.03, -6.5);
      box(g, "winWallMR", "#e6d9c4", 9, 5.0, 0.25, WINDOW_X, 2.5, -9.35);
      box(g, "winFrame2MR", "#6b5844", 2.7, 2.0, 0.1, WINDOW_X + 0.30, 1.8, -9.24);
      const view = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.8), new THREE.MeshBasicMaterial({ map: sunsetTex(), fog: false }));
      view.position.set(WINDOW_X + 0.30, 1.8, -9.18); view.layers.set(NOINK); g.add(view);
      box(g, "winBarMR", "#6b5844", 0.06, 1.8, 0.04, WINDOW_X + 0.30, 1.8, -9.15);
      box(g, "winBarMR", "#6b5844", 2.5, 0.06, 0.04, WINDOW_X + 0.30, 1.8, -9.15);
      // the wall clock: the last hour of day 7, hands creeping as a pure f(f)
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), lam("clockRimMR", () => ({ color: "#4c3a26" })));
      rim.rotation.x = Math.PI / 2; rim.position.set(WINDOW_X + 1.95, 2.45, -9.26); g.add(rim);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.18, 1.1), fog: false }));
      face.position.set(WINDOW_X + 1.95, 2.45, -9.22); face.layers.set(NOINK); g.add(face);
      const handM = lam("clockHandMR", () => ({ color: "#23242c" }));
      this.hourHand = new THREE.Group(); this.hourHand.position.set(WINDOW_X + 1.95, 2.45, -9.20); g.add(this.hourHand);
      const hhGeo = new THREE.BoxGeometry(0.04, 0.2, 0.012); hhGeo.translate(0, 0.08, 0);
      this.hourHand.add(new THREE.Mesh(hhGeo, handM));
      this.minuteHand = new THREE.Group(); this.minuteHand.position.set(WINDOW_X + 1.95, 2.45, -9.19); g.add(this.minuteHand);
      const mhGeo = new THREE.BoxGeometry(0.03, 0.28, 0.012); mhGeo.translate(0, 0.12, 0);
      this.minuteHand.add(new THREE.Mesh(mhGeo, handM));
      box(g, "winTableMR", "#8a6a4a", 0.7, 0.55, 0.5, WINDOW_X + 0.1, 0.275, -6.9);
      box(g, "bookMR", "#7a4a6b", 0.3, 0.05, 0.22, WINDOW_X + 0.1, 0.58, -6.9);
    }
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 160); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 380; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => { untone(h, su["c" + i].value); });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- the S11 wall clock: ~17:35, creeping ----
    this.minuteHand.rotation.z = -(5.85 + f * 0.00035);
    this.hourHand.rotation.z = -(2.93 + f * 0.00003);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stageMindread(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
