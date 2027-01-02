# SEO 2027 framework: where Bellix stands, 2 January 2027

## Added on 2027-01-02 (second pass: search-experience check)

Search results read for "gemini watermark remover", "remove watermark from gemini image" and "gemini video watermark remover" (web search proxy, not Google itself) show tool pages with the upload box first, a real example, steps and questions.

| Gap found | Change | Checked |
|---|---|---|
| Home had no upload box | Home hero takes a file and opens the matching tool with it | Image and video, desktop and phone |
| No way to try without a file | "Try a sample" on `/image`; tracked as `sample_tried`, kept out of uploads, completions and downloads | Data layer events |
| Upload button low on phones | Chips hidden on phones; button moved from 632 px to 544 px on a 664 px screen | Measured |
| Video proof at the page bottom | Real before and after moved up on `/video` | Build and test |
| Outdated screenshot of the video tool | Retaken with the current design | Viewed |
| First answers on `/image` and `/video` were 67 words | Cut to under 60 | Word count |

Baseline for these is not measured: compare `upload_started`, `sample_tried` and `download_requested` after release.

"Local" means built and checked on this computer, not yet on bellix.us.

| Section | Done | Still open | Who |
|---|---|---|---|
| 1. AI search visibility | 50-prompt baseline (Bellix in 0), crawler access checked, short answers on `/image` and `/video` (local) | Runs inside real assistants | Owner, weekly |
| 2. Topical authority | Clusters below; comparison page linked from guides (local) | Video cleanup for Google Flow, India removal content, tested resized cases, Veo mark size | Needs real sample files |
| 3. Trust | 16-image test, video file check, before/after gallery, limits and privacy text (local) | Independent reviews | Outreach, owner |
| 4. Answer-first | Direct answers, headings, comparison table, FAQs, server-rendered text | Re-check after each new page | Claude |
| 5. External authority | 44 opportunities, 22 directories, 12 drafts | Nothing sent or submitted yet | Owner approval |
| 6. Freshness | Report lists pages 30 days or older; 90 days is overdue | IndexNow after each deploy | Claude, on request |
| 7. Conversion | Download button moved above the preview (local) | Real funnel numbers | DataFast login |
| 8. Measurement | `weekly-report.md` with all KPIs; unknowns say "not measured" | Crawler, visitor, event and backlink data each week | Owner data |

## Topic clusters

| Cluster | Intent | Tool page | Supporting pages |
|---|---|---|---|
| Gemini and Nano Banana images | Transactional | `/image` | image guide, size and position, not removed, cleanup test, gallery |
| Gemini and Veo video | Transactional | `/video` | video guide, Veo guide, gallery videos |
| Settings and provenance | Informational | none | turn off the watermark, visible mark vs SynthID |
| Choosing a tool | Commercial | `/image` | comparison, cleanup test |

Nano Banana uses the same visible mark as other Gemini images, so it stays on `/image` and the image guide. A separate page would duplicate them.

Queries Bellix misses are mapped to pages in `query-gaps.csv`: 42 have a page, 6 are partly covered, 2 have none (open source, Chrome extension).

## KPI definitions

| KPI | How it is counted |
|---|---|
| Mention, citation, recommendation rate | Prompts where Bellix is named, linked or recommended, divided by prompts run, per platform |
| Organic impressions and clicks | Search Console and Bing Webmaster Tools |
| Qualified organic visitors | Organic visitors who started an upload |
| Referring domains | Relevant sites linking to bellix.us |
| Tool completion rate | `processing_completed` / `upload_started` |
| Download conversion | `download_requested` / `processing_completed` |
| Returning visitors | DataFast |
| Revenue | Not applicable; Bellix is free |
