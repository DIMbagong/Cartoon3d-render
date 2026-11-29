// Character definitions: the bridge engine's outfits re-exported, plus the
// named casts of the recent videos (phone45's pejuang, blackout's PLN officer,
// mother, neighbour and strangers) as reusable Outfit + Who records. A "Who"
// is the {o, okey, seed} triple every video's cast.ts stages with.
import { KID, MASCOT, OFFICER, Outfit, PARENT, RIFLEMAN, SKINS, kappa, townsfolk } from "../videos/bridge/toon";

export type Who = { o: Outfit; okey: string; seed: number };

export { MASCOT, OFFICER, KID, PARENT, RIFLEMAN, SKINS, soldier, townsfolk, kappa } from "../videos/bridge/toon";
export type { Outfit, FrontOpts, SideOpts, Expr } from "../videos/bridge/toon";

// ---- 1945 (phone45): the freedom fighter in a red cap ----
export const pejuang45 = (v = 0): Outfit => ({
  jacket: "#6e5a33", pants: "#47402f", boots: "#3a2e20", hat: "cap", cap: "#8c2f28",
  buttons: "#d9c9a0", skin: SKINS[v % 4],
});
export const PEJUANG45: Outfit = pejuang45(1);
export const PEJUANG45_WHO: Who = { o: PEJUANG45, okey: "pejuang", seed: 7 };
/** the proclamation reader: stout, dark cap */
export const READER45: Outfit = {
  jacket: "#3f4a3a", pants: "#333026", boots: "#2e2620", hat: "cap", cap: "#2e2a24", buttons: "#c9b98a", skin: SKINS[2], build: "stout",
};
export const READER45_WHO: Who = { o: READER45, okey: "reader", seed: 21 };

// ---- blackout: the kampung cast ----
/** the PLN officer: orange jacket, blue cap */
export const PETUGAS_PLN: Outfit = {
  jacket: "#c96a1e", pants: "#3c3a44", boots: "#2a2622", hat: "cap", cap: "#274b8f", buttons: "#f2e3b3", skin: SKINS[2],
};
export const PETUGAS_PLN_WHO: Who = { o: PETUGAS_PLN, okey: "petugas", seed: 21 };
/** the mother with the baby's milk: plum dress tones, bonnet */
export const IBU: Outfit = {
  jacket: "#7a4a6e", pants: "#4c3550", boots: "#33262e", hat: "bonnet", cap: "#a8769a", buttons: "#e8d9a0", skin: SKINS[1],
};
export const IBU_WHO: Who = { o: IBU, okey: "ibu", seed: 12 };
/** the neighbour who comes to charge his phone (townsfolk variant 2) */
export const TETANGGA: Outfit = townsfolk(2);
export const TETANGGA_WHO: Who = { o: TETANGGA, okey: "tetangga", seed: 7 };
/** the strangers in the dark: near-black clothes, shadow skin */
export const asingOutfit = (v = 0): Outfit => ({
  jacket: "#101016", pants: "#0c0c10", boots: "#08080a", hat: "cap", cap: "#0a0a0e", buttons: "#1c1c22", skin: "#4a3a30",
});
export const ASING: Outfit[] = [asingOutfit(0), asingOutfit(1)];
export const ASING_WHOS: Who[] = ASING.map((o, v) => ({ o, okey: `asing${v}`, seed: 31 + v }));

// ---- the engine presets as Who records (so the CAST_INDEX covers them too) ----
export const MASCOT_WHO: Who = { o: MASCOT, okey: "mascot", seed: 3 };
export const RIFLEMAN_WHO: Who = { o: RIFLEMAN, okey: "rifleman", seed: 11 };
export const OFFICER_WHO: Who = { o: OFFICER, okey: "officer", seed: 13 };
export const KID_WHO: Who = { o: KID, okey: "kid", seed: 17 };
export const PARENT_WHO: Who = { o: PARENT, okey: "parent", seed: 19 };
export const KAPPA_WHO: Who = { o: kappa(), okey: "kappa", seed: 5 };

// ---- PROFESI: uniforms and work clothes ----
/** the doctor: white coat, dark hair (no drawable stethoscope — the white reads as medis) */
export const DOKTER: Outfit = {
  jacket: "#f4f6f8", pants: "#5a6068", boots: "#3a3f45", hat: "hair", hair: "#241a14", buttons: "#b9c2cc", skin: SKINS[0],
};
export const DOKTER_WHO: Who = { o: DOKTER, okey: "dokter", seed: 41 };
/** the nurse: light blue tunic, hair tied back */
export const PERAWAT: Outfit = {
  jacket: "#9fc6e8", pants: "#e8eef4", boots: "#f4f1ea", hat: "hair", hair: "#33231a", buttons: "#e8f2fa", skin: SKINS[1],
};
export const PERAWAT_WHO: Who = { o: PERAWAT, okey: "perawat", seed: 43 };
/** the teacher: brown batik-toned jacket, gold buttons */
export const GURU: Outfit = {
  jacket: "#8a5a2e", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2a201a", buttons: "#e8c45a", skin: SKINS[2],
};
export const GURU_WHO: Who = { o: GURU, okey: "guru", seed: 47 };
/** the farmer: straw-toned cap, green-brown work shirt, sun-darkened skin */
export const PETANI: Outfit = {
  jacket: "#6a7040", pants: "#4c4230", boots: "#3a2e20", hat: "cap", cap: "#d9b96a", buttons: "#c9b98a", skin: "#8a5a3b",
};
export const PETANI_WHO: Who = { o: PETANI, okey: "petani", seed: 53 };
/** the fisherman: sea blue, dark cap, sun-darkened skin */
export const NELAYAN: Outfit = {
  jacket: "#2f5f8f", pants: "#2c3844", boots: "#22262c", hat: "cap", cap: "#1f3a5c", buttons: "#9fc6e8", skin: "#8a5a3b",
};
export const NELAYAN_WHO: Who = { o: NELAYAN, okey: "nelayan", seed: 59 };
/** the policeman: dark blue uniform, dark cap, silver buttons */
export const POLISI: Outfit = {
  jacket: "#1f3350", pants: "#1a2a42", boots: "#141a24", hat: "cap", cap: "#16283f", buttons: "#d9dde0", skin: SKINS[2],
};
export const POLISI_WHO: Who = { o: POLISI, okey: "polisi", seed: 61 };
/** the modern soldier: camo greens and a green helmet */
export const TENTARA: Outfit = {
  jacket: "#4a5a34", pants: "#42512f", boots: "#2e3620", hat: "helm", cap: "#55663c", buttons: "#77875c", skin: SKINS[3],
};
export const TENTARA_WHO: Who = { o: TENTARA, okey: "tentara", seed: 67 };
/** the firefighter: red turnout jacket, yellow helmet */
export const PEMADAM: Outfit = {
  jacket: "#c22e2e", pants: "#3a3a40", boots: "#22242a", hat: "helm", cap: "#e8b62a", buttons: "#f2e3b3", skin: SKINS[1],
};
export const PEMADAM_WHO: Who = { o: PEMADAM, okey: "pemadam", seed: 71 };
/** the chef: all white with the tall hat (the tophat renderer paints its own dark colour — see README) */
export const KOKI: Outfit = {
  jacket: "#f7f7f2", pants: "#e3e1d8", boots: "#3a3f45", hat: "tophat", buttons: "#c9ccd2", skin: SKINS[0],
};
export const KOKI_WHO: Who = { o: KOKI, okey: "koki", seed: 73 };
/** the market trader: cream apron tones over brown */
export const PEDAGANG: Outfit = {
  jacket: "#e6d7b8", pants: "#6a4a30", boots: "#4a3426", hat: "cap", cap: "#b5653f", buttons: "#8a6a42", skin: SKINS[3],
};
export const PEDAGANG_WHO: Who = { o: PEDAGANG, okey: "pedagang", seed: 79 };
/** the security guard: khaki shirt, khaki cap */
export const SATPAM: Outfit = {
  jacket: "#c2b28a", pants: "#3c4a63", boots: "#2a2622", hat: "cap", cap: "#8a7a52", buttons: "#e8dfc2", skin: SKINS[2], build: "stout",
};
export const SATPAM_WHO: Who = { o: SATPAM, okey: "satpam", seed: 83 };
/** the ojol driver: ojol green jacket and a green helmet */
export const OJOL: Outfit = {
  jacket: "#2e9e4f", pants: "#2c2f36", boots: "#22242a", hat: "helm", cap: "#35a852", buttons: "#bfe8cc", skin: SKINS[3],
};
export const OJOL_WHO: Who = { o: OJOL, okey: "ojol", seed: 89 };
/** the builder: grey work shirt, yellow safety helmet */
export const TUKANG: Outfit = {
  jacket: "#7d848c", pants: "#4a4640", boots: "#33302a", hat: "helm", cap: "#e8a91c", buttons: "#c9ccd2", skin: "#8a5a3b",
};
export const TUKANG_WHO: Who = { o: TUKANG, okey: "tukang", seed: 97 };
/** the angkot driver: casual blue, dark cap */
export const SOPIR_ANGKOT: Outfit = {
  jacket: "#3f6fb5", pants: "#333a4d", boots: "#2a2622", hat: "cap", cap: "#333a4d", buttons: "#9fc6e8", skin: SKINS[2],
};
export const SOPIR_ANGKOT_WHO: Who = { o: SOPIR_ANGKOT, okey: "sopir", seed: 101 };

// ---- WARGA: everyday kampung folk ----
/** bapak in a batik-brown shirt and a black peci */
export const BAPAK_BATIK: Outfit = {
  jacket: "#7a4a26", pants: "#33302a", boots: "#3a2e20", hat: "peci", buttons: "#e8c45a", skin: SKINS[1],
};
export const BAPAK_BATIK_WHO: Who = { o: BAPAK_BATIK, okey: "bapakbatik", seed: 103 };
/** ibu in a kebaya-coloured dress, hair in a dark bun */
export const IBU_KEBAYA: Outfit = {
  jacket: "#c25a7a", pants: "#7a3a4a", boots: "#4a2c34", hat: "hair", hair: "#1f1712", dress: "#c25a7a", buttons: "#f2d3a0", skin: SKINS[0],
};
export const IBU_KEBAYA_WHO: Who = { o: IBU_KEBAYA, okey: "ibukebaya", seed: 107 };
/** the grandfather: grey hair and moustache, stout, muted shirt */
export const KAKEK: Outfit = {
  jacket: "#5d5148", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#c9c9c9", moustache: "#c9c9c9", buttons: "#a89a86", skin: SKINS[2], build: "stout",
};
export const KAKEK_WHO: Who = { o: KAKEK, okey: "kakek", seed: 109 };
/** the grandmother: plum dress, grey hair */
export const NENEK: Outfit = {
  jacket: "#a8769a", pants: "#6a4a60", boots: "#4a3542", hat: "hair", hair: "#d8d8d8", dress: "#a8769a", buttons: "#e8d9a0", skin: SKINS[1],
};
export const NENEK_WHO: Who = { o: NENEK, okey: "nenek", seed: 113 };
/** the santri: white shirt and peci, school-age build */
export const SANTRI: Outfit = {
  jacket: "#f2f0e8", pants: "#d8d2c2", boots: "#5a4a38", hat: "peci", buttons: "#c9b98a", skin: SKINS[0], build: "kid",
};
export const SANTRI_WHO: Who = { o: SANTRI, okey: "santri", seed: 127 };
/** the ustadz: white-grey robe tones, peci, moustache */
export const USTADZ: Outfit = {
  jacket: "#e8e6df", pants: "#c9c5b8", boots: "#4a4238", hat: "peci", moustache: "#3a2e24", buttons: "#b9b2a0", skin: SKINS[1],
};
export const USTADZ_WHO: Who = { o: USTADZ, okey: "ustadz", seed: 131 };
/** the pramuka scout: khaki-brown uniform, kid build, red button accent for the neckerchief */
export const PRAMUKA: Outfit = {
  jacket: "#9a7b4f", pants: "#7a6240", boots: "#4a3426", hat: "cap", cap: "#6e5636", buttons: "#c0353a", skin: SKINS[2], build: "kid",
};
export const PRAMUKA_WHO: Who = { o: PRAMUKA, okey: "pramuka", seed: 137 };
/** the university student: almamater-blue jacket, dark hair */
export const MAHASISWA: Outfit = {
  jacket: "#2b5ea6", pants: "#2c2f36", boots: "#3a3f45", hat: "hair", hair: "#241a14", buttons: "#d9e6f5", skin: SKINS[0],
};
export const MAHASISWA_WHO: Who = { o: MAHASISWA, okey: "mahasiswa", seed: 139 };

// ---- ANAK: school kids and teens ----
/** SD pupil: white shirt, red shorts and cap */
export const SISWA_SD: Outfit = {
  jacket: "#f7f7f7", pants: "#c22e2e", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", buttons: "#c9ccd2", skin: SKINS[1], build: "kid",
};
export const SISWA_SD_WHO: Who = { o: SISWA_SD, okey: "siswasd", seed: 149 };
/** SMP pupil: white shirt, blue trousers and cap */
export const SISWA_SMP: Outfit = {
  jacket: "#f7f7f7", pants: "#2f4d8f", boots: "#2a2622", hat: "cap", cap: "#2f4d8f", buttons: "#c9ccd2", skin: SKINS[2], build: "kid",
};
export const SISWA_SMP_WHO: Who = { o: SISWA_SMP, okey: "siswasmp", seed: 151 };
/** SMA pupil: white shirt, grey trousers, adult build */
export const SISWA_SMA: Outfit = {
  jacket: "#f7f7f7", pants: "#6a6f78", boots: "#2a2622", hat: "hair", hair: "#241a14", buttons: "#c9ccd2", skin: SKINS[0],
};
export const SISWA_SMA_WHO: Who = { o: SISWA_SMA, okey: "siswasma", seed: 157 };
/** the hangout teen: hoodie tones and a dark cap */
export const ANAK_NONGKRONG: Outfit = {
  jacket: "#5a8fc2", pants: "#2c2f36", boots: "#f4f1ea", hat: "cap", cap: "#22242a", buttons: "#d9e6f5", skin: SKINS[3], build: "kid",
};
export const ANAK_NONGKRONG_WHO: Who = { o: ANAK_NONGKRONG, okey: "nongkrong", seed: 163 };

// ---- HISTORIS: tempo-dulu figures ----
/** the old-time farmer: dark earth tones, worn cap, deep skin */
export const PETANI_TEMPO: Outfit = {
  jacket: "#4f4232", pants: "#3c3226", boots: "#2e2620", hat: "cap", cap: "#5a4632", buttons: "#8a7452", skin: "#8a5a3b",
};
export const PETANI_TEMPO_WHO: Who = { o: PETANI_TEMPO, okey: "petanitempo", seed: 167 };
/** the nobleman: dark coat, tophat, gold sash, stout */
export const BANGSAWAN: Outfit = {
  jacket: "#2e2a36", pants: "#24222c", boots: "#1c1a20", hat: "tophat", sash: "#c9a227", moustache: "#2a201a", buttons: "#e8c45a", skin: SKINS[1], build: "stout",
};
export const BANGSAWAN_WHO: Who = { o: BANGSAWAN, okey: "bangsawan", seed: 173 };
/** the village watchman (hansip): deep green, dark cap */
export const PENJAGA_DESA: Outfit = {
  jacket: "#5d6a3a", pants: "#3c4030", boots: "#2a2622", hat: "cap", cap: "#3f4a2e", buttons: "#c9cfae", skin: SKINS[2],
};
export const PENJAGA_DESA_WHO: Who = { o: PENJAGA_DESA, okey: "penjaga", seed: 179 };

// ---- FANTASI: storybook figures (kappa is re-exported from the engine) ----
/** the dukun: dark coat and tophat, thin dark moustache */
export const DUKUN: Outfit = {
  jacket: "#26222c", pants: "#1e1c24", boots: "#14121a", hat: "tophat", moustache: "#1c1c22", buttons: "#8a7452", skin: SKINS[2],
};
export const DUKUN_WHO: Who = { o: DUKUN, okey: "dukun", seed: 181 };
/** the putri: bright pink dress, long dark hair */
export const PUTRI: Outfit = {
  jacket: "#e86e9a", pants: "#c25a7e", boots: "#7a3a52", hat: "hair", hair: "#3a2418", dress: "#e86e9a", buttons: "#fbe3ee", skin: SKINS[0],
};
export const PUTRI_WHO: Who = { o: PUTRI, okey: "putri", seed: 191 };

// ---- CAST_INDEX: every named character in the library, for lineups/showcases ----
export const CAST_INDEX: { name: string; who: Who }[] = [
  // engine presets
  { name: "MASCOT", who: MASCOT_WHO },
  { name: "RIFLEMAN", who: RIFLEMAN_WHO },
  { name: "OFFICER", who: OFFICER_WHO },
  { name: "KID", who: KID_WHO },
  { name: "PARENT", who: PARENT_WHO },
  { name: "KAPPA", who: KAPPA_WHO },
  // 1945 + blackout casts
  { name: "PEJUANG45", who: PEJUANG45_WHO },
  { name: "READER45", who: READER45_WHO },
  { name: "PETUGAS_PLN", who: PETUGAS_PLN_WHO },
  { name: "IBU", who: IBU_WHO },
  { name: "TETANGGA", who: TETANGGA_WHO },
  { name: "ASING_0", who: ASING_WHOS[0] },
  { name: "ASING_1", who: ASING_WHOS[1] },
  // PROFESI
  { name: "DOKTER", who: DOKTER_WHO },
  { name: "PERAWAT", who: PERAWAT_WHO },
  { name: "GURU", who: GURU_WHO },
  { name: "PETANI", who: PETANI_WHO },
  { name: "NELAYAN", who: NELAYAN_WHO },
  { name: "POLISI", who: POLISI_WHO },
  { name: "TENTARA", who: TENTARA_WHO },
  { name: "PEMADAM", who: PEMADAM_WHO },
  { name: "KOKI", who: KOKI_WHO },
  { name: "PEDAGANG", who: PEDAGANG_WHO },
  { name: "SATPAM", who: SATPAM_WHO },
  { name: "OJOL", who: OJOL_WHO },
  { name: "TUKANG", who: TUKANG_WHO },
  { name: "SOPIR_ANGKOT", who: SOPIR_ANGKOT_WHO },
  // WARGA
  { name: "BAPAK_BATIK", who: BAPAK_BATIK_WHO },
  { name: "IBU_KEBAYA", who: IBU_KEBAYA_WHO },
  { name: "KAKEK", who: KAKEK_WHO },
  { name: "NENEK", who: NENEK_WHO },
  { name: "SANTRI", who: SANTRI_WHO },
  { name: "USTADZ", who: USTADZ_WHO },
  { name: "PRAMUKA", who: PRAMUKA_WHO },
  { name: "MAHASISWA", who: MAHASISWA_WHO },
  // ANAK
  { name: "SISWA_SD", who: SISWA_SD_WHO },
  { name: "SISWA_SMP", who: SISWA_SMP_WHO },
  { name: "SISWA_SMA", who: SISWA_SMA_WHO },
  { name: "ANAK_NONGKRONG", who: ANAK_NONGKRONG_WHO },
  // HISTORIS
  { name: "PETANI_TEMPO", who: PETANI_TEMPO_WHO },
  { name: "BANGSAWAN", who: BANGSAWAN_WHO },
  { name: "PENJAGA_DESA", who: PENJAGA_DESA_WHO },
  // FANTASI
  { name: "DUKUN", who: DUKUN_WHO },
  { name: "PUTRI", who: PUTRI_WHO },
];
