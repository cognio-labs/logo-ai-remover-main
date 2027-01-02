# Bellix competitor and visibility report, 2027-01-02

Data: `prompt-baseline.csv` (50 prompts), `prompt-baseline-urls.csv` (861 returned links), `competitors.csv`.

## What was measured

- One run per prompt with a US web search tool (standard mode). Each result is a link list plus the tool's own summary.
- This is a proxy. It is not ChatGPT, Claude, Gemini, Perplexity or Copilot, and not a Google or Bing ranking.
- One run, one day. Results will vary between runs, so compare trends, not single prompts.

## Headline

- Bellix mentioned in 0 of 50 prompts, linked in 0, recommended in 0. This includes all 6 branded prompts.
- Top 8 tools by prompts citing them: Wondershare UniConverter 21; the GitHub Pages "Gemini Nano Banana Watermark Remover" 16; WPS 16; Media.io 13; GargantuaX Chrome extension 12; GPTCleanup 11; geminiwatermark.app (Fazier listing) 10; Gradually.ai 10.
- Rank 20 was a four-way tie at 5 prompts for three places, broken alphabetically. The one left out is the `remove-ai-watermarks` PyPI package.
- Counts are per site, or per individual listing on stores. A vendor's other domains or listings are not added together.

## Why others are cited instead of Bellix

Observed:
- No bellix.us link appeared in any of the 861 links, or in one extra query for "bellix.us Gemini watermark".
- A second search index (Parallel Search) does return bellix.us pages, so the site is crawlable by at least one engine.
- No third-party page about Bellix was seen in any result.
- The name collides: branded results returned a font called Belix, unrelated "Bell..." products and a bellix.io technology page.
- Cited tools have outside footprints: 17 Chrome Web Store listings appeared across 19 prompts, plus launch sites, GitHub, PyPI and dev.to.
- Tech press and tutorial sites appeared in 31 prompts. maketecheasier.com (16 prompts) names the open-source extension.

Inference (not proven by this data):
- The first gap is indexing and discovery in the proxy's index, not page quality. The SEO work went live only on 2027-01-01.
- The second gap is independent references. Without them, even an indexed page competes weakly with Wondershare, WPS and Media.io.
- Google and Bing index status is unknown. Check Search Console and Bing Webmaster Tools before drawing conclusions.

## Competitor content strategies (observed)

- Separate pages for each intent: image, Veo video, Nano Banana, logo (Wondershare, Media.io, EaseMate, Vmake, GPTCleanup).
- Multilingual copies (Media.io, Vmake, EaseMate).
- FAQ blocks answering SynthID, upload, formats and free limits.
- Publisher content that sells something else: ScreenApp's video guide is cited although it says ScreenApp does not remove watermarks; Atlas Cloud's blog (11 prompts) sells an API.
- Open source plus a technical write-up (GargantuaX, hex-ci, allenk on Medium).

## Positioning

- "Free, no sign-up, in your browser" is the norm among cited tools. It will not set Bellix apart by itself.
- Freemium: Banana Clean (15 free, then $2.99/month), geminiwatermarkremover.dev (25 free), EaseMate (1 image a day without sign-up), Media.io (credits).
- SynthID: most say they do not remove it. GPTCleanup claims to (unverified). Do not copy that claim.
- Video: WaveSpeed's free in-browser tool states MP4, MOV, WebM, MKV up to 2.15 GB, above Bellix's 500 MB. It fills a box you draw rather than targeting the Gemini or Veo mark.
- The store listing ranked 10th says "This item is not available" today, yet search still returns it.

## Directory listings and external mentions seen (prompts citing)

| Place | Prompts |
|---|---|
| Chrome Web Store (17 listings) | 19 |
| Fazier (2 listings) | 11 |
| Product Hunt (5 pages) | 6 |
| dev.to (5 posts) | 6 |
| creati.ai, apify (2 actors) | 4 each |
| tooldirectory.ai, topai.tools, g2.com | 3 each |
| alternativeto.net, softwarefinder, stork.ai, huntscreens, sourceforge | 2 each |
| krowdbase, opentools.ai, peerpush, saveai.net, a.tools, mcpservers.org, productcool | 1 each |

Comparison lists seen in results, possible places to ask for inclusion: maketecheasier.com, aijourn.com, bmmagazine.co.uk, and (from the extra search) the-ai-future.com and plugity.com. Some are run by a competitor or may charge. Check rules and price first; nothing was submitted or contacted.

## Keyword opportunities (no volume data; chosen from result gaps)

| Query theme (prompt) | What results showed | Bellix angle |
|---|---|---|
| Veo mark size on 1080p (33) | No source gave pixel dimensions | Publish own measurements from real exports |
| Crop Veo mark from MP4 (20) | Generic FFmpeg and editor advice | Explain Crop vs Restore with a real clip |
| Remover fails on resized image (34, 35) | Guesswork and old Gemini 2.0 news | Extend the "not removed" guide with tested cases |
| Is it safe to upload (22) | No source evaluated safety | State plainly what stays local and what can reach a server |
| Turn off the mark (8, 27-29) | No top-20 tool cited; Google and news lead | Keep the existing guide dated and accurate; expect to rank below Google |
| India (40, 41) | No India-specific tool page | India page: Google Help says only AI Ultra users there get the off setting |
| iPhone and Android (38, 39) | Mostly setting news | Mobile steps, after testing on real phones |
| Sparkle vs SynthID (6, 31) | 0 top-20 tools cited | Existing guide; keep it factual, offer no SynthID removal |
| Batch (36, 37) | Extensions, scripts, paid suites | Image batch queue exists; give it a clear section or page |
| MP4, MOV, WebM, MKV (5) | General video editors | Only relevant with "Gemini" or "Veo" in the title |

## Where Bellix can do better, honestly

1. Get indexed: confirm both webmaster tools, submit the sitemap, use IndexNow for Bing, then re-run these 50 prompts weekly.
2. Publish test evidence: sample files, sizes, formats, failures, date and method. Most cited pages give claims without data.
3. Free with no paid tier, image and video in one place, before/after check. State these; all are true on the live site.
4. Be exact on privacy. Images go to a Bellix server if the browser step fails, and some video modes use a worker. Never write "never uploaded" for the whole product.
5. Keep the SynthID limit visible. It is a trust point against tools that claim to remove it.
6. Earn a few real listings with accurate copy (owner approval first): Product Hunt, Fazier, AlternativeTo. The site has a Chrome extension privacy page; no Bellix store listing appeared in results, so check its status.
7. Use "Bellix" next to "Gemini watermark remover" consistently everywhere, to separate the name from Belix and bellix.io.

## Not measured

- Backlink profiles and referring domains: these need paid data. No estimates are given.
- Search volumes, Google or Bing positions, traffic, and answers from consumer AI assistants.
- Competitor claims (price, local processing, quality) were read from their pages, not tested.
- Redirect note: Parallel's index holds an old copy of `/gemini-video-watermark-remover` with "Zero quality loss" and "AI inpainting" wording. The URL now 308-redirects to `/video`, so it should clear on recrawl.
