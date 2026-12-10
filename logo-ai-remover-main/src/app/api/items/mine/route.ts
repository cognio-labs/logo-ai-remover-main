import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser, serviceClient } from "@/lib/server/supabase-admin";
export async function GET(request: NextRequest) {
  const session = await getActiveSessionUser(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required or account blocked." }, { status: 401 });
  const { data, error } = await serviceClient()
    .from("user_items")
    .select("id,name,item_type,storage_path,created_at")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false });
  if (error)
    return NextResponse.json(
      { error: `Could not load user_items: ${error.message}` },
      { status: 503 },
    );
  return NextResponse.json({ items: data });
}
