// Builds the AI visibility dashboard and weekly report from CSV logs.
// Usage: node scripts/visibility-report.mjs
// It only reads local files and never estimates: a metric with no row is shown as "not measured".
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const DIR = "REPORTS/growth-2027-01";

function parseCsv(text) {
  const rows = [[]];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") (rows.at(-1).push(cell), (cell = ""));
    else if (c === "\n") (rows.at(-1).push(cell), (cell = ""), rows.push([]));
    else if (c !== "\r") cell += c;
  }
  rows.at(-1).push(cell);
  const [head, ...body] = rows.filter((r) => r.some(Boolean));
  return (body ?? []).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const read = (path) => (existsSync(path) ? parseCsv(readFileSync(path, "utf8")) : []);
const yes = (v) => /^(yes|true|1)$/i.test(v.trim());
const escape = (v) =>
  String(v).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// One run per file: the baseline first, then runs/YYYY-MM-DD.csv.
const runFiles = [
  `${DIR}/prompt-baseline.csv`,
  ...(existsSync(`${DIR}/runs`)
    ? readdirSync(`${DIR}/runs`)
        .filter((f) => f.endsWith(".csv"))
        .sort()
        .map((f) => `${DIR}/runs/${f}`)
    : []),
];

const runs = [];
for (const file of runFiles) {
  const groups = Map.groupBy(read(file), (r) => `${r.date}|${r.platform}`);
  for (const [key, rows] of groups) {
    const [date, platform] = key.split("|");
    const n = rows.length;
    const count = (field) => rows.filter((r) => yes(r[field] ?? "")).length;
    const domains = new Map();
    for (const r of rows)
      for (const d of new Set((r.domains_cited ?? "").split(";").map((d) => d.trim().replace(/^www\./, "")))) {
        if (d) domains.set(d, (domains.get(d) ?? 0) + 1);
      }
    runs.push({
      date,
      platform,
      prompts: n,
      mentioned: count("bellix_mentioned"),
      linked: count("bellix_linked"),
      recommended: count("bellix_recommended"),
      domains: [...domains].sort((a, b) => b[1] - a[1]).slice(0, 15),
    });
  }
}
runs.sort((a, b) => a.date.localeCompare(b.date));

const METRICS = [
  ["ai_crawler_answers", "Verified AI crawler: answer fetches"],
  ["ai_crawler_indexing", "Verified AI crawler: indexing fetches"],
  ["ai_crawler_training", "Verified AI crawler: training fetches"],
  ["ai_referral_visitors", "Human visitors from AI platforms"],
  ["organic_clicks", "Organic search clicks"],
  ["organic_impressions", "Organic search impressions"],
  ["referring_domains", "Genuine referring domains"],
  ["upload_started", "Tool: uploads started"],
  ["processing_completed", "Tool: processing completed"],
  ["download_requested", "Tool: downloads requested"],
  ["organic_visitors", "Qualified organic visitors"],
  ["returning_visitors", "Returning visitors"],
];
const metrics = read(`${DIR}/weekly-metrics.csv`);
const latest = (name) => metrics.filter((m) => m.metric === name && m.value !== "").at(-1);

// Freshness: every sitemap page is reviewed within 90 days, important ones from 30.
const today = new Date();
const dueRows = [
  ...readFileSync("public/sitemap.xml", "utf8").matchAll(
    /<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g,
  ),
]
  .map(([, url, date]) => [url, date, Math.floor((today - new Date(date)) / 86_400_000)])
  .filter(([, , age]) => age >= 30)
  .sort((a, b) => b[2] - a[2])
  .map(([url, date, age]) => [url, date, age > 90 ? `overdue (${age} days)` : `due (${age} days)`]);

// Prompts where others are cited and Bellix is not, with the page that should answer them.
const gaps = read(`${DIR}/query-gaps.csv`);
const gapCounts = Map.groupBy(gaps, (g) => `${g.coverage}|${g.bellix_page}`);
const gapRows = [...gapCounts]
  .map(([key, rows]) => {
    const [coverage, page] = key.split("|");
    return [page || "no page", coverage, rows.map((r) => r.prompt_no).join(" ")];
  })
  .sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));

const statusCount = (file) => {
  const out = {};
  for (const r of read(`${DIR}/${file}`)) out[r.status || "blank"] = (out[r.status || "blank"] ?? 0) + 1;
  return Object.entries(out);
};
const pipeline = [
  ["Directory listings", statusCount("directory-tracker.csv")],
  ["Editorial and community outreach", statusCount("backlink-opportunities.csv")],
];

const pct = (a, b) => (b ? `${a}/${b} (${Math.round((100 * a) / b)}%)` : "no runs");
const runRows = runs.map((r) => [
  r.date,
  r.platform,
  pct(r.mentioned, r.prompts),
  pct(r.linked, r.prompts),
  pct(r.recommended, r.prompts),
]);
const metricRows = METRICS.map(([key, label]) => {
  const m = latest(key);
  return [label, m ? m.value : "not measured", m ? `${m.period}, ${m.source}` : ""];
});
// Rates only when both sides come from the same week and source.
for (const [label, top, bottom] of [
  ["Tool completion rate (completed / uploads)", "processing_completed", "upload_started"],
  ["Download rate (downloads / completed)", "download_requested", "processing_completed"],
]) {
  const a = latest(top);
  const b = latest(bottom);
  const same = a && b && a.period === b.period && a.source === b.source && Number(b.value) > 0;
  metricRows.push([
    label,
    same ? `${Math.round((100 * a.value) / b.value)}%` : "not measured",
    same ? `${a.period}, ${a.source}` : "",
  ]);
}
metricRows.push(["Revenue", "not applicable", "Bellix is free"]);

const domainRows = (runs.at(-1)?.domains ?? []).map(([d, n]) => [d, `${n}/${runs.at(-1).prompts}`]);
const pipeRows = pipeline.flatMap(([name, s]) => s.map(([status, n]) => [name, status, n]));

const sections = [
  ["Bellix in answers", ["Date", "Platform", "Mentioned", "Linked", "Recommended"], runRows],
  ["Traffic, crawlers, links and tool use", ["Metric", "Latest value", "Period and source"], metricRows],
  ["Most cited sites in the latest run", ["Site", "Prompts citing it"], domainRows],
  ["Queries Bellix misses, by target page", ["Page", "Coverage", "Prompt numbers"], gapRows],
  [
    "Pages due for review",
    ["Page", "Last updated", "State"],
    dueRows.length ? dueRows : [["none", "", "all updated within 30 days"]],
  ],
  ["Pipeline", ["List", "Status", "Rows"], pipeRows],
];

const note =
  "Crawler fetches are not visitors. A web search proxy is not an assistant's own answer. Blank means not measured.";

const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bellix visibility</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:32px auto;padding:0 16px}
table{border-collapse:collapse;width:100%;margin-bottom:28px}td,th{border:1px solid #ccc;padding:6px 10px;text-align:left}
div{overflow-x:auto}</style><h1>Bellix visibility dashboard</h1><p>${note}</p>
${sections
  .map(
    ([title, head, rows]) =>
      `<h2>${title}</h2><div><table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${escape(c)}</td>`).join("")}</tr>`)
        .join("")}</table></div>`,
  )
  .join("\n")}</html>`;

const md = `# Bellix weekly growth report\n\n${note}\n\n${sections
  .map(
    ([title, head, rows]) =>
      `## ${title}\n\n| ${head.join(" | ")} |\n|${head.map(() => "---").join("|")}|\n${rows
        .map((r) => `| ${r.join(" | ")} |`)
        .join("\n")}\n`,
  )
  .join("\n")}`;

writeFileSync(`${DIR}/dashboard.html`, html);
writeFileSync(`${DIR}/weekly-report.md`, md);
console.log(`runs: ${runs.length}, metrics with data: ${METRICS.filter(([k]) => latest(k)).length}/${METRICS.length}`);
