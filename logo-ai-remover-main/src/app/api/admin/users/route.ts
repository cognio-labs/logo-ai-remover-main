import { NextRequest, NextResponse } from "next/server";
import { requireTeamRole } from "@/lib/server/team-auth";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const auth = await requireTeamRole(request);
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const size = Math.min(
      1000,
      Math.max(1, Number(request.nextUrl.searchParams.get("size") || 20)),
    );
    const search = request.nextUrl.searchParams.get("search")?.trim() || "";
    const filter = request.nextUrl.searchParams.get("filter") || "all";
    const sort = request.nextUrl.searchParams.get("sort") || "created_at";
    let query = auth.db
      .from("profiles")
      .select(
        "id,email,name,avatar_url,phone,country_code,status,created_at,last_login_at,login_count",
        { count: "exact" },
      );
    if (search) {
      const escaped = search.replace(/[(),]/gu, "");
      query = query.or(`name.ilike.%${escaped}%,email.ilike.%${escaped}%`);
    }
    if (filter === "india") query = query.eq("country_code", "IN");
    if (filter === "international") query = query.neq("country_code", "IN");
    if (filter === "blocked") query = query.eq("status", "blocked");
    const { data, count, error } = await query
      .order(
        ["name", "email", "last_login_at", "login_count"].includes(sort) ? sort : "created_at",
        { ascending: sort === "name" || sort === "email" },
      )
      .range((page - 1) * size, page * size - 1);
    if (error) throw new Error(`Could not load profiles: ${error.message}`);
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: process.env.DAILY_LIMIT_TZ || "Asia/Kolkata",
    });
    const ids = (data || []).map((row) => row.id);
    const [total, signup, india, active, ...usage] = await Promise.all([
      auth.db.from("profiles").select("id", { count: "exact", head: true }),
      auth.db
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("created_at", `${today}T00:00:00`),
      auth.db
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("country_code", "IN"),
      auth.db
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("last_login_at", `${today}T00:00:00`),
      ...[
        "bellix_daily_removal_usage",
        "bellix_daily_image_watermark_usage",
        "bellix_daily_video_usage",
      ].map((table) =>
        auth.db.from(table).select("user_id,used").eq("usage_day", today).in("user_id", ids),
      ),
    ]);
    const totals = new Map<string, number>();
    usage.forEach((result, index) => {
      const res = result as {
        error: { message: string } | null;
        data: { user_id: string; used: number }[] | null;
      };
      if (res.error)
        throw new Error(
          `Could not load ${["bellix_daily_removal_usage", "bellix_daily_image_watermark_usage", "bellix_daily_video_usage"][index]}: ${res.error.message}`,
        );
      for (const row of res.data || [])
        totals.set(row.user_id, (totals.get(row.user_id) || 0) + Number(row.used || 0));
    });
    const users = (data || []).map((row) => ({
      ...row,
      credits_used_today: totals.get(row.id) || 0,
    }));
    return NextResponse.json(
      {
        users,
        count: count || 0,
        page,
        size,
        stats: {
          total: total.count || 0,
          newToday: signup.count || 0,
          india: india.count || 0,
          international: Math.max(0, (total.count || 0) - (india.count || 0)),
          activeToday: active.count || 0,
        },
        role: auth.member.role,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not load users." },
      { status: 503 },
    );
  }
}
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body?.action;
    const min = action === "grant" || action === "reset" ? "editor" : "admin";
    const auth = await requireTeamRole(request, min);
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const userId = String(body.userId || "");
    if (!userId) return NextResponse.json({ error: "User ID is required." }, { status: 400 });
    if (action === "block" || action === "unblock") {
      const { error } = await auth.db
        .from("profiles")
        .update({
          status: action === "block" ? "blocked" : "active",
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
      if (error) throw new Error(`Could not update profiles: ${error.message}`);
      return NextResponse.json({ ok: true });
    }
    if (action === "reset") {
      const tz = process.env.DAILY_LIMIT_TZ || "Asia/Kolkata";
      const day = new Date().toLocaleDateString("en-CA", { timeZone: tz });
      for (const table of [
        "bellix_daily_removal_usage",
        "bellix_daily_image_watermark_usage",
        "bellix_daily_video_usage",
      ]) {
        const { error } = await auth.db
          .from(table)
          .delete()
          .eq("user_id", userId)
          .eq("usage_day", day);
        if (error) throw new Error(`Could not reset ${table}: ${error.message}`);
      }
      return NextResponse.json({ ok: true });
    }
    if (action === "grant") {
      const units = Math.max(1, Math.min(100, Number(body.units) || 1));
      const days = Math.max(1, Math.min(365, Number(body.days) || 30));
      const slug = typeof body.tool === "string" ? body.tool : "background-remover";
      const { data: tool, error: toolError } = await auth.db
        .schema("bellix")
        .from("tools")
        .select("id")
        .eq("slug", slug)
        .single();
      if (toolError) throw new Error(`Could not find bellix.tools item: ${toolError.message}`);
      const { error } = await auth.db
        .schema("bellix")
        .from("credit_grants")
        .insert({
          user_id: userId,
          tool_id: tool.id,
          source: "emergency",
          source_reference: crypto.randomUUID(),
          granted_units: units,
          starts_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + days * 86400000).toISOString(),
          limits: {},
        });
      if (error) throw new Error(`Could not grant bellix.credit_grants: ${error.message}`);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown user action." }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not update user." },
      { status: 503 },
    );
  }
}
