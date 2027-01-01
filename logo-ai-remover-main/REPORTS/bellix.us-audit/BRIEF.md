# Shared brief for the bellix.us audit (1 January 2027)

Site: https://www.bellix.us/ . A free web tool site: `/image` cleans the visible Gemini sparkle watermark, `/video` cleans visible Gemini and Veo marks. It does not remove invisible SynthID. Not local, not e-commerce.

Owner's goals: rank for the brand name "Bellix"; rank and get cited for "remove Gemini watermark" and related searches; technically clean, fast, trustworthy.

## Files (all under D:/logo-ai-remover-main/logo-ai-remover-main)
- Audit output dir: `REPORTS/bellix.us-audit/`. Shared capture in `raw/` (crawl-summary.json, keyword-discovery.json, homepage.html, homepage-render.json, robots.txt, robots-headers.txt, sitemap.xml, llms.txt). Reuse it.
- **The live site is OLDER than the local code.** Undeployed fixes are described in `REPORTS/SEO-IMPLEMENTATION-2027-01-01.md`. Their prerendered HTML is in `.next/server/app/*.html`. For each live finding say whether the local build already fixes it: `fixed locally`, `still open` or `not checked`.
- Earlier work: `../REPORTS/AI-VISIBILITY-AUDIT.md` (17 Dec), `REPORTS/SCHEMA-REPORT.md` (today, schema is already audited).

## Rules
- Do NOT edit anything outside `REPORTS/bellix.us-audit/`. No source edits, no builds, no dev servers on the project, no git writes, no submissions to any external service, no forms.
- Write `REPORTS/bellix.us-audit/findings/<your-name>.md` and `.json`. In JSON: {"category","score"(0-100, or null if you could not measure),"findings":[{"severity":"Critical|High|Medium|Low|Info","title","evidence","fix","local_status"}]}.
- Report only what you observed. Say what you could not check. No invented metrics, reviews, backlinks or business facts. Never recommend keyword stuffing, fake reviews or paid links.
- Owner rule: do not recommend branding Bellix as "AI". Bellix is free. The tools can run a neural denoiser (FDnCNN), so "no AI models" claims are false.
- No Google Search Console, PageSpeed API key, CrUX, GA4, Bing or DataForSEO access.
- The C: drive is almost full. Before running any script: `export CLAUDE_SEO_DATA_DIR=D:/claude-seo-data TMP=D:/claude-seo-data/tmp TEMP=D:/claude-seo-data/tmp TMPDIR=D:/claude-seo-data/tmp PYTHONIOENCODING=utf-8`. Write temporary files only there or in your output dir.
- Final reply to the orchestrator: at most 200 words with the score and the top findings.
