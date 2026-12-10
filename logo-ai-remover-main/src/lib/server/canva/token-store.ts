/**
 * AES-256-GCM encrypted token store for Canva OAuth tokens.
 * Uses Supabase in production and a local encrypted file in development.
 */

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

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
const DB_ROW_ID = "shared";

function persistentStore() {
  if (process.env.NODE_ENV !== "production") {
    return null;
  }
  const isHosted = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
  const explicitSupabase = process.env.CANVA_USE_SUPABASE_TOKEN_STORE === "true";
  if (!isHosted && !explicitSupabase) {
    return null;
  }
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    if (canUseLocalDevFallback()) {
      return null;
    }
    throw new Error(
      "Canva token storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }
  return createClient(url, serviceKey, {
    db: { schema: "bellix" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function canUseLocalDevFallback(): boolean {
  return (
    !process.env.VERCEL &&
    !process.env.VERCEL_ENV &&
    (process.env.CANVA_BG_REMOVAL_DEV_ENABLED === "true" ||
      process.env.CANVA_BG_REMOVAL_ENABLED === "true")
  );
}

function persistentStoreError(message: string, error: { code?: string; message?: string }): Error {
  console.error(
    "[canva] Persistent token store error:",
    error.code ?? "UNKNOWN",
    error.message ?? "",
  );
  if (error.code === "PGRST106" || error.code === "PGRST205") {
    return new Error(
      `${message} Ensure the bellix.canva_oauth_tokens migration is applied and the bellix schema is exposed in Supabase.`,
    );
  }
  return new Error(message);
}

/**
 * Returns true when it is safe to fall back to the local dev token file
 * (non-Vercel local production server with CANVA_BG_REMOVAL_DEV_ENABLED=true).
 * Otherwise throws an actionable Error.
 */
function handlePersistentStoreError(
  message: string,
  error: { code?: string; message?: string },
): boolean {
  if (canUseLocalDevFallback()) {
    console.warn(
      `[canva] Persistent token store unavailable (${error.code ?? "ERROR"}); using local dev token file.`,
    );
    return true;
  }
  throw persistentStoreError(message, error);
}

/** Module-level write lock to prevent concurrent refresh race conditions */
let writeLock = false;

function deriveKey(encryptionKey: string): Buffer {
  return Buffer.from(encryptionKey, "hex");
}

function encrypt(plaintext: string, encryptionKey: string): EncryptedFile {
  const key = deriveKey(encryptionKey);
  const iv = randomBytes(12); // 12-byte IV for GCM
  const cipher = createCipheriv(ALGO, key, iv);

  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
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

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

/** Read tokens from persistent store or local encrypted dev file. */
export async function readTokens(encryptionKey: string): Promise<CanvaTokens | null> {
  const db = persistentStore();
  if (db) {
    const { data, error } = await db
      .from("canva_oauth_tokens")
      .select("encrypted_payload")
      .eq("id", DB_ROW_ID)
      .maybeSingle();
    if (error) {
      handlePersistentStoreError(
        "Could not read encrypted Canva tokens from persistent storage.",
        error,
      );
    } else {
      if (!data?.encrypted_payload) return null;
      return JSON.parse(
        decrypt(data.encrypted_payload as EncryptedFile, encryptionKey),
      ) as CanvaTokens;
    }
  }
  try {
    const raw = await fs.readFile(TOKEN_FILE, "utf8");
    const data: EncryptedFile = JSON.parse(raw);
    const plaintext = decrypt(data, encryptionKey);
    return JSON.parse(plaintext) as CanvaTokens;
  } catch {
    return null;
  }
}

/** Write tokens using AES-256-GCM encryption. */
export async function writeTokens(tokens: CanvaTokens, encryptionKey: string): Promise<void> {
  const db = persistentStore();
  if (db) {
    const { error } = await db.from("canva_oauth_tokens").upsert({
      id: DB_ROW_ID,
      encrypted_payload: encrypt(JSON.stringify(tokens), encryptionKey),
      updated_at: new Date().toISOString(),
    });
    if (error) {
      handlePersistentStoreError(
        "Could not save encrypted Canva tokens to persistent storage.",
        error,
      );
    } else {
      return;
    }
  }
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
  const db = persistentStore();
  if (db) {
    const { error } = await db.from("canva_oauth_tokens").delete().eq("id", DB_ROW_ID);
    if (error) {
      handlePersistentStoreError(
        "Could not remove encrypted Canva tokens from persistent storage.",
        error,
      );
    } else {
      return;
    }
  }
  try {
    await fs.unlink(TOKEN_FILE);
  } catch {
    // Already deleted — no-op
  }
}
