/** Server-only settings for the Bellix MCP server. Nothing here is sent to clients. */

function list(value: string | undefined): string[] {
  return (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function mcpConfig() {
  // bellix.us redirects to www, and a redirected POST is not a usable MCP URL.
  const preview =
    process.env.VERCEL_ENV === "preview" &&
    (process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL);
  const resource = (
    process.env.MCP_RESOURCE_URL ||
    (preview ? `https://${preview}/api/mcp` : "https://www.bellix.us/api/mcp")
  ).replace(/\/$/u, "");
  const siteOrigin = new URL(resource).origin;
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).replace(/\/$/u, "");
  return {
    resource,
    siteOrigin,
    supabaseUrl,
    supabaseKey:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    issuer: supabaseUrl ? `${supabaseUrl}/auth/v1` : "",
    metadataUrl: `${siteOrigin}/.well-known/oauth-protected-resource`,
    allowedClientIds: list(process.env.MCP_OAUTH_CLIENT_IDS),
    allowAnyClient: process.env.MCP_OAUTH_ALLOW_ANY_CLIENT === "true",
    allowedOrigins: [
      siteOrigin,
      "https://chatgpt.com",
      "https://chat.openai.com",
      "https://claude.ai",
      "https://claude.com",
      ...list(process.env.MCP_ALLOWED_ORIGINS),
    ],
  };
}

export const SCOPES = ["openid", "email", "profile"];
