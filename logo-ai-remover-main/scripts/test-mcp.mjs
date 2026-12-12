/**
 * End-to-end test of /api/mcp against a stand-in for Supabase.
 * Nothing real is contacted.
 *
 *   node scripts/test-mcp.mjs --build     build with test settings, then test
 *   node scripts/test-mcp.mjs             test an existing test build
 *
 * A --build output points at the stand-ins. Run `npm run build` again before using .next.
 */
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { chromium } from "playwright-core";

const STUB = "http://127.0.0.1:54999";
const APP = "http://127.0.0.1:5691";
const ENDPOINT = `${APP}/api/mcp`;
const env = {
  ...process.env,
  SUPABASE_URL: STUB,
  NEXT_PUBLIC_SUPABASE_URL: STUB,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon",
  SUPABASE_SERVICE_ROLE_KEY: "test-service",
  MCP_RESOURCE_URL: ENDPOINT,
  MCP_OAUTH_CLIENT_IDS: "chatgpt-test",
  MCP_OAUTH_ALLOW_ANY_CLIENT: "false",
  RESEND_API_KEY: "",
};

const next = ["node_modules/next/dist/bin/next"];
if (process.argv.includes("--build")) {
  const built = spawnSync(process.execPath, [...next, "build"], { env, stdio: "inherit" });
  assert.equal(built.status, 0, "next build failed");
}

// ---- stand-ins ---------------------------------------------------------------
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const jwt = (claims) =>
  `${b64({ alg: "ES256" })}.${b64({ iss: `${STUB}/auth/v1`, aud: "authenticated", ...claims })}.sig`;
const alice = { id: "11111111-1111-4111-8111-111111111111", email: "alice@example.test" };
const bob = { id: "22222222-2222-4222-8222-222222222222", email: "bob@example.test" };
const carol = { id: "33333333-3333-4333-8333-333333333333", email: "carol@example.test" };
const tokens = new Map([
  [jwt({ sub: alice.id, client_id: "chatgpt-test" }), alice],
  [jwt({ sub: bob.id, client_id: "chatgpt-test" }), bob],
  [jwt({ sub: carol.id, client_id: "chatgpt-test" }), carol],
  [jwt({ sub: alice.id }), alice], // website session token: no client_id
  [jwt({ sub: alice.id, client_id: "someone-else" }), alice],
]);
const [aliceToken, bobToken, blockedToken, sessionToken, foreignToken] = [...tokens.keys()];
const items = [
  {
    id: "i-bob",
    user_id: bob.id,
    name: "Bob secret",
    item_type: "project",
    created_at: "2026-01-01T00:00:00Z",
  },
];

const signInRequests = [];
const decisions = [];
const revoked = [];

const stub = createServer((req, res) => {
  const url = new URL(req.url, STUB);
  const send = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": APP,
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    });
    res.end(JSON.stringify(body));
  };
  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    if (req.method === "OPTIONS") return send(200, {});
    // Stand-in for the parts of Supabase Auth the consent page calls.
    if (url.pathname === "/auth/v1/authorize") {
      signInRequests.push(url.searchParams);
      return send(200, {});
    }
    if (url.pathname === "/auth/v1/oauth/authorizations/auth-1") {
      return send(200, {
        authorization_id: "auth-1",
        redirect_uri: "https://chatgpt.com/connector/oauth/x",
        client: { id: "chatgpt-test", name: "ChatGPT" },
        user: { id: alice.id, email: alice.email },
        scope: "openid email profile",
      });
    }
    if (url.pathname === "/auth/v1/oauth/authorizations/auth-1/consent") {
      decisions.push(JSON.parse(Buffer.concat(chunks).toString()).action);
      return send(200, { redirect_url: `${APP}/oauth/consent?error_description=done` });
    }
    if (url.pathname === "/auth/v1/user/oauth/grants") {
      if (req.method === "DELETE") {
        revoked.push(url.searchParams.get("client_id"));
        return send(200, {});
      }
      const grant = { client: { id: "chatgpt-test", name: "ChatGPT" }, scopes: [] };
      return send(200, revoked.length ? [] : [{ ...grant, granted_at: "2026-01-01T00:00:00Z" }]);
    }
    if (url.pathname === "/auth/v1/user") {
      const user = tokens.get((req.headers.authorization || "").replace("Bearer ", ""));
      return user
        ? send(200, { ...user, email_confirmed_at: "2026-01-01T00:00:00Z", user_metadata: {} })
        : send(401, { message: "invalid JWT" });
    }
    const one = req.headers.accept?.includes("vnd.pgrst.object");
    const table = url.pathname.replace("/rest/v1/", "");
    const eq = (key) => url.searchParams.get(key)?.replace("eq.", "");
    if (table === "profiles") {
      const row = { status: eq("id") === carol.id ? "blocked" : "active" };
      return send(200, one ? row : [row]);
    }
    if (table === "user_items" && req.method === "GET") {
      return send(
        200,
        items.filter((item) => item.user_id === eq("user_id")),
      );
    }
    if (table === "user_items") {
      const row = {
        id: `i-${items.length}`,
        created_at: new Date().toISOString(),
        ...JSON.parse(Buffer.concat(chunks).toString()),
      };
      items.push(row);
      return send(201, one ? row : [row]);
    }
    if (table === "user_roles") return send(200, one ? { role: "user" } : []);
    if (table === "subscriptions")
      return send(406, { code: "PGRST106", message: "schema not exposed" });
    return send(200, one ? {} : []);
  });
});
await new Promise((resolve) => stub.listen(54999, "127.0.0.1", resolve));

const app = spawn(process.execPath, [...next, "start", "-p", "5691", "-H", "127.0.0.1"], {
  env,
  stdio: "ignore",
});
for (let i = 0; ; i++) {
  if (
    await fetch(`${APP}/api/mcp/health`).then(
      () => true,
      () => false,
    )
  )
    break;
  assert.ok(i < 100, "app did not start");
  await new Promise((resolve) => setTimeout(resolve, 300));
}

// ---- tests -------------------------------------------------------------------
const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push(true);
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push(false);
    console.log(`FAIL ${name}\n     ${error.message}`);
  }
}
const rpc = (token, body, headers = {}) =>
  fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const connect = async (token) => {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(ENDPOINT), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  );
  return client;
};
const ping = { jsonrpc: "2.0", id: 1, method: "ping" };

try {
  await test("health reports configured", async () => {
    const response = await fetch(`${APP}/api/mcp/health`);
    assert.equal(response.status, 200);
  });
  await test("protected resource metadata (both paths)", async () => {
    for (const path of [
      "/.well-known/oauth-protected-resource",
      "/.well-known/oauth-protected-resource/api/mcp",
    ]) {
      const body = await (await fetch(APP + path)).json();
      assert.equal(body.resource, ENDPOINT);
      assert.deepEqual(body.authorization_servers, [`${STUB}/auth/v1`]);
    }
  });
  await test("no token -> 401 with resource_metadata", async () => {
    const response = await rpc(null, ping);
    assert.equal(response.status, 401);
    assert.match(
      response.headers.get("www-authenticate"),
      /resource_metadata=".+oauth-protected-resource"/,
    );
  });
  await test("forged, session and foreign-client tokens refused", async () => {
    assert.equal(
      (await rpc(jwt({ sub: alice.id, client_id: "chatgpt-test", x: 1 }), ping)).status,
      401,
    );
    assert.equal((await rpc(sessionToken, ping)).status, 401);
    assert.equal((await rpc("bellix_admin_auth_token_2026", ping)).status, 401);
    assert.equal((await rpc(foreignToken, ping)).status, 403);
  });
  await test("blocked account refused", async () => {
    assert.equal((await rpc(blockedToken, ping)).status, 403);
  });
  await test("unknown browser origin refused, GET is 405, bad JSON is 400, large body 413", async () => {
    assert.equal((await rpc(aliceToken, ping, { Origin: "https://evil.example" })).status, 403);
    assert.equal(
      (await fetch(ENDPOINT, { headers: { Authorization: `Bearer ${aliceToken}` } })).status,
      405,
    );
    assert.equal((await rpc(aliceToken, "{nope")).status, 400);
    assert.equal((await rpc(aliceToken, "x".repeat(70_000))).status, 413);
  });

  // The consent page in a real browser. CSP is bypassed only because the stand-in is on localhost.
  // Playwright’s own Chromium if installed, else a local Chrome or Edge.
  const browser = await chromium
    .launch()
    .catch(() => chromium.launch({ channel: "chrome" }))
    .catch(() => chromium.launch({ channel: "msedge" }));
  const client = await connect(aliceToken);
  await test("Claude and ChatGPT browser origins accepted", async () => {
    for (const origin of ["https://claude.ai", "https://chatgpt.com"]) {
      assert.equal((await rpc(aliceToken, ping, { Origin: origin })).status, 200, origin);
    }
  });
  await test("initialize", async () => {
    assert.equal(client.getServerVersion().name, "bellix");
  });
  await test("tools/list: implemented tools only", async () => {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((tool) => tool.name).sort(), [
      "bellix_create_project",
      "bellix_get_billing",
      "bellix_get_projects",
      "bellix_get_status",
      "bellix_get_user_profile",
      "bellix_open_studio",
    ]);
  });
  await test("status and profile", async () => {
    const status = (await client.callTool({ name: "bellix_get_status", arguments: {} }))
      .structuredContent;
    const by = Object.fromEntries(status.features.map((f) => [f.feature, f.available]));
    assert.equal(by["Image watermark remover"], true);
    assert.equal(by["Video watermark remover"], true);
    assert.equal(by["Background removal"], false);
    assert.equal(by.Projects, true);
    assert.equal(by.Billing, false);
    assert.equal(by["Image generation"], false);
    const profile = (await client.callTool({ name: "bellix_get_user_profile", arguments: {} }))
      .structuredContent;
    assert.equal(profile.id, alice.id);
  });
  await test("projects are isolated per user", async () => {
    await client.callTool({ name: "bellix_create_project", arguments: { name: "Alice one" } });
    const mine = (await client.callTool({ name: "bellix_get_projects", arguments: {} }))
      .structuredContent;
    assert.deepEqual(
      mine.projects.map((p) => p.name),
      ["Alice one"],
    );
    const other = await connect(bobToken);
    const theirs = (await other.callTool({ name: "bellix_get_projects", arguments: {} }))
      .structuredContent;
    assert.deepEqual(
      theirs.projects.map((p) => p.name),
      ["Bob secret"],
    );
    await other.close();
  });
  await test("invalid input rejected", async () => {
    const result = await client
      .callTool({ name: "bellix_create_project", arguments: { name: "" } })
      .catch((e) => ({ isError: true, e }));
    assert.equal(result.isError, true);
    assert.equal(items.filter((item) => !item.name).length, 0);
  });
  await test("missing billing backend is reported, not faked", async () => {
    const result = await client.callTool({ name: "bellix_get_billing", arguments: {} });
    assert.equal(result.isError, true);
    assert.match(result.content[0].text, /Billing is unavailable/);
  });
  await test("per-user rate limit", async () => {
    let last;
    for (let i = 0; i < 11; i++)
      last = await client.callTool({ name: "bellix_create_project", arguments: { name: "n" } });
    assert.match(last.content[0].text, /Too many requests/);
  });
  await test("UI resource", async () => {
    const { contents } = await client.readResource({ uri: "ui://bellix/studio-v1.html" });
    assert.equal(contents[0].mimeType, "text/html;profile=mcp-app");
    assert.equal(contents[0]._meta.ui.domain, undefined);
    assert.match(contents[0].text, /ui\/initialize/);
    assert.doesNotMatch(contents[0].text, /__SITE__|test-service|[Bb]ackground remover/);
    assert.match(contents[0].text, new RegExp(`data-link="${APP}/video"`));
    new Function(contents[0].text.split("<script>")[1].split("</script>")[0]); // script parses
  });
  await test("consent page renders and existing pages still respond", async () => {
    for (const path of ["/oauth/consent", "/", "/image", "/video"]) {
      assert.equal((await fetch(APP + path)).status, 200, path);
    }
  });
  await test("website account API refuses guests and the old admin token", async () => {
    const get = (path, token) =>
      fetch(APP + path, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
    for (const path of ["/api/bellix/me", "/api/bellix/account/billing"]) {
      assert.equal((await get(path)).status, 401, path);
    }
    for (const token of [
      "bellix_admin_auth_token_2026",
      "bellix_admin_x",
      "nonsense-token-value",
    ]) {
      for (const path of [
        "/api/bellix/me",
        "/api/bellix/admin/dashboard",
        "/api/bellix/admin/users",
      ]) {
        assert.equal((await get(path, token)).status, 401, `${token} ${path}`);
      }
    }
    const cookie = await fetch(`${APP}/api/bellix/admin/users`, {
      headers: { Cookie: "bellix-session=bellix_admin_auth_token_2026" },
    });
    assert.equal(cookie.status, 401);
  });
  await test("signed-in users see only their account and no admin data", async () => {
    const get = (path) => fetch(APP + path, { headers: { Authorization: `Bearer ${bobToken}` } });
    const me = await (await get("/api/bellix/me")).json();
    assert.equal(me.user.email, bob.email);
    assert.equal((await get("/api/bellix/admin/dashboard")).status, 403);
    assert.equal((await get("/api/bellix/admin/users")).status, 403);
  });
  await test("other private APIs need authentication", async () => {
    for (const path of [
      "/api/items/mine",
      "/api/profile",
      "/api/admin/overview",
      "/api/admin/users",
      "/api/admin/team",
      "/api/admin/dashboard",
      "/api/admin/user-detail?id=x",
    ]) {
      const status = (await fetch(APP + path)).status;
      assert.ok(status === 401 || status === 403, `${path} -> ${status}`);
    }
  });
  await test("privacy and terms pages are served", async () => {
    for (const [path, title] of [
      ["/privacy-policy", "Privacy Policy"],
      ["/terms-and-conditions", "Terms of Service"],
    ]) {
      const response = await fetch(APP + path, { redirect: "manual" });
      assert.equal(response.status, 200, path);
      assert.match(await response.text(), new RegExp(`<h1[^>]*>${title}</h1>`));
    }
  });
  await test("browser: panel buttons and tools work inside a host", async () => {
    const { contents } = await client.readResource({ uri: "ui://bellix/studio-v1.html" });
    const bobClient = await connect(bobToken);
    const page = await browser.newPage();
    const opened = [];
    await page.exposeFunction("openLink", (url) => opened.push(url));
    await page.exposeFunction("callTool", (params) => bobClient.callTool(params));
    await page.setContent('<iframe style="width:600px;height:600px"></iframe>');
    await page.evaluate((html) => {
      const frame = document.querySelector("iframe");
      window.addEventListener("message", async ({ data, source }) => {
        if (source !== frame.contentWindow || data.id === undefined) return;
        const reply = (result) => source.postMessage({ jsonrpc: "2.0", id: data.id, result }, "*");
        if (data.method === "ui/initialize") reply({ hostContext: { theme: "light" } });
        if (data.method === "ui/open-link") reply(await window.openLink(data.params.url));
        if (data.method === "tools/call") reply(await window.callTool(data.params));
      });
      frame.srcdoc = html;
    }, contents[0].text);
    const panel = page.frameLocator("iframe");
    for (const kind of ["image", "video"]) {
      await panel.getByRole("tab", { name: new RegExp(`^${kind} watermark`, "i") }).click();
      await panel.getByRole("button", { name: `Open ${kind} remover` }).click();
    }
    await panel.getByRole("tab", { name: "Projects" }).click();
    await panel.getByText("Bob secret").waitFor();
    await panel.getByLabel("New project name").fill("From panel");
    await panel.getByRole("button", { name: "Create" }).click();
    await panel.getByText("From panel").waitFor();
    assert.deepEqual(opened, [`${APP}/image`, `${APP}/video`]);
    await bobClient.close();
    await page.close();
  });
  await test("browser: /image and /video load with a file picker and no script errors", async () => {
    for (const path of ["/image", "/video"]) {
      const page = await browser.newPage({ bypassCSP: true });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(APP + path);
      await page.locator('input[type="file"]').first().waitFor({ state: "attached" });
      assert.deepEqual(errors, [], path);
      await page.close();
    }
  });
  await client.close();

  const open = async (path, signedIn) => {
    const context = await browser.newContext({ bypassCSP: true });
    if (signedIn) {
      const session = {
        access_token: aliceToken,
        refresh_token: "r",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: alice,
      };
      await context.addInitScript(
        (value) => localStorage.setItem("sb-127-auth-token", value),
        JSON.stringify(session),
      );
    }
    const page = await context.newPage();
    await page.goto(APP + path);
    return page;
  };
  await test("browser: signed out shows Google sign-in that returns to the same request", async () => {
    const page = await open("/oauth/consent?authorization_id=auth-1", false);
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await page.waitForURL(/auth\/v1\/authorize/);
    assert.equal(signInRequests[0].get("provider"), "google");
    assert.equal(
      signInRequests[0].get("redirect_to"),
      `${APP}/oauth/consent?authorization_id=auth-1`,
    );
    assert.ok(signInRequests[0].get("code_challenge"), "PKCE challenge missing");
  });
  await test("browser: a failed sign-in is shown to the user", async () => {
    const page = await open("/oauth/consent?error_description=Access+was+denied", false);
    await page.getByText("Sign-in did not complete: Access was denied").waitFor();
  });
  await test("browser: approve records consent and follows the redirect", async () => {
    const page = await open("/oauth/consent?authorization_id=auth-1", true);
    await page.getByRole("heading", { name: "Connect ChatGPT to Bellix?" }).waitFor();
    await page.getByRole("button", { name: "Approve" }).click();
    await page.waitForURL(/error_description=done/);
    assert.deepEqual(decisions, ["approve"]);
  });
  await test("browser: connected app can be disconnected", async () => {
    const page = await open("/oauth/consent", true);
    await page.getByRole("button", { name: "Disconnect" }).click();
    await page.getByText("No apps are connected").waitFor();
    assert.deepEqual(revoked, ["chatgpt-test"]);
  });
  await browser.close();
} finally {
  app.kill();
  stub.close();
}

console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
