/** Bridges MCP tools to the backend that already exists. No processing logic lives here. */
import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { POST as createItem } from "@/app/api/items/route";
import { GET as listItems } from "@/app/api/items/mine/route";
import type { McpUser } from "./auth";
import { mcpConfig } from "./config";

export class ToolError extends Error {}

// The two tool pages. Cleaning runs in the visitor's browser, so the app links to them.
export const PAGES = [
  { feature: "Image watermark remover", path: "/image" },
  { feature: "Video watermark remover", path: "/video" },
];

export const UNAVAILABLE = [
  {
    feature: "Background removal",
    tool: "bellix_remove_background",
    missing: "Background removal was removed from Bellix.",
  },
  {
    feature: "Image generation",
    tool: "bellix_generate_image",
    missing: "No image generation provider or API route exists in Bellix.",
  },
  {
    feature: "Video generation",
    tool: "bellix_generate_video",
    missing: "No video generation provider or API route exists in Bellix.",
  },
  {
    feature: "Token usage",
    tool: "bellix_get_token_usage",
    missing: "Nothing records token usage; no code writes the ai_usage table.",
  },
  {
    feature: "Analytics",
    tool: "bellix_get_analytics",
    missing: "There is no per-user analytics API. The admin dashboard is not user data.",
  },
];

function asUser(user: McpUser, path: string, init: RequestInit = {}): NextRequest {
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${user.token}`);
  return new Request(`${mcpConfig().siteOrigin}${path}`, { ...init, headers }) as NextRequest;
}

async function readItems(run: () => Promise<Response>, what: string) {
  let response: Response;
  try {
    response = await run();
  } catch {
    throw new ToolError(`${what} is unavailable: the Bellix project database could not be used.`);
  }
  if (response.status === 401) throw new ToolError("This account cannot access Bellix projects.");
  if (!response.ok) {
    throw new ToolError(
      `${what} is unavailable: project storage (table user_items) is missing or unreachable.`,
    );
  }
  return response.json();
}

export async function getProjects(user: McpUser, limit: number) {
  const data = await readItems(() => listItems(asUser(user, "/api/items/mine")), "Projects");
  const items: Array<{ id: string; name: string; item_type: string; created_at: string }> =
    data.items || [];
  return {
    total: items.length,
    projects: items.slice(0, limit).map((item) => ({
      id: item.id,
      name: item.name,
      type: item.item_type,
      createdAt: item.created_at,
    })),
  };
}

export async function createProject(user: McpUser, name: string) {
  const data = await readItems(
    () =>
      createItem(
        asUser(user, "/api/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, type: "project" }),
        }),
      ),
    "Creating a project",
  );
  return { id: data.item.id, name: data.item.name, createdAt: data.item.created_at };
}

export async function getBilling(user: McpUser) {
  const config = mcpConfig();
  if (!config.serviceKey)
    throw new ToolError("Billing is unavailable: the database is not configured.");
  const { data, error } = await createClient(config.supabaseUrl, config.serviceKey, {
    db: { schema: "bellix" },
    auth: { persistSession: false, autoRefreshToken: false },
  })
    .from("subscriptions")
    .select("status,current_period_start,current_period_end,plans(name)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) {
    throw new ToolError(
      "Billing is unavailable: the billing tables (schema bellix) are not set up or not exposed.",
    );
  }
  return {
    subscriptions: (data || []).map((row) => ({
      plan: (row.plans as unknown as { name?: string } | null)?.name ?? null,
      status: row.status,
      periodStart: row.current_period_start,
      periodEnd: row.current_period_end,
    })),
  };
}

export async function getStatus(user: McpUser) {
  const [projects, billing] = await Promise.all([
    getProjects(user, 1).then(
      () => ({ available: true, note: "Project storage is working." }),
      (error: Error) => ({ available: false, note: error.message }),
    ),
    getBilling(user).then(
      () => ({ available: true, note: "Billing records can be read." }),
      (error: Error) => ({ available: false, note: error.message }),
    ),
  ]);
  return {
    features: [
      { feature: "Account profile", available: true, note: "Signed in." },
      ...PAGES.map((page) => ({
        feature: page.feature,
        available: true,
        note: `Use it on the website: ${mcpConfig().siteOrigin}${page.path}`,
      })),
      { feature: "Projects", ...projects },
      { feature: "Billing", ...billing },
      ...UNAVAILABLE.map((item) => ({
        feature: item.feature,
        available: false,
        note: item.missing,
      })),
    ],
  };
}
