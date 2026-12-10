import { NextRequest, NextResponse } from "next/server";
import { requireTeamRole } from "@/lib/server/team-auth";
export async function GET(request: NextRequest) {
  try {
    const auth = await requireTeamRole(request);
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "User ID is required." }, { status: 400 });
    const [{ data: profile, error }, { data: activity }, { count: itemCount }] = await Promise.all([
      auth.db.from("profiles").select("*").eq("id", id).single(),
      auth.db
        .from("activity_log")
        .select("id,event,country_code,metadata,created_at")
        .eq("user_id", id)
        .order("created_at", { ascending: false })
        .limit(25),
      auth.db.from("user_items").select("id", { count: "exact", head: true }).eq("user_id", id),
    ]);
    if (error) throw new Error(`Could not load profiles: ${error.message}`);
    return NextResponse.json({ profile, activity: activity || [], itemCount: itemCount || 0 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not load user details." },
      { status: 503 },
    );
  }
}
