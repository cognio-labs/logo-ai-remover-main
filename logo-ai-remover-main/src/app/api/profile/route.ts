import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser, serviceClient } from "@/lib/server/supabase-admin";
import { parsePhoneNumberFromString } from "libphonenumber-js";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const session = await getActiveSessionUser(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required or account blocked." }, { status: 401 });
  const { data, error } = await serviceClient()
    .from("profiles")
    .select(
      "id,email,name,avatar_url,phone,phone_country_code,country_code,profile_completed,status,created_at,last_login_at,login_count",
    )
    .eq("id", session.user.id)
    .single();
  if (error)
    return NextResponse.json(
      { error: `Could not load profiles: ${error.message}` },
      { status: 503 },
    );
  return NextResponse.json({ profile: data }, { headers: { "Cache-Control": "no-store" } });
}
export async function PATCH(request: NextRequest) {
  const session = await getActiveSessionUser(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required or account blocked." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 100) : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim().slice(0, 30) : "";
  const code =
    typeof body?.phone_country_code === "string"
      ? body.phone_country_code.toUpperCase().slice(0, 2)
      : "";
  if (!name || !parsePhoneNumberFromString(phone, code)?.isValid() || !/^[A-Z]{2}$/u.test(code))
    return NextResponse.json(
      { error: "Enter your name and a valid phone number with country code." },
      { status: 400 },
    );
  const { error } = await serviceClient()
    .from("profiles")
    .update({ name, phone, phone_country_code: code, updated_at: new Date().toISOString() })
    .eq("id", session.user.id);
  if (error)
    return NextResponse.json(
      { error: `Could not update profiles: ${error.message}` },
      { status: 503 },
    );
  return NextResponse.json({ ok: true });
}
