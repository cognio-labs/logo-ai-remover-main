import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser, serviceClient } from "@/lib/server/supabase-admin";
import { parsePhoneNumberFromString } from "libphonenumber-js";
export async function POST(request: NextRequest) {
  const session = await getActiveSessionUser(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required or account blocked." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const code =
    typeof body?.phone_country_code === "string" ? body.phone_country_code.toUpperCase() : "";
  const parsedPhone = phone ? parsePhoneNumberFromString(phone, code) : undefined;
  if (!body?.consent || !parsedPhone?.isValid() || !/^[A-Z]{2}$/u.test(code))
    return NextResponse.json(
      { error: "Enter a valid phone number and agree to the privacy terms to continue." },
      { status: 400 },
    );
  const { error } = await serviceClient()
    .from("profiles")
    .update({
      phone,
      phone_country_code: code,
      profile_completed: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", session.user.id);
  if (error)
    return NextResponse.json(
      { error: `Could not update profiles: ${error.message}` },
      { status: 503 },
    );
  return NextResponse.json({ ok: true });
}
