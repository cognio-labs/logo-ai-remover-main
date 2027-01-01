import fs from "node:fs/promises";

const evidencePath = process.argv[2] || "docs/seo/bellix-local-after.json";
const data = JSON.parse(await fs.readFile(evidencePath, "utf8"));
const base = data.base;
const siteOrigin = "https://www.bellix.us";
const xml = await fs.readFile("public/sitemap.xml", "utf8");
const errors = [];
const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
const imageUrls = [...xml.matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map((match) => match[1]);
const videoUrls = [
  ...xml.matchAll(
    /<video:(?:thumbnail_loc|content_loc)>(.*?)<\/video:(?:thumbnail_loc|content_loc)>/g,
  ),
].map((match) => match[1]);
const rows = new Map(data.rows.map((row) => [row.path, row]));
const aliasDestinations = {
  "/remove/image": "/image",
  "/gemini-image-watermark-remover": "/image",
  "/remove/video": "/video",
  "/gemini-video-watermark-remover": "/video",
  "/faq": "/guides",
  "/how-it-works": "/guides",
  "/clear-corner": "/image",
  "/checkout": "/",
  "/payment/status": "/",
};
const descriptions = new Set();
const titles = new Set();
let structuredDataBlocks = 0;

for (const path of paths) {
  const row = rows.get(path);
  if (!row) {
    errors.push(`${path}: missing crawl row`);
    continue;
  }
  const h1s = row.headings?.filter((heading) => heading.level === "h1") || [];
  if (row.status !== 200) errors.push(`${path}: HTTP ${row.status}`);
  if (!row.canonical || new URL(row.canonical).href !== new URL(path, siteOrigin).href)
    errors.push(`${path}: canonical mismatch`);
  if (/noindex/i.test((row.robots || "") + (row.robotsHeader || "")))
    errors.push(`${path}: noindex`);
  if (h1s.length !== 1) errors.push(`${path}: expected one H1`);
  if (!row.title || titles.has(row.title) || (row.title.match(/Bellix/g) || []).length !== 1)
    errors.push(`${path}: missing or duplicate title or brand`);
  if (!row.description || descriptions.has(row.description))
    errors.push(`${path}: missing or duplicate description`);
  // Bellix does not sell itself as an AI tool (owner decision, 2027-01-01).
  if ([row.title, ...h1s.map((h) => h.text)].some((copy) => /\bAI\b/i.test(copy)))
    errors.push(`${path}: "AI" in title or H1`);
  titles.add(row.title);
  descriptions.add(row.description);
  for (const block of row.structuredData || []) {
    structuredDataBlocks++;
    if (block?.["@context"] !== "https://schema.org")
      errors.push(`${path}: invalid JSON-LD context`);
    for (const schema of block?.["@graph"] || [block]) {
      if (!schema?.["@type"]) errors.push(`${path}: missing schema type`);
      if (schema?.["@type"] === "WebApplication" && schema.url !== row.canonical)
        errors.push(`${path}: application schema URL mismatch`);
      if (
        schema?.["@type"] === "BreadcrumbList" &&
        (schema.itemListElement?.at(-1)?.item !== row.canonical ||
          !schema.itemListElement.every((item, index) => item.position === index + 1))
      )
        errors.push(`${path}: breadcrumb position or destination mismatch`);
      if (
        schema?.["@type"] === "VideoObject" &&
        (!schema.name ||
          !schema.description ||
          !schema.uploadDate ||
          !schema.thumbnailUrl ||
          !schema.contentUrl)
      )
        errors.push(`${path}: missing video schema fields`);
    }
  }
}

for (const [path, destination] of Object.entries(aliasDestinations)) {
  const row = rows.get(path);
  if (
    row?.status !== 308 ||
    row?.hops.length !== 1 ||
    new URL(row.destination).pathname !== destination
  )
    errors.push(`${path}: expected one 308 to ${destination}`);
}
for (const path of ["/seo-missing-page-check", "/upscale", "/video-enhancer"]) {
  if (rows.get(path)?.status !== 404) errors.push(`${path}: expected 404`);
}
for (const path of ["/history", "/account"]) {
  const row = rows.get(path);
  if (
    !/noindex, nofollow/.test(row?.robots || "") ||
    !/noindex, nofollow/.test(row?.robotsHeader || "") ||
    !/no-store/.test(row?.cacheControl || "")
  )
    errors.push(`${path}: private indexing/cache directives missing`);
}

for (const asset of [...imageUrls, ...videoUrls]) {
  const url = new URL(asset);
  const response = await fetch(new URL(url.pathname, base), { method: "HEAD" });
  if (
    url.origin !== siteOrigin ||
    response.status !== 200 ||
    !/^(image|video)\//.test(response.headers.get("content-type") || "")
  )
    errors.push(`${asset}: asset is unavailable or has an incorrect content type`);
}

console.log(
  JSON.stringify(
    {
      checkedSitemapPaths: paths.length,
      imageAssets: imageUrls.length,
      videoAssets: videoUrls.length,
      structuredDataBlocks,
      permanentAliases: Object.keys(aliasDestinations).length,
      errors,
    },
    null,
    2,
  ),
);
if (errors.length) process.exitCode = 1;
