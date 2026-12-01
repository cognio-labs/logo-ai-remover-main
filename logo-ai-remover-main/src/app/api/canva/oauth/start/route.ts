import { NextRequest, NextResponse } from "next/server";
import {
  buildAuthorizationUrl,
  generatePkce,
  generateState,
  getCanvaConfig,
  isCanvaIntegrationEnabled,
} from "@/lib/server/canva";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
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
    const message = err instanceof Error ? err.message : "Configuration error";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // OAuth cookies must be set on the same host that receives the callback.
  const callback = new URL(config.redirectUri);
  if (req.headers.get("host") !== callback.host) {
    return NextResponse.redirect(new URL("/api/canva/oauth/start", callback), {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const state = generateState();
  const { codeVerifier, codeChallenge } = generatePkce();

  const authUrl = buildAuthorizationUrl(config, state, codeChallenge);

  const response = NextResponse.redirect(authUrl, {
    headers: { "Cache-Control": "no-store" },
  });

  const cookieOptions = {
    httpOnly: true,
    secure: callback.protocol === "https:",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600, // 10 minutes
  };

  response.cookies.set("canva_oauth_state", state, cookieOptions);
  response.cookies.set("canva_pkce_verifier", codeVerifier, cookieOptions);

  return response;
}
