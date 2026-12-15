# Bellix Chrome Extension

Manifest V3 extension that removes the **visible** Gemini sparkle watermark from images and videos the user owns or is allowed to edit.

## How it works (and why there is no API call)

I inspected the app and worker before choosing this design:

| Piece | What exists | Used by the extension? |
| --- | --- | --- |
| Image removal on bellix.us | Runs **in the browser** with the bundled `gwr-engine` (MIT). No server image endpoint is used by the site. | Yes, same engine, bundled |
| Video removal on bellix.us | Browser WebCodecs engine, or the Python worker at `VIDEO_WORKER_URL` (`POST /api/video/process`). | Browser engine only |
| Worker image route `/api/gemini-image/clean` | Exists in `watermark-backend/main.py`, but only for local dev. | No |
| `https://www.bellix.us/api/video-worker` | **Returns 503 "worker URL invalid" in production (checked 2026-12-15).** | No |

So the extension processes everything **on the user's device**. Nothing is uploaded, no secrets are needed and no backend is called. That also means there is no API to protect or rate-limit for this extension. The engine source is imported from `logo-ai-remover-main/src/lib/gwr-engine`, so website and extension share one implementation.

The manifest requests **no permissions and no host permissions**.

### Behaviour
- Popup: drag and drop or browse. Images are processed in the popup. Videos are handed to a full-tab studio (`popup.html#studio`) because a popup closes when it loses focus, which would cancel the job. The hand-off copy of the file is deleted as soon as the tab reads it, and stale copies are purged after 5 minutes.
- Validation: type by MIME/extension **and** magic bytes; images up to 25 MB, 16384 px per side, 64 MP; videos up to 500 MB (same as the worker's `MAX_UPLOAD_SIZE`); MP4/MOV/WebM.
- Honest results: if no confident sparkle is found, nothing is offered for download. Video exports are discarded unless size and duration match the original.
- Output: image as PNG (metadata is not carried over), video as H.264/AAC MP4.
- Does **not** remove invisible SynthID provenance marks and says so in the UI.

## Develop and test locally

Requires Node 20+ and the web app's dependencies (`npm install` in `logo-ai-remover-main/`); the build reuses its `esbuild`, `sharp`, `jszip` and `mediabunny`.

```bash
node chrome-extension/scripts/build.mjs          # dev build → chrome-extension/dist
node --test chrome-extension/tests/validate.test.mjs
```

Load it: open `chrome://extensions`, enable **Developer mode**, **Load unpacked**, choose `chrome-extension/dist`. Pin the Bellix icon from the puzzle menu.

End-to-end test in real Chromium (loads the extension via DevTools protocol, because current Chrome ignores `--load-extension`):

```bash
pip install playwright && python -m playwright install chromium
python chrome-extension/tests/e2e.py <watermarked-image> [watermarked-video]
```

## Production build and ZIP

```bash
node chrome-extension/scripts/build.mjs --prod --zip
# → chrome-extension/release/bellix-chrome-extension-v<version>.zip
```

Bump `version` in `manifest.json` (and `package.json`) for every Web Store upload.

## Publish to the Chrome Web Store

1. Register at <https://chrome.google.com/webstore/devconsole> (one-time US$5 fee), verify the publisher email.
2. **New item** → upload the ZIP.
3. Fill the listing from `STORE_LISTING.md`. Screenshots: 1280×800, take them from the studio tab (light and dark).
4. **Privacy** tab: single purpose from `STORE_LISTING.md`; permissions: none requested; "remote code": **No** (all code is in the package); data usage: nothing collected; certify the policy. Privacy policy URL: publish the text in `PRIVACY.md` on bellix.us (for example `/privacy-policy#chrome-extension`) and paste that URL.
5. Choose public visibility and regions, **Submit for review** (typically a few days).

## Known limits
- Desktop Chrome 116+ (WebCodecs). Mobile Chrome has no extensions.
- The optional ONNX denoiser used on the website for hard video cases (about 60 MB) is not bundled; the canvas cleanup path is used instead, which is the same path the site uses for confident Gemini sparkles.
- Large videos are processed in memory by the browser; very large files need RAM.
- Third-party notices ship in `THIRD_PARTY_NOTICES.txt` (gemini-watermark-remover MIT, mediabunny MPL-2.0).
- **Decision (2026-12-15): the extension is free and unlimited, with no login.** It never contacts a server, so no credits, plans or limits apply. The website's billing/credit system is untouched.
- **Analytics:** none inside the extension. DataFast's custom-goal API needs a private key plus a `datafast_visitor_id` from a visitor with prior pageviews on bellix.us, so it cannot record anonymous extension events without a relay and extra data collection. Visits started from the extension are attributed through UTM tags (`utm_source=chrome_extension`, `utm_medium=extension`, `utm_campaign=bellix_chrome_extension`, `utm_content=<button>`) that the site's existing DataFast script reads. Dashboard ingestion of those visits is **not verified**.
- **Worker hardening** (the extension does not use the worker): `watermark-backend/billing_access.py` now fails closed; see `watermark-backend/test_worker_security.py`.
