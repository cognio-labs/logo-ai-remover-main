import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { McpUser } from "./auth";
import * as backend from "./backend";
import { mcpConfig, SCOPES } from "./config";
import { allow, logToolCall } from "./limits";
import { STUDIO_HTML, STUDIO_URI } from "./widget";

const RESOURCE_MIME_TYPE = "text/html;profile=mcp-app";

const READ = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

type Result = {
  content: Array<{ type: "text"; text: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

const data = (value: Record<string, unknown>): Result => ({
  content: [{ type: "text", text: JSON.stringify(value) }],
  structuredContent: value,
});

function meta(extra: Record<string, unknown> = {}) {
  const securitySchemes = [{ type: "oauth2", scopes: SCOPES }];
  return { securitySchemes, ...extra };
}

export function createBellixServer(user: McpUser): McpServer {
  const server = new McpServer(
    { name: "bellix", title: "Bellix Studio", version: "1.0.0" },
    {
      instructions:
        "Bellix tools act only on the signed-in user's account. Call bellix_get_status before promising a feature. Watermark removal happens on the Bellix website pages listed by that tool; files cannot be processed in chat. Bellix cannot generate images or videos.",
    },
  );

  /** Rate limit, logging and error shaping shared by every tool. */
  const run = async (tool: string, perMinute: number, work: () => Promise<Result>) => {
    const started = Date.now();
    const done = (ok: boolean, reason?: string) =>
      logToolCall({ tool, user: user.id, ok, ms: Date.now() - started, reason });
    if (!allow(`${user.id}:${tool}`, perMinute)) {
      done(false, "rate_limited");
      return {
        content: [{ type: "text" as const, text: "Too many requests. Wait a minute and retry." }],
        isError: true,
      };
    }
    try {
      const result = await work();
      done(true);
      return result;
    } catch (error) {
      const known = error instanceof backend.ToolError;
      if (!known) console.error(`MCP tool ${tool} failed`, error);
      done(false, known ? "unavailable" : "error");
      return {
        content: [
          {
            type: "text" as const,
            text: known ? (error as Error).message : "Bellix could not complete this request.",
          },
        ],
        isError: true,
      };
    }
  };

  server.registerTool(
    "bellix_get_status",
    {
      title: "Bellix status",
      description: "Use this to see which Bellix features work right now and why others do not.",
      annotations: READ,
      _meta: meta(),
    },
    () => run("bellix_get_status", 30, async () => data(await backend.getStatus(user))),
  );

  server.registerTool(
    "bellix_get_user_profile",
    {
      title: "Bellix profile",
      description: "Use this to see which Bellix account is connected.",
      inputSchema: {},
      outputSchema: {
        id: z.string(),
        name: z.string().optional(),
        email: z.string().optional(),
      },
      annotations: READ,
      _meta: meta({ "openai/profile": true }),
    },
    () =>
      run("bellix_get_user_profile", 30, async () =>
        data({
          id: user.id,
          ...(user.name ? { name: user.name } : {}),
          ...(user.email ? { email: user.email } : {}),
        }),
      ),
  );

  server.registerTool(
    "bellix_get_projects",
    {
      title: "List projects",
      description: "Use this to list the signed-in user's Bellix projects, newest first.",
      inputSchema: { limit: z.number().int().min(1).max(50).optional() },
      annotations: READ,
      _meta: meta(),
    },
    ({ limit }) =>
      run("bellix_get_projects", 30, async () =>
        data(await backend.getProjects(user, limit ?? 20)),
      ),
  );

  server.registerTool(
    "bellix_create_project",
    {
      title: "Create project",
      description: "Use this when the user asks to create a new Bellix project.",
      inputSchema: { name: z.string().trim().min(1).max(120) },
      annotations: WRITE,
      _meta: meta(),
    },
    ({ name }) =>
      run("bellix_create_project", 10, async () => data(await backend.createProject(user, name))),
  );

  server.registerTool(
    "bellix_get_billing",
    {
      title: "Billing",
      description: "Use this to read the signed-in user's Bellix subscriptions.",
      annotations: READ,
      _meta: meta(),
    },
    () => run("bellix_get_billing", 30, async () => data(await backend.getBilling(user))),
  );

  server.registerTool(
    "bellix_open_studio",
    {
      title: "Open Bellix Studio",
      description:
        "Use this to show the Bellix Studio panel with status, the image and video watermark removers and projects.",
      annotations: READ,
      _meta: meta({
        ui: { resourceUri: STUDIO_URI },
        "openai/outputTemplate": STUDIO_URI,
      }),
    },
    () => run("bellix_open_studio", 30, async () => data(await backend.getStatus(user))),
  );

  const { siteOrigin } = mcpConfig();
  server.registerResource(
    "bellix-studio",
    STUDIO_URI,
    { title: "Bellix Studio", mimeType: RESOURCE_MIME_TYPE },
    async () => ({
      contents: [
        {
          uri: STUDIO_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: STUDIO_HTML.replaceAll("__SITE__", siteOrigin),
          _meta: {
            ui: {
              prefersBorder: true,
              // No `domain`: each host wants its own format, and Claude rejects a wrong one.
              csp: {
                connectDomains: [],
                resourceDomains: [],
              },
            },
          },
        },
      ],
    }),
  );

  return server;
}
