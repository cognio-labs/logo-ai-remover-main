# Agent readiness: bellix.us (1 January 2027)

Score 88/100 (auditor judgement). No Critical, High or Medium agent-readiness defect observed on /, /image, /video.

## Lighthouse Agentic Browsing (13.8.0, local run; PSI returned HTTP 429)

| Page | Mobile | Desktop |
|---|---|---|
| / | 2/3 | 2/3 |
| /image | 2/3 | 2/3 |
| /video | 2/3 | 2/3 |

- agent-accessibility-tree: pass. llms-txt: pass. cumulative-layout-shift: audit error (not measured), counted as not passed.
- WebMCP audits and ard-schema: not applicable.
- The first run of / timed out on mobile and gave 2/4 on desktop (ard-schema manifest load failure on a 404); the rerun did not reproduce it.
- Path that adds a counted pass: a CLS audit that completes at 0.1 or lower.

## Agent-UX heuristic (separate from Lighthouse, status complete)

/ 100, /image 96, /video 96. Unnamed interactive nodes: 0 on all three. One main landmark each. Primary content is server-rendered (653 / 1,160 / 1,492 words without JavaScript). Unknown URL returns a real 404. The -4 is the hidden file input (see below).

## Access policy (robots.txt, same on live and local for allow/block of these agents)

- Training: GPTBot, ClaudeBot, anthropic-ai, Claude-Web, Google-Extended, Applebot-Extended allowed on public pages. Owner decision still pending.
- Search: Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot allowed.
- User-triggered: ChatGPT-User, Claude-User, Perplexity-User allowed; Google-Agent falls to "*". ChatGPT-User may not apply robots rules; Perplexity-User and Google-Agent generally ignore them.

## Findings

### [Low] Live llms.txt and llms-full.txt are behind the local versions
- Evidence: Live llms.txt (2,359 bytes, Lighthouse llms-txt pass, 11 unique bellix.us links all 200) lacks /about, /guides, the turn-off and size/position guides and the extension privacy page; live llms-full.txt lists 3 guides and does not mention the denoising model.
- Fix: Deploy the local public/llms.txt and llms-full.txt in the same release as the new pages (/about returns 308 to home and /guides 404 live today, so do not ship the text alone).
- Local build: fixed locally

### [Low] llms.txt does not say video files can be handled by a server worker
- Evidence: Local public/llms.txt calls both tools 'browser-accessible' and its video entry says nothing about upload; local llms-full.txt and the /video card say some modes use the video worker, which deletes the upload and keeps the result 15 minutes.
- Fix: Add that one sentence to the video entry in public/llms.txt so an agent acting for a user knows a video may leave the device.
- Local build: still open

### [Low] Image tool results are announced by toasts only (source reading, not exercised)
- Evidence: src/routes/gemini-image-watermark-remover.tsx reports success and failure through sonner toasts (an aria-live polite region exists) and has no role=status or role=progressbar; /video has both. No file was uploaded, so on-screen state after processing was not tested.
- Fix: Add a visually hidden role=status line that states the current file result. No visible design change.
- Local build: still open

### [Low] /video skips a heading level
- Evidence: Outline is H1 'Gemini & Veo Video Watermark Remover' then H3 'Drop a Gemini or Veo video' (live tree and .next/server/app/video.html). /image uses H2 for the same block.
- Fix: Change that element to h2 and keep the same classes.
- Local build: still open

### [Low] Three named robots.txt groups block only /api/ on the live site
- Evidence: anthropic-ai, Google-Extended and Applebot-Extended groups carry only Disallow: /api/, so they do not inherit the /admin, /account, /history rules from '*'. /admin answers 200 with meta robots noindex,nofollow; whether its data is protected by authentication was not tested.
- Fix: Deploy the local public/robots.txt. Keep private data behind authentication, since user-triggered agents may ignore robots.txt.
- Local build: fixed locally

### [Low] Local prerendered HTML is older than source and still says 'no AI models'
- Evidence: .next/server/app/*.html (built 16:58) contains 'no AI models or AI APIs' in the Organization description and /about meta; a grep of src/ and public/*.txt at 17:43 found no such text (about/page.tsx saved 17:29). Live rendered HTML of /, /image, /video has none. The tools can run a neural denoiser, so the claim would be false.
- Fix: Rebuild before deploying and grep the output for 'no AI'.
- Local build: fixed locally

### [Info] Accepted video types differ from the stated four
- Evidence: The /video file input accepts .mp4,.mov,.webm,.mkv,.avi,.m4v and the error toast names AVI and M4V; page copy, schema and llms.txt list MP4, MOV, WebM and MKV.
- Fix: Confirm whether AVI and M4V work, then align the copy or the accept list.
- Local build: still open

### [Info] MCP server is live but described nowhere agents read as text
- Evidence: /api/mcp returns 401 with WWW-Authenticate resource_metadata; both protected-resource metadata URLs return 200; /api/mcp/health is ok. llms.txt and llms-full.txt do not mention it, and the metadata calls the product 'Bellix Studio', not 'Bellix'. A signed-in connection was not tested.
- Fix: After a real ChatGPT or Claude connection is verified and the owner wants it public, add a short factual line to llms.txt and decide on one resource name. ARD manifest (/.well-known/ard.json, 404) is an optional later step; its absence is not a defect.
- Local build: still open

### [Info] Hidden file input flagged by the heuristic is not a real labelling defect
- Evidence: Agent-UX deducts 4 on /image and /video for input type=file with class=hidden. It is outside the accessibility tree; the visible controls are named buttons 'Choose image', 'Browse Video', 'Paste from Clipboard'. Agents that cannot drive a native file picker must set the file on the input; not tested.
- Fix: No change needed.
- Local build: not checked

### [Info] Decorative sample-image buttons add noise to the accessibility tree
- Evidence: Six footer buttons named like 'Astronaut in a tunnel of orange flowers, a Bellix sample image' on all three pages, plus six 'Drop more: ...' buttons on /. All are named, so no audit fails.
- Fix: Optional. Leave as is unless the owner accepts a semantics-only change; the design need not change.
- Local build: not checked

### [Info] CLS could not be computed by local Lighthouse
- Evidence: cumulative-layout-shift ended in scoreDisplayMode=error in every completed run (3 pages, mobile and desktop). The 2/3 fraction counts it as not passed. This is a measurement failure, not a measured layout shift; the 1 January implementation report recorded CLS 0 in a separate lab test. PSI returned HTTP 429.
- Fix: Re-run PageSpeed Insights with an API key after deployment.
- Local build: not checked

### [Info] No Content-Signal preference
- Evidence: No Content-Signal line in robots.txt (draft/proposal; Google has made no statement it acts on it; checked 2026-09-23).
- Fix: Optional, and only after the owner decides the training policy.
- Local build: still open

### [Info] No Markdown delivery
- Evidence: Accept: text/markdown returns HTML; /index.md is 404. Optional; no primary source shows a consumer agent requesting it (checked 2026-09-23).
- Fix: No action needed now.
- Local build: still open

### [Info] No WebMCP tools
- Evidence: 0 registerTool call sites and 0 forms; Lighthouse WebMCP audits not applicable. WebMCP is a draft (checked 2026-09-23).
- Fix: Not recommended now; the tools are file-upload flows.
- Local build: still open

### [Info] WAF and bot-protection treatment of agents not tested
- Evidence: --ua-matrix was not authorized. Plain audit fetches and headless Chromium received 200 with content.
- Fix: If the owner authorizes it, run agentic_check.py --ua-matrix and check Vercel firewall logs.
- Local build: not checked

## Standards status and limits

- WebMCP, Content-Signal, ARD (ai-catalog), MCP Server Card and Web Bot Auth are drafts or proposals. Facts checked 2026-09-23 (Lighthouse 2026-12-12); that is older than 60 days, refresh before quoting.
- Not checked: upload/processing flows, focus order and hover traps by hand, signed-in MCP use, WAF behaviour, real agent runs.
- None of these items is a promise of ranking, citation or traffic.
