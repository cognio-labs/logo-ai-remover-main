# Deployment checklist (owner approval needed at every step marked ⚠)

1. DNS in Cloudflare for bellix.us (none of these exist today, checked 2026-12-17):
   - Add the domain in Resend (or Klaviyo) and add the SPF, DKIM and MX/return-path records it shows.
   - Add DMARC: `_dmarc.bellix.us TXT "v=DMARC1; p=none; rua=mailto:<your inbox>"`, tighten to `quarantine` after 2–4 weeks of clean reports.
2. Pick a real postal address (PO box is fine) for `MARKETING_POSTAL_ADDRESS`.
3. Generate secrets: `MARKETING_TOKEN_SECRET` (32+ chars), `CRON_SECRET` (16+ chars). Add them and the provider keys in Vercel → Project → Settings → Environment Variables (Production). Never commit `.env`.
4. ⚠ Apply the migration to production Supabase (SQL editor or `supabase db push`). Back up first.
5. ⚠ Merge `feature/marketing-center` and deploy. With both switches `false`, nothing is visible and nothing sends.
6. Test on a Preview deployment with your own address/phone: sign up → confirm → test send from admin → unsubscribe link → STOP reply.
7. Set `NEXT_PUBLIC_MARKETING_SIGNUP_ENABLED=true` and redeploy to show the sign-up form.
8. ⚠ When at least one channel is verified, set `MARKETING_SENDING_ENABLED=true`. Campaigns still send only after you press Approve in admin.
9. Vercel → Schedules: confirm `marketing-hourly` is active in Production.
10. Update the privacy policy to describe marketing email, WhatsApp, SMS and push, the providers used, and retention.

Rollback: set `MARKETING_SENDING_ENABLED=false` (stops all sends on the next run) or pause campaigns in admin.
