import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Emails the site owner that a file finished processing. The visitor's file, file
// name and IP address are never included in the email.
const TOOLS: Record<string, string> = {
  "gemini-image-watermark-remover": "Image cleaner",
  "gemini-video-watermark-remover": "Video cleaner",
};

const WINDOW_MS = 60_000;
const lastSent = new Map<string, number>();

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin !== new URL(request.url).origin) {
    return NextResponse.json({ sent: false }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { tool?: unknown };
  const tool = typeof body.tool === "string" ? TOOLS[body.tool] : undefined;
  if (!tool) return NextResponse.json({ sent: false }, { status: 400 });

  // Each address is sent with the key of the Resend account that may deliver to it.
  const targets = [
    [process.env.ACTIVITY_ALERT_EMAIL, process.env.RESEND_API_KEY],
    [process.env.ACTIVITY_SECOND_ALERT_EMAIL, process.env.ACTIVITY_RESEND_API_KEY],
  ].filter((pair): pair is [string, string] => Boolean(pair[0] && pair[1]));
  if (!targets.length) return NextResponse.json({ sent: false });

  // One alert per visitor and tool per minute (per server instance), to protect the mail quota.
  const id = `${request.headers.get("x-forwarded-for") ?? ""}:${tool}`;
  const now = Date.now();
  if (now - (lastSent.get(id) ?? 0) < WINDOW_MS) return NextResponse.json({ sent: false });
  if (lastSent.size > 1000) lastSent.clear();
  lastSent.set(id, now);

  const country = request.headers.get("x-vercel-ip-country") || "unknown";
  const time = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  const results = await Promise.all(
    targets.map(async ([to, key]) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "Bellix Alerts <onboarding@resend.dev>",
          to: [to],
          subject: `[Bellix] ${tool}: a file was processed`,
          text: `Tool: ${tool}\nTime (IST): ${time}\nCountry: ${country}`,
        }),
      }).catch(() => null);
      if (!response?.ok) console.warn("[activity] alert not sent", response?.status);
      return Boolean(response?.ok);
    }),
  );
  return NextResponse.json({ sent: results.some(Boolean) });
}
