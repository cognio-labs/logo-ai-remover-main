import { clearAdminSession } from "@/lib/server/admin-auth";

export async function POST() {
  const response = Response.json({ ok: true });
  clearAdminSession(response);
  return response;
}
