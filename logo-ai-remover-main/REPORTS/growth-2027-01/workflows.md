# Daily and weekly growth workflows

Paste a block into Claude Code from the project folder. Nothing here runs by itself. A scheduled cloud run costs money and needs the owner's approval first.

## Daily (about 5 minutes)

> Read REPORTS/growth-2027-01/backlink-opportunities.csv and directory-tracker.csv. Search the web for new pages from the last day about removing visible Gemini or Veo watermarks, and for new mentions of bellix.us. Add only real, opened pages as new rows. Check that https://www.bellix.us/, /image, /video, /robots.txt and /sitemap.xml return 200. Tell me the three highest-impact actions for today with evidence, effort and cost. Do not send, post or submit anything.

## Weekly (same weekday)

> Run all prompts in REPORTS/growth-2027-01/prompt-baseline.csv with web search and save the results, same columns, as REPORTS/growth-2027-01/runs/YYYY-MM-DD.csv. Record what was returned, never infer. Add this week's rows to weekly-metrics.csv from the sources I give you (DataFast, Search Console, Bing, GA4); leave unknown metrics out. Run `node scripts/visibility-report.mjs`. Compare with the baseline, check the live site for broken links and non-200 pages, note competitor changes, and list the next actions ordered by impact, evidence, effort and cost.

## Manual check in real assistants (weekly, 20 minutes)

The weekly run above uses a web search proxy. Once a week also ask 10 of the prompts in ChatGPT, Gemini, Perplexity, Claude, Copilot and Grok with search on, in a fresh chat. Add one row per answer to that week's run file, with the assistant's name as `platform`. This is the only way here to measure real recommendations.

## Where the numbers come from

| Metric | Source | Needs |
|---|---|---|
| `ai_crawler_*` | DataFast crawler report | Owner's DataFast login |
| `ai_referral_visitors` | DataFast or GA4 referrers: chatgpt.com, perplexity.ai, claude.ai, gemini.google.com, copilot.microsoft.com, grok.com, chat.deepseek.com | Owner's login |
| `organic_clicks`, `organic_impressions` | Search Console, Bing Webmaster Tools | Verified property |
| `referring_domains` | Search Console > Links; Bing backlinks | Verified property |
| `upload_started`, `processing_completed`, `download_requested` | DataFast goals, or GA4 after GTM forwards them | Owner's login |
