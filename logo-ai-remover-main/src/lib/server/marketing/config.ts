// Marketing configuration. Every channel is off until its credentials exist, and nothing is
// sent to real people until MARKETING_SENDING_ENABLED=true is set by the owner.

export const SITE_URL = "https://www.bellix.us";
export const LANGUAGES = ["en", "es", "fr", "de", "pt", "ar", "ja", "ko"] as const;
export type Language = (typeof LANGUAGES)[number];
export const CHANNELS = ["email", "sms", "whatsapp", "push"] as const;
export type Channel = (typeof CHANNELS)[number];

const env = (name: string) => (process.env[name] || "").trim();

export function sendingEnabled() {
  return env("MARKETING_SENDING_ENABLED") === "true";
}

export function tokenSecret() {
  const value = env("MARKETING_TOKEN_SECRET");
  if (value.length < 32) throw new Error("MARKETING_TOKEN_SECRET must be at least 32 characters.");
  return value;
}

export const emailConfig = () => ({
  provider: env("MARKETING_EMAIL_PROVIDER") === "klaviyo" ? "klaviyo" : "resend",
  // Transactional confirmation emails always go through Resend from a verified bellix.us sender.
  resendKey: env("MARKETING_RESEND_API_KEY") || env("RESEND_API_KEY"),
  from: env("MARKETING_EMAIL_FROM"), // e.g. "Bellix <updates@bellix.us>"
  replyTo: env("MARKETING_REPLY_TO"),
  // CAN-SPAM requires a valid physical postal address in every commercial email.
  postalAddress: env("MARKETING_POSTAL_ADDRESS"),
  klaviyoKey: env("KLAVIYO_PRIVATE_API_KEY"),
  klaviyoListId: env("KLAVIYO_LIST_ID"),
  klaviyoMetric: env("KLAVIYO_CAMPAIGN_METRIC") || "Bellix Campaign Ready",
});

export const pushConfig = () => ({
  appId: env("NEXT_PUBLIC_ONESIGNAL_APP_ID"),
  apiKey: env("ONESIGNAL_REST_API_KEY"),
});

export const whatsappConfig = () => ({
  phoneNumberId: env("WHATSAPP_PHONE_NUMBER_ID"),
  accessToken: env("WHATSAPP_ACCESS_TOKEN"),
  appSecret: env("WHATSAPP_APP_SECRET"),
  verifyToken: env("WHATSAPP_VERIFY_TOKEN"),
  optInTemplate: env("WHATSAPP_OPTIN_TEMPLATE"), // utility template asking the user to reply YES
  graphVersion: env("WHATSAPP_GRAPH_VERSION") || "v24.0",
});

export const smsConfig = () => ({
  accountSid: env("TWILIO_ACCOUNT_SID"),
  authToken: env("TWILIO_AUTH_TOKEN"),
  messagingServiceSid: env("TWILIO_MESSAGING_SERVICE_SID"),
  // SMS marketing needs per-country registration (US 10DLC/toll-free, India DLT, ...).
  // Only countries listed here can opt in to SMS. Empty means SMS sign-up is closed.
  allowedCountries: env("SMS_ALLOWED_COUNTRIES")
    .split(",")
    .map((c) => c.trim().toUpperCase())
    .filter((c) => /^[A-Z]{2}$/u.test(c)),
});

export function channelStatus() {
  const e = emailConfig();
  const p = pushConfig();
  const w = whatsappConfig();
  const s = smsConfig();
  const emailReady =
    Boolean(e.resendKey && e.from && e.postalAddress) &&
    (e.provider === "resend" || Boolean(e.klaviyoKey && e.klaviyoListId));
  return {
    sendingEnabled: sendingEnabled(),
    email: {
      ready: emailReady,
      provider: e.provider,
      missing: [
        !e.resendKey && "MARKETING_RESEND_API_KEY or RESEND_API_KEY",
        !e.from && "MARKETING_EMAIL_FROM",
        !e.postalAddress && "MARKETING_POSTAL_ADDRESS",
        e.provider === "klaviyo" && !e.klaviyoKey && "KLAVIYO_PRIVATE_API_KEY",
        e.provider === "klaviyo" && !e.klaviyoListId && "KLAVIYO_LIST_ID",
      ].filter(Boolean),
    },
    push: {
      ready: Boolean(p.appId && p.apiKey),
      missing: [
        !p.appId && "NEXT_PUBLIC_ONESIGNAL_APP_ID",
        !p.apiKey && "ONESIGNAL_REST_API_KEY",
      ].filter(Boolean),
    },
    whatsapp: {
      ready: Boolean(
        w.phoneNumberId && w.accessToken && w.appSecret && w.verifyToken && w.optInTemplate,
      ),
      missing: [
        !w.phoneNumberId && "WHATSAPP_PHONE_NUMBER_ID",
        !w.accessToken && "WHATSAPP_ACCESS_TOKEN",
        !w.appSecret && "WHATSAPP_APP_SECRET",
        !w.verifyToken && "WHATSAPP_VERIFY_TOKEN",
        !w.optInTemplate && "WHATSAPP_OPTIN_TEMPLATE",
      ].filter(Boolean),
    },
    sms: {
      ready: Boolean(
        s.accountSid && s.authToken && s.messagingServiceSid && s.allowedCountries.length,
      ),
      allowedCountries: s.allowedCountries,
      missing: [
        !s.accountSid && "TWILIO_ACCOUNT_SID",
        !s.authToken && "TWILIO_AUTH_TOKEN",
        !s.messagingServiceSid && "TWILIO_MESSAGING_SERVICE_SID",
        !s.allowedCountries.length && "SMS_ALLOWED_COUNTRIES",
      ].filter(Boolean),
    },
    tokens: { ready: env("MARKETING_TOKEN_SECRET").length >= 32 },
  };
}
