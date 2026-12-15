"""
=============================================================================
main.py — FastAPI Application Entry Point
=============================================================================
Bellix Labs Video & Image Watermark Removal Application

Endpoints for Video Processing:
    POST   /api/video/process       Upload & start reverse-alpha unblending
    GET    /api/video/status/{id}   Poll progress (0-100), state, log_tail
    GET    /api/video/download/{id} Stream clean MP4 video
    DELETE /api/video/{id}          Delete job files and cleanup
    GET    /health                  Healthcheck with ffmpeg binary verification

Additional / Legacy Endpoints:
    POST   /api/remove              Corner inpainting for Gemini images
    POST   /api/upload              Automatic video inpainting endpoint
    GET    /api/status/{job_id}     Compatibility video status
    GET    /api/result/{job_id}     Compatibility video stream
    GET    /api/download/{job_id}   Compatibility video download
    POST   /upload, /frame, /process, /status, /download  (Manual canvas inpainting)
=============================================================================
"""

import asyncio
import base64
import collections
import hmac
import json
import logging
import math
import os
import re
import shutil
import secrets
import subprocess
import sys
import threading
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

if sys.platform == "win32":
    try:
        asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())
    except Exception:
        pass

from fastapi import (
    BackgroundTasks,
    FastAPI,
    File,
    Form,
    HTTPException,
    Request,
    UploadFile,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from processor import _load_fdncnn_session, remove_watermark
from billing_access import authenticated_user

# ---------------------------------------------------------------------------
# Logging configuration
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("watermark-backend")

# ---------------------------------------------------------------------------
# Application paths & configuration
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
IS_VERCEL = bool(os.environ.get("VERCEL"))
DEFAULT_UPLOAD_DIR = "/tmp/uploads" if IS_VERCEL else str(BASE_DIR / "uploads")
UPLOAD_DIR = Path(os.environ.get("UPLOAD_DIR", DEFAULT_UPLOAD_DIR))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_UPLOAD_SIZE = 500 * 1024 * 1024  # 500 MB max video upload
RATE_LIMIT_UPLOADS_PER_HOUR = int(os.environ.get("RATE_LIMIT_UPLOADS_PER_HOUR", 10))
CLEANUP_INTERVAL_SECONDS = 60
JOB_RETENTION_SECONDS = 15 * 60     # 15 minutes after completion

ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".avi", ".mkv", ".m4v"}

# ---------------------------------------------------------------------------
# Concurrency & In-Memory Stores
# ---------------------------------------------------------------------------
# Max 2 concurrent ffmpeg jobs; others remain in "queued" state
video_semaphore = asyncio.Semaphore(2)

# Jobs store: { job_id: dict }
video_jobs: dict[str, dict] = {}

# Rate limit store: { ip: [timestamp, ...] }
ip_upload_timestamps: dict[str, list[float]] = {}

# Legacy task store
task_store: dict[str, dict] = {}


def check_ffmpeg_available() -> bool:
    """Check if the real ffmpeg binary is installed and executable on the host."""
    return shutil.which("ffmpeg") is not None and shutil.which("ffprobe") is not None


def sanitize_filename(filename: str | None) -> str:
    """Sanitize original client filename to prevent path traversal."""
    if not filename:
        return "video.mp4"
    base = Path(filename).name
    clean = re.sub(r"[^a-zA-Z0-9_\-\.]", "_", base)
    return clean or "video.mp4"


TRUSTED_PROXY_HOPS = max(0, int(os.environ.get("TRUSTED_PROXY_HOPS", "0")))
MAX_CONCURRENT_VIDEO_JOBS = int(os.environ.get("MAX_CONCURRENT_VIDEO_JOBS", "6"))
MAX_GEMINI_IMAGE_BYTES = int(os.environ.get("MAX_GEMINI_IMAGE_BYTES", str(25 * 1024 * 1024)))
RATE_LIMIT_IMAGES_PER_HOUR = int(os.environ.get("RATE_LIMIT_IMAGES_PER_HOUR", 120))
RATE_LIMIT_MAX_TRACKED_IPS = 50_000


def get_client_ip(request: Request) -> str:
    """The caller's address for rate limiting.

    X-Forwarded-For is client-controlled unless a trusted proxy appends to it, so it is ignored
    unless TRUSTED_PROXY_HOPS says how many proxies of ours sit in front. With N trusted hops the
    address N entries from the RIGHT is the one our outermost proxy saw; anything to its left is
    attacker-supplied and is never used.
    """
    peer = request.client.host if request.client else "unknown"
    if TRUSTED_PROXY_HOPS:
        parts = [p.strip() for p in request.headers.get("x-forwarded-for", "").split(",") if p.strip()]
        if len(parts) >= TRUSTED_PROXY_HOPS:
            return parts[-TRUSTED_PROXY_HOPS]
    return peer


def enforce_ip_rate_limit(client_ip: str, bucket: str = "video", limit: int | None = None):
    """Per-IP sliding-window limit (one hour) in an independent bucket."""
    limit = RATE_LIMIT_UPLOADS_PER_HOUR if limit is None else limit
    key = f"{bucket}:{client_ip}"
    now = time.time()
    cutoff = now - 3600.0
    history = [t for t in ip_upload_timestamps.get(key, []) if t > cutoff]
    if len(history) >= limit:
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded: maximum {limit} requests per hour. Please try again later.",
        )
    history.append(now)
    ip_upload_timestamps[key] = history
    if len(ip_upload_timestamps) > RATE_LIMIT_MAX_TRACKED_IPS:  # bound memory under address floods
        for stale in [k for k, v in ip_upload_timestamps.items() if not v or v[-1] <= cutoff]:
            ip_upload_timestamps.pop(stale, None)


def purge_startup_leftovers():
    """Remove leftover job directories from previous server runs."""
    try:
        if UPLOAD_DIR.exists():
            for item in UPLOAD_DIR.iterdir():
                if item.is_dir():
                    try:
                        shutil.rmtree(item, ignore_errors=True)
                        logger.info("Purged leftover directory on startup: %s", item.name)
                    except Exception as e:
                        logger.warning("Failed to purge leftover %s: %s", item.name, e)
    except Exception as e:
        logger.error("Error purging startup leftovers: %s", e)


async def background_cleanup_loop():
    """Periodic loop to purge completed/error jobs 15 minutes after completion."""
    while True:
        try:
            await asyncio.sleep(CLEANUP_INTERVAL_SECONDS)
            now = time.time()
            to_delete = []

            for job_id, job in list(video_jobs.items()):
                finished_at = job.get("finished_at")
                if finished_at and (now - finished_at > JOB_RETENTION_SECONDS):
                    to_delete.append(job_id)

            for job_id in to_delete:
                job = video_jobs.pop(job_id, None)
                if job:
                    job_dir = job.get("job_dir")
                    if job_dir and os.path.exists(job_dir):
                        try:
                            shutil.rmtree(job_dir, ignore_errors=True)
                            logger.info("15-minute cleanup removed job folder: %s", job_id)
                        except Exception as e:
                            logger.warning("Error deleting job dir for %s: %s", job_id, e)

        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.error("Error in background_cleanup_loop: %s", e)


# ---------------------------------------------------------------------------
# Lifespan Context Manager
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    logger.info("Initializing Bellix Video Watermark Remover Backend...")
    ffmpeg_ok = check_ffmpeg_available()
    logger.info("FFmpeg / FFprobe availability: %s", ffmpeg_ok)
    purge_startup_leftovers()

    # Pre-warm neural background model session locally for instant user responses
    def _warmup_neural_model():
        if IS_VERCEL:
            return
        try:
            from bg_remover_advanced import warmup_model
            warmup_model()
            _load_fdncnn_session("model_core_fp32_86x74.onnx")
            _load_fdncnn_session("model_core_fp32_104.onnx")
            logger.info("Neural models pre-warmed.")
        except Exception as e:
            logger.warning("Could not pre-warm neural model: %s", e)

    asyncio.get_event_loop().run_in_executor(None, _warmup_neural_model)

    cleanup_task = asyncio.create_task(background_cleanup_loop())
    yield
    # Shutdown actions
    cleanup_task.cancel()
    try:
        await cleanup_task
    except asyncio.CancelledError:
        pass
    logger.info("Backend shut down cleanly.")


# ---------------------------------------------------------------------------
# FastAPI app initialization
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Bellix Video Watermark Remover",
    description="Self-contained Python backend running real FFmpeg for reverse alpha unblending.",
    version="3.5.0",
    lifespan=lifespan,
)

from pdf_api import router as pdf_router
app.include_router(pdf_router)

# ---------------------------------------------------------------------------
# CORS Configuration
# ---------------------------------------------------------------------------
default_origins = [
    "https://bellix.us",
    "https://www.bellix.us",
    "http://localhost:5678",
    "http://127.0.0.1:5678",
    "http://localhost:5000",
    "http://127.0.0.1:5000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

env_origins = os.environ.get("CORS_ORIGINS", "")
if env_origins:
    for origin in env_origins.split(","):
        cleaned = origin.strip()
        if cleaned and cleaned not in default_origins:
            default_origins.append(cleaned)

app.add_middleware(
    CORSMiddleware,
    allow_origins=default_origins if "*" not in default_origins else ["*"],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*", "X-Box", "x-box", "X-NCC", "x-ncc"],
    allow_private_network=True,
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Add standard security headers."""
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    return response


@app.middleware("http")
async def protect_media(request: Request, call_next):
    path = request.url.path
    if request.method == "OPTIONS" or path in ("/", "/health", "/api/health", "/docs", "/openapi.json"):
        return await call_next(request)
    try:
        request.state.user_id = await authenticated_user(request)
        # Unsafe legacy aliases cannot bypass the account-based video endpoint.
        if path in ("/upload", "/api/upload") or path.startswith(("/frame/", "/video/", "/api/status/", "/api/result/", "/api/download/", "/uploads/")):
            raise HTTPException(410, "Use the authenticated account processing endpoint")
        if path.startswith("/api/video/") and path not in ("/api/video/process", "/api/video/detect-frame"):
            job_id = path.rsplit("/", 1)[-1]
            job = video_jobs.get(job_id)
            token = request.headers.get("x-video-job-token", "")
            owner = request.state.user_id
            if not job or not (
                hmac.compare_digest(job["download_token"].encode(), token.encode())
                or (owner != "local-guest-user" and owner == job["owner_id"])
            ):
                raise HTTPException(404, "Job not found")
        # PDF jobs use a private owner sidecar; restart recovery never assigns a new owner.
        if path.startswith("/api/pdf/") and path != "/api/pdf/upload":
            from pdf_api import ROOT
            parts = path.split("/")
            job_id = parts[4] if len(parts)>4 else ""
            if not re.fullmatch(r"[0-9a-f-]{36}", job_id):
                raise HTTPException(404, "Document not found")
            owner_path = ROOT / job_id / ".owner"
            if not owner_path.is_file() or owner_path.read_text() != request.state.user_id:
                raise HTTPException(404, "Document not found")
        response = await call_next(request)
        response.headers["Cache-Control"] = "private, no-store"
        return response
    except HTTPException as exc:
        return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)


# =============================================================================
# Health Check Endpoint
# =============================================================================
@app.get("/health")
@app.get("/api/health")
async def health_check():
    """Return health status and whether the real ffmpeg binary & model files are available."""
    ffmpeg_ok = check_ffmpeg_available()
    ffprobe_ok = bool(shutil.which("ffprobe"))
    weights_dir = Path(__file__).resolve().parent / "weights"
    yunet_exists = (weights_dir / "face_detection_yunet_2023mar.onnx").exists()
    
    overall_ok = ffmpeg_ok and ffprobe_ok
    return {
        "ok": overall_ok,
        "ffmpeg": ffmpeg_ok,
        "ffprobe": ffprobe_ok,
        "models": yunet_exists,
        "status": "healthy" if overall_ok else "degraded",
        "version": "3.5.0",
    }


# =============================================================================
# Core Gemini Video Watermark Removal Pipeline (Real FFmpeg Binary)
# =============================================================================

async def _probe_video_file(file_path: str):
    """Inspect video using ffprobe to obtain width, height, duration, fps, and audio presence."""
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-select_streams",
        "V:0",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        file_path,
    ]

    def _run_probe():
        return subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
        )

    res = await asyncio.to_thread(_run_probe)
    if res.returncode != 0:
        err_msg = res.stderr.strip()
        raise HTTPException(status_code=400, detail=f"Invalid video file (ffprobe failed): {err_msg}")

    try:
        data = json.loads(res.stdout)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse video metadata: {str(e)}")

    v_streams = [s for s in data.get("streams", []) if s.get("codec_type") == "video"]
    if not v_streams:
        raise HTTPException(status_code=400, detail="Uploaded file does not contain a valid video stream.")

    v = v_streams[0]
    width = int(v.get("width", 0))
    height = int(v.get("height", 0))

    if width <= 0 or height <= 0:
        raise HTTPException(status_code=400, detail="Invalid video dimensions.")

    # Duration parsing
    duration = 0.0
    try:
        duration = float(v.get("duration") or data.get("format", {}).get("duration") or 0.0)
    except Exception:
        duration = 0.0

    return {
        "width": width,
        "height": height,
        "duration": duration,
    }


def _calculate_geometry(width: int, height: int, size_pct: float, dist_pct: float):
    """
    Geometry calculation:
      s = min(W, H)
      box = even(clamp(size_pct/100*s, 2, s)); d = dist_pct/100*s
      x = clamp(even(W - d - box), 0, W - box); y = clamp(even(H - d - box), 0, H - box)
      even(n) = max(2, round(n/2)*2). x, y and box must all be even.
    """
    def even(n: float) -> int:
        return max(2, int(round(n / 2.0) * 2))

    W = width
    H = height
    s = min(W, H)

    raw_box = (size_pct / 100.0) * s
    clamped_box = max(2.0, min(float(s), raw_box))
    box = even(clamped_box)
    box = min(box, W, H)
    box = even(box)

    d = (dist_pct / 100.0) * s
    raw_x = even(W - d - box)
    raw_y = even(H - d - box)

    x = max(0, min(W - box, raw_x))
    y = max(0, min(H - box, raw_y))
    x = even(x)
    y = even(y)

    return box, x, y


def _build_reverse_alpha_filter(box: int, x: int, y: int, alpha: float) -> str:
    """
    Build the exact reverse alpha blending filter for FFmpeg:
      c = box/2; R = box/2*0.95; a = alpha
      A = a*clip((1-pow(abs((X-c)/R),0.55)-pow(abs((Y-c)/R),0.55))*6,0,1)
      E = clip((p(X,Y)-255*(A))/(1-(A)),0,255)
      -vf "split[a][b];[b]crop=box:box:x:y,format=gbrp,geq=r='E':g='E':b='E'[c];[a][c]overlay=x:y,format=yuv420p"
    """
    c = box / 2.0
    R = (box / 2.0) * 0.95
    a = max(0.10, min(0.90, float(alpha)))

    # geq expression strings for crop box
    a_expr = f"{a:.4f}*clip((1-pow(abs((X-{c:.2f})/{R:.2f}),0.55)-pow(abs((Y-{c:.2f})/{R:.2f}),0.55))*6,0,1)"
    e_expr = f"clip((p(X,Y)-255*({a_expr}))/(1-({a_expr})),0,255)"

    return (
        f"split[a][b];"
        f"[b]crop={box}:{box}:{x}:{y},format=gbrp,geq=r='{e_expr}':g='{e_expr}':b='{e_expr}'[c];"
        f"[a][c]overlay={x}:{y},format=yuv420p"
    )


async def _run_ffmpeg_attempt(cmd: list[str], duration: float, job: dict) -> tuple[int, list[str]]:
    """Execute ffmpeg command, stream progress lines from stdout, capture last stderr lines in a cross-platform thread."""
    def _exec():
        stderr_lines = collections.deque(maxlen=30)
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
        )

        def read_stderr():
            try:
                for line in proc.stderr:
                    raw_line = line.rstrip()
                    if raw_line:
                        stderr_lines.append(raw_line)
                        job["log_tail"] = list(stderr_lines)[-8:]
            except Exception:
                pass

        t_err = threading.Thread(target=read_stderr, daemon=True)
        t_err.start()

        try:
            for line in proc.stdout:
                text = line.strip()
                if text.startswith("out_time_us=") or text.startswith("out_time_ms="):
                    val_str = text.split("=")[1]
                    try:
                        val = int(val_str)
                        cur_sec = val / 1_000_000.0
                        if duration > 0:
                            pct = min(99, max(2, round((cur_sec / duration) * 100)))
                            job["progress"] = pct
                    except ValueError:
                        pass
                elif text == "progress=end":
                    job["progress"] = 99
        except Exception:
            pass

        proc.wait()
        try:
            t_err.join(timeout=2.0)
        except Exception:
            pass
        return proc.returncode, list(stderr_lines)

    return await asyncio.to_thread(_exec)


async def _process_video_worker(job_id: str):
    """Process a fixed sparkle matte and retain the source stream timing."""
    job = video_jobs.get(job_id)
    if not job:
        return

    # Wait in queue until one of 2 concurrency slots is free.
    async with video_semaphore:
        job["state"] = "processing"
        job["progress"] = 5
        logger.info("[Job %s] Started video scan.", job_id)

        def on_progress(percent, frames, stage):
            job["progress"] = min(99, max(5, int(percent)))
            job["stage"] = stage
            job["frames_processed"] = frames
            job["log_tail"] = [stage]

        try:
            await asyncio.to_thread(
                remove_watermark,
                job["input_path"],
                job["output_path"],
                progress_cb=on_progress,
                normalized_box=job["manual_box"],
                mode=job.get("mode", "clean"),
                allow_tracking=True,
            )
            if not os.path.isfile(job["output_path"]) or os.path.getsize(job["output_path"]) == 0:
                raise RuntimeError("The watermark-removal pipeline did not produce an output video.")
            quality_path = Path(str(job["output_path"]) + ".quality.json")
            quality = json.loads(quality_path.read_text(encoding="utf8"))
            if quality["decoded_frames_verified"] != quality["total_frames"]:
                raise RuntimeError("Export frame validation failed")
            job["quality"] = quality
            job["stage"] = "Processed export ready for review"
            job["state"] = "done"
            job["progress"] = 100
            job["finished_at"] = time.time()
            logger.info("[Job %s] Processed video passed export checks.", job_id)
        except Exception as exc:
            logger.exception("[Job %s] Video watermark removal failed.", job_id)
            job["state"] = "error"
            job["error"] = str(exc) if isinstance(exc, ValueError) else "The worker could not export this video. Check the file and try again."
            job["log_tail"] = [job["error"]]
            job["finished_at"] = time.time()
        finally:
            Path(job["input_path"]).unlink(missing_ok=True)


@app.post("/api/video/process")
async def api_video_process(
    background_tasks: BackgroundTasks,
    request: Request,
    file: UploadFile = File(...),
    mode: str = Form("clean"),
    size_pct: float = Form(7.0),
    dist_pct: float = Form(4.0),
    alpha: float = Form(0.30),
    request_key: str | None = Form(None),
    manual_box: str | None = Form(None),
):
    """
    POST /api/video/process (multipart/form-data)
    Fields: file (video), size_pct (float, default 7), dist_pct (float, default 4), alpha (float 0.10-0.90, default 0.30)
    Validate:
      - content-type starts with video/
      - size <= 500 MB (stream to disk in chunks)
      - valid positive duration (check with ffprobe)
    Save to per-job temp folder, start background task, return {"job_id": "..."} immediately.
    """
    selection = None
    if manual_box is not None:
        try:
            selection = json.loads(manual_box)
            x, y, w, h = selection
            if (
                not all(type(n) in (int, float) and math.isfinite(n) for n in (x, y, w, h))
                or not (0 <= x <= 1 and 0 <= y <= 1 and 0 < w <= 0.35 and 0 < h <= 0.35)
                or x + w > 1.00001 or y + h > 1.00001
            ):
                raise ValueError
        except (TypeError, ValueError):
            raise HTTPException(422, "Draw a small box around the visible sparkle.") from None

    # 1. Enforce per-IP rate limit
    client_ip = get_client_ip(request)
    enforce_ip_rate_limit(client_ip, "video")
    active = sum(1 for j in video_jobs.values() if j.get("state") in ("queued", "processing"))
    if active >= MAX_CONCURRENT_VIDEO_JOBS:
        raise HTTPException(status_code=503, detail="The worker is busy. Please retry in a few minutes.")

    # 2. File type validation
    filename = file.filename or "uploaded.mp4"
    ext = Path(filename).suffix.lower()
    content_type = file.content_type or ""

    if not (content_type.startswith("video/") or ext in ALLOWED_VIDEO_EXTENSIONS):
        raise HTTPException(
            status_code=400,
            detail=f"Uploaded file must be a valid video (MP4, MOV, WebM, AVI, MKV). Received: {content_type or ext}",
        )

    # 3. Setup per-job directory
    job_id = str(uuid.uuid4())
    job_dir = UPLOAD_DIR / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    input_path = job_dir / f"input{ext if ext else '.mp4'}"
    output_path = job_dir / "output.mp4"

    # 4. Stream upload in chunks to disk (limit 500 MB)
    total_bytes = 0
    try:
        with open(input_path, "wb") as f:
            while chunk := await file.read(1024 * 1024):  # 1 MB chunks
                total_bytes += len(chunk)
                if total_bytes > MAX_UPLOAD_SIZE:
                    f.close()
                    shutil.rmtree(job_dir, ignore_errors=True)
                    raise HTTPException(
                        status_code=413,
                        detail=f"File exceeds maximum allowed size ({MAX_UPLOAD_SIZE // (1024 * 1024)} MB).",
                    )
                f.write(chunk)
    except HTTPException:
        raise
    except Exception as e:
        shutil.rmtree(job_dir, ignore_errors=True)
        logger.error("Failed to save uploaded video for job %s: %s", job_id, e)
        raise HTTPException(status_code=500, detail="Failed to save uploaded video.")

    # 5. Inspect video with ffprobe
    try:
        meta = await _probe_video_file(str(input_path))
    except Exception:
        shutil.rmtree(job_dir, ignore_errors=True)
        raise
    if not math.isfinite(meta["duration"]) or meta["duration"] <= 0:
        shutil.rmtree(job_dir, ignore_errors=True)
        raise HTTPException(400, "The source video has no valid duration.")

    # 6. Initialize private in-memory job status
    sanitized_name = sanitize_filename(filename)
    video_jobs[job_id] = {
        "job_id": job_id,
        "owner_id": request.state.user_id,
        "download_token": secrets.token_urlsafe(32),
        "state": "queued",  # queued | processing | done | error
        "progress": 0,
        "error": None,
        "log_tail": [],
        "created_at": time.time(),
        "finished_at": None,
        "original_name": sanitized_name,
        "input_path": str(input_path),
        "output_path": str(output_path),
        "job_dir": str(job_dir),
        "size_pct": float(size_pct),
        "dist_pct": float(dist_pct),
        "alpha": float(alpha),
        "manual_box": selection,
        "mode": mode.lower() if mode.lower() in ("clean", "crop", "guaranteed") else "clean",
        "width": meta["width"],
        "height": meta["height"],
        "duration": meta["duration"],
        "client_ip": client_ip,
    }

    # 7. Start processing in background task
    background_tasks.add_task(_process_video_worker, job_id)
    logger.info("Accepted video process job %s (duration: %.1fs, %dx%d)", job_id, meta["duration"], meta["width"], meta["height"])

    return JSONResponse(content={"job_id": job_id, "job_token": video_jobs[job_id]["download_token"]})


@app.get("/api/video/status/{job_id}")
async def api_video_status(job_id: str):
    """
    GET /api/video/status/{job_id}
    Returns {"state": "queued|processing|done|error", "progress": 0-100, "error": null or string, "log_tail": [last 8 ffmpeg stderr lines]}
    """
    job = video_jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    return JSONResponse(
        content={
            "state": job["state"],
            "progress": job["progress"],
            "stage": job.get("stage", ""),
            "frames_processed": job.get("frames_processed", 0),
            "quality": job.get("quality"),
            "error": job["error"],
            "log_tail": job["log_tail"][-8:],
        }
    )


@app.get("/api/video/download/{job_id}")
async def api_video_download(job_id: str):
    """
    GET /api/video/download/{job_id}
    Streams the clean MP4 as <original-name>-clean.mp4 with Content-Disposition attachment.
    """
    job = video_jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    if job["state"] != "done":
        raise HTTPException(status_code=400, detail=f"Job is not yet complete (state: {job['state']}).")

    out_file = Path(job["output_path"])
    if not out_file.is_file():
        raise HTTPException(status_code=404, detail="Output video file not found.")

    orig_stem = Path(job.get("original_name") or "video.mp4").stem
    download_filename = f"{orig_stem}-clean.mp4"

    return FileResponse(
        path=str(out_file),
        media_type="video/mp4",
        filename=download_filename,
        headers={
            "Content-Disposition": f'attachment; filename="{download_filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


_COMPRESS_PRESET_CONFIG = {
    "high": {"crf": "23", "audio_bitrate": "128k", "max_short_side": None},
    "balanced": {"crf": "28", "audio_bitrate": "128k", "max_short_side": None},
    "compact": {"crf": "32", "audio_bitrate": "96k", "max_short_side": 720},
}


def _compress_mp4_sync(src_path: Path, dst_path: Path, preset: str, width: int, height: int) -> tuple[int, int]:
    cfg = _COMPRESS_PRESET_CONFIG[preset]
    target_w = width if width % 2 == 0 else max(2, width - 1)
    target_h = height if height % 2 == 0 else max(2, height - 1)

    vf_args: list[str] = []
    max_short = cfg["max_short_side"]
    if max_short and min(width, height) > max_short:
        scale = max_short / float(min(width, height))
        target_w = max(2, int(round((width * scale) / 2.0) * 2))
        target_h = max(2, int(round((height * scale) / 2.0) * 2))
        vf_args = ["-vf", f"scale={target_w}:{target_h}:flags=lanczos"]
    elif target_w != width or target_h != height:
        vf_args = ["-vf", f"scale={target_w}:{target_h}:flags=lanczos"]

    tmp_path = dst_path.with_name(f"{dst_path.stem}.tmp.mp4")
    if tmp_path.exists():
        tmp_path.unlink(missing_ok=True)

    cmd = [
        "ffmpeg",
        "-nostdin",
        "-y",
        "-v",
        "error",
        "-i",
        str(src_path),
        "-map",
        "0:v:0",
        "-map",
        "0:a?",
        "-map_metadata",
        "0",
        *vf_args,
        "-c:v",
        "libx264",
        "-crf",
        cfg["crf"],
        "-preset",
        "fast",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        cfg["audio_bitrate"],
        "-movflags",
        "+faststart+use_metadata_tags",
        str(tmp_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not tmp_path.is_file() or tmp_path.stat().st_size == 0:
        tmp_path.unlink(missing_ok=True)
        err_msg = (res.stderr or "").strip() or "FFmpeg compression failed."
        raise RuntimeError(err_msg)

    os.replace(tmp_path, dst_path)
    return target_w, target_h


@app.post("/api/video/compress/{job_id}")
async def api_video_compress(job_id: str, preset: str = "balanced"):
    """Compress the processed clean MP4 for a completed job using the requested preset."""
    preset = (preset or "balanced").lower()
    if preset not in _COMPRESS_PRESET_CONFIG:
        raise HTTPException(status_code=400, detail="Unsupported compression preset.")

    job = video_jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job["state"] != "done":
        raise HTTPException(status_code=400, detail=f"Job is not yet complete (state: {job['state']}).")

    src_file = Path(job["output_path"])
    if not src_file.is_file():
        raise HTTPException(status_code=404, detail="Output video file not found.")

    compressed_path = Path(job["job_dir"]) / f"compressed_{preset}.mp4"
    width = int(job.get("width") or 0)
    height = int(job.get("height") or 0)

    if not compressed_path.is_file() or compressed_path.stat().st_size == 0:
        async with video_semaphore:
            if not compressed_path.is_file() or compressed_path.stat().st_size == 0:
                try:
                    width, height = await asyncio.to_thread(
                        _compress_mp4_sync, src_file, compressed_path, preset, width or 1280, height or 720
                    )
                except Exception as exc:
                    logger.exception("[Job %s] Video compression failed.", job_id)
                    raise HTTPException(status_code=500, detail=f"Video compression failed: {exc}")

    job["finished_at"] = time.time()
    return JSONResponse(
        content={
            "ok": True,
            "preset": preset,
            "size": compressed_path.stat().st_size,
            "original_size": src_file.stat().st_size,
            "width": width,
            "height": height,
        }
    )


@app.get("/api/video/download-compressed/{job_id}")
async def api_video_download_compressed(job_id: str, preset: str = "balanced"):
    """Stream the compressed clean MP4 for a completed job."""
    preset = (preset or "balanced").lower()
    if preset not in _COMPRESS_PRESET_CONFIG:
        raise HTTPException(status_code=400, detail="Unsupported compression preset.")

    job = video_jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job["state"] != "done":
        raise HTTPException(status_code=400, detail=f"Job is not yet complete (state: {job['state']}).")

    compressed_path = Path(job["job_dir"]) / f"compressed_{preset}.mp4"
    if not compressed_path.is_file():
        raise HTTPException(status_code=404, detail="Compressed video file not found.")

    job["finished_at"] = time.time()
    orig_stem = Path(job.get("original_name") or "video.mp4").stem
    download_filename = f"{orig_stem}-clean-compressed-{preset}.mp4"

    return FileResponse(
        path=str(compressed_path),
        media_type="video/mp4",
        filename=download_filename,
        headers={
            "Content-Disposition": f'attachment; filename="{download_filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@app.delete("/api/video/{job_id}")
async def api_video_delete(job_id: str):
    """DELETE /api/video/{job_id} removes the job files and clears memory record."""
    current = video_jobs.get(job_id)
    if current and current.get("state") in ("queued", "processing"):
        raise HTTPException(409, "Wait for processing to finish before deleting this job")
    job = video_jobs.pop(job_id, None)
    if not job:
        # Check if directory exists anyway
        job_dir = UPLOAD_DIR / job_id
        if job_dir.is_dir():
            shutil.rmtree(job_dir, ignore_errors=True)
        return JSONResponse(content={"ok": True, "message": "Job removed."})

    job_dir = job.get("job_dir")
    if job_dir and os.path.exists(job_dir):
        shutil.rmtree(job_dir, ignore_errors=True)

    logger.info("Deleted job files for %s", job_id)
    return JSONResponse(content={"ok": True, "message": "Job files deleted."})


# =============================================================================
# Image Inpainting Endpoints (Corner Sparkle for Static Images)
# =============================================================================

# ============================================================================
# BACKGROUND REMOVAL — Neural Pipeline (rembg / BiRefNet)
# ============================================================================

@app.post("/api/background/remove-advanced")
async def api_background_remove_advanced(
    request: Request,
    image: UploadFile = File(...),
    model: str = Form(""),
    image_type: str = Form("auto"),
    text_mode: str = Form("auto"),
    skip_text_detection: bool = Form(False),
    stream: bool = False,
):
    """
    Mask-only neural inference, original RGB, lossless RGBA PNG.
    ISNet remains the default/fallback. BiRefNet is explicitly selectable for
    evaluation; graphics mode preserves authored alpha when it already exists.
    A structurally valid alpha does not certify visual quality.
    """
    data = await image.read()
    if len(data) > 35 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 35MB)")

    from bg_remover_advanced import remove_background_pipeline, ensure_rembg_installed, REMBG_AVAILABLE

    # Auto-install rembg if missing (first run only)
    if not REMBG_AVAILABLE:
        logger.info("rembg not found, attempting auto-install...")
        installed = ensure_rembg_installed()
        if not installed:
            raise HTTPException(status_code=503, detail="Neural models unavailable: rembg is not installed.")

    if image_type not in {"auto", "portrait", "product", "graphics"}:
        raise HTTPException(status_code=400, detail="Unsupported image type")
    if text_mode not in {"auto", "subject_only", "keep_text"}:
        raise HTTPException(status_code=400, detail="Unsupported text mode")
    if model and model not in {"isnet-general-use", "birefnet-general", "birefnet-general-lite", "u2net"}:
        raise HTTPException(status_code=400, detail="Unsupported background model")

    want_stream = stream or request.headers.get("x-bellix-stream") == "1"
    from starlette.concurrency import run_in_threadpool

    if want_stream:
        loop = asyncio.get_running_loop()
        queue: asyncio.Queue[dict | None] = asyncio.Queue()

        def emit_stage(stage_name: str) -> None:
            loop.call_soon_threadsafe(queue.put_nowait, {"stage": stage_name})

        async def run_job() -> None:
            try:
                result_png, meta = await run_in_threadpool(
                    remove_background_pipeline,
                    data,
                    model=model or None,
                    save_debug=False,
                    image_type=image_type,
                    text_mode=text_mode,
                    on_stage=emit_stage,
                    skip_text_detection=skip_text_detection,
                )
                if not result_png.startswith(b"\x89PNG\r\n\x1a\n") or not meta.get("mask_valid"):
                    raise ValueError("background remover returned an invalid transparent PNG")
                providers = meta.get("providers") or []
                await queue.put({
                    "stage": "Completed",
                    "engine": meta.get("model_used", model or "neural"),
                    "operation": meta.get("operation", "neural-background-removal"),
                    "provider": providers[0] if providers else "CPUExecutionProvider",
                    "latency_seconds": meta.get("latency_seconds", 0.0),
                    "text_mode": meta.get("text_mode", text_mode),
                    "has_text": bool(meta.get("has_text", False)),
                    "png": base64.b64encode(result_png).decode("ascii"),
                })
            except Exception as exc:
                logger.error(f"Streaming background removal failed: {exc}")
                await queue.put({"error": f"Background removal failed: {str(exc)}"})
            finally:
                await queue.put(None)

        async def event_stream():
            task = asyncio.create_task(run_job())
            try:
                while True:
                    if await request.is_disconnected():
                        break
                    item = await queue.get()
                    if item is None:
                        break
                    yield (json.dumps(item) + "\n").encode("utf-8")
            finally:
                if not task.done():
                    task.cancel()

        return StreamingResponse(
            event_stream(),
            media_type="application/x-ndjson",
            headers={"Cache-Control": "no-store"},
        )

    try:
        result_png, meta = await run_in_threadpool(
            remove_background_pipeline, data, model=model or None, save_debug=False, image_type=image_type,
            text_mode=text_mode, skip_text_detection=skip_text_detection)

        # Contract: always return a valid RGBA PNG with non-degenerate alpha.
        if not result_png.startswith(b"\x89PNG\r\n\x1a\n") or not meta.get("mask_valid"):
            raise ValueError("background remover returned an invalid transparent PNG")

        providers = meta.get("providers") or []
        return Response(
            content=result_png,
            media_type="image/png",
            headers={
                "X-Model": meta.get("model_used", model or "neural"),
                "X-Bellix-Model": meta.get("model_used", model or "neural"),
                "X-Bellix-Provider": providers[0] if providers else "CPUExecutionProvider",
                "X-Bellix-Fallback-Used": str(meta.get("fallback_used", False)).lower(),
                "X-Bellix-Quality-Pass": str(meta.get("quality_pass", True)).lower(),
                "X-Bellix-Latency": f"{meta.get('latency_seconds', 0.0)}s",
                "X-Bellix-Has-Gradient": str(meta.get("has_gradient_note", False)).lower(),
                "X-Bellix-Text-Mode": meta.get("text_mode", text_mode),
                "X-Bellix-Has-Text": str(meta.get("has_text", False)).lower(),
                "X-Processing": "existing-alpha" if meta.get("model_used") == "existing-alpha" else "neural",
                "X-Bellix-Operation": meta.get("operation", "neural-background-removal"),
                "Access-Control-Expose-Headers": "X-Model,X-Bellix-Model,X-Bellix-Provider,X-Bellix-Fallback-Used,X-Bellix-Quality-Pass,X-Bellix-Latency,X-Bellix-Has-Gradient,X-Bellix-Text-Mode,X-Bellix-Has-Text,X-Processing,X-Bellix-Operation",
            },
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Background removal failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Background removal failed: {str(exc)}")


@app.post("/api/background/install-rembg")
async def api_install_rembg():
    """Install rembg package (run once on new deployment)."""
    from bg_remover_advanced import ensure_rembg_installed, REMBG_AVAILABLE
    if REMBG_AVAILABLE:
        return {"status": "already_installed", "rembg": True}
    success = ensure_rembg_installed()
    return {"status": "installed" if success else "failed", "rembg": success}


@app.get("/api/background/status")
async def api_background_status():
    """Check if neural background removal is available."""
    try:
        from bg_remover_advanced import REMBG_AVAILABLE, get_runtime_capabilities
        return {"rembg_available": REMBG_AVAILABLE, "status": "ready", **get_runtime_capabilities()}
    except Exception:
        return {"rembg_available": False, "status": "error"}


# ============================================================================
# TEXT AND OBJECT REMOVAL PIPELINE
# ============================================================================

@app.post("/api/image/detect-text")
async def api_image_detect_text(image: UploadFile = File(...)):
    """Read-only OCR proposals; users explicitly select regions before inpainting."""
    data = await image.read()
    if len(data) > 35 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 35MB)")
    from bg_remover_advanced import _decode_image, _get_ocr_reader
    import numpy as np
    from starlette.concurrency import run_in_threadpool
    reader = await run_in_threadpool(_get_ocr_reader)
    if reader is None:
        raise HTTPException(status_code=503, detail="Local OCR weights unavailable; select text manually")
    try:
        image_rgb = np.asarray(_decode_image(data).convert('RGB'))
        detections = await run_in_threadpool(reader.readtext, image_rgb)
        regions = []
        for polygon, text, confidence in detections:
            if confidence < .35:
                continue
            points = np.asarray(polygon)
            x, y = np.maximum(0, points.min(axis=0)).astype(int)
            right, bottom = points.max(axis=0).astype(int)
            regions.append({'text': text, 'confidence': float(confidence),
                            'box': [int(x), int(y), int(right-x), int(bottom-y)]})
        return {'regions': regions}
    except Exception:
        raise HTTPException(status_code=422, detail="Could not inspect image text")

@app.post("/api/image/remove-text")
async def api_image_remove_text(
    image: UploadFile = File(...),
    boxes: str | None = Form(None),
    mask: UploadFile | None = File(None),
    auto_detect: bool = Form(False),
):
    """
    Remove text, captions, and objects using bounding boxes or auto-detection.
    Returns clean inpainted image.
    """
    data = await image.read()
    if len(data) > 35 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 35MB)")

    mask_data = await mask.read() if mask else None

    from text_remover import remove_text_pipeline
    try:
        from starlette.concurrency import run_in_threadpool
        cleaned_bytes = await run_in_threadpool(remove_text_pipeline,
            data,
            boxes_json=boxes,
            mask_bytes=mask_data,
            auto_detect=auto_detect,
        )
        return Response(content=cleaned_bytes, media_type="image/png")
    except Exception as exc:
        logger.error(f"Text removal failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Text removal failed: {str(exc)}")


# ============================================================================
# SYNTHID PROVENANCE VERIFICATION
# ============================================================================

@app.post("/api/synthid/verify")
async def api_synthid_verify(
    file: UploadFile = File(...),
):
    """
    Inspects image or video for SynthID, C2PA, and Google AI provenance signals.
    Preserves original file 1:1 and does not alter digital watermark signals.
    """
    if not file:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    data = await file.read()
    if len(data) > 100 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 100MB)")

    from synthid_verifier import verify_synthid_provenance
    try:
        result = verify_synthid_provenance(data, file.filename or "uploaded_media")
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"SynthID verification error: {e}")
        return JSONResponse(
            status_code=200,
            content={
                "status": "inconclusive",
                "title": "Inconclusive",
                "description": "Insufficient evidence for a reliable result.",
                "confidence": 0.3,
                "error": str(e),
            }
        )


# ============================================================================
# GEMINI IMAGE CORNER REMOVAL
# ============================================================================

@app.post("/api/remove")
@app.post("/api/gemini-image/clean")
@app.post("/api/v1/gemini-image/clean")
async def api_remove_corner(
    request: Request,
    file: UploadFile = File(None),
    image: UploadFile = File(None),
    offset_pct: float = Form(0.156),
    box_pct: float = Form(0.10),
    method: str = Form("ns"),
    inpaint_mode: str = Form(None),
):
    """Corner sparkle removal for static images."""
    enforce_ip_rate_limit(get_client_ip(request), "image", RATE_LIMIT_IMAGES_PER_HOUR)
    upload = file or image
    if not upload:
        raise HTTPException(status_code=400, detail="No file or image uploaded")
    # Read one byte past the cap so an oversized upload is refused without buffering all of it.
    data = await upload.read(MAX_GEMINI_IMAGE_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded image is empty.")
    if len(data) > MAX_GEMINI_IMAGE_BYTES:
        raise HTTPException(
            status_code=413, detail=f"File too large (max {MAX_GEMINI_IMAGE_BYTES // (1024 * 1024)} MB)"
        )

    use_method = inpaint_mode or method or "ns"
    from gemini_corner_inpainter import remove_gemini_corner_sparkle, clean_gemini_watermark_precision
    import cv2
    import numpy as np
    from PIL import Image, ImageOps
    import io

    try:
        pil_img = ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
        img_np = np.array(pil_img)
        if img_np.ndim == 3 and img_np.shape[2] == 4:
            bgr = cv2.cvtColor(img_np, cv2.COLOR_RGBA2BGR)
            alpha_ch = img_np[:, :, 3]
        elif img_np.ndim == 3 and img_np.shape[2] >= 3:
            bgr = cv2.cvtColor(img_np[:, :, :3], cv2.COLOR_RGB2BGR)
            alpha_ch = None
        else:
            bgr = cv2.cvtColor(img_np, cv2.COLOR_GRAY2BGR)
            alpha_ch = None
        cleaned_bgr, box, meta = clean_gemini_watermark_precision(bgr, min_confidence=0.28)
        applied_ok = bool(meta.get("applied") and box[2] > 0 and box[3] > 0)
        if applied_ok:
            out_img = cv2.merge([cleaned_bgr[:, :, 0], cleaned_bgr[:, :, 1], cleaned_bgr[:, :, 2], alpha_ch]) if alpha_ch is not None else cleaned_bgr
            success, buf = cv2.imencode(".png", out_img, [cv2.IMWRITE_PNG_COMPRESSION, 1])
            if not success:
                raise HTTPException(status_code=500, detail="Failed to encode image")
            out_bytes = buf.tobytes()
            out_mime = "image/png"
        else:
            # Preserve exact original bytes & provenance when no supported sparkle detected
            out_bytes = data
            out_mime = upload.content_type or "image/png"

        bx, by, bw, bh = box
        applied_str = "true" if applied_ok else "false"
        conf_val = float(meta.get("confidence", 0.0) or 0.0)
        reason_val = str(meta.get("reason", "cleaned" if applied_ok else "no_sparkle_detected"))
        diag_code = str(meta.get("diagnostic_code", "CLEANED" if applied_ok else "NO_WATERMARK_FOUND"))
        logger.info(
            "[gwr-img] dims=%dx%d bytes=%d applied=%s conf=%.3f code=%s reason=%s",
            bgr.shape[1], bgr.shape[0], len(data), applied_str, conf_val, diag_code, reason_val,
        )
        return Response(
            content=out_bytes,
            media_type=out_mime,
            headers={
                "X-Box": f"{bx},{by},{bw},{bh}",
                "X-Applied": applied_str,
                "X-Confidence": f"{conf_val:.4f}",
                "X-Reason": reason_val,
                "X-Diagnostic-Code": diag_code,
                "Access-Control-Expose-Headers": "X-Box, x-box, X-Applied, x-applied, X-Confidence, X-Reason, X-Diagnostic-Code, *",
            },
        )
    except ValueError as ve:
        logger.warning("[gwr-img] unsupported_input bytes=%d err=%s", len(data), str(ve))
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.exception("[gwr-img] processing_error bytes=%d", len(data))
        raise HTTPException(status_code=500, detail=f"Inpainting failed: {str(e)}")


@app.post("/api/remove/batch")
async def api_remove_batch(
    files: list[UploadFile] = File(...),
    method: str = Form("ns"),
):
    """Batch image watermark remover returning ZIP."""
    import io
    import zipfile
    import cv2
    from gemini_corner_inpainter import remove_gemini_corner_sparkle

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for idx, f in enumerate(files):
            data = await f.read()
            if not data or len(data) > 250 * 1024 * 1024:
                continue
            try:
                cleaned_np, _ = remove_gemini_corner_sparkle(image_input=data, inpaint_mode=method)
                _, buf = cv2.imencode(".png", cleaned_np)
                base_name = Path(f.filename or f"image_{idx}").stem
                zf.writestr(f"{base_name}-cleaned.png", buf.tobytes())
            except Exception:
                continue

    zip_buffer.seek(0)
    return Response(
        content=zip_buffer.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="gemini_sparkle_cleaned_batch.zip"'},
    )


# =============================================================================
# Compatibility Endpoints (Legacy Web UI)
# =============================================================================

@app.post("/api/upload")
async def api_upload(background_tasks: BackgroundTasks, video: UploadFile = File(...)):
    """Automatic detection & inpainting endpoint for Bellix Labs frontend."""
    upload_res = await upload_video(file=video)
    data = json.loads(upload_res.body.decode("utf-8"))
    tid = data["task_id"]

    def _run_auto_video(tid_val: str):
        try:
            import processor
            task_store[tid_val]["status"] = "processing"
            task_store[tid_val]["stage"] = "Detecting watermark..."
            task_store[tid_val]["progress"] = 5

            src_file = task_store[tid_val]["video_path"]
            dst_file = os.path.join(str(UPLOAD_DIR / tid_val), "output.mp4")

            def on_progress(p, n, stage):
                task_store[tid_val]["progress"] = p
                task_store[tid_val]["frames"] = n
                task_store[tid_val]["stage"] = stage

            processor.remove_watermark(src_file, dst_file, progress_cb=on_progress)
            task_store[tid_val]["status"] = "done"
            task_store[tid_val]["progress"] = 100
            task_store[tid_val]["stage"] = "Done"
        except Exception as err:
            logger.error("Auto video processing failed: %s", str(err))
            task_store[tid_val]["status"] = "error"
            task_store[tid_val]["error"] = str(err)

    background_tasks.add_task(_run_auto_video, tid)
    return JSONResponse(content={"job_id": tid})


@app.get("/api/status/{job_id}")
async def api_status(job_id: str):
    # Check video_jobs first
    if job_id in video_jobs:
        j = video_jobs[job_id]
        return JSONResponse(content={
            "status": j["state"],
            "progress": j["progress"],
            "stage": j["state"],
            "error": j["error"],
        })

    if job_id not in task_store:
        raise HTTPException(status_code=404, detail="Job not found")
    t = task_store[job_id]
    st = t.get("status")
    norm_status = "done" if st == "complete" else st
    return JSONResponse(
        content={
            "status": norm_status,
            "progress": t.get("progress", 0),
            "stage": t.get("stage", "Processing..."),
            "frames": t.get("frames", 0),
            "error": t.get("error"),
        }
    )


@app.get("/api/result/{job_id}")
async def api_result(job_id: str):
    if job_id in video_jobs:
        out_p = Path(video_jobs[job_id]["output_path"])
        if out_p.is_file():
            return FileResponse(str(out_p), media_type="video/mp4")
    out_path = UPLOAD_DIR / job_id / "output.mp4"
    if not out_path.is_file():
        raise HTTPException(status_code=404, detail="Not ready")
    return FileResponse(str(out_path), media_type="video/mp4")


@app.get("/api/download/{job_id}")
async def api_download(job_id: str):
    if job_id in video_jobs:
        return await api_video_download(job_id)
    out_path = UPLOAD_DIR / job_id / "output.mp4"
    if not out_path.is_file():
        raise HTTPException(status_code=404, detail="Not ready")
    return FileResponse(
        str(out_path),
        media_type="video/mp4",
        filename="clean_video.mp4",
        headers={"Content-Disposition": 'attachment; filename="clean_video.mp4"'},
    )


# =============================================================================
# Manual Inpainting Endpoints (/upload, /frame, /process, /status, /download)
# =============================================================================

@app.post("/upload")
async def upload_video(file: UploadFile = File(...)):
    ext = Path(file.filename or "video.mp4").suffix.lower()
    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type '{ext}'")

    task_id = str(uuid.uuid4())
    task_dir = UPLOAD_DIR / task_id
    task_dir.mkdir(parents=True, exist_ok=True)
    video_path = task_dir / f"original{ext}"

    with open(video_path, "wb") as f:
        while chunk := await file.read(1024 * 1024):
            f.write(chunk)

    task_store[task_id] = {
        "status": "uploaded",
        "progress": 0,
        "error": None,
        "video_path": str(video_path),
    }
    return JSONResponse(content={"task_id": task_id, "message": "Video uploaded successfully."})


@app.get("/frame/{task_id}")
async def get_frame(task_id: str):
    import cv2
    frame_path = UPLOAD_DIR / task_id / "first_frame.png"
    if not frame_path.is_file():
        if task_id in task_store:
            vid = task_store[task_id].get("video_path")
            if vid and os.path.isfile(vid):
                cap = cv2.VideoCapture(vid)
                ok, frame = cap.read()
                cap.release()
                if ok:
                    cv2.imwrite(str(frame_path), frame)

    if not frame_path.is_file():
        raise HTTPException(status_code=404, detail="Frame not found.")
    return FileResponse(str(frame_path), media_type="image/png")


@app.get("/video/{task_id}")
async def get_video(task_id: str):
    if task_id not in task_store:
        raise HTTPException(status_code=404, detail="Task not found.")
    video_path = Path(task_store[task_id]["video_path"])
    if not video_path.is_file():
        raise HTTPException(status_code=404, detail="Video not found.")
    return FileResponse(str(video_path), media_type="video/mp4")


@app.get("/")
async def root():
    index_file = BASE_DIR / "static" / "index.html"
    if index_file.is_file():
        return FileResponse(str(index_file))
    return {
        "message": "Bellix Video Watermark Remover API is running.",
        "version": "3.5.0",
        "endpoints": ["/api/video/process", "/api/video/status/{id}", "/api/video/download/{id}", "/health"],
    }


# Mount static directory if present
static_dir = BASE_DIR / "static"
if static_dir.is_dir():
    app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")


@app.post("/api/video/detect-frame")
async def detect_video_frame(request: Request):
    """Single-frame preview for legacy clients using the per-frame tracking detector."""
    import base64
    import cv2
    import numpy as np
    from logo_target import detect_target, repair
    data = await request.body()
    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(413, "Frame too large")
    frame = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(422, "Invalid frame")
    box = await asyncio.to_thread(detect_target, frame)
    if box is None:
        raise HTTPException(422, "No confident white sparkle detected in this frame")
    cleaned = await asyncio.to_thread(repair, frame, box)
    _, png = cv2.imencode(".png", cleaned)
    return {"box": box, "preview": "data:image/png;base64," + base64.b64encode(png).decode()}
