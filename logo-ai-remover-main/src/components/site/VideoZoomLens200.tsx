"use client";

import React, { useEffect, useRef } from "react";
import { Crosshair, Search, X } from "lucide-react";

export type VideoZoomLens200Props = {
  beforeVideoRef: React.RefObject<HTMLVideoElement | null>;
  afterVideoRef: React.RefObject<HTMLVideoElement | null>;
  /** Fallback still preview (used while video export is still running). */
  afterImageUrl?: string | null;
  focusPoint: { x: number; y: number };
  zoomFactor: 4 | 8;
  onChangeZoom: (next: 4 | 8) => void;
  onResetCorner: () => void;
  onClose: () => void;
  beforeLabel?: string;
  afterLabel?: string;
};

/**
 * Crisp 200x200px live video magnifier lens (8x / 4x) comparing the Original
 * frame (left half) and Processed frame (right half) around any hovered point.
 */
export function VideoZoomLens200({
  beforeVideoRef,
  afterVideoRef,
  afterImageUrl = null,
  focusPoint,
  zoomFactor,
  onChangeZoom,
  onResetCorner,
  onClose,
  beforeLabel = "Original",
  afterLabel = "Processed",
}: VideoZoomLens200Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!afterImageUrl) {
      previewImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = afterImageUrl;
    img.onload = () => {
      previewImgRef.current = img;
    };
  }, [afterImageUrl]);

  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      const v1 = beforeVideoRef.current;
      const v2 = afterVideoRef.current;
      const ctx = canvas?.getContext("2d");

      if (canvas && ctx && v1 && v1.videoWidth > 0 && v1.videoHeight > 0 && v1.readyState >= 2) {
        const vw = v1.videoWidth;
        const vh = v1.videoHeight;
        // Crop window sized cleanly so an entire corner mark or fine detail fills 200px at 8x/4x
        const minDim = Math.min(vw, vh);
        const span = Math.max(28, Math.round(minDim / (zoomFactor === 8 ? 11 : 6)));
        const cx = Math.max(span / 2, Math.min(vw - span / 2, focusPoint.x * vw));
        const cy = Math.max(span / 2, Math.min(vh - span / 2, focusPoint.y * vh));
        const sx = Math.round(cx - span / 2);
        const sy = Math.round(cy - span / 2);

        ctx.clearRect(0, 0, 200, 200);
        ctx.imageSmoothingEnabled = false;

        // Left 100px = Original crop
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 100, 200);
        ctx.clip();
        ctx.drawImage(v1, sx, sy, span, span, 0, 0, 200, 200);
        ctx.restore();

        // Right 100px = Processed video (when available) or live preview frame
        ctx.save();
        ctx.beginPath();
        ctx.rect(100, 0, 100, 200);
        ctx.clip();
        if (
          previewImgRef.current &&
          previewImgRef.current.complete &&
          previewImgRef.current.naturalWidth > 0
        ) {
          const pw = previewImgRef.current.naturalWidth;
          const ph = previewImgRef.current.naturalHeight;
          const px = Math.round((sx / vw) * pw);
          const py = Math.round((sy / vh) * ph);
          const pSpanX = Math.max(16, Math.round((span / vw) * pw));
          const pSpanY = Math.max(16, Math.round((span / vh) * ph));
          ctx.drawImage(previewImgRef.current, px, py, pSpanX, pSpanY, 0, 0, 200, 200);
        } else if (v2 && v2.videoWidth > 0 && v2.readyState >= 2) {
          ctx.drawImage(v2, sx, sy, span, span, 0, 0, 200, 200);
        } else {
          ctx.drawImage(v1, sx, sy, span, span, 0, 0, 200, 200);
        }
        ctx.restore();

        // Center divider line
        ctx.fillStyle = "#d0f471";
        ctx.fillRect(99, 0, 2, 200);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [beforeVideoRef, afterVideoRef, focusPoint, zoomFactor]);

  return (
    <div
      className="rounded-xl border-[2.5px] border-[#0b0f0d] bg-white p-2.5 shadow-[5px_5px_0px_#0b0f0d] text-[#0b0f0d]"
      data-testid="video-zoom-lens-200"
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-black">
        <span className="inline-flex items-center gap-1.5">
          <Search className="size-3.5 text-[#0b0f0d]" />
          <span>{zoomFactor}x • 200px Lens</span>
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onResetCorner}
            className="inline-flex items-center gap-1 rounded border border-[#0b0f0d] bg-[#f7f5ee] hover:bg-[#ffe500] px-1.5 py-0.5 text-[10px] font-bold cursor-pointer"
            title="Lock 200px lens onto watermark corner"
          >
            <Crosshair className="size-2.5" />
            <span>Corner</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeZoom(zoomFactor === 8 ? 4 : 8)}
            className="rounded border border-[#0b0f0d] bg-[#d0f471] hover:bg-[#ffe500] px-1.5 py-0.5 text-[10px] font-mono font-black cursor-pointer"
            title="Switch between 8x and 4x magnification"
          >
            {zoomFactor}x
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#0b0f0d]/25 bg-[#f7f5ee] hover:bg-[#ffdad6] p-0.5 cursor-pointer"
            title="Close 200px lens"
            aria-label="Close lens"
          >
            <X className="size-3" />
          </button>
        </div>
      </div>

      <div className="relative mx-auto w-[200px] h-[200px] overflow-hidden rounded-lg border-2 border-[#0b0f0d] bg-[#0b0f0d]">
        <canvas ref={canvasRef} width={200} height={200} className="block w-[200px] h-[200px]" />
        <span className="pointer-events-none absolute left-1.5 top-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono font-bold text-white border border-white/20">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-1.5 top-1.5 rounded bg-[#d0f471] px-1.5 py-0.5 text-[9px] font-mono font-black text-[#0b0f0d] border border-[#0b0f0d]">
          {afterLabel}
        </span>
        <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono text-[#d0f471] whitespace-nowrap">
          {Math.round(focusPoint.x * 100)}%, {Math.round(focusPoint.y * 100)}%
        </span>
      </div>

      <p className="mt-1.5 text-center text-[10px] font-semibold text-[#3f4a45]">
        Hover or tap anywhere on video to inspect
      </p>
    </div>
  );
}
