import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie, resolveCreditIdentity } from "@/lib/server/credit-identity";
import { getCreditStatus } from "@/lib/server/credits";
import { diagnoseSupabaseError } from "@/lib/server/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const identity = await resolveCreditIdentity(req, { issueGuestCookie: true });
    const status = await getCreditStatus(identity);
    const response = NextResponse.json(
      {
        used: status.used,
        bonus: status.bonus,
        base_limit: status.base_limit,
        limit: status.limit,
        remaining: status.remaining,
        resets_at: status.resets_at,
        usage_date: status.usage_date,
        timezone: status.timezone,
        is_authenticated: identity.kind === "user",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
    return attachGuestCookie(response, identity);
  } catch (error) {
    const diag = diagnoseSupabaseError(error, "credit_usage");
    console.error("[credits] GET /api/credits failed:", error);
    return NextResponse.json(
      { error: diag.safeMessage },
      { status: diag.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
