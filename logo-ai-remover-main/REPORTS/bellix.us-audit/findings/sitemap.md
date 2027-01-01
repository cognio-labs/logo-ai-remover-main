# Sitemap and robots.txt audit: bellix.us (1 January 2027)

Score: 78/100 for the live site (auditor judgement, not a measured metric).

## Validation

| Check | Live | Local (public/) |
|---|---|---|
| robots.txt declares sitemap | Pass | Pass |
| XML valid, one urlset | Pass (2,176 bytes) | Pass |
| URL count / limits | 11, pass | 16, pass |
| Duplicates, invalid or cross-host locs | 0 | 0 duplicates |
| All URLs 200, no redirect | Pass 11/11 | Not served; 16/16 prerendered |
| noindex in sitemap | None | None |
| Canonical matches loc | Pass (root differs only by trailing slash) | Pass |
| lastmod present | 11/11, some stale | 16/16, one stale |
| lastmod identical share | 0.73 | 13/16 on 2027-01-01 (matches same-day edits) |
| robots.txt blocks a sitemap URL | No | No |
| Crawl vs sitemap | 11 crawled, all listed | All internal links point to listed URLs |
| Location page gate | Not applicable | Not applicable |

/contact has the same visible main text live and local; only title and description differ, so its 2027-01-01 date is generous but harmless.
robots.txt: search and AI answer bots are allowed; training bots are allowed (owner decision pending). The live anthropic-ai, Google-Extended and Applebot-Extended groups only block /api/; local aligns them.

## Findings

### [High] New content pages are not live (fixed locally)
- Evidence: Live: /guides, /guides/turn-off-gemini-watermark, /guides/gemini-watermark-size-and-position return 404; /about returns 308 to /. All four are in the local public/sitemap.xml (16 URLs vs 11 live) and prerendered with index, follow and self-canonicals.
- Fix: Deploy pages and sitemap together, then resubmit the sitemap in Search Console and Bing. The implementation report lists 14 URLs; the current file has 16.

### [Medium] Removed URLs 308-redirect to the home page (still open)
- Evidence: Live 308 to /: /tools/x, /blog/x, /background-remover, /pdf-watermark-remover, /ai-watermark-remover, /features, /badge. Google may treat irrelevant home redirects as soft 404.
- Fix: After a Search Console export, return 404/410 for removed URLs with no equivalent; keep redirects only to a relevant page.

### [Low] Account-state pages are indexable on live (fixed locally)
- Evidence: /blocked, /profile, /onboarding, /my-items, /auth/callback return 200 with 'index, follow', no canonical, no X-Robots-Tag and no robots.txt block. Not in the sitemap. Index status not checked.
- Fix: Deploy the local noindex tags and headers.

### [Low] robots.txt Disallow hides noindex from crawlers (still open)
- Evidence: Private paths are both disallowed and noindexed (live: /history, /account; local: also /blocked, /profile, /onboarding, /my-items, /auth/). A disallowed URL is not fetched, so its noindex is not seen.
- Fix: Check Search Console for indexed private URLs. If any exist, lift their Disallow until recrawled with noindex; otherwise leave as is.

### [Low] Live lastmod is older than the real page changes (fixed locally)
- Evidence: Git: /contact changed 12-16 (lastmod 12-10); home redesign, /video, image and video guides, privacy policy changed 12-16 (lastmod 12-15). Assumes the live site matches committed HEAD.
- Fix: Deploy the local sitemap.

### [Low] Local lastmod for /privacy-policy is one day stale (still open)
- Evidence: public/sitemap.xml says 2026-12-15; commit 7c1a341 (12-16) added the 'Processing alerts' paragraph and cd7f83f (12-16) changed the shared legal layout.
- Fix: Set lastmod to 2026-12-16, or later if the page changes again.

### [Low] /chrome-extension-privacy is missing from the live sitemap and has no internal links (still open)
- Evidence: Live: 200, index, follow, self-canonical, not in sitemap.xml. Local: in sitemap, but 0 of the other 15 prerendered pages link to it.
- Fix: Deploy the sitemap; optionally link it from the privacy policy.

### [Low] http apex deep links take two redirect hops (still open)
- Evidence: http://bellix.us/image -> 308 https://bellix.us/image -> 301 https://www.bellix.us/image.
- Fix: Vercel domain settings; cosmetic, no sitemap URL affected.

### [Info] priority and changefreq are ignored by Google (still open)
- Evidence: All entries in both sitemaps carry both tags.
- Fix: Can be removed.

### [Info] Unused image and video namespaces in live sitemap (fixed locally)
- Evidence: Declared on urlset with no image: or video: entries.
- Fix: No action beyond deploying.

### [Info] /about had a permanent redirect on live (fixed locally)
- Evidence: /about -> 308 / . Browsers that cached it may keep redirecting after the new page ships.
- Fix: After deploy, confirm /about returns 200 and request indexing.

### [Info] Sitemap is hand-maintained (still open)
- Evidence: public/sitemap.xml is a static file; src/lib/guides.ts already lists the guides.
- Fix: Optionally generate it from src/app/sitemap.ts, with real per-page dates (not build time).

## Not checked
Google and Bing index status; Googlebot-specific responses; local redirects and headers at runtime (read from config only, no server started).

Raw status data: REPORTS/bellix.us-audit/raw/sitemap_status.json
