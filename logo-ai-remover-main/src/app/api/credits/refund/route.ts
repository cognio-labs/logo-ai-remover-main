import { NextRequest, NextResponse } from "next/server";
import { resolveCreditIdentity } from "@/lib/server/credit-identity";
import { refundCredit, verifyAndConsumeRefundToken } from "@/lib/server/credits";
import { diagnoseSupabaseError } from "@/lib/server/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const refundToken = typeof body?.refund_token === "string" ? body.refund_token.trim() : "";
  if (!refundToken) {
    return NextResponse.json({ error: "Missing refund_token." }, { status: 400 });
  }

  try {
    const identity = await resolveCreditIdentity(req, { issueGuestCookie: false });
    const verified = verifyAndConsumeRefundToken(refundToken, identity);
    if (!verified) {
      return NextResponse.json({ error: "Invalid or expired refund token." }, { status: 400 });
    }
    const result = await refundCredit(identity, verified.amount, verified.usageDate);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const diag = diagnoseSupabaseError(error, "refund_credit");
    console.error("[credits] POST /api/credits/refund failed:", error);
    return NextResponse.json(
      { error: diag.safeMessage },
      { status: diag.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
