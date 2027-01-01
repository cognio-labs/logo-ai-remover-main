# Bellix.us — Prioritized implementation backlog

Baseline: 2026-09-25. Unchecked items are proposed work, not implemented fixes. Close items with acceptance evidence.

## Documentation baseline

- [x] Inspect public HTML for home, tools, pricing and video-cleaner pages.
- [x] Map routes, clients, backend workers, storage and deployment configuration.
- [x] Create requested documentation and project-flow diagrams.
- [x] Preserve existing README material and Lovable instructions.

## P0 — Trust and access boundaries

- [ ] **SEC-01: Job ownership.** Add server identity or scoped guest-job credentials to status, original, preview, result, cancel and delete. Acceptance: another user/guest cannot read or mutate the job; valid owner flows pass.
- [ ] **SEC-02: Restrict CORS.** Replace the broad origin regex with deliberate development/production origins. Acceptance: trusted origins work; unrelated origins receive no credentialed CORS grant. First inventory deployment origins.
- [ ] **SEC-03: Retention.** Define retention by tool, schedule cleanup and protect active jobs. Acceptance: expired artifacts/metadata are removed, active inputs survive and privacy copy matches measured behavior.
- [ ] **SEC-04: Abuse controls.** Add request/concurrency/resource limits and sanitized public errors. Acceptance: excess work is rejected predictably without internal paths or secrets in responses.
- [ ] **PROD-01: Claims audit.** Validate zero retention, GPU/model names, quality guarantees, batch/unlimited plans and timing promises. Acceptance: retained claims have deployment/test evidence or clear qualification.
- [ ] **PROD-02: Image-cleaner simulation.** Wire masks to a real endpoint or explicitly label the demo. Acceptance for real processing: intended pixels change and download matches the processed result.

## P1 — Reliable end-to-end product

- [ ] **OPS-01: Deployed tool verification.** Use authorized fixtures for cleanup, enhancement, upscale, background and PDF. Acceptance: upload → status → result → download works; real limits and failures are documented.
- [ ] **Background remover: Canva photo validation.** After credit approval, compare real Canva PNGs against the ten requested photo categories. The Canva preview path remains restricted to approved local runs.
- [ ] **OPS-02: Restart-safe jobs.** Define recovery and introduce durable queue/shared metadata where needed. Acceptance: restart cannot silently strand jobs; duplicate submissions cannot conflict.
- [ ] **UX-01: Branding/navigation.** Remove Pilio references, implement policy destinations and check CTAs. Acceptance: consistent metadata/name and no dead legal controls.
- [ ] **PROD-03: Authoritative limits/plans.** Resolve daily/monthly credits, 60/120-second/unlimited durations and upload/export limits. Acceptance: one server contract drives UI and validation.
- [ ] **QA-01: Browser journeys.** Cover success, rejection, failure, retry, cancel, refresh and simultaneous jobs. Acceptance: checks verify backend responses/results, not only timers/screenshots.
- [ ] **QA-02: Portable pytest paths.** Replace drive-specific `pytest.ini` configuration. Acceptance: Windows/Linux tests use dedicated disposable storage without touching live jobs.

## P2 — Accounts, billing and scale

- [ ] **AUTH-01: Replace demo identity.** Add authentication, migrations and data-access policies. Acceptance: client plan/role edits cannot escalate privileges. Coordinate with SEC-01.
- [ ] **BILL-01: Billing and credits.** Implement verified webhooks, authoritative ledger, idempotent charging/refunds and entitlements. Depends on AUTH-01/PROD-03. Acceptance: replay cannot double-charge/grant credits; failure/cancel rules are tested.
- [ ] **DATA-01: Persistent history/storage.** Introduce account-scoped job metadata and object storage where required. Acceptance: cross-session retrieval and complete authorized deletion.
- [ ] **OPS-03: Observability.** Measure per-tool failures, queue wait, processing time, storage growth and cost without logging secrets/media. Acceptance: operators can trace failures and receive actionable alerts.
- [ ] **UX-02: Accessibility/performance review.** Test keyboard, touch, reduced motion, status announcements and media loading. Acceptance: reproducible findings and prioritized fixes.

- [ ] **BG-QUALITY: Complex-subject cutouts.** Validate person hair, fur, glass, reflective products, cars and the faucet scene against source images and reviewed target masks. Measure missed subjects, edge halos and false scene protection before promising artifact-free output for every image.
- [ ] **PDF-QUALITY: Opaque and neutral marks.** Validate black pen marks, gray stamps and fully opaque overlays against source documents with known ground truth. The current color inversion cannot recover letters absent from a flattened raster image.

## Delivery flow

Choose task → inspect source → define acceptance → implement → verify → update docs/memory → review diff → commit/deploy only within authorized scope.

Completing this documentation setup does not complete the product backlog.

- Video cleanup remains incomplete: the exact cartoon MP4 has now been tested end to end (240 frames, original AAC audio preserved), but NS inpainting smears floor detail and the output detector still flags frames 0 and 63. Resolve reconstruction quality and canceled Chrome save downloads. Validate VFR/rotation and large target jumps before wider claims.
- [ ] **VIDEO-QUALITY: Full-video visual review.** Inspect real Gemini/Veo source and processed MP4 frame by frame, including moving marks, scene cuts, audio sync, and download reliability. The single-box UI and frame progress do not prove complete watermark removal.
  - The reported landscape clip was re-exported using calibrated alpha restoration. Sampled frames retain the background edges where the previous rectangular patch appeared.
- [ ] **VIDEO-DEPLOY:** Attach the Dockerized FastAPI worker to an HTTPS service, set Vercel `VIDEO_WORKER_URL`, and verify browser and worker upload-to-download flows on bellix.us.

## 2026-11-17 SEO follow-up
- [ ] Complete production/mobile tool processing and download QA; collect comparable mobile lab and CrUX data.
- [ ] Confirm real pricing, retention, authentication and general cleanup capabilities; audit remaining legacy marketing claims.
- [ ] Connect authorized Search Console/analytics, consent-aware event adapter, and non-video completion/failure instrumentation.
- [ ] Review docs/seo/PROGRAMME.md and CONTENT-DRAFTS.md; supply owned examples before publication.

- [ ] BG-QUALITY follow-up (2026-11-23): Review all 20 source/raw-alpha/final-alpha/PNG fixtures from tools/review_bg_quality.py before production. Evaluate model limitations on graphics, selective edge matting/decontamination and image-type selection. No professional-quality equivalence established. Preserve original RGB by default; color decontamination needs explicit, tested edge-only behavior.

- [ ] BG-MODEL-COMPARISON: Complete paired BiRefNet category evaluation on sufficient memory/CUDA hardware. Current corrected Lite/General runs fail decoder allocation; do not claim visual pass. Auto authored-alpha logo preservation is verified; opaque graphics, scene remnants, glass and fine fur remain unapproved. Detailed evidence: watermark-backend/BACKGROUND_QUALITY_REPORT.md.

- [ ] Review the exact original clips from the reported video screenshots when available. The local regression artifacts and verified format coverage are documented in watermark-backend/VIDEO_AUDIT.md.

## 2026-11-30 release follow-up

- [ ] Obtain Search Console Full user, Bing Read/Write, GA4 Viewer/Editor and GTM container access. Record the baseline and submit the production sitemap.
- [ ] Verify the production video and document workers with authorized fixtures and document actual billing, authentication and retention settings.
- [ ] Track 30/60/90-day search and editing performance in docs/seo/bellix-dashboard.html.
- [x] Connect the development Canva draft app through OAuth and confirm the account capability.
- [ ] With explicit approval and an existing allowance that incurs no additional charge, verify one Phase 2 job with a non-sensitive fixture.
# E2B follow-up (2026-12-01)

- Configure a real server-side `E2B_API_KEY` and run the small approved smoke test in `docs/E2B-INTEGRATION.md`.
- Before general availability, replace the process-local rate limit with a shared limit and add durable private output storage if asynchronous downloads are required.
- Benchmark image preprocessing, conversion, comparison, and validation against the existing local Sharp path before wiring E2B into public background removal.

## Background removal follow-up (2026-12-03)

- [x] Verify the local editor with WebGPU, WASM, cached uploads and transparent exports.
- [ ] Measure mobile performance and collect reference mattes for hair, clear glass and complex edges.


## Bellix MCP / ChatGPT app (branch `feature/bellix-mcp`)

- [ ] Fix the hard-coded `bellix_admin_` token in `src/lib/server/bellix.ts` (superadmin bypass).
- [ ] Enable Supabase OAuth server, set MCP and `NEXT_PUBLIC_SUPABASE_*` variables (docs/BELLIX_MCP_SETUP.md).
- [ ] Apply database migrations for projects and billing.

## SEO / GEO follow-ups (2026-12-15)

- [ ] **SEO-01:** Deploy, then verify the site in Google Search Console and Bing Webmaster Tools and submit `/sitemap.xml`. Acceptance: 10 of 10 URLs indexed or a listed reason for each.
- [ ] **SEO-02:** Confirm DataFast shows image and video `processing_completed` and AI crawler traffic, and that `DATAFAST_BOT_TOKEN` is set in production.
  - 2027-01-01: the token is set in production. `src/lib/server/bot-tracking.ts` now logs every crawler event DataFast does not record as `[bot-traffic]` in the Vercel logs. After the deploy, compare those logs with the DataFast Bot traffic card.
  - After the deploy, run `node scripts/indexnow-submit.mjs --send` once.
- [ ] **SEO-03:** Owner decision on training crawlers (GPTBot, ClaudeBot, Google-Extended). No change made.
- [ ] **SEO-04:** Trigger and verify the image `processing_failed` event.
- [ ] **SEO-05:** Real-phone test of the video tool; the 4x CPU-throttle benchmark is only a proxy.

- SEO-06 (2026-12-15): /image and /video titles, descriptions, H1s, FAQs; OG images wired (public/og/); keyword CSV now 309 rows (11 reordered duplicates removed). External checks (Search Console, Bing, DataFast, deploy) still pending.

- 2026-12-15 VIDEO-SPEED-01: browser video cleanup no longer runs the FDnCNN model per frame for relocated Gemini sparkles and Veo text (100-450 ms/frame on integrated GPUs). They use the existing canvas footprint polish (the upstream relocated-review preset's own backend, and what the Chrome extension already uses). Same clips: 61.7 s -> 19.6 s, 37.9 s -> 14.7 s (dev server, Intel Gen9 GPU). Frame count, fps and audio unchanged. AI path is opt-in: `localStorage.bellix_video_quality = "ai"`. Visual check only on 4 sample clips; Veo text texture is slightly grainier than the AI result.
- 2026-12-15 SEO-07: homepage title/description rewritten, 192px favicon link added, all six /og share images regenerated inside the central safe zone (WhatsApp crops the sides of 1200x630).

## Frontend redesign (2027-01-01)

- [x] Premium styling, light/dark toggle, new home hero with trust cards. Checked: build, type-check, phone and desktop widths in both themes, image and video download on a test server. Nothing committed or deployed.
- [ ] Owner to check the design on a real phone, then decide on commit and deploy.
