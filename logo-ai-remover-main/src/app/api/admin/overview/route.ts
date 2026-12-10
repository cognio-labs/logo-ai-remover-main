import { NextRequest, NextResponse } from "next/server";
import { requireTeamRole } from "@/lib/server/team-auth";
export async function GET(request: NextRequest) {
  try {
    const auth = await requireTeamRole(request);
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { data, error } = await auth.db
      .from("bellix_admin_settings")
      .select(
        "daily_limit,image_watermark_daily_limit,video_daily_limit,total_daily_limit,reset_timezone",
      )
      .eq("id", 1)
      .maybeSingle();
    if (error) throw new Error(`Could not load public.bellix_admin_settings: ${error.message}`);
    return NextResponse.json({ credits: data, role: auth.member.role });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not load admin overview." },
      { status: 503 },
    );
  }
}
