import { SITE_URL, smsConfig } from "@/lib/server/marketing/config";
import { hmacHex, safeEqual } from "@/lib/server/marketing/crypto";
import { handlePhoneReply, marketingDb, PREVIOUS_STATUSES } from "@/lib/server/marketing/store";

export const dynamic = "force-dynamic";

// Twilio signs the exact public URL it called plus the POST params sorted by name.
function validSignature(url: string, params: URLSearchParams, header: string, authToken: string) {
  const keys = [...new Set(params.keys())].sort();
  const data = url + keys.map((k) => k + params.getAll(k).join("")).join("");
  return safeEqual(header, hmacHex("sha1", authToken, data, "base64"));
}

const STATUS_MAP: Record<string, string> = {
  sent: "sent",
  delivered: "delivered",
  undelivered: "failed",
  failed: "failed",
};

const twiml = (status = 200) =>
  new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
    status,
    headers: { "Content-Type": "text/xml" },
  });

export async function POST(request: Request) {
  const { authToken } = smsConfig();
  if (!authToken) return new Response("Not configured", { status: 503 });
  const params = new URLSearchParams(await request.text());
  const incoming = new URL(request.url);
  // Use the public origin Twilio was configured with, not the internal one.
  const publicUrl = `${SITE_URL}${incoming.pathname}${incoming.search}`;
  if (
    !validSignature(publicUrl, params, request.headers.get("x-twilio-signature") ?? "", authToken)
  ) {
    return new Response("Invalid signature", { status: 401 });
  }
  try {
    const deliveryId = incoming.searchParams.get("d");
    const messageStatus = params.get("MessageStatus");
    if (deliveryId && /^\d+$/u.test(deliveryId) && messageStatus && STATUS_MAP[messageStatus]) {
      await marketingDb()
        .from("campaign_deliveries")
        .update({
          status: STATUS_MAP[messageStatus],
          ...(STATUS_MAP[messageStatus] === "failed"
            ? { error: `Twilio ${params.get("ErrorCode") ?? messageStatus}` }
            : {}),
        })
        .eq("id", Number(deliveryId))
        .eq("provider_message_id", params.get("MessageSid") ?? "")
        .in("status", PREVIOUS_STATUSES[STATUS_MAP[messageStatus]]);
      return twiml();
    }
    // Inbound message: YES confirms, STOP unsubscribes. Twilio also enforces STOP itself.
    const from = params.get("From");
    const body = params.get("Body");
    if (from && body) await handlePhoneReply(from, "sms", body);
  } catch (error) {
    console.error("[marketing] Twilio webhook failed", error);
    return twiml(500);
  }
  return twiml();
}
