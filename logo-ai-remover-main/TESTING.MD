# Bellix.us — Testing and verification

## Existing backend coverage

| File under `backend/tests/`  | Coverage represented by source/test names                                               |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `test_job_isolation.py`      | Independent uploads, job-specific processing/download, refresh, failure and API aliases |
| `test_frame_identity.py`     | Frame sequence and unchanged content outside masks                                      |
| `test_image_upscale.py`      | Upscale flow/formats, invalid/oversized input and isolation                             |
| `test_pdf_cleaner.py`        | Upload/preview, document cleaning and isolation                                         |
| `test_background_remover.py` | Capabilities, sync/async removal, compositing and brush refinement                      |
| `test_video_enhancer.py`     | Dimensions, processing engines, records, health, upload/inspect                         |

Tests may mock services or use local fixtures. Passing them does not prove deployed models, processing quality, authorization or billing. No frontend test script is declared in `package.json`.

## Commands from repository root

```powershell
npm run lint
npx tsc --noEmit
npm run build
.\.venv\Scripts\python.exe -m pytest backend/tests
```


pm run test:backend` uses Python on PATH. Prefer the explicit virtual-environment executable where dependencies are installed. Requirements are in `backend/requirements.txt`; media tests may need FFmpeg/ffprobe and model dependencies.

`pytest.ini` hard-codes a D-drive base-temp path. On other machines/checkouts, override with a dedicated disposable directory:

```powershell
.\.venv\Scripts\python.exe -m pytest backend/tests --basetemp=backend/storage/temp/pytest-doc-check
```

Pytest clears its base-temp directory. Never point it at real jobs or files to preserve.

## Checks by change type

| Change         | Relevant verification                                                             |
| -------------- | --------------------------------------------------------------------------------- |
| Docs           | Relative links, referenced paths, factual claims and whitespace/diff              |
| UI             | Typecheck, affected lint/build checks, desktop/mobile/keyboard inspection         |
| API            | Client types, affected backend tests, success/error contracts                     |
| Media          | Regression tests, real-fixture output inspection, isolation, cancellation/failure |
| Access/billing | Cross-user denial, forged input, replay/idempotency and entitlements              |
| Deployment     | Build, health/model checks and authorized upload-to-download smoke test           |

Start scoped; broaden for shared changes. Separate pre-existing failures and avoid unrelated fixes.

## Manual journey matrix

For each real tool, test a small authorized input, unsupported/over-limit files, failure, retry, simultaneous jobs and refresh. Check output identity and actual transformation. Video needs sequence/duration/resolution/audio-sync checks; images need dimension/transparency checks; PDFs need page count, readable text and preservation outside edited regions. Test cancellation/deletion only where exposed.

Verify production API origin, expired results, 360/768/1440-pixel layouts, keyboard controls and clear error states. Use fixtures; paid jobs and deletion of user media are not incidental documentation checks.

## Baseline review, 2026-09-25

Four public pages returned HTTP 200 and their HTML text was inspected. Configuration, routes and test source were reviewed. No media jobs, browser interaction suite, benchmarks, billing tests or application build were run for this documentation-only task. A simulated timer is not a processing test.

Video target regressions: from workspace root run `python -m unittest discover -s watermark-backend -p test_video_target.py`. Covers portrait pixel coordinates, no-mark rejection, moving translucent icon, MP4 reopen, dimensions/FPS/frame count and audio presence. Does not certify arbitrary video restoration quality.

## Browser background removal

The December 3, 2026 run used Chromium 158 on Windows. The table shows
single thread WASM from file selection through display in the existing editor.

| Fixture | Dimensions | Session | To editor |
| --- | --- | --- | ---: |
| Portrait | 1024 × 1024 | Cold | 7.39 s |
| Fine curls | 512 × 1024 | Warm | 3.91 s |
| Glass pump bottle | 512 × 1024 | Warm | 4.26 s |
| Group in an outdoor scene | 1024 × 558 | Warm | 4.63 s |
| Food crop from the supplied screenshot | 844 × 396 | Warm | 4.22 s |
| Existing transparent PNG | 512 × 1024 | Model skipped | 0.62 s |

The cold portrait transferred the 4.57 MB model in 51 ms over localhost.
Session initialization, including loading the WASM runtime, took 1.37 s.
Preprocessing took 33–80 ms on warm photos, inference took 3.20–3.82 s,
and PNG encoding took 23–44 ms. Warm jobs transferred zero model bytes and
skipped session initialization. After reload, the model came from Cache Storage
with zero model network time. The new session took 0.64 s to initialize.

With WebGPU enabled on the Intel HD Graphics 530, the cold portrait took 8.71 s
to reach the editor, including 3.31 s of initialization and 3.77 s of inference.
The WebGPU and WASM runs returned the same 1024 × 1024 dimensions and similar
alpha counts. Chromium on this host was tested with its WebGPU test flag.
Cancellation and corrupt image handling were verified in the same browser.

The editor's PNG exports had 8-bit RGBA, fully transparent pixels, and source
dimensions. The existing PNG kept its alpha byte for byte. Over white and dark
backgrounds, the visual comparison showed remaining backdrop near some curls
and feet. The food cutout trimmed the platter handle. The glass outline was
preserved, but its internal translucency was not measured. Network observation
found no background removal upload or Canva request. Chromium intermittently
cancelled writing a download on this machine. For those files the check read
the exact Blob URL offered by the download control.

In the native ONNX comparison, U²-NetP inference took 0.50–0.58 s on four
fixtures, Silueta took 1.42–2.69 s, and ISNet took 2.56–5.76 s. Silueta produced
a cleaner sneaker cutout and uses a 44.17 MB model. BiRefNet General Lite
initialized in 7.15 s with a 224 MB model, then ran out of memory on its first
inference. RMBG 1.4's public weights have a
[noncommercial license](https://huggingface.co/briaai/RMBG-1.4), so they were
excluded from the production candidates.
