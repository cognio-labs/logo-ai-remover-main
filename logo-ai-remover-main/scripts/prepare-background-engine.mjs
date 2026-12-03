import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = new URL("../", import.meta.url);
const assets = new URL("public/background-engine/", root);
const model = new URL("u2netp-309c8469.onnx", assets);
const checksum = "309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8";
const valid = (bytes) => bytes && createHash("sha256").update(bytes).digest("hex") === checksum;
await mkdir(assets, { recursive: true });

const local = await readFile(model).catch(() => null);
if (!valid(local)) {
  const mirror = process.env.BELLIX_U2NETP_MODEL_FILE;
  let bytes;
  if (mirror) {
    bytes = await readFile(mirror);
  } else {
    const response = await fetch(
      "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx",
      {
        signal: AbortSignal.timeout(60_000),
      },
    );
    if (!response.ok) throw new Error(`U²-NetP download failed (HTTP ${response.status}).`);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (!valid(bytes)) throw new Error("U²-NetP model checksum does not match.");
  await writeFile(model, bytes);
}

await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: { "worker-v1": "src/lib/background-worker.ts" },
  outdir: fileURLToPath(assets),
  splitting: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  conditions: ["onnxruntime-web-use-extern-wasm"],
  bundle: true,
  minify: true,
});
