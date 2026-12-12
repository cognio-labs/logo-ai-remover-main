import { protectedResourceMetadata } from "@/lib/mcp/metadata";

export const dynamic = "force-dynamic";
export const GET = () => protectedResourceMetadata();
