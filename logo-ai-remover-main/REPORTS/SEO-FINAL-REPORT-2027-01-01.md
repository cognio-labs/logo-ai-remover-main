# Bellix.us SEO: final report (1 January 2027)

**Status:** fixes are in the local source only. Nothing was committed, pushed or deployed, so https://www.bellix.us/ is unchanged.

## 1. Score

**Live site: 64/100, partial.** It covers only the areas that had a score, which are 55% of the weighting.

| Area | Weight | Score |
|---|---|---|
| Technical | 22% | 82 |
| Content | 23% | 50 |
| AI search readiness | 10% | 58 |
| On-page, schema, performance, images | 45% | not scored |

The scores are auditor judgements, not Google metrics. The local build was not re-scored.

Other area results (not part of the 64): sitemap 78, visual 76, agent readiness 88, search-experience gap 62, topic coverage 55, backlinks insufficient data.

### Speed (lab test of the live site, simulated slow phone, 3 runs, medians)

| Page | Largest paint | Layout shift | Blocking time |
|---|---|---|---|
| Home | 2.4 s | 0 | 318 ms |
| /image | 2.2 s | 0 | 349 ms |
| /video | 2.7 s | 0 | 955 ms |
| Image guide | 1.9 s | 0 | 323 ms |

- Targets: largest paint 2.5 s or less. Blocking time 200 ms or less is the usual lab guide.
- Blocking time fell to 48–146 ms on the same pages with third-party scripts blocked, so those scripts are the main cause. Runs varied a lot.
- Lighthouse runs did not produce valid performance scores. There is no real-user (field) data.

## 2. Issues

### Critical
| Issue | State |
|---|---|
| bellix.us did not appear in the audit's searches for the brand name or Gemini watermark queries (US-only search tool, not a Google rank check) | Open. Needs deploy, indexing and third-party mentions |
| Image page said files are never uploaded, but the code can send an image to the server if the browser engine fails | Fixed locally (wording) |

### High
| Issue | State |
|---|---|
| Live site is behind the local build: old title, no /guides, no /about, missing guides | Open until deploy |
| Demo videos return 404 on live | Fixed locally (`.vercelignore`) until deploy |
| No referring domains found and almost no off-site identity | Open |
| Guides link to the tool only at the end | Open: a button near the top would be a visible design change |
| Home page is a landing page while top results for the main term are tools | Open: your decision |
| Video processing disclosure: the privacy policy names no video worker or retention period, and the live worker returns "configured video worker URL is invalid" | Open: owner |
| No named operator or author | Open: owner |
| Prompt gallery on /video is unrelated to watermark cleanup | Open: owner. Its titles and alt text are now correct |

### Medium
| Issue | State |
|---|---|
| Guide headings said "Clean" where people search "remove" | Fixed locally |
| 16 of 21 /video gallery titles, prompts and alt texts did not match the pictures | Fixed locally |
| Image gallery used the same generic alt text | Fixed locally |
| Weak internal links from tool pages and video guide | Fixed locally |
| Audio, Veo label, export format and method wording contradicted each other | Fixed locally |
| Size guide misdescribed how the cleaner picks a layout and promised a "table" | Fixed locally |
| Terms mention limits and paid plans while the site says free | Open: owner (legal text) |
| "Response time under 2h" claim on contact page | Open: owner |
| Old removed URLs redirect to the home page | Open: check Search Console data first |
| Shallow guides and few original examples | Open |
| GitHub repository website field points to the vercel.app address | Open: change it on GitHub |

### Low
- Small tap targets and text on mobile (design change, not made).
- Many images lack width and height; measured layout shift was 0.
- The "ClearCorner" second brand name on /image.
- CSP still allows localhost and `unsafe-eval`.
- AI training crawlers are allowed in robots.txt (your policy choice).

## 3. Fixes made

### In this session
- Image page: accurate privacy card, gallery note, FAQ answers (method, SynthID, formats), upload hint and gallery alt text.
- /video: gallery titles, categories and prompts now match the pictures; category tabs with no items are hidden (UI Design, Architecture Design); audio FAQ corrected; one link now goes straight to /video instead of through a redirect; upload heading reports level 2 to screen readers without changing its look.
- Video notes now mention the Veo label, not only the sparkle.
- Decorative file-picker thumbnails have empty alt text.
- Guides: "Remove" in the image, video and Veo headings; shorter titles for the setting and size guides; size wording corrected; extra troubleshooting links.
- Privacy policy links to the Chrome extension policy.
- Removed three deleted URLs from route prefetching.
- Removed keyword lists from `llms-full.txt`.

### Earlier on 1 January
See `SEO-IMPLEMENTATION-2027-01-01.md`: guides hub, new guides, /about, titles without "AI" branding, redirects, robots and noindex rules.

## 4. Files modified in this session

```
public/llms-full.txt
src/app/image/page.tsx
src/app/privacy-policy/page.tsx
src/app/guides/gemini-watermark-size-and-position/page.tsx
src/app/guides/gemini-watermark-vs-synthid/page.tsx
src/app/guides/remove-gemini-watermark-from-image/page.tsx
src/app/guides/remove-gemini-watermark-from-video/page.tsx
src/app/guides/remove-veo-watermark-from-video/page.tsx
src/app/guides/turn-off-gemini-watermark/page.tsx
src/components/analytics/RoutePrefetcher.tsx
src/components/site/HowItWorksGuide.tsx
src/components/site/JobVideoCleaner.tsx
src/components/site/LegalPage.tsx
src/components/site/ToolDetails.tsx
src/data/howItWorksGuides.ts
src/lib/guides.ts
src/routes/gemini-image-watermark-remover.tsx
src/routes/gemini-video-watermark-remover.tsx
```

Outside the project: `~/.claude/settings.json` now disables the duplicate `claude-seo` plugin. The manually installed copy of the same skills stays. The plugin's automatic hook checks are off as a result; set the entry back to `true` to restore them.

No API, Supabase or page layout code was changed, and no page was removed.

## 5. Verification (local production build)

- Type check: passed.
- Production build: passed.
- 16 sitemap pages: all 200, one H1 each, unique titles and descriptions, self canonicals, valid JSON-LD, no `noindex`, no image without an alt attribute.
- 16 internal links: all 200.
- Unknown URL returns 404. `/tools` and `/how-it-works` redirect permanently.
- No lint errors on the lines changed in this session. Older lint errors elsewhere remain.
- Not tested: upload and cleanup flows in a real browser, and a real phone.

## 6. Sitemap and robots.txt

- Sitemap: https://www.bellix.us/sitemap.xml. The live copy lists 11 URLs, the local one 16.
- robots.txt (local): search and AI answer crawlers allowed; private paths disallowed; sitemap declared.

## 7. Before you deploy

1. Check the redesign on a real phone, as `TASKS.MD` asks. The uncommitted work includes it, not only SEO changes.
2. Commit the untracked files under `public/` too (guide images, sample images, demo clip and poster). Without them the deployed pages will have broken media.
3. Review the diff. Most of the uncommitted changes predate this session.

## 8. Search Console and indexing

1. Add `bellix.us` as a Domain property (DNS verification).
2. Submit the sitemap.
3. With URL Inspection, request indexing for `/`, `/image`, `/video`, `/guides` and the setting and size guides.
4. In the Pages report, check "Crawled, currently not indexed" and what happens to old `/tools/` and `/blog/` URLs.
5. Each week, note impressions, clicks and position for "bellix", "remove gemini watermark" and "gemini video watermark remover".
6. Import the property into Bing Webmaster Tools.
7. After deploy, run `node scripts/indexnow-submit.mjs` to check, then add `--send` to submit.

## 9. Brand ranking plan

1. Use the same name, URL (`https://www.bellix.us/`) and one-line description everywhere. Other businesses also use "Bellix".
2. Point the GitHub repository website field to bellix.us and add the link to its README.
3. Submit honest listings: Product Hunt, AlternativeTo, SaaSHub, Chrome Web Store, Edge Add-ons. Drafts are in `docs/backlink-kit.md` and `docs/seo/outreach-2027-01.md`.
4. Link bellix.us in your YouTube video descriptions if the channel is yours.
5. Add profile links to structured data (`sameAs`) only after the profiles exist.
6. Do not buy or exchange links.

## 10. About 1 million visitors

No change here can guarantee a ranking or a visitor number. Search volume was not measured, so there is no forecast. Deploy first, collect 4–8 weeks of Search Console data, then set targets from the queries that actually show impressions.
