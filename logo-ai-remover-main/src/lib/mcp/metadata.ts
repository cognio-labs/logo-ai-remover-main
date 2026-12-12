import { mcpConfig, SCOPES } from "./config";

/** RFC 9728 protected resource metadata. */
export function protectedResourceMetadata(): Response {
  const config = mcpConfig();
  if (!config.issuer) {
    return Response.json({ error: "Sign-in is not configured." }, { status: 503 });
  }
  return Response.json(
    {
      resource: config.resource,
      authorization_servers: [config.issuer],
      scopes_supported: SCOPES,
      bearer_methods_supported: ["header"],
      resource_name: "Bellix Studio",
      resource_documentation: config.siteOrigin,
    },
    { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } },
  );
}
