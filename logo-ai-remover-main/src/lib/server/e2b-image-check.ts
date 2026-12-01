import { Sandbox } from "e2b";
import sharp from "sharp";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = `import hashlib, json, pathlib, struct
source = pathlib.Path('/tmp/bellix-input.png')
target = pathlib.Path('/tmp/bellix-output.png')
data = source.read_bytes()
if len(data) > 12 * 1024 * 1024 or data[:8] != b'\\x89PNG\\r\\n\\x1a\\n':
    raise ValueError('Invalid PNG')
width, height = struct.unpack('>II', data[16:24])
if not (1 <= width <= 4096 and 1 <= height <= 4096 and width * height <= 8000000):
    raise ValueError('Invalid dimensions')
target.write_bytes(data)
print(json.dumps({'width': width, 'height': height, 'sha256': hashlib.sha256(data).hexdigest()}))
`;

export async function checkImageInE2b(input: Buffer) {
  const start = Date.now();
  const key = process.env.E2B_API_KEY;
  if (!key || key === "YOUR_EXISTING_E2B_API_KEY") throw new Error("E2B is not configured");
  const metadata = await sharp(input, { limitInputPixels: 8_000_000 }).metadata();
  if (
    !metadata.width ||
    !metadata.height ||
    metadata.width > 4096 ||
    metadata.height > 4096 ||
    metadata.width * metadata.height > 8_000_000 ||
    !["jpeg", "png", "webp"].includes(metadata.format || "")
  ) {
    throw new Error("Unsupported image or dimensions");
  }
  const png = await sharp(input, { limitInputPixels: 8_000_000 }).rotate().png().toBuffer();
  if (png.length > 12 * 1024 * 1024) throw new Error("Converted image is too large");
  const directory = await mkdtemp(join(tmpdir(), "bellix-e2b-"));
  let sandbox: Sandbox | undefined;
  let succeeded = false;
  try {
    sandbox = await Sandbox.create({ timeoutMs: 30_000, allowInternetAccess: false, apiKey: key });
    await sandbox.files.write("/tmp/bellix-input.png", png);
    await sandbox.files.write("/tmp/bellix-check.py", SCRIPT);
    const result = await sandbox.commands.run("python3 /tmp/bellix-check.py", {
      timeoutMs: 10_000,
      requestTimeoutMs: 15_000,
    });
    if (result.exitCode !== 0) throw new Error("Sandbox validation failed");
    const report = JSON.parse(result.stdout) as { width: number; height: number; sha256: string };
    const output = Buffer.from(
      await sandbox.files.read("/tmp/bellix-output.png", { format: "bytes" }),
    );
    if (
      output.length > 12 * 1024 * 1024 ||
      report.sha256 !== createHash("sha256").update(output).digest("hex")
    ) {
      throw new Error("Sandbox output failed integrity check");
    }
    const checked = await sharp(output, { limitInputPixels: 8_000_000 }).metadata();
    if (
      checked.format !== "png" ||
      checked.width !== report.width ||
      checked.height !== report.height
    ) {
      throw new Error("Sandbox output failed image validation");
    }
    const path = join(directory, `${randomUUID()}.png`);
    await writeFile(path, output, { flag: "wx", mode: 0o600 });
    succeeded = true;
    return { output: await readFile(path), width: report.width, height: report.height };
  } finally {
    if (sandbox) await sandbox.kill().catch(() => {});
    await rm(directory, { recursive: true, force: true });
    console.info("E2B image check", { durationMs: Date.now() - start, success: succeeded });
  }
}
