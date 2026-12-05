const RESERVED_GOALS = new Set([
  "identify",
  "payment",
  "free_trial",
  "trial_started",
  "trial_converted",
  "subscription_started",
  "subscription_upgraded",
  "subscription_downgraded",
  "subscription_renewed",
  "subscription_cancel_scheduled",
  "subscription_reactivated",
  "subscription_ended",
]);

function sanitizeGoalName(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_:-]/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
  if (!cleaned || RESERVED_GOALS.has(cleaned)) return null;
  return cleaned;
}

function sanitizeMetadata(
  raw?: Record<string, string | number | undefined>,
): Record<string, string> | undefined {
  if (!raw) return undefined;
  const out: Record<string, string> = {};
  for (const [rawKey, rawVal] of Object.entries(raw)) {
    if (rawVal === undefined || rawVal === null) continue;
    if (Object.keys(out).length >= 10) break;
    const key = rawKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "_")
      .slice(0, 64);
    const val = String(rawVal).trim().slice(0, 255);
    if (key && val) out[key] = val;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function readCookieValue(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      const value = part.slice(idx + 1).trim();
      return value ? decodeURIComponent(value) : undefined;
    }
  }
  return undefined;
}

export interface ServerGoalOptions {
  name: string;
  description?: string;
  metadata?: Record<string, string | number | undefined>;
  visitorId?: string;
}

/**
 * Best-effort server-side DataFast custom goal call (`POST https://datafa.st/api/v1/goals`).
 *
 * No-ops safely when DATAFAST_API_KEY or the visitor ID cookie is absent so it never
 * throws or delays API responses.
 */
export async function trackDataFastServerGoal(
  request: Request,
  options: ServerGoalOptions,
): Promise<boolean> {
  const apiKey = process.env.DATAFAST_API_KEY?.trim();
  if (!apiKey) return false;

  const visitorId =
    options.visitorId?.trim() ||
    readCookieValue(request.headers.get("cookie"), "datafast_visitor_id");
  if (!visitorId) return false;

  const goalName = sanitizeGoalName(options.name);
  if (!goalName) return false;

  const url = new URL("https://datafa.st/api/v1/goals");
  if (apiKey.startsWith("dft_")) {
    const websiteId = process.env.DATAFAST_WEBSITE_ID?.trim();
    if (!websiteId) return false;
    url.searchParams.set("websiteId", websiteId);
  }

  const metadata = sanitizeMetadata(options.metadata);
  const body: Record<string, unknown> = {
    datafast_visitor_id: visitorId,
    name: goalName,
  };
  if (options.description?.trim()) {
    body.description = options.description.trim().slice(0, 255);
  }
  if (metadata) {
    body.metadata = metadata;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(1500),
    });
    return response.ok;
  } catch {
    return false;
  }
}
