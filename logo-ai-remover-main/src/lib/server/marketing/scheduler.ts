// Delivers approved campaigns. Called by the hourly schedule. Every gate is checked in the
// database (approval, consent, channel, send window, weekly limit, duplicates) by
// bellix.marketing_claim_delivery, so overlapping runs cannot double-send.
import { createHash } from "node:crypto";
import {
  channelStatus,
  emailConfig,
  sendingEnabled,
  SITE_URL,
  type Channel,
  type Language,
} from "./config";
import { campaignFooter, pick, renderEmail, type LocalizedContent } from "./content";
import {
  klaviyoCampaignEvent,
  sendEmailResend,
  sendPush,
  sendSms,
  sendWhatsAppTemplate,
  type SendResult,
} from "./providers";
import { marketingDb, unsubscribeUrl, whatsappLanguage } from "./store";

type Campaign = {
  id: string;
  name: string;
  channel: Channel;
  status: string;
  content: LocalizedContent;
  whatsapp_template: string | null;
  ends_at: string | null;
};
type Recipient = {
  subscriber_id: string;
  email: string | null;
  phone_number: string | null;
  language: Language;
  onesignal_subscription_id: string | null;
};

const MAX_PER_RUN = 500;
// Stay well inside the function time limit.
const RUN_BUDGET_MS = 240_000;

export async function runScheduledCampaigns(now = new Date()) {
  const db = marketingDb();
  const started = Date.now();
  const summary: Record<string, unknown> = {
    at: now.toISOString(),
    sendingEnabled: sendingEnabled(),
    campaigns: [],
  };
  if (!sendingEnabled()) {
    summary.skipped = "MARKETING_SENDING_ENABLED is not true";
    return summary;
  }
  const ready = channelStatus();

  // Close out campaigns whose window has ended.
  await db
    .from("marketing_campaigns")
    .update({ status: "completed" })
    .in("status", ["approved", "sending"])
    .lt("ends_at", now.toISOString());

  const { data: campaigns, error } = await db
    .from("marketing_campaigns")
    .select("id, name, channel, status, content, whatsapp_template, ends_at")
    .in("status", ["approved", "sending"])
    .lte("starts_at", now.toISOString())
    .order("starts_at", { ascending: true });
  if (error) throw new Error(error.message);

  let budget = MAX_PER_RUN;
  for (const campaign of (campaigns ?? []) as Campaign[]) {
    const report = {
      id: campaign.id,
      name: campaign.name,
      channel: campaign.channel,
      sent: 0,
      failed: 0,
      skipped: "",
    };
    (summary.campaigns as unknown[]).push(report);
    if (!ready[campaign.channel].ready) {
      report.skipped = `channel not configured: ${ready[campaign.channel].missing.join(", ")}`;
      continue;
    }
    if (campaign.channel === "whatsapp" && !campaign.whatsapp_template) {
      report.skipped = "no approved WhatsApp template set";
      continue;
    }
    if (campaign.status === "approved") {
      await db
        .from("marketing_campaigns")
        .update({ status: "sending" })
        .eq("id", campaign.id)
        .eq("status", "approved");
    }
    while (budget > 0 && Date.now() - started < RUN_BUDGET_MS) {
      const { data: due, error: dueError } = await db.rpc("marketing_due_recipients", {
        p_campaign: campaign.id,
        p_limit: Math.min(50, budget),
      });
      if (dueError) throw new Error(dueError.message);
      const recipients = (due ?? []) as Recipient[];
      if (!recipients.length) break;
      for (const recipient of recipients) {
        const { data: deliveryId, error: claimError } = await db.rpc("marketing_claim_delivery", {
          p_campaign: campaign.id,
          p_subscriber: recipient.subscriber_id,
        });
        if (claimError) throw new Error(claimError.message);
        if (!deliveryId) continue; // someone else claimed it, or no longer eligible
        budget -= 1;
        let result: SendResult;
        try {
          result = await deliver(campaign, recipient, deliveryId as number);
        } catch (err) {
          result = { ok: false, error: err instanceof Error ? err.message : "send failed" };
        }
        await db
          .from("campaign_deliveries")
          .update(
            result.ok
              ? { status: "sent", provider_message_id: result.id }
              : { status: "failed", error: result.error.slice(0, 500) },
          )
          .eq("id", deliveryId);
        if (result.ok) report.sent += 1;
        else report.failed += 1;
      }
    }
    await db.rpc("marketing_refresh_analytics", { p_campaign: campaign.id });
  }
  return summary;
}

async function deliver(campaign: Campaign, r: Recipient, deliveryId: number): Promise<SendResult> {
  const message = pick(campaign.content, r.language);
  const key = `campaign-${campaign.id}-${r.subscriber_id}`;
  switch (campaign.channel) {
    case "email": {
      if (!r.email) return { ok: false, error: "no email" };
      const cfg = emailConfig();
      const unsub = unsubscribeUrl(r.subscriber_id, "email");
      if (cfg.provider === "klaviyo") {
        return klaviyoCampaignEvent({
          email: r.email,
          uniqueId: key,
          properties: {
            subject: message.subject,
            preheader: message.preheader ?? "",
            heading: message.heading,
            body: message.body,
            cta: message.cta,
            url: message.url,
            language: r.language,
            campaign_id: campaign.id,
            bellix_unsubscribe_url: unsub,
          },
        });
      }
      const rendered = renderEmail({
        language: r.language,
        heading: message.heading,
        body: message.body,
        cta: message.cta,
        url: message.url,
        preheader: message.preheader,
        footerLines: campaignFooter(r.language, cfg.postalAddress),
        unsubscribeUrl: unsub,
      });
      return sendEmailResend({
        to: r.email,
        subject: message.subject,
        ...rendered,
        unsubscribeUrl: unsub,
        idempotencyKey: key,
      });
    }
    case "push": {
      if (!r.onesignal_subscription_id) return { ok: false, error: "no push subscription" };
      return sendPush({
        subscriptionId: r.onesignal_subscription_id,
        heading: message.heading,
        message: message.short,
        url: message.url,
        idempotencyKey: uuidFrom(key),
      });
    }
    case "whatsapp": {
      if (!r.phone_number || !campaign.whatsapp_template)
        return { ok: false, error: "no phone or template" };
      return sendWhatsAppTemplate({
        to: r.phone_number,
        template: campaign.whatsapp_template,
        language: whatsappLanguage(r.language),
      });
    }
    case "sms": {
      if (!r.phone_number) return { ok: false, error: "no phone" };
      const body = `Bellix: ${message.short} ${shortUrl(message.url)} Reply STOP to opt out.`;
      return sendSms({
        to: r.phone_number,
        body,
        statusCallback: `${SITE_URL}/api/marketing/webhooks/twilio?d=${deliveryId}`,
      });
    }
  }
}

function shortUrl(url: string) {
  return url.split("?")[0];
}

// OneSignal idempotency keys must be UUIDs; derive a stable one from the delivery key.
function uuidFrom(value: string) {
  const hex = createHash("sha256").update(value).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
