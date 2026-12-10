import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/supabase-admin";
export async function POST(request: NextRequest) {
  const session = await getSessionUser(request);
  if (!session) return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("sb-access-token", session.token, {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
  return response;
}
