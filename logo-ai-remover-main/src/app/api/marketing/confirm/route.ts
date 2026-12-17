import { NextResponse } from "next/server";
import { verifyLink } from "@/lib/server/marketing/crypto";
import { noStore, rateLimited, requestMeta } from "@/lib/server/marketing/http";
import { confirmChannel } from "@/lib/server/marketing/store";

export const dynamic = "force-dynamic";

// Links in emails open a page with a button. Mail scanners fetch links automatically, so a
// GET must never change consent.
export function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const target = new URL("/subscription", request.url);
  target.searchParams.set("confirm", token);
  return NextResponse.redirect(target, { status: 303, headers: noStore });
}

export async function POST(request: Request) {
  const meta = requestMeta(request);
  if (rateLimited(`confirm:${meta.ip ?? "unknown"}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429, headers: noStore });
  }
  const body = (await request.json().catch(() => null)) as { token?: string } | null;
  const payload = verifyLink(body?.token ?? "", "confirm");
  if (!payload || payload.c === "all") {
    return NextResponse.json(
      { error: "This confirmation link is invalid or has expired." },
      { status: 400, headers: noStore },
    );
  }
  try {
    const result = await confirmChannel(payload.s, payload.c, "confirm_link", meta);
    if (!result.ok) {
      return NextResponse.json(
        { error: "This confirmation link is no longer valid." },
        { status: 400, headers: noStore },
      );
    }
    return NextResponse.json({ ok: true, channel: payload.c }, { headers: noStore });
  } catch (error) {
    console.error("[marketing] confirm failed", error);
    return NextResponse.json(
      { error: "Could not confirm right now. Please try again." },
      { status: 500, headers: noStore },
    );
  }
}
