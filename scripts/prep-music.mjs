// Brings in your own background track: converts it to public/music/<name>.wav and evens it out to the
// same loudness as the tracks `npm run starter` makes (-20 LUFS), so a video's music volume means the
// same whichever track it plays.
//   node scripts/prep-music.mjs inbox/my-song.mp3 [name]
// Then set a video's music to { src: "music/<name>.wav", volume: 0.2 }.
// Only use music you have the rights to. For an ad that means a licensed or commercial-library track;
// a popular song can get a post muted or blocked.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const TARGET_LUFS = -20;
const [file, nameArg] = process.argv.slice(2);
if (!file || !fs.existsSync(file)) {
  console.error("Usage: node scripts/prep-music.mjs <audio or video file> [name]");
  process.exit(1);
}
const name = (nameArg || path.basename(file, path.extname(file))).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
const outDir = path.join(process.cwd(), "public", "music");
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${name}.wav`);

// Two passes: measure, then apply one fixed gain (no squashing), with a limiter only if the gain
// would push the peaks past -1 dBFS.
const { stderr } = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
const summary = stderr.slice(stderr.lastIndexOf("Summary:"));
const lufs = Number(summary.match(/I:\s*(-?[\d.]+) LUFS/)?.[1]);
const peak = Number(summary.match(/Peak:\s*(-?[\d.]+) dBFS/)?.[1]);
if (!Number.isFinite(lufs)) {
  console.error(`Couldn't measure ${file}. Is there an audio track in it?`);
  process.exit(1);
}
const gain = TARGET_LUFS - lufs;
const filters = [`volume=${gain.toFixed(2)}dB`];
if (Number.isFinite(peak) && peak + gain > -1) filters.push("alimiter=limit=0.89:level=false");
execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", file, "-vn", "-af", filters.join(","), "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", out], { stdio: "inherit" });
console.log(`public/music/${name}.wav  (was ${lufs.toFixed(1)} LUFS, now ${TARGET_LUFS})`);
console.log(`Use it with: { src: "music/${name}.wav", volume: 0.2 }`);
