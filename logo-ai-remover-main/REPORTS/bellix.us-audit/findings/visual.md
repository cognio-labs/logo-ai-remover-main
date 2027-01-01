# Visual and mobile audit, bellix.us (1 January 2027)

Score: 76/100 (judgement of the live site, not a measured metric).

## Method
Playwright Chromium, sandbox on. Live /, /image, /video at 1920x1080, 1366x768, 768x1024, 375x812; analytics requests blocked in the probe runs (the first screenshot tool run did not block them). The local build was rendered from `.next` HTML, `.next/static` and `public` by request interception, with no server; redirects, headers and APIs were not emulated.

## Not checked
Real devices, Safari, Firefox, landscape, dark theme, upload and processing flows, LCP/INP. Full-page captures can show blank or black cards where animation or lazy loading had not finished; the /image gallery was re-checked in viewport shots and renders correctly.

## Findings

### High: /video step 3 demo is broken live: both demo videos return 404
- Evidence: curl on 1 Jan 2027: /gemini-example-before.mp4 and /gemini-example-after.mp4 return 404 text/html. Mobile and desktop show a black player with 'This browser cannot ... processed video preview' text behind the controls (screenshots/live_video_mobile-demo.png). Cause: *.mp4 in the repo-root .vercelignore.
- Fix: Deploy the existing uncommitted .vercelignore change that re-includes the three demo MP4s. public/showcase/clean-corner.mp4 and clean-corner-poster.webp are untracked in git, so commit them too if deploying from git. After deploy, confirm all three MP4s return 200.
- Local build: fixed locally

### Medium: 15 of 21 'Discover Inspirations' images on /video have a title and alt text that describe something else
- Evidence: Viewed all 21 files. Items 6-14 and 16-21 do not match. Examples: insp_9 'Futuristic Sports Car' is a toy duckling; insp_13 'Liquid Splash Cosmetics' is a toy lamb; insp_17 'Isometric Smart Home' is a woman's face in water; insp_21 'Claymation Retro Drive' is a black cat. The titles are visible on the cards. Live files match the local files for the 4 sampled.
- Fix: Rewrite each title, alt and shown prompt to describe the actual picture, or swap in the pictures the titles describe. No layout change.
- Local build: still open

### Medium: Before/after gallery on /image uses the same generic alt text on 32 images
- Evidence: 'Clean sample', 'Original with sparkle', 'Before' and 'After' each repeat 8 times (gallery_9 to gallery_16). The card titles (for example 'Golden Hour Black Cat') are not in the alt.
- Fix: Build alt from the card title and state, for example 'Golden Hour Black Cat image before cleanup, Gemini sparkle in the bottom-right corner'. Mark the two tiny corner crops as decorative (alt='') or describe the corner. Do not repeat keywords across all of them.
- Local build: still open

### Low: Video comparison demo is crowded on mobile
- Evidence: At 375px the demo frame is 313x190: the toolbar wraps to two rows and covers much of the preview, and the AFTER (CLEAN) badge covers the end of 'BEFORE (WATERMARKED)'. Seen in the local build with the video playing (screenshots/local_video_mobile-demo.png).
- Fix: Shorter badge labels on narrow screens ('Before' / 'After') and hide the view-mode toolbar in this illustrative demo on mobile.
- Local build: still open

### Low: Video seek bar is 6px high on top of the full-frame comparison slider
- Evidence: 'Seek video position' is 505x6 (desktop) and 289x6 (mobile) and overlaps 'Before and after comparison position', so it does not meet WCAG 2.5.8 24px. Player buttons are 24-28px: they pass AA but are under the 48px guideline.
- Fix: Enlarge the seek input's hit area to at least 24px (padding; visible track unchanged).
- Local build: still open

### Low: Footer and related-guide links are small tap targets
- Evidence: Footer links 22px high; 'Guides and related pages' links 17px high on mobile (20px desktop). By spacing these appear to meet WCAG 2.2 AA (hit test showed a gap around footer links), but are well under 48px.
- Fix: Add vertical padding to increase the hit area without changing type size.
- Local build: still open

### Low: Very small text on mobile
- Evidence: Live home: 'Open the image cleaner' renders at 7px. Characters under 12px at 375px: home 7%, /image 18%, /video 35% (much of it inside illustrative UI mock-ups, down to 8.3px).
- Fix: Raise real links and labels to at least 12px. Mock-up text is decorative and can be hidden from assistive tech.
- Local build: still open (the 7px home link is gone in the local build; tool pages unchanged)

### Info: Step-illustration thumbnails use file names as alt text
- Evidence: /image: 'cyberpunk_neon_samurai.webp' etc. /video: 'veo_motion_01.mp4' etc. These are parts of a mock file picker.
- Fix: Use alt='' on the mock-up images.
- Local build: still open

### Info: Client prefetcher requests three removed tool URLs
- Evidence: src/components/analytics/RoutePrefetcher.tsx lists /tools, /ai-watermark-remover and /pdf-watermark-remover; live these return 308 to /. Not visible to users.
- Fix: Remove those entries from the prefetch list.
- Local build: still open

### Info: Some images have no width/height attributes
- Evidence: Live: 15 of 37 on /, 23 of 40 on /video, 0 of 47 on /image (mobile probe; / varies slightly). Measured CLS was 0 on all 12 page/viewport runs, so no current layout shift was seen.
- Fix: Optional: add dimensions when these components are next edited.
- Local build: not checked

### Info: Passed: above the fold, overflow, broken images, mobile menu
- Evidence: H1 and the primary action are in the first screen on /, /image, /video at 1366x768 and 375x812 (Clean an image / Choose image / Browse Video). No horizontal page scroll at 1920, 1366, 768 or 375. No broken <img> found. Menu button is 40x40 and opens 52px-high links. Empty alt on the home globe and footer photo pile is decorative and acceptable. The local build also keeps CTAs above the fold and has no horizontal overflow.
- Fix: None.
- Local build: not checked

## Screenshots
In `REPORTS/bellix.us-audit/screenshots/` (`live_*` and `local_*`, `-atf` = first screen, `-full` = full page).