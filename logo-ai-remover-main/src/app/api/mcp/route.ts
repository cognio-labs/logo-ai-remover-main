import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { authChallenge, authenticate, McpAuthError } from "@/lib/mcp/auth";
import { mcpConfig } from "@/lib/mcp/config";
import { allow } from "@/lib/mcp/limits";
import { createBellixServer } from "@/lib/mcp/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 150;

const MAX_BODY_BYTES = 64 * 1024;

function withCors(request: Request, response: Response): Response {
  const origin = request.headers.get("origin");
  if (origin && mcpConfig().allowedOrigins.includes(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Expose-Headers", "WWW-Authenticate, Mcp-Session-Id");
    response.headers.append("Vary", "Origin");
  }
  response.headers.set("Cache-Control", "no-store");
  return response;
}

/** Browsers must come from a known origin; server-to-server clients send none. */
function originRefused(request: Request): boolean {
  const origin = request.headers.get("origin");
  return Boolean(origin) && !mcpConfig().allowedOrigins.includes(origin!);
}

export async function POST(request: Request) {
  if (originRefused(request))
    return Response.json({ error: "Origin not allowed." }, { status: 403 });

  const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for") || "local";
  if (!allow(`ip:${ip.split(",")[0].trim()}`, 120)) {
    return withCors(
      request,
      Response.json(
        { error: "Too many requests." },
        { status: 429, headers: { "Retry-After": "60" } },
      ),
    );
  }

  let user;
  try {
    user = await authenticate(request);
  } catch (error) {
    if (error instanceof McpAuthError) return withCors(request, authChallenge(error));
    console.error("MCP authentication failed", error);
    return withCors(request, Response.json({ error: "server_error" }, { status: 503 }));
  }

  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return withCors(request, Response.json({ error: "Request too large." }, { status: 413 }));
  }
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) {
    return withCors(request, Response.json({ error: "Request too large." }, { status: 413 }));
  }
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(text);
  } catch {
    return withCors(
      request,
      Response.json(
        { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
        { status: 400 },
      ),
    );
  }

  // Stateless: a fresh server per request, so no session is shared between users or instances.
  const server = createBellixServer(user);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  try {
    await server.connect(transport);
    return withCors(request, await transport.handleRequest(request, { parsedBody }));
  } catch (error) {
    console.error("MCP request failed", error);
    return withCors(
      request,
      Response.json(
        { jsonrpc: "2.0", id: null, error: { code: -32603, message: "Internal error" } },
        { status: 500 },
      ),
    );
  } finally {
    await server.close().catch(() => {});
  }
}

async function noStream(request: Request) {
  try {
    await authenticate(request);
  } catch (error) {
    if (error instanceof McpAuthError) return withCors(request, authChallenge(error));
  }
  return withCors(
    request,
    Response.json(
      { error: "This MCP server is stateless. Use POST." },
      { status: 405, headers: { Allow: "POST, OPTIONS" } },
    ),
  );
}

export const GET = noStream;
export const DELETE = noStream;

export function OPTIONS(request: Request) {
  if (originRefused(request)) return new Response(null, { status: 403 });
  return withCors(
    request,
    new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers":
          "authorization, content-type, accept, mcp-protocol-version, mcp-session-id",
        "Access-Control-Max-Age": "86400",
      },
    }),
  );
}
