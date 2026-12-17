import { NextResponse } from "next/server";
import { channelStatus } from "@/lib/server/marketing/config";
import { noStore, rateLimited, requestMeta } from "@/lib/server/marketing/http";
import { subscribe } from "@/lib/server/marketing/store";
import { signupSchema } from "@/lib/server/marketing/validation";

export const dynamic = "force-dynamic";

const OK_MESSAGE = "Almost done. Check your inbox or phone to confirm your subscription.";

export async function POST(request: Request) {
  const meta = requestMeta(request);
  if (rateLimited(`subscribe:${meta.ip ?? "unknown"}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again later." },
      { status: 429, headers: noStore },
    );
  }
  const parsed = signupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: issue?.message || "Please check the form." },
      { status: 400, headers: noStore },
    );
  }
  // Honeypot filled in: pretend success so bots learn nothing.
  if (parsed.data.company)
    return NextResponse.json({ ok: true, message: OK_MESSAGE }, { headers: noStore });

  const status = channelStatus();
  if (!status.tokens.ready) {
    return NextResponse.json(
      { error: "Sign-up is not open yet." },
      { status: 503, headers: noStore },
    );
  }
  try {
    const result = await subscribe(parsed.data, meta);
    if (!result.ok)
      return NextResponse.json({ error: result.error }, { status: 400, headers: noStore });
    return NextResponse.json({ ok: true, message: OK_MESSAGE }, { headers: noStore });
  } catch (error) {
    console.error("[marketing] subscribe failed", error);
    return NextResponse.json(
      { error: "Could not save your sign-up. Please try again." },
      { status: 500, headers: noStore },
    );
  }
}
