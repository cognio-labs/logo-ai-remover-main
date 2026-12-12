import { mcpConfig } from "@/lib/mcp/config";

export const dynamic = "force-dynamic";

/** Public liveness and configuration check. Reports only whether settings are present. */
export function GET() {
  const config = mcpConfig();
  const checks = {
    supabase: Boolean(config.supabaseUrl && config.supabaseKey),
    oauthClientAllowlist: config.allowedClientIds.length > 0 || config.allowAnyClient,
  };
  const ok = checks.supabase && checks.oauthClientAllowlist;
  return Response.json(
    { status: ok ? "ok" : "not_configured", checks },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
