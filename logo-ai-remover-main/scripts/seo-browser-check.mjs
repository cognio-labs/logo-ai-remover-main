import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const base = process.argv[2] || "http://localhost:5681";
const evidencePath = process.argv[3] || "docs/seo/bellix-browser-check.json";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = { base, checks: [], measurements: [], copyMatches: [] };

try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await desktop.newPage();
  await page.goto(base, { waitUntil: "domcontentloaded" });
  const routeOrder = async () =>
    page.locator("header [aria-label='Main navigation'] a:visible").evaluateAll((links) =>
      links.map((link) => new URL(link.href).pathname)
        .filter((path) => ["/image", "/video", "/background-remover"].includes(path))
        .filter((path, index, routes) => routes.indexOf(path) === index),
    );
  assert.deepEqual(await routeOrder(), ["/image", "/video", "/background-remover"]);
  results.checks.push("Desktop navigation order passed");
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const phone = await mobile.newPage();
  await phone.goto(base + "/video", { waitUntil: "domcontentloaded" });
  await phone.locator("header button[aria-expanded]").click();
  const mobileLinks = await phone.locator("header a:visible").evaluateAll((anchors) =>
    anchors.map((a) => new URL(a.href).pathname)
      .filter((path) => ["/image", "/video", "/background-remover"].includes(path)),
  );
  assert.deepEqual(mobileLinks.slice(-3), ["/image", "/video", "/background-remover"]);
  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.equal(overflow, 0);
  results.checks.push("Mobile navigation order and viewport width passed at 390 × 844");
  for (const path of ["/image", "/video"]) {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    const cta = page.getByRole("link", { name: "Check SynthID (opens in a new tab)", exact: true }).first();
    const popupPromise = page.waitForEvent("popup");
    await cta.click();
    const popup = await popupPromise;
    await popup.waitForURL("**/synthid-verification");
    assert.equal(new URL(page.url()).pathname, path);
    await popup.close();
  }
  results.checks.push("Image and video SynthID links open separately and retain the editing tab");

  await page.goto(base + "/image", { waitUntil: "domcontentloaded" });
  await page.locator('input[type="file"]').first().setInputFiles("../samples/input/family.png");
  await page.getByRole("link", { name: "History", exact: true }).first().click();
  await page.waitForURL("**/history");
  await page.getByText("family.png", { exact: true }).waitFor({ timeout: 18000 });
  const response = await desktop.request.get(base + "/history");
  assert.match(response.headers()["x-robots-tag"], /noindex/);
  assert.match(response.headers()["cache-control"], /no-store/);
  const isolated = await desktop.newPage();
  await isolated.goto(base + "/history", { waitUntil: "domcontentloaded" });
  await isolated.getByText("No files in project history").waitFor();
  assert.equal(await isolated.getByText("family.png", { exact: true }).count(), 0);
  const download = page.waitForEvent("download");
  await page.getByTitle("Download family.png").click();
  assert.match((await download).suggestedFilename(), /family/);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByText("No files in project history").waitFor();
  results.checks.push("Image result saved and downloaded in its tab, hidden in a second tab, cleared on reload");

  for (const path of ["/", "/tools", "/background-remover", "/background-remover/sample-images", "/image", "/video", "/faq", "/features", "/how-it-works", "/about", "/contact", "/pricing", "/pdf-watermark-remover", "/clear-corner", "/api-reference", "/affiliate", "/synthid-verification"]) {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    const copy = await page.locator("body").innerText();
    const matches = copy.split("\n").filter((line) =>
      /\b(?:ai|artificial intelligence|neural|machine learning)\b|99\.9%|zero artifacts|150k|soc ?2|within [24] hours/i.test(line),
    );
    if (matches.length) results.copyMatches.push({ path, matches });
  }
} finally {
  await mkdir("docs/seo", { recursive: true });
  await writeFile(evidencePath, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
}
