// Tells Bing and other IndexNow search engines which pages changed. Google does not use IndexNow.
//   node scripts/indexnow-submit.mjs          check only, sends nothing
//   node scripts/indexnow-submit.mjs --send   submit the URLs
// Run it after a deploy. It stops if a sitemap URL is not live yet.
const HOST = "www.bellix.us";
const KEY = "fee870c3771059fd4bfccc29e83eb1bd";
const KEY_URL = `https://${HOST}/${KEY}.txt`;
const get = (url) => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20000) });

const { readFile } = await import("node:fs/promises");
const xml = await readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);

const keyResponse = await get(KEY_URL);
const keyOk = keyResponse.ok && (await keyResponse.text()).trim() === KEY;
const statuses = await Promise.all(urls.map(async (url) => [(await get(url)).status, url]));
for (const [status, url] of statuses) console.log(status, url);
console.log(`Key file: ${keyOk ? "ok" : "missing or wrong"}`);

if (!keyOk || statuses.some(([status]) => status !== 200)) {
  console.error("Not ready: deploy first, then run this again.");
  process.exitCode = 1;
} else if (!process.argv.includes("--send")) {
  console.log(`Check only. Add --send to submit ${urls.length} URLs.`);
} else {
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_URL, urlList: urls }),
    signal: AbortSignal.timeout(20000),
  });
  console.log(`IndexNow replied ${response.status} ${await response.text()}`);
  if (!response.ok) process.exitCode = 1;
}
