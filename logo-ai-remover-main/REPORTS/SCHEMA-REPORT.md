# Bellix.us schema report, 1 January 2027

Checked: the 11 live sitemap pages (fetched without JavaScript) and 16 pages from the local production build of 1 January 2027. Not checked: Google's Rich Results Test, validator.schema.org and Search Console. The bundled Python runtime is not set up (C: is full), so the pages were parsed with a small standard-library script.

## Result

All JSON-LD parses and uses `https://schema.org`. No Microdata or RDFa. FAQ questions and answers, and HowTo step names, appear in the page text. The local build fixes most live problems, but adds one false claim that should be corrected before deploying.

## Validation results

| Schema | Where | Status | Issues |
| --- | --- | --- | --- |
| Organization | every page | Fix before deploy | Local description says "no AI models or AI APIs"; the tools can run the FDnCNN neural network. No `sameAs`. |
| WebSite | every page | Fixed locally | Live has a `SearchAction` to `/tools?q=`, which returns 308 to the home page. |
| SoftwareApplication | `/image`, `/video` | Fix before deploy | Same false claim in both local descriptions and the `/image` feature list. No `offers`. |
| Article | guides | Fixed locally | Live has no `image`. The three local image files exist and the same URLs return 200 live. |
| BreadcrumbList | tools, guides, about, contact | Pass | Local guides include the Guides level. |
| ItemList | `/`, `/guides` | Pass | |
| ContactPage | `/contact` | Pass | |
| FAQPage | guides | Info | No Google rich result. Keep; do not add more for that purpose. |
| HowTo | tools, some guides | Info | No Google rich result. Harmless. |

## Recommendations, in order

1. **Remove the "no AI" claim before deploying.** Observation: `geminiPrecisionEngine.ts` applies an FDnCNN polish step, and the video engine loads the same runtime. The implementation report of the same day says not to claim "no AI model". The claim is in `src/app/layout.tsx`, `src/app/image/page.tsx`, `src/app/video/page.tsx`, `src/app/about/page.tsx`, `public/llms.txt` and `public/llms-full.txt`. It was not found in the live JSON-LD or live `llms.txt`. Check it worked: search `src` and `public/*.txt` for "no AI" and "without AI".
2. **Add the free `Offer` to both tools** (optional, small). The owner stated on 16 December 2026 that Bellix is free. The code leaves the price out (`includeOffer: false` in `src/components/site/ToolGuideLinks.tsx`). The terms still mention possible paid plans and daily limits; reconcile that first. Check it worked: both tool pages show `offers.price` "0".
3. **Deploy.** This fixes the `SearchAction`, the guide images and the product names on the live site.
4. **Add `sameAs` once real profiles exist.** Do not invent any.

## What not to do

- Do not add `aggregateRating` or `Review` without genuine user ratings. Google's software app rich result needs a rating or review as well as a price, so adding the price alone will not produce one.
- No `VideoObject` for now. The home showcase clip is not the main content of a watch page, and its upload date has not been confirmed.

## TO CONFIRM

- Real social or directory profile URLs for `sameAs`.
- Whether any paid plan or daily limit applies.

## Expectation

These changes improve accuracy. They are unlikely to change rankings by themselves: the 17 December audit found the main problems were indexing and a lack of mentions on other sites. Indexing has not been re-checked.

Corrected snippets: `generated-schema.json`.
