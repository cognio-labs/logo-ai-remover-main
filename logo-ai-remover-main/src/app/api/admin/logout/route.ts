import type { NextRequest } from "next/server";
import { clearAdminSession } from "@/lib/server/admin-auth";

export async function POST(req: NextRequest) {
  const response = Response.json({ ok: true });
  clearAdminSession(response, req);
  return response;
}
