import type { NextRequest } from "next/server";
import { isAdminAuthenticated } from "@/lib/server/admin-auth";
import { checkImageInE2b } from "@/lib/server/e2b-image-check";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_BYTES = 8 * 1024 * 1024;
let active = 0;
const recent: number[] = [];

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated(req))
    return Response.json({ error: "Admin sign-in required" }, { status: 401 });
  if (req.headers.get("origin") !== req.nextUrl.origin)
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  if (!process.env.E2B_API_KEY || process.env.E2B_API_KEY === "YOUR_EXISTING_E2B_API_KEY") {
    return Response.json({ error: "E2B is not configured" }, { status: 503 });
  }
  const now = Date.now();
  while (recent.length && recent[0] < now - 60_000) recent.shift();
  if (active >= 1 || recent.length >= 3)
    return Response.json({ error: "E2B check limit reached" }, { status: 429 });
  if (
    !req.headers.get("content-type")?.startsWith("image/") ||
    Number(req.headers.get("content-length")) > MAX_BYTES
  ) {
    return Response.json(
      { error: "Send one PNG, JPEG, or WebP image under 8 MB" },
      { status: 415 },
    );
  }
  active++;
  recent.push(now);
  try {
    const chunks: Uint8Array[] = [];
    let length = 0;
    if (!req.body) return Response.json({ error: "Image required" }, { status: 400 });
    const reader = req.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > MAX_BYTES) return Response.json({ error: "Image too large" }, { status: 413 });
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    if (!length) return Response.json({ error: "Image required" }, { status: 400 });
    const result = await checkImageInE2b(Buffer.concat(chunks));
    return new Response(new Uint8Array(result.output), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store, private",
        "X-Bellix-Width": String(result.width),
        "X-Bellix-Height": String(result.height),
      },
    });
  } catch {
    return Response.json(
      { error: "E2B image check failed" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    active--;
  }
}
