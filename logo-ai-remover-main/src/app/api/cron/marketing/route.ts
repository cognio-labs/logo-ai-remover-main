import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/server/marketing/crypto";
import { runScheduledCampaigns } from "@/lib/server/marketing/scheduler";
import { marketingDb } from "@/lib/server/marketing/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Invoked hourly by the "marketing-hourly" Vercel schedule (vercel.json). The route is public,
// so it requires CRON_SECRET, which Vercel sends as a Bearer token.
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET || "";
  const header = request.headers.get("authorization") ?? "";
  if (secret.length < 16 || !safeEqual(header, `Bearer ${secret}`)) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const now = new Date();
    const summary = await runScheduledCampaigns(now);
    if (now.getUTCHours() === 3) {
      const { data, error } = await marketingDb().rpc("marketing_purge_expired");
      summary.retention = error ? { error: error.message } : data;
    }
    console.log("[marketing] scheduled run", JSON.stringify(summary));
    return NextResponse.json(summary, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[marketing] scheduled run failed", error);
    return NextResponse.json({ error: "run failed" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
