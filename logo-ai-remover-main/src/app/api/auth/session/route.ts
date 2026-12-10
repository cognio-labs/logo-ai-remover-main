import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, serviceClient } from "@/lib/server/supabase-admin";
import { notifyAdmin } from "@/lib/server/notify-admin";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUser(request);
    if (!session)
      return NextResponse.json(
        { error: "Google session expired. Please sign in again." },
        { status: 401 },
      );
    const db = serviceClient();
    const user = session.user;
    if (
      user.email &&
      user.email.toLowerCase() === process.env.ADMIN_NOTIFY_EMAIL?.trim().toLowerCase()
    ) {
      await db.from("team_members").upsert(
        {
          email: user.email.toLowerCase(),
          user_id: user.id,
          role: "owner",
          status: "active",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "email" },
      );
    }
    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select(
        "id,email,name,avatar_url,phone_country_code,country_code,status,profile_completed,login_count",
      )
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) throw new Error(`Could not read profiles: ${profileError.message}`);
    if (profile?.status === "blocked")
      return NextResponse.json(
        {
          error: "This Bellix account is temporarily blocked. Contact support@bellix.us for help.",
          blocked: true,
        },
        { status: 403 },
      );
    const isSignup = !profile || Number(profile.login_count || 0) === 0;
    const hostCountry = (
      request.headers.get("x-vercel-ip-country") ||
      request.headers.get("cf-ipcountry") ||
      ""
    ).toUpperCase();
    const countryCode = /^[A-Z]{2}$/u.test(hostCountry)
      ? hostCountry
      : profile?.phone_country_code || null;
    const now = new Date().toISOString();
    const { error: updateError } = await db.from("profiles").upsert(
      {
        id: user.id,
        email: user.email || "",
        name: profile?.name || user.user_metadata?.full_name || user.user_metadata?.name || null,
        avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.picture || null,
        country_code: countryCode,
        login_count: Number(profile?.login_count || 0) + 1,
        last_login_at: now,
        updated_at: now,
      },
      { onConflict: "id" },
    );
    if (updateError) throw new Error(`Could not update profiles: ${updateError.message}`);
    await db
      .from("activity_log")
      .insert({ user_id: user.id, event: "login", country_code: countryCode });
    if (user.email) {
      const normalizedEmail = user.email.toLowerCase();
      const { data: invite } = await db
        .from("team_members")
        .select("id")
        .eq("email", normalizedEmail)
        .eq("status", "invited")
        .maybeSingle();
      if (invite)
        await db
          .from("team_members")
          .update({ user_id: user.id, status: "active", updated_at: now })
          .eq("id", invite.id);
    }
    const { data: settings } = await db
      .from("admin_notification_settings")
      .select("signup_alerts,login_alerts")
      .eq("id", 1)
      .maybeSingle();
    if (isSignup && settings?.signup_alerts !== false)
      void notifyAdmin("signup", {
        name: profile?.name || user.user_metadata?.full_name,
        email: user.email,
        avatar: user.user_metadata?.avatar_url,
        countryCode: countryCode || undefined,
      });
    if (!isSignup && settings?.login_alerts !== false) {
      const { data: recent } = await db
        .from("activity_log")
        .select("id")
        .eq("user_id", user.id)
        .eq("event", "login")
        .gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
        .limit(2);
      if ((recent?.length || 0) <= 1)
        void notifyAdmin("login", {
          name: profile?.name || user.user_metadata?.full_name,
          email: user.email,
          avatar: user.user_metadata?.avatar_url,
          countryCode: countryCode || undefined,
        });
    }
    const response = NextResponse.json({
      ok: true,
      profileCompleted: Boolean(profile?.profile_completed),
    });
    response.cookies.set("sb-access-token", session.token, {
      httpOnly: true,
      secure: request.nextUrl.protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60,
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Authentication setup failed." },
      { status: 503 },
    );
  }
}
