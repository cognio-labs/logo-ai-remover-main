import { NextResponse } from "next/server";
import { whatsappConfig } from "@/lib/server/marketing/config";
import { hmacHex, safeEqual } from "@/lib/server/marketing/crypto";
import { handlePhoneReply, marketingDb, PREVIOUS_STATUSES } from "@/lib/server/marketing/store";

export const dynamic = "force-dynamic";

// Meta's webhook verification handshake.
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const { verifyToken } = whatsappConfig();
  if (
    verifyToken &&
    params.get("hub.mode") === "subscribe" &&
    safeEqual(params.get("hub.verify_token") ?? "", verifyToken)
  ) {
    return new Response(params.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

type Change = {
  value?: {
    messages?: {
      from?: string;
      type?: string;
      text?: { body?: string };
      button?: { text?: string };
    }[];
    statuses?: { id?: string; status?: string; errors?: { title?: string; code?: number }[] }[];
  };
};

const STATUS_MAP: Record<string, string> = {
  sent: "sent",
  delivered: "delivered",
  read: "opened",
  failed: "failed",
};

export async function POST(request: Request) {
  const { appSecret } = whatsappConfig();
  const raw = await request.text();
  const signature = request.headers.get("x-hub-signature-256") ?? "";
  if (!appSecret || !safeEqual(signature, `sha256=${hmacHex("sha256", appSecret, raw)}`)) {
    return new Response("Invalid signature", { status: 401 });
  }
  let payload: { entry?: { changes?: Change[] }[] };
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const db = marketingDb();
  try {
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        for (const message of change.value?.messages ?? []) {
          const text = message.text?.body ?? message.button?.text ?? "";
          if (message.from && text)
            await handlePhoneReply(`+${message.from.replace(/\D/gu, "")}`, "whatsapp", text);
        }
        for (const status of change.value?.statuses ?? []) {
          const mapped = status.status ? STATUS_MAP[status.status] : undefined;
          if (!status.id || !mapped) continue;
          await db
            .from("campaign_deliveries")
            .update({
              status: mapped,
              ...(mapped === "failed"
                ? { error: (status.errors?.[0]?.title ?? "failed").slice(0, 500) }
                : {}),
            })
            .eq("provider_message_id", status.id)
            .eq("channel", "whatsapp")
            .in("status", PREVIOUS_STATUSES[mapped]);
        }
      }
    }
  } catch (error) {
    console.error("[marketing] WhatsApp webhook failed", error);
    return new Response("Error", { status: 500 }); // Meta retries
  }
  return NextResponse.json({ ok: true });
}
