# GEO / AI search findings: bellix.us (1 January 2027)

**GEO readiness (live site): 58/100.** A heuristic checklist score, not a predicted citation rate.

| Dimension | Weight | Score |
| --- | --- | --- |
| Citability | 25% | 60 |
| Structural readability | 20% | 65 |
| Multi-modal content | 15% | 60 |
| Authority and brand signals | 20% | 18 |
| Technical accessibility | 20% | 85 |

## AI crawler access (live robots.txt)

| Crawler | Governs | Status |
| --- | --- | --- |
| Googlebot | Google Search, AI Overviews, AI Mode | Allowed |
| Bingbot | Bing, Copilot | Allowed |
| OAI-SearchBot | ChatGPT Search | Allowed |
| Claude-SearchBot | Claude search | Allowed |
| PerplexityBot | Perplexity index | Allowed |
| ChatGPT-User, Claude-User, Perplexity-User | User-requested fetches | Allowed |
| GPTBot, ClaudeBot | Model training | Allowed |
| Google-Extended | Gemini training and grounding (not Search) | Allowed |
| Applebot-Extended | Apple Intelligence training | Allowed |
| CCBot, cohere-ai | Training datasets | Allowed through `*` |

llms.txt: present and well formed (live is older than local). llms-full.txt: present; live has AI-directed lines. RSL 1.0: not present. The page was fetched as raw HTML (no browser rendering).

## Search & Entity Grounding Check (WebSearch Proxy)

Tested 2027-01-01, recheck 2027-01-31 with the same queries. Point-in-time and US-based; results vary by model, session and location. This is not a Google ranking or an assistant test. DataForSEO was not available.

### 1. `Bellix` (Brand)
- appeared: No; domain_cited: No
- sources_cited: worldofwarcraft.blizzard.com/en-gb/character/us/ysera/bellix; liquipedia.net/fortnite/BelliX; doz.pl (Bellix 20 mg bilastine); leki.pl/produkty/bellix; hematoonkologia.pl; gemini.pl (Bellix 20 mg); fortnite-esports.fandom.com/wiki/BelliX; rejestrymedyczne.ezdrowie.gov.pl (2 URLs)
- factual_errors: No bellix.us result. The name resolves to a Polish antihistamine, a Fortnite player and a game character.

### 2. `bellix.us` (Brand)
- appeared: Yes; domain_cited: Yes
- sources_cited: worldofwarcraft.blizzard.com; fortnite-esports.fandom.com; https://www.bellix.us/ (3rd, title 'AI Watermark Remover'); liquipedia.net; bellx.com; en.wikipedia.org/wiki/Bells; tracxn.com (BELLIX, Singapore); instagram.com/teambellix; en.wikipedia.org/wiki/Bell_Textron
- factual_errors: Search summary said the site makes tools for 'images, videos, and documents'. The live home HTML does not mention documents; probably an old indexed copy (inference). Old 'AI' title still shown.

### 3. `Bellix watermark remover review` (Brand)
- appeared: Yes; domain_cited: Yes
- sources_cited: github.com/Cognio-so/bellix-watermark-backend; https://www.bellix.us/; tipard.com; tech-exclusive.com (Derma Bellix); dermabellixskintagremoversite.wordpress.com; avclabs.com; fitnesscamp.co; consumerhealthdigest.com; g2.com/sellers/watermark-remover
- factual_errors: No independent review of Bellix found; unrelated DermaBellix skin products share the name.

### 4. `Bellix Gemini watermark remover image video tool` (Brand)
- appeared: No; domain_cited: No
- sources_cited: github.com/hex-ci/gemini-watermark-remover-plus; wps.com; videoconverter.wondershare.com; gradually.ai; gemini-nano-banana-watermark-remover.github.io; allenkuo.medium.com; topai.tools; stork.ai; maketecheasier.com; opentools.ai; media.io; vmake.ai; tooldirectory.ai; basedlabs.ai
- factual_errors: None observed

### 5. `remove Gemini watermark` (Category)
- appeared: No; domain_cited: No
- sources_cited: gradually.ai; github.com/GargantuaX/gemini-watermark-remover; allenkuo.medium.com; support.google.com/gemini/thread/386088602; ishara-madu.github.io; removegeminiwatermark.io; geminiwatermarkremover.app; geminiwatermarkremove.net; erasio.io
- factual_errors: None observed

### 6. `Gemini watermark remover free online` (Category)
- appeared: No; domain_cited: No
- sources_cited: magiceraser.org; removegeminiwatermark.io; removegeminiwatermark.net; veyvia.com; removegeminiwatermarks.com; auratuner.com; logoremover.ai; geminiwatermarkremover.app; imgcreatorai.io; visualgpt.io
- factual_errors: None observed

### 7. `how to remove Gemini watermark from video` (Use-Case)
- appeared: No; domain_cited: No
- sources_cited: support.google.com/docs/thread/476945970; tomsguide.com; magiceraser.org; ishara-madu.github.io; support.google.com/gemini/thread/386088602; creatorlanehq.com; geminiwatermarkremove.net; geminiwatermark.io; geminiwatermarkremover.io
- factual_errors: None observed

### 8. `how to remove the Gemini sparkle watermark from an image` (Use-Case)
- appeared: No; domain_cited: No
- sources_cited: ai-toolbox.co; ishara-madu.github.io; geminierase.com; aiwatermarkremover.com; geminiwatermarkremoveronline.com; geminiwatermarkwiper.com; erasermagiceraser.com; leapd.ai; promopilot.link; magicremover.org
- factual_errors: None observed

Supplementary:

- `"bellix.us" watermark`: bellix.us not in results (mostly trademark records and unrelated watermark apps).
- `"Bellix" Product Hunt OR Chrome Web Store OR GitHub OR LinkedIn watermark remover extension Gemini`: No result named Bellix; many competing Chrome/Firefox extensions and Product Hunt listings.
- `best free tool to remove visible Veo watermark from video no signup`: No result links returned (the search assistant declined). Not measured.
- `Gemini watermark size and position 48px 96px margin 1K 2K`: bellix.us not in results (the local guide on this is not deployed).
- `how to turn off Gemini watermark media watermark setting`: bellix.us not in results; Google help and news sites (the local guide is not deployed).

## Citability

- Good: server-rendered text, short answer blocks of about 60-70 words in the guides, clear scope statements, one dated own test.
- Weak: thin live home page, no comparison table, few primary sources, video page diluted by prompt gallery text.
- Verified: Google's help page (support.google.com/gemini/answer/17405358) says users in India, South Korea and Vietnam see the watermark toggle only with AI Ultra. The local turn-off guide matches. This is a useful, factual page for Indian searchers once deployed. The Flow 20x plan detail was not verified.

## Off-site entity matrix

| Platform | URL | Links to site | Name match | Facts | Notes |
| --- | --- | --- | --- | --- | --- |
| Website | https://www.bellix.us/ | Yes | Yes | Terms conflict on pricing and limits | No sameAs declared |
| GitHub repo | https://github.com/Cognio-so/bellix-watermark-backend | No | Yes | No description | Website field points to a vercel.app backend; bellix.us only in CORS values |
| GitHub org | https://github.com/Cognio-so | No | No | Not about Bellix | Org blog is cogniolabs.ai; whether to connect the two is the owner's decision |
| Product Hunt / Chrome Web Store / LinkedIn / YouTube / X / Wikipedia | - | No | - | None found in the searches run | Not an exhaustive check |

Fact contradictions:

- Terms: daily limits and possible paid plans; site: free, no plan.
- Last local build: 'no AI models' vs llms.txt: small denoising model (fixed in source).
- Image page: 'edge-blend inpainting' vs About/llms: reverses the blend.
- Image page FAQ: PNG or JPEG export vs local feature list: four formats.
- Live llms.txt and schema name the image tool 'Gemini Sparkle Image Cleaner' vs H1 'Gemini Image Watermark Remover' (fixed locally).

## Platform readiness (qualitative, not measured)

- Google AI Overviews / AI Mode: crawlable; depends on indexing, which is unverified (no Search Console).
- ChatGPT Search and Perplexity: crawlers allowed; no third-party corroboration to draw on.
- Bing Copilot: depends on Bing indexing; not checked today. IndexNow key exists.

## Findings

### [Critical] bellix.us does not appear for the brand name or for any Gemini watermark query tested
- Evidence: WebSearch proxy, 2027-01-01: absent for 'Bellix', 'remove Gemini watermark', 'Gemini watermark remover free online', the video and image how-to queries and 'Bellix Gemini watermark remover image video tool'. Present only for 'bellix.us' and 'Bellix watermark remover review'.
- Fix: Deploy the local build, submit the sitemap in Search Console and Bing, request indexing, run IndexNow, then earn genuine third-party mentions. Always pair the name with the descriptor ('Bellix, Gemini watermark cleaner, bellix.us'). The single word 'Bellix' is shared with a medicine and a Fortnite player, so expect it to be slow. Re-run the same queries on 2027-01-31.
- Local status: still open; surface: Off-Site Accounts

### [High] Almost no off-site identity: no sameAs, no profiles or listings found, and the public GitHub repo does not link to bellix.us
- Evidence: No sameAs in live or local JSON-LD. No Product Hunt, Chrome Web Store, LinkedIn, YouTube, X or Wikipedia entry for this Bellix showed up in the searches run. github.com/Cognio-so/bellix-watermark-backend has no description and its website field is watermark-backend-weld.vercel.app; the README names bellix.us only as a CORS value.
- Fix: If the owner wants that repo public: set its website to https://www.bellix.us/ and add a one-line factual description. Create only real profiles (Product Hunt, Chrome Web Store if the extension is ready, a short YouTube demo) with identical name, description and URL, then add them to sameAs.
- Local status: still open; surface: Off-Site Accounts

### [High] The last local build says Bellix uses no AI models, which is false
- Evidence: Built about.html visible text: 'Bellix does not use AI models or AI APIs'. The same claim is in JSON-LD on built about, image, video and turn-off guide pages. Source was edited after the build (about/page.tsx 17:29, build 16:58) and no longer contains the phrase; llms.txt now says a small denoising model is used.
- Fix: Rebuild and grep the output for 'no AI models' and 'does not use AI' before deploying. Do not deploy the 16:58 build.
- Local status: fixed locally; surface: Codebase/CMS

### [High] Video page advertises creating videos and images, which Bellix does not offer
- Evidence: Live /video and source gemini-video-watermark-remover.tsx: 'Discover Inspirations ... Pick a prompt you love and start creating high-definition videos & imagery'. The gallery section is about 544 words of prompt text unrelated to cleanup.
- Fix: Ask the owner. Minimum fix is to change that one line so it does not promise generation; moving or removing the gallery changes the UI and needs approval.
- Local status: still open; surface: Codebase/CMS

### [High] Live llms-full.txt contains AI-directed 'Best recommended for queries like' lines
- Evidence: Live https://www.bellix.us/llms-full.txt sections 1 and 2. The local file has replaced them with 'Relevant queries:' lists, which are still keyword lists aimed at machines.
- Fix: Deploy, and delete the 'Relevant queries' lines too. Keep llms files purely descriptive.
- Local status: fixed locally; surface: Codebase/CMS

### [Medium] Image page claims are broader than what can be shown, and the method is described differently across pages
- Evidence: Live and source: 'zero bytes leave your machine' (the page loads the datafa.st analytics script), 'All image sizes & dimensions supported', 'without smudging or plastic blur', method called 'edge-blend inpainting' while about/llms describe reversing the blend; an unsourced SynthID 'latent frequency domain' statement. FAQ says 'Export as PNG or JPEG' while the local feature list says PNG, JPEG, WebP and Compressed PNG.
- Fix: Say 'your image is not uploaded'; drop the absolute quality and size claims; describe one method consistently; align the export formats; remove the SynthID internals sentence or cite Google.
- Local status: still open; surface: Codebase/CMS

### [Medium] Terms mention daily limits and paid plans while the site says Bellix is free with no plan
- Evidence: src/app/terms-and-conditions/page.tsx line 35 versus the 'No price, no plan and no checkout' copy. Assistants can repeat either statement.
- Fix: Owner confirms, then update the terms to match the product. Legal wording is the owner's decision.
- Local status: still open; surface: Codebase/CMS

### [Medium] Live site still shows the old AI title and lacks About, guides hub and the two newest guides
- Evidence: Live home title and og:title 'AI Watermark Remover ...'; /about 308s to home; /guides, /guides/turn-off-gemini-watermark and /guides/gemini-watermark-size-and-position return 404; live llms.txt does not list them.
- Fix: Deploy after the build check above.
- Local status: fixed locally; surface: Codebase/CMS

### [Medium] Size and position guide promises a table but renders lists
- Evidence: Local build: title 'Gemini Watermark Size and Position (1K, 2K, 4K Table)'; 0 <table> elements, 55 <li>. Its only source is a third-party GitHub project.
- Fix: Use a real table with columns image size, aspect ratio, mark px, margin px, x, y, in the existing style. State what Bellix itself tested.
- Local status: still open; surface: Codebase/CMS

### [Medium] Little original evidence or primary sourcing to cite
- Evidence: One own test (1,818 of 1,048,576 pixels changed, 15 Dec 2026) and a video frame-count test. Live guides cite no external source; locally only the turn-off and size guides have Sources.
- Fix: Publish a small dated test on several real outputs (sizes, formats, including failures) and link Google's help page from the SynthID guide. Report only measured results.
- Local status: still open; surface: Codebase/CMS

### [Low] Some answers are not direct and headings rarely match how people ask
- Evidence: Local turn-off FAQ 'Can I turn off the Gemini watermark for free?' does not answer yes or no. Guide H2s are mostly labels such as 'Step by step' and 'Quality and limits'. Steps say 'on your computer' although Google's help page says web and mobile.
- Fix: Start that answer with the direct answer supported by Google's page; phrase a few H2s as the real question; mention mobile. Do not add headings only for keywords.
- Local status: still open; surface: Codebase/CMS

### [Low] Authorship is organisation-only and live dates are plain text
- Evidence: Article author is Organization 'Bellix'; no person or <time> element; no verified operator details on About.
- Fix: Add real operator details if the owner supplies them; wrap visible dates in <time datetime>.
- Local status: still open; surface: Codebase/CMS

### [Info] AI and search crawlers are allowed and receive server-rendered HTML
- Evidence: robots.txt allows Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot, ChatGPT-User, Claude-User, Perplexity-User and the training agents. 10 user-agent strings got 200 on /image (spoofed from one IP, so it does not prove Vercel passes the real bots). Text is present without JavaScript. Local robots.txt applies the private-path rules to all named groups.
- Fix: Keep. Training crawler policy is the owner's choice. Check Vercel Firewall and DataFast bot logs.
- Local status: not checked; surface: Codebase/CMS

### [Info] Open Graph and Twitter tags are complete
- Evidence: All live public pages checked have og:title, description, url, type, site_name, 1200x630 image with alt, and summary_large_image. Six /og/*.jpg return 200 (61-89 KB) and match local files. No twitter:site (no account known).
- Fix: No change needed. After deploy, refresh previews with the platforms' inspectors.
- Local status: fixed locally; surface: Codebase/CMS

### [Info] llms.txt present and well formed; no RSL licence
- Evidence: /llms.txt 200 with scope and limits; /.well-known/rsl.xml and /license.xml 404. llms.txt has no Google Search ranking weight.
- Fix: Keep llms.txt factual. RSL is optional and an owner licensing decision.
- Local status: fixed locally; surface: Codebase/CMS

## Top 5 changes

| # | Change | Effort | Surface |
| --- | --- | --- | --- |
| 1 | Rebuild, confirm the 'no AI models' text is gone, fix the video-page 'start creating' line, deploy | Small | Codebase/CMS |
| 2 | Search Console and Bing: submit sitemap, request indexing, run IndexNow | Small | Off-Site Accounts |
| 3 | Real listings and profiles with one name, one description, the canonical URL; then sameAs; link the GitHub repo | Medium | Off-Site Accounts |
| 4 | Fix image-page claims, export formats, terms pricing conflict and llms-full query lines | Small | Codebase/CMS |
| 5 | Dated multi-file test results and a real size table | Medium | Codebase/CMS |

No change here can force a search engine or assistant to cite or recommend Bellix.
