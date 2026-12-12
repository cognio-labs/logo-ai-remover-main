/**
 * Bellix Studio panel, served as an MCP Apps resource. Plain HTML so there is no extra build.
 * Change the URI version when the markup or script changes: hosts cache by URI.
 * Server data is only ever written with textContent.
 */
export const STUDIO_URI = "ui://bellix/studio-v1.html";

export const STUDIO_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bellix Studio</title>
<style>
  :root { color-scheme: light dark; --ink:#0b0f0d; --bg:#fff; --soft:#f4f2ea; --accent:#d0f471; }
  :root[data-theme="dark"] { --ink:#f4f2ea; --bg:#161a18; --soft:#232825; }
  * { box-sizing: border-box; }
  body { margin:0; padding:14px; font:14px/1.45 system-ui,sans-serif; color:var(--ink); background:var(--bg); }
  h1 { margin:0 0 10px; font-size:18px; }
  h2 { margin:14px 0 8px; font-size:15px; }
  nav { display:flex; flex-wrap:wrap; gap:6px; }
  button, input { font:inherit; color:inherit; border:2px solid var(--ink); border-radius:8px; background:var(--bg); padding:6px 10px; }
  button { cursor:pointer; font-weight:600; }
  button[aria-selected="true"], button.primary { background:var(--accent); color:#0b0f0d; }
  button:disabled { opacity:.55; cursor:default; }
  :focus-visible { outline:3px solid #2563eb; outline-offset:2px; }
  ul { list-style:none; margin:0; padding:0; display:grid; gap:6px; }
  li { background:var(--soft); border-radius:8px; padding:8px 10px; }
  small { display:block; opacity:.75; }
  form { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; }
  input[type="text"] { flex:1; min-width:160px; }
  #message { min-height:20px; margin:10px 0 0; }
</style>
</head>
<body>
<h1>Bellix Studio</h1>
<nav role="tablist" aria-label="Studio sections">
  <button role="tab" data-tab="status">Dashboard</button>
  <button role="tab" data-tab="image">Image watermark</button>
  <button role="tab" data-tab="video">Video watermark</button>
  <button role="tab" data-tab="projects">Projects</button>
</nav>

<section id="status" role="tabpanel">
  <h2>What works right now</h2>
  <ul id="features"><li>Loading…</li></ul>
</section>

<section id="image" role="tabpanel" hidden>
  <h2>Remove a watermark from an image</h2>
  <p>Your image is cleaned on the Bellix website.</p>
  <button type="button" class="primary" data-link="__SITE__/image">Open image remover</button>
</section>

<section id="video" role="tabpanel" hidden>
  <h2>Remove a watermark from a video</h2>
  <p>Your video is cleaned on the Bellix website.</p>
  <button type="button" class="primary" data-link="__SITE__/video">Open video remover</button>
</section>

<section id="projects" role="tabpanel" hidden>
  <h2>Your projects</h2>
  <form id="projectForm">
    <input id="projectName" type="text" maxlength="120" aria-label="New project name" placeholder="New project name" required>
    <button class="primary" type="submit">Create</button>
    <button type="button" id="refresh">Refresh</button>
  </form>
  <ul id="projectList"></ul>
</section>

<p id="message" role="status" aria-live="polite"></p>

<script>
(() => {
  const $ = (id) => document.getElementById(id);
  const pending = new Map();
  let nextId = 1;
  const post = (message) => window.parent.postMessage({ jsonrpc: "2.0", ...message }, "*");
  const request = (method, params) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    post({ id, method, params });
  });
  const say = (text) => { $("message").textContent = text || ""; };
  const textOf = (result) => (result?.content || []).filter((c) => c.type === "text").map((c) => c.text).join(" ");

  async function callTool(name, args) {
    const result = await request("tools/call", { name, arguments: args || {} });
    if (result?.isError) throw new Error(textOf(result) || "The request failed.");
    return result;
  }

  function row(title, detail) {
    const item = document.createElement("li");
    const head = document.createElement("strong");
    head.textContent = title;
    const note = document.createElement("small");
    note.textContent = detail;
    item.append(head, note);
    return item;
  }

  function showStatus(data) {
    if (!data?.features) return;
    $("features").replaceChildren(...data.features.map((f) =>
      row((f.available ? "✅ " : "⛔ ") + f.feature, f.note)));
  }

  async function loadProjects() {
    say("Loading projects…");
    try {
      const { structuredContent } = await callTool("bellix_get_projects");
      const list = structuredContent.projects;
      $("projectList").replaceChildren(...(list.length
        ? list.map((p) => row(p.name, new Date(p.createdAt).toLocaleDateString()))
        : [row("No projects yet", "Create one above.")]));
      say("");
    } catch (error) { say(error.message); }
  }

  function select(tab) {
    for (const button of document.querySelectorAll("[role=tab]")) {
      const active = button.dataset.tab === tab;
      button.setAttribute("aria-selected", String(active));
      $(button.dataset.tab).hidden = !active;
    }
    say("");
    if (tab === "projects") loadProjects();
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window.parent || event.data?.jsonrpc !== "2.0") return;
    const { id, method, params, result, error } = event.data;
    if (method === undefined) {
      const waiting = pending.get(id);
      if (!waiting) return;
      pending.delete(id);
      return error ? waiting.reject(new Error(error.message || "Request failed.")) : waiting.resolve(result);
    }
    if (method === "ui/notifications/tool-result") showStatus(params?.structuredContent);
    if (method === "ui/notifications/host-context-changed" && params?.theme)
      document.documentElement.dataset.theme = params.theme;
    if (id !== undefined && (method === "ping" || method === "ui/resource-teardown")) post({ id, result: {} });
  });

  document.querySelectorAll("[role=tab]").forEach((b) => b.addEventListener("click", () => select(b.dataset.tab)));
  document.querySelectorAll("[data-link]").forEach((b) =>
    b.addEventListener("click", () => request("ui/open-link", { url: b.dataset.link }).catch(() => say("Open " + b.dataset.link))));
  $("refresh").addEventListener("click", loadProjects);

  $("projectForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = $("projectName").value.trim();
    if (!name) return;
    say("Creating…");
    try {
      await callTool("bellix_create_project", { name });
      $("projectName").value = "";
      await loadProjects();
    } catch (error) { say(error.message); }
  });

  select("status");

  request("ui/initialize", {
    appInfo: { name: "bellix-studio", version: "1.0.0" },
    appCapabilities: { availableDisplayModes: ["inline"] },
    protocolVersion: "2026-01-26",
  }).then((init) => {
    if (init?.hostContext?.theme) document.documentElement.dataset.theme = init.hostContext.theme;
    post({ method: "ui/notifications/initialized" });
    new ResizeObserver(() => post({
      method: "ui/notifications/size-changed",
      params: { width: document.body.scrollWidth, height: document.documentElement.scrollHeight },
    })).observe(document.body);
  });
})();
</script>
</body>
</html>`;
