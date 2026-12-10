import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser, serviceClient } from "@/lib/server/supabase-admin";
import { notifyAdmin } from "@/lib/server/notify-admin";
export async function POST(request: NextRequest) {
  const session = await getActiveSessionUser(request);
  if (!session)
    return NextResponse.json({ error: "Sign in required or account blocked." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  if (!name) return NextResponse.json({ error: "Item name is required." }, { status: 400 });
  const db = serviceClient();
  const { data: item, error } = await db
    .from("user_items")
    .insert({
      user_id: session.user.id,
      name,
      item_type: typeof body.type === "string" ? body.type.slice(0, 60) : "item",
      metadata: body.metadata && typeof body.metadata === "object" ? body.metadata : {},
    })
    .select("id,name,created_at")
    .single();
  if (error)
    return NextResponse.json(
      { error: `Could not create user_items: ${error.message}` },
      { status: 503 },
    );
  const [{ data: profile }, { data: settings }] = await Promise.all([
    db
      .from("profiles")
      .select("name,email,avatar_url,country_code")
      .eq("id", session.user.id)
      .maybeSingle(),
    db.from("admin_notification_settings").select("item_alerts").eq("id", 1).maybeSingle(),
  ]);
  if (settings?.item_alerts !== false)
    void notifyAdmin("item", {
      name: profile?.name || "Bellix user",
      email: profile?.email,
      avatar: profile?.avatar_url,
      countryCode: profile?.country_code,
      itemName: item.name,
    });
  await db
    .from("activity_log")
    .insert({ user_id: session.user.id, event: "item_created", metadata: { item_id: item.id } });
  return NextResponse.json({ item }, { status: 201 });
}
