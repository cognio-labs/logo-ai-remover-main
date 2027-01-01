// Offline test of src/proxy.ts. No request reaches DataFast. Run: node scripts/test-bot-tracking.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/server") return next("next/server.js", context);
    if (specifier.startsWith("@/")) {
      return next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return next(specifier, context);
  },
});
const { NextRequest } = await import("next/server.js");
const { proxy } = await import("../src/proxy.ts");

const GPTBOT = "Mozilla/5.0 (compatible; GPTBot/1.3; +https://openai.com/gptbot)";
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/159.0.0.0 Safari/537.36";

const logs = [];
console.warn = (...args) => logs.push(`warn ${args.join(" ")}`);
console.info = (...args) => logs.push(`info ${args.join(" ")}`);

async function visit(path, { ua = GPTBOT, headers = {}, status = 200, body = {}, fail } = {}) {
  logs.length = 0;
  const calls = [];
  const pending = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) });
    if (fail) throw new Error("offline");
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  };
  const response = proxy(
    new NextRequest(`https://www.bellix.us${path}`, { headers: { "user-agent": ua, ...headers } }),
    { waitUntil: (promise) => pending.push(promise) },
  );
  assert.equal(response.headers.get("x-middleware-next"), "1", "the page must always load");
  await Promise.all(pending);
  return { calls, logs: [...logs] };
}

delete process.env.DATAFAST_WEBSITE_ID;
process.env.DATAFAST_BOT_TOKEN = " dfbot_test\n";

let r = await visit("/image?code=secret", {
  headers: {
    "x-real-ip": "52.167.144.166",
    "cf-connecting-ip": "6.6.6.6",
    referer: "https://www.bellix.us/auth?token=secret",
  },
  body: { success: true, tracked: true },
});
assert.equal(r.calls.length, 1);
assert.equal(r.calls[0].url, "https://datafa.st/api/ai-crawls");
assert.equal(r.calls[0].body.websiteId, "dfid_V7j5JzvHOdmUgfGYd8ynv");
assert.equal(r.calls[0].body.domain, "www.bellix.us");
assert.equal(r.calls[0].body.href, "https://www.bellix.us/image");
assert.ok(!JSON.stringify(r.calls[0].body).includes("secret"), "query strings must be removed");
assert.equal(r.calls[0].body.ai.ip, "52.167.144.166", "must use the IP set by Vercel");
assert.equal(r.calls[0].headers.Authorization, "Bearer dfbot_test", "token must be trimmed");
assert.deepEqual(r.logs, []);

for (const path of ["/robots.txt", "/llms.txt", "/llms-full.txt", "/sitemap.xml", "/guides"]) {
  assert.equal((await visit(path)).calls.length, 1, `${path} must be tracked`);
}
assert.equal((await visit("/", { ua: CHROME })).calls.length, 0, "people are not sent");
assert.equal((await visit("/og/home.jpg")).calls.length, 0, "images are not sent");

r = await visit("/", { body: { success: true, tracked: false, reason: "ingestion_disabled" } });
assert.match(r.logs[0], /^warn .*GPTBot \/ not recorded: ingestion_disabled/);
r = await visit("/", { body: { success: true, tracked: false, reason: "unverified_crawler" } });
assert.match(r.logs[0], /^info .*GPTBot \/ ignored/);
r = await visit("/", { status: 404, body: { success: false, error: "Website not found" } });
assert.match(r.logs[0], /^warn .*not recorded: 404 Website not found/);
r = await visit("/", { status: 502, body: "<html>" });
assert.match(r.logs[0], /^warn .*not recorded: 502 no details/);
r = await visit("/", { fail: true });
assert.match(r.logs[0], /^warn .*could not reach DataFast/);

delete process.env.DATAFAST_BOT_TOKEN;
r = await visit("/");
assert.equal(r.calls[0].headers.Authorization, undefined, "no token, no header");

console.log("Bot tracking: all checks passed");
