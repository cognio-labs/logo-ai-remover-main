# Bellix Global Marketing Center: report

Branch: `feature/marketing-center` (from `origin/main` cd7f83f). Nothing committed, pushed, deployed, migrated or sent.

## What exists now (code)

| Area | Status |
|---|---|
| Supabase migration `supabase/migrations/202612170001_marketing.sql` | Written. Tested locally in PGlite (33/33 checks). **Not applied to production.** |
| Sign-up API, double opt-in, confirm/unsubscribe pages (`/subscription`) | Written, type-checked |
| Footer sign-up band (email + WhatsApp) | Written, **hidden** until `NEXT_PUBLIC_MARKETING_SIGNUP_ENABLED=true` |
| Browser push opt-in (OneSignal) + `public/OneSignalSDKWorker.js` + CSP | Written; SDK loads only after the visitor clicks |
| Email sending (Resend by default, Klaviyo optional) | Written; not tested against a live account |
| WhatsApp Cloud API sender + webhook (signature checked) | Written; not tested against Meta |
| SMS via Twilio + webhook (signature checked) | Written; not tested against Twilio |
| Weekly scheduler (`/api/cron/marketing`, hourly Vercel Schedule) | Written; sends nothing while `MARKETING_SENDING_ENABLED` is not `true` |
| Admin "Global Marketing Center" (in existing `/admin`) | Overview cards, campaign manager (create, preview, test send, approve, pause, resume, cancel), subscribers (masked), country filter, erasure requests, social post drafts, integration status |
| Social (Metricool) | **Not connected**: no Metricool API access in this session. Posts are drafted and approved in admin, then scheduled by hand in Metricool. |

## Safety rules enforced in code
- Every channel needs its own confirmation (double opt-in); consent wording is stored with each record. Consent log rows cannot be edited.
- At most `weekly_limit` (default 1) promotional deliveries per subscriber per rolling 7 days, enforced in SQL with a lock, plus one delivery per campaign per subscriber.
- Sends only inside the subscriber's local send window (default 10:00–19:00) and only for approved campaigns inside their start/end time.
- Unsubscribe link and `List-Unsubscribe` one-click headers in every email; STOP handling for SMS and WhatsApp.
- Postal address required before any email is sent (CAN-SPAM).
- SMS only for countries listed in `SMS_ALLOWED_COUNTRIES` (after 10DLC / DLT registration).
- Personal data is masked in admin; identifiers in the consent log are keyed hashes; erasure keeps only a hashed consent record.
- Retention: unconfirmed sign-ups deleted after 30 days, delivery rows after 13 months.

## Known limitations
- A failed delivery is not retried for the same campaign.
- Click-through rate is only as good as provider callbacks (only WhatsApp/Twilio statuses are wired; email opens and clicks are not tracked).
- Push subscription ids are not verified with OneSignal on registration (rate-limited only).
- Rate limiting is per server instance; add a Vercel Firewall rule for `/api/marketing/subscribe`.
- Non-English templates (es, fr, de, pt, ar, ja, ko) were machine-written and need a native speaker's review. Tutorial, product update and newsletter templates are English only.
- Product update and newsletter bodies are placeholders to edit before approval.

## Files
New: `supabase/migrations/202612170001_marketing.sql`, `scripts/test-marketing.mjs`, `src/lib/server/marketing/*` (config, crypto, validation, content, providers, store, scheduler, http), `src/app/api/marketing/{subscribe,confirm,unsubscribe,push}/route.ts`, `src/app/api/marketing/webhooks/{whatsapp,twilio}/route.ts`, `src/app/api/cron/marketing/route.ts`, `src/app/api/admin/marketing/route.ts`, `src/app/subscription/page.tsx`, `src/components/marketing/{SubscribeForm,PushOptIn,SubscriptionAction}.tsx`, `src/components/admin/MarketingCenter.tsx`, `public/OneSignalSDKWorker.js`.
Changed: `src/routes/admin.tsx` (adds the Marketing Center below existing panels), `src/components/site/Footer.tsx`, `next.config.mjs` (CSP: OneSignal), `.env.example`, root `vercel.json` (hourly schedule).

## Tests
- Migration (PGlite): 33/33 passed.
- `tsc --noEmit`: 0 errors.
- ESLint on changed files: 0 errors, 2 existing-style warnings. The whole repo already has ~328 lint errors unrelated to this work.
- Production build (`npm run build`): passed (exit 0); all new routes compiled.
- Not tested: any real provider (no credentials), email verification, WhatsApp template approval, push in a browser, social scheduling.
