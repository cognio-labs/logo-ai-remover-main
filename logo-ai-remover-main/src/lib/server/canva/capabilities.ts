/**
 * Canva capability checker — verifies the connected account has
 * background_removal access (requires Canva Pro / Teams / Enterprise).
 * Server-side only.
 */

const CAPABILITIES_URL = "https://api.canva.com/rest/v1/users/me/capabilities";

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

  if (!res.ok) {
    throw new Error(`Canva capabilities check failed (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as { capabilities?: string[] };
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
