# Content quality, bellix.us (1 January 2027)

**Score: 50/100 (live site).** Local build/source is about 60/100. Internal scoring model, not a Google metric.

## Method and limits

- Live: 11 sitemap pages plus /about, /guides and /guides/turn-off-gemini-watermark, fetched with `render_page.py --mode never` (no browser used). Live JavaScript chunks were also fetched and searched.
- Local: text from `.next/server/app/*.html` (build 16:58). Source files for /about, /image, /video, layout and llms files were edited at 17:28-17:29, after that build, so for those the source was read too.
- Not checked: Search Console, analytics, rankings, external reputation, Google's help pages cited by the turn-off guide, whether the before/after gallery images are genuine tool output, whether production forwards a POST to /api/gemini-image/clean (no upload was sent).

## E-E-A-T (weights are internal, not Google's)

| Factor | Weight | Score | Basis |
|---|---|---|---|
| Experience | 20% | 65 | Dated first-hand tests (1,818 of 1,048,576 pixels; 240 of 240 frames), before/after crops |
| Expertise | 25% | 55 | Clear limits and SynthID distinction; no named author; several statements conflict with the code |
| Authoritativeness | 25% | 20 | No outside recognition visible on the pages (off-site signals not measured here) |
| Trustworthiness | 30% | 35 | Privacy wording broader than the code; no operator identity; free-versus-paid conflict |
| **Weighted** | | **42** | |

AI citation readiness: live 55/100, local 72/100. Local guides have short answers, dated tests, a size table and two source lists. Missing: named author or operator, a source link for the SynthID statements.

## Findings

### Critical

**1. "Nothing is uploaded ... zero bytes leave your machine" is not guaranteed by the code.** Still open; live.
`src/lib/geminiPrecisionEngine.ts` (about lines 497-535): if the browser engine throws, the image is POSTed to `/api/gemini-image/clean`. The image tool calls it without `preferBackend: false`. The live JavaScript contains the same upload. `next.config.mjs` forwards unmatched `/api/*` to a configured backend, and `watermark-backend` implements that endpoint. Separately, `processing_completed` sends a POST to `/api/activity` (tool name only) and analytics events, so "zero bytes" is false even on success. /image says "Nothing is uploaded", "No external server receives your private files" and "zero bytes leave your machine"; home says images are cleaned on your own device; `REPORTS/SEO-IMPLEMENTATION-2027-01-01.md` records "image files are not uploaded" as holding in code.
Fix: pass `preferBackend: false` from the tool (or remove the fallback), and replace the FAQ sentence with "Your image file is not uploaded. The site still sends usage analytics and a file-free completion notice."

### High

**2. Video processing disclosure does not match the code.** Still open; live.
`JobVideoCleaner.tsx` uses the server worker first whenever it is configured and healthy ("Priority 1"); the browser is the fallback. Pages say "Runs in your browser" and "Some modes and formats use Bellix's video worker". Right now `https://www.bellix.us/api/video-worker` returns "The configured video worker URL is invalid.", so all video currently runs in the browser; once the variable is corrected, every video will be uploaded first. The privacy policy names neither the video worker nor its host, nor the 15-minute retention.
Fix: owner decides the intended path. Then say it plainly on /video, /about and in the privacy policy, and either fix or remove the worker variable.

**3. /video carries an unrelated "Prompt Inspiration Library".** Still open; live.
21 image/video prompt cards with "Pick a prompt you love and start creating high-definition videos & imagery". Bellix has no generator. The block is 546 of the page's 1,406 words (39%).
Fix: remove the block from /video, or at least the generation sentence. This is a visible design change, so the owner should approve it.

**4. No identifiable operator or author.** Still open.
/about and /contact give no person, company, country or email; guide schema names "Bellix" as the Organization author. For a tool that takes user files this is the largest trust gap.
Fix: add only verified operator details. Do not invent any.

**5. Live site is behind the local build.** Fixed locally, needs deploy.
Live home title starts "AI Watermark Remover" and has an H3 "AI watermark remover for images and videos" (against the owner's no-AI-branding rule); /about redirects to home; /guides and the turn-off guide return 404; /image and /video titles are 66 characters.

### Medium

**6. Audio handling contradiction.** Still open. /video FAQ: "incompatible audio tracks are converted to AAC". The video guide: the browser engine "stops with an error if it cannot preserve that audio" (code sets `requireAudioPreserved: true`). With the worker unavailable, live users get the second behaviour.

**7. Veo text label contradiction.** Still open. The Veo guide, llms.txt and the code (`veoTextWatermarkDetector.js`) handle the "Veo" text label. /video says "This tool removes the visible corner sparkle only" and "Visible sparkle only"; the video guide FAQ and the software schema say sparkle only. This weakens the page for "Veo watermark remover".

**8. Free versus paid.** Still open; live. Home and tool pages: "No paid plan and no checkout". Terms: "Free use is subject to daily limits. Where paid plans are offered...". Privacy: daily limits, payments, Razorpay. Owner says there are no paid plans. Owner should approve revised legal text (payment API routes still exist in code).

**9. /image statements that conflict with each other or with the guides.** Still open.
- "PNG, JPG and WebP are supported" versus "PNG, JPG, WebP and AVIF".
- "Export as PNG or JPEG" versus "PNG, JPEG, WebP or Compressed PNG out".
- "fills that square patch from the surrounding pixels" / "edge-blend inpainting" versus /about and llms.txt "reverses the blend".
- "restore seamlessly", "without smudging or plastic blur", "See every watermark disappear", "All image sizes & dimensions supported" versus guides "Some files will not clean well" and "Faint outline or smudge".

**10. Size guide overstates its own table.** Local only (not yet deployed).
"These values are the first match the cleaner tries for each size." Running the catalog shows the first search config for 2752x1536 is 48 px / 89 px margin (table says 96 / 64) and for 1408x768 is 46 px / 32 px (table says 48 / 32). Fix the sentence or generate the list from the search order.

**11. Contact page promises "Quick Response Time (< 2h)" and "we'll reply right away".** Still open; live. Nothing on the site or in the repo shows this is met. Remove unless the owner can keep it.

**12. Local guide H1s swap "remove" for "Clean".** New in the local build. "How to Clean the Visible Gemini Watermark from an Image" under the title "How to Remove a Gemini Image Watermark". The target queries use "remove". Use "remove" in H1 and description on the image, video and Veo guides.

**13. Shallow guides.** Still open. Local word counts (main content): Veo 405, troubleshooting 312, vs-SynthID 476. These are coverage floors, not ranking factors. Add real test cases and screenshots, not filler.

### Low

- The 16:58 build of /about still says "Bellix does not use AI models or AI APIs" in body and description, which is false (FDnCNN denoiser). Source is fixed (17:29). Rebuild before deploying.
- /image and /video each present the how-to steps twice ("3 simple steps" and again "Three moves" / "3 steps").
- Privacy policy still mentions text detection/removal and background processing, which the current site does not offer.
- Turn-off guide title is 64 characters and may truncate.
- /image gallery cards show "Target box 96 px" on roughly 960x1280 files while the size guide says about 48 px at 1K; check the labels.

## content_quality.py (advisory)

Filler score 0 and AI-pattern score 0 on every page, live and local.

| Local page | Quality | Density | Repetition | Flags |
|---|---|---|---|---|
| home | 74 | 0.19 | 24 | low-density |
| image | 90 | 0.67 | 14 | none |
| video | 86 | 0.51 | 9 | none |
| size guide | 93 | 1.00 | 20 | none |
| image / video guide | 78 / 76 | 0.34 / 0.31 | 17 / 20 | none |
| Veo / troubleshooting / SynthID | 74 / 74 / 74 | 0.25-0.29 | 8-14 | none |
| turn-off / guides hub | 79 / 79 | 0.42 / 0.56 | 16 / 9 | hub thin |
| about / contact | 73 / 91 | 0.24 / 1.00 | 6 / 1 | thin |
| privacy / terms | 72 / 72 | 0.16 / 0.21 | 5 / 6 | low-density / thin |

Live: home 68 (low-density), image 90, video 86, guides 73-77.

## metadata_template.py

- Live: 11 pages, templated 0, ratio 0.0, site_risk low, no shared CTA phrases. Brand-suffix flags on 6 pages.
- Local: 15 pages (plus the Chrome extension policy, read by hand), templated 0, ratio 0.0, site_risk low. Brand-suffix flags on 4 pages; these are ordinary sentences and need no change.
- No duplicate titles, descriptions or H1s in the live crawl.

Candidate rows: `../fixes/04-titles-and-descriptions.csv`. Home title and H1 are the owner's chosen wording and are left unchanged.
