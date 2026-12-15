"""Real-Chrome end-to-end test. Loads chrome-extension/dist unpacked and processes real samples.
Usage: python chrome-extension/tests/e2e.py <image> [video]
Requires: pip install playwright, and Google Chrome installed. Build first (node scripts/build.mjs)."""
import json, re, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

dist = str(Path(__file__).resolve().parent.parent / "dist")
image = sys.argv[1]
video = sys.argv[2] if len(sys.argv) > 2 else None
out = Path(tempfile.mkdtemp(prefix="bellix-e2e-"))

with sync_playwright() as p:
    profile = out / "profile"
    ctx = p.chromium.launch_persistent_context(
        str(profile), headless=False, accept_downloads=True,
        ignore_default_args=["--disable-extensions"], args=["--enable-unsafe-extension-debugging"],
    )
    # Current Chrome ignores --load-extension; the DevTools protocol is the supported route.
    ext_id = ctx.browser.new_browser_cdp_session().send("Extensions.loadUnpacked", {"path": dist})["id"]
    print("extension id:", ext_id)
    errors = []
    network = []  # every request that leaves the browser (not extension/blob/data)
    ctx.on("request", lambda r: network.append(r.url) if not r.url.startswith(("chrome-extension:", "blob:", "data:")) else None)
    def newpage(hash=""):
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        pg.goto(f"chrome-extension://{ext_id}/popup.html{hash}")
        return pg

    # --- invalid file is refused ---
    pg = newpage()
    bad = out / "evil.png"; bad.write_bytes(b"not really a png at all....")
    pg.set_input_files("#file", str(bad))
    pg.wait_for_selector("#stage[data-state=notice]")
    print("invalid file ->", pg.inner_text("#notice-body"))
    assert "do not match" in pg.inner_text("#notice-body")

    # --- real image ---
    pg.click("#another")
    pg.set_input_files("#file", image)
    pg.wait_for_selector("#stage[data-state=ready]")
    pg.click("#run")
    pg.wait_for_selector("#stage[data-state=done],#stage[data-state=notice]", timeout=60000)
    state = pg.get_attribute("#stage", "data-state")
    print("image state:", state, "|", pg.inner_text("#result-note") if state == "done" else pg.inner_text("#notice-body"))
    if state == "done":
        with pg.expect_download() as d:
            pg.click("#download")
        dl = d.value; dest = out / dl.suggested_filename; dl.save_as(str(dest))
        print("downloaded:", dest)
    time.sleep(1.5)  # let the compare media decode
    pg.screenshot(path=str(out / "popup-image.png"))

    # --- theme toggle ---
    before = pg.evaluate("document.documentElement.dataset.theme"); pg.click("#theme")
    after = pg.evaluate("document.documentElement.dataset.theme"); print("theme", before, "->", after); assert before != after

    # --- video (studio tab) ---
    if video:
        st = newpage("#studio")
        st.set_input_files("#file", video)
        st.wait_for_selector("#stage[data-state=ready]")
        st.click("#run")
        t0 = time.time()
        st.wait_for_selector("#stage[data-state=done],#stage[data-state=notice]", timeout=300000)
        state = st.get_attribute("#stage", "data-state")
        print(f"video state: {state} in {time.time()-t0:.1f}s |", st.inner_text("#result-note") if state == "done" else st.inner_text("#notice-body"))
        if state == "done":
            with st.expect_download() as d:
                st.click("#download")
            dl = d.value; dest = out / dl.suggested_filename; dl.save_as(str(dest)); print("downloaded:", dest, dest.stat().st_size)
        time.sleep(2)
        st.screenshot(path=str(out / "studio-video.png"))
    print("page errors:", errors or "none")
    print("external network requests during run:", network or "none")
    assert not network, "extension must not make network requests"
    print("artifacts in", out)
    ctx.close()
