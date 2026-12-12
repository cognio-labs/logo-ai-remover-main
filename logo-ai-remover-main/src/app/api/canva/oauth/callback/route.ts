import { NextRequest, NextResponse } from "next/server";
import {
  checkCapabilities,
  exchangeCodeForTokens,
  getCanvaConfig,
  isCanvaIntegrationEnabled,
  writeTokens,
} from "@/lib/server/canva";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const callbackHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};

export async function GET(req: NextRequest) {
  if (!isCanvaIntegrationEnabled()) {
    return new NextResponse("Canva integration is disabled.", { status: 403 });
  }

  const url = req.nextUrl;
  const errorParam = url.searchParams.get("error");

  if (errorParam) {
    const errorDescription = url.searchParams.get("error_description") ?? "";
    console.warn("[canva] OAuth callback error:", errorParam, errorDescription);
    return new NextResponse(
      renderHtml(
        "Canva Authorization Unsuccessful",
        `Canva returned: <code>${escapeHtml(errorParam)}</code>${
          errorDescription ? ` — ${escapeHtml(errorDescription)}` : ""
        }<br />Confirm the redirect URL and scopes in the Developer Portal, then <a href="/api/canva/oauth/start">start authorization again</a>.`,
        false,
      ),
      { status: 400, headers: callbackHeaders },
    );
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const savedState = req.cookies.get("canva_oauth_state")?.value;
  const codeVerifier = req.cookies.get("canva_pkce_verifier")?.value;

  if (!code && (url.searchParams.has("code") || url.searchParams.has("state"))) {
    return new NextResponse(
      renderHtml(
        "Missing Authorization Code",
        "Canva did not return an authorization code.",
        false,
      ),
      { status: 400, headers: callbackHeaders },
    );
  }

  if (!code) {
    const welcomeHtml = renderHtml(
      "Canva OAuth Callback Endpoint",
      `
      <p style="color: #4b5563; margin-bottom: 20px;">
        This is your registered <strong>Canva Redirect URI</strong>. When Canva finishes authorization, it will redirect here automatically.
      </p>
      <div style="margin: 24px 0;">
        <a href="/api/canva/oauth/start" style="display: inline-block; background: #000; color: #fff; text-decoration: none; font-weight: bold; padding: 12px 24px; border-radius: 6px; box-shadow: 2px 2px 0px #71717a;">
          Start Canva Authorization &rarr;
        </a>
      </div>
      <p style="font-size: 12px; color: #6b7280;">
        To connect your account, click the button above to visit <code>/api/canva/oauth/start</code>.
      </p>
      `,
      true,
    );
    return new NextResponse(welcomeHtml, {
      status: 200,
      headers: callbackHeaders,
    });
  }

  if (!state || !savedState || state !== savedState) {
    return new NextResponse(
      renderHtml(
        "CSRF State Mismatch",
        "Invalid OAuth state parameter. Security check failed.",
        false,
      ),
      { status: 400, headers: callbackHeaders },
    );
  }

  if (!codeVerifier) {
    return new NextResponse(
      renderHtml(
        "Missing PKCE Verifier",
        "PKCE code verifier cookie missing or expired. Please retry connecting.",
        false,
      ),
      { status: 400, headers: callbackHeaders },
    );
  }

  let config;
  try {
    config = getCanvaConfig();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Configuration error";
    return new NextResponse(renderHtml("Configuration Error", msg, false), {
      status: 500,
      headers: callbackHeaders,
    });
  }

  try {
    const tokens = await exchangeCodeForTokens(config, code, codeVerifier);

    // Save tokens securely encrypted with AES-256-GCM
    await writeTokens(tokens, config.encryptionKey);

    // Check capabilities
    let hasBgRemoval = false;
    let capList: string[] = [];
    try {
      const capResult = await checkCapabilities(tokens.accessToken);
      hasBgRemoval = capResult.hasBackgroundRemoval;
      capList = capResult.capabilities;
    } catch {
      console.warn("[canva] Capability check failed.");
    }

    const html = renderHtml(
      "Canva Connected Successfully!",
      `
      <div style="text-align: left; background: #f4f4f5; padding: 16px; border-radius: 8px; margin-top: 16px;">
        <p><strong>Status:</strong> ✅ Authorized & Tokens Encrypted</p>
        <p><strong>Background Removal Capability:</strong> ${
          hasBgRemoval
            ? "✅ Available"
            : "⚠️ Not detected on this Canva account (Requires Canva Pro / Teams / Enterprise)"
        }</p>
        <p><strong>Detected Capabilities:</strong> ${
          capList.length > 0 ? escapeHtml(capList.join(", ")) : "None"
        }</p>
        <p><strong>Scopes Granted:</strong> ${escapeHtml(tokens.scope || "Unavailable")}</p>
      </div>
      <p style="margin-top: 16px; color: #666;">You can close this window now or return to the <a href="/admin">Admin Dashboard</a>.</p>
      `,
      true,
    );

    const res = new NextResponse(html, {
      status: 200,
      headers: callbackHeaders,
    });

    // Clear one-time OAuth cookies
    res.cookies.delete("canva_oauth_state");
    res.cookies.delete("canva_pkce_verifier");

    return res;
  } catch {
    const res = new NextResponse(
      renderHtml(
        "Authorization Failed",
        'The app could not exchange the authorization code or save the tokens. <a href="/api/canva/oauth/start">Start authorization again</a>.',
        false,
      ),
      { status: 500, headers: callbackHeaders },
    );
    res.cookies.delete("canva_oauth_state");
    res.cookies.delete("canva_pkce_verifier");
    return res;
  }
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function renderHtml(title: string, message: string, success: boolean): string {
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${title} - Bellix Dev</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        background-color: #fafafa;
        color: #18181b;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        margin: 0;
        padding: 20px;
        box-sizing: border-box;
      }
      .card {
        background: #ffffff;
        border: 2px solid #000;
        box-shadow: 4px 4px 0px #000;
        border-radius: 12px;
        max-width: 520px;
        width: 100%;
        padding: 32px;
        text-align: center;
      }
      h1 {
        font-size: 22px;
        margin-top: 0;
        color: ${success ? "#16a34a" : "#dc2626"};
      }
      p {
        font-size: 14px;
        line-height: 1.5;
        margin: 8px 0;
      }
      .badge {
        display: inline-block;
        background: #fef08a;
        color: #854d0e;
        border: 1px solid #ca8a04;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: bold;
        margin-bottom: 16px;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="badge">DEVELOPMENT MODE ONLY</div>
      <h1>${title}</h1>
      <div>${message}</div>
    </div>
  </body>
</html>`;
}
