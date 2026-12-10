import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/server/supabase-admin";
import { resolveCreditIdentity } from "@/lib/server/credit-identity";
import { getCreditStatus } from "@/lib/server/credits";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getActiveSessionUser(request);
  if (!session) {
    return NextResponse.json({ error: "Sign in required or account blocked." }, { status: 401 });
  }
  try {
    const identity = await resolveCreditIdentity(request);
    const status = await getCreditStatus(identity);
    return NextResponse.json(
      {
        remaining: status.remaining,
        used: status.used,
        limit: status.limit,
        resets_at: status.resets_at,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: `Could not load daily credits: ${error instanceof Error ? error.message : "unknown error"}`,
      },
      { status: 503 },
    );
  }
}
