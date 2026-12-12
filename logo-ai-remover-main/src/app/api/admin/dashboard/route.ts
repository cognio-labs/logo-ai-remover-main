import { NextRequest } from "next/server";
import { isAdminAuthenticated } from "@/lib/server/admin-auth";

export const dynamic = "force-dynamic";
const config = () => ({
  url: (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/u, ""),
  key: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
});
async function db(path: string, init?: RequestInit) {
  const { url, key } = config();
  if (!url || !key) throw new Error("Supabase server credentials are not configured.");
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!response.ok) throw new Error("Supabase admin query failed.");
  return response.status === 204 ? null : response.json();
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthenticated(req))
    return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  try {
    const allowlist = await db(
      "bellix_admin_allowlist?select=email,created_at&order=created_at.desc",
    );
    return Response.json({ allowlist }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json(
      {
        error:
          "Could not load admin data. Run the supplied Supabase SQL and configure server credentials.",
      },
      { status: 503 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated(req))
    return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  try {
    await db("bellix_admin_allowlist", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({ email }),
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Could not add email. Run the supplied Supabase SQL." },
      { status: 503 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated(req))
    return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  const email = new URL(req.url).searchParams.get("email")?.trim().toLowerCase() || "";
  if (!email) return Response.json({ error: "Email is required." }, { status: 400 });
  try {
    await db(`bellix_admin_allowlist?email=eq.${encodeURIComponent(email)}`, {
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Could not remove email." }, { status: 503 });
  }
}
