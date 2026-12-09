// Renders a short preview of every template in src/templates and builds one page that shows them all,
// to look through or publish as an artifact.
//   node scripts/template-gallery.mjs                    every template
//   node scripts/template-gallery.mjs Template-Offer     just that one (the page is rebuilt either way)
//   node scripts/template-gallery.mjs --page             only rebuild the page from the previews already there
// Writes out/templates/gallery/: index.html, video/<id>.mp4 and poster/<id>.jpg, at half size.
// Overlays are previewed over the starter's stand-in footage, the way they sit in a real video.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const catalog = JSON.parse(fs.readFileSync(path.join(root, "src/templates/catalog.json"), "utf8"));
const arg = process.argv[2];
const pageOnly = arg === "--page";
const only = pageOnly ? undefined : arg;
if (only && !catalog[only]) {
  console.error(`No template called ${only}. Ids are in src/templates/catalog.json.`);
  process.exit(1);
}

const out = path.join(root, "out/templates/gallery");
fs.mkdirSync(path.join(out, "video"), { recursive: true });
fs.mkdirSync(path.join(out, "poster"), { recursive: true });

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "inherit", "inherit"] });

if (!pageOnly) {
  // The previews use the starter's stand-in footage and sound effects.
  if (!fs.existsSync("public/starter/aroll.mp4") || !fs.existsSync("public/music/bright.wav")) run("node", ["scripts/make-starter.mjs"]);
  const browser = `--browser-executable=${root}/scripts/chrome.sh`;
  run("npx", ["remotion", "browser", "ensure", "--log=error"]);
  console.log("Bundling…");
  run("npx", ["remotion", "bundle", "--log=error"]);

  for (const [id, t] of Object.entries(catalog)) {
    if (only && only !== id) continue;
    const comp = t.kind === "overlay" ? `Preview-${id}` : id;
    const video = path.join(out, "video", `${id}.mp4`);
    console.log(`→ ${id}`);
    run("npx", ["remotion", "render", "build", comp, video, "--scale=0.5", "--crf=26", browser, "--log=error", ...(t.kind === "ad" ? [] : ["--muted"])]);
    // The poster is the finished state, just before the exit (or a set moment, for the ad).
    const at = t.poster !== undefined ? ["-ss", String(t.poster)] : ["-sseof", "-0.6"];
    run("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...at, "-i", video, "-frames:v", "1", "-q:v", "4", path.join(out, "poster", `${id}.jpg`)]);
  }
}

const missing = Object.keys(catalog).filter((id) => !fs.existsSync(path.join(out, "video", `${id}.mp4`)));
if (missing.length) console.warn(`No preview yet for: ${missing.join(", ")}. Run this script without --page to render them.`);

// The page wears the same look as the videos: colors, fonts and name read from src/shared/theme.ts.
const theme = fs.readFileSync(path.join(root, "src/shared/theme.ts"), "utf8");
const color = (key, fallback) => theme.match(new RegExp(`\\b${key}: "(#[0-9A-Fa-f]{3,8})"`))?.[1] ?? fallback;
const require = createRequire(import.meta.url);
const family = (mod) => {
  try {
    return require(`@remotion/google-fonts/${mod}`).getInfo().fontFamily;
  } catch {
    return mod.replace(/([a-z])([A-Z])/g, "$1 $2");
  }
};
const [headMod = "Inter", monoMod = "RobotoMono"] = [...theme.matchAll(/^import .*"@remotion\/google-fonts\/(\w+)"/gm)].map((m) => m[1]);
const [headWeights = ["700"], monoWeights = ["500"]] = [...theme.matchAll(/weights: \[([^\]]*)\]/g)].map((m) => [...m[1].matchAll(/"(\d+)"/g)].map((w) => w[1]));
const head = family(headMod);
const mono = family(monoMod);
const fontParam = (name, weights) => `family=${encodeURIComponent(name).replace(/%20/g, "+")}:wght@${[...weights].sort((a, b) => a - b).join(";")}`;
const fontsUrl = `https://fonts.googleapis.com/css2?${fontParam(head, headWeights)}&${fontParam(mono, monoWeights)}&display=swap`;
const themeCss = `:root{--bg:${color("bg", "#111111")};--text:${color("text", "#FFFFFF")};--accent:${color("accent", "#FF5A36")};--accent-light:${color("accentLight", "#FF9C85")};--highlight:${color("highlight", "#FFD23F")};--card:${color("card", "#1C1C1C")};--raised:${color("cardRaised", "#262626")};--line:${color("line", "#333333")};--muted:${color("muted", "#9A9A9A")};--font:"${head}";--mono:"${mono}"}`;

const page = fs.readFileSync(path.join(root, "scripts/template-gallery.html"), "utf8");
const data = JSON.stringify(catalog).replace(/</g, "\\u003c");
fs.writeFileSync(
  path.join(out, "index.html"),
  page
    .replace("__THEME_CSS__", () => themeCss)
    .replace("__FONTS_URL__", () => fontsUrl.replace(/&/g, "&amp;"))
    .replace("__CATALOG__", () => data),
);
console.log(`Done. Open ${path.relative(root, path.join(out, "index.html"))}`);
