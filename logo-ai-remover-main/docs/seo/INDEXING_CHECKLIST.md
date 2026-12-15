# Bellix indexing checklist (Google, Bing, Brave)

Date: 2026-12-15. Do these after the deploy of commit `5797707` is live.
Submitting a URL asks the search engine to look at it. It does not guarantee indexing or any ranking.

## 0. Already in place (verified on the live site)

- `https://www.bellix.us/robots.txt` returns 200, and all search crawlers are allowed.
- `https://www.bellix.us/sitemap.xml` returns 200 and lists 10 URLs.
- No `noindex` on any page, and every page's canonical is its own URL.
- The Google tag `google-site-verification` and the Bing tag `msvalidate.01` are already in the homepage HTML, so verification by "HTML tag" works.

## 1. Google Search Console

1. Open https://search.google.com/search-console and sign in with the Google account that owns Bellix.
2. Top-left property menu, then **Add property**, then **URL prefix**, then type `https://www.bellix.us/`, then Continue.
3. Choose **HTML tag** (it will say the tag was found), then **Verify**. If the property is already there and verified, skip this step.
4. Left menu, **Sitemaps**. In "Add a new sitemap" type `sitemap.xml`, then **Submit**. Status should become "Success". It can say "Couldn't fetch" for a few minutes, so refresh once.
5. Left menu, **URL inspection** (search bar at the top). Paste each URL below, wait for the result, then click **Request indexing**. There is a daily limit, so do the first 3 today and the rest tomorrow.

| Order | URL to inspect and request indexing | Why |
|---|---|---|
| 1 | `https://www.bellix.us/` | New title and description. This is the page whose old snippet still shows "PDF watermarks". |
| 2 | `https://www.bellix.us/image` | Image product page |
| 3 | `https://www.bellix.us/video` | Video product page |
| 4 | `https://www.bellix.us/guides/remove-gemini-watermark-from-image` | Guide |
| 5 | `https://www.bellix.us/guides/remove-gemini-watermark-from-video` | Guide |
| 6 | `https://www.bellix.us/guides/gemini-watermark-vs-synthid` | Guide |

Do NOT submit `/gemini-image-watermark-remover` or `/gemini-video-watermark-remover`. They redirect (308) to `/image` and `/video`, so those two are the real pages.

If URL inspection says "URL is not on Google", that is expected for a new page. Click **Request indexing**. If it says "Page is indexed", still click **Request indexing** for `/` so Google re-reads the new title.

## 2. Bing Webmaster Tools

1. Open https://www.bing.com/webmasters and sign in.
2. Easiest: **Import** from Google Search Console and allow access. It copies the site and sitemap.
3. If you add it by hand: **Add a site**, enter `https://www.bellix.us/`, and verify with the HTML meta tag (already in the page).
4. **Sitemaps**, **Submit sitemap**, then `https://www.bellix.us/sitemap.xml`.
5. **URL Submission**, then paste the same 3 main URLs (`/`, `/image`, `/video`) and Submit.

## 3. Brave Search

1. Open https://search.brave.com/submit-url.
2. Paste one URL, finish the "verify you are human" check, and Submit. Repeat for:
   - `https://www.bellix.us/`
   - `https://www.bellix.us/image`
   - `https://www.bellix.us/video`
3. Brave says changes can take up to 3 days. There is no Brave dashboard, so check with a search for `site:bellix.us` later.
4. Brave's crawler does not use a separate user agent. If Googlebot can crawl a page, Brave can too.

## 4. What to check, and when

| When | Where | What to look for |
|---|---|---|
| Day 1 | Search Console, Sitemaps | Status "Success" and 10 discovered URLs |
| Day 3 to 7 | Search Console, Pages | Whether `/`, `/image`, `/video` are "Indexed" |
| Day 3 to 7 | Google search `site:bellix.us` | Whether the new title "AI Watermark Remover – Gemini Image & Video Cleaner | Bellix" shows |
| Day 3 | Brave search `site:bellix.us` | Whether any page appears |
| Week 2 | Search Console, Performance | Impressions and queries (real data only) |

If a page says "Discovered, currently not indexed" or "Crawled, currently not indexed", this is normal for new sites. Do not resubmit repeatedly. Wait a week.

## 5. What to send back

A screenshot of Search Console "Pages" (Indexed vs Not indexed, with reasons) and of "Sitemaps". With that, the next step can be chosen from real data.
