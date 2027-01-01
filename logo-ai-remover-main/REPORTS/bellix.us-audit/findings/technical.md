# Technical SEO findings: https://www.bellix.us/ (1 January 2027)

Score: 82/100 (judgement score for the live site; no field data).

## Category status

| Category | Status |
| --- | --- |
| Crawlability | Pass: robots.txt 200, sitemap valid (11 URLs), all 11 pages 200, 0 broken internal links, 0 orphans in the crawl |
| Indexability | Pass with warnings: self-canonicals, no duplicate titles/descriptions/H1s; redirects to home for removed URLs |
| Security | Pass with warnings: TLS 1.3, certificate valid to 21 Feb 2027, HSTS, nosniff, framing, referrer policy |
| URL structure | Clean lowercase URLs; trailing slash and double slash 308 to canonical; apex http two hops |
| Mobile | Viewport set, no horizontal overflow at 390px; small tap targets and text |
| Core Web Vitals | Not measured in the field. INP not measured |
| Structured data | Not re-audited (see REPORTS/SCHEMA-REPORT.md) |
| JavaScript rendering | Pass: server rendered. With JavaScript off, H1 and text are present on all 11 pages (/video 1255 vs 1304 words) |
| IndexNow | Key file live; submission unverified |

## Findings

### [High] Demo videos return 404 on live because .vercelignore excludes every .mp4
- Evidence: GET /gemini-example-before.mp4, /gemini-example-after.mp4, /hero-clean-video.mp4, /showcase/clean-corner.mp4 all return 404. A mobile render of /video requested /gemini-example-before.mp4 and got 404 (HowItWorksGuide before/after slider). The files exist and are git-tracked; repo-root .vercelignore line "*.mp4" (unchanged since commit ba0d662) excludes them. The local build home page also references /showcase/clean-corner.mp4, so the new home video would break on deploy.
- Fix: In D:/logo-ai-remover-main/.vercelignore add after "*.mp4": "!logo-ai-remover-main/public/gemini-example-*.mp4" and "!logo-ai-remover-main/public/showcase/*.mp4". After deploy, confirm each URL returns 200 video/mp4.
- Local status: still open

### [Medium] Removed URLs 308 to the home page (soft-404 pattern)
- Evidence: /tools/anything-random, /blog/xyz, /tools/background-remover, /background-remover, /pricing all return 308 to /. Any slug under /tools/ and /blog/ is redirected. Google generally treats mass redirects to home as soft 404.
- Fix: Use the Search Console export to find URLs with links or traffic; redirect those to a close equivalent and let the rest return 410/404. Remove the /tools/:slug and /blog/:slug catch-alls.
- Local status: still open

### [Low] http on the apex takes two redirect hops
- Evidence: http://bellix.us/image -> 308 https://bellix.us/image -> 301 https://www.bellix.us/image. Path and query are preserved. https://bellix.us and http://www are single hops.
- Fix: Vercel platform behaviour for HTTPS upgrade before domain redirect; not fixable in next.config. Accept, or make sure all links use https://www.
- Local status: still open

### [Low] 404 page carries the home title and conflicting robots tags
- Evidence: Live 404 response: <title> equals the home title; meta robots "noindex" and "index, follow" both present. Status is a correct 404.
- Fix: Deploy the local build: _not-found.html has title "Page Not Found | Bellix" and noindex only.
- Local status: fixed locally

### [Low] Private pages lack X-Robots-Tag on some routes, and robots.txt differs per bot group
- Evidence: Live /admin returns 200 with meta noindex but no X-Robots-Tag; title "Private Admin | Bellix | Bellix". anthropic-ai, Google-Extended and Applebot-Extended groups disallow only /api/.
- Fix: Deploy: local next.config adds headers for /admin and other private routes, local robots.txt uses the same private paths for every group, admin title is de-duplicated.
- Local status: fixed locally

### [Low] Private URLs are both robots-disallowed and noindexed
- Evidence: /admin, /account, /history are Disallowed in robots.txt, so crawlers cannot read their noindex. /history also has a self-canonical beside noindex.
- Fix: No change needed unless Search Console shows "Indexed, though blocked by robots.txt"; then remove the Disallow for that path until it drops. Remove the canonical on /history.
- Local status: still open

### [Low] Public static images revalidate on every visit
- Evidence: og/home.jpg, hero-bellix-before-after-mobile.webp (the mobile home LCP element): Cache-Control "public, max-age=0, must-revalidate". Only /guide, /gemini-samples, /tool-guides and one model file are immutable.
- Fix: Give hero and other stable images a versioned filename plus Cache-Control "public, max-age=31536000, immutable" (or a shorter max-age with stale-while-revalidate) in next.config headers().
- Local status: still open

### [Low] Content-Security-Policy allows unsafe-inline and unsafe-eval; production lists localhost in connect-src; no Permissions-Policy
- Evidence: transport_check.py: 'unsafe-eval' and 'unsafe-inline' in script-src; live header connect-src includes http://127.0.0.1:5000 and http://localhost:5000. Not a ranking factor.
- Fix: Drop localhost origins from the production CSP; add Permissions-Policy: camera=(), microphone=(), geolocation=(). Tighten script-src only after testing the WASM/ONNX tools.
- Local status: still open

### [Low] Images without width and height on /video and home
- Evidence: Live /video: 23 of 40 images; live home: 9 of 31. Local build: /video 23 of 40, home 6 of 37. Lab CLS on load at 390px was 0 to 0.001, so no shift was observed.
- Fix: Add width and height attributes matching the intrinsic ratio (CSS keeps the display size, so the design does not change).
- Local status: still open

### [Low] Small tap targets and text on mobile
- Evidence: At 390px: footer links are 22px high (Home 41x22), related links 17px high, "Seek video position" control 304x6. Text under 12px: 95 of 249 text elements on /video, 77 of 196 on /image. No horizontal overflow on any of 12 URLs.
- Fix: Increase hit area with vertical padding to at least 24px (invisible, no visual redesign). Review sub-12px text with the owner.
- Local status: not checked

### [Low] /video skips heading levels
- Evidence: page_checks.py: 2 skipped heading levels in main content, live and local.
- Fix: Change the heading tags, keeping the same classes.
- Local status: still open

### [Low] Title lengths over 60 characters
- Evidence: Live: /image 66, /video 66, /contact 63, Veo guide 63. Local build fixes these; new local pages turn-off-gemini-watermark (64) and gemini-watermark-size-and-position (62) are slightly over.
- Fix: Deploy. Optionally shorten the two new titles.
- Local status: fixed locally

### [Low] /chrome-extension-privacy is indexable but missing from the live sitemap
- Evidence: Returns 200, index/follow, self-canonical; not among the 11 sitemap URLs and not found by the crawl.
- Fix: Deploy: the local sitemap lists it.
- Local status: fixed locally

### [Info] /guides, /about and three new guides are not live
- Evidence: /guides, /guides/turn-off-gemini-watermark, /guides/gemini-watermark-size-and-position return 404; /about 308s to /. The local build has them. The local sitemap has 16 URLs (the implementation report says 14), so re-check it before deploy.
- Fix: Deploy, then verify all 16 sitemap URLs return 200. A previously cached 308 for /about may persist in some browsers.
- Local status: fixed locally

### [Info] IndexNow key is live; no submission is evidenced
- Evidence: /fee870c3771059fd4bfccc29e83eb1bd.txt returns 200 with the matching key. scripts/indexnow-submit.mjs exists. Whether URLs were ever submitted could not be checked. Google does not use IndexNow.
- Fix: After deploy run node scripts/indexnow-submit.mjs, then with --send (owner action).
- Local status: not checked

### [Info] Apex HSTS lacks includeSubDomains and preload
- Evidence: https://bellix.us/ sends "max-age=63072000" only, so the preload directive on www cannot satisfy preload-list rules. The redirect comes from Vercel domain settings.
- Fix: Only relevant if the owner wants preload-list inclusion.
- Local status: still open

## Lab observations (390x844, unthrottled, one run, third-party requests and /api blocked)

- LCP elements: home uses /hero-bellix-before-after-mobile.webp (1.9 s); /image and /video use the H1. Slowest observed: 3.1 s on the SynthID guide, a text H1 and a single run, so not evidence of a problem.
- page_checks.py flags a lazy first image on /image and the image guide. On /image the observed LCP element is the H1, so this did not affect LCP.
- CLS 0 to 0.001 on load. Console errors were from the blocked requests, plus the 404 video on /video.
- 107 image/media/manifest references in the live HTML all returned 200. Videos set from client JavaScript are not in that count.

## Not checked

Search Console or Bing index status, field Core Web Vitals and INP, the local build's mobile layout (no server was started), agent_ux_check.py, authentication on private routes, upload and processing flows.
