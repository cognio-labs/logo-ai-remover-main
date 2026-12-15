// Builds the extension into chrome-extension/dist and, with --zip, a Web Store package.
//   node chrome-extension/scripts/build.mjs            development build (readable output)
//   node chrome-extension/scripts/build.mjs --prod     minified
//   node chrome-extension/scripts/build.mjs --prod --zip
// Tooling (esbuild, sharp, jszip) comes from the web app's node_modules; no second install.
import { createRequire } from "node:module";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const app = resolve(root, "../logo-ai-remover-main");
const require = createRequire(join(app, "package.json"));
const esbuild = require("esbuild");

const prod = process.argv.includes("--prod");
const zip = process.argv.includes("--zip");
const dist = join(root, "dist");
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

await esbuild.build({
  entryPoints: [join(root, "src/popup.js")],
  outdir: dist,
  bundle: true,
  splitting: true,
  format: "esm",
  target: "chrome116",
  minify: prod,
  sourcemap: false,
  legalComments: "linked",
  logLevel: "info",
  alias: { gwr: join(app, "src/lib/gwr-engine") },
  nodePaths: [join(app, "node_modules")],
  define: { "process.env.NODE_ENV": JSON.stringify(prod ? "production" : "development") },
});

for (const f of ["popup.html", "popup.css", "theme-init.js"]) cpSync(join(root, "src", f), join(dist, f));
cpSync(join(root, "manifest.json"), join(dist, "manifest.json"));

mkdirSync(join(dist, "brand"));
for (const f of ["bellix-logo-dark.png", "bellix-logo-white.png"])
  cpSync(join(app, "public/brand", f), join(dist, "brand", f));

// Icons are generated once from the Bellix ribbon mark and committed.
const icons = join(root, "icons");
if (!existsSync(join(icons, "icon128.png"))) {
  const sharp = require("sharp");
  mkdirSync(icons, { recursive: true });
  const src = join(app, "public/brand/bellix-ribbon-icon.png");
  for (const size of [16, 48, 128]) {
    const inner = Math.round(size * (size === 16 ? 0.94 : 0.8));
    const mark = await sharp(src).resize(inner, inner, { fit: "inside" }).png().toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: mark, gravity: "center" }])
      .png()
      .toFile(join(icons, `icon${size}.png`));
  }
}
cpSync(icons, join(dist, "icons"), { recursive: true });

// The engine and its video muxer are MIT licensed and require their notices to ship.
writeFileSync(
  join(dist, "THIRD_PARTY_NOTICES.txt"),
  [
    "Bellix Chrome extension: third-party notices",
    "",
    "== gemini-watermark-remover engine (GargantuaX, MIT) and AllenK restoration work ==",
    readFileSync(join(app, "public/gwr-engine/LICENSE.txt"), "utf8"),
    "",
    "== mediabunny ==",
    existsSync(join(app, "node_modules/mediabunny/LICENSE"))
      ? readFileSync(join(app, "node_modules/mediabunny/LICENSE"), "utf8")
      : "MPL-2.0. Source: https://github.com/Vanilagy/mediabunny",
  ].join("\n"),
);

const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    statSync(p).isDirectory() ? walk(p) : files.push(p);
  }
})(dist);
const total = files.reduce((s, f) => s + statSync(f).size, 0);
console.log(`\n${files.length} files, ${(total / 1024).toFixed(0)} KB in ${relative(process.cwd(), dist)}`);

if (zip) {
  const JSZip = require("jszip");
  const z = new JSZip();
  for (const f of files) z.file(relative(dist, f).replaceAll("\\", "/"), readFileSync(f));
  const out = join(root, "release");
  mkdirSync(out, { recursive: true });
  const name = join(out, `bellix-chrome-extension-v${manifest.version}.zip`);
  writeFileSync(name, await z.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 9 } }));
  console.log(`ZIP: ${name} (${(statSync(name).size / 1024).toFixed(0)} KB)`);
}
