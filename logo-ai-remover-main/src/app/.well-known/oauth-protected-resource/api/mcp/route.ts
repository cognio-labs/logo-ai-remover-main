import { protectedResourceMetadata } from "@/lib/mcp/metadata";

// Path-suffixed form that some MCP clients try first.
export const dynamic = "force-dynamic";
export const GET = () => protectedResourceMetadata();
