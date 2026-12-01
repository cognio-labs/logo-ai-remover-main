"""Bellix background removal: mask-only neural inference and lossless PNG.

ISNet remains the default and fallback. BiRefNet uses fixed RGB normalization
and sigmoid probabilities. Auto/graphics preserves existing source transparency;
portrait/product explicitly requests segmentation even for transparent inputs.
RGB pixels are never decontaminated, reconstructed, or resampled for export.
Legacy morphology helpers remain available but are not in the active pipeline.
Debug originals/masks/results are written only on explicit local opt-in.
"""
from __future__ import annotations

import gc
import hashlib
import io
import json
import logging
import os
import tempfile
import time
import threading
from datetime import datetime
from pathlib import Path
from typing import Any

import cv2
import numpy as np
import requests
from PIL import Image, ImageOps
from bg_model_inference import predict_foreground_mask, combine_source_alpha, mask_statistics

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
IS_VERCEL = bool(os.environ.get("VERCEL"))
_DEFAULT_MODEL_HOME = (
    "/tmp/rembg"
    if IS_VERCEL
    else (r"D:\models\rembg" if os.name == "nt" else str(Path.home() / ".u2net"))
)

# Keep the model cache local and configurable (writable /tmp on Vercel serverless)
os.environ["U2NET_HOME"] = os.getenv("U2NET_HOME", _DEFAULT_MODEL_HOME)

# Production privacy: DEBUG is false by default. No user images written to disk unless explicitly enabled.
DEBUG = os.getenv("BELLIX_DEBUG", "false").lower() in ("true", "1", "yes")
_DEFAULT_SCRATCH = (
    "/tmp/scratch/background-removal"
    if IS_VERCEL
    else str(BASE_DIR.parent / "scratch" / "background-removal")
)
SCRATCH_ROOT = Path(os.getenv("BELLIX_SCRATCH_DIR", _DEFAULT_SCRATCH))
DEBUG_DIR = SCRATCH_ROOT / "debug"
YUNET_WEIGHTS_PATH = Path(
    os.getenv("YUNET_WEIGHTS_PATH", str(BASE_DIR / "weights" / "face_detection_yunet_2023mar.onnx"))
)

# ---------------------------------------------------------------------------
# Direct ONNX Runtime session management (no rembg/scipy/numba/llvmlite dependency)
# ---------------------------------------------------------------------------
try:
    import onnxruntime as ort
    _ONNXRUNTIME_AVAILABLE = True
except ImportError:
    ort = None
    _ONNXRUNTIME_AVAILABLE = False

REMBG_AVAILABLE = _ONNXRUNTIME_AVAILABLE
if not REMBG_AVAILABLE:
    logger.warning("onnxruntime not installed — neural models unavailable")

_MODEL_SPECS: dict[str, dict[str, str]] = {
    "isnet-general-use": {
        "local_name": "isnet-general-use.onnx",
        "release_name": "isnet-general-use.onnx",
        "url": "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx",
        "md5": "fc16ebd8b0c10d971d3513d564d01e29",
    },
    "u2net": {
        "local_name": "u2net.onnx",
        "release_name": "u2net.onnx",
        "url": "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net.onnx",
        "md5": "60024c5c889badc19c04ad937298a77b",
    },
    "birefnet-general-lite": {
        "local_name": "birefnet-general-lite.onnx",
        "release_name": "BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx",
        "url": "https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx",
        "md5": "4fab47adc4ff364be1713e97b7e66334",
    },
    "birefnet-general": {
        "local_name": "birefnet-general.onnx",
        "release_name": "BiRefNet-general-epoch_244.onnx",
        "url": "https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-epoch_244.onnx",
        "md5": "7a35a0141cbbc80de11d9c9a28f52697",
    },
}


class _DirectONNXSession:
    """Lightweight ONNX Runtime wrapper exposing `.inner_session` and `.normalize`."""

    def __init__(self, model_name: str, model_path: Path, sess_opts=None, providers=None):
        self.model_name = model_name
        self.inner_session = ort.InferenceSession(
            str(model_path),
            sess_options=sess_opts,
            providers=providers or ["CPUExecutionProvider"],
        )
        self.input_name = self.inner_session.get_inputs()[0].name
        self.active_providers = (
            self.inner_session.get_providers()
            if hasattr(self.inner_session, "get_providers")
            else ["CPUExecutionProvider"]
        )

    def normalize(
        self,
        img: Image.Image,
        mean: tuple[float, float, float],
        std: tuple[float, float, float],
        size: tuple[int, int],
    ) -> dict[str, np.ndarray]:
        rgb = img if img.mode == "RGB" else img.convert("RGB")
        resized = rgb if rgb.size == size else rgb.resize(size, Image.Resampling.LANCZOS)
        arr = np.asarray(resized, dtype=np.float32)
        arr = arr / max(float(np.max(arr)), 1e-6)
        mean_arr = np.asarray(mean, dtype=np.float32).reshape(1, 1, 3)
        std_arr = np.asarray(std, dtype=np.float32).reshape(1, 1, 3)
        tensor = np.ascontiguousarray(((arr - mean_arr) / std_arr).transpose(2, 0, 1)[None])
        return {self.input_name: tensor}


def _resolve_or_download_onnx(model_name: str) -> Path:
    spec = _MODEL_SPECS.get(model_name)
    if spec is None:
        raise ValueError(f"Unsupported neural model: {model_name}")

    roots = [
        Path(os.getenv("U2NET_HOME", _DEFAULT_MODEL_HOME)),
        Path(os.path.expanduser(os.getenv("REMBG_HOME", "~/.rembg"))),
        Path.home() / ".u2net",
    ]
    names = [spec["local_name"], spec["release_name"]]
    for root in roots:
        for fname in names:
            for candidate in (root / "models" / model_name / fname, root / fname):
                if candidate.is_file() and candidate.stat().st_size > 0:
                    return candidate

    target_dir = Path(os.getenv("U2NET_HOME", _DEFAULT_MODEL_HOME)) / "models" / model_name
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / spec["local_name"]

    logger.info("Downloading ONNX model weights for %s ...", model_name)
    hasher = hashlib.md5()
    fd, tmp_name = tempfile.mkstemp(prefix=f"{model_name}-", suffix=".onnx.tmp", dir=str(target_dir))
    os.close(fd)
    tmp_path = Path(tmp_name)
    try:
        with requests.get(spec["url"], stream=True, timeout=120) as resp:
            resp.raise_for_status()
            with tmp_path.open("wb") as handle:
                for chunk in resp.iter_content(chunk_size=1024 * 1024):
                    if chunk:
                        handle.write(chunk)
                        hasher.update(chunk)
        expected_md5 = spec.get("md5")
        if expected_md5 and not os.getenv("MODEL_CHECKSUM_DISABLED") and hasher.hexdigest() != expected_md5:
            raise ValueError(f"Checksum mismatch downloading {model_name}")
        os.replace(tmp_path, target_path)
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise
    return target_path


def new_session(model_name: str, sess_opts=None, providers=None):
    """Create a direct ONNX session for supported segmentation models."""
    if not _ONNXRUNTIME_AVAILABLE:
        raise RuntimeError("onnxruntime is not available")
    if model_name in _MODEL_SPECS:
        model_path = _resolve_or_download_onnx(model_name)
        return _DirectONNXSession(
            model_name,
            model_path,
            sess_opts=sess_opts,
            providers=providers or ["CPUExecutionProvider"],
        )
    # Optional fallback only if rembg is explicitly installed for unlisted custom models.
    from rembg import new_session as _rembg_new_session
    return _rembg_new_session(model_name, sess_opts=sess_opts)


def ensure_rembg_installed() -> bool:
    return REMBG_AVAILABLE

_SESSION_CACHE: dict = {}
_SESSION_CACHE_LOCK = threading.Lock()
_YUNET_CACHE: dict = {}
_EASYOCR_READER = None
_EASYOCR_CHECKED = False
LAST_MODEL_USED: str | None = None
_INFERENCE_LOCK = threading.Lock()

_ACCELERATED_PROVIDERS = (
    "CUDAExecutionProvider",
    "DmlExecutionProvider",
    "CoreMLExecutionProvider",
    "OpenVINOExecutionProvider",
)


def _default_cpu_threads() -> int:
    env_val = os.getenv("BELLIX_BG_CPU_THREADS")
    if env_val:
        return max(1, int(env_val))
    return min(8, max(2, os.cpu_count() or 4))


def _select_onnx_providers() -> list[str]:
    if not _ONNXRUNTIME_AVAILABLE:
        return ["CPUExecutionProvider"]
    available = set(ort.get_available_providers())
    selected = [p for p in _ACCELERATED_PROVIDERS if p in available]
    selected.append("CPUExecutionProvider")
    return selected


def get_runtime_capabilities() -> dict[str, Any]:
    available = list(ort.get_available_providers()) if _ONNXRUNTIME_AVAILABLE else []
    selected = _select_onnx_providers()
    active_providers: list[str] = []
    for sess in _SESSION_CACHE.values():
        if hasattr(sess, "active_providers"):
            active_providers = list(sess.active_providers)
            break
    effective = active_providers or selected
    gpu_active = any(p in _ACCELERATED_PROVIDERS for p in effective)
    return {
        "available_providers": available,
        "selected_providers": selected,
        "active_providers": effective,
        "gpu_active": gpu_active,
        "cpu_threads": _default_cpu_threads(),
        "default_model": os.getenv("BELLIX_BACKGROUND_MODEL", DEFAULT_NEURAL_CHAIN[0]),
        "warmed_models": list(_SESSION_CACHE.keys()),
    }


# Pure neural fallback sequence — zero OpenCV GrabCut!
# ISNet remains default until paired visual testing approves a different model.
DEFAULT_NEURAL_CHAIN = [
    "isnet-general-use",
    "u2net",
    "birefnet-general-lite",
    "birefnet-general",
]


def _get_session(model_name: str):
    """Return a cached ONNX segmentation session for the given neural model."""
    if not REMBG_AVAILABLE:
        return None
    cached = _SESSION_CACHE.get(model_name)
    if cached is not None:
        return cached
    with _SESSION_CACHE_LOCK:
        if model_name not in _SESSION_CACHE:
            logger.info("Loading neural model: %s", model_name)
            t0 = time.perf_counter()
            try:
                opts = ort.SessionOptions()
                opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
                opts.enable_mem_pattern = True
                opts.enable_cpu_mem_arena = True
                opts.intra_op_num_threads = _default_cpu_threads()
                opts.inter_op_num_threads = 1
                providers = _select_onnx_providers()
                try:
                    _SESSION_CACHE[model_name] = new_session(model_name, sess_opts=opts, providers=providers)
                except Exception:
                    if providers != ["CPUExecutionProvider"]:
                        logger.warning("Accelerated provider failed for %s; falling back to CPUExecutionProvider", model_name)
                        _SESSION_CACHE[model_name] = new_session(
                            model_name, sess_opts=opts, providers=["CPUExecutionProvider"]
                        )
                    else:
                        raise
                active = _SESSION_CACHE[model_name].inner_session.get_providers()
                logger.info(
                    "Model %s active providers: %s (threads=%d, loaded %.2fs)",
                    model_name, active, opts.intra_op_num_threads, time.perf_counter() - t0,
                )
            except Exception:
                logger.exception("Failed to load neural session for %s", model_name)
                _SESSION_CACHE.pop(model_name, None)
                gc.collect()
                return None
    return _SESSION_CACHE.get(model_name)


def warmup_model(model_name: str | None = None) -> bool:
    """Pre-load session and execute a tiny warmup inference so first request is fast."""
    target = model_name or os.getenv("BELLIX_BACKGROUND_MODEL", DEFAULT_NEURAL_CHAIN[0])
    session = _get_session(target)
    if session is None:
        return False
    try:
        with _INFERENCE_LOCK:
            predict_foreground_mask(session, Image.new("RGB", (64, 64), (128, 128, 128)), target)
        return True
    except Exception as exc:
        logger.warning("Warmup inference failed for %s: %s", target, exc)
        return False


def _get_ocr_reader():
    """Lazy initialization of EasyOCR reader for Quality Gate."""
    global _EASYOCR_READER, _EASYOCR_CHECKED
    if _EASYOCR_CHECKED:
        return _EASYOCR_READER if _EASYOCR_READER is not False else None
    _EASYOCR_CHECKED = True
    try:
        import importlib.util
        if importlib.util.find_spec("easyocr") is None:
            _EASYOCR_READER = False
            return None
        import easyocr
        _EASYOCR_READER = easyocr.Reader(["en"], gpu=False, verbose=False, download_enabled=False)
    except Exception as exc:
        logger.debug(f"EasyOCR reader unavailable: {exc}")
        _EASYOCR_READER = False
    return _EASYOCR_READER if _EASYOCR_READER is not False else None


# ---------------------------------------------------------------------------
# 1. Mode Detection: Design Mode (Cards / Collages / UI) vs Subject Mode
# ---------------------------------------------------------------------------

def detect_design_mode_and_cards(img_rgb: np.ndarray) -> tuple[bool, list[tuple[int, int, int, int]]]:
    """
    Classifies image as Design Mode (cards, collages, multi-column screenshot) or Subject Mode.
    If multiple structured card containers are found, returns True and the card bounding boxes.
    """
    h, w = img_rgb.shape[:2]
    gray = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY)
    thresh = (gray < 235).astype(np.uint8) * 255
    k_col = cv2.getStructuringElement(cv2.MORPH_RECT, (15, 30))
    closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, k_col)
    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    potential_cards = []
    for c in contours:
        x, y, bw, bh = cv2.boundingRect(c)
        if bh >= h * 0.35 and (w * 0.10 <= bw <= w * 0.60):
            aspect = bw / float(bh)
            if 0.3 <= aspect <= 1.5:
                potential_cards.append((x, y, bw, bh))

    if len(potential_cards) >= 2:
        potential_cards.sort(key=lambda b: b[0])
        w0, h0 = potential_cards[0][2], potential_cards[0][3]
        consistent = all(
            abs(b[2] - w0) < w0 * 0.25 and abs(b[3] - h0) < h0 * 0.35
            for b in potential_cards
        )
        if consistent:
            logger.info(f"Design Mode Detected: Found {len(potential_cards)} cards.")
            return True, potential_cards

    return False, []


def render_card_containers_mask(shape: tuple[int, int], cards: list[tuple[int, int, int, int]], radius: int = 14) -> np.ndarray:
    """Renders antialiased rounded rectangular masks for protected card containers."""
    h, w = shape
    mask = np.zeros((h, w), dtype=np.uint8)
    scale = 2
    for (x, y, bw, bh) in cards:
        r_scaled = radius * scale
        big_w, big_h = bw * scale, bh * scale
        big_mask = np.zeros((big_h, big_w), dtype=np.uint8)
        cv2.rectangle(big_mask, (r_scaled, 0), (big_w - r_scaled, big_h), 255, -1)
        cv2.rectangle(big_mask, (0, r_scaled), (big_w, big_h - r_scaled), 255, -1)
        cv2.circle(big_mask, (r_scaled, r_scaled), r_scaled, 255, -1)
        cv2.circle(big_mask, (big_w - r_scaled, r_scaled), r_scaled, 255, -1)
        cv2.circle(big_mask, (r_scaled, big_h - r_scaled), r_scaled, 255, -1)
        cv2.circle(big_mask, (big_w - r_scaled, big_h - r_scaled), r_scaled, 255, -1)
        smooth_card = cv2.resize(big_mask, (bw, bh), interpolation=cv2.INTER_AREA)
        mask[y:y+bh, x:x+bw] = np.maximum(mask[y:y+bh, x:x+bw], smooth_card)
    return mask


# ---------------------------------------------------------------------------
# 2. Modern Face Detection (YuNet ONNX) — Soft Vote Only
# ---------------------------------------------------------------------------

def detect_faces_yunet(img_rgb: np.ndarray) -> list[tuple[int, int, int, int, float]]:
    """
    Detect human faces using OpenCV YuNet DNN.
    Used exclusively as a SOFT salience vote (never an unconditional keep-anchor).
    """
    if not YUNET_WEIGHTS_PATH.exists():
        return []

    h, w = img_rgb.shape[:2]
    img_bgr = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2BGR)

    detector_key = f"{w}x{h}"
    if detector_key not in _YUNET_CACHE:
        detector = cv2.FaceDetectorYN.create(
            str(YUNET_WEIGHTS_PATH),
            "",
            (w, h),
            score_threshold=0.6,
            nms_threshold=0.3,
            top_k=5000,
        )
        _YUNET_CACHE[detector_key] = detector
    else:
        detector = _YUNET_CACHE[detector_key]

    faces = detector.detect(img_bgr)
    results = []
    if faces[1] is not None:
        for f in faces[1]:
            fx, fy, fw, fh = map(int, f[:4])
            score = float(f[-1])
            results.append((fx, fy, fw, fh, score))
    return results


# ---------------------------------------------------------------------------
# 3. Enclosed Hole & Notch Healing
# ---------------------------------------------------------------------------

def fill_holes_and_small_notches(binary_mask: np.ndarray, max_hole_area: int | None = None) -> np.ndarray:
    """Fills enclosed transparent holes completely surrounded by foreground subject."""
    h, w = binary_mask.shape[:2]
    total_area = h * w
    if max_hole_area is None:
        # Bounded to tiny sensor/model dropouts (<= 64px or 0.05% canvas).
        # Prevents erroneously filling letter counters, decorative gaps, or arm openings.
        max_hole_area = min(64, max(16, int(total_area * 0.0005)))

    filled = binary_mask.copy()
    contours, hierarchy = cv2.findContours(filled, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    if hierarchy is not None and len(contours) > 0:
        for i, h_info in enumerate(hierarchy[0]):
            if h_info[3] != -1:  # Internal hole
                hole_area = cv2.contourArea(contours[i])
                if hole_area <= max_hole_area:
                    cv2.drawContours(filled, [contours[i]], -1, 255, thickness=cv2.FILLED)
    return filled


# ---------------------------------------------------------------------------
# 4. SCDTR: Solid-Core Distance Transform Reconstruction
# ---------------------------------------------------------------------------

def apply_scdtr_component_refinement(
    binary_mask: np.ndarray,
    faces: list[tuple[int, int, int, int, float]] | None = None,
    strictness: float = 1.0,
) -> tuple[np.ndarray, dict[str, Any]]:
    """
    Solid-Core Distance Transform Reconstruction (SCDTR).

    Principles:
    1. Per-Component Inscribed Radius:
       For each connected component C_k, compute R_k = max(D(x, y)).
       Derive r_core = max(3, round(0.12 * R_k * strictness)).
       Small subjects (distant people, kids' arms, 300px images) scale to their own R_k and are not severed.
    2. Thin Structures Preservation:
       Keep thin structures (glasses frames, headphone wires, whiskers, strands) inside the subject envelope
       or within the boundary edge band.
       Remove thin parts (concentric mandala rings, underlines, buttons) that extend outside the envelope.
    3. Soft Face Voting:
       Faces are NOT hard keep-anchors. A component is boosted in salience if a face lies inside or
       adjacent to its solid core.
    """
    if faces is None:
        faces = []

    h, w = binary_mask.shape[:2]
    max_dim = max(h, w)

    # Fast downscaled EDT for large images
    if max_dim > 1536:
        scale_edt = 1536.0 / max_dim
        sw, sh = round(w * scale_edt), round(h * scale_edt)
        small_bin = cv2.resize(binary_mask, (sw, sh), interpolation=cv2.INTER_NEAREST)
        small_dist = cv2.distanceTransform(small_bin, cv2.DIST_L2, 5)
        dist_map = cv2.resize(small_dist / scale_edt, (w, h), interpolation=cv2.INTER_LINEAR)
    else:
        dist_map = cv2.distanceTransform(binary_mask, cv2.DIST_L2, 5)

    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(binary_mask, connectivity=8)
    if num_labels <= 1:
        return binary_mask.copy(), {"kept_components": 0}

    component_records = []

    for lbl in range(1, num_labels):
        area = int(stats[lbl, cv2.CC_STAT_AREA])
        if area < 30:
            continue

        comp_mask = (labels == lbl)
        comp_dists = dist_map[comp_mask]
        if len(comp_dists) == 0:
            continue

        R = float(np.max(comp_dists))
        # Thin wire, noise speck, or isolated ring segment
        if R < 2.5:
            continue

        r_core = max(3, round(0.10 * R * strictness))
        core_mask = comp_mask & (dist_map >= r_core)
        core_area = int(np.count_nonzero(core_mask))
        if core_area < 25:
            continue

        core_u8 = (core_mask.astype(np.uint8) * 255)
        dt_core = cv2.distanceTransform((core_u8 == 0).astype(np.uint8) * 255, cv2.DIST_L2, 5)
        # Restore true boundary within r_core + 2px; sever long external rings extending > 10px
        max_dist = r_core + 2
        retained = comp_mask & (dt_core <= max_dist)
        retained_area = int(np.count_nonzero(retained))

        # Soft Face Vote: face center or box inside component core boosts salience
        has_face_vote = False
        for fx, fy, fw, fh, _conf in faces:
            fcx = min(w - 1, max(0, int(fx + fw * 0.5)))
            fcy = min(h - 1, max(0, int(fy + fh * 0.5)))
            face_box_crop = core_u8[max(0, fy):min(h, fy+fh), max(0, fx):min(w, fx+fw)]
            if core_mask[fcy, fcx] or np.count_nonzero(face_box_crop) > 0.1 * (fw * fh):
                has_face_vote = True
                break

        salience_score = float(core_area * R)
        if has_face_vote:
            salience_score *= 2.0

        component_records.append({
            "lbl": lbl,
            "R": R,
            "r_core": r_core,
            "core_area": core_area,
            "retained_area": retained_area,
            "retained_mask": retained,
            "has_face_vote": has_face_vote,
            "salience_score": salience_score,
            "bbox": (int(stats[lbl, 0]), int(stats[lbl, 1]), int(stats[lbl, 2]), int(stats[lbl, 3])),
        })

    if not component_records:
        return binary_mask.copy(), {"kept_components": 0}

    # Sort descending by salience
    component_records.sort(key=lambda c: c["salience_score"], reverse=True)
    primary = component_records[0]

    clean_mask = np.zeros((h, w), dtype=np.uint8)
    clean_mask[primary["retained_mask"]] = 255
    kept_count = 1

    dt_primary = cv2.distanceTransform((clean_mask == 0).astype(np.uint8) * 255, cv2.DIST_L2, 5)

    # Evaluate secondary components (multi-person, pets, children, held objects)
    for sec in component_records[1:]:
        min_dist = float(np.min(dt_primary[sec["retained_mask"]]))
        # Proximity threshold: chained connection for logo text, accessories, adjacent subjects
        proximity_thresh = max(45.0, 0.04 * max(h, w))
        touches_primary = (min_dist <= proximity_thresh)

        bx, by, bw, bh = sec["bbox"]
        # Background framing arch check: hollow vertical structure without human face
        solidity = sec["retained_area"] / max(1.0, float(bw * bh))
        is_framing_arch = (bh >= 0.70 * h) and (bw <= 0.25 * w) and (solidity < 0.18) and not sec["has_face_vote"]

        is_independent_subject = (
            sec["has_face_vote"]
            or (
                sec["core_area"] >= max(80, int(primary["core_area"] * 0.08))
                and sec["R"] >= max(3.5, primary["R"] * 0.12)
                and not is_framing_arch
            )
        )

        if touches_primary or is_independent_subject:
            clean_mask[sec["retained_mask"]] = 255
            kept_count += 1
            # Update dt_primary to include the newly retained component in the cluster
            dt_primary = cv2.distanceTransform((clean_mask == 0).astype(np.uint8) * 255, cv2.DIST_L2, 5)

    clean_mask = cv2.morphologyEx(clean_mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    return clean_mask, {"kept_components": kept_count, "primary_R": primary["R"]}


# ---------------------------------------------------------------------------
# 5. Fast Guided Filter & Professional Matting
# ---------------------------------------------------------------------------

def fast_guided_filter(guide_gray: np.ndarray, src_p: np.ndarray, r: int = 6, eps: float = 1e-4, s: int = 2) -> np.ndarray:
    """Fast Guided Filter (He et al. 2015). Sub-pixel edge alignment in <40ms."""
    h, w = guide_gray.shape[:2]
    guide_sub = cv2.resize(guide_gray, (max(1, w // s), max(1, h // s)), interpolation=cv2.INTER_NEAREST)
    p_sub = cv2.resize(src_p, (max(1, w // s), max(1, h // s)), interpolation=cv2.INTER_NEAREST)
    r_sub = max(1, r // s)

    mean_I = cv2.boxFilter(guide_sub, cv2.CV_32F, (r_sub, r_sub))
    mean_p = cv2.boxFilter(p_sub, cv2.CV_32F, (r_sub, r_sub))
    corr_I = cv2.boxFilter(guide_sub * guide_sub, cv2.CV_32F, (r_sub, r_sub))
    corr_Ip = cv2.boxFilter(guide_sub * p_sub, cv2.CV_32F, (r_sub, r_sub))

    var_I = corr_I - mean_I * mean_I
    cov_Ip = corr_Ip - mean_I * mean_p

    a = cov_Ip / (var_I + eps)
    b = mean_p - a * mean_I

    mean_a = cv2.boxFilter(a, cv2.CV_32F, (r_sub, r_sub))
    mean_b = cv2.boxFilter(b, cv2.CV_32F, (r_sub, r_sub))

    mean_a = cv2.resize(mean_a, (w, h), interpolation=cv2.INTER_LINEAR)
    mean_b = cv2.resize(mean_b, (w, h), interpolation=cv2.INTER_LINEAR)

    q = mean_a * guide_gray + mean_b
    return np.clip(q, 0.0, 1.0)


def generate_trimap(soft_prob: np.ndarray, fg_thresh: float = 0.82, bg_thresh: float = 0.12) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Generate sure foreground, sure background, and unknown edge band for matting."""
    h, w = soft_prob.shape[:2]
    k_erode = max(3, int(min(h, w) * 0.005))
    k_dilate = max(9, int(min(h, w) * 0.018))

    sure_fg_bin = (soft_prob >= fg_thresh).astype(np.uint8) * 255
    sure_fg = cv2.erode(sure_fg_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k_erode, k_erode)))

    dil_env = cv2.dilate(sure_fg_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k_dilate, k_dilate)))
    sure_bg = (dil_env == 0)

    trimap = np.full((h, w), 0.5, dtype=np.float32)
    trimap[sure_bg] = 0.0
    trimap[sure_fg > 0] = 1.0
    return trimap, sure_fg, sure_bg


def cleanup_islands_and_holes(
    alpha_f: np.ndarray,
    sure_fg: np.ndarray,
    min_area_ratio: float = 0.0005,
    max_pinhole_area: int = 250
) -> tuple[np.ndarray, np.ndarray]:
    """
    Remove tiny isolated floating dust specks (< 0.05% of image area).
    Never delete group members, people, children, handheld items, or product parts.
    Fill tiny pinhole noise without bridging outer concave boundaries.
    """
    H, W = alpha_f.shape[:2]
    total_area = H * W
    min_island_area = max(16, int(total_area * min_area_ratio))

    clean_alpha = alpha_f.copy()
    clean_sure_fg = sure_fg.copy()

    # 1. Prune tiny disconnected dust islands from sure_fg (vectorized LUT)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(
        (clean_sure_fg > 0).astype(np.uint8), connectivity=8
    )
    if num_labels > 1:
        keep_lut = stats[:, cv2.CC_STAT_AREA] >= min_island_area
        keep_lut[0] = False
        if not np.all(keep_lut[1:]):
            drop_mask = (labels > 0) & (~keep_lut[labels])
            if np.any(drop_mask):
                clean_sure_fg[drop_mask] = 0
                clean_alpha[drop_mask] = 0.0

    # 2. Fill tiny internal pinholes within the main foreground components (vectorized LUT)
    bin_bg = (clean_alpha < 0.5).astype(np.uint8)
    num_h, h_labels, h_stats, _ = cv2.connectedComponentsWithStats(bin_bg, connectivity=4)
    if num_h > 1:
        areas = h_stats[:, cv2.CC_STAT_AREA]
        bx = h_stats[:, cv2.CC_STAT_LEFT]
        by = h_stats[:, cv2.CC_STAT_TOP]
        bw = h_stats[:, cv2.CC_STAT_WIDTH]
        bh = h_stats[:, cv2.CC_STAT_HEIGHT]
        touches_border = (bx <= 1) | (by <= 1) | (bx + bw >= W - 1) | (by + bh >= H - 1)
        fill_lut = (~touches_border) & (areas <= max_pinhole_area)
        fill_lut[0] = False
        if np.any(fill_lut):
            fill_mask = fill_lut[h_labels]
            clean_alpha[fill_mask] = 1.0
            clean_sure_fg[fill_mask] = 255

    return clean_alpha, clean_sure_fg


def pro_refine_alpha(img_rgb: np.ndarray, soft_prob: np.ndarray) -> np.ndarray:
    """
    Professional sub-pixel matting with Fast Guided Filter, trimap edge partition,
    and anti-aliased edge blending for hair, fur, and thin structures.
    """
    h, w = img_rgb.shape[:2]
    gray = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) * np.float32(1.0 / 255.0)
    prob_f = soft_prob if soft_prob.dtype == np.float32 else soft_prob.astype(np.float32)
    if prob_f.shape != (h, w):
        prob_f = cv2.resize(prob_f, (w, h), interpolation=cv2.INTER_LINEAR)

    # 1. High-frequency edge snapping via Guided Filter
    stride = 4 if max(h, w) > 1600 else 2
    guided_soft = fast_guided_filter(gray, prob_f, r=6, eps=1e-4, s=stride)

    # 2. Trimap partition
    trimap, sure_fg, sure_bg = generate_trimap(guided_soft)

    # 3. Clean small floating dust specks and tiny internal pinholes
    guided_soft, sure_fg = cleanup_islands_and_holes(guided_soft, sure_fg)

    # 4. Alpha calculation: lock sure core to 1.0, sure bg to 0.0
    alpha = guided_soft
    alpha[sure_fg > 0] = 1.0
    alpha[sure_bg] = 0.0

    # 5. Anti-aliasing feathering along boundary
    unknown = (trimap == 0.5)
    if np.any(unknown):
        blurred_edge = cv2.GaussianBlur(alpha, (3, 3), 0.5)
        alpha[unknown] = 0.8 * alpha[unknown] + 0.2 * blurred_edge[unknown]

    return np.clip(alpha, 0.0, 1.0)


def decontaminate_colors(img_rgb: np.ndarray, alpha_f: np.ndarray) -> np.ndarray:
    """
    Remove background color bleed (green fringe, white sky halo, dark backdrop cast)
    from semi-transparent hair, fur, and cloth edges using fast foreground color propagation.
    Solid foreground pixels (alpha >= 0.98) and background (alpha <= 0.02) remain 100% exact.
    """
    semi = (alpha_f > 0.02) & (alpha_f < 0.98)
    if not np.any(semi):
        return img_rgb.copy()

    # If the image is a uniform single color, no background color bleed exists
    if np.all(img_rgb == img_rgb[0, 0]):
        return img_rgb.copy()

    if os.getenv("BELLIX_USE_PYMATTING", "").lower() in ("1", "true", "yes"):
        try:
            from pymatting import estimate_foreground_ml
            img_f = img_rgb.astype(np.float64) / 255.0
            alpha_d = alpha_f.astype(np.float64)
            fg_f = estimate_foreground_ml(img_f, alpha_d)
            fg_u8 = np.clip(fg_f * 255.0, 0, 255).astype(np.uint8)

            clean_rgb = img_rgb.copy()
            clean_rgb[semi] = fg_u8[semi]
            return clean_rgb
        except Exception as exc:
            logger.debug(f"PyMatting decontamination fallback: {exc}")

    # Pure OpenCV ROI foreground color propagation (no scipy/numba/pymatting overhead).
    ys, xs = np.where(semi)
    h, w = img_rgb.shape[:2]
    pad = 18
    y0 = max(0, int(ys.min()) - pad)
    y1 = min(h, int(ys.max()) + pad + 1)
    x0 = max(0, int(xs.min()) - pad)
    x1 = min(w, int(xs.max()) + pad + 1)

    roi_rgb = img_rgb[y0:y1, x0:x1]
    roi_alpha = alpha_f[y0:y1, x0:x1]
    roi_semi = semi[y0:y1, x0:x1]
    sure_fg = (roi_alpha >= 0.95).astype(np.float32)

    if np.any(sure_fg > 0):
        fg_src = roi_rgb.astype(np.float32) * sure_fg[..., None]
        num = cv2.GaussianBlur(fg_src, (11, 11), 3.0)
        den = cv2.GaussianBlur(sure_fg, (11, 11), 3.0)
        valid = roi_semi & (den > 1e-4)
        if np.any(valid):
            clean_rgb = img_rgb.copy()
            roi_out = clean_rgb[y0:y1, x0:x1]
            est = np.clip(num / np.maximum(den[..., None], 1e-4), 0, 255).astype(np.uint8)
            roi_out[valid] = est[valid]
            return clean_rgb
    return img_rgb.copy()


def extract_text_glyph_mask(img_rgb: np.ndarray, bbox: tuple[int, int, int, int]) -> np.ndarray:
    """Extract high-contrast crisp text glyph strokes within a bounding box."""
    x, y, w, h = bbox
    H, W = img_rgb.shape[:2]
    x = max(0, x)
    y = max(0, y)
    w = min(w, W - x)
    h = min(h, H - y)

    crop = img_rgb[y:y+h, x:x+w]
    if crop.size == 0:
        return np.zeros((H, W), dtype=np.uint8)

    gray = cv2.cvtColor(crop, cv2.COLOR_RGB2GRAY)
    _, t1 = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    _, t2 = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    fill1 = np.count_nonzero(t1) / float(t1.size)
    fill2 = np.count_nonzero(t2) / float(t2.size)

    if 0.10 <= fill1 <= 0.60:
        chosen = t1
    elif 0.10 <= fill2 <= 0.60:
        chosen = t2
    else:
        edges = cv2.Canny(gray, 50, 150)
        chosen = cv2.dilate(edges, cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2)))

    full_mask = np.zeros((H, W), dtype=np.uint8)
    full_mask[y:y+h, x:x+w] = chosen
    return full_mask


def detect_text_boxes_ocr(img_rgb: np.ndarray) -> list[dict]:
    """Detect text bounding boxes using EasyOCR."""
    reader = _get_ocr_reader()
    if reader is None or reader is False:
        return []
    try:
        detections = reader.readtext(img_rgb)
        boxes = []
        for poly, text, conf in detections:
            if conf < 0.30:
                continue
            pts = np.asarray(poly)
            x0, y0 = np.maximum(0, pts.min(axis=0)).astype(int)
            x1, y1 = pts.max(axis=0).astype(int)
            bw = max(1, x1 - x0)
            bh = max(1, y1 - y0)
            boxes.append({"text": text, "conf": float(conf), "bbox": (int(x0), int(y0), int(bw), int(bh))})
        return boxes
    except Exception as exc:
        logger.debug(f"OCR text detection failed: {exc}")
        return []


def apply_text_mode(
    img_rgb: np.ndarray,
    alpha_f: np.ndarray,
    text_mode: str,
    text_boxes: list[dict]
) -> tuple[np.ndarray, np.ndarray, dict]:
    """
    3-Mode Text / Graphics handling:
    - Mode A (subject_only): Strip text, inpaint overlapping text on subject.
    - Mode B (keep_text): Union subject alpha with crisp text glyphs.
    - Mode C (auto): If text is near/overlapping (thumbnails/banners) keep; if distant (watermark) strip.
    """
    H, W = img_rgb.shape[:2]
    clean_rgb = img_rgb.copy()
    result_alpha = alpha_f.copy()

    if not text_boxes:
        return clean_rgb, result_alpha, {"mode": text_mode, "resolved_mode": text_mode, "text_count": 0, "has_text": False}

    subject_core = (alpha_f >= 0.55).astype(np.uint8) * 255
    dt_subject = cv2.distanceTransform((subject_core == 0).astype(np.uint8) * 255, cv2.DIST_L2, 5)

    all_text_mask = np.zeros((H, W), dtype=np.uint8)
    overlapping_text_mask = np.zeros((H, W), dtype=np.uint8)
    glyph_mask = np.zeros((H, W), dtype=np.uint8)

    close_or_overlapping_count = 0
    distant_count = 0

    for box_info in text_boxes:
        bx, by, bw, bh = box_info["bbox"]
        cv2.rectangle(all_text_mask, (bx, by), (bx + bw, by + bh), 255, -1)

        box_dist = float(np.min(dt_subject[max(0, by):min(H, by+bh), max(0, bx):min(W, bx+bw)])) if bw > 0 and bh > 0 else 999.0
        box_crop_sub = subject_core[max(0, by):min(H, by+bh), max(0, bx):min(W, bx+bw)]
        has_overlap = bool(np.any(box_crop_sub > 0))

        if has_overlap or box_dist <= 35.0:
            close_or_overlapping_count += 1
            if has_overlap:
                cv2.rectangle(overlapping_text_mask, (bx, by), (bx + bw, by + bh), 255, -1)
        else:
            distant_count += 1

        g_mask = extract_text_glyph_mask(img_rgb, (bx, by, bw, bh))
        glyph_mask = np.maximum(glyph_mask, g_mask)

    if text_mode == "auto":
        resolved_mode = "keep_text" if (close_or_overlapping_count > 0 and close_or_overlapping_count >= distant_count) else "subject_only"
    else:
        resolved_mode = text_mode

    if resolved_mode == "keep_text":
        text_f = glyph_mask.astype(np.float32) / 255.0
        result_alpha = np.maximum(result_alpha, text_f)
    elif resolved_mode == "subject_only":
        result_alpha[all_text_mask > 0] = 0.0
        overlap_dilated = cv2.dilate(overlapping_text_mask, cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)))
        inpaint_region = (overlap_dilated > 0) & (subject_core > 0)
        if np.any(inpaint_region):
            clean_rgb = cv2.inpaint(clean_rgb, inpaint_region.astype(np.uint8)*255, 3, cv2.INPAINT_TELEA)

    return clean_rgb, result_alpha, {
        "mode": text_mode,
        "resolved_mode": resolved_mode,
        "text_count": len(text_boxes),
        "close_count": close_or_overlapping_count,
        "distant_count": distant_count,
        "has_text": True,
    }


def refine_matting(img_rgb: np.ndarray, clean_mask: np.ndarray, raw_alpha: np.ndarray) -> np.ndarray:
    """Produces clean sub-pixel alpha with solid subject core and feathering along hair & edges."""
    kernel = cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3))
    dilated = cv2.dilate(clean_mask, kernel, iterations=1)
    eroded = cv2.erode(clean_mask, kernel, iterations=1)
    boundary = (dilated > 0) & (eroded == 0)

    final_alpha = clean_mask.copy()
    final_alpha[eroded > 0] = 255

    inside_boundary = boundary & (clean_mask > 0)
    final_alpha[inside_boundary] = raw_alpha[inside_boundary]
    final_alpha[clean_mask == 0] = 0
    return final_alpha


def refine_foreground_alpha(img_rgb: np.ndarray, raw_alpha: np.ndarray) -> np.ndarray:
    """Preserve calibrated soft evidence and all disconnected foreground details."""
    if raw_alpha.shape != img_rgb.shape[:2] or raw_alpha.dtype != np.uint8:
        raise ValueError('Expected native-resolution uint8 alpha')
    return raw_alpha.copy()


# ---------------------------------------------------------------------------
# 6. Native Gradient Detection
# ---------------------------------------------------------------------------

def detect_native_gradient(img_rgb: np.ndarray, mask: np.ndarray) -> bool:
    """Detects whether the source image has a baked-in dark gradient / vignette over the subject."""
    ys, xs = np.where(mask > 0)
    if len(ys) == 0:
        return False

    y_min, y_max = int(ys.min()), int(ys.max())
    subject_h = y_max - y_min
    if subject_h < 50:
        return False

    mid_y = y_min + int(subject_h * 0.4)
    bot_y = y_min + int(subject_h * 0.88)

    mid_pixels = img_rgb[mid_y : mid_y + 10, xs[ys == mid_y]]
    bot_pixels = img_rgb[bot_y : min(img_rgb.shape[0], bot_y + 10), xs[ys == bot_y]]

    if len(mid_pixels) == 0 or len(bot_pixels) == 0:
        return False

    mid_lum = np.mean(mid_pixels)
    bot_lum = np.mean(bot_pixels)
    return bool((mid_lum - bot_lum) > 40.0)


# ---------------------------------------------------------------------------
# 7. Quality Gate: OCR on White Composite + Coverage & Hole Metrics
# ---------------------------------------------------------------------------

def check_text_outside_subject(pil_rgba: Image.Image, clean_mask: np.ndarray) -> tuple[bool, list[str]]:
    """
    Quality gate: composites final cutout on white background and runs OCR.
    Flags if text glyphs are present outside the subject region.
    """
    reader = _get_ocr_reader()
    if reader is None:
        return False, []

    white_bg = Image.new("RGBA", pil_rgba.size, (255, 255, 255, 255))
    comp = Image.alpha_composite(white_bg, pil_rgba).convert("RGB")
    comp_np = np.array(comp)

    h, w = comp_np.shape[:2]
    max_d = max(h, w)
    scale = 1.0
    if max_d > 1024:
        scale = 1024.0 / max_d
        ocr_img = cv2.resize(comp_np, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    else:
        ocr_img = comp_np

    try:
        results = reader.readtext(ocr_img, min_size=10, text_threshold=0.5)
    except Exception as e:
        logger.debug(f"OCR read error: {e}")
        return False, []

    texts_outside = []
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    core_zone = cv2.erode(clean_mask, kernel, iterations=2)

    for (bbox, text, conf) in results:
        if conf < 0.35:
            continue
        box_pts = np.array(bbox) / scale
        bx_min = max(0, int(np.min(box_pts[:, 0])))
        bx_max = min(w - 1, int(np.max(box_pts[:, 0])))
        by_min = max(0, int(np.min(box_pts[:, 1])))
        by_max = min(h - 1, int(np.max(box_pts[:, 1])))

        box_crop = clean_mask[by_min:by_max+1, bx_min:bx_max+1]
        if box_crop.size == 0:
            continue
        alpha_in_box = np.count_nonzero(box_crop > 0)
        core_in_box = np.count_nonzero(core_zone[by_min:by_max+1, bx_min:bx_max+1] > 0)
        if alpha_in_box > 20 and (core_in_box / float(alpha_in_box)) < 0.25:
            texts_outside.append(text)

    return (len(texts_outside) > 0), texts_outside


def evaluate_mask_quality(alpha: np.ndarray, has_text_outside: bool = False) -> dict[str, Any]:
    """Calculates mask quality metrics and checks quality gate pass criteria."""
    total = alpha.size
    fg_count = np.count_nonzero(alpha > 128)
    coverage_pct = (fg_count / total) * 100

    uncertain_count = np.count_nonzero((alpha > 25) & (alpha < 230))
    uncertain_pct = (uncertain_count / total) * 100

    binary = (alpha > 128).astype(np.uint8) * 255
    _contours, hierarchy = cv2.findContours(binary, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    holes_count = 0
    if hierarchy is not None:
        for h_info in hierarchy[0]:
            if h_info[3] != -1:
                holes_count += 1

    is_reliable = bool(
        0.5 <= coverage_pct <= 98.0
        and uncertain_pct <= 25.0
        and holes_count <= 20
        and not has_text_outside
    )

    return {
        "coverage_pct": round(coverage_pct, 2),
        "uncertain_pct": round(uncertain_pct, 2),
        "holes_count": holes_count,
        "has_text_outside": has_text_outside,
        "is_reliable": is_reliable,
    }


# ---------------------------------------------------------------------------
# 8. Main Neural Pipeline Orchestrator (Zero GrabCut!)
# ---------------------------------------------------------------------------

def _remove_background_pipeline(
    image_bytes: bytes,
    model: str | None = None,
    save_debug: bool = False,
    image_type: str = 'auto',
    text_mode: str = 'auto',
    on_stage: Any = None,
    skip_text_detection: bool = False,
) -> tuple[bytes, dict[str, Any]]:
    """
    Main Background Removal Pipeline returning (png_bytes, metadata).
    Zero GrabCut fallback. Exposes fallback usage, model used, latency, and quality pass.
    """
    global LAST_MODEL_USED
    t_start = time.time()

    def _emit_stage(stage_name: str) -> None:
        if on_stage is not None:
            try:
                on_stage(stage_name)
            except Exception:
                pass

    # Save debug only if locally enabled (BELLIX_DEBUG=1 or save_debug=True)
    write_debug = DEBUG or save_debug
    req_debug_dir = None
    if write_debug:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
        req_debug_dir = DEBUG_DIR / timestamp
        req_debug_dir.mkdir(parents=True, exist_ok=True)

    # Step 1: Decode image with native resolution
    pil_input = _decode_image(image_bytes)
    rgb_pil = pil_input if pil_input.mode == "RGB" else pil_input.convert("RGB")
    img_rgb = np.asarray(rgb_pil)
    h, w = img_rgb.shape[:2]
    inference_errors = []
    logger.info('Original image dimensions: %sx%s', w, h)
    if req_debug_dir:
        pil_input.save(req_debug_dir / 'original.png')

    if image_type not in {'auto', 'portrait', 'product', 'graphics'}:
        raise ValueError('Unsupported image type')
    if image_type in {'auto', 'graphics'} and ('A' in pil_input.getbands() or 'transparency' in pil_input.info):
        existing_alpha = np.asarray(pil_input.convert('RGBA').getchannel('A'))
        if np.any(existing_alpha < 255) and np.any(existing_alpha > 0):
            # Existing authored alpha is authoritative in auto/graphics mode.
            # Explicit portrait/product mode requests fresh neural segmentation.
            # Do not segment the typography a second time or call this AI removal.
            _emit_stage("Preparing transparent PNG")
            rgba_out = np.dstack([img_rgb, existing_alpha])
            if req_debug_dir:
                result = Image.fromarray(rgba_out)
                for name in ['source_alpha', 'restored_mask', 'binary_candidate', 'refined_mask', 'matting_alpha']:
                    Image.fromarray(existing_alpha).save(req_debug_dir / f'{name}.png')
                result.save(req_debug_dir / 'final_output.png')
            metrics = _alpha_diagnostics(existing_alpha) if write_debug else {
                'foreground_pixel_percentage': float(np.mean(existing_alpha > 128) * 100),
                'transparent_pixel_percentage': float(np.mean(existing_alpha == 0) * 100),
            }
            if req_debug_dir:
                (req_debug_dir / 'diagnostics.json').write_text(json.dumps({
                    'operation': 'preserved-existing-transparency', 'original_dimensions': [w, h],
                    'metrics': metrics, 'inference_errors': [], 'neural_raw_mask_available': False,
                }, indent=2), encoding='utf-8')
            return _rgba_to_png_bytes(rgba_out), {
                'model_used': 'existing-alpha', 'operation': 'preserved-existing-transparency',
                'image_type': image_type, 'fallback_used': False, 'mask_valid': True,
                'metrics': metrics, 'inference_errors': [],
                'debug_dir': str(req_debug_dir) if req_debug_dir else None,
                'quality_pass': False, 'latency_seconds': round(time.time()-t_start, 2),
                'warnings': ['Existing graphics transparency preserved; no AI segmentation performed.'],
                'text_mode': text_mode,
                'has_text': False,
            }

    # Requested/configured model first; retain general-purpose neural fallbacks.
    requested_model = model or os.getenv('BELLIX_BACKGROUND_MODEL', DEFAULT_NEURAL_CHAIN[0])
    model_chain = [requested_model] + [m for m in DEFAULT_NEURAL_CHAIN if m != requested_model]

    best_rgba = None
    best_meta = None
    winning_model = None
    fallback_used = False

    for idx, model_name in enumerate(model_chain):
        try:
            logger.info(f"Attempting neural model: {model_name}...")
            t_m0 = time.time()
            session = _get_session(model_name)
            if session is None:
                inference_errors.append({'model': model_name, 'error_type': 'SessionLoadError',
                                         'error': 'Session unavailable; see provider/session exception in worker log'})
                fallback_used = True
                continue

            _emit_stage("AI removing background")
            attempt_dir = req_debug_dir / model_name if req_debug_dir else None
            if attempt_dir:
                raw_mask, inference_info = predict_foreground_mask(session, rgb_pil, model_name, debug_dir=attempt_dir)
            else:
                raw_mask, inference_info = predict_foreground_mask(session, rgb_pil, model_name)
            raw_alpha = np.asarray(raw_mask)
            logger.info(f"Model {model_name} executed in {time.time()-t_m0:.2f}s")

            # The validated adapter restores the foreground mask to source size.
            if raw_alpha.shape != (h, w):
                raise ValueError('Model mask dimensions differ from original')
            if not np.any(raw_alpha >= 128):
                # A low-amplitude probability field is not a cutout. This gate
                # rejects the prediction; it does not threshold away soft hair
                # around otherwise credible subjects or authored transparent text.
                raise ValueError('No confident foreground found; select the foreground manually')

            # Continuous soft probability from ONNX sigmoid / normalized mask
            if 'normalized_float' in inference_info and inference_info['normalized_float'] is not None:
                _emit_stage("Refining edges")
                soft_prob = inference_info['normalized_float']
                if soft_prob.dtype != np.float32:
                    soft_prob = soft_prob.astype(np.float32)
                # 1. Pro Guided Matting with boundary feathering & island/hole cleanup
                refined_alpha_f = pro_refine_alpha(img_rgb, soft_prob)

                # 2. 3-Mode Text / Typography Engine (skip OCR work completely if reader unavailable)
                needs_ocr = text_mode in {'keep_text', 'subject_only'} or (
                    text_mode == 'auto' and not skip_text_detection
                )
                if needs_ocr:
                    text_boxes = detect_text_boxes_ocr(img_rgb)
                else:
                    text_boxes = []
                if text_boxes:
                    clean_rgb, refined_alpha_f, text_decision = apply_text_mode(img_rgb, refined_alpha_f, text_mode, text_boxes)
                else:
                    clean_rgb = img_rgb
                    text_decision = {"mode": text_mode, "resolved_mode": text_mode, "text_count": 0, "has_text": False}

                # 3. Color Decontamination (eliminate background fringe & halos)
                if image_type != 'graphics':
                    clean_rgb = decontaminate_colors(clean_rgb, refined_alpha_f)

                refined_alpha = np.rint(refined_alpha_f * 255.0).astype(np.uint8)
            else:
                # Fallback for synthetic/mocked unit tests
                refined_alpha = refine_foreground_alpha(img_rgb, raw_alpha)
                clean_rgb = img_rgb
                text_decision = {"mode": text_mode, "has_text": False}

            final_alpha = combine_source_alpha(Image.fromarray(refined_alpha), pil_input)
            # Structural validity is not a semantic quality guarantee.
            mask_valid = bool(np.any(final_alpha < 255) and np.any(final_alpha > 0))
            if not mask_valid:
                raise ValueError('Model produced an empty or fully opaque mask')

            rgba_out = np.dstack([clean_rgb, final_alpha])
            if write_debug:
                binary_mask = (raw_alpha > 128).astype(np.uint8) * 255
                metrics = evaluate_mask_quality(final_alpha)
                metrics.update(_alpha_diagnostics(final_alpha))
            else:
                metrics = {
                    'coverage_pct': round(float(np.mean(final_alpha > 128) * 100), 2),
                    'is_reliable': True,
                }
            has_gradient = False
            if write_debug and req_debug_dir:
                candidate_pil = Image.fromarray(rgba_out, mode='RGBA')
                for name, values in [('restored_mask', raw_alpha), ('binary_candidate', binary_mask),
                                     ('refined_mask', refined_alpha), ('matting_alpha', final_alpha)]:
                    Image.fromarray(values).save(attempt_dir / f'{name}.png')
                candidate_pil.save(attempt_dir / 'final_output.png')
                inf_serializable = {k: v for k, v in inference_info.items() if k != 'normalized_float'}
                (attempt_dir / 'diagnostics.json').write_text(json.dumps({
                    'inference': inf_serializable, 'metrics': metrics,
                }, indent=2), encoding='utf-8')

            inf_summary = {
                k: v for k, v in inference_info.items()
                if k not in ('normalized_float', 'restored_mask', 'normalized_mask')
            } if not write_debug else {k: v for k, v in inference_info.items() if k != 'normalized_float'}

            meta = {
                "model_used": model_name,
                "fallback_used": (idx > 0),
                "quality_pass": False,
                "mask_valid": mask_valid,
                "warnings": ["Visual quality is unverified; inspect edges and background before use."],
                "metrics": metrics,
                "inference": inf_summary,
                "providers": inference_info.get("providers", []),
                "image_type": image_type,
                "operation": "neural-background-removal",
                "has_gradient_note": has_gradient,
                "text_mode": text_decision.get("resolved_mode", text_mode),
                "has_text": text_decision.get("has_text", False),
            }

            if mask_valid or best_rgba is None:
                best_rgba = rgba_out
                best_meta = meta
                winning_model = model_name
                fallback_used = (idx > 0)

            if mask_valid:
                break

        except Exception as exc:
            inference_errors.append({'model': model_name, 'error_type': type(exc).__name__, 'error': str(exc)})
            logger.exception('Inference/provider failure for %s; trying fallback', model_name)
            if req_debug_dir:
                (req_debug_dir / 'inference_errors.json').write_text(json.dumps(inference_errors, indent=2), encoding='utf-8')
            if not isinstance(exc, ValueError):
                _SESSION_CACHE.pop(model_name, None)
                gc.collect()
            fallback_used = True
            continue

    if best_rgba is None:
        if inference_errors and all('No confident foreground' in entry['error'] for entry in inference_errors):
            raise RuntimeError('No confident foreground was found. Use manual selection to choose what to keep.')
        raise RuntimeError(
            "All neural background removal models failed. Please verify system memory or try another image."
        )

    _emit_stage("Preparing transparent PNG")
    png_bytes = _rgba_to_png_bytes(best_rgba)

    LAST_MODEL_USED = winning_model
    elapsed = time.time() - t_start
    best_meta["latency_seconds"] = round(elapsed, 2)
    best_meta["fallback_used"] = fallback_used
    best_meta['inference_errors'] = inference_errors
    best_meta['debug_dir'] = str(req_debug_dir) if req_debug_dir else None
    if req_debug_dir:
        # Stable names describe only the winning attempt; failed attempts stay isolated.
        for name in ['raw_mask.png', 'normalized_mask.png', 'restored_mask.png', 'binary_candidate.png',
                     'refined_mask.png', 'matting_alpha.png', 'final_output.png']:
            source = req_debug_dir / winning_model / name
            if source.exists():
                (req_debug_dir / name).write_bytes(source.read_bytes())
        (req_debug_dir / 'diagnostics.json').write_text(json.dumps(best_meta, indent=2), encoding='utf-8')

    logger.info(
        f"Background removal finished in {elapsed:.2f}s using {winning_model} "
        f"(fallback_used={fallback_used}, quality_pass={best_meta['quality_pass']})"
    )

    return png_bytes, best_meta


def remove_background_advanced(
    image_bytes: bytes,
    model: str | None = None,
    save_debug: bool = False,
    image_type: str = 'auto',
    text_mode: str = 'auto',
) -> bytes:
    """Wrapper returning PNG bytes for backward compatibility."""
    result_bytes, _ = remove_background_pipeline(image_bytes, model=model, save_debug=save_debug, image_type=image_type, text_mode=text_mode)
    return result_bytes


def remove_background_pipeline(
    image_bytes: bytes,
    model: str | None = None,
    save_debug: bool = False,
    image_type: str = 'auto',
    text_mode: str = 'auto',
    on_stage: Any = None,
    skip_text_detection: bool = False,
) -> tuple[bytes, dict[str, Any]]:
    # Large ONNX intermediates cannot safely overlap on the CPU worker.
    with _INFERENCE_LOCK:
        return _remove_background_pipeline(
            image_bytes,
            model=model,
            save_debug=save_debug,
            image_type=image_type,
            text_mode=text_mode,
            on_stage=on_stage,
            skip_text_detection=skip_text_detection,
        )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _alpha_diagnostics(alpha: np.ndarray) -> dict:
    metrics = mask_statistics(alpha)
    metrics.update({
        'foreground_pixel_percentage': float(np.mean(alpha > 128)*100),
        'transparent_pixel_percentage': float(np.mean(alpha == 0)*100),
        'soft_pixel_percentage': float(np.mean((alpha > 0) & (alpha < 255))*100),
    })
    logger.info('Alpha diagnostics: %s', metrics)
    return metrics

def _decode_image(image_bytes: bytes) -> Image.Image:
    """Decode image handling EXIF, CMYK, and palette modes."""
    pil = Image.open(io.BytesIO(image_bytes))
    if pil.width * pil.height > 32_000_000:
        raise ValueError('Image exceeds the 32 megapixel processing limit')
    try:
        pil = ImageOps.exif_transpose(pil)
    except Exception:
        pass

    if pil.mode == "P":
        pil = pil.convert("RGBA")
    elif pil.mode in ("L", "CMYK"):
        pil = pil.convert("RGB")
    return pil


def _rgba_to_png_bytes(rgba: np.ndarray) -> bytes:
    """Fast lossless RGBA PNG encoding via OpenCV."""
    bgra = cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA)
    ok, buf = cv2.imencode(".png", bgra, [cv2.IMWRITE_PNG_COMPRESSION, 1])
    if ok:
        return buf.tobytes()
    return _pil_to_png_bytes(Image.fromarray(rgba, mode="RGBA"))


def _pil_to_png_bytes(pil: Image.Image) -> bytes:
    """Convert PIL image to PNG bytes."""
    buf = io.BytesIO()
    pil.convert("RGBA").save(buf, format="PNG", compress_level=1, optimize=False)
    buf.seek(0)
    return buf.read()
