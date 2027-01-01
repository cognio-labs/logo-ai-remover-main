import sys, json, subprocess, tempfile
from pathlib import Path
sys.path.append("C:/Users/PC/.claude/plugins/cache/agricidaniel-claude-seo/claude-seo/3.0.1/scripts")
from lighthouse_agentic import build_local_cmd
from browser_proxy import guarded_proxy, chromium_sandbox_enabled
from url_safety import validate_url_strict
BEACONS = ["*google-analytics.com/g/collect*","*analytics.google.com/g/collect*","*datafa.st/api/*","*/d342a55b50be0c45/vitals*","*/d342a55b50be0c45/view*","*/d342a55b50be0c45/event*"]
print("sandbox", chromium_sandbox_enabled())
pages = {"home":"/","image":"/image","video":"/video","guide":"/guides/remove-gemini-watermark-from-image"}
for run in range(3):
    for name, path in pages.items():
        url, _ = validate_url_strict("https://www.bellix.us" + path)
        with tempfile.TemporaryDirectory(prefix="lh-") as d, guarded_proxy() as proxy:
            out = Path(d) / "lhr.json"
            cmd = build_local_cmd(url, strategy="mobile", categories=["performance"], proxy_url=proxy, output_path=str(out))
            cmd += ["--blocked-url-patterns=" + p for p in BEACONS]
            p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=240)
            if not out.is_file():
                print(run, name, "ERR", (p.stderr or "")[-400:], flush=True); continue
            lhr = json.loads(out.read_text(encoding="utf-8"))
        a = lhr["audits"]
        v = lambda k: a.get(k, {}).get("numericValue")
        score = lhr["categories"]["performance"]["score"]
        row = dict(run=run, page=name, version=lhr["lighthouseVersion"], score=None if score is None else round(score*100),
                   fcp=v("first-contentful-paint"), lcp=v("largest-contentful-paint"), tbt=v("total-blocking-time"), cls=v("cumulative-layout-shift"),
                   si=v("speed-index"), tti=v("interactive"), bench=lhr["environment"].get("benchmarkIndex"), warnings=lhr.get("runWarnings"))
        print(json.dumps(row), flush=True)
        Path(f"lhr-{name}-{run}.json").write_text(json.dumps(lhr), encoding="utf-8")
