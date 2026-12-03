/**
 * Canva capability checker — verifies the connected account has
 * background_removal access (requires Canva Pro / Teams / Enterprise).
 * Server-side only.
 */

const CAPABILITIES_URL = "https://api.canva.com/rest/v1/users/me/capabilities";

function logCapabilitiesResponse(status: number, body: string, token: string) {
  const safeBody = body
    .replace(/Bearer\s+[^\s"',}]+/giu, "Bearer [REDACTED]")
    .replace(/(access_token|refresh_token|client_secret)["']?\s*[:=]\s*["']?[^\s"',}]+/giu, "$1=[REDACTED]")
    .replace(/\b[A-Za-z0-9_-]{30,}\b/gu, "[REDACTED]")
    .replaceAll(token, "[REDACTED]")
    .slice(0, 4_000);
  console.info(`[canva] /users/me/capabilities HTTP ${status}${status >= 400 ? ` error body: ${safeBody || "(empty)"}` : ""}`);
}

export interface CanvaCapabilities {
  capabilities: string[];
  hasBackgroundRemoval: boolean;
}

export async function checkCapabilities(
  accessToken: string,
  signal?: AbortSignal,
): Promise<CanvaCapabilities> {
  const res = await fetch(CAPABILITIES_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
    redirect: "error",
  });

  const responseBody = await res.text();
  logCapabilitiesResponse(res.status, responseBody, accessToken);
  if (!res.ok) {
    throw new Error(`Canva capabilities check failed (HTTP ${res.status}).`);
  }

  const data = JSON.parse(responseBody) as { capabilities?: string[] };
  const capabilities: string[] = data.capabilities ?? [];

  return {
    capabilities,
    hasBackgroundRemoval: capabilities.includes("background_removal"),
  };
}

export async function verifyBackgroundRemovalCapability(
  accessToken: string,
): Promise<boolean> {
  try {
    const { hasBackgroundRemoval } = await checkCapabilities(accessToken);
    return hasBackgroundRemoval;
  } catch {
    return false;
  }
}
