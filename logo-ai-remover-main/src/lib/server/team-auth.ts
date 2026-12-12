import { getSessionUser, serviceClient } from "@/lib/server/supabase-admin";

export type TeamRole = "owner" | "admin" | "editor" | "viewer";
const rank: Record<TeamRole, number> = { viewer: 0, editor: 1, admin: 2, owner: 3 };

export async function requireTeamRole(request: Request, minimum: TeamRole = "viewer") {
  const session = await getSessionUser(request);
  if (!session) return { error: "Sign in required.", status: 401 as const };

  const db = serviceClient();
  const sessionEmail = session.user.email?.trim().toLowerCase();
  if (!sessionEmail)
    return { error: "Account email is required for team access.", status: 403 as const };

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("status,email")
    .eq("id", session.user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Could not read public.profiles: ${profileError.message}`);
  if (!profile)
    return { error: "Profile is missing. Complete sign-in setup first.", status: 403 as const };
  if (profile.status === "blocked")
    return { error: "This Bellix account is blocked.", status: 403 as const };

  if (profile.email?.toLowerCase() === process.env.ADMIN_NOTIFY_EMAIL?.trim().toLowerCase()) {
    const { error } = await db.from("team_members").upsert(
      {
        email: profile.email.toLowerCase(),
        user_id: session.user.id,
        role: "owner",
        status: "active",
      },
      { onConflict: "email" },
    );
    if (error)
      throw new Error(`Could not bootstrap owner in public.team_members: ${error.message}`);
  }

  const { data: member, error } = await db
    .from("team_members")
    .select("id,email,user_id,role,status")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw new Error(`Could not read public.team_members: ${error.message}`);
  if (!member) return { error: "This account is not on the Bellix team.", status: 403 as const };

  if (!(member.role in rank) || rank[member.role as TeamRole] < rank[minimum]) {
    return { error: `The ${member.role} role cannot perform this action.`, status: 403 as const };
  }
  return { session, db, member };
}
