import { NextRequest, NextResponse } from "next/server";
import { requireTeamRole } from "@/lib/server/team-auth";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const auth = await requireTeamRole(request);
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { data, error } = await auth.db
      .from("team_members")
      .select("id,email,user_id,role,status,created_at,updated_at")
      .neq("status", "removed")
      .order("created_at", { ascending: true });
    if (error) throw new Error(`Could not load team_members: ${error.message}`);
    const { data: settings } = await auth.db
      .from("admin_notification_settings")
      .select("signup_alerts,login_alerts,item_alerts")
      .eq("id", 1)
      .maybeSingle();
    return NextResponse.json({ members: data, settings, role: auth.member.role });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not load team." },
      { status: 503 },
    );
  }
}
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const auth = await requireTeamRole(request, "admin");
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
    let email = String(body.email || "")
      .trim()
      .toLowerCase();
    let role = String(body.role || "");
    if (body.action === "resend") {
      const { data, error } = await auth.db
        .from("team_members")
        .select("email,role,status")
        .eq("id", body.id)
        .maybeSingle();
      if (error) throw new Error(`Could not read team_members: ${error.message}`);
      if (!data || data.status === "removed")
        return NextResponse.json(
          { error: "This invitation is no longer active." },
          { status: 404 },
        );
      email = data.email;
      role = data.role;
    } else {
      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) ||
        !["admin", "editor", "viewer"].includes(role)
      )
        return NextResponse.json(
          { error: "Enter a valid email and choose admin, editor, or viewer." },
          { status: 400 },
        );
      const { error } = await auth.db.from("team_members").upsert(
        {
          email,
          role,
          status: "invited",
          user_id: null,
          invited_by: auth.session.user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "email" },
      );
      if (error) throw new Error(`Could not add team_members: ${error.message}`);
    }
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.NOTIFY_FROM;
    if (apiKey && from) {
      const origin = new URL(request.url).origin;
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: email,
          subject: "You’re invited to the Bellix team",
          html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:2px solid #101812;border-radius:14px;background:#f8f7f0"><h1>You’re invited to Bellix</h1><p>You have been invited as a <b>${role}</b>.</p><p>Sign in with Google using this email to access the team workspace.</p><a href="${origin}/signup" style="display:inline-block;background:#d0f471;padding:12px 18px;border:2px solid #101812;color:#101812;font-weight:bold">Continue to Bellix</a></div>`,
        }),
      });
      if (!response.ok) throw new Error(`Resend invite failed (${response.status}).`);
    }
    return NextResponse.json({
      ok: true,
      inviteEmailSent: Boolean(apiKey && from),
      warning:
        apiKey && from
          ? undefined
          : "Invitation saved. Configure RESEND_API_KEY and NOTIFY_FROM to email it.",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not add team member." },
      { status: 503 },
    );
  }
}
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const auth = await requireTeamRole(request, "admin");
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (body.action === "settings") {
      const { error } = await auth.db
        .from("admin_notification_settings")
        .update({
          signup_alerts: !!body.signup_alerts,
          login_alerts: !!body.login_alerts,
          item_alerts: !!body.item_alerts,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      if (error) throw new Error(`Could not update admin_notification_settings: ${error.message}`);
      return NextResponse.json({ ok: true });
    }
    const role = String(body.role || "");
    if (!["admin", "editor", "viewer"].includes(role))
      return NextResponse.json({ error: "Choose admin, editor, or viewer." }, { status: 400 });
    const { data: target } = await auth.db
      .from("team_members")
      .select("role")
      .eq("id", body.id)
      .maybeSingle();
    if (!target || target.role === "owner")
      return NextResponse.json({ error: "Owner access cannot be changed here." }, { status: 403 });
    const { error } = await auth.db
      .from("team_members")
      .update({ role, updated_at: new Date().toISOString() })
      .eq("id", body.id);
    if (error) throw new Error(`Could not update team_members: ${error.message}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not update team member." },
      { status: 503 },
    );
  }
}
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireTeamRole(request, "admin");
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const id = request.nextUrl.searchParams.get("id");
    const { data: target } = await auth.db
      .from("team_members")
      .select("role")
      .eq("id", id)
      .maybeSingle();
    if (!target) return NextResponse.json({ error: "Team member not found." }, { status: 404 });
    if (target.role === "owner")
      return NextResponse.json({ error: "The owner cannot be removed." }, { status: 403 });
    const { error } = await auth.db
      .from("team_members")
      .update({ status: "removed", updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error(`Could not remove team_members: ${error.message}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not remove team member." },
      { status: 503 },
    );
  }
}
