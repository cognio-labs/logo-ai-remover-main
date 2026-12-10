import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { CreditIdentity } from "@/lib/server/credit-identity";

export interface CreditStatus {
  used: number;
  bonus: number;
  base_limit: number;
  limit: number;
  remaining: number;
  resets_at: string;
  usage_date: string;
  timezone: string;
}

export interface ConsumeCreditResult extends CreditStatus {
  allowed: boolean;
}

export interface RefundCreditResult extends CreditStatus {
  refunded: boolean;
}

const UNLIMITED_LIMIT = 999_999;

export function getDailyLimitTimezone(): string {
  const configured = (process.env.DAILY_LIMIT_TZ || "Asia/Kolkata").trim() || "Asia/Kolkata";
  try {
    Intl.DateTimeFormat(undefined, { timeZone: configured });
    return configured;
  } catch {
    console.warn(`[credits] Invalid DAILY_LIMIT_TZ "${configured}"; falling back to Asia/Kolkata.`);
    return "Asia/Kolkata";
  }
}

function getRefundSecret(): string {
  return (
    process.env.DAILY_CREDIT_SECRET ||
    process.env.ANONYMOUS_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "bellix-local-credits-disabled"
  );
}

const refundedTokenNonces = new Map<string, number>();

function pruneExpiredNonces() {
  const now = Date.now();
  if (refundedTokenNonces.size < 500) return;
  for (const [nonce, exp] of refundedTokenNonces.entries()) {
    if (exp <= now) refundedTokenNonces.delete(nonce);
  }
}

export function createRefundToken(
  identity: CreditIdentity,
  usageDate: string,
  amount: number,
): string {
  const payload = {
    nonce: randomUUID(),
    uid: identity.userId,
    anon: identity.anonKey,
    date: usageDate,
    amount,
    exp: Date.now() + 15 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", getRefundSecret())
    .update(`refund:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAndConsumeRefundToken(
  token: string,
  identity: CreditIdentity,
): { usageDate: string; amount: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = Buffer.from(
    createHmac("sha256", getRefundSecret()).update(`refund:${encoded}`).digest("base64url"),
  );
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      nonce: string;
      uid: string | null;
      anon: string | null;
      date: string;
      amount: number;
      exp: number;
    };
    if (!parsed.nonce || parsed.exp <= Date.now()) return null;
    if (parsed.uid !== identity.userId || parsed.anon !== identity.anonKey) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/u.test(parsed.date)) return null;
    if (!Number.isInteger(parsed.amount) || parsed.amount < 1 || parsed.amount > 20) return null;
    pruneExpiredNonces();
    if (refundedTokenNonces.has(parsed.nonce)) return null;
    refundedTokenNonces.set(parsed.nonce, parsed.exp);
    return { usageDate: parsed.date, amount: parsed.amount };
  } catch {
    return null;
  }
}

function unlimitedCreditStatus(overrideDate?: string | null): CreditStatus {
  const tz = getDailyLimitTimezone();
  const usageDate = overrideDate || new Date().toLocaleDateString("en-CA", { timeZone: tz });
  const resetsAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  return {
    used: 0,
    bonus: 0,
    base_limit: UNLIMITED_LIMIT,
    limit: UNLIMITED_LIMIT,
    remaining: UNLIMITED_LIMIT,
    resets_at: resetsAt,
    usage_date: usageDate,
    timezone: tz,
  };
}

/**
 * Credits are currently disabled so tools do not depend on Supabase `credit_usage` RPCs.
 */
export async function getCreditStatus(
  _identity: CreditIdentity,
  overrideDate?: string | null,
): Promise<CreditStatus> {
  return unlimitedCreditStatus(overrideDate);
}

export async function consumeCredit(
  _identity: CreditIdentity,
  _amount = 1,
  overrideDate?: string | null,
): Promise<ConsumeCreditResult> {
  return {
    ...unlimitedCreditStatus(overrideDate),
    allowed: true,
  };
}

export async function refundCredit(
  _identity: CreditIdentity,
  _amount = 1,
  usageDate?: string | null,
): Promise<RefundCreditResult> {
  return {
    ...unlimitedCreditStatus(usageDate),
    refunded: true,
  };
}
