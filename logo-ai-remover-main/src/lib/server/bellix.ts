import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- loose offline stub
const dummyQuery: any = {
  select: () => dummyQuery,
  insert: () => dummyQuery,
  update: () => dummyQuery,
  delete: () => dummyQuery,
  eq: () => dummyQuery,
  neq: () => dummyQuery,
  single: async () => ({ data: null, error: null }),
  maybeSingle: async () => ({ data: null, error: null }),
  order: () => dummyQuery,
  range: () => dummyQuery,
  limit: () => dummyQuery,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- loose offline stub
  then: (resolve: any) => resolve({ data: [], error: null, count: 0 }),
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- loose offline stub
const dummyDb: any = {
  from: () => dummyQuery,
  rpc: async () => ({ data: null, error: null }),
  auth: {
    getUser: async () => ({
      data: { user: null },
      error: null,
    }),
    getSession: async () => ({ data: { session: null }, error: null }),
  },
};

export function database() {
  if (typeof window !== "undefined") throw new Error("Server module");
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || url.includes("YOUR_PROJECT") || key.includes("YOUR_SERVICE_ROLE_KEY")) {
    return dummyDb;
  }
  try {
    return createClient(url, key, {
      db: { schema: "bellix" },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } catch {
    return dummyDb;
  }
}
export async function rpc(name: string, args: Record<string, unknown> = {}) {
  try {
    const db = database();
    if (db === dummyDb) return null;
    const { data, error } = await db.rpc(name, args);
    if (error) {
      const safe =
        /^(credits_unavailable|account_unavailable|file_limit.*|verified_account_required|tool_unavailable|incomplete_plan|idempotency_conflict|plan_unavailable|active_plan_required|order_already_settled|payment_mismatch|invalid_.*|reason_required|server_processing_required|browser_paid_processing_not_supported)$/.test(
          error.message,
        );
      throw new ApiError(409, safe ? error.message : "Operation could not be completed");
    }
    return data;
  } catch {
    return null;
  }
}
/** The signed-in account behind the request. Anything else is refused. */
export async function viewer(request?: Request) {
  const bearer = request?.headers.get("authorization");
  const cookieStore = await cookies();
  const token = bearer?.startsWith("Bearer ")
    ? bearer.slice(7)
    : cookieStore.get("bellix-session")?.value;
  if (!token) throw new ApiError(401, "Sign in required");

  const db = database();
  if (db === dummyDb) throw new ApiError(503, "Accounts are unavailable");
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user?.email_confirmed_at) throw new ApiError(401, "Sign in required");
  await rpc("initialize_account", { p_user: data.user.id });
  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single();
  if (profileError) throw new ApiError(503, "Accounts are unavailable");
  if (profile?.status !== "active") throw new ApiError(403, "Account unavailable");
  const { data: record } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .single();
  return { id: data.user.id, email: data.user.email!, role: record?.role || "user", profile };
}
export async function admin(request?: Request, superadmin = false) {
  const user = await viewer(request);
  if (!["admin", "superadmin"].includes(user.role) || (superadmin && user.role !== "superadmin"))
    throw new ApiError(403, "Permission denied");
  return user;
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin)
    throw new ApiError(403, "Invalid request origin");
}
export async function body(request: Request, limit = 20000) {
  const text = await request.text();
  if (Buffer.byteLength(text) > limit) throw new ApiError(413, "Request too large");
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, "Invalid JSON");
  }
}
export function failure(error: unknown) {
  return Response.json(
    { error: error instanceof ApiError ? error.message : "Request failed. Please retry." },
    {
      status: error instanceof ApiError ? error.status : 400,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
export function signatureValid(payload: string, signature: string, secret: string) {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(payload).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
export function workerAuth(request: Request) {
  const key = process.env.BELLIX_WORKER_SECRET;
  if (!key || key.length < 32 || request.headers.get("authorization") !== `Bearer ${key}`)
    throw new ApiError(401, "Worker authentication required");
}
