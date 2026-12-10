import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie, resolveCreditIdentity } from "@/lib/server/credit-identity";
import { consumeCredit, createRefundToken } from "@/lib/server/credits";
import { diagnoseSupabaseError } from "@/lib/server/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const rawAmount = Number((body as { amount?: unknown })?.amount ?? 1);
  const amount = Number.isInteger(rawAmount) && rawAmount >= 1 && rawAmount <= 20 ? rawAmount : 1;

  try {
    const identity = await resolveCreditIdentity(req, { issueGuestCookie: false });
    const result = await consumeCredit(identity, amount);

    if (!result.allowed) {
      const denied = NextResponse.json(
        {
          error: "daily_limit_reached",
          resets_at: result.resets_at,
          used: result.used,
          limit: result.limit,
          remaining: result.remaining,
          usage_date: result.usage_date,
        },
        { status: 429, headers: { "Cache-Control": "no-store" } },
      );
      return attachGuestCookie(denied, identity);
    }

    const refundToken = createRefundToken(identity, result.usage_date, amount);
    const ok = NextResponse.json(
      {
        allowed: true,
        used: result.used,
        bonus: result.bonus,
        base_limit: result.base_limit,
        limit: result.limit,
        remaining: result.remaining,
        resets_at: result.resets_at,
        usage_date: result.usage_date,
        timezone: result.timezone,
        refund_token: refundToken,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
    return attachGuestCookie(ok, identity);
  } catch (error) {
    const diag = diagnoseSupabaseError(error, "consume_credit");
    console.error("[credits] POST /api/credits/consume failed:", error);
    return NextResponse.json(
      { error: diag.safeMessage },
      { status: diag.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
