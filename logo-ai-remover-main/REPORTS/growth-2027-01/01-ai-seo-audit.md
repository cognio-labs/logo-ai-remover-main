# AI SEO audit, 2 January 2027

## Finding in one line

The live site can be fetched and read, but nothing measured here cites it: **0 of 50 prompts** on a US web search proxy mentioned Bellix, including 6 prompts that used its name.

## Measured on the live site (before the local changes are deployed)

| Check | Result | Limit |
|---|---|---|
| `/`, `/image`, `/video`, `/guides`, `robots.txt`, `sitemap.xml` with Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot and PerplexityBot user-agents | All 200 | User-agent test from one computer, not verified bot IPs |
| Text in raw HTML, without JavaScript | Home about 1,200 words, image 1,400, video 1,800 | |
| Vercel firewall | No custom rules | Default protection applies |
| Vercel logs, last hour | No errors or warnings | Older logs not retained |
| IndexNow key file | 200 | Submission of the new pages waits for deploy |
| 16 sitemap URLs | All 200, one H1 each, self canonicals, JSON-LD present, no broken internal links | |
| HTTPS | HSTS on | `http://bellix.us` takes two hops, set at the host |

## Visibility

| Signal | Value | Source |
|---|---|---|
| Prompts mentioning Bellix | 0/50 | `prompt-baseline.csv` |
| Third-party pages about Bellix seen in results | 0 | Same |
| Referring domains known to Common Crawl | 0 | `REPORTS/bellix.us-audit/findings/backlinks.md`, 1 January |
| Organic clicks / impressions, 3 months | 55 / 281, position 8, 34 brand clicks | Search Console, as recorded in `GROWTH-STRATEGY-SEO-AEO-GEO.md` |
| AI crawler events, part of one day | 8 answer, 6 indexing, 1 training | Owner's DataFast screenshot |

The DataFast "answer" events show ChatGPT did fetch pages for users, so the proxy result is not proof that no assistant ever uses Bellix. Neither number is a visitor count.

## Gaps, by priority

1. **No independent references.** Evidence: Common Crawl and 50 prompts. Fix: `backlink-opportunities.csv`, `directory-tracker.csv`.
2. **Not in the proxy's index.** Evidence: no bellix.us link in 861 results, while a second index does hold the site. Fix: Search Console, Bing Webmaster Tools, sitemap, IndexNow.
3. **No comparison or test evidence live.** Fixed locally, waits for deploy.
4. **Name collision** with the Belix font and bellix.io. Fix: always write "Bellix.us" or "Bellix Gemini watermark remover" in listings.
5. **Old copy in a search index** ("Zero quality loss" on the retired video URL). The URL already redirects; it should clear on recrawl.

## Not measured

Google and Bing index status, current Search Console data, GA4, field Core Web Vitals, paid backlink data, search volumes, and answers inside ChatGPT, Claude, Gemini, AI Overviews, AI Mode, Perplexity, Copilot, Grok or DeepSeek.
