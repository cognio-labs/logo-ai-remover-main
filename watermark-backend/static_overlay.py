"""Measure a fixed, translucent sparkle from the clip itself and subtract exactly that.

The catalog matte is only approximately right for a given export, and blurring away what it leaves
behind smudges texture. A watermark that never moves can instead be measured: across many frames the
background changes while the overlay stays put.
"""

from __future__ import annotations

import cv2
import numpy as np


def _fill(image: np.ndarray, mask: np.ndarray, radius: int) -> np.ndarray:
    ns = cv2.inpaint(image, mask, radius, cv2.INPAINT_NS).astype(np.float32)
    return 0.5 * ns + 0.5 * cv2.inpaint(image, mask, radius, cv2.INPAINT_TELEA)


def _symmetrize(alpha: np.ndarray) -> np.ndarray:
    """The sparkle is 8-fold symmetric, so anything asymmetric in the estimate is background."""
    strong = alpha > alpha.max() * 0.4
    columns, rows = np.where(strong.any(axis=0))[0], np.where(strong.any(axis=1))[0]
    cx, cy = (columns[0] + columns[-1]) / 2, (rows[0] + rows[-1]) / 2
    yy, xx = np.mgrid[: alpha.shape[0], : alpha.shape[1]]
    views = []
    for sx in (1, -1):
        for sy in (1, -1):
            for swap in (False, True):
                dx, dy = (xx - cx) * sx, (yy - cy) * sy
                if swap:
                    dx, dy = dy, dx
                views.append(cv2.remap(alpha, (cx + dx).astype(np.float32), (cy + dy).astype(np.float32), cv2.INTER_LINEAR))
    return np.median(np.stack(views), axis=0).astype(np.float32)


class StaticOverlay:
    def __init__(self, alpha: np.ndarray):
        self.alpha = alpha[:, :, None]
        gradient = np.hypot(cv2.Sobel(alpha, cv2.CV_32F, 1, 0), cv2.Sobel(alpha, cv2.CV_32F, 0, 1))
        kernel = np.ones((3, 3), np.uint8)
        # Only the thin outline ever needs repair: codec ringing around the logo's hard edge
        self.edge = cv2.dilate((gradient > gradient.max() * 0.18).astype(np.uint8), kernel)
        self.weight = cv2.GaussianBlur(self.edge.astype(np.float32), (0, 0), 0.6)[:, :, None]
        self.correction = np.zeros((*alpha.shape, 3), np.float32)

    def unblend(self, patch: np.ndarray) -> np.ndarray:
        restored = np.clip((patch.astype(np.float32) - 255.0 * self.alpha) / (1.0 - self.alpha), 0.0, 255.0)
        image = np.rint(restored).astype(np.uint8)
        ycc = cv2.cvtColor(image, cv2.COLOR_BGR2YCrCb).astype(np.float32)
        fill = cv2.cvtColor(cv2.inpaint(image, self.edge * 255, 2, cv2.INPAINT_NS), cv2.COLOR_BGR2YCrCb).astype(np.float32)
        median = cv2.medianBlur(ycc.astype(np.uint8), 3)[:, :, 0].astype(np.float32)
        target = np.dstack([0.5 * median + 0.5 * fill[:, :, 0], fill[:, :, 1], fill[:, :, 2]])
        ycc += (target - ycc) * self.weight
        return cv2.cvtColor(np.clip(np.rint(ycc), 0, 255).astype(np.uint8), cv2.COLOR_YCrCb2BGR)

    def restore(self, patch: np.ndarray) -> np.ndarray:
        clean = self.unblend(patch).astype(np.float32) - self.correction
        return np.clip(np.rint(clean), 0, 255).astype(np.uint8)


def measure_static_overlay(samples: np.ndarray, matte: np.ndarray) -> StaticOverlay | None:
    """`samples` are (N, H, W, 3) BGR crops across the clip, `matte` the detector's estimate on the same grid.

    Returns None when the measurement cannot be trusted, so the caller keeps its usual restoration.
    """
    if len(samples) < 12 or float(matte.min()) < -0.05:
        return None
    mask = cv2.dilate((matte > 0.015).astype(np.uint8), np.ones((5, 5), np.uint8))
    ring = cv2.dilate(mask, np.ones((9, 9), np.uint8)) - mask
    if not mask.any() or not ring.any():
        return None

    # Frames with a plain surrounding give the most reliable background estimate
    busy = [float(np.std(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)[ring > 0])) for f in samples]
    plain = np.argsort(busy)[: max(8, len(samples) // 2)]
    frames = samples.astype(np.float32)
    background = np.stack([_fill(f, mask * 255, 4) for f in samples])
    headroom = 255.0 - background
    difference = frames - background

    # One opacity for all channels: the logo is white. Bright pixels get little say.
    estimate = (difference * headroom).sum(axis=3) / np.maximum((headroom**2).sum(axis=3), 400.0)
    alpha = np.clip(np.median(estimate[plain], axis=0), 0.0, 0.9).astype(np.float32) * mask
    if not 0.1 < float(alpha.max()) < 0.7:
        return None
    symmetric = _symmetrize(alpha)
    symmetric[symmetric < 0.012] = 0.0

    inside = mask > 0
    agrees = lambda a, b: float(np.corrcoef(a[inside], b[inside])[0, 1])
    if not symmetric.any() or agrees(symmetric, alpha) < 0.85 or agrees(symmetric, matte) < 0.8:
        return None
    # The mark must be there throughout; fades need the per-frame path instead
    model = symmetric[None, :, :, None] * headroom
    presence = (difference * model).sum(axis=(1, 2, 3)) / np.maximum((model**2).sum(axis=(1, 2, 3)), 1e-3)
    if float(np.quantile(presence, 0.1)) < 0.6:
        return None

    overlay = StaticOverlay(symmetric)
    # Whatever is left in the same place in every frame belongs to the watermark
    residual = []
    for index in plain:
        clean = overlay.unblend(samples[index])
        residual.append(clean.astype(np.float32) - _fill(clean, overlay.edge * 255, 2))
    overlay.correction = (np.clip(np.median(np.stack(residual), axis=0), -25, 25) * overlay.edge[:, :, None]).astype(np.float32)
    return overlay
