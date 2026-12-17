# Klaviyo setup (optional: Resend already works for email)

The code defaults to Resend, which the site already uses. Use Klaviyo only if you want its editor and reports.

1. Create the account at klaviyo.com with the real company details (Bellix, https://www.bellix.us, real postal address). Do not invent details; if Klaviyo asks for verification or billing, complete it yourself.
2. Settings → Domains: add a branded sending domain (e.g. `send.bellix.us`) and add the DNS records it lists in Cloudflare. Wait for "Verified".
3. Lists & Segments → create list "Bellix Updates". Set it to **single opt-in** (Bellix already does double opt-in). Copy its list id → `KLAVIYO_LIST_ID`.
4. Settings → API keys → create a private key with Profiles, Lists, Subscriptions, Events write access → `KLAVIYO_PRIVATE_API_KEY`.
5. Create a Flow triggered by metric "Bellix Campaign Ready" (created by the first event). Build one email that uses event properties `subject`, `heading`, `body`, `cta`, `url`. Turn it live.
6. Segments by country: profile property `country` equals `IN`, `US`, etc. (Bellix syncs country and language.)
7. Set `MARKETING_EMAIL_PROVIDER=klaviyo`.
8. Klaviyo SMS is only available in some countries (US/CA/UK/AU and a few others, not India). Bellix's SMS code uses Twilio instead.
