const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const sharp = require("sharp");
const ts = require("typescript");
const { NextRequest } = require("next/server");

const root = path.resolve(__dirname, "..");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) {
  return resolve.call(
    this,
    name.startsWith("@/") ? path.join(root, "src", name.slice(2)) : name,
    ...args,
  );
};
require.extensions[".ts"] = (module, filename) => {
  const options = {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  };
  module._compile(
    ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: options }).outputText,
    filename,
  );
};

const oauth = require("../src/lib/server/canva/oauth.ts");
oauth.getValidToken = async () => "mock-token";
const { isAllowedCanvaOutputUrl } = require("../src/lib/server/canva/background-removal.ts");
const { POST } = require("../src/app/api/remove-bg/route.ts");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "bellix-canva-test-"));
after(() => {
  for (const file of fs.readdirSync(temp)) fs.unlinkSync(path.join(temp, file));
  fs.rmdirSync(temp);
});

const origin = "http://127.0.0.1:5678";
const endpoint = origin + "/api/remove-bg";
Object.assign(process.env, {
  NODE_ENV: "development",
  CANVA_BG_REMOVAL_DEV_ENABLED: "true",
  CANVA_BG_REMOVAL_TRANSFORM_ENABLED: "true",
  CANVA_CLIENT_ID: "mock-client",
  CANVA_CLIENT_SECRET: "mock-secret",
  CANVA_TOKEN_ENCRYPTION_KEY: "a".repeat(64),
  CANVA_REDIRECT_URI: origin + "/api/canva/oauth/callback",
  IMAGE_WORKER_URL: "http://127.0.0.1:5000",
});

async function photo() {
  // 2 × 2 fixture with both fully opaque and transparent pixels.
  return sharp(Buffer.from([200, 30, 20, 255, 200, 30, 20, 220, 0, 0, 0, 0, 0, 0, 0, 0]), {
    raw: { width: 2, height: 2, channels: 4 },
  })
    .png()
    .toBuffer();
}

function upload(image, headers = {}, options = {}, baseOrigin = origin) {
  const body = new FormData();
  body.set("image", new Blob([image]), "fixture.png");
  body.set("image_type", "portrait");
  const requestHost = new URL(baseOrigin).host;
  return new NextRequest(baseOrigin + "/api/remove-bg", {
    method: "POST",
    body,
    headers: {
      host: requestHost,
      origin: baseOrigin,
      "sec-fetch-site": "same-origin",
      "X-Bellix-Use-Canva": "true",
      accept: "application/x-ndjson",
      ...headers,
    },
    ...options,
  });
}

function jsonJob(job) {
  return Response.json({ job });
}

function mockProvider(scenario, png) {
  let providerStarts = 0;
  let uploaded = null;
  const requests = [];
  global.fetch = async (resource, options) => {
    const url = new URL(resource);
    requests.push(url.pathname);
    if (url.host === "127.0.0.1:5000") {
      assert.equal(options.body.get("image_type"), "portrait");
      return new Response(png, {
        headers: { "Content-Type": "image/png", "X-Bellix-Model": "birefnet-general-lite" },
      });
    }
    const headers = new Headers(options.headers);
    if (url.host === "media-transformation.canva.com") {
      assert.equal(headers.get("authorization"), null);
      assert.equal(options.redirect, "error");
      assert.equal(url.search, "?signature=mock");
      return new Response(png);
    }
    assert.equal(url.host, "api.canva.com");
    assert.equal(headers.get("authorization"), "Bearer mock-token");
    if (url.pathname.endsWith("/capabilities")) {
      return Response.json({ capabilities: ["background_removal"] });
    }
    if (url.pathname.endsWith("/asset-uploads")) {
      uploaded = Buffer.from(options.body);
      assert.equal(headers.get("content-type"), "application/octet-stream");
      return jsonJob({ status: "in_progress", id: "upload-job" });
    }
    if (url.pathname.endsWith("/upload-job")) {
      return jsonJob({ status: "success", asset: { id: "asset-id", type: "image" } });
    }
    if (url.pathname.endsWith("/image-transformations")) {
      providerStarts++;
      const job = JSON.parse(options.body);
      assert.equal(job.asset_id, "asset-id");
      assert.deepEqual(job.transformations, [{ type: "background_removal" }]);
      assert.match(job.idempotency_key, /^[0-9a-f-]{36}$/);
      if (scenario === "quota") return new Response("mock", { status: 402 });
      if (scenario === "permission") return new Response("mock", { status: 403 });
      return jsonJob({ status: "in_progress", id: "transform-job" });
    }
    assert.ok(url.pathname.endsWith("/transform-job"));
    return jsonJob(
      scenario === "failure"
        ? { status: "failed" }
        : {
            status: "success",
            result: {
              asset: { id: "cutout", type: "image" },
              url: "https://media-transformation.canva.com/result.png?signature=mock",
            },
          },
    );
  };
  return {
    requests,
    starts: () => providerStarts,
    uploaded: () => uploaded,
  };
}

async function events(response) {
  assert.equal(response.headers.get("content-type"), "application/x-ndjson");
  return (await response.text()).trim().split("\n").map(JSON.parse);
}

test("AVIF and repeated uploads call Canva, poll both jobs, and return verified alpha", async () => {
  const png = await photo();
  const avif = await sharp(png).avif().toBuffer();
  const provider = mockProvider("success", png);
  const output = await events(await POST(upload(avif)));
  assert.deepEqual(output.map((event) => event.stage).filter(Boolean), [
    "Connecting to Canva",
    "Uploading image to Canva",
    "Removing background with Canva",
    "Preparing transparent PNG",
  ]);
  assert.equal(output.at(-1).engine, "canva");
  const resultMeta = await sharp(Buffer.from(output.at(-1).png, "base64")).metadata();
  assert.equal(resultMeta.format, "png");
  assert.equal(resultMeta.width, 2);
  assert.equal(resultMeta.height, 2);
  assert.equal(resultMeta.hasAlpha, true);
  assert.equal((await sharp(provider.uploaded()).metadata()).format, "png");
  assert.equal(provider.starts(), 1);

  const opaqueSource = await sharp({
    create: { width: 2, height: 2, channels: 3, background: { r: 200, g: 30, b: 20 } },
  })
    .png()
    .toBuffer();

  const repeated = await events(await POST(upload(opaqueSource, {}, {}, "http://localhost:5678")));
  assert.equal(repeated.at(-1).engine, "canva");
  const repeatedMeta = await sharp(Buffer.from(repeated.at(-1).png, "base64")).metadata();
  assert.equal(repeatedMeta.hasAlpha, true);
  assert.equal(provider.starts(), 2);

  const nonStream = await POST(upload(opaqueSource, { accept: "image/png" }));
  assert.equal(nonStream.status, 200);
  assert.equal(nonStream.headers.get("X-Bellix-Model"), "Canva");
  assert.equal(provider.starts(), 3);
});

test("Canva failure, quota and permission denial never invoke the local worker", async () => {
  const png = await photo();
  for (const [scenario, warning] of [
    ["failure", /Canva job ended with status failed/],
    ["quota", /HTTP 402.*insufficient allowance/],
    ["permission", /HTTP 403.*access denied/],
  ]) {
    const provider = mockProvider(scenario, png);
    const output = await events(await POST(upload(png)));
    assert.equal(output.at(-1).engine, "canva");
    assert.match(output.at(-1).error, warning);
    assert.equal(provider.starts(), 1);
    assert.ok(!provider.requests.some((url) => url.includes("127.0.0.1:5000")));
    assert.ok(!provider.requests.includes("/result.png"));
  }
});

test("invalid, large and cross-site requests cannot start Canva", async () => {
  const png = await photo();
  const large = await sharp({
    create: { width: 5001, height: 5000, channels: 3, background: "white" },
  })
    .jpeg()
    .toBuffer();
  const provider = mockProvider("success", png);
  assert.equal((await POST(upload(Buffer.from("not an image")))).status, 415);
  assert.equal((await POST(upload(png, { "Content-Length": "40000000" }))).status, 413);
  const output = await events(await POST(upload(large)));
  assert.match(output.at(-1).warning || output.at(-1).error, /25 megapixel/);
  for (const headers of [
    { origin: "https://example.test", accept: "image/png" },
    { "sec-fetch-site": "cross-site", accept: "image/png" },
  ]) {
    const resp = await POST(upload(png, headers));
    assert.equal(resp.status, 403);
    assert.match(resp.headers.get("content-type"), /^application\/json/);
  }
  assert.equal(provider.starts(), 0);
  assert.equal(provider.requests.length, 0);
});

test("cancelling during polling prevents transformation creation", async () => {
  const png = await photo();
  const provider = mockProvider("success", png);
  const abort = new AbortController();
  const response = await POST(upload(png, {}, { signal: abort.signal }));
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    assert.equal(done, false);
    if (decoder.decode(value).includes("Uploading image to Canva")) break;
  }
  abort.abort();
  await reader.cancel();
  assert.equal(provider.starts(), 0);
});

test("standard server requests skip Canva even with a connected account", async () => {
  const png = await photo();
  const provider = mockProvider("success", png);
  const output = await events(await POST(upload(png, { "X-Bellix-Use-Canva": "" })));
  assert.equal(output.at(-1).engine, "birefnet-general-lite");
  assert.deepEqual(provider.requests, ["/api/background/remove-advanced"]);
});

test("output host allowlist permits https canva subdomains and blocks SSRF targets", () => {
  assert.equal(
    isAllowedCanvaOutputUrl(new URL("https://media-transformation.canva.com/result.png?sig=1")),
    true,
  );
  assert.equal(
    isAllowedCanvaOutputUrl(new URL("https://media.canva.com/v2/image/result.png?csig=1")),
    true,
  );
  for (const badUrl of [
    "http://media-transformation.canva.com/result.png",
    "http://media.canva.com/result.png",
    "https://127.0.0.1/result.png",
    "https://169.254.169.254/latest/meta-data",
    "https://[::1]/result.png",
    "https://evilcanva.com/result.png",
    "https://media.canva.com.evil.test/result.png",
    "https://user:pass@media.canva.com/result.png",
    "https://media.canva.com:8443/result.png",
    "https://media.canva.com./result.png",
    "https://canva.com/result.png",
  ]) {
    assert.equal(isAllowedCanvaOutputUrl(new URL(badUrl)), false, `Expected blocked: ${badUrl}`);
  }
});

test("media.canva.com result downloads cleanly and logs only hostname without query string", async () => {
  const png = await photo();
  const opaqueSource = await sharp({
    create: { width: 2, height: 2, channels: 3, background: { r: 200, g: 30, b: 20 } },
  })
    .png()
    .toBuffer();
  const baseMock = mockProvider("success", png);
  const originalFetch = global.fetch;
  global.fetch = async (resource, options) => {
    const url = new URL(resource);
    if (url.host === "media.canva.com") {
      assert.equal(url.search, "?csig=mock-secret&token=tok-secret");
      return new Response(png);
    }
    const res = await originalFetch(resource, options);
    if (url.pathname.endsWith("/transform-job")) {
      return jsonJob({
        status: "success",
        result: {
          asset: { id: "cutout", type: "image" },
          url: "https://media.canva.com/v2/out.png?csig=mock-secret&token=tok-secret",
        },
      });
    }
    return res;
  };

  const logged = [];
  const origInfo = console.info;
  console.info = (...args) => logged.push(args.join(" "));
  try {
    const output = await events(await POST(upload(opaqueSource)));
    assert.equal(output.at(-1).engine, "canva");
    assert.equal(output.at(-1).error, undefined);
    assert.equal(baseMock.starts(), 1);
    assert.ok(logged.some((line) => line.includes("media.canva.com")));
    assert.ok(
      !logged.some(
        (line) => line.includes("mock-secret") || line.includes("tok-secret") || line.includes("?"),
      ),
    );
  } finally {
    console.info = origInfo;
  }
});

test("disallowed output host is blocked before fetch and never logs query string", async () => {
  const png = await photo();
  mockProvider("success", png);
  const originalFetch = global.fetch;
  let fetchedEvil = false;
  global.fetch = async (resource, options) => {
    const url = new URL(resource);
    if (url.host === "evilcanva.com") {
      fetchedEvil = true;
      return new Response(png);
    }
    const res = await originalFetch(resource, options);
    if (url.pathname.endsWith("/transform-job")) {
      return jsonJob({
        status: "success",
        result: {
          asset: { id: "cutout", type: "image" },
          url: "https://evilcanva.com/out.png?signature=topsecret123",
        },
      });
    }
    return res;
  };

  const logged = [];
  const origInfo = console.info;
  const origError = console.error;
  console.info = (...args) => logged.push(args.join(" "));
  console.error = (...args) => logged.push(args.join(" "));
  try {
    const output = await events(await POST(upload(png)));
    assert.match(output.at(-1).error, /Unexpected Canva output host/);
    assert.equal(fetchedEvil, false);
    assert.ok(logged.some((line) => line.includes("evilcanva.com")));
    assert.ok(!logged.some((line) => line.includes("topsecret123") || line.includes("signature=")));
  } finally {
    console.info = origInfo;
    console.error = origError;
  }
});

test("token-store ignores Supabase in development and gives actionable error on PGRST106 in Vercel production", async () => {
  const { readTokens } = require("../src/lib/server/canva/token-store.ts");
  const prevEnv = {
    NODE_ENV: process.env.NODE_ENV,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    VERCEL: process.env.VERCEL,
  };
  let supabaseCalls = 0;
  global.fetch = async (resource) => {
    const url = new URL(resource);
    if (url.host === "mock.supabase.co") {
      supabaseCalls++;
      return Response.json(
        { code: "PGRST106", message: "Invalid schema: bellix" },
        { status: 406 },
      );
    }
    throw new Error(`Unexpected fetch: ${url.href}`);
  };
  try {
    process.env.NODE_ENV = "development";
    process.env.SUPABASE_URL = "https://mock.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "mock-key";
    delete process.env.VERCEL;
    await readTokens("a".repeat(64));
    assert.equal(supabaseCalls, 0);

    process.env.NODE_ENV = "production";
    process.env.VERCEL = "1";
    await assert.rejects(
      () => readTokens("a".repeat(64)),
      /Could not read encrypted Canva tokens from persistent storage\. Ensure the bellix\.canva_oauth_tokens migration is applied/,
    );
    assert.equal(supabaseCalls, 1);
  } finally {
    for (const [key, value] of Object.entries(prevEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
