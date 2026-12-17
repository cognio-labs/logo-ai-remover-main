import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MarketingClient = SupabaseClient<any, any, any>;
import { getSupabaseServerConfig } from "@/lib/server/supabase-admin";
import {
  emailConfig,
  SITE_URL,
  smsConfig,
  whatsappConfig,
  type Channel,
  type Language,
} from "./config";
import { confirmationEmail, pick, renderEmail, WELCOME, campaignFooter } from "./content";
import { identifierHash, ipHash, signLink } from "./crypto";
import {
  klaviyoSubscribe,
  klaviyoUnsubscribe,
  sendEmailResend,
  sendSms,
  sendWhatsAppTemplate,
} from "./providers";
import { CONSENT_TEXT, normalizePhone, type SignupInput } from "./validation";

const CHANNEL_TABLE = {
  email: "email_subscribers",
  sms: "sms_subscribers",
  whatsapp: "whatsapp_subscribers",
  push: "push_subscribers",
} as const;

// Do not resend a confirmation to the same address more often than this.
const CONFIRM_RESEND_MS = 10 * 60 * 1000;

let cached: MarketingClient | null = null;
export function marketingDb(): MarketingClient {
  if (cached) return cached;
  const { url, serviceKey } = getSupabaseServerConfig();
  cached = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    db: { schema: "bellix" },
  });
  return cached;
}

export type RequestMeta = { ip: string | null; userAgent: string | null };

// Provider callbacks can arrive out of order; a status only ever moves forward.
export const PREVIOUS_STATUSES: Record<string, string[]> = {
  sent: ["claimed"],
  delivered: ["claimed", "sent"],
  opened: ["claimed", "sent", "delivered"],
  clicked: ["claimed", "sent", "delivered", "opened"],
  failed: ["claimed", "sent"],
  bounced: ["claimed", "sent", "delivered"],
};

async function logConsent(
  db: MarketingClient,
  row: {
    subscriberId: string | null;
    identifier: string;
    channel: Channel | "all";
    action: "requested" | "confirmed" | "unsubscribed" | "resubscribed";
    source: string;
    consentText?: string;
    meta?: RequestMeta;
  },
) {
  const { error } = await db.from("marketing_consents").insert({
    subscriber_id: row.subscriberId,
    identifier_hash: identifierHash(row.identifier),
    channel: row.channel,
    action: row.action,
    source: row.source.slice(0, 64),
    consent_text: row.consentText ?? null,
    ip_hash: ipHash(row.meta?.ip ?? null),
    user_agent: row.meta?.userAgent?.slice(0, 300) ?? null,
  });
  if (error) throw new Error(`consent log failed: ${error.message}`);
}

export function confirmUrl(subscriberId: string, channel: Channel) {
  return `${SITE_URL}/api/marketing/confirm?token=${encodeURIComponent(signLink(subscriberId, channel, "confirm"))}`;
}
export function unsubscribeUrl(subscriberId: string, channel: Channel | "all") {
  return `${SITE_URL}/api/marketing/unsubscribe?token=${encodeURIComponent(signLink(subscriberId, channel, "unsubscribe"))}`;
}

type Subscriber = {
  id: string;
  email: string | null;
  phone_number: string | null;
  country: string | null;
  language: Language;
  timezone: string | null;
  subscription_channels: string[];
  consent_status: string;
};

async function findSubscriber(
  db: MarketingClient,
  column: "email" | "phone_number",
  value: string,
) {
  const { data, error } = await db
    .from("marketing_subscribers")
    .select("*")
    .eq(column, value)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as Subscriber | null;
}

/**
 * Records a sign-up and starts double opt-in on each requested channel. The response never
 * reveals whether the address or number was already subscribed.
 */
export async function subscribe(input: SignupInput, meta: RequestMeta) {
  const db = marketingDb();
  const email = input.email || null;
  const requestedCountry = input.country || null;
  const phone = input.phone ? normalizePhone(input.phone, requestedCountry) : null;
  if (input.phone && !phone)
    return { ok: false as const, error: "Enter a valid mobile number with country code." };
  const country = requestedCountry || phone?.country || null;
  const wants = new Set(input.channels);

  if (wants.has("sms")) {
    const allowed = smsConfig().allowedCountries;
    if (!country || !allowed.includes(country)) {
      wants.delete("sms");
      if (!wants.size)
        return { ok: false as const, error: "SMS updates are not available in your country yet." };
    }
  }

  let subscriber = email ? await findSubscriber(db, "email", email) : null;
  const byPhone = phone ? await findSubscriber(db, "phone_number", phone.e164) : null;
  if (!subscriber) subscriber = byPhone;
  // A number already linked to someone else is never attached to this sign-up.
  const usePhone = phone && (!byPhone || byPhone.id === subscriber?.id) ? phone.e164 : null;
  if (!usePhone) {
    wants.delete("sms");
    wants.delete("whatsapp");
  }
  if (!wants.size) return { ok: true as const };

  if (!subscriber) {
    const { data, error } = await db
      .from("marketing_subscribers")
      .insert({
        email: wants.has("email") ? email : null,
        phone_number: usePhone,
        country,
        language: input.language,
        timezone: input.timezone || null,
        subscription_channels: [...wants],
        source: input.source,
      })
      .select("*")
      .single();
    if (error) {
      // A concurrent sign-up with the same address: treat as success without revealing it.
      if (error.code === "23505") return { ok: true as const };
      throw new Error(error.message);
    }
    subscriber = data as Subscriber;
  } else {
    const patch: Record<string, unknown> = {
      language: input.language,
      subscription_channels: [...new Set([...subscriber.subscription_channels, ...wants])],
    };
    if (!subscriber.email && wants.has("email") && email) patch.email = email;
    if (!subscriber.phone_number && usePhone) patch.phone_number = usePhone;
    if (!subscriber.country && country) patch.country = country;
    if (!subscriber.timezone && input.timezone) patch.timezone = input.timezone;
    const { error } = await db.from("marketing_subscribers").update(patch).eq("id", subscriber.id);
    if (error && error.code !== "23505") throw new Error(error.message);
  }

  for (const channel of wants) {
    const table = CHANNEL_TABLE[channel];
    const { data: existing } = await db
      .from(table)
      .select("status, confirm_sent_at")
      .eq("subscriber_id", subscriber.id)
      .maybeSingle();
    if (existing?.status === "confirmed") continue;
    const recentlySent =
      existing?.confirm_sent_at &&
      Date.now() - new Date(existing.confirm_sent_at).getTime() < CONFIRM_RESEND_MS;
    const { error } = await db
      .from(table)
      .upsert(
        { subscriber_id: subscriber.id, status: "pending", unsubscribed_at: null },
        { onConflict: "subscriber_id" },
      );
    if (error) throw new Error(error.message);
    await logConsent(db, {
      subscriberId: subscriber.id,
      identifier: channel === "email" ? email! : usePhone!,
      channel,
      action: existing?.status === "unsubscribed" ? "resubscribed" : "requested",
      source: input.source,
      consentText: CONSENT_TEXT[channel],
      meta,
    });
    if (recentlySent) continue;
    const sent = await sendConfirmation(channel, subscriber.id, {
      email,
      phone: usePhone,
      language: input.language,
    });
    if (sent) {
      await db
        .from(table)
        .update({ confirm_sent_at: new Date().toISOString() })
        .eq("subscriber_id", subscriber.id);
    }
  }
  return { ok: true as const };
}

async function sendConfirmation(
  channel: "email" | "sms" | "whatsapp",
  subscriberId: string,
  to: { email: string | null; phone: string | null; language: Language },
) {
  if (channel === "email" && to.email) {
    const cfg = emailConfig();
    if (!cfg.postalAddress) return false;
    const message = confirmationEmail(
      to.language,
      confirmUrl(subscriberId, "email"),
      cfg.postalAddress,
    );
    const result = await sendEmailResend({
      to: to.email,
      ...message,
      idempotencyKey: `confirm-${subscriberId}-${Math.floor(Date.now() / CONFIRM_RESEND_MS)}`,
    });
    if (!result.ok) console.error("[marketing] confirmation email failed", result.error);
    return result.ok;
  }
  if (channel === "whatsapp" && to.phone) {
    const cfg = whatsappConfig();
    if (!cfg.optInTemplate) return false;
    // The approved utility template asks the user to reply YES to confirm or STOP to cancel.
    const result = await sendWhatsAppTemplate({
      to: to.phone,
      template: cfg.optInTemplate,
      language: whatsappLanguage(to.language),
    });
    if (!result.ok) console.error("[marketing] WhatsApp opt-in failed", result.error);
    return result.ok;
  }
  if (channel === "sms" && to.phone) {
    const result = await sendSms({
      to: to.phone,
      body: "Bellix: reply YES to confirm updates (max 1 promo/week). Reply STOP to cancel. Msg&data rates may apply.",
    });
    if (!result.ok) console.error("[marketing] SMS opt-in failed", result.error);
    return result.ok;
  }
  return false;
}

export function whatsappLanguage(language: Language) {
  return language === "pt" ? "pt_BR" : language;
}

async function refreshSubscriberStatus(db: MarketingClient, subscriberId: string) {
  const states = await Promise.all(
    (Object.values(CHANNEL_TABLE) as string[]).map(async (table) => {
      const { data } = await db
        .from(table)
        .select("status")
        .eq("subscriber_id", subscriberId)
        .maybeSingle();
      return data?.status as string | undefined;
    }),
  );
  const anyConfirmed = states.includes("confirmed");
  const anyPending = states.includes("pending");
  const now = new Date().toISOString();
  const patch = anyConfirmed
    ? { consent_status: "confirmed", unsubscribe_timestamp: null }
    : anyPending
      ? { consent_status: "pending" }
      : { consent_status: "unsubscribed", unsubscribe_timestamp: now };
  const { data: current } = await db
    .from("marketing_subscribers")
    .select("consent_timestamp")
    .eq("id", subscriberId)
    .maybeSingle();
  await db
    .from("marketing_subscribers")
    .update({
      ...patch,
      ...(anyConfirmed && !current?.consent_timestamp ? { consent_timestamp: now } : {}),
    })
    .eq("id", subscriberId);
}

export async function confirmChannel(
  subscriberId: string,
  channel: Channel,
  source: string,
  meta?: RequestMeta,
) {
  const db = marketingDb();
  const { data: subscriber } = await db
    .from("marketing_subscribers")
    .select("*")
    .eq("id", subscriberId)
    .maybeSingle();
  if (!subscriber) return { ok: false as const };
  const s = subscriber as Subscriber;
  const table = CHANNEL_TABLE[channel];
  const { data: row } = await db
    .from(table)
    .select("status")
    .eq("subscriber_id", subscriberId)
    .maybeSingle();
  if (!row) return { ok: false as const };
  if (row.status === "confirmed") return { ok: true as const, already: true };
  // A pending row is required: an unsubscribe is never reversed by an old confirmation link.
  if (row.status !== "pending") return { ok: false as const };
  const now = new Date().toISOString();
  const { error } = await db
    .from(table)
    .update({ status: "confirmed", confirmed_at: now })
    .eq("subscriber_id", subscriberId);
  if (error) throw new Error(error.message);
  await logConsent(db, {
    subscriberId,
    identifier: channel === "email" ? s.email! : s.phone_number!,
    channel,
    action: "confirmed",
    source,
    meta,
  });
  await refreshSubscriberStatus(db, subscriberId);

  if (channel === "email" && s.email) {
    const cfg = emailConfig();
    if (cfg.provider === "klaviyo") {
      const result = await klaviyoSubscribe({
        email: s.email,
        country: s.country,
        language: s.language,
      });
      if (!result.ok) console.error("[marketing] Klaviyo subscribe failed", result.error);
    }
    if (cfg.postalAddress) {
      const welcome = pick(WELCOME, s.language);
      const unsub = unsubscribeUrl(subscriberId, "email");
      const rendered = renderEmail({
        language: s.language,
        ...welcome,
        footerLines: campaignFooter(s.language, cfg.postalAddress),
        unsubscribeUrl: unsub,
      });
      await sendEmailResend({
        to: s.email,
        subject: welcome.subject,
        ...rendered,
        unsubscribeUrl: unsub,
        idempotencyKey: `welcome-${subscriberId}`,
      });
    }
  }
  return { ok: true as const, already: false };
}

export async function unsubscribe(
  subscriberId: string,
  channel: Channel | "all",
  source: string,
  meta?: RequestMeta,
) {
  const db = marketingDb();
  const { data: subscriber } = await db
    .from("marketing_subscribers")
    .select("*")
    .eq("id", subscriberId)
    .maybeSingle();
  if (!subscriber) return { ok: true as const }; // already erased
  const s = subscriber as Subscriber;
  const channels = channel === "all" ? (Object.keys(CHANNEL_TABLE) as Channel[]) : [channel];
  const now = new Date().toISOString();
  for (const c of channels) {
    const { data: row } = await db
      .from(CHANNEL_TABLE[c])
      .select("status")
      .eq("subscriber_id", subscriberId)
      .maybeSingle();
    if (!row || row.status === "unsubscribed") continue;
    await db
      .from(CHANNEL_TABLE[c])
      .update({ status: "unsubscribed", unsubscribed_at: now })
      .eq("subscriber_id", subscriberId);
    await logConsent(db, {
      subscriberId,
      identifier:
        c === "email"
          ? (s.email ?? subscriberId)
          : c === "push"
            ? subscriberId
            : (s.phone_number ?? subscriberId),
      channel: c,
      action: "unsubscribed",
      source,
      meta,
    });
    if (c === "email" && s.email && emailConfig().provider === "klaviyo") {
      const result = await klaviyoUnsubscribe(s.email);
      if (!result.ok) console.error("[marketing] Klaviyo unsubscribe failed", result.error);
    }
  }
  await refreshSubscriberStatus(db, subscriberId);
  return { ok: true as const };
}

/** Inbound YES / STOP replies on SMS or WhatsApp. */
export async function handlePhoneReply(
  phoneE164: string,
  channel: "sms" | "whatsapp",
  text: string,
) {
  const db = marketingDb();
  const subscriber = await findSubscriber(db, "phone_number", phoneE164);
  if (!subscriber) return "unknown";
  const word = text.trim().toUpperCase();
  if (
    ["STOP", "STOPALL", "UNSUBSCRIBE", "CANCEL", "END", "QUIT", "OPTOUT", "REVOKE"].includes(word)
  ) {
    await unsubscribe(subscriber.id, channel, `${channel}_reply`);
    return "unsubscribed";
  }
  if (
    ["YES", "Y", "START", "UNSTOP", "SI", "SÍ", "OUI", "JA", "SIM", "نعم", "はい", "네"].includes(
      word,
    )
  ) {
    const result = await confirmChannel(subscriber.id, channel, `${channel}_reply`);
    return result.ok ? "confirmed" : "ignored";
  }
  return "ignored";
}

/** A browser that granted notification permission. The permission prompt is the opt-in. */
export async function registerPush(
  input: { subscriptionId: string; language: Language; timezone?: string },
  meta: RequestMeta,
) {
  const db = marketingDb();
  const { data: existing } = await db
    .from("push_subscribers")
    .select("subscriber_id, status")
    .eq("onesignal_subscription_id", input.subscriptionId)
    .maybeSingle();
  if (existing) {
    if (existing.status !== "confirmed") {
      await db
        .from("push_subscribers")
        .update({ status: "confirmed", unsubscribed_at: null })
        .eq("subscriber_id", existing.subscriber_id);
      await logConsent(db, {
        subscriberId: existing.subscriber_id,
        identifier: input.subscriptionId,
        channel: "push",
        action: "resubscribed",
        source: "browser_prompt",
        consentText: CONSENT_TEXT.push,
        meta,
      });
      await refreshSubscriberStatus(db, existing.subscriber_id);
    }
    return { ok: true as const };
  }
  const now = new Date().toISOString();
  const { data, error } = await db
    .from("marketing_subscribers")
    .insert({
      language: input.language,
      timezone: input.timezone || null,
      subscription_channels: ["push"],
      consent_status: "confirmed",
      consent_timestamp: now,
      source: "browser_prompt",
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  const { error: pushError } = await db
    .from("push_subscribers")
    .insert({ subscriber_id: data.id, onesignal_subscription_id: input.subscriptionId });
  if (pushError) {
    await db.from("marketing_subscribers").delete().eq("id", data.id);
    if (pushError.code === "23505") return { ok: true as const };
    throw new Error(pushError.message);
  }
  await logConsent(db, {
    subscriberId: data.id,
    identifier: input.subscriptionId,
    channel: "push",
    action: "confirmed",
    source: "browser_prompt",
    consentText: CONSENT_TEXT.push,
    meta,
  });
  return { ok: true as const };
}

export async function unregisterPush(subscriptionId: string) {
  const db = marketingDb();
  const { data } = await db
    .from("push_subscribers")
    .select("subscriber_id")
    .eq("onesignal_subscription_id", subscriptionId)
    .maybeSingle();
  if (data) await unsubscribe(data.subscriber_id, "push", "browser_prompt");
  return { ok: true as const };
}

/** Right to erasure. Accepts an email, a phone number or a subscriber id. */
export async function eraseSubscriber(identifier: string, source: string) {
  const db = marketingDb();
  const value = identifier.trim();
  let subscriber: Subscriber | null = null;
  if (/^[0-9a-f-]{36}$/u.test(value)) {
    const { data } = await db
      .from("marketing_subscribers")
      .select("*")
      .eq("id", value)
      .maybeSingle();
    subscriber = data as Subscriber | null;
  } else if (value.includes("@")) {
    subscriber = await findSubscriber(db, "email", value.toLowerCase());
  } else {
    const phone = normalizePhone(value, null);
    if (phone) subscriber = await findSubscriber(db, "phone_number", phone.e164);
  }
  const hash = identifierHash(value.includes("@") ? value.toLowerCase() : value);
  await db.from("marketing_deletion_requests").insert({ identifier_hash: hash });
  if (!subscriber) return { ok: true as const, found: false };
  if (subscriber.email && emailConfig().provider === "klaviyo")
    await klaviyoUnsubscribe(subscriber.email);
  const { error } = await db.rpc("marketing_delete_subscriber", {
    p_subscriber: subscriber.id,
    p_identifier_hash: hash,
    p_source: source.slice(0, 64),
  });
  if (error) throw new Error(error.message);
  return { ok: true as const, found: true };
}
