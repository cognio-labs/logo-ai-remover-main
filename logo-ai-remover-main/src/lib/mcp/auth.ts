import { createClient } from "@supabase/supabase-js";
import { mcpConfig } from "./config";

export interface McpUser {
  id: string;
  email: string | null;
  name: string | null;
  clientId: string;
  token: string;
}

export class McpAuthError extends Error {
  constructor(
    public status: 401 | 403 | 503,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

function claims(token: string): Record<string, unknown> {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1] || "", "base64url").toString("utf8"));
  } catch {
    return {};
  }
}

/**
 * Verifies an OAuth access token issued by Supabase Auth.
 *
 * Stricter than the website's session check: only tokens issued to an OAuth client pass.
 */
export async function authenticate(request: Request): Promise<McpUser> {
  const config = mcpConfig();
  const token = /^Bearer\s+(\S+)$/iu.exec(request.headers.get("authorization") || "")?.[1];
  if (!token) throw new McpAuthError(401, "invalid_request", "Sign in to use Bellix.");

  if (!config.supabaseUrl || !config.supabaseKey) {
    throw new McpAuthError(503, "server_error", "Sign-in is not configured on this server.");
  }
  const client = createClient(config.supabaseUrl, config.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Asks Supabase, so expired, forged and revoked-grant tokens all fail here.
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) {
    throw new McpAuthError(401, "invalid_token", "The access token is invalid or has expired.");
  }

  const payload = claims(token);
  const clientId = typeof payload.client_id === "string" ? payload.client_id : "";
  if (payload.iss !== config.issuer || payload.sub !== data.user.id || !clientId) {
    // A website session token has no client_id and must not work here.
    throw new McpAuthError(401, "invalid_token", "An OAuth token issued for Bellix is required.");
  }
  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  const boundToUs =
    audiences.includes(config.resource) ||
    config.allowedClientIds.includes(clientId) ||
    config.allowAnyClient;
  if (!boundToUs) {
    throw new McpAuthError(403, "access_denied", "This OAuth client is not allowed to use Bellix.");
  }

  await assertNotBlocked(data.user.id);
  const metadata = data.user.user_metadata || {};
  return {
    id: data.user.id,
    email: data.user.email || null,
    name: (metadata.full_name || metadata.name || null) as string | null,
    clientId,
    token,
  };
}

async function assertNotBlocked(userId: string) {
  const config = mcpConfig();
  if (!config.serviceKey) return;
  const { data, error } = await createClient(config.supabaseUrl, config.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
    .from("profiles")
    .select("status")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    // No profiles table means there is no block list to apply. Anything else fails closed.
    if (error.code === "PGRST205" || error.code === "42P01") return;
    throw new McpAuthError(503, "server_error", "Account status could not be checked.");
  }
  if (data?.status === "blocked") {
    throw new McpAuthError(403, "access_denied", "This Bellix account is blocked.");
  }
}

export function authChallenge(error: McpAuthError): Response {
  const { metadataUrl } = mcpConfig();
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (error.status !== 503) {
    headers["WWW-Authenticate"] =
      `Bearer resource_metadata="${metadataUrl}", error="${error.code}", error_description="${error.message}"`;
  }
  return Response.json(
    { error: error.code, error_description: error.message },
    { status: error.status, headers },
  );
}
