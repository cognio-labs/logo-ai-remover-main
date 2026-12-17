import { NextRequest } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/server/admin-auth";
import {
  channelStatus,
  emailConfig,
  LANGUAGES,
  type Language,
} from "@/lib/server/marketing/config";
import {
  campaignFooter,
  pick,
  renderEmail,
  TEMPLATES,
  type LocalizedContent,
} from "@/lib/server/marketing/content";
import { sendEmailResend } from "@/lib/server/marketing/providers";
import { eraseSubscriber, marketingDb } from "@/lib/server/marketing/store";
import { isValidCountry } from "@/lib/server/marketing/validation";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const maskEmail = (email: string | null) => {
  if (!email) return null;
  const [user, domain] = email.split("@");
  return `${user.slice(0, 2)}${"•".repeat(Math.max(1, Math.min(6, user.length - 2)))}@${domain}`;
};
const maskPhone = (phone: string | null) =>
  phone ? `${phone.slice(0, 3)}•••••${phone.slice(-2)}` : null;

type CountQuery = ReturnType<ReturnType<ReturnType<typeof marketingDb>["from"]>["select"]>;

async function count(table: string, filter?: (q: CountQuery) => CountQuery) {
  let query = marketingDb().from(table).select("*", { count: "exact", head: true });
  if (filter) query = filter(query);
  const { count: n, error } = await query;
  if (error) throw new Error(`${table}: ${error.message}`);
  return n ?? 0;
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthenticated(req)) return json({ error: "Admin sign-in required." }, 401);
  const view = req.nextUrl.searchParams.get("view") ?? "overview";
  const db = marketingDb();
  try {
    if (view === "overview") {
      const since = new Date(Date.now() - 30 * 86400_000).toISOString();
      const [
        total,
        email,
        whatsapp,
        sms,
        push,
        pending,
        unsubscribed,
        unsub30,
        campaignsSent,
        sent,
        delivered,
        failed,
        clicked,
      ] = await Promise.all([
        count("marketing_subscribers", (q) => q.eq("consent_status", "confirmed")),
        count("email_subscribers", (q) => q.eq("status", "confirmed")),
        count("whatsapp_subscribers", (q) => q.eq("status", "confirmed")),
        count("sms_subscribers", (q) => q.eq("status", "confirmed")),
        count("push_subscribers", (q) => q.eq("status", "confirmed")),
        count("marketing_subscribers", (q) => q.eq("consent_status", "pending")),
        count("marketing_subscribers", (q) => q.eq("consent_status", "unsubscribed")),
        count("marketing_consents", (q) => q.eq("action", "unsubscribed").gte("created_at", since)),
        count("marketing_campaigns", (q) => q.in("status", ["sending", "completed"])),
        count("campaign_deliveries", (q) =>
          q.in("status", ["sent", "delivered", "opened", "clicked"]),
        ),
        count("campaign_deliveries", (q) => q.in("status", ["delivered", "opened", "clicked"])),
        count("campaign_deliveries", (q) => q.in("status", ["failed", "bounced"])),
        count("campaign_deliveries", (q) => q.eq("status", "clicked")),
      ]);
      const { data: countries } = await db
        .from("marketing_subscribers")
        .select("country")
        .eq("consent_status", "confirmed")
        .limit(5000);
      const byCountry: Record<string, number> = {};
      for (const row of countries ?? []) {
        const key = (row as { country: string | null }).country ?? "Unknown";
        byCountry[key] = (byCountry[key] ?? 0) + 1;
      }
      return json({
        cards: {
          total,
          email,
          whatsapp,
          sms,
          push,
          pending,
          unsubscribed,
          unsubscribesLast30Days: unsub30,
          campaignsSent,
          sent,
          delivered,
          failed,
          // Clicks are only known when a provider reports them back; treat as a lower bound.
          clickThroughRate: sent ? Math.round((clicked / sent) * 1000) / 10 : null,
        },
        byCountry: Object.entries(byCountry).sort((a, b) => b[1] - a[1]),
        integrations: channelStatus(),
        templates: Object.entries(TEMPLATES).map(([key, t]) => ({
          key,
          label: t.label,
          product: t.product,
          languages: Object.keys(t.content),
        })),
      });
    }
    if (view === "subscribers") {
      const page = Math.max(0, Number(req.nextUrl.searchParams.get("page") ?? 0) || 0);
      const country = req.nextUrl.searchParams.get("country");
      let query = db
        .from("marketing_subscribers")
        .select(
          "id, email, phone_number, country, language, timezone, subscription_channels, consent_status, consent_timestamp, unsubscribe_timestamp, created_at",
          { count: "exact" },
        )
        .order("created_at", { ascending: false })
        .range(page * 50, page * 50 + 49);
      if (country && /^[A-Z]{2}$/u.test(country)) query = query.eq("country", country);
      const { data, count: total, error } = await query;
      if (error) throw new Error(error.message);
      // Personal data stays masked in the dashboard.
      return json({
        total,
        page,
        rows: ((data ?? []) as { email: string | null; phone_number: string | null }[]).map(
          (r) => ({
            ...r,
            email: maskEmail(r.email),
            phone_number: maskPhone(r.phone_number),
          }),
        ),
      });
    }
    if (view === "campaigns") {
      const { data, error } = await db
        .from("marketing_campaigns")
        .select("*, campaign_analytics(*)")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw new Error(error.message);
      return json({ rows: data });
    }
    if (view === "posts") {
      const { data, error } = await db
        .from("social_media_posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw new Error(error.message);
      return json({ rows: data });
    }
    return json({ error: "Unknown view." }, 400);
  } catch (error) {
    console.error("[admin marketing]", error);
    return json(
      {
        error:
          "Could not load marketing data. Has migration 202612170001_marketing.sql been applied?",
      },
      503,
    );
  }
}

const contentSchema = z.object({
  subject: z.string().min(1).max(150),
  preheader: z.string().max(200).optional(),
  heading: z.string().min(1).max(150),
  body: z.string().min(1).max(3000),
  cta: z.string().min(1).max(60),
  url: z
    .string()
    .url()
    .refine((u) => u.startsWith("https://www.bellix.us/"), "Links must point to www.bellix.us"),
  short: z.string().min(1).max(140),
});

const campaignSchema = z.object({
  name: z.string().trim().min(1).max(120),
  kind: z.enum(["promotional", "product_update", "educational", "newsletter"]),
  channel: z.enum(["email", "sms", "whatsapp", "push"]),
  template: z.string().optional(),
  content: z.record(z.enum(LANGUAGES), contentSchema).optional(),
  whatsappTemplate: z
    .string()
    .regex(/^[a-z0-9_]{1,512}$/u)
    .optional()
    .or(z.literal("")),
  targetCountries: z.array(z.string().toUpperCase().refine(isValidCountry)).max(250).optional(),
  targetLanguages: z.array(z.enum(LANGUAGES)).max(8).optional(),
  startsAt: z.string().datetime({ offset: true }).optional(),
  endsAt: z.string().datetime({ offset: true }).optional(),
  sendWindowStart: z.number().int().min(0).max(23).default(10),
  sendWindowEnd: z.number().int().min(1).max(24).default(19),
});

const postSchema = z.object({
  network: z.enum([
    "instagram",
    "facebook",
    "linkedin",
    "x",
    "threads",
    "youtube",
    "tiktok",
    "pinterest",
  ]),
  product: z.enum(["image", "video", "general"]),
  caption: z.string().trim().min(1).max(3000),
  mediaUrl: z.string().url().startsWith("https://").optional().or(z.literal("")),
  linkUrl: z.string().url().startsWith("https://www.bellix.us/").optional().or(z.literal("")),
  scheduledFor: z.string().datetime({ offset: true }).optional(),
});

const toLanguage = (value: unknown): Language =>
  (LANGUAGES as readonly unknown[]).includes(value) ? (value as Language) : "en";

const TRANSITIONS: Record<string, { from: string[]; to: string }> = {
  pause: { from: ["approved", "sending"], to: "paused" },
  resume: { from: ["paused"], to: "sending" },
  cancel: { from: ["draft", "approved", "sending", "paused"], to: "cancelled" },
};

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated(req)) return json({ error: "Admin sign-in required." }, 401);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.action !== "string") return json({ error: "Missing action." }, 400);
  const db = marketingDb();
  try {
    switch (body.action) {
      case "save_campaign": {
        const parsed = campaignSchema.safeParse(body.campaign);
        if (!parsed.success)
          return json({ error: parsed.error.issues[0]?.message ?? "Invalid campaign." }, 400);
        const c = parsed.data;
        const content: LocalizedContent | undefined = c.content?.en
          ? (c.content as LocalizedContent)
          : c.template && TEMPLATES[c.template]
            ? TEMPLATES[c.template].content
            : undefined;
        if (!content) return json({ error: "Choose a template or write English content." }, 400);
        if (c.sendWindowEnd <= c.sendWindowStart)
          return json({ error: "Send window end must be after its start." }, 400);
        const row = {
          name: c.name,
          kind: c.kind,
          channel: c.channel,
          product: c.template ? (TEMPLATES[c.template]?.product ?? "general") : "general",
          content,
          whatsapp_template: c.whatsappTemplate || null,
          target_countries: c.targetCountries?.length ? c.targetCountries : null,
          target_languages: c.targetLanguages?.length ? c.targetLanguages : null,
          starts_at: c.startsAt ?? null,
          ends_at: c.endsAt ?? null,
          send_window_start: c.sendWindowStart,
          send_window_end: c.sendWindowEnd,
        };
        if (typeof body.id === "string") {
          const { data, error } = await db
            .from("marketing_campaigns")
            .update(row)
            .eq("id", body.id)
            .eq("status", "draft")
            .select("id");
          if (error) throw new Error(error.message);
          if (!data?.length) return json({ error: "Only drafts can be edited." }, 409);
          return json({ ok: true, id: body.id });
        }
        const { data, error } = await db
          .from("marketing_campaigns")
          .insert(row)
          .select("id")
          .single();
        if (error) throw new Error(error.message);
        return json({ ok: true, id: data.id });
      }
      case "approve": {
        const { data: c } = await db
          .from("marketing_campaigns")
          .select("status, starts_at, ends_at, channel, whatsapp_template")
          .eq("id", body.id)
          .maybeSingle();
        if (!c || c.status !== "draft") return json({ error: "Only drafts can be approved." }, 409);
        if (!c.starts_at) return json({ error: "Set a start time before approving." }, 400);
        if (c.channel === "whatsapp" && !c.whatsapp_template)
          return json({ error: "Set the approved WhatsApp template name first." }, 400);
        const endsAt =
          c.ends_at ?? new Date(new Date(c.starts_at).getTime() + 3 * 86400_000).toISOString();
        const { error } = await db
          .from("marketing_campaigns")
          .update({
            status: "approved",
            approved_at: new Date().toISOString(),
            approved_by: "admin",
            ends_at: endsAt,
          })
          .eq("id", body.id)
          .eq("status", "draft");
        if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      case "pause":
      case "resume":
      case "cancel": {
        const t = TRANSITIONS[body.action];
        const { data, error } = await db
          .from("marketing_campaigns")
          .update({ status: t.to })
          .eq("id", body.id)
          .in("status", t.from)
          .select("id");
        if (error) throw new Error(error.message);
        if (!data?.length)
          return json({ error: `Cannot ${body.action} this campaign in its current state.` }, 409);
        return json({ ok: true });
      }
      case "preview": {
        const { data: c } = await db
          .from("marketing_campaigns")
          .select("content, channel")
          .eq("id", body.id)
          .maybeSingle();
        if (!c) return json({ error: "Campaign not found." }, 404);
        const language = toLanguage(body.language);
        const message = pick(c.content as LocalizedContent, language);
        const rendered = renderEmail({
          language,
          ...message,
          footerLines: campaignFooter(
            language,
            emailConfig().postalAddress || "[postal address not set]",
          ),
          unsubscribeUrl: "https://www.bellix.us/subscription",
        });
        return json({
          ok: true,
          channel: c.channel,
          subject: message.subject,
          short: message.short,
          html: rendered.html,
        });
      }
      case "test_send": {
        const to = z.string().email().safeParse(body.to);
        if (!to.success) return json({ error: "Enter a valid test address." }, 400);
        const { data: c } = await db
          .from("marketing_campaigns")
          .select("content, name")
          .eq("id", body.id)
          .maybeSingle();
        if (!c) return json({ error: "Campaign not found." }, 404);
        const cfg = emailConfig();
        if (!cfg.postalAddress) return json({ error: "Set MARKETING_POSTAL_ADDRESS first." }, 400);
        const language = toLanguage(body.language);
        const message = pick(c.content as LocalizedContent, language);
        const rendered = renderEmail({
          language,
          ...message,
          footerLines: campaignFooter(language, cfg.postalAddress),
          unsubscribeUrl: "https://www.bellix.us/subscription",
        });
        const result = await sendEmailResend({
          to: to.data,
          subject: `[TEST] ${message.subject}`,
          ...rendered,
        });
        return result.ok ? json({ ok: true }) : json({ error: result.error }, 502);
      }
      case "save_post": {
        const parsed = postSchema.safeParse(body.post);
        if (!parsed.success)
          return json({ error: parsed.error.issues[0]?.message ?? "Invalid post." }, 400);
        const p = parsed.data;
        const { data, error } = await db
          .from("social_media_posts")
          .insert({
            network: p.network,
            product: p.product,
            caption: p.caption,
            media_url: p.mediaUrl || null,
            link_url: p.linkUrl || null,
            scheduled_for: p.scheduledFor ?? null,
          })
          .select("id")
          .single();
        if (error) throw new Error(error.message);
        return json({ ok: true, id: data.id });
      }
      case "post_status": {
        const next = z.enum(["approved", "published", "cancelled"]).safeParse(body.status);
        if (!next.success) return json({ error: "Invalid status." }, 400);
        const from =
          next.data === "approved"
            ? ["draft"]
            : next.data === "published"
              ? ["approved"]
              : ["draft", "approved"];
        const { data, error } = await db
          .from("social_media_posts")
          .update({
            status: next.data,
            ...(next.data === "approved" ? { approved_at: new Date().toISOString() } : {}),
          })
          .eq("id", body.id)
          .in("status", from)
          .select("id");
        if (error) throw new Error(error.message);
        if (!data?.length)
          return json({ error: "That change is not allowed from the post's current status." }, 409);
        return json({ ok: true });
      }
      case "erase_subscriber": {
        const identifier = z.string().trim().min(3).max(254).safeParse(body.identifier);
        if (!identifier.success)
          return json({ error: "Enter an email, phone number or subscriber id." }, 400);
        const result = await eraseSubscriber(identifier.data, "admin_request");
        return json(result);
      }
      default:
        return json({ error: "Unknown action." }, 400);
    }
  } catch (error) {
    console.error("[admin marketing]", error);
    return json({ error: "The action failed. Check the server logs." }, 500);
  }
}
