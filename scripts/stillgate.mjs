// PREFLIGHT GATE for cartoon-3D productions (added 2026-11-30 with the
// quality upgrade). Renders one still per given frame THROUGH THE REAL
// renderMedia path (a 5-frame window per still, middle frame kept),
// mechanically flags broken scenes (blank / near-black / blown / uniform
// frames — the warmup defect, a failed world build, an empty camera), and
// tiles the stills into ONE contact sheet for the mandatory per-shot
// visual check. Run this BEFORE any full GitHub render; a FAIL here costs
// a minute, a FAIL discovered after a 40-minute render costs the run.
//
// Why not renderStill: proven 2026-11-30 on WheelIso720 — a single-shot
// still can catch the R3F canvas before its first real draw (kit/font
// mount late), producing an empty sky+ground frame for EVERY requested
// frame while the same composition renders perfectly via renderMedia.
// A gate must exercise the production path, not a shortcut around it.
//
// usage: COMP_ID=<id> CHROME_PATH=<chrome> REMOTION_TMP=<dir> GL_MODE=swangle \
//        node scripts/stillgate.mjs <frame1,frame2,...> [scale]
// output: preflight/<COMP_ID>/f<frame>.png + preflight/<COMP_ID>/sheet.png
// exit code: 0 = PASS, 1 = at least one frame flagged.
import fs from "node:fs";
if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.TMPDIR = process.env.REMOTION_TMP;
}
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import path from "node:path";

const frames = (process.argv[2] || "").split(",").map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
const scale = Number(process.argv[3] || 1);
if (!frames.length) { console.error("no frames given"); process.exit(2); }
const compId = process.env.COMP_ID || "IsoView1080";
const browserExecutable = process.env.CHROME_PATH;
const chromiumOptions = { gl: process.env.GL_MODE || "swangle" };
const outDir = path.resolve("preflight", compId);
fs.mkdirSync(outDir, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.tsx"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: compId, browserExecutable, chromiumOptions });

const stats = (png) => {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", png, "-vf", "scale=90:160,format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 });
  let sum = 0; for (const b of raw) sum += b;
  const mean = sum / raw.length;
  let sq = 0; for (const b of raw) sq += (b - mean) * (b - mean);
  return { mean, std: Math.sqrt(sq / raw.length) };
};

let fail = 0;
const files = [];
for (const f of frames) {
  const lo = Math.max(0, f - 2), hi = f + 2;
  const tmpMp4 = path.join(outDir, `win${f}.mp4`);
  await renderMedia({
    composition, serveUrl, codec: "h264", outputLocation: tmpMp4,
    frameRange: [lo, hi], scale, browserExecutable, chromiumOptions,
    concurrency: 1, timeoutInMilliseconds: 240000,
  });
  const out = path.join(outDir, `f${f}.png`);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", tmpMp4, "-vf", `select=eq(n\\,${f - lo})`, "-frames:v", "1", out]);
  fs.rmSync(tmpMp4, { force: true });
  const { mean, std } = stats(out);
  const flags = [];
  if (mean < 8) flags.push("NEAR-BLACK");
  if (mean > 247) flags.push("BLOWN-WHITE");
  if (std < 3) flags.push("UNIFORM/BLANK");
  if (flags.length) fail++;
  console.log(`frame ${f}: mean=${mean.toFixed(1)} std=${std.toFixed(1)} ${flags.length ? "FLAG " + flags.join(",") : "ok"}`);
  files.push(out);
}
// contact sheet: two rows max, thumbs keep the composition aspect
const [cw, chh] = [composition.width, composition.height];
const tw = 270, th = Math.round((270 * chh) / cw);
const per = Math.ceil(files.length / 2);
const args = ["-y", "-v", "error"];
for (const f of files) args.push("-i", f);
const scaled = files.map((_, i) => `[${i}:v]scale=${tw}:${th}[s${i}]`).join(";");
const rowA = files.slice(0, per).map((_, i) => `[s${i}]`).join("");
const rowB = files.slice(per).map((_, i) => `[s${i + per}]`).join("");
let fc = scaled + ";";
if (files.length === 1) fc += "[s0]copy[sheet]";
else if (!rowB) fc += `${rowA}hstack=inputs=${per}[sheet]`;
else fc += `${rowA}hstack=inputs=${per}[ra];${rowB}hstack=inputs=${files.length - per}[rb];[ra][rb]vstack=inputs=2[sheet]`;
args.push("-filter_complex", fc, "-map", "[sheet]", path.join(outDir, "sheet.png"));
execFileSync("ffmpeg", args, { stdio: "inherit" });
console.log(`sheet: ${path.join(outDir, "sheet.png")}`);
console.log(fail ? `STILLGATE FAIL — ${fail}/${frames.length} frames flagged` : `STILLGATE PASS — ${frames.length} frames`);
process.exit(fail ? 1 : 0);
