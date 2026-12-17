import { NextResponse } from "next/server";
import { noStore, rateLimited, requestMeta } from "@/lib/server/marketing/http";
import { registerPush, unregisterPush } from "@/lib/server/marketing/store";
import { pushSchema } from "@/lib/server/marketing/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const meta = requestMeta(request);
  if (rateLimited(`push:${meta.ip ?? "unknown"}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429, headers: noStore });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const parsed = pushSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid subscription." }, { status: 400, headers: noStore });
  try {
    if (body?.action === "unsubscribe") await unregisterPush(parsed.data.subscriptionId);
    else await registerPush(parsed.data, meta);
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    console.error("[marketing] push registration failed", error);
    return NextResponse.json(
      { error: "Could not save notification settings." },
      { status: 500, headers: noStore },
    );
  }
}
