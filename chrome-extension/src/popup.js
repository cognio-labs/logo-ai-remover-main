import { ACCEPT, formatBytes, outputName, validateFile } from "./validate.js";
import { putHandoff, takeHandoff, purgeStale } from "./handoff.js";

// Outbound links carry UTM parameters so bellix.us analytics can attribute visits that start in
// the extension. Only the button name and a generic media type are included, never file details.
const TOOL_PATH = { image: "/gemini-image-watermark-remover", video: "/gemini-video-watermark-remover" };
function siteUrl(content, path = "/") {
  const u = new URL(path, "https://bellix.us");
  u.searchParams.set("utm_source", "chrome_extension");
  u.searchParams.set("utm_medium", "extension");
  u.searchParams.set("utm_campaign", "bellix_chrome_extension");
  u.searchParams.set("utm_content", content);
  return u.toString();
}
const studio = location.hash === "#studio";
const view = () => (studio ? "studio" : "popup");
const $ = (id) => document.getElementById(id);

const stage = $("stage");
const input = $("file");
input.accept = ACCEPT;

let file = null;
let kind = null;
let sourceUrl = null;
let resultUrl = null;
let controller = null;

const setState = (s) => (stage.dataset.state = s);

function openUrl(url) {
  if (typeof chrome !== "undefined" && chrome.tabs?.create) chrome.tabs.create({ url });
  else window.open(url, "_blank", "noopener");
}

/* ---------- theme ---------- */
$("theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("bellix-theme", next);
  } catch {
    /* storage blocked: theme still applies for this session */
  }
});
$("brand").addEventListener("click", (e) => (e.preventDefault(), openUrl(siteUrl(`${view()}_logo`))));
$("site").addEventListener("click", () =>
  openUrl(file ? siteUrl(`${view()}_open_website_${kind}`, TOOL_PATH[kind]) : siteUrl(`${view()}_open_website`)),
);
$("expand").addEventListener("click", () => {
  openUrl(chrome.runtime.getURL("popup.html#studio"));
  window.close();
});

/* ---------- notices ---------- */
function notice(title, body, { error = false, retry = true } = {}) {
  $("notice-title").textContent = title;
  $("notice-body").textContent = body;
  $("notice").classList.toggle("error", error);
  $("retry").hidden = !retry;
  setState("notice");
}

/* ---------- file selection ---------- */
function revoke() {
  if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  sourceUrl = resultUrl = null;
}

function reset() {
  controller?.abort();
  controller = null;
  revoke();
  file = kind = null;
  $("preview").replaceChildren();
  $("cmp-before").replaceChildren();
  $("cmp-after").replaceChildren();
  input.value = "";
  setState("idle");
}

function media(tag, url, extra = {}) {
  const el = document.createElement(tag);
  el.src = url;
  if (tag === "video") Object.assign(el, { muted: true, controls: true, playsInline: true, preload: "metadata" });
  Object.assign(el, extra);
  return el;
}

async function choose(selected) {
  if (!selected) return;
  const check = await validateFile(selected);
  if (!check.ok) return notice("Can't use this file", check.message, { error: true, retry: false });

  // Videos run in a full tab: a popup closes when it loses focus and would cancel the job.
  if (check.kind === "video" && !studio && typeof chrome !== "undefined" && chrome.runtime?.getURL) {
    try {
      await putHandoff(selected);
      openUrl(chrome.runtime.getURL("popup.html#studio"));
      window.close();
      return;
    } catch {
      return notice("Open the full tab for video", "Use the ⤢ button, then drop the video there.", { retry: false });
    }
  }

  revoke();
  file = selected;
  kind = check.kind;
  sourceUrl = URL.createObjectURL(file);
  $("fname").textContent = file.name;
  $("fsub").textContent = `${kind === "image" ? "Image" : "Video"} · ${formatBytes(file.size)}`;
  $("preview").replaceChildren(media(kind === "image" ? "img" : "video", sourceUrl, kind === "image" ? { alt: "Selected file" } : {}));
  $("status").hidden = true;
  $("run").hidden = false;
  $("run").disabled = false;
  $("cancel").hidden = true;
  setState("ready");
}

input.addEventListener("change", () => choose(input.files?.[0]));
$("remove").addEventListener("click", reset);
$("again").addEventListener("click", reset);
$("another").addEventListener("click", reset);
$("retry").addEventListener("click", () => (file ? run() : reset()));

const drop = $("drop");
["dragenter", "dragover"].forEach((t) =>
  drop.addEventListener(t, (e) => (e.preventDefault(), drop.classList.add("over"))),
);
["dragleave", "drop"].forEach((t) =>
  drop.addEventListener(t, (e) => (e.preventDefault(), drop.classList.remove("over"))),
);
drop.addEventListener("drop", (e) => {
  const files = e.dataTransfer?.files;
  if (files && files.length > 1) return notice("One file at a time", "Drop a single image or video.", { retry: false });
  choose(files?.[0]);
});
// Dropping outside the zone must not navigate the page to the file.
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => e.preventDefault());

/* ---------- progress ---------- */
function progress(fraction, label) {
  const bar = $("barwrap");
  bar.classList.toggle("indeterminate", fraction == null);
  if (fraction != null) {
    const pct = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
    $("bar").style.width = `${pct}%`;
    $("pct").textContent = `${pct}%`;
  } else {
    $("pct").textContent = "";
  }
  if (label) $("stage-label").textContent = label;
}

/* ---------- run ---------- */
async function run() {
  if (!file) return;
  controller = new AbortController();
  const { signal } = controller;
  setState("processing");
  $("status").hidden = false;
  $("run").hidden = true;
  $("cancel").hidden = false;
  progress(0.02, "Starting");
  try {
    let result;
    if (kind === "image") {
      const { processImage } = await import("./image.js");
      result = await processImage(file, { signal, onStage: (label, f) => progress(f, label) });
      if (!result.applied) return notice("No Gemini sparkle found", result.reason, { retry: false });
    } else {
      const { processVideo } = await import("./video.js");
      result = await processVideo(file, { signal, onProgress: (f, label) => progress(f, label) });
    }
    if (signal.aborted) return;
    show(result);
  } catch (err) {
    if (signal.aborted || err?.name === "AbortError") return reset();
    console.error("[bellix]", err);
    notice("Something went wrong", err?.message || "The file could not be processed.", { error: true });
  } finally {
    controller = null;
  }
}

function show(result) {
  const isImage = kind === "image";
  resultUrl = URL.createObjectURL(result.blob);
  const before = media(isImage ? "img" : "video", sourceUrl, isImage ? { alt: "Original" } : { controls: false });
  const after = media(isImage ? "img" : "video", resultUrl, isImage ? { alt: "Cleaned" } : { controls: false });
  $("cmp-before").replaceChildren(before);
  $("cmp-after").replaceChildren(after);
  if (!isImage) syncVideos(before, after);
  const range = $("range");
  range.value = 50;
  $("compare").style.setProperty("--pos", "50%");

  const dl = $("download");
  dl.href = resultUrl;
  dl.download = outputName(file.name, "-clean", isImage ? ".png" : ".mp4");
  dl.textContent = isImage ? "Download PNG" : "Download MP4";
  $("result-note").replaceChildren(
    Object.assign(document.createElement("b"), { textContent: "Done. " }),
    document.createTextNode(
      isImage
        ? `${result.width}×${result.height} PNG, ${formatBytes(result.blob.size)}. Review the corner before you use it.`
        : `${result.width}×${result.height} MP4, ${formatBytes(result.blob.size)}, ${result.frames} frames. Review the corner before you use it.`,
    ),
  );
  setState("done");
}

// Two stacked videos driven from one clock so the slider compares the same frame.
function syncVideos(a, b) {
  a.controls = false;
  const cmp = $("compare");
  const toggle = () => (a.paused ? (a.play(), b.play()) : (a.pause(), b.pause()));
  cmp.addEventListener("dblclick", toggle);
  a.loop = b.loop = true;
  a.play().catch(() => {});
  b.play().catch(() => {});
  a.addEventListener("timeupdate", () => {
    if (Math.abs(a.currentTime - b.currentTime) > 0.15) b.currentTime = a.currentTime;
  });
}

$("range").addEventListener("input", (e) => $("compare").style.setProperty("--pos", `${e.target.value}%`));
$("run").addEventListener("click", run);
$("cancel").addEventListener("click", () => controller?.abort());

/* ---------- startup ---------- */
(async () => {
  if (studio) {
    document.title = "Bellix Studio – Gemini Watermark Remover";
    try {
      const handed = await takeHandoff();
      if (handed) {
        await choose(handed);
        if (stage.dataset.state === "ready") run();
      }
    } catch {
      /* no hand-off available: start empty */
    }
  } else {
    purgeStale();
  }
})();
