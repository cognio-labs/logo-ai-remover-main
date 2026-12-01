/**
 * AES-256-GCM encrypted token store for Canva OAuth tokens.
 * Tokens are written to .canva-dev/tokens.enc.json (gitignored).
 * Dev-only: never used in production.
 */

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export interface CanvaTokens {
  accessToken: string;
  refreshToken: string;
  /** Unix timestamp in ms when the access token expires */
  expiresAt: number;
  scope: string;
  tokenType: string;
}

interface EncryptedFile {
  iv: string;
  authTag: string;
  ciphertext: string;
}

const TOKEN_DIR = path.join(process.cwd(), ".canva-dev");
const TOKEN_FILE = path.join(TOKEN_DIR, "tokens.enc.json");
const ALGO = "aes-256-gcm";

/** Module-level write lock to prevent concurrent refresh race conditions */
let writeLock = false;

function deriveKey(encryptionKey: string): Buffer {
  return Buffer.from(encryptionKey, "hex");
}

function encrypt(plaintext: string, encryptionKey: string): EncryptedFile {
  const key = deriveKey(encryptionKey);
  const iv = randomBytes(12); // 12-byte IV for GCM
  const cipher = createCipheriv(ALGO, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString("hex"),
    authTag: authTag.toString("hex"),
    ciphertext: encrypted.toString("hex"),
  };
}

function decrypt(data: EncryptedFile, encryptionKey: string): string {
  const key = deriveKey(encryptionKey);
  const iv = Buffer.from(data.iv, "hex");
  const authTag = Buffer.from(data.authTag, "hex");
  const ciphertext = Buffer.from(data.ciphertext, "hex");

  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString(
    "utf8",
  );
}

/** Read tokens from disk. Returns null if no tokens are stored or if read fails. */
export async function readTokens(
  encryptionKey: string,
): Promise<CanvaTokens | null> {
  try {
    const raw = await fs.readFile(TOKEN_FILE, "utf8");
    const data: EncryptedFile = JSON.parse(raw);
    const plaintext = decrypt(data, encryptionKey);
    return JSON.parse(plaintext) as CanvaTokens;
  } catch {
    return null;
  }
}

/** Write tokens to disk using AES-256-GCM encryption. */
export async function writeTokens(
  tokens: CanvaTokens,
  encryptionKey: string,
): Promise<void> {
  // Simple mutex: wait up to 5 s for the lock
  let waited = 0;
  while (writeLock && waited < 5000) {
    await new Promise((r) => setTimeout(r, 50));
    waited += 50;
  }

  writeLock = true;
  try {
    await fs.mkdir(TOKEN_DIR, { recursive: true });
    const plaintext = JSON.stringify(tokens);
    const encrypted = encrypt(plaintext, encryptionKey);
    await fs.writeFile(TOKEN_FILE, JSON.stringify(encrypted, null, 2), "utf8");
  } finally {
    writeLock = false;
  }
}

/** Remove stored tokens (e.g. on disconnect/revoke). */
export async function clearTokens(): Promise<void> {
  try {
    await fs.unlink(TOKEN_FILE);
  } catch {
    // Already deleted — no-op
  }
}
