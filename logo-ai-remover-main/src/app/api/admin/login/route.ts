import { NextRequest } from "next/server";
import { adminLoginMatches, setAdminSession } from "@/lib/server/admin-auth";

export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin)
    return Response.json({ error: "Invalid origin." }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.username !== "string" || typeof body.password !== "string") {
    return Response.json({ error: "Enter your admin username and password." }, { status: 400 });
  }
  let matches: boolean;
  try {
    matches = await adminLoginMatches(body.username, body.password);
  } catch {
    return Response.json({ error: "Admin sign-in is temporarily unavailable." }, { status: 503 });
  }
  if (!matches) {
    return Response.json({ error: "Username or password is incorrect." }, { status: 401 });
  }
  const response = Response.json(
    { authenticated: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  try {
    setAdminSession(response, req);
  } catch {
    return Response.json({ error: "Admin session secret is not configured." }, { status: 503 });
  }
  return response;
}
