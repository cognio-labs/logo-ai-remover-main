import { NextResponse } from "next/server";
import { verifyLink } from "@/lib/server/marketing/crypto";
import { noStore, requestMeta } from "@/lib/server/marketing/http";
import { unsubscribe } from "@/lib/server/marketing/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const target = new URL("/subscription", request.url);
  target.searchParams.set("unsubscribe", token);
  return NextResponse.redirect(target, { status: 303, headers: noStore });
}

// Handles both the page button (JSON) and RFC 8058 one-click unsubscribe from mail clients
// (form body "List-Unsubscribe=One-Click", token in the query string).
export async function POST(request: Request) {
  const url = new URL(request.url);
  let token = url.searchParams.get("token") ?? "";
  if (request.headers.get("content-type")?.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as { token?: string } | null;
    token = body?.token ?? token;
  }
  const payload = verifyLink(token, "unsubscribe");
  if (!payload) {
    return NextResponse.json(
      { error: "This unsubscribe link is invalid." },
      { status: 400, headers: noStore },
    );
  }
  try {
    await unsubscribe(payload.s, payload.c, "unsubscribe_link", requestMeta(request));
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    console.error("[marketing] unsubscribe failed", error);
    return NextResponse.json(
      { error: "Could not unsubscribe right now. Please try again." },
      { status: 500, headers: noStore },
    );
  }
}
