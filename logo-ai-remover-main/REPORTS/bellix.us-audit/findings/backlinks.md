# Backlinks: bellix.us (1 January 2027)

**Health score: INSUFFICIENT DATA** (Tier 0: Common Crawl and verification crawler only; no factor of the score has a data source).

## Answer
bellix.us has **no known referring domains** in Common Crawl's latest domain graph (cc-main-2026-oct-nov-dec, confidence 0.50). That is not a count of all backlinks on the web.

## Source coverage
| Source | Result |
|---|---|
| Common Crawl domain graph | bellix.us absent. No PageRank or harmonic centrality. About 898 MB streamed, nothing saved; ranks (2.4 GB) and edges (6.6 GB) files not downloaded |
| Common Crawl URL index | No captures in 2026-51, 47, 43, 39, 21 |
| Verification crawler | 3 pages: 2 YouTube unverifiable_js, 1 GitHub page with no bellix.us link |
| Web search (DuckDuckGo) | Exact-domain query worked; two other queries were challenged and not retried |
| Hacker News search | No hit |
| Wayback Machine | Blocked the request (429); domain history not checked |
| Official MCP Registry | No 'bellix' entry |
| Bing, DataForSEO, Search Console | No access |

## Findings

### High: No referring domain is known from Common Crawl
- Evidence: Common Crawl domain web graph cc-main-2026-oct-nov-dec (crawls 2026-43, 47, 51), confidence 0.50: us.bellix is not in the domain list (122,174,142 rows read, past its sorted position). CC-MAIN-2026-51, 47, 43, 39 and 21 URL index: no captures. This is not proof that no link exists anywhere: Common Crawl samples the web.
- Fix: Earn free, genuine listings and mentions (see the list in backlinks.md). Recheck Search Console > Links monthly and the CC graph after new releases.
- Local build: still open

### Medium: No first-party link data is available
- Evidence: Tier 0 only: no Search Console, Bing Webmaster or DataForSEO access. Referring-domain count, anchors, toxicity, velocity and geography could not be measured.
- Fix: Owner verifies the domain in Google Search Console and Bing Webmaster Tools (both free) and reads the Links / Backlinks reports.
- Local build: still open

### Medium: Only two third-party mentions found, both YouTube videos
- Evidence: DuckDuckGo exact query "bellix.us" returned youtube.com/watch?v=_ZDNv25chf4 (published 2026-12-12, 21 views, description link to /image is clickable) and watch?v=vO4bTalv8eE (2026-12-10, 3 views, URL found as text, no clickable redirect link seen). Same description text on both. Verifier status: unverifiable_js. Titles/description brand Bellix as an AI remover. Who runs the channels is not known.
- Fix: If the owner controls these channels: drop the 'AI' branding, and make sure the link is clickable. Do not post further copies of the same text. YouTube description links should not be counted on to pass ranking value.
- Local build: still open

### Medium: Public GitHub repository points to the vercel.app address, not bellix.us
- Evidence: github.com/cognio-labs/logo-ai-remover-main is public (GitHub API). Its homepage field is https://logo-ai-remover-main.vercel.app (rel=nofollow). The verifier found no bellix.us link on the repository page.
- Fix: Owner changes the repository website field to https://www.bellix.us/ (also confirm that the repository is meant to be public).
- Local build: still open

### Low: vercel.app alias serves the site with status 200
- Evidence: https://logo-ai-remover-main.vercel.app/ returns 200, meta robots index, follow, canonical https://www.bellix.us. next.config.mjs redirects only the bare bellix.us host.
- Fix: The canonical already points to the right host. Optionally add a permanent host redirect for the alias, after checking that no API, OAuth or extension flow uses it.
- Local build: still open

### Info: Domain is about 100 days old
- Evidence: RDAP (rdap.nic.us): registered 2026-09-23, expires 2027-09-23.
- Fix: Expect few links at this age; keep auto-renew on.
- Local build: not checked

### Info: Other businesses use the Bellix name
- Evidence: https://www.bellix.co/ is titled 'Bellix Aesthetics | Skin & Cosmetic Clinic, New Farm'; the exact-domain search also returned a 'Derma-Bellix' page. bellix.dev is in the CC graph but did not respond. Brand-query rankings could not be measured (search challenged the script).
- Fix: Use the same name, URL and description in every listing so the web tool is distinguishable.
- Local build: not checked

## Places Bellix could genuinely be listed (free option only; nothing was submitted)

Reachability was checked on 2027-01-01. A working page does not mean acceptance or a followed link.

| Place | Link | Check | Note |
|---|---|---|---|
| Chrome Web Store | https://chrome.google.com/webstore/devconsole | opens at sign-in | Extension source and STORE_LISTING.md exist in D:/logo-ai-remover-main/chrome-extension; privacy page live (200). Publication status not determined. |
| Microsoft Edge Add-ons | https://partner.microsoft.com/en-us/dashboard/microsoftedge/public/login | opens at sign-in | Same extension; compatibility not tested. |
| SaaSHub | https://www.saashub.com/services/submit | 200 |  |
| AlternativeTo | https://alternativeto.net/ | 403 to script; open in browser |  |
| Product Hunt | https://www.producthunt.com/posts/new | 403 to script; open in browser |  |
| Launching Next | https://www.launchingnext.com/submit/ | 200 |  |
| BetaList | https://betalist.com/submissions/new | 200; early-stage fit to confirm |  |
| Indie Hackers | https://www.indiehackers.com/products/new | sign-in |  |
| Uneed | https://www.uneed.best/ | home page 200; terms not checked |  |
| Peerlist | https://peerlist.io/ | home page 200; terms not checked |  |
| Fazier | https://fazier.com/ | home page 200; terms not checked |  |
| Microlaunch | https://microlaunch.net/ | home page 200; terms not checked |  |
| Hacker News Show HN | https://news.ycombinator.com/showhn.html | rules page 200 |  |

**Owner decision:** There's An AI For That (403 to script), Toolify (403) and Futurepedia (200) are AI directories. Listing there presents Bellix as an AI product, which conflicts with the owner rule, so they are not recommended by default.

**Not yet:** MCP directories (the official registry, Glama). The live endpoint answers 401 and publishes OAuth metadata, but the 12 December project note says dynamic client registration is off and no Claude or ChatGPT connection had been verified. Directory visitors would probably be unable to connect.

**Earned links:** answer real questions with disclosure, and send the authors of existing comparison articles a short factual note. Drafts are in `docs/backlink-kit.md`. Do not buy links, exchange links or post reviews.

Not suitable: Google Business Profile (online-only tool), Wikipedia or Wikidata (no independent coverage found).

For on-page trust signals run the content and technical audits; they are not repeated here.
