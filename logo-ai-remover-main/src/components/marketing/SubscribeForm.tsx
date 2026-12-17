"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BellRing, LoaderCircle, Mail } from "lucide-react";
import { PushOptIn } from "./PushOptIn";

const LANGS = [
  ["en", "English"],
  ["es", "Español"],
  ["fr", "Français"],
  ["de", "Deutsch"],
  ["pt", "Português"],
  ["ar", "العربية"],
  ["ja", "日本語"],
  ["ko", "한국어"],
] as const;

// Same wording as the server stores with each consent record (src/lib/server/marketing/validation.ts).
const CONSENT = {
  email:
    "Email me Bellix product news and tutorials, at most one promotional email a week. I can unsubscribe at any time.",
  whatsapp:
    "Send me Bellix updates on WhatsApp, at most one promotional message a week. Reply STOP to unsubscribe.",
};

const field =
  "w-full rounded-lg border border-white/25 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-white/45 outline-none focus:border-[#d0f471]";

export function SubscribeForm() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState("en");
  const [wantEmail, setWantEmail] = useState(true);
  const [wantWhatsApp, setWantWhatsApp] = useState(false);
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    // Only a default for the language picker; the visitor can change it.
    const browser = navigator.language?.slice(0, 2);
    if (LANGS.some(([code]) => code === browser)) setLanguage(browser);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const channels = [wantEmail && "email", wantWhatsApp && "whatsapp"].filter(Boolean);
    try {
      const response = await fetch("/api/marketing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: wantEmail ? email : "",
          phone: wantWhatsApp ? phone : "",
          country,
          language,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          channels,
          consent,
          source: "site_footer",
          company,
        }),
      });
      const body = await response.json().catch(() => ({}));
      setMessage({ ok: response.ok, text: body.message || body.error || "Something went wrong." });
      if (response.ok) {
        setEmail("");
        setPhone("");
        setConsent(false);
      }
    } catch {
      setMessage({ ok: false, text: "Network error. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="bellix-updates"
      className="border-t border-white/10 bg-[#0b0f0d] px-5 py-10 text-[#f2f1ee] sm:px-8"
    >
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 id="bellix-updates" className="text-2xl font-black tracking-tight">
            Get Bellix updates
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            News and tutorials about the Gemini Image Watermark Remover and the Gemini &amp; Veo
            Video Watermark Remover. At most one promotional message a week. Confirm by email or
            WhatsApp, and unsubscribe at any time.
          </p>
          <div className="mt-4">
            <PushOptIn />
          </div>
        </div>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" noValidate>
          <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2">
            <input
              type="checkbox"
              checked={wantEmail}
              onChange={(e) => setWantEmail(e.target.checked)}
              className="size-4 accent-[#d0f471]"
            />
            <Mail className="size-4" /> Email
          </label>
          {wantEmail && (
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              aria-label="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${field} sm:col-span-2`}
            />
          )}
          <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2">
            <input
              type="checkbox"
              checked={wantWhatsApp}
              onChange={(e) => setWantWhatsApp(e.target.checked)}
              className="size-4 accent-[#d0f471]"
            />
            <BellRing className="size-4" /> WhatsApp
          </label>
          {wantWhatsApp && (
            <input
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              aria-label="WhatsApp number with country code"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={`${field} sm:col-span-2`}
            />
          )}
          <label className="text-xs font-bold text-white/70">
            Country (optional)
            <input
              value={country}
              onChange={(e) => setCountry(e.target.value.toUpperCase().slice(0, 2))}
              placeholder="IN, US, GB…"
              aria-label="Country code"
              className={`${field} mt-1`}
            />
          </label>
          <label className="text-xs font-bold text-white/70">
            Language
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={`${field} mt-1`}
            >
              {LANGS.map(([code, name]) => (
                <option key={code} value={code} className="text-black">
                  {name}
                </option>
              ))}
            </select>
          </label>
          <input
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            name="company"
          />
          <label className="flex items-start gap-2 text-xs leading-relaxed text-white/75 sm:col-span-2">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[#d0f471]"
            />
            <span>
              {wantEmail && CONSENT.email} {wantWhatsApp && CONSENT.whatsapp} See the{" "}
              <a href="/privacy-policy" className="underline">
                privacy policy
              </a>
              .
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button
              disabled={busy || !consent || (!wantEmail && !wantWhatsApp)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#d0f471] px-5 py-2.5 text-sm font-black text-[#0b0f0d] disabled:opacity-50"
            >
              {busy && <LoaderCircle className="size-4 animate-spin" />} Subscribe
            </button>
            {message && (
              <p
                role="status"
                className={`text-sm ${message.ok ? "text-[#d0f471]" : "text-[#ffb4a6]"}`}
              >
                {message.text}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
