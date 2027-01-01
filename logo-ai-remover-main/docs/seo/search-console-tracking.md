# Search Console tracking filters

Where: Search Console → Performance → Search results → **+ Add filter** → Query → **Custom (regex)**. Save a screenshot or export of each view on the 1st of every month.

| View | Match type | Regex |
|---|---|---|
| Brand searches | Matches | `bel{1,2}[ -]?ix\|bellapix` |
| Non-brand searches (the number that must grow) | Doesn't match | `bel{1,2}[ -]?ix\|bellapix` |
| Image intent | Matches | `(gemini\|nano ?banana).*(image\|photo\|picture\|png\|jpe?g\|logo\|sparkle)` |
| Video intent | Matches | `veo\|gemini.*(video\|mp4)\|video.*gemini` |
| Turn-off intent | Matches | `(turn off\|disable\|without).*watermark` |
| Size and position | Matches | `watermark.*(size\|position\|pixel)` |
| Questions | Matches | `^(how\|can\|what\|why\|where\|does\|is) ` |

Guide pages: Add filter → Page → Custom (regex) → `/guides/`

(In the table `\|` is shown escaped for Markdown. Type a plain `|` in Search Console.)

## Monthly log

| Month | Non-brand clicks | Non-brand impressions | Brand clicks | Referring domains (Links report) | Notes |
|---|---|---|---|---|---|
| Baseline (3 months to 2027-01-01) | not split | not split | 34 (`bellix`) of 55 total | 9 (DataForSEO) | 281 impressions, position 8 |
