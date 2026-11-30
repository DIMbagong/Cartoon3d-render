// Quick single-still renderer for A/B quality checks.
// usage: COMP_ID=<id> CHROME_PATH=<chrome> REMOTION_TMP=<dir> GL_MODE=swangle node scripts/qstill.mjs <frame> <scale> <out.png>
import fs from "node:fs";
if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.TMPDIR = process.env.REMOTION_TMP;
}
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [frame, scale, out] = process.argv.slice(2);
const browserExecutable = process.env.CHROME_PATH;
const chromiumOptions = { gl: process.env.GL_MODE || "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.tsx"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: process.env.COMP_ID || "IsoView1080", browserExecutable, chromiumOptions });
await renderStill({ composition, serveUrl, frame: Number(frame), scale: Number(scale), output: path.resolve(out), browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 });
console.log(`STILL ${out} frame=${frame} scale=${scale}`);
