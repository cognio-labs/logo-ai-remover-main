import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function getSupabaseServerConfig(): { url: string; serviceKey: string } {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) environment variable.");
  }
  if (!serviceKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY environment variable.");
  }
  return { url: url.replace(/\/$/u, ""), serviceKey };
}

export function serviceClient(): SupabaseClient {
  const { url, serviceKey } = getSupabaseServerConfig();
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function extractBearerOrCookieToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader) {
    const match = /^Bearer\s+(.+)$/iu.exec(authHeader.trim());
    if (match?.[1]) return match[1].trim();
  }
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith("sb-access-token=")) {
      const value = trimmed.slice("sb-access-token=".length).trim();
      if (value) {
        try {
          return decodeURIComponent(value);
        } catch {
          return value;
        }
      }
    }
  }
  return null;
}

export async function getSessionUser(request: Request) {
  const token = extractBearerOrCookieToken(request);
  if (!token) return null;
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or Supabase API key for session verification.",
    );
  }
  const { data, error } = await createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.getUser(token);
  if (error || !data.user) return null;
  return { user: data.user, token };
}

export async function getActiveSessionUser(request: Request) {
  const session = await getSessionUser(request);
  if (!session) return null;
  const { data, error } = await serviceClient()
    .from("profiles")
    .select("status")
    .eq("id", session.user.id)
    .maybeSingle();
  if (error) throw new Error(`Could not read public.profiles: ${error.message}`);
  return !data || data.status === "blocked" ? null : session;
}

export function diagnoseSupabaseError(
  error: unknown,
  contextResource?: string,
): { safeMessage: string; code: string; status: number } {
  const raw =
    error && typeof error === "object"
      ? (error as { code?: string; message?: string; status?: number; hint?: string })
      : { message: typeof error === "string" ? error : "Unknown Supabase error" };

  const msg = String(raw.message || "");
  const code = String(raw.code || "");

  if (msg.includes("Missing NEXT_PUBLIC_SUPABASE_URL")) {
    return {
      safeMessage: "Missing NEXT_PUBLIC_SUPABASE_URL",
      code: "MISSING_ENV_URL",
      status: 503,
    };
  }
  if (msg.includes("Missing SUPABASE_SERVICE_ROLE_KEY")) {
    return {
      safeMessage: "Missing SUPABASE_SERVICE_ROLE_KEY",
      code: "MISSING_ENV_KEY",
      status: 503,
    };
  }
  if (code === "PGRST205" || code === "42P01" || /Could not find the table/i.test(msg)) {
    const tableMatch = /['"]?(?:public\.)?([a-zA-Z0-9_]+)['"]?/i.exec(msg);
    const table = contextResource || tableMatch?.[1] || "required";
    return {
      safeMessage: `Table ${table} not found. Run the daily credits Supabase SQL migration.`,
      code: code || "TABLE_NOT_FOUND",
      status: 503,
    };
  }
  if (code === "PGRST202" || code === "42883" || /Could not find the function/i.test(msg)) {
    const fn = contextResource || "required RPC";
    return {
      safeMessage: `Database function ${fn} not found. Run the daily credits Supabase SQL migration.`,
      code: code || "FUNCTION_NOT_FOUND",
      status: 503,
    };
  }
  if (
    /Invalid API key|JWT|signature|401|403/i.test(msg) ||
    raw.status === 401 ||
    raw.status === 403
  ) {
    return {
      safeMessage: "Invalid SUPABASE_SERVICE_ROLE_KEY or insufficient Supabase permissions.",
      code: code || "INVALID_SERVICE_KEY",
      status: 503,
    };
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT/i.test(msg)) {
    return {
      safeMessage: "Could not connect to Supabase. Verify NEXT_PUBLIC_SUPABASE_URL and network.",
      code: "SUPABASE_UNREACHABLE",
      status: 503,
    };
  }
  return {
    safeMessage: contextResource
      ? `Supabase error on ${contextResource}: ${msg || "query failed"}`
      : msg || "Supabase query failed.",
    code: code || "SUPABASE_ERROR",
    status: 503,
  };
}
