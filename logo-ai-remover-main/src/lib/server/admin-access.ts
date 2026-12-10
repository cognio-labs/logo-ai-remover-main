import type { NextRequest } from "next/server";
import { isAdminAuthenticated } from "@/lib/server/admin-auth";
import { diagnoseSupabaseError, getSessionUser, serviceClient } from "@/lib/server/supabase-admin";

export type AdminAccessResult =
  | {
      ok: true;
      mode: "allowlist" | "private-session";
      email: string | null;
      userId: string | null;
    }
  | {
      ok: false;
      status: 401 | 403 | 503;
      error: string;
    };

/**
 * Server-side authorization for every /api/admin/* route.
 * 1. If a Supabase user session is present (Bearer or sb-access-token cookie),
 *    the user's email MUST exist in `public.admin_users`. Non-admin users get 403.
 * 2. Otherwise, falls back to the signed private admin cookie (`bellix_admin_session`),
 *    or returns 401 if not signed in.
 */
export async function requireAdminAccess(req: NextRequest): Promise<AdminAccessResult> {
  let session: Awaited<ReturnType<typeof getSessionUser>> = null;
  try {
    session = await getSessionUser(req);
  } catch (err) {
    // If there is no Supabase token, getSessionUser returns null; if there IS a token and config fails:
    const diag = diagnoseSupabaseError(err, "auth session");
    console.error("[admin] Supabase session check error:", err);
    if (!isAdminAuthenticated(req)) {
      return { ok: false, status: 503, error: diag.safeMessage };
    }
  }

  if (session) {
    const email = session.user.email?.trim().toLowerCase();
    if (!email) {
      return {
        ok: false,
        status: 403,
        error: "Forbidden: signed-in account has no verified email for admin_users verification.",
      };
    }
    try {
      const db = serviceClient();
      const { data, error } = await db
        .from("admin_users")
        .select("email")
        .eq("email", email)
        .maybeSingle();

      if (error) {
        const diag = diagnoseSupabaseError(error, "admin_users");
        console.error("[admin] admin_users lookup failed:", error);
        return { ok: false, status: 503, error: diag.safeMessage };
      }

      if (!data) {
        return {
          ok: false,
          status: 403,
          error: "Forbidden: your account email is not on the admin_users allowlist.",
        };
      }

      return {
        ok: true,
        mode: "allowlist",
        email,
        userId: session.user.id,
      };
    } catch (err) {
      const diag = diagnoseSupabaseError(err, "admin_users");
      console.error("[admin] admin_users check error:", err);
      return { ok: false, status: 503, error: diag.safeMessage };
    }
  }

  if (isAdminAuthenticated(req)) {
    return {
      ok: true,
      mode: "private-session",
      email: process.env.ADMIN_NOTIFY_EMAIL?.trim().toLowerCase() || null,
      userId: null,
    };
  }

  return { ok: false, status: 401, error: "Admin sign-in required." };
}
