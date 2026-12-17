// Thin, dependency-free clients for each delivery provider. Each returns a uniform result so the
// scheduler can record success or failure without knowing provider details.
import { emailConfig, pushConfig, smsConfig, whatsappConfig } from "./config";

export type SendResult =
  { ok: true; id: string | null } | { ok: false; error: string; permanent?: boolean };

const TIMEOUT_MS = 15_000;
const KLAVIYO_REVISION = "2026-10-15";

async function call(url: string, init: RequestInit): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const text = await response.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    /* keep text */
  }
  return { status: response.status, body };
}

function errorText(body: unknown) {
  const s = typeof body === "string" ? body : JSON.stringify(body);
  return s.slice(0, 400);
}

// ---------------------------------------------------------------- Email: Resend
export async function sendEmailResend(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl?: string;
  idempotencyKey?: string;
}): Promise<SendResult> {
  const cfg = emailConfig();
  if (!cfg.resendKey || !cfg.from)
    return { ok: false, error: "Email sender not configured", permanent: true };
  const headers: Record<string, string> = {};
  if (opts.unsubscribeUrl) {
    // RFC 8058 one-click unsubscribe, required by Gmail and Yahoo for bulk senders.
    headers["List-Unsubscribe"] = `<${opts.unsubscribeUrl}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }
  const { status, body } = await call("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.resendKey}`,
      "Content-Type": "application/json",
      ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: cfg.from,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      ...(cfg.replyTo ? { reply_to: cfg.replyTo } : {}),
      headers,
    }),
  });
  if (status >= 200 && status < 300) return { ok: true, id: (body as { id?: string })?.id ?? null };
  return { ok: false, error: `Resend ${status}: ${errorText(body)}`, permanent: status === 422 };
}

// ---------------------------------------------------------------- Email: Klaviyo
function klaviyoHeaders(key: string) {
  return {
    Authorization: `Klaviyo-API-Key ${key}`,
    accept: "application/vnd.api+json",
    "content-type": "application/vnd.api+json",
    revision: KLAVIYO_REVISION,
  };
}

/** Records confirmed email consent in Klaviyo. Bellix already ran double opt-in, so the Klaviyo
 *  list should be set to single opt-in to avoid a second confirmation email. */
export async function klaviyoSubscribe(opts: {
  email: string;
  country: string | null;
  language: string;
}): Promise<SendResult> {
  const cfg = emailConfig();
  if (!cfg.klaviyoKey || !cfg.klaviyoListId)
    return { ok: false, error: "Klaviyo not configured", permanent: true };
  const { status, body } = await call(
    "https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs",
    {
      method: "POST",
      headers: klaviyoHeaders(cfg.klaviyoKey),
      body: JSON.stringify({
        data: {
          type: "profile-subscription-bulk-create-job",
          attributes: {
            custom_source: "bellix.us double opt-in",
            profiles: {
              data: [
                {
                  type: "profile",
                  attributes: {
                    email: opts.email,
                    subscriptions: { email: { marketing: { consent: "SUBSCRIBED" } } },
                    properties: { bellix_language: opts.language, bellix_country: opts.country },
                  },
                },
              ],
            },
            historical_import: false,
          },
          relationships: { list: { data: { type: "list", id: cfg.klaviyoListId } } },
        },
      }),
    },
  );
  if (status >= 200 && status < 300) return { ok: true, id: null };
  return { ok: false, error: `Klaviyo ${status}: ${errorText(body)}` };
}

export async function klaviyoUnsubscribe(email: string): Promise<SendResult> {
  const cfg = emailConfig();
  if (!cfg.klaviyoKey) return { ok: true, id: null };
  const { status, body } = await call(
    "https://a.klaviyo.com/api/profile-subscription-bulk-delete-jobs",
    {
      method: "POST",
      headers: klaviyoHeaders(cfg.klaviyoKey),
      body: JSON.stringify({
        data: {
          type: "profile-subscription-bulk-delete-job",
          attributes: {
            profiles: {
              data: [
                {
                  type: "profile",
                  attributes: { email, subscriptions: { email: { marketing: {} } } },
                },
              ],
            },
          },
        },
      }),
    },
  );
  if (status >= 200 && status < 300) return { ok: true, id: null };
  return { ok: false, error: `Klaviyo ${status}: ${errorText(body)}` };
}

/** Sends one campaign to one profile by emitting an event; a Klaviyo flow triggered by this
 *  metric renders the email (with Klaviyo's own unsubscribe footer) from the event properties. */
export async function klaviyoCampaignEvent(opts: {
  email: string;
  uniqueId: string;
  properties: Record<string, string>;
}): Promise<SendResult> {
  const cfg = emailConfig();
  if (!cfg.klaviyoKey) return { ok: false, error: "Klaviyo not configured", permanent: true };
  const { status, body } = await call("https://a.klaviyo.com/api/events", {
    method: "POST",
    headers: klaviyoHeaders(cfg.klaviyoKey),
    body: JSON.stringify({
      data: {
        type: "event",
        attributes: {
          properties: opts.properties,
          unique_id: opts.uniqueId,
          metric: { data: { type: "metric", attributes: { name: cfg.klaviyoMetric } } },
          profile: { data: { type: "profile", attributes: { email: opts.email } } },
        },
      },
    }),
  });
  if (status >= 200 && status < 300) return { ok: true, id: opts.uniqueId };
  return { ok: false, error: `Klaviyo ${status}: ${errorText(body)}` };
}

// ---------------------------------------------------------------- Web push: OneSignal
export async function sendPush(opts: {
  subscriptionId: string;
  heading: string;
  message: string;
  url: string;
  idempotencyKey: string;
}): Promise<SendResult> {
  const cfg = pushConfig();
  if (!cfg.appId || !cfg.apiKey)
    return { ok: false, error: "OneSignal not configured", permanent: true };
  const { status, body } = await call("https://api.onesignal.com/notifications?c=push", {
    method: "POST",
    headers: { Authorization: `Key ${cfg.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      app_id: cfg.appId,
      include_subscription_ids: [opts.subscriptionId],
      headings: { en: opts.heading },
      contents: { en: opts.message },
      url: opts.url,
      idempotency_key: opts.idempotencyKey,
    }),
  });
  const result = body as { id?: string; errors?: unknown };
  if (status >= 200 && status < 300 && result?.id) return { ok: true, id: result.id };
  // HTTP 200 with an empty id means the subscription is no longer reachable.
  return {
    ok: false,
    error: `OneSignal ${status}: ${errorText(result?.errors ?? body)}`,
    permanent: status === 200,
  };
}

// ---------------------------------------------------------------- WhatsApp Cloud API
export async function sendWhatsAppTemplate(opts: {
  to: string; // E.164
  template: string;
  language: string;
  bodyParams?: string[];
}): Promise<SendResult> {
  const cfg = whatsappConfig();
  if (!cfg.phoneNumberId || !cfg.accessToken)
    return { ok: false, error: "WhatsApp not configured", permanent: true };
  const { status, body } = await call(
    `https://graph.facebook.com/${cfg.graphVersion}/${cfg.phoneNumberId}/messages`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: opts.to.replace(/^\+/u, ""),
        type: "template",
        template: {
          name: opts.template,
          language: { code: opts.language },
          ...(opts.bodyParams?.length
            ? {
                components: [
                  {
                    type: "body",
                    parameters: opts.bodyParams.map((text) => ({ type: "text", text })),
                  },
                ],
              }
            : {}),
        },
      }),
    },
  );
  const id = (body as { messages?: { id?: string }[] })?.messages?.[0]?.id ?? null;
  if (status >= 200 && status < 300 && id) return { ok: true, id };
  return { ok: false, error: `WhatsApp ${status}: ${errorText(body)}`, permanent: status === 400 };
}

// ---------------------------------------------------------------- SMS: Twilio
export async function sendSms(opts: {
  to: string;
  body: string;
  statusCallback?: string;
}): Promise<SendResult> {
  const cfg = smsConfig();
  if (!cfg.accountSid || !cfg.authToken || !cfg.messagingServiceSid)
    return { ok: false, error: "Twilio not configured", permanent: true };
  const form = new URLSearchParams({
    To: opts.to,
    MessagingServiceSid: cfg.messagingServiceSid,
    Body: opts.body,
  });
  if (opts.statusCallback) form.set("StatusCallback", opts.statusCallback);
  const { status, body } = await call(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(cfg.accountSid)}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${cfg.accountSid}:${cfg.authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
    },
  );
  const sid = (body as { sid?: string })?.sid ?? null;
  if (status >= 200 && status < 300 && sid) return { ok: true, id: sid };
  return { ok: false, error: `Twilio ${status}: ${errorText(body)}`, permanent: status === 400 };
}
