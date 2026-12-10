import { NextResponse } from "next/server";
import {
  checkCapabilities,
  getCanvaConfig,
  getCanvaPublicStatus,
  getValidToken,
  isCanvaIntegrationEnabled,
  readTokens,
} from "@/lib/server/canva";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const devEnabled = isCanvaIntegrationEnabled();

  if (!devEnabled) {
    return NextResponse.json({
      devEnabled: false,
      configured: false,
      connected: false,
      hasBackgroundRemovalCapability: false,
      scope: null,
      expiresAt: null,
    });
  }

  const publicStatus = getCanvaPublicStatus();

  let config;
  try {
    config = getCanvaConfig();
  } catch (err) {
    return NextResponse.json({
      devEnabled: true,
      configured: false,
      connected: false,
      hasBackgroundRemovalCapability: false,
      scope: null,
      expiresAt: null,
      message: err instanceof Error ? err.message : "Configuration error",
      details: {
        hasClientId: Boolean(publicStatus.clientId),
        hasClientSecret: publicStatus.hasSecret,
        hasRedirectUri: Boolean(publicStatus.redirectUri),
        hasEncryptionKey: publicStatus.hasEncryptionKey,
      },
    });
  }

  // Check stored tokens
  let tokens;
  try {
    tokens = await readTokens(config.encryptionKey);
  } catch (err) {
    return NextResponse.json({
      devEnabled: true,
      configured: true,
      connected: false,
      hasBackgroundRemovalCapability: false,
      scope: null,
      expiresAt: null,
      warning:
        err instanceof Error
          ? err.message
          : "Could not read encrypted Canva tokens from persistent storage.",
    });
  }
  if (!tokens) {
    return NextResponse.json({
      devEnabled: true,
      configured: true,
      connected: false,
      hasBackgroundRemovalCapability: false,
      scope: null,
      expiresAt: null,
    });
  }

  // Verify connection by obtaining a valid token and checking capabilities
  try {
    const validAccessToken = await getValidToken(config);
    const [{ capabilities, hasBackgroundRemoval }, latestTokens] = await Promise.all([
      checkCapabilities(validAccessToken),
      readTokens(config.encryptionKey).catch(() => tokens),
    ]);

    return NextResponse.json({
      devEnabled: true,
      configured: true,
      connected: true,
      hasBackgroundRemovalCapability: hasBackgroundRemoval,
      capabilities,
      scope: latestTokens?.scope ?? tokens.scope,
      expiresAt: latestTokens?.expiresAt ?? tokens.expiresAt,
    });
  } catch (err) {
    return NextResponse.json({
      devEnabled: true,
      configured: true,
      connected: true,
      hasBackgroundRemovalCapability: false,
      scope: tokens.scope,
      expiresAt: tokens.expiresAt,
      warning: err instanceof Error ? err.message : "Capability verification failed",
    });
  }
}
