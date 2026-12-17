"use client";

import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, Megaphone } from "lucide-react";

const card = "rounded-xl border-2 border-[#111411] bg-white p-5 shadow-[5px_5px_0_#111411]";
const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#111411] bg-[#d0f471] px-3 py-2 text-sm font-black text-[#111411] shadow-[3px_3px_0_#111411] disabled:opacity-50";
const btnPlain =
  "rounded-md border-2 border-black bg-white px-2.5 py-1 text-xs font-black disabled:opacity-50";
const input = "w-full rounded-lg border-2 border-black bg-[#fbfaf6] px-3 py-2 text-sm";

type Tab = "overview" | "campaigns" | "subscribers" | "social" | "integrations";
type ChannelState = {
  ready: boolean;
  missing: string[];
  provider?: string;
  allowedCountries?: string[];
};
type Overview = {
  cards: Record<string, number | null>;
  byCountry: [string, number][];
  integrations: { sendingEnabled: boolean; tokens: { ready: boolean } } & Record<
    "email" | "push" | "whatsapp" | "sms",
    ChannelState
  >;
  templates: { key: string; label: string; product: string; languages: string[] }[];
};
type Campaign = {
  id: string;
  name: string;
  kind: string;
  channel: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  target_countries: string[] | null;
  campaign_analytics: { sent: number; delivered: number; failed: number; clicked: number } | null;
};
type Post = {
  id: string;
  network: string;
  product: string;
  caption: string;
  scheduled_for: string | null;
  status: string;
  link_url: string | null;
};
type Subscriber = {
  id: string;
  email: string | null;
  phone_number: string | null;
  country: string | null;
  language: string;
  subscription_channels: string[];
  consent_status: string;
  created_at: string;
};

async function api(path: string, body?: unknown) {
  const response = await fetch(`/api/admin/marketing${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

const CARD_LABELS: [string, string][] = [
  ["total", "Total subscribers"],
  ["email", "Email"],
  ["whatsapp", "WhatsApp"],
  ["sms", "SMS"],
  ["push", "Web push"],
  ["campaignsSent", "Campaigns sent"],
  ["sent", "Successful deliveries"],
  ["failed", "Failed deliveries"],
  ["unsubscribesLast30Days", "Unsubscribes (30 days)"],
  ["clickThroughRate", "Click-through rate %"],
];

export function MarketingCenter() {
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [subs, setSubs] = useState<{ rows: Subscriber[]; total: number; page: number }>({
    rows: [],
    total: 0,
    page: 0,
  });
  const [channelFilter, setChannelFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{
    html: string;
    subject: string;
    short: string;
    channel: string;
  } | null>(null);

  const refresh = useCallback(async () => {
    setError("");
    try {
      if (tab === "overview" || tab === "integrations" || !overview)
        setOverview(await api("?view=overview"));
      if (tab === "campaigns") setCampaigns((await api("?view=campaigns")).rows ?? []);
      if (tab === "social") setPosts((await api("?view=posts")).rows ?? []);
      if (tab === "subscribers")
        setSubs(
          await api(
            `?view=subscribers&page=${subs.page}${countryFilter ? `&country=${countryFilter}` : ""}`,
          ),
        );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, subs.page, countryFilter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function act(body: Record<string, unknown>, done?: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api("", body);
      if (done) setNotice(done);
      await refresh();
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${card} mt-6`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg border-2 border-black bg-[#d0f471]">
            <Megaphone className="size-5" />
          </span>
          <div>
            <h2 className="text-xl font-black">Global Marketing Center</h2>
            <p className="text-xs text-[#596158]">
              Consent-based only · at most one promotional message per subscriber per week ·{" "}
              <b>
                {overview?.integrations.sendingEnabled
                  ? "sending ENABLED"
                  : "sending OFF (MARKETING_SENDING_ENABLED)"}
              </b>
            </p>
          </div>
        </div>
        {busy && <LoaderCircle className="size-5 animate-spin" />}
      </div>
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Marketing sections">
        {(["overview", "campaigns", "subscribers", "social", "integrations"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg border-2 border-black px-3 py-1.5 text-sm font-black capitalize ${tab === t ? "bg-[#111411] text-white" : "bg-white"}`}
          >
            {t === "social" ? "Social scheduler" : t}
          </button>
        ))}
      </nav>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border-2 border-black bg-[#ffe1db] p-3 text-sm font-bold"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-lg border-2 border-black bg-[#eefbd0] p-3 text-sm font-bold"
        >
          {notice}
        </p>
      )}

      {tab === "overview" && overview && (
        <div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CARD_LABELS.map(([key, label]) => (
              <div key={key} className="rounded-lg border-2 border-black bg-[#fbfaf6] p-3">
                <p className="text-xs font-bold text-[#596158]">{label}</p>
                <p className="text-2xl font-black">{overview.cards[key] ?? "—"}</p>
              </div>
            ))}
          </div>
          <h3 className="mt-6 mb-2 font-black">Subscribers by country</h3>
          {overview.byCountry.length ? (
            <div className="flex flex-wrap gap-2">
              {overview.byCountry.map(([country, n]) => (
                <span
                  key={country}
                  className="rounded-md border-2 border-black px-2 py-1 text-xs font-bold"
                >
                  {country}: {n}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#687068]">No confirmed subscribers yet.</p>
          )}
        </div>
      )}

      {tab === "campaigns" && (
        <div className="space-y-6">
          <CampaignForm
            templates={overview?.templates ?? []}
            busy={busy}
            onSave={(campaign) =>
              act(
                { action: "save_campaign", campaign },
                "Draft saved. Preview it, then approve it to schedule.",
              )
            }
          />
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <h3 className="font-black">Campaign manager</h3>
              {["all", "email", "sms", "whatsapp", "push"].map((c) => (
                <button
                  key={c}
                  onClick={() => setChannelFilter(c)}
                  className={`${btnPlain} ${channelFilter === c ? "bg-[#d0f471]" : ""}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="divide-y divide-[#d8ddd4]">
              {campaigns
                .filter((c) => channelFilter === "all" || c.channel === channelFilter)
                .map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-bold">
                        {c.name}{" "}
                        <span className="text-xs font-normal text-[#596158]">
                          · {c.channel} · {c.kind}
                        </span>
                      </p>
                      <p className="text-xs text-[#687068]">
                        <b>{c.status}</b>
                        {c.starts_at && ` · starts ${new Date(c.starts_at).toLocaleString()}`}
                        {c.target_countries?.length
                          ? ` · ${c.target_countries.join(", ")}`
                          : " · all countries"}
                        {c.campaign_analytics &&
                          ` · sent ${c.campaign_analytics.sent}, failed ${c.campaign_analytics.failed}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        className={btnPlain}
                        disabled={busy}
                        onClick={async () => setPreview(await act({ action: "preview", id: c.id }))}
                      >
                        Preview
                      </button>
                      {c.status === "draft" && (
                        <button
                          className={btnPlain}
                          disabled={busy}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Approve "${c.name}"? It will send to every eligible, consenting subscriber from its start time.`,
                              )
                            )
                              void act({ action: "approve", id: c.id }, "Approved and scheduled.");
                          }}
                        >
                          Approve
                        </button>
                      )}
                      {["approved", "sending"].includes(c.status) && (
                        <button
                          className={btnPlain}
                          disabled={busy}
                          onClick={() => void act({ action: "pause", id: c.id }, "Paused.")}
                        >
                          Pause
                        </button>
                      )}
                      {c.status === "paused" && (
                        <button
                          className={btnPlain}
                          disabled={busy}
                          onClick={() => void act({ action: "resume", id: c.id }, "Resumed.")}
                        >
                          Resume
                        </button>
                      )}
                      {["draft", "approved", "sending", "paused"].includes(c.status) && (
                        <button
                          className={btnPlain}
                          disabled={busy}
                          onClick={() =>
                            window.confirm("Cancel this campaign?") &&
                            void act({ action: "cancel", id: c.id }, "Cancelled.")
                          }
                        >
                          Cancel
                        </button>
                      )}
                      {c.channel === "email" && (
                        <button
                          className={btnPlain}
                          disabled={busy}
                          onClick={() => {
                            const to = window.prompt("Send a test of this email to:");
                            if (to)
                              void act(
                                { action: "test_send", id: c.id, to },
                                `Test sent to ${to}.`,
                              );
                          }}
                        >
                          Test send
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              {!campaigns.length && (
                <p className="py-4 text-sm text-[#687068]">No campaigns yet.</p>
              )}
            </div>
          </div>
          {preview && (
            <div className="rounded-lg border-2 border-black p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-black">
                  Preview ({preview.channel}) —{" "}
                  {preview.channel === "email" ? preview.subject : preview.short}
                </p>
                <button className={btnPlain} onClick={() => setPreview(null)}>
                  Close
                </button>
              </div>
              <iframe
                title="Campaign preview"
                sandbox=""
                srcDoc={preview.html}
                className="h-[520px] w-full rounded border"
              />
            </div>
          )}
        </div>
      )}

      {tab === "subscribers" && (
        <div>
          <div className="mb-3 flex flex-wrap items-end gap-3">
            <label className="text-sm font-bold">
              Country (ISO code)
              <input
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value.toUpperCase().slice(0, 2))}
                className={`${input} mt-1 w-24`}
                placeholder="IN"
              />
            </label>
            <p className="text-sm text-[#596158]">
              {subs.total} subscribers · personal data is masked
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-black">
                  {["Email", "Phone", "Country", "Lang", "Channels", "Status", "Joined"].map(
                    (h) => (
                      <th key={h} className="py-2 pr-3">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {subs.rows.map((s) => (
                  <tr key={s.id} className="border-b border-[#d8ddd4]">
                    <td className="py-2 pr-3">{s.email ?? "—"}</td>
                    <td className="pr-3">{s.phone_number ?? "—"}</td>
                    <td className="pr-3">{s.country ?? "—"}</td>
                    <td className="pr-3">{s.language}</td>
                    <td className="pr-3">{s.subscription_channels.join(", ")}</td>
                    <td className="pr-3">{s.consent_status}</td>
                    <td>{new Date(s.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              className={btnPlain}
              disabled={subs.page === 0}
              onClick={() => setSubs((s) => ({ ...s, page: s.page - 1 }))}
            >
              Previous
            </button>
            <button
              className={btnPlain}
              disabled={(subs.page + 1) * 50 >= subs.total}
              onClick={() => setSubs((s) => ({ ...s, page: s.page + 1 }))}
            >
              Next
            </button>
          </div>
          <form
            className="mt-6 flex flex-wrap items-end gap-3 rounded-lg border-2 border-black p-3"
            onSubmit={(e) => {
              e.preventDefault();
              const value = new FormData(e.currentTarget).get("identifier") as string;
              if (
                window.confirm(
                  `Permanently erase all marketing data for ${value}? A hashed consent record is kept.`,
                )
              )
                void act(
                  { action: "erase_subscriber", identifier: value },
                  "Erasure request processed.",
                );
            }}
          >
            <label className="flex-1 text-sm font-bold">
              Deletion request (email, phone or subscriber id)
              <input name="identifier" required className={`${input} mt-1`} />
            </label>
            <button className={btn} disabled={busy}>
              Erase subscriber
            </button>
          </form>
        </div>
      )}

      {tab === "social" && (
        <div className="space-y-5">
          <p className="rounded-lg border-2 border-black bg-[#fff8d6] p-3 text-sm">
            Metricool is not connected through an API in this build. Draft and approve posts here,
            then schedule the approved copy in Metricool and mark it published.
          </p>
          <PostForm
            busy={busy}
            onSave={(post) => act({ action: "save_post", post }, "Post draft saved.")}
          />
          <div className="divide-y divide-[#d8ddd4]">
            {posts.map((p) => (
              <div key={p.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase text-[#596158]">
                    {p.network} · {p.product} · <b>{p.status}</b>
                    {p.scheduled_for && ` · ${new Date(p.scheduled_for).toLocaleString()}`}
                  </p>
                  <p className="whitespace-pre-wrap text-sm">{p.caption}</p>
                </div>
                <div className="flex gap-2">
                  {p.status === "draft" && (
                    <button
                      className={btnPlain}
                      onClick={() =>
                        void act(
                          { action: "post_status", id: p.id, status: "approved" },
                          "Approved.",
                        )
                      }
                    >
                      Approve
                    </button>
                  )}
                  {p.status === "approved" && (
                    <button
                      className={btnPlain}
                      onClick={() =>
                        void act(
                          { action: "post_status", id: p.id, status: "published" },
                          "Marked published.",
                        )
                      }
                    >
                      Mark published
                    </button>
                  )}
                  {["draft", "approved"].includes(p.status) && (
                    <button
                      className={btnPlain}
                      onClick={() =>
                        void act(
                          { action: "post_status", id: p.id, status: "cancelled" },
                          "Cancelled.",
                        )
                      }
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!posts.length && <p className="py-4 text-sm text-[#687068]">No posts yet.</p>}
          </div>
        </div>
      )}

      {tab === "integrations" && overview && (
        <div className="grid gap-3 sm:grid-cols-2">
          {(["email", "push", "whatsapp", "sms"] as const).map((ch) => {
            const s = overview.integrations[ch];
            return (
              <div key={ch} className="rounded-lg border-2 border-black p-3">
                <p className="font-black capitalize">
                  {ch} {s.provider ? `(${s.provider})` : ""} —{" "}
                  {s.ready ? "configured" : "not configured"}
                </p>
                {!s.ready && (
                  <p className="mt-1 text-xs text-[#596158]">Missing: {s.missing.join(", ")}</p>
                )}
                {ch === "sms" && (
                  <p className="mt-1 text-xs text-[#596158]">
                    Allowed countries: {s.allowedCountries?.join(", ") || "none"}
                  </p>
                )}
              </div>
            );
          })}
          <div className="rounded-lg border-2 border-black p-3">
            <p className="font-black">Link signing</p>
            <p className="text-xs text-[#596158]">
              {overview.integrations.tokens.ready
                ? "MARKETING_TOKEN_SECRET set"
                : "Set MARKETING_TOKEN_SECRET (32+ characters)"}
            </p>
          </div>
          <p className="text-xs text-[#596158] sm:col-span-2">
            "Configured" means the environment variables exist. It does not prove the provider
            accepted the credentials: send a test before approving a campaign.
          </p>
        </div>
      )}
    </section>
  );
}

function CampaignForm({
  templates,
  busy,
  onSave,
}: {
  templates: Overview["templates"];
  busy: boolean;
  onSave: (campaign: Record<string, unknown>) => Promise<unknown>;
}) {
  const [form, setForm] = useState({
    name: "",
    kind: "promotional",
    channel: "email",
    template: "image",
    whatsappTemplate: "",
    countries: "",
    startsAt: "",
    sendWindowStart: 10,
    sendWindowEnd: 19,
  });
  const set = (key: string, value: string | number) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <form
      className="grid gap-3 rounded-lg border-2 border-black p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave({
          name: form.name,
          kind: form.kind,
          channel: form.channel,
          template: form.template,
          whatsappTemplate: form.whatsappTemplate,
          targetCountries: form.countries
            .split(",")
            .map((c) => c.trim().toUpperCase())
            .filter(Boolean),
          startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : undefined,
          sendWindowStart: Number(form.sendWindowStart),
          sendWindowEnd: Number(form.sendWindowEnd),
        });
      }}
    >
      <h3 className="font-black sm:col-span-2">Create campaign</h3>
      <label className="text-sm font-bold">
        Name
        <input
          required
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          className={`${input} mt-1`}
        />
      </label>
      <label className="text-sm font-bold">
        Template
        <select
          value={form.template}
          onChange={(e) => set("template", e.target.value)}
          className={`${input} mt-1`}
        >
          {templates.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label} ({t.languages.join(", ")})
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold">
        Channel
        <select
          value={form.channel}
          onChange={(e) => set("channel", e.target.value)}
          className={`${input} mt-1`}
        >
          <option value="email">Email</option>
          <option value="push">Web push</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="sms">SMS</option>
        </select>
      </label>
      <label className="text-sm font-bold">
        Type
        <select
          value={form.kind}
          onChange={(e) => set("kind", e.target.value)}
          className={`${input} mt-1`}
        >
          <option value="promotional">Promotional</option>
          <option value="educational">Educational</option>
          <option value="product_update">Product update</option>
          <option value="newsletter">Newsletter</option>
        </select>
      </label>
      {form.channel === "whatsapp" && (
        <label className="text-sm font-bold sm:col-span-2">
          Approved WhatsApp template name (must exist in Meta for each target language)
          <input
            value={form.whatsappTemplate}
            onChange={(e) => set("whatsappTemplate", e.target.value)}
            className={`${input} mt-1`}
            placeholder="bellix_image_weekly"
          />
        </label>
      )}
      <label className="text-sm font-bold">
        Countries (comma-separated ISO codes, empty = all)
        <input
          value={form.countries}
          onChange={(e) => set("countries", e.target.value)}
          className={`${input} mt-1`}
          placeholder="IN, US, GB"
        />
      </label>
      <label className="text-sm font-bold">
        Start (your local time)
        <input
          type="datetime-local"
          value={form.startsAt}
          onChange={(e) => set("startsAt", e.target.value)}
          className={`${input} mt-1`}
        />
      </label>
      <label className="text-sm font-bold">
        Send window start (subscriber's local hour)
        <input
          type="number"
          min={0}
          max={23}
          value={form.sendWindowStart}
          onChange={(e) => set("sendWindowStart", e.target.value)}
          className={`${input} mt-1`}
        />
      </label>
      <label className="text-sm font-bold">
        Send window end
        <input
          type="number"
          min={1}
          max={24}
          value={form.sendWindowEnd}
          onChange={(e) => set("sendWindowEnd", e.target.value)}
          className={`${input} mt-1`}
        />
      </label>
      <div className="sm:col-span-2">
        <button className={btn} disabled={busy}>
          Save draft
        </button>
      </div>
    </form>
  );
}

function PostForm({
  busy,
  onSave,
}: {
  busy: boolean;
  onSave: (post: Record<string, unknown>) => Promise<unknown>;
}) {
  const [form, setForm] = useState({
    network: "instagram",
    product: "image",
    caption: "",
    linkUrl: "https://www.bellix.us/image",
    scheduledFor: "",
  });
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <form
      className="grid gap-3 rounded-lg border-2 border-black p-4 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave({
          ...form,
          scheduledFor: form.scheduledFor ? new Date(form.scheduledFor).toISOString() : undefined,
        }).then(() => set("caption", ""));
      }}
    >
      <label className="text-sm font-bold">
        Network
        <select
          value={form.network}
          onChange={(e) => set("network", e.target.value)}
          className={`${input} mt-1`}
        >
          {[
            "instagram",
            "facebook",
            "linkedin",
            "x",
            "threads",
            "youtube",
            "tiktok",
            "pinterest",
          ].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold">
        Product
        <select
          value={form.product}
          onChange={(e) => {
            set("product", e.target.value);
            set(
              "linkUrl",
              e.target.value === "video"
                ? "https://www.bellix.us/video"
                : "https://www.bellix.us/image",
            );
          }}
          className={`${input} mt-1`}
        >
          <option value="image">Gemini Image Watermark Remover</option>
          <option value="video">Gemini / Veo Video Watermark Remover</option>
          <option value="general">General</option>
        </select>
      </label>
      <label className="text-sm font-bold">
        Planned time
        <input
          type="datetime-local"
          value={form.scheduledFor}
          onChange={(e) => set("scheduledFor", e.target.value)}
          className={`${input} mt-1`}
        />
      </label>
      <label className="text-sm font-bold sm:col-span-3">
        Caption
        <textarea
          required
          rows={3}
          value={form.caption}
          onChange={(e) => set("caption", e.target.value)}
          className={`${input} mt-1`}
        />
      </label>
      <div className="sm:col-span-3">
        <button className={btn} disabled={busy}>
          Save post draft
        </button>
      </div>
    </form>
  );
}
