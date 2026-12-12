import { argon2Sync, randomBytes } from "node:crypto";
import { emitKeypressEvents } from "node:readline";
import { readFileSync, writeFileSync } from "node:fs";

if (!process.stdin.isTTY) {
  process.stderr.write("Run this from an interactive terminal so the password is not echoed.\n");
  process.exit(1);
}

process.stdout.write("Choose admin password (input hidden): ");
emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);
process.stdin.resume();
let password = "";
process.stdin.on("keypress", (character, key) => {
  if (key?.ctrl && key.name === "c") process.exit(130);
  if (key?.name === "return" || key?.name === "enter") {
    process.stdin.setRawMode(false);
    process.stdin.pause();
    process.stdout.write("\n");
    if (password.length < 12) {
      process.stderr.write("Use at least 12 characters. No hash was created.\n");
      process.exit(1);
    }
    if (password.length > 1024) {
      process.stderr.write("Use at most 1024 characters. No hash was created.\n");
      process.exit(1);
    }
    const nonce = randomBytes(16);
    const hash = argon2Sync("argon2id", {
      message: Buffer.from(password),
      nonce,
      memory: 65536,
      passes: 3,
      parallelism: 1,
      tagLength: 32,
    });
    const encode = (bytes) => bytes.toString("base64").replace(/=+$/u, "");
    const phc = `$argon2id$v=19$m=65536,t=3,p=1$${encode(nonce)}$${encode(hash)}`;
    const escapedHash = phc.replaceAll("$", "\\$");
    password = "";
    const localUsername = process.argv[2] === "--write-local" ? process.argv[3] : undefined;
    if (localUsername) {
      if (!/^[A-Za-z0-9_.-]{1,256}$/u.test(localUsername)) {
        process.stderr.write(
          "Enter a username using letters, numbers, periods, underscores or hyphens.\n",
        );
        process.exit(1);
      }
      const path = ".env.local";
      const existing = readFileSync(path, "utf8");
      const separator = existing.includes("\r\n") ? "\r\n" : "\n";
      const lines = existing
        .split(/\r?\n/u)
        .filter(
          (line) => !/^\s*(?:export\s+)?ADMIN_(?:USERNAME|PASSWORD_HASH|PASSWORD)\s*=/u.test(line),
        );
      if (lines.at(-1) === "") lines.pop();
      lines.push(`ADMIN_USERNAME=${localUsername}`, `ADMIN_PASSWORD_HASH=${escapedHash}`, "");
      writeFileSync(path, lines.join(separator), "utf8");
      process.stdout.write("Saved Argon2id admin credentials to .env.local.\n");
      process.exit(0);
    }
    process.stdout.write(`ADMIN_PASSWORD_HASH=${escapedHash}\n`);
    process.exit(0);
  }
  if (key?.name === "backspace") {
    password = password.slice(0, -1);
    return;
  }
  if (character && !key?.ctrl && !key?.meta) {
    password += character;
  }
});
