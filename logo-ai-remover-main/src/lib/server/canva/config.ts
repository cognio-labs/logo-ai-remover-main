/**
 * Canva integration config — server-side only.
 * Never import this in client-side code.
 */

export class CanvaConfigError extends Error {
  constructor(
    message: string,
    public readonly code: "NOT_CONFIGURED" | "PROD_DISABLED" | "MISSING_ENV",
  ) {
    super(message);
    this.name = "CanvaConfigError";
  }
}

export interface CanvaConfig {
  /** Whether Canva integration is enabled */
  isEnabled: boolean;
  clientId: string;
  /** Client secret — keep server-side only, never return to client */
  clientSecret: string;
  redirectUri: string;
  /** AES-256-GCM encryption key (32 bytes, 64 hex chars) */
  encryptionKey: string;
}

export interface CanvaPublicConfig {
  isEnabled: boolean;
  clientId: string;
  hasSecret: boolean;
  redirectUri: string;
  hasEncryptionKey: boolean;
}

export function isCanvaIntegrationEnabled(): boolean {
  return (
    process.env.CANVA_BG_REMOVAL_ENABLED === "true" ||
    process.env.CANVA_BG_REMOVAL_DEV_ENABLED === "true"
  );
}

/** Returns the full config (server-side only). Throws CanvaConfigError when unavailable. */
export function getCanvaConfig(): CanvaConfig {
  if (!isCanvaIntegrationEnabled()) {
    throw new CanvaConfigError(
      "Canva integration is disabled. Set CANVA_BG_REMOVAL_ENABLED=true in .env.local to enable.",
      "NOT_CONFIGURED",
    );
  }

  const clientId = process.env.CANVA_CLIENT_ID?.trim();
  const clientSecret = process.env.CANVA_CLIENT_SECRET?.trim();
  const redirectUri = process.env.CANVA_REDIRECT_URI?.trim();
  const encryptionKey = process.env.CANVA_TOKEN_ENCRYPTION_KEY?.trim();

  const missing: string[] = [];
  if (!clientId) missing.push("CANVA_CLIENT_ID");
  if (!clientSecret) missing.push("CANVA_CLIENT_SECRET");
  if (!redirectUri) missing.push("CANVA_REDIRECT_URI");
  if (!encryptionKey) missing.push("CANVA_TOKEN_ENCRYPTION_KEY");

  if (missing.length > 0) {
    throw new CanvaConfigError(
      `Missing Canva environment variables: ${missing.join(", ")}`,
      "MISSING_ENV",
    );
  }

  const callback = URL.parse(redirectUri!);
  if (
    !callback ||
    !["http:", "https:"].includes(callback.protocol) ||
    callback.username ||
    callback.password ||
    callback.pathname !== "/api/canva/oauth/callback" ||
    callback.search ||
    callback.hash
  ) {
    throw new CanvaConfigError(
      "CANVA_REDIRECT_URI must be the full HTTP(S) URL of /api/canva/oauth/callback.",
      "MISSING_ENV",
    );
  }

  if (!/^[0-9a-f]{64}$/i.test(encryptionKey!)) {
    throw new CanvaConfigError(
      "CANVA_TOKEN_ENCRYPTION_KEY must be 64 hex characters (32 bytes). Generate with: openssl rand -hex 32",
      "MISSING_ENV",
    );
  }

  return {
    isEnabled: true,
    clientId: clientId!,
    clientSecret: clientSecret!,
    redirectUri: redirectUri!,
    encryptionKey: encryptionKey!,
  };
}

/** Safe config summary — never includes secrets. Used for status responses. */
export function getCanvaPublicStatus(): CanvaPublicConfig {
  const isEnabled = isCanvaIntegrationEnabled();

  const encryptionKey = process.env.CANVA_TOKEN_ENCRYPTION_KEY ?? "";
  const hasEncryptionKey = /^[0-9a-f]{64}$/i.test(encryptionKey);

  return {
    isEnabled,
    clientId: process.env.CANVA_CLIENT_ID ?? "",
    hasSecret: Boolean(process.env.CANVA_CLIENT_SECRET),
    redirectUri: process.env.CANVA_REDIRECT_URI ?? "",
    hasEncryptionKey,
  };
}
