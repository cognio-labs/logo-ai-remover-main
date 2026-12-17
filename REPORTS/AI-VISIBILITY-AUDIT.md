# Bellix.us — AI Visibility & SEO Audit

- **Date:** 2026-12-17
- **Branch:** `seo/ai-visibility-audit`, created from `cd7f83f` (equal to `origin/main`, the code that was live on the day of the audit). That commit is the checkpoint to return to.
- **Scope:** Audit only. No application code, configuration or production setting was changed.
- **Method:** The live site was fetched without running JavaScript, which is what most AI crawlers see. The source was read, the redirects and status codes were checked, the site was requested with the user-agent strings of 18 bots, Lighthouse was run locally, unauthenticated requests were sent to the APIs, and Google-style and DuckDuckGo (Bing-backed) searches were run.
- **Not verified because it needs account access:** Google Search Console, Bing Webmaster Tools, Vercel Firewall rules, DataFast crawler logs and field Core Web Vitals (CrUX). Findings that depend on them say so.

---

## 1. Summary

The site itself is in reasonable technical shape. The tool pages render in the server HTML (1,100–1,500 words), they have unique titles, descriptions, canonicals, Open Graph and Twitter metadata, and they carry JSON-LD. `robots.txt` and `llms.txt` exist, and every bot tested got HTTP 200.

**Bellix is not invisible because of on-page tags.** It is invisible because:

1. **Search engines have almost no record of it.** A `site:bellix.us` search returned no Bellix page. DuckDuckGo, which is Bing-backed, returned only two old URLs that now redirect. AI assistants that browse the web (ChatGPT search, Copilot, Perplexity, Gemini, Google AI Overviews) build their answers from these search indexes.
2. **No other website mentions Bellix.** A search for "best website to remove Gemini watermark from image" returned about 20 competitors: exact-match domains, WPS, Wondershare, Media.io, a GitHub repo, Product Hunt, the Chrome Web Store and MakeTechEasier. Bellix appeared in none of them. AI answers to "best X" questions mostly cite these third-party lists and listings.
3. **Several target pages in the brief do not exist.** `/background-remover`, `/tools`, `/faq`, `/how-it-works` and `/pricing` all return 308 and redirect to `/`. There is no public background-remover tool.

---

## 2. Architecture

| Item | Finding |
|---|---|
| Framework | Next.js 16 (App Router, `src/app`) with React 19. Legacy TanStack-style route components live in `src/routes/*` and are rendered by the app pages. `AGENTS.md` still describes the stack as "TanStack Start + Vite", which is out of date. |
| Hosting | Vercel (`Server: Vercel`, region bom1). The root `vercel.json` builds `logo-ai-remover-main/`. |
| Backend | Python FastAPI (`watermark-backend/`), reached through a fallback rewrite of `/api/:path*` in `next.config.mjs`. Supabase handles authentication and data. |
| Edge | `src/proxy.ts` sends AI-crawler requests to DataFast (`@datafast/ai-crawl`). **Crawler access logs therefore already exist in DataFast.** |
| Lovable | The repo is connected to Lovable (`AGENTS.md`). Never rewrite pushed history. |
| Type check | `npx tsc --noEmit` reported **0 errors**, but `next.config.mjs` sets `typescript.ignoreBuildErrors: true`. |

### Public routes (live status)

| URL | Status | Indexable | In sitemap |
|---|---|---|---|
| `/` | 200 | yes | yes |
| `/image` | 200 | yes | yes |
| `/video` | 200 | yes | yes |
| `/contact` | 200 | yes | yes |
| `/guides/remove-gemini-watermark-from-image` | 200 | yes | yes |
| `/guides/remove-gemini-watermark-from-video` | 200 | yes | yes |
| `/guides/gemini-watermark-vs-synthid` | 200 | yes | yes |
| `/guides/remove-veo-watermark-from-video` | 200 | yes | yes |
| `/guides/gemini-watermark-not-removed` | 200 | yes | yes |
| `/privacy-policy`, `/terms-and-conditions` | 200 | yes | yes |
| `/chrome-extension-privacy` | 200 | yes | **no** |
| `/guides` | **404** | — | — |
| `/admin` | 200 (login form) | noindex | no |
| `/history`, `/account` | 200 | noindex (+ `X-Robots-Tag`) | no |
| `/my-items`, `/profile`, `/onboarding`, `/blocked` | 200 | **index, follow** | no |

### Priority URLs from the brief

| URL in brief | Reality |
|---|---|
| `/gemini-video-watermark-remover` | 308 → `/video` (the real page) |
| `/background-remover` | 308 → `/` (no tool page) |
| `/tools` | 308 → `/` |
| `/faq` | 308 → `/` |
| `/how-it-works` | 308 → `/` |
| `/pricing` | 308 → `/` (Bellix is free; pricing was removed on purpose in `c190227`) |

`next.config.mjs` contains about 35 redirects of removed pages (blog, tools, background-remover pages) to `/`. They are permanent redirects to a page that is not a replacement, so Google usually treats them as soft 404s. That is acceptable for pages that were removed on purpose.

---

## 3. Findings

Severity reflects the effect on search and AI visibility.

### Critical

| ID | Finding | Evidence | Recommended fix | Status |
|---|---|---|---|---|
| C1 | **Bellix is essentially not indexed.** No Google-style result, and Bing/DuckDuckGo hold only 2 stale URLs (`/ai-watermark-remover` and `/gemini-video-watermark-remover`, both redirects now). | `site:bellix.us` searches, 2026-12-17 | Verify the site in Google Search Console and Bing Webmaster Tools, submit the sitemap, request indexing of the priority URLs and set up IndexNow (see M4). **Needs owner account access.** | Open (manual) |
| C2 | **No third-party mentions.** Every "best Gemini watermark remover" result is a competitor, a directory or a listicle. AI "best" answers are drawn from these. | Search results, 2026-12-17 | Publish genuine listings on Product Hunt, the Chrome Web Store (an extension already exists in `chrome-extension/`), a public GitHub repo, Futurepedia and There's An AI For That. Contact authors of comparison articles. No paid links or fake reviews. **Needs owner approval for every submission.** | Open (manual) |

### High

| ID | Finding | Evidence | Recommended fix | Status |
|---|---|---|---|---|
| H1 | **Background-remover, tools, FAQ, how-it-works and pricing pages do not exist**, yet the brief targets "best background remover". The `/api/remove-bg` backend exists (`src/app/api/remove-bg/route.ts`, `src/lib/background-worker.ts`), but no public page uses it. | Live 308s; `next.config.mjs` redirects | Do not target background-removal queries until a working public tool exists, because a page about a missing tool would be misleading. **Owner decision:** relaunch the background remover or drop it from the keyword plan. A real `/faq` page is a legitimate option (see the plan). | Decision needed |
| H2 | **The WebSite `SearchAction` points at a URL that redirects.** `https://www.bellix.us/tools?q=…` → 308 → `/`. This is an invalid sitelinks-search target. | `src/app/layout.tsx:180` | Remove the `potentialAction` because the site has no search. | Open |
| H3 | **The home page says too little about the product.** The H1 is "Clean Visible Watermarks", which does not mention Gemini. The home page has no `SoftwareApplication` JSON-LD and **does not link to any guide**: its only internal links are `/`, `/#tools`, `/image`, `/video`, `/contact` and the legal pages. The guides are linked only from the tool pages and from each other. | Live crawl; `src/routes/index.tsx:22` | Add a keyword-accurate H1 (for example "Gemini Watermark Remover for Images and Videos") without a redesign, add a short "Guides" section or footer links on the home page, and add `SoftwareApplication` JSON-LD for the two tools. | Open |
| H4 | **The image tool has four different names**: "Gemini Sparkle Image Cleaner" (schema), "Visible Image Watermark Cleaner" (home ItemList), "ClearCorner" (UI badge) and "Gemini Image Watermark Remover" (H1). This makes it harder for search engines and AI to recognise one product. | `src/app/image/page.tsx:38`, `src/app/page.tsx:21`, `src/routes/gemini-image-watermark-remover.tsx:1384`, `public/llms.txt` | Choose one name per tool, for example **Bellix Gemini Image Watermark Remover** and **Bellix Gemini Video Watermark Remover**, and use it in the H1, JSON-LD, llms.txt and listings. | Owner to confirm names |
| H5 | **Weak brand identity.** The Organization schema has no `description` and no `sameAs`, because there are no social or directory profiles. There is no About page (`/about` → `/`). The site gives no information about who runs Bellix. | Home JSON-LD | Create an About page with real company or owner information, add `sameAs` once real profiles exist, and add a description. **The owner must supply the facts.** | Open |
| H6 | **Slow mobile home page (lab data, one run):** Lighthouse performance 64, LCP 5.5 s, TBT 580 ms, CLS 0, 1.17 MB. Failing audits include unused-javascript, render-blocking-resources, offscreen-images, uses-responsive-images and third-party-summary. SEO 100, accessibility 100. | Local Lighthouse 12 | Lazy-load below-the-fold media and third-party scripts (Crisp, GTM, DataFast), and size the hero images responsively. **Re-measure with PageSpeed Insights and CrUX before changing anything.** | Measure first |
| H7 | **Production video worker misconfigured (product issue, not SEO).** `GET /api/video-worker` returns 503 "The configured video worker URL is invalid", which means `VIDEO_WORKER_URL`, `NEXT_PUBLIC_VIDEO_API` or `NEXT_PUBLIC_API_URL` is set to a non-HTTPS or localhost value. Whether the video tool falls back to in-browser processing was **not verified**. | Live response; `src/app/api/video-worker/route.ts:24-44` | The owner should check the Vercel env vars and test one video end to end. A tool that fails costs both users and recommendations. | Owner to verify |

### Medium

| ID | Finding | Evidence | Recommended fix | Status |
|---|---|---|---|---|
| M1 | **No `/guides` hub** (404). Five guides have no index page. | Live 404 | Add a `/guides` index page that lists the guides with summaries, and add it to the sitemap and llms.txt. | Open |
| M2 | **Private pages are indexable and copy the home metadata.** `/my-items`, `/profile`, `/onboarding` and `/blocked` return 200 with `index, follow`, the home title and description, and no canonical. | Live crawl | Add `robots: { index: false }` metadata, as `/account` already has. | Open |
| M3 | **Video and image media are not described for search.** `/video` has demo videos but no `VideoObject` JSON-LD. The sitemap declares the image and video namespaces but has 0 `image:` and 0 `video:` entries. | Live crawl; `public/sitemap.xml` | Add `VideoObject` for the real demo video (with a real thumbnail, duration and upload date) and image-sitemap entries for the real before/after examples. | Open |
| M4 | **IndexNow is half set up.** The key file `public/fee870c3771059fd4bfccc29e83eb1bd.txt` is live, but nothing submits URLs, and Bing's copy is stale (see C1). | Repo grep | Add a script that submits the sitemap URLs to IndexNow after each deploy. It runs only when the owner chooses. | Open |
| M5 | **Thin content and gaps.** The guides are 397–729 words. There is no comparison or alternatives page, nothing for "Nano Banana" (it appears only in a meta keywords string), no FAQ page, and nothing on browser privacy, export quality or supported formats as standalone topics. | Live crawl | See the content plan (§5). Base every claim on what the tool actually does. | Open |
| M6 | **FAQPage and HowTo schema will not produce rich results.** Since 2023 Google shows FAQ rich results mainly for government and health sites, and it has dropped HowTo rich results. The markup still describes visible content, which is fine. | Guides JSON-LD | Keep it only where the questions and answers are visible on the page. Do not expect rich snippets. | Info |
| M7 | **Performance on other pages was not measured.** The PageSpeed API daily quota was exhausted, and local Lighthouse failed with `NO_NAVSTART` on `/image`, `/video` and desktop home. | — | Re-run PageSpeed Insights tomorrow, or check CrUX in Search Console. | Not measured |

### Low

| ID | Finding | Evidence | Fix |
|---|---|---|---|
| L1 | The admin title renders as "Private Admin \| Bellix \| Bellix" because the title template adds the suffix twice. | `src/app/admin/page.tsx:4` | Use `title: "Private Admin"`. |
| L2 | `/chrome-extension-privacy` is indexable but not in the sitemap. | Sitemap | Add it, or leave it out on purpose. |
| L3 | `robots.txt` lists the deprecated user agents `Claude-Web` and `anthropic-ai` (harmless). `CCBot`, `Bytespider`, `meta-externalagent`, `Amazonbot` and `MistralAI-User` are not named, so they fall under `*` (allowed). | `public/robots.txt` | Policy decision; see the crawler note below. |
| L4 | `typescript.ignoreBuildErrors: true` while `tsc` is clean. | `next.config.mjs` | Consider turning it off so type errors fail the build. This changes the build, so the owner should approve. |
| L5 | Meta `keywords` are ignored by Google and Bing. | `layout.tsx`, route files | Harmless; leave them. |

### Verified as fine (no action)

- HTTPS, apex domain → `www` with a 301, canonicals on public pages, unique titles and descriptions on public pages.
- Server-rendered content: tool pages have 1,100–1,500 words of text without JavaScript.
- Every public page has one H1. OG and Twitter `summary_large_image` tags have dedicated `/og/*.jpg` images.
- `robots.txt` allows search, user-fetch and training crawlers and blocks `/api/`, `/admin`, `/account` and `/history`.
- The 18 bot user-agent strings tested all got HTTP 200 on `/image`. This only shows that UA strings are not blocked from my IP. Vercel's bot protection can still treat verified bot IPs differently, which **needs a Vercel Firewall check**.
- Image alt text: the images flagged by a naive count carry `alt=""` and are decorative, which is correct.
- Security: the admin and user APIs return 401 without a session, and `/api/mcp` returns 401. No `.env` file or secret is tracked in git, only the `.env*.example` files. `/api/credits` is public and returns anonymous free-usage counters, which matches "Bellix is free".

---

## 4. AI crawler policy (review)

| Crawler | Purpose | Current | Recommendation |
|---|---|---|---|
| Googlebot, Bingbot | Search indexing; feeds Google AI Overviews and AI Mode, Gemini grounding, Copilot, and Bing-backed assistants | Allowed | Keep. |
| OAI-SearchBot, Claude-SearchBot, PerplexityBot | AI search indexes | Allowed | Keep. |
| ChatGPT-User, Claude-User, Perplexity-User, MistralAI-User | Fetches made when a user asks | Allowed (MistralAI-User via `*`) | Keep. |
| GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, meta-externalagent, Bytespider, Amazonbot | Model training or training datasets | Allowed (some via `*`) | **Owner decision.** Allowing them lets future models learn the Bellix name and what it does, at the cost of the content being used for training. Blocking Google-Extended does not affect Google Search ranking. |

Microsoft Copilot does not have a separate crawler that needs permission: it relies on Bing's index (Bingbot). Meta AI, Grok, DeepSeek and others do not publish a complete account of how they retrieve web content, so this audit makes no claim about them.

Allowing a crawler makes a page eligible to be crawled. It does not guarantee a mention or a recommendation.

---

## 5. Proposed implementation plan (for review — nothing implemented yet)

### Phase 1 — Code fixes (branch only, no deploy)
1. H2: remove the broken `SearchAction`.
2. M2 and L1: add noindex to `/my-items`, `/profile`, `/onboarding` and `/blocked`, and fix the admin title.
3. H3: add a keyword-accurate home H1 (text only, no redesign), home links to the guides, and `SoftwareApplication` JSON-LD.
4. H4: use one product name per tool everywhere, once the owner confirms the names.
5. H5: add a description to the Organization schema. Add `sameAs` only when real profiles exist.
6. M1: create a `/guides` hub page.
7. M3: add `VideoObject` for the existing demo video, and image/video sitemap entries for real assets.
8. M4: add an IndexNow submit script (`scripts/indexnow-submit.mjs`) that runs only when the owner chooses.
9. Update the sitemap and `llms.txt` / `llms-full.txt`.
10. Run lint, `tsc`, `next build`, and a local crawl of all routes and redirects, then show the diff to the owner.

### Phase 2 — Content (original and factual)
- `/faq`: real questions about formats, limits, privacy, SynthID and pricing (free). This replaces the redirect.
- A guide on removing the Nano Banana watermark (Gemini 2.5 Flash Image), only if the tool has been tested on its output.
- "Gemini watermark remover alternatives compared": a neutral comparison that states facts about each tool with sources and dates, and is clear about Bellix's limits. No claims about competitors that cannot be checked.
- Guides on browser-based privacy, export quality and formats, and responsible use.
- Every page uses real screenshots and before/after images made with the tool itself.

### Phase 3 — Owner actions (manual, outside the code)
- Search Console and Bing Webmaster verification, sitemap submission and URL inspection.
- Listings on Product Hunt, the Chrome Web Store, GitHub, Futurepedia and There's An AI For That. Submission text will be prepared in `REPORTS/GEO-STRATEGY.md`.
- Vercel: check the Firewall bot rules and the video worker env var (H7).
- AI visibility benchmark: record a baseline now, then repeat monthly (`REPORTS/AI-BENCHMARK-PLAN.md`).

### Owner decisions needed before Phase 1
1. Final product names for the image and video tools (H4).
2. The background remover: relaunch it as a real tool, or leave it out of the keyword plan (H1).
3. Whether to keep allowing the model-training crawlers (§4).
4. The company or owner details that can be published on an About page (H5).

### Reports produced during the implementation
`TECHNICAL-SEO-REPORT.md`, `GEO-STRATEGY.md`, `AI-CRAWLER-REPORT.md`, `AI-BENCHMARK-PLAN.md`, `IMPLEMENTATION-CHANGELOG.md` and `NEXT-STEPS.md` will be written as the matching phases are done, so that each describes work that actually happened.
