# Technical implementation report, 2 January 2027

**Nothing in this list is live.** All of it is uncommitted in the working folder.

## Changed

| Area | Change | Files |
|---|---|---|
| New page | Measured 16-image cleanup test with CSV | `src/app/research/`, `src/data/cleanup-test.json`, `public/research/` |
| New page | Seven-tool comparison from each vendor's own page, publisher disclosed | `src/app/guides/gemini-watermark-remover-comparison/`, `GuidePage.tsx` (table support) |
| Gallery | 16 image pairs; the two video pairs moved here from `/video` | `src/app/gallery/`, `src/components/site/Gallery*.tsx`, `public/gallery/` |
| Claims | Removed "See every watermark disappear" and "Zero crop" | `src/routes/gemini-*-remover.tsx` |
| Guide | Phone steps for the Gemini watermark setting | `turn-off-gemini-watermark/page.tsx` |
| Old URLs | Retired pages with no replacement now 404; old blog URLs point to matching guides | `next.config.mjs` |
| Discovery | Sitemap (image entries, new pages, dates), `llms.txt`, `llms-full.txt`, internal links | `public/`, footer, guides hub |
| Speed and UI | Second GTM tag deferred, smaller images, legacy polyfills dropped, result overlay hidden until focus | `layout.tsx`, `next.config.mjs`, image route |
| Conversion | Redesigned result card; one download button that stays on screen | image route, `result-card.css` |
| Answers and topics | Short answers on `/image` and `/video`, two image guide FAQs, comparison links, video file check on the test page | tool routes, guides, research page |
| Monitoring | Dashboard and weekly report generator | `scripts/visibility-report.mjs` |

## Checked

`tsc` clean, production build passes, 19 sitemap pages return 200 with one H1 each and parsing JSON-LD, 17 sitemap images and 21 internal links return 200, no duplicate titles, redirects and 404s as intended, new pages have no sideways overflow on desktop or phone size.

## Already in place, unchanged

robots.txt, canonicals, www redirect, Organization and SoftwareApplication markup, IndexNow script and key, `/about`, privacy policy (states when files reach a server), six tool events.

## Deploy

1. Owner approves. Commit without `next-env.d.ts`, and leave `REPORTS/` out unless the owner wants it public. Push `main`; Vercel deploys.
2. Check the new URLs return 200 on www.bellix.us.
3. `node scripts/indexnow-submit.mjs`, then `node scripts/indexnow-submit.mjs --send`.

## Owner actions only

Search Console and Bing Webmaster Tools (sitemap, indexing requests), GTM forwarding of tool events to GA4, store and directory submissions, outreach, set the GitHub repository website to https://www.bellix.us/.
