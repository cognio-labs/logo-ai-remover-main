/**
 * Fixed-window rate limit held in memory. Each serverless instance counts on its own,
 * so this slows abuse rather than enforcing an exact global quota.
 */
const windows = new Map<string, { count: number; resets: number }>();

export function allow(key: string, max: number, windowMs = 60_000, now = Date.now()): boolean {
  if (windows.size > 5_000) {
    for (const [name, entry] of windows) if (entry.resets <= now) windows.delete(name);
  }
  const entry = windows.get(key);
  if (!entry || entry.resets <= now) {
    windows.set(key, { count: 1, resets: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

/** One structured line per tool call. No email addresses, tokens, file names or file URLs. */
export function logToolCall(entry: {
  tool: string;
  user: string;
  ok: boolean;
  ms: number;
  reason?: string;
}) {
  console.info(JSON.stringify({ event: "mcp_tool_call", ...entry }));
}
