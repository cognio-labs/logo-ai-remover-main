import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { getActiveSessionUser } from "@/lib/server/supabase-admin";

/**
 * Identity resolution for daily credit enforcement:
 * - Logged-in users are identified by their Supabase `user_id` (UUID).
 * - Guests are identified by `anon_key = SHA-256(secret + client_ip + signed_httpOnly_cookie_id)`.
 *   Raw IP addresses are NEVER stored in the database or logs.
 *
 * IMPORTANT SECURITY LIMITATION:
 * Guests can still evade the guest limit by switching IPs (VPN/mobile network) or clearing cookies /
 * using incognito windows. Logged-in users (`user_id`) receive the reliable server-enforced limit.
 */

export const GUEST_COOKIE_NAME = "bellix_guest_id";
const GUEST_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export interface CreditIdentity {
  kind: "user" | "guest";
  userId: string | null;
  anonKey: string | null;
  email: string | null;
  setCookieHeader?: string;
}

function getSigningSecret(): string {
  return (
    process.env.DAILY_CREDIT_SECRET ||
    process.env.ANONYMOUS_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "bellix-local-guest-secret"
  );
}

function signGuestId(guestId: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(`bellix-guest:${guestId}`)
    .digest("base64url");
}

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  const prefix = `${name}=`;
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      const value = trimmed.slice(prefix.length).trim();
      if (!value) return null;
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

function verifySignedGuestCookie(rawToken: string | null): string | null {
  if (!rawToken) return null;
  const parts = rawToken.split(".");
  if (parts.length !== 2) return null;
  const [guestId, sig] = parts;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(guestId)) {
    return null;
  }
  try {
    const expected = Buffer.from(signGuestId(guestId));
    const actual = Buffer.from(sig);
    if (expected.length !== actual.length) return null;
    return timingSafeEqual(expected, actual) ? guestId : null;
  } catch {
    return null;
  }
}

function extractClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "127.0.0.1";
}

function shouldUseSecureCookie(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedProto) return forwardedProto === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

function buildGuestSetCookieHeader(guestId: string, request: Request): string {
  const token = `${guestId}.${signGuestId(guestId)}`;
  const secure = shouldUseSecureCookie(request) ? "; Secure" : "";
  return `${GUEST_COOKIE_NAME}=${token}; Path=/; Max-Age=${GUEST_COOKIE_MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax${secure}`;
}

export async function resolveCreditIdentity(
  request: Request,
  options: { issueGuestCookie?: boolean } = {},
): Promise<CreditIdentity> {
  // Credits are separated from Supabase auth/DB; resolve using local signed guest cookie only.
  void getActiveSessionUser;

  // 2. Guest -> SHA-256(secret + IP + signed httpOnly cookie id). Raw IP is never stored.
  const rawCookie = parseCookie(request.headers.get("cookie"), GUEST_COOKIE_NAME);
  const verifiedCookieId = verifySignedGuestCookie(rawCookie);
  const ip = extractClientIp(request);

  // If the client did not present a valid signed cookie yet:
  // - On GET /api/credits (`issueGuestCookie: true`), issue a new signed httpOnly cookie and bind to it.
  // - If a direct POST arrives without a cookie, use the IP-bound "no-cookie" bucket so stateless
  //   scripts cannot mint unlimited fresh guest IDs simply by omitting cookies.
  let cookieIdForHash = verifiedCookieId ?? "no-cookie";
  let setCookieHeader: string | undefined;

  if (!verifiedCookieId && options.issueGuestCookie) {
    const freshId = randomUUID();
    cookieIdForHash = freshId;
    setCookieHeader = buildGuestSetCookieHeader(freshId, request);
  }

  const secret = getSigningSecret();
  const anonKey = createHash("sha256")
    .update(`${secret}:${ip}:${cookieIdForHash}`)
    .digest("hex");

  return {
    kind: "guest",
    userId: null,
    anonKey,
    email: null,
    setCookieHeader,
  };
}

export function attachGuestCookie(response: Response, identity: CreditIdentity): Response {
  if (identity.setCookieHeader) {
    response.headers.append("Set-Cookie", identity.setCookieHeader);
  }
  return response;
}
