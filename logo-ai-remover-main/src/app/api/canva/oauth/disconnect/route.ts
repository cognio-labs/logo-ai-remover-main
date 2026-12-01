import { NextResponse } from "next/server";
import {
  clearTokens,
  getCanvaConfig,
  isCanvaIntegrationEnabled,
  readTokens,
  revokeToken,
} from "@/lib/server/canva";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  if (!isCanvaIntegrationEnabled()) {
    return NextResponse.json(
      {
        error:
          "Canva integration is disabled. Set CANVA_BG_REMOVAL_ENABLED=true or CANVA_BG_REMOVAL_DEV_ENABLED=true.",
      },
      { status: 403 },
    );
  }

  let config;
  try {
    config = getCanvaConfig();
  } catch (err) {
    // Even if config is incomplete, ensure any local tokens are cleared
    await clearTokens();
    return NextResponse.json({
      success: true,
      connected: false,
      message: "Local tokens cleared (config incomplete)",
    });
  }

  try {
    const tokens = await readTokens(config.encryptionKey);
    if (tokens?.refreshToken) {
      // Best-effort remote revocation
      await revokeToken(config, tokens.refreshToken);
    }
  } catch (err) {
    console.warn("[canva] Revocation error during disconnect:", err);
  } finally {
    await clearTokens();
  }

  return NextResponse.json({ success: true, connected: false });
}
