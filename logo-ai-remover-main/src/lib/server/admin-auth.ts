import * as crypto from "node:crypto";
import { createHmac, pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { NextRequest } from "next/server";

const COOKIE = "bellix_admin_session";
const MAX_AGE = 60 * 60 * 8;
const pbkdf2Async = promisify(pbkdf2);
const secret = () => process.env.ADMIN_SESSION_SECRET;
const argon2Hash = /^\$argon2id\$v=19\$m=65536,t=3,p=1\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})$/u;
type Argon2 = (
  algorithm: "argon2id",
  options: { message: Buffer; nonce: Buffer; memory: number; passes: number; parallelism: number; tagLength: number },
  callback: (error: Error | null, hash: Buffer) => void,
) => void;

function signature(value: string) {
  const key = secret();
  if (!key) throw new Error("ADMIN_SESSION_SECRET is not configured");
  return createHmac("sha256", key)
    .update(JSON.stringify([value, process.env.ADMIN_USERNAME, process.env.ADMIN_PASSWORD_HASH]))
    .digest("base64url");
}

export function isAdminAuthenticated(req: NextRequest) {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return false;
  const [expires, supplied, extra] = token.split(".");
  if (!/^\d{13}$/u.test(expires) || !supplied || extra !== undefined || Number(expires) <= Date.now()) return false;
  try {
    const expected = Buffer.from(signature(expires));
    const actual = Buffer.from(supplied);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export async function adminLoginMatches(username: string, password: string) {
  const expectedUser = process.env.ADMIN_USERNAME;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  const signingKey = secret();
  if (!expectedUser || !passwordHash || !signingKey || username.length > 256 || password.length > 1024) return false;
  const userOk = timingSafeEqual(
    createHmac("sha256", signingKey).update(username).digest(),
    createHmac("sha256", signingKey).update(expectedUser).digest(),
  );
  const argonMatch = argon2Hash.exec(passwordHash);
  if (argonMatch) {
    // The installed Node 22 type definitions predate this Node 24 API.
    const argon2 = Reflect.get(crypto, "argon2") as Argon2 | undefined;
    if (typeof argon2 !== "function") throw new Error("Argon2id admin login requires Node.js 24.7 or later.");
    const actual = await new Promise<Buffer>((resolve, reject) => {
      argon2("argon2id", {
        message: Buffer.from(password),
        nonce: Buffer.from(argonMatch[1], "base64"),
        memory: 65536,
        passes: 3,
        parallelism: 1,
        tagLength: 32,
      }, (error, hash) => error ? reject(error) : resolve(hash));
    });
    const passwordOk = timingSafeEqual(actual, Buffer.from(argonMatch[2], "base64"));
    return userOk && passwordOk;
  }
  // Keep existing server installations usable until their next password rotation.
  const [scheme, algorithm, iterationText, salt, expected] = passwordHash.split("$");
  const iterations = Number(iterationText);
  if (scheme !== "pbkdf2" || algorithm !== "sha256" || !Number.isInteger(iterations) || iterations < 100_000 || iterations > 1_000_000 || !salt || !expected) return false;
  const actualPassword = await pbkdf2Async(password, Buffer.from(salt, "base64url"), iterations, 32, "sha256") as Buffer;
  let expectedPassword: Buffer;
  try { expectedPassword = Buffer.from(expected, "base64url"); } catch { return false; }
  return userOk && expectedPassword.length === actualPassword.length && timingSafeEqual(actualPassword, expectedPassword);
}

export function setAdminSession(response: Response) {
  const expires = String(Date.now() + MAX_AGE * 1000);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `${COOKIE}=${expires}.${signature(expires)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Strict${secure}`);
}

export function clearAdminSession(response: Response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict${secure}`);
}
