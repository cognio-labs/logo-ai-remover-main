# Bellix SEO / GEO report, 15 December 2026

Everything below is either measured (with the method stated) or marked pending. No rankings, traffic, AI citations or backlinks are claimed, because none were verified.

## 1. What was measured

| Check | Result | Method |
| --- | --- | --- |
| Live mobile speed (Pixel 7 emulation, Chromium) | LCP 360 to 824 ms, CLS 0.000 on /, /image, /video, /pricing, /contact, /privacy-policy | Playwright on the live site. PageSpeed API quota was exhausted, so no Lighthouse score exists. |
| Production build | Passes; 40 static pages generated; the three guides are prerendered | `next build` in a throwaway copy |
| Sitemap | 10 URLs, all 200; no orphan pages | Crawl of the production build |
| Internal links | Every link target returned 200 | Crawl of the production build |
| Crawler access | HTTP 200 for Googlebot, bingbot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, GPTBot, ClaudeBot on key pages and files | User-agent strings against a local server. This does not test Vercel or Cloudflare verified-bot rules. |
| Structured data | JSON-LD valid and matching visible content on all pages | Parsed from built HTML |
| Image alt text | 0 images without alt on /image, /video and the guides | Playwright |

## 2. Problems found, and what was done

| Finding | Action |
| --- | --- |
| Sitemap had 5 URLs and no guides or legal pages | Now 10 URLs: 3 guides, privacy policy, terms; lastmod updated only for changed pages |
| No explicit Claude-SearchBot / Claude-User rules | Added, with the same rules as the other search bots |
| Search and training crawlers interleaved in robots.txt | Reorganised into two labelled sections. All 13 original groups verified identical |
| /image and /video had no SoftwareApplication data | Added, with no price and no rating (neither is a verified fact) |
| `buildSoftwareAppSchema` hard-coded price 0 | Offer is now optional; default behaviour unchanged |
| /image H1 read "GeminiImage" to crawlers (no space between two block spans) | Space added |
| Product titles 61 to 69 characters | /image 60, /video 59 including the brand suffix |
| Image tool did not report failures or downloads to DataFast | Added `processing_failed` and `download_requested` (see 5) |
| Only product pages explained the tools; no supporting content | Three guides, each answering a measured question (see 4) |

## 3. Keyword research

File: `docs/seo/keyword-research-2026-12-15.csv` (192 keywords, clustered, each mapped to a page or deliberately to none).

Data sources, all US only: Serpstat (volume, difficulty, intent) and Google Ads data via DataForSEO (12-month average, November 2026, peak month). 118 keywords have measured volume; 74 are marked `unknown` because neither provider had data. UK, India, Canada, Australia, Germany and France were not queried, so country is "US only measured". Cost of data: about $0.13.

Findings that change strategy:

1. Gemini-specific demand peaked in July to August 2026 and has fallen sharply (for example "gemini watermark remover" 33,100 in July, 2,400 in November).
2. Generic demand is much larger ("video watermark remover" 22,200; "remove watermark from video" 22,200; "remove watermark from photo" 22,200; "ai watermark remover" 14,800). Bellix supports only the visible Gemini/Veo sparkle, so generic pages must state that scope plainly rather than imply general removal.
3. "synthid detector" rose to 8,100 in November, "what is synthid" to 1,000. Bellix does not detect or remove SynthID, so the guide explains the difference and does not target the removal intent.
4. Sora, Grok, Midjourney, Canva, CapCut and stock-photo watermark terms are not supported products. They are marked "do not target".
5. Serpstat and Google Ads disagree in places (for example "watermark remover" 390 vs "watermark remover free" 33,100). Treat single numbers as directional.

## 4. Keyword to page mapping (summary)

| Page | Intent served | Keywords mapped |
| --- | --- | --- |
| /image | Image cleanup, Gemini image terms | 48 |
| /video | Video cleanup, Gemini/Veo video terms | 52 |
| / | Generic "watermark remover", broad Gemini terms | 29 |
| /guides/remove-gemini-watermark-from-image | "how to remove watermark from photo/image" and Gemini how-to | 9 |
| /guides/remove-gemini-watermark-from-video | "how to remove watermark from video" | 3 |
| /guides/gemini-watermark-vs-synthid | SynthID, invisible vs visible, legality | 14 |
| /pricing | pricing, credits | 2 |
| No page (hold) | Chrome extension terms until it is published | 5 |
| No page | Unsupported platforms and competitor brands | 24 |
| No page | "best / alternative" lists need verifiable comparison data first | 5 |

## 5. DataFast

- The human-visitor script and the crawler tracker (`src/proxy.ts`, `@datafast/ai-crawl`) use the same website ID.
- Image events now: `tool_opened`, `tool_started`, `processing_completed`, `download_requested` (verified in a browser on the dev server) and `processing_failed` (added, not triggered, because corrupt files are rejected earlier). Video already had the full set.
- `upload_started` did not fire during automated uploads; not investigated.
- PENDING: whether events, referrer groups (Google, Bing, Claude, ChatGPT, Gemini, Perplexity) and AI crawler traffic appear in the DataFast dashboard. No dashboard access.
- PENDING: `DATAFAST_BOT_TOKEN` and `DATAFAST_WEBSITE_ID` in the production environment.

## 6. Training crawler permissions (for the owner to decide, unchanged)

GPTBot, ClaudeBot, Claude-Web, anthropic-ai, Google-Extended and Applebot-Extended are currently allowed (the last three only blocked from /api/). Blocking them does not remove Bellix from search or from AI answers, because those use the separate search crawlers in section 1 of robots.txt. Decide whether Bellix wants its pages used for model training.

## 7. International SEO

No hreflang was added. There is no localised content, and the data is US only. Add localised pages only if Search Console shows meaningful demand from a market and a page can be genuinely localised.

## 8. Not done, and why

- Google Search Console and Bing Webmaster Tools: no access. Sitemap submission, indexing status, queries and clicks are pending.
- Deployment: nothing is live. The privacy page, guides, sitemap, robots and product-page changes take effect only after you deploy.
- AI visibility: no citation or recommendation can be verified before the pages are live and crawled.
- Backlinks and directories: no outreach done. Suggested list below.
- Real-device mobile testing: not done.
- Lighthouse scores: PageSpeed quota exhausted; only LCP and CLS measured.

## 9. Roadmap

**Days 0 to 30:** deploy and confirm 200s and canonicals in production; verify the site in Search Console and Bing Webmaster Tools and submit the sitemap; confirm DataFast events and the production bot token; decide the training-crawler policy; real-device test of the video tool on a phone.
**Days 31 to 60:** read Search Console queries and compare with this keyword file; rewrite titles for pages that earn impressions but few clicks; submit Bellix to relevant software directories and creator communities with a genuine description; collect real user feedback before adding any review markup.
**Days 61 to 90:** publish a comparison or "best" page only if it contains verifiable data; publish the Chrome Web Store listing and then a page for the extension terms; review whether any market justifies localised pages; re-run the keyword pull to compare with these baselines.

Measurable KPIs: indexed pages (target 10 of 10), Search Console impressions and clicks for the mapped queries, image and video `processing_completed` per 100 sessions, AI-referrer sessions in DataFast, AI crawler hits per week.

## Update 2026-12-15 (round 3): product-page copy, share images, keyword set

Done and checked on a production build (throwaway copy, port 5790, stopped afterwards):
- `/image` and `/video`: owner-chosen titles, descriptions and H1s; 13 new image FAQs and 13 new video FAQs (visible and in FAQPage JSON-LD). Every answer is limited to what was tested or is in code (for example the 1,818-pixel / 50x50 box image result, and the Veo test clip: 8 s, 720x1280, 192 frames in and out, AAC audio kept).
- Share images: `public/og/*.jpg` (1200x630) wired into `seo.ts`, `layout.tsx`, `/image`, `/video` and the three guides, each with its own alt text. The old `public/og-image.jpg` advertised tools Bellix does not have and is no longer referenced (file kept).
- Keywords: 313 rows after removing 11 reordered duplicates and adding 4 owner keywords (156 with measured US volume from Google Ads / Serpstat, 157 unknown). Only the US was measured.
- Not changed: training-crawler rules, billing, auth, engines, extension.

Open points:
- The owner's recommended URLs `/gemini-image-watermark-remover` and `/gemini-video-watermark-remover` already 308-redirect to `/image` and `/video` on the live site. The canonical URLs stay `/image` and `/video`.
- No separate FAQ or How-it-works page exists (`/faq` and `/how-it-works` redirect to the homepage), so nothing links to them.
- No demonstration video file is hosted, so no VideoObject schema was added.
