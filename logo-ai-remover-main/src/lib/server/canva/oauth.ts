/**
 * Canva OAuth 2.0 + PKCE helpers.
 * All functions run server-side only. Never import in client-side code.
 */

import {
  createHash,
  randomBytes,
} from "node:crypto";
import type { CanvaConfig } from "./config";
import type { CanvaTokens } from "./token-store";
import { readTokens, writeTokens } from "./token-store";

// ─── PKCE ────────────────────────────────────────────────────────────────────

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

export interface PkceParams {
  codeVerifier: string;
  codeChallenge: string;
}

export function generatePkce(): PkceParams {
  const verifierBytes = randomBytes(32);
  const codeVerifier = base64url(verifierBytes);

  const challengeBytes = createHash("sha256").update(codeVerifier).digest();
  const codeChallenge = base64url(challengeBytes);

  return { codeVerifier, codeChallenge };
}

export function generateState(): string {
  return randomBytes(16).toString("hex");
}

// ─── Authorization URL ────────────────────────────────────────────────────────

const CANVA_SCOPES = "asset:read asset:write profile:read";
const CANVA_AUTHORIZE_URL = "https://www.canva.com/api/oauth/authorize";
const CANVA_TOKEN_URL = "https://api.canva.com/rest/v1/oauth/token";
const CANVA_REVOKE_URL = "https://api.canva.com/rest/v1/oauth/revoke";

export function buildAuthorizationUrl(
  config: CanvaConfig,
  state: string,
  codeChallenge: string,
): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: CANVA_SCOPES,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });
  return `${CANVA_AUTHORIZE_URL}?${params.toString()}`;
}

// ─── Token Exchange ───────────────────────────────────────────────────────────

interface CanvaTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  scope: string;
  token_type: string;
}

function basicAuth(clientId: string, clientSecret: string): string {
  return "Basic " + Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
}

function parseTokenResponse(res: CanvaTokenResponse): CanvaTokens {
  return {
    accessToken: res.access_token,
    refreshToken: res.refresh_token,
    expiresAt: Date.now() + res.expires_in * 1000,
    scope: res.scope,
    tokenType: res.token_type,
  };
}

export async function exchangeCodeForTokens(
  config: CanvaConfig,
  code: string,
  codeVerifier: string,
): Promise<CanvaTokens> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: config.redirectUri,
    code_verifier: codeVerifier,
  });

  const res = await fetch(CANVA_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: basicAuth(config.clientId, config.clientSecret),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`Canva token exchange failed (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as CanvaTokenResponse;
  return parseTokenResponse(data);
}

export async function refreshAccessToken(
  config: CanvaConfig,
  refreshToken: string,
  signal?: AbortSignal,
): Promise<CanvaTokens> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });

  const res = await fetch(CANVA_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: basicAuth(config.clientId, config.clientSecret),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
    signal,
  });

  if (!res.ok) {
    throw new Error(`Canva token refresh failed (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as CanvaTokenResponse;
  return parseTokenResponse(data);
}

export async function revokeToken(
  config: CanvaConfig,
  token: string,
): Promise<void> {
  const body = new URLSearchParams({ token });

  const res = await fetch(CANVA_REVOKE_URL, {
    method: "POST",
    headers: {
      Authorization: basicAuth(config.clientId, config.clientSecret),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  // Best-effort — log but don't throw
  if (!res.ok) {
    console.warn(`[canva] Token revocation returned ${res.status}`);
  }
}

// ─── Token Retrieval (with auto-refresh) ─────────────────────────────────────

/** 60 seconds buffer before expiry to trigger a refresh */
const REFRESH_BUFFER_MS = 60_000;

/** Module-level refresh lock to prevent concurrent refresh race */
let refreshing = false;

/**
 * Returns a valid access token, refreshing automatically if needed.
 * Throws if no tokens are stored or refresh fails.
 */
export async function getValidToken(config: CanvaConfig, signal?: AbortSignal): Promise<string> {
  // Wait for any in-flight refresh
  let waited = 0;
  while (refreshing && waited < 10_000) {
    signal?.throwIfAborted();
    await new Promise((r) => setTimeout(r, 50));
    waited += 50;
  }
  signal?.throwIfAborted();

  const tokens = await readTokens(config.encryptionKey);
  if (!tokens) {
    throw new Error("Not connected to Canva. Please complete OAuth authorization.");
  }

  if (Date.now() < tokens.expiresAt - REFRESH_BUFFER_MS) {
    return tokens.accessToken;
  }

  // Access token is expiring — refresh it
  refreshing = true;
  try {
    const newTokens = await refreshAccessToken(config, tokens.refreshToken, signal);
    await writeTokens(newTokens, config.encryptionKey);
    return newTokens.accessToken;
  } finally {
    refreshing = false;
  }
}
