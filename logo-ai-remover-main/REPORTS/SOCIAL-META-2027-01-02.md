# Social previews, favicons and search metadata (2027-01-02)

Verified on a local production build (`next build` + `next start`). **Not deployed.** Live bellix.us still serves the old assets.

Re-run after deploying: `python scripts/verify_social_metadata.py`

## Why old things show

| What is seen | Cause |
| --- | --- |
| Google title "Bellix: AI Watermark Remover ..." | That title was live from 2026-12-15 to 2027-01-01. The code no longer has it; Google has not recrawled. |
| Dark and lime share images | Made before the teal and gold theme was matched. |
| Old pink logo in the PWA icon and Organization schema | `android-chrome-192/512` were never replaced. |
| "PixelRefine AI" logo and "AI creative studio" banner | `logo.png`, `og-image.jpg` and `.png` were still public. |

## Favicons

`/favicon.ico` (16, 32, 48), `/favicon.svg`, 16, 32, 48, 96, 192, 512 PNG, `/apple-touch-icon.png` (180), `/maskable-512x512.png`. All return 200 with the right type locally. Live today returns 404 for the SVG, 48, 96 and maskable files.

The source mark is 260px, so the 512px icons are upscaled. The SVG holds a PNG, not vector shapes. A vector or 1024px logo file would fix both.

## Pages

### /

- Title: Bellix.us – Free Gemini Image & Video Watermark Remover
- Description: Clean supported visible Gemini and Veo watermarks from images and videos online. Free browser-based editing with no sign-up required.
- H1: Free Gemini Image & Video Watermark Remover
- Canonical: https://www.bellix.us
- OG image: `/og/v2/home.jpg`, 1200x630, 158KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /image

- Title: Free Gemini Image Watermark Remover Online | Bellix
- Description: Remove the visible sparkle from Gemini (Nano Banana) PNG, JPG or WebP images. Preview in your browser and download at the original size.
- H1: Gemini Image Watermark Remover
- Canonical: https://www.bellix.us/image
- OG image: `/og/v2/image.jpg`, 1200x630, 165KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /video

- Title: Free Gemini & Veo Video Watermark Remover | Bellix
- Description: Clean supported visible Gemini and Veo marks from your own videos. Compare the original and processed clips, then export MP4. Supports files up to 500 MB.
- H1: Gemini & Veo Video Watermark Remover
- Canonical: https://www.bellix.us/video
- OG image: `/og/v2/video.jpg`, 1200x630, 108KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /gallery

- Title: Gemini Watermark Before and After Gallery | Bellix
- Description: See Gemini images and videos before and after the visible sparkle watermark is removed. Compare the corner up close.
- H1: Before and after gallery
- Canonical: https://www.bellix.us/gallery
- OG image: `/og/v2/gallery.jpg`, 1200x630, 149KB, JPEG
- Result on local production build: OK. Live today: not on live yet

### /guides

- Title: Gemini and Veo Watermark Guides | Bellix
- Description: Plain guides to the visible Gemini and Veo watermark: how to turn it off in Gemini, how to clean it from your own files, and what SynthID means.
- H1: Gemini and Veo watermark guides
- Canonical: https://www.bellix.us/guides
- OG image: `/og/v2/guides.jpg`, 1200x630, 150KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /guides/gemini-watermark-remover-comparison

- Title: Gemini Watermark Removers Compared: Cost, Privacy, Video | Bellix
- Description: Compare seven Gemini watermark removers on cost, sign-up, in-browser or upload processing, video support and SynthID, with sources and the date checked.
- H1: Gemini watermark removers compared
- Canonical: https://www.bellix.us/guides/gemini-watermark-remover-comparison
- OG image: `/og/v2/gemini-watermark-remover-comparison.jpg`, 1200x630, 100KB, JPEG
- Result on local production build: OK. Live today: not on live yet

### /guides/turn-off-gemini-watermark

- Title: How to Turn Off the Gemini Watermark in Settings | Bellix
- Description: Turn off the visible Gemini watermark in Settings > Media Watermark. Who gets the setting, how Google Flow differs, and what to do with files you already saved.
- H1: How to turn off the Gemini watermark
- Canonical: https://www.bellix.us/guides/turn-off-gemini-watermark
- OG image: `/og/v2/turn-off-gemini-watermark.jpg`, 1200x630, 99KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /guides/remove-gemini-watermark-from-image

- Title: How to Remove a Gemini Image Watermark | Bellix
- Description: A practical guide to editing supported Gemini images you own. See file requirements, a real before-and-after example, export options and cleanup limits.
- H1: How to Remove the Visible Gemini Watermark from an Image
- Canonical: https://www.bellix.us/guides/remove-gemini-watermark-from-image
- OG image: `/og/v2/remove-gemini-watermark-from-image.jpg`, 1200x630, 159KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /guides/remove-gemini-watermark-from-video

- Title: How to Remove Gemini Watermarks from Video | Bellix
- Description: Learn about supported Gemini video cleanup, MP4 exports, audio handling and re-encoding limits, with practical checks for videos you have permission to edit.
- H1: How to Remove a Visible Gemini Watermark from a Video
- Canonical: https://www.bellix.us/guides/remove-gemini-watermark-from-video
- OG image: `/og/v2/remove-gemini-watermark-from-video.jpg`, 1200x630, 122KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /guides/remove-veo-watermark-from-video

- Title: How to Remove Visible Veo Video Watermarks | Bellix
- Description: Learn which visible Veo marks are supported, what the browser video tool accepts and how to review edited MP4 output when you have permission to edit.
- H1: How to Remove a Visible Veo Mark from a Video
- Canonical: https://www.bellix.us/guides/remove-veo-watermark-from-video
- OG image: `/og/v2/remove-veo-watermark-from-video.jpg`, 1200x630, 98KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /guides/gemini-watermark-vs-synthid

- Title: Gemini Watermark vs SynthID: Key Differences | Bellix
- Description: Understand the difference between the visible Gemini sparkle and invisible SynthID, what Bellix can edit, and why provenance signals should be respected.
- H1: Visible Gemini Watermark vs Invisible SynthID
- Canonical: https://www.bellix.us/guides/gemini-watermark-vs-synthid
- OG image: `/og/v2/gemini-watermark-vs-synthid.jpg`, 1200x630, 145KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /guides/gemini-watermark-not-removed

- Title: Gemini Watermark Still Visible? Troubleshooting | Bellix
- Description: Troubleshoot faint marks, smudges, unsupported sources and export issues with Bellix. Learn how to check the original file and when cleanup is not possible.
- H1: Gemini Watermark Still Visible? What to Check
- Canonical: https://www.bellix.us/guides/gemini-watermark-not-removed
- OG image: `/og/v2/gemini-watermark-not-removed.jpg`, 1200x630, 92KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /about

- Title: About Bellix – Gemini Watermark Cleaner & Limits
- Description: What Bellix is, how it removes visible Gemini and Veo marks with reverse-alpha pixel processing, what it cannot remove, and support.
- H1: About Bellix
- Canonical: https://www.bellix.us/about
- OG image: `/og/v2/about.jpg`, 1200x630, 81KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /contact

- Title: Contact Bellix – Tool & Export Support
- Description: Get help with Bellix image and video cleanup, supported formats, file requirements and export issues. Share your browser and error details if relevant.
- H1: Contact Bellix Support
- Canonical: https://www.bellix.us/contact
- OG image: `/og/v2/contact.jpg`, 1200x630, 80KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /privacy-policy

- Title: Privacy Policy | Bellix
- Description: What Bellix collects, how it is used, which services process it and how to ask for deletion.
- H1: Privacy Policy
- Canonical: https://www.bellix.us/privacy-policy
- OG image: `/og/v2/privacy-policy.jpg`, 1200x630, 74KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /terms-and-conditions

- Title: Terms of Service | Bellix
- Description: The rules for using Bellix: permitted use, your content, accounts, payments and availability.
- H1: Terms of Service
- Canonical: https://www.bellix.us/terms-and-conditions
- OG image: `/og/v2/terms-and-conditions.jpg`, 1200x630, 66KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /chrome-extension-privacy

- Title: Bellix Chrome Extension Privacy Policy
- Description: How the Bellix Chrome extension handles your files: processed on your device, never uploaded, with no accounts and no tracking.
- H1: Chrome Extension Privacy Policy
- Canonical: https://www.bellix.us/chrome-extension-privacy
- OG image: `/og/v2/chrome-extension-privacy.jpg`, 1200x630, 84KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /guides/gemini-watermark-size-and-position

- Title: Gemini Watermark Size and Position (1K, 2K, 4K) | Bellix
- Description: Pixel size and margin of the visible Gemini sparkle for each 1K, 2K and 4K image size, with the formula to find its corner and the layouts that differ.
- H1: Gemini watermark size and position by image size
- Canonical: https://www.bellix.us/guides/gemini-watermark-size-and-position
- OG image: `/og/v2/gemini-watermark-size-and-position.jpg`, 1200x630, 117KB, JPEG
- Result on local production build: OK. Live today: on live (old image)

### /research/gemini-watermark-cleanup-test

- Title: Gemini Watermark Removal Test: 16 Images Measured | Bellix
- Description: We ran 16 Gemini images through the Bellix image tool and measured the time, output size and changed pixels. Method, results, limits and CSV.
- H1: Gemini watermark removal test: 16 images
- Canonical: https://www.bellix.us/research/gemini-watermark-cleanup-test
- OG image: `/og/v2/gemini-watermark-cleanup-test.jpg`, 1200x630, 164KB, JPEG
- Result on local production build: OK. Live today: not on live yet

## Crawlers and caching

- Live and local return 200 with Open Graph tags and the share image to Googlebot, Bingbot, OAI-SearchBot, GPTBot, ClaudeBot, Claude-SearchBot, PerplexityBot, Applebot, Facebook, WhatsApp, X, LinkedIn, Telegram, Discord and Slack user agents. These were user-agent tests from one computer; they do not prove what a verified crawler IP receives.
- Hosting is Vercel, not Cloudflare. HTML and images are sent with `max-age=0, must-revalidate`, so a deploy replaces them.
- The only service worker is OneSignal push, which does not cache pages.
- Share images moved to `/og/v2/`, so platforms see new URLs. The old image URLs show the new design too.

## Social profile links

None added: no verified Bellix account URL exists in the project, and a web search found none. Add owner-controlled accounts to `src/lib/social.ts`; they then appear in the footer and in `sameAs`.

## After deploying (none of this is done)

| Platform | Action |
| --- | --- |
| Google | Search Console, URL Inspection, Request indexing (`REPORTS/search-console-urls.txt`), resubmit the sitemap |
| Bing, Yahoo, DuckDuckGo | Bing Webmaster Tools URL Inspection, or `node scripts/indexnow-submit.mjs` |
| Facebook, Messenger, Instagram | Sharing Debugger, Scrape Again |
| LinkedIn | Post Inspector |
| X | Share the link in a draft post and check the card |
| Telegram | Send the URL to @WebpageBot |
| WhatsApp, iMessage | Share in a new chat; a cached preview can be bypassed once with `?v=2` |
| Discord, Slack | Post the URL again later |

Google can take days to weeks to update a title or favicon, may rewrite titles, and picks its own result thumbnail, which need not be the OG image.
