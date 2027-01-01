# SEO audit implementation report, 1 January 2027

Local production build only. Nothing here is committed, pushed or deployed.

## Sitemap pages (local crawl)

| Path | Status | Title | H1 | Description | Canonical | Robots |
| --- | --- | --- | --- | --- | --- | --- |
| / | 200 | Bellix.us – Free Gemini Image & Video Watermark Remover | Free Gemini Image & Video Watermark Remover | Clean supported visible Gemini and Veo watermarks from images and videos online. Free browser-based editing with no sign-up required. | https://www.bellix.us | index, follow |
| /image | 200 | Free Gemini Image Watermark Remover Online \| Bellix | Gemini Image Watermark Remover | Clean supported visible Gemini sparkle marks from your PNG, JPG or WebP images. Preview your edits in the browser and download at the original dimensions. | https://www.bellix.us/image | index, follow |
| /video | 200 | Free Gemini & Veo Video Watermark Remover \| Bellix | Gemini & Veo Video Watermark Remover | Clean supported visible Gemini and Veo marks from your own videos. Compare the original and processed clips, then export MP4. Supports files up to 500 MB. | https://www.bellix.us/video | index, follow |
| /contact | 200 | Contact Bellix – Tool & Export Support | Contact Bellix Support | Get help with Bellix image and video cleanup, supported formats, file requirements and export issues. Share your browser and error details if relevant. | https://www.bellix.us/contact | index, follow |
| /guides/remove-gemini-watermark-from-image | 200 | How to Remove a Gemini Image Watermark \| Bellix | How to Clean the Visible Gemini Watermark from an Image | A practical guide to editing supported Gemini images you own. See file requirements, a real before-and-after example, export options and cleanup limits. | https://www.bellix.us/guides/remove-gemini-watermark-from-image | index, follow |
| /guides/remove-gemini-watermark-from-video | 200 | How to Remove Gemini Watermarks from Video \| Bellix | How to Clean a Visible Gemini Watermark from a Video | Learn about supported Gemini video cleanup, MP4 exports, audio handling and re-encoding limits, with practical checks for videos you have permission to edit. | https://www.bellix.us/guides/remove-gemini-watermark-from-video | index, follow |
| /guides/gemini-watermark-vs-synthid | 200 | Gemini Watermark vs SynthID: Key Differences \| Bellix | Visible Gemini Watermark vs Invisible SynthID | Understand the difference between the visible Gemini sparkle and invisible SynthID, what Bellix can edit, and why provenance signals should be respected. | https://www.bellix.us/guides/gemini-watermark-vs-synthid | index, follow |
| /privacy-policy | 200 | Privacy Policy \| Bellix | Privacy Policy | What Bellix collects, how it is used, which services process it and how to ask for deletion. | https://www.bellix.us/privacy-policy | index, follow |
| /terms-and-conditions | 200 | Terms of Service \| Bellix | Terms of Service | The rules for using Bellix: permitted use, your content, accounts, payments and availability. | https://www.bellix.us/terms-and-conditions | index, follow |
| /guides/remove-veo-watermark-from-video | 200 | How to Clean Visible Veo Video Watermarks \| Bellix | How to Clean a Visible Veo Mark from a Video | Learn which visible Veo marks are supported, what the browser video tool accepts and how to review edited MP4 output when you have permission to edit. | https://www.bellix.us/guides/remove-veo-watermark-from-video | index, follow |
| /guides/gemini-watermark-not-removed | 200 | Gemini Watermark Still Visible? Troubleshooting \| Bellix | Gemini Watermark Still Visible? What to Check | Troubleshoot faint marks, smudges, unsupported sources and export issues with Bellix. Learn how to check the original file and when cleanup is not possible. | https://www.bellix.us/guides/gemini-watermark-not-removed | index, follow |
| /guides | 200 | Gemini and Veo Watermark Guides \| Bellix | Gemini and Veo watermark guides | Plain guides to the visible Gemini and Veo watermark: how to turn it off in Gemini, how to clean it from your own files, and what SynthID means. | https://www.bellix.us/guides | index, follow |
| /guides/turn-off-gemini-watermark | 200 | How to Turn Off the Gemini Watermark (Official Setting) \| Bellix | How to turn off the Gemini watermark | Turn off the visible Gemini watermark in Settings > Media Watermark. Who gets the setting, how Google Flow differs, and what to do with files you already saved. | https://www.bellix.us/guides/turn-off-gemini-watermark | index, follow |
| /about | 200 | About Bellix | About Bellix | What Bellix is, what its two tools clean, what they cannot remove, how your files are processed and how to reach support. | https://www.bellix.us/about | index, follow |

## Done

- `/guides` hub, new guide on the Gemini Media Watermark setting, `/about` page; Guides in header and footer, About in footer, guide cards on the home page.
- Titles and headings updated. "AI" removed from branding at the owner's later instruction (relayed by a second session); the table below shows the final text.
- Stale `SearchAction` removed; product names in schema and llms.txt match the H1s.
- Redirects: `/how-it-works` and `/faq` to `/guides`, `/clear-corner` to `/image`, `/about` no longer redirects.
- robots.txt: same private paths for every named bot. Training crawler policy unchanged.
- Private pages noindexed. Crawler tracking logs dropped events.
- Checks: production build, type check, tracking test, local crawl all ran.

## Checks (titles, headings and crawl from the final build; speed and link checks from the build before the branding change)

- Passed: production build, type check, crawler tracking test, crawl of 14 sitemap URLs with 0 errors, 14 internal links all 200, guide button opens /image and records `guide_to_tool_clicked`.
- Lint: 31 errors, all `prettier/prettier` formatting, plus warnings.
- Every sitemap page has at least 4 internal pages linking to it.

## Mobile speed (Playwright, 390px, 4x slower CPU, slow 4G; lab, not field data)

| Page | New build (local) LCP | Live LCP | CLS |
| --- | --- | --- | --- |
| / | 2.6s (median of 3) | 2.5s | 0 |
| /image | 3.5s | 2.8s | 0 |
| /video | 2.7s | 2.6s | 0 |
| image guide | 2.2s | 2.0s | 0 |

Local and live servers differ (compression, CDN), so this does not prove a change either way. /image is above the 2.5s target on both. INP was not measured. Re-run PageSpeed Insights after deployment.

## Claims checked

- Fixed: "Zero star outline", "100% clean background", "Open Source Pipeline" badge, "In-Browser Processing" on video (some modes use the video worker).
- Holds in code: image files are not uploaded; history is kept in the browser.
- The tools run a local ONNX denoising model. Do not claim "no AI model".
- Owner to confirm: the terms mention daily limits and possible paid plans, while the site says free with no plans.

## Indexing status

Not verified. No Search Console or Bing access. Nothing here shows which URLs Google has indexed.

## Known check failures

- PageSpeed Insights returned HTTP 429 (daily quota).
- `http://bellix.us/<path>` takes two redirect hops (Vercel domain settings).

## Not done, needs the owner

- Commit and deploy. Then submit the sitemap in Search Console and Bing, and run `node scripts/indexnow-submit.mjs --send`.
- Search Console exports (Pages, URL Inspection, Performance, Links, Manual actions).
- Removed tool URLs (`/tools/*`, `/blog/*`, background remover, PDF) still redirect to home. Decide on 404/410 after the Search Console export shows which have links or traffic.
- Verified operator name or company details for `/about`; real `sameAs` profiles.
- Training crawler policy (GPTBot, ClaudeBot, Google-Extended).
- Legal check on the 2026 India IT Rules FAQ about watermark removal.
- Existing analytics events keep their names: `tool_started` and `download_requested`.

## 30/60/90-day plan

Targets are goals, not promises. Compare each 28 days with the 28 before.

| When | Work | Done when |
| --- | --- | --- |
| Week 1 | Deploy. Submit sitemap in Search Console and Bing. Run IndexNow. Export Pages, Performance, Links, Manual actions. Check the DataFast Bot traffic card. | Sitemap read; baseline saved by query, page and country |
| Days 8-30 | Fix real exclusion reasons from URL Inspection. Decide redirects for removed tools. Add verified operator details and real profiles. Speed up /image. | Priority URLs indexed or their reason known; /image LCP under 2.5s |
| Days 31-60 | Improve guides from actual queries. List Bellix in genuine directories using docs/backlink-kit.md. Start a monthly AI-answer test set (date, platform, country, cited or not). | New referring domains; first non-brand clicks |
| Days 61-90 | Expand only topics with real demand. Review brand position by country. Compare successful downloads per tool session. | Brand query leads in India; non-brand impressions rising |

