# SXO audit: bellix.us (1 January 2027)

**SXO Gap Score: 62/100** (separate from the SEO Health Score; analyst judgement from the evidence below, not a measured metric)

## Page-type mismatch (main finding)

Search results for all three queries are led by pages with a working tool. Bellix's `/image` and `/video` are that type. The home page and the guides are not.

| Query | Results analysed | Dominant type | Bellix page that should answer | Mismatch |
|---|---|---|---|---|
| gemini watermark remover | 10 | Tool: 8/10 (also 1 GitHub repo, 1 Chrome Web Store listing) | `/image`, `/video` (Tool); `/` (Landing, no upload) | `/image`, `/video` ALIGNED; `/` HIGH |
| remove gemini watermark | 9 | Tool: 6/9 (also GitHub repo, Medium article, Google community thread) | `/image` (Tool); image guide (Blog Post) | `/image` ALIGNED; guide HIGH if Google picks it for this query |
| veo watermark remover | 9 | Tool: 7/9 (also Firefox add-on, GitHub repo) | `/video` (Tool); Veo guide (Blog Post) | `/video` ALIGNED; guide HIGH |

Results per query, in the order the search tool returned them (not Google positions):

- **gemini watermark remover:** github.com/GargantuaX (repo); chromewebstore.google.com (extension listing); ishara-madu.github.io (tool); removegeminiwatermark.io (tool); tools.devriq.in (tool); visualgpt.io (tool); geminiwatermarkremove.net omni video page (tool); geminiwatermark.io (tool); geminiwatermarkremover.io (tool); erasio.io/tool (tool).
- **remove gemini watermark:** gradually.ai (tool); github repo; allenkuo.medium.com (article); support.google.com thread (forum); ishara-madu (tool); removegeminiwatermark.io (tool); geminiwatermarkremover.app (tool); geminiwatermarkremove.net (tool); erasio.io (tool).
- **veo watermark remover:** Firefox add-on; github.com/allenk (repo); wink.ai, zawa.ai, veowatermark.com, geminierase.com, videowatermarkremove.com, creatorlanehq.com, sorrywatermark.com (all tool or tool-landing pages).

Main text length (words, parser count): competitor tool pages 490 to 3,246; Bellix live `/image` 1,073, `/video` 1,386. Length is not the main gap.

## SERP features and question signals

| Feature | What was observed |
|---|---|
| AI Overview | Not observable with WebSearch (its summary text is not Google's AI Overview) |
| Featured snippet | Not observable |
| People Also Ask | Not observable. Questions below are a fallback |
| Video / image packs | Not observable |
| Local pack | No local results in the returned links |
| Discussions / forums | Google Gemini community thread for "remove gemini watermark" |
| Extensions / repos | Chrome Web Store, Firefox add-on and GitHub results appear |
| News / editorial | Tom's Guide, PCWorld, Make Tech Easier for the "turn off" question |
| Ads, Related Searches | Not observable |

**Question-mining fallback (live Google PAA box hidden in WebSearch)**, taken from competitor FAQ schema and two extra searches:

- Can I turn off the Gemini watermark instead? Why can't I turn it off in India?
- Does removal also remove SynthID?
- Are my files uploaded? Is it free?
- Will quality drop? Do I need to crop?
- Which formats, resolutions and mark versions are supported?
- Is removing watermarks legal? Do I still have to label the video as AI?
- Can I clean several files at once? Is there a Chrome extension?

## User stories

1. As someone holding a finished Gemini image, I want to upload it and get it back clean, without an account. Barrier: unsure the tool handles my mark. Decision stage. (Signal: 8/10 tool results; "free", "no sign-up" in their titles and descriptions.)
2. As a creator with a Veo or Flow clip, I want the mark gone without cropping or quality loss. Barrier: distrust of blur and re-encoding. Decision. (Signal: "without cropping", "HD/4K", "no blur" in Veo results.)
3. As a searcher asking how to remove the mark, I want a short answer and a button. Barrier: reading before acting. Consideration. (Signal: how-to headings and HowTo schema on ranking tool pages.)
4. As a Gemini user, I want to switch the mark off at source. Barrier: setting not visible or not known. Awareness. (Signal: news results on the Media Watermark setting; competitor FAQs.)
5. As a cautious user, I want to know what stays hidden in the file and where it is processed. Barrier: trust. Consideration. (Signal: SynthID and upload questions; community thread advising against removal.)

## Persona scores (live site)

| Persona | Landing page assumed | Relevance | Clarity | Trust | Action | Total | Improvement |
|---|---|---|---|---|---|---|---|
| Setting seeker | none live | 6 | 4 | 10 | 6 | 26 | Deploy `/guides/turn-off-gemini-watermark` (local estimate about 75) |
| How-to searcher | image / video guide | 21 | 18 | 17 | 9 | 65 | Tool button after "The short answer" |
| Home visitor on the head term | `/` | 20 | 17 | 16 | 18 | 71 | Keep both buttons on screen one; say supported formats and marks there |
| Veo clip owner | `/video` | 18 | 18 | 15 | 21 | 72 | Veo in H1 (done locally); show a real Veo before/after |
| Cautious user | any | 22 | 19 | 15 | 18 | 74 | Verified operator details on `/about` |
| Image cleaner | `/image` | 23 | 23 | 18 | 23 | 87 | State tested mark versions and sizes |

## Gap analysis

| Dimension | Score | Evidence |
|---|---|---|
| Page type | 10/15 | Tool pages match; home and guides do not |
| Content depth | 11/15 | Tool pages in competitor range; Veo guide 361 words live |
| UX | 9/15 | Upload on first mobile screen of `/image` and `/video`; none on `/`; guides link to the tool only at the end |
| Schema | 11/15 | SoftwareApplication, HowTo, BreadcrumbList present; see SCHEMA-REPORT.md |
| Media | 9/15 | Before/after images exist; no `<video>` element in `/video` HTML (live and local), while several ranking pages have one |
| Authority | 4/15 | bellix.us did not appear in any search run; no verified operator details |
| Freshness | 8/10 | Guides show published and updated dates |
| **Total** | **62/100** | |

## Findings and fixes

### High
1. **Guides answer "how to remove" but the tool link is at the very end.** Local build: image guide link after 646 of 686 words, video 608/633, Veo 381/405, turn-off 526/551. The live video guide screenshot has no button on screen one. Fix: one button after "The short answer", using the existing button style. Still open. This is a small visible change, so it needs owner approval.
2. **Brand query does not surface the site.** Searches "Bellix.us" and "Bellix Gemini watermark remover" returned no bellix.us page. WebSearch is not Google, so indexing stays unverified. Fix: verify in Search Console and Bing, deploy, submit sitemap, list in genuine directories with the same name. Local status: not checked (off-site).
3. **Home page has no upload while ranking head-term results do.** `/` is a landing page (two buttons to `/image`, `/video`). removegeminiwatermark.io shows upload with Images/Videos tabs on its first mobile screen. Fix: keep `/image` and `/video` as the pages aimed at tool queries and keep linking to them with descriptive anchors. Only if the owner approves a UI change, place the existing uploader on the home page. Still open.

### Medium
4. **Local build replaces "Remove" with "Clean" where the query says "remove".** Guide H1s read "How to Clean ... Gemini Watermark / Veo Mark" (live: "How to remove ..."); meta descriptions of `/`, `/image`, `/video` start "Clean supported visible ..." (live: "Remove ..."). Fix before deploy: "Remove" once in each guide H1 and description. Leave the owner-chosen home title and H1. Introduced locally, still open.
5. **Veo guide competed with `/video` for the tool query.** Live title "Veo Watermark Remover: Clean the Veo Mark from a Video" on a text page; live `/video` H1 omits Veo. Local: guide retitled "How to Clean Visible Veo Video Watermarks", `/video` H1 "Gemini & Veo Video Watermark Remover". Fixed locally.
6. **No page for the "turn off" intent live.** Fixed locally (`/guides/turn-off-gemini-watermark`), not deployed.
7. **Supported marks, versions and resolutions are less explicit than on ranking pages.** Several competitors name mark generations and video resolutions. `/image` says "All image sizes & dimensions supported" (also in the local build); I did not test this. Fix: publish only what has been tested, with a real before/after per mark type (Gemini sparkle, Veo text). Still open.

### Low
8. **`/video` has two step sections and a "Discover Inspirations" block** that does not serve the removal task. Merge the steps. The inspirations heading is still in the local `/video` HTML. Still open.
9. **Second product name "ClearCorner" on `/image`** sits above the H1 and competes with the brand name "Bellix". Still open (string is in local `/image`).

### Info
10. Several competitors show star ratings in schema. Do not copy this without real, collected reviews.
11. Bellix says plainly that SynthID is not removed. Keep that wording. Some competitor pages offer SynthID removal; do not follow.
12. A separate Veo tool page is not recommended unless it does something `/video` does not. A copy would split the two.

## Cross-skill follow-ups

`/seo schema` (already covered today), `/seo content` for operator identity and E-E-A-T.

## Limitations

- WebSearch is US-only and is not a live Google results page. Order, PAA, AI Overview, snippets, ads, packs and related searches were not observed. India results may differ.
- No search volume, ranking position, Search Console or analytics data.
- Competitor pages were mostly raw-fetched, not browser-rendered; their claims and ratings were not verified.
- Mobile screenshots: live Bellix home, `/image`, `/video`, video guide, and removegeminiwatermark.io. The geminiwatermark.io screenshot was not produced. Local build pages were read as prerendered HTML, not viewed.
- The tools were not run, so output quality was not compared.

Screenshots: `raw/sxo-shots/`.
