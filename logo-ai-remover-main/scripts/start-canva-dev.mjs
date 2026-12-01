import { spawn } from "node:child_process";
import { mkdtempSync, rmdirSync, unlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (!process.argv.includes("--confirm-included-allowance")) {
  console.error("Confirm that one Canva job is covered by included allowance before enabling it.");
  process.exit(1);
}

const require = createRequire(import.meta.url);
const directory = mkdtempSync(join(tmpdir(), "bellix-canva-"));
const jobPermit = join(directory, "job-used");
function cleanup() {
  try {
    unlinkSync(jobPermit);
  } catch {}
  try {
    rmdirSync(directory);
  } catch {}
}
const server = spawn(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", "5678"],
  {
    stdio: "inherit",
    env: { ...process.env, BELLIX_CANVA_JOB_PERMIT: jobPermit },
  },
);
server.on("exit", (code) => {
  cleanup();
  process.exitCode = code ?? 1;
});
server.on("error", () => {
  cleanup();
  console.error("Could not start the loopback Canva development server.");
  process.exitCode = 1;
});
