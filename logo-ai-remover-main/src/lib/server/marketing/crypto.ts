import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { tokenSecret, type Channel } from "./config";

export type LinkAction = "confirm" | "unsubscribe";
type TokenChannel = Channel | "all";
type Payload = { s: string; c: TokenChannel; a: LinkAction; e: number };

const TTL: Record<LinkAction, number> = {
  confirm: 7 * 24 * 60 * 60 * 1000,
  // Unsubscribe links in sent messages must keep working long after they are sent.
  unsubscribe: 400 * 24 * 60 * 60 * 1000,
};

function mac(data: string) {
  return createHmac("sha256", tokenSecret()).update(`bellix-marketing:${data}`).digest("base64url");
}

export function signLink(
  subscriberId: string,
  channel: TokenChannel,
  action: LinkAction,
  now = Date.now(),
) {
  const body = Buffer.from(
    JSON.stringify({
      s: subscriberId,
      c: channel,
      a: action,
      e: now + TTL[action],
    } satisfies Payload),
  ).toString("base64url");
  return `${body}.${mac(body)}`;
}

export function verifyLink(token: string, action: LinkAction, now = Date.now()): Payload | null {
  if (typeof token !== "string" || token.length > 600) return null;
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;
  if (!safeEqual(sig, mac(body))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Payload;
    if (payload.a !== action || typeof payload.e !== "number" || payload.e < now) return null;
    if (!/^[0-9a-f-]{36}$/u.test(payload.s)) return null;
    if (!["email", "sms", "whatsapp", "push", "all"].includes(payload.c)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function safeEqual(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y) && a.length === b.length;
}

// Keyed hashes: provable for an identifier we are given, but not reversible from a leaked table.
export function identifierHash(identifier: string) {
  return createHmac("sha256", tokenSecret())
    .update(`id:${identifier.trim().toLowerCase()}`)
    .digest("hex");
}

export function ipHash(ip: string | null) {
  if (!ip) return null;
  return createHmac("sha256", tokenSecret()).update(`ip:${ip}`).digest("hex");
}

export function hmacHex(
  algorithm: "sha1" | "sha256",
  key: string,
  data: string | Buffer,
  encoding: "hex" | "base64" = "hex",
) {
  return createHmac(algorithm, key).update(data).digest(encoding);
}
