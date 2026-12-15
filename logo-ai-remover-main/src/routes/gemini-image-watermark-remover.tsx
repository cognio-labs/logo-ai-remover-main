"use client";

import { ShareToolBlock } from "@/components/site/ShareToolBlock";
import { emitToolEvent } from "@/lib/tool-events";
import { saveMediaBlob } from "@/lib/historyDb";
import { useUserStore } from "@/lib/userStore";

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback, useId } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Sparkles,
  Upload,
  Download,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sliders,
  Eye,
  RefreshCw,
  Layers,
  ChevronLeft,
  ChevronRight,
  FileImage,
  Lock,
  Zap,
  Image as ImageIcon,
  Check,
  HelpCircle,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  FileCheck2,
  AlertCircle,
  Minimize2,
} from "lucide-react";
import { toast } from "sonner";
import type { DetectionDiagnosticStatus } from "@/lib/geminiPrecisionEngine";
import {
  COMPRESS_PRESET_LABELS,
  IMAGE_FORMAT_LABELS,
  compressCanvasImage,
  formatFileSize,
  formatSavingsPercent,
  urlToCanvas,
  type CompressPreset,
  type ImageCompressFormat,
} from "@/lib/mediaCompression";
import { HowItWorksGuide } from "@/components/site/HowItWorksGuide";
import { howItWorksGuides } from "@/data/howItWorksGuides";
import { PulsingLoader } from "@/components/site/PulsingLoader";

const ParticleGlobeLoader = dynamic(() => import("@/components/site/ParticleGlobeLoader"), {
  ssr: false,
  loading: () => (
    <PulsingLoader progress={12} label="Initializing 3D view" sublabel="3D particle restoration" />
  ),
});

export const Route = createFileRoute("/gemini-image-watermark-remover")({
  head: () => ({
    meta: [
      { title: "Gemini Watermark Remover — Remove Gemini Sparkle from Images Free | Bellix" },
      {
        name: "description",
        content:
          "Remove the Gemini sparkle watermark from AI images free. Private in-browser cleanup, batch support, no sign-up, and your original resolution is preserved. Compare before and after.",
      },
      {
        name: "keywords",
        content:
          "gemini watermark remover, remove gemini watermark, gemini sparkle remover, remove gemini logo from image, ai image watermark remover, nano banana watermark remover, remove watermark from gemini image free",
      },
      { rel: "canonical", href: "https://www.bellix.us/image" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.bellix.us/image" },
      {
        property: "og:title",
        content: "Gemini Watermark Remover — Remove Gemini Sparkle from Images Free",
      },
      {
        property: "og:description",
        content:
          "Remove the Gemini sparkle watermark from AI images free. Private in-browser cleanup, batch support, no sign-up, and your original resolution is preserved. Compare before and after.",
      },
      { property: "og:image", content: "https://www.bellix.us/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "Gemini Watermark Remover — Remove Gemini Sparkle from Images Free",
      },
      {
        name: "twitter:description",
        content:
          "Remove the Gemini sparkle watermark from AI images free. Private in-browser cleanup, batch support, no sign-up, and your original resolution is preserved. Compare before and after.",
      },
      { name: "twitter:image", content: "https://www.bellix.us/og-image.jpg" },
    ],
  }),
  component: GeminiImageWatermarkRemoverPage,
});

/* ==========================================================================
   INPAINTING & CORNER GEOMETRY CORE
   ========================================================================== */

interface CornerRect {
  x: number;
  y: number;
  w: number;
  h: number;
  g: number;
}

function calcRect(W: number, H: number, boxPct: number, offsetPct: number): CornerRect {
  const S = Math.min(W, H);
  const boxSize = Math.max(12, Math.round((S * boxPct) / 100));
  const isLandscape = W >= H;
  const cx = W - (offsetPct / 100) * (isLandscape ? S : W);
  const cy = H - (offsetPct / 100) * (isLandscape ? S : H);
  const x = Math.max(0, Math.min(W - boxSize, Math.round(cx - boxSize / 2)));
  const y = Math.max(0, Math.min(H - boxSize, Math.round(cy - boxSize / 2)));
  return {
    x,
    y,
    w: boxSize,
    h: boxSize,
    g: Math.round((offsetPct / 100) * S),
  };
}

function generateLoupes(
  aCanvas: HTMLCanvasElement,
  bCanvas: HTMLCanvasElement,
  R: CornerRect,
): [string, string] {
  let half = Math.round(Math.max(R.w, R.h) * 0.9);
  half = Math.min(half, Math.floor(Math.min(aCanvas.width, aCanvas.height) / 2));
  const cx = R.x + R.w / 2;
  const cy = R.y + R.h / 2;
  const sx = Math.max(0, Math.min(aCanvas.width - 2 * half, Math.round(cx - half)));
  const sy = Math.max(0, Math.min(aCanvas.height - 2 * half, Math.round(cy - half)));

  const crops = [aCanvas, bCanvas].map((src) => {
    const c = document.createElement("canvas");
    c.width = 240;
    c.height = 240;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(src, sx, sy, 2 * half, 2 * half, 0, 0, 240, 240);
    }
    return c.toDataURL("image/png");
  });

  return [crops[0], crops[1]];
}

/* ==========================================================================
   PROCEDURAL SAMPLE SCENE GENERATORS (For Contact Sheet & Demos)
   ========================================================================== */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawSparkle(g: CanvasRenderingContext2D, cx: number, cy: number, R: number) {
  g.save();
  g.shadowColor = "rgba(255, 255, 255, 0.7)";
  g.shadowBlur = R * 0.3;
  g.fillStyle = "rgba(255, 255, 255, 0.95)";
  g.beginPath();
  g.moveTo(cx, cy - R);
  g.quadraticCurveTo(cx, cy, cx + R, cy);
  g.quadraticCurveTo(cx, cy, cx, cy + R);
  g.quadraticCurveTo(cx, cy, cx - R, cy);
  g.quadraticCurveTo(cx, cy, cx, cy - R);
  g.fill();
  g.restore();
}

function generateProceduralScene(kind: number, w: number, h: number, seed = 1): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return c;

  const r = rng(kind * 7919 + 11 + seed * 104729);

  if (kind === 0) {
    // Dusk Ridge
    const gr = g.createLinearGradient(0, 0, 0, h * 0.7);
    gr.addColorStop(0, "#1c2b4d");
    gr.addColorStop(0.55, "#c8627a");
    gr.addColorStop(1, "#f4b56a");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);

    g.fillStyle = "#ffe3a8";
    g.beginPath();
    g.arc(w * 0.68, h * 0.5, h * 0.07, 0, Math.PI * 2);
    g.fill();

    // Mountains
    const colors = ["#6b4a78", "#47346a", "#2b2252", "#16143a"];
    const bases = [0.54, 0.64, 0.76, 0.87];
    colors.forEach((col, idx) => {
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i <= w; i += 8) {
        const t = i / w;
        g.lineTo(
          i,
          h * bases[idx] +
            h * 0.05 * (Math.sin(t * 3 * Math.PI + r() * 5) + 0.5 * Math.sin(t * 7 + r() * 5)),
        );
      }
      g.lineTo(w, h);
      g.closePath();
      g.fillStyle = col;
      g.fill();
    });
  } else if (kind === 1) {
    // Open Water
    const sky = g.createLinearGradient(0, 0, 0, h * 0.5);
    sky.addColorStop(0, "#8fb8de");
    sky.addColorStop(1, "#f6d7b0");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h * 0.5);

    const sea = g.createLinearGradient(0, h * 0.5, 0, h);
    sea.addColorStop(0, "#3a7a96");
    sea.addColorStop(1, "#0d2c46");
    g.fillStyle = sea;
    g.fillRect(0, h * 0.5, w, h * 0.5);

    g.fillStyle = "#fff1cf";
    g.beginPath();
    g.arc(w * 0.3, h * 0.42, h * 0.05, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 2) {
    // Pine Mist
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#dfeee3");
    gr.addColorStop(1, "#7ba995");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);

    for (let k = 0; k < 5; k++) {
      g.fillStyle = `rgba(${30 - k * 4}, ${80 - k * 8}, ${62 - k * 6}, ${0.28 + k * 0.14})`;
      for (let i = -20; i < w + 20; i += 28 + k * 3) {
        const th = h * (0.16 + k * 0.04) + r() * h * 0.05;
        const by = h * (0.52 + k * 0.1);
        g.beginPath();
        g.moveTo(i, by - th);
        g.lineTo(i - 14 - k * 2, by);
        g.lineTo(i + 14 + k * 2, by);
        g.fill();
      }
    }
  } else {
    // Dune light / Warm sunset
    const gr = g.createLinearGradient(0, 0, 0, h * 0.6);
    gr.addColorStop(0, "#f9dcb8");
    gr.addColorStop(1, "#f2a08a");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);

    const duneColors = ["#e6a070", "#c77652", "#98523d"];
    duneColors.forEach((col, idx) => {
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i <= w; i += 8) {
        const t = i / w;
        g.lineTo(i, h * (0.5 + idx * 0.14) + h * 0.06 * Math.sin(t * 4 + idx));
      }
      g.lineTo(w, h);
      g.closePath();
      g.fillStyle = col;
      g.fill();
    });
  }

  // Faint camera noise
  const imgData = g.getImageData(0, 0, w, h);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (r() - 0.5) * 6;
    data[i] += n;
    data[i + 1] += n;
    data[i + 2] += n;
  }
  g.putImageData(imgData, 0, 0);

  return c;
}

interface ImageItem {
  id: string;
  name: string;
  sourceFile: File;
  canvas: HTMLCanvasElement;
  afterCanvas?: HTMLCanvasElement;
  beforeURL: string;
  afterURL?: string;
  cleanOriginalBytes?: number;
  rect?: CornerRect;
  loupe?: [string, string];
  key?: string;
  width: number;
  height: number;
  cleaned?: boolean;
  status?: DetectionDiagnosticStatus;
  diagnosticCode?: string;
  diagnosticReason?: string;
  confidence?: number;
  errorMessage?: string;
}

interface GallerySample {
  id: string;
  title: string;
  width: number;
  height: number;
  beforeURL: string;
  afterURL: string;
  loupe: [string, string];
  boxSize: number;
}

export interface RealSampleItem {
  id: string;
  title: string;
  tag: string;
  w: number;
  h: number;
  boxSize: number;
  beforeURL: string;
  afterURL: string;
  loupeBeforeURL: string;
  loupeAfterURL: string;
}

export const REAL_SAMPLES: RealSampleItem[] = [
  {
    id: "sample_1",
    title: "Alpine Lake Reflection",
    tag: "Landscape · 16:9",
    w: 960,
    h: 540,
    boxSize: 54,
    beforeURL: "/gemini-samples/sample_1_before.webp",
    afterURL: "/gemini-samples/sample_1_after.webp",
    loupeBeforeURL: "/gemini-samples/sample_1_loupe_before.webp",
    loupeAfterURL: "/gemini-samples/sample_1_loupe_after.webp",
  },
  {
    id: "sample_2",
    title: "Editorial Studio Portrait",
    tag: "Portrait · 1:1",
    w: 720,
    h: 720,
    boxSize: 72,
    beforeURL: "/gemini-samples/sample_2_before.webp",
    afterURL: "/gemini-samples/sample_2_after.webp",
    loupeBeforeURL: "/gemini-samples/sample_2_loupe_before.webp",
    loupeAfterURL: "/gemini-samples/sample_2_loupe_after.webp",
  },
  {
    id: "sample_3",
    title: "Liquid Emerald Caustic",
    tag: "Macro · 1:1",
    w: 720,
    h: 720,
    boxSize: 72,
    beforeURL: "/gemini-samples/sample_3_before.webp",
    afterURL: "/gemini-samples/sample_3_after.webp",
    loupeBeforeURL: "/gemini-samples/sample_3_loupe_before.webp",
    loupeAfterURL: "/gemini-samples/sample_3_loupe_after.webp",
  },
  {
    id: "sample_4",
    title: "Architectural Twilight Villa",
    tag: "Architecture · 16:9",
    w: 960,
    h: 540,
    boxSize: 54,
    beforeURL: "/gemini-samples/sample_4_before.webp",
    afterURL: "/gemini-samples/sample_4_after.webp",
    loupeBeforeURL: "/gemini-samples/sample_4_loupe_before.webp",
    loupeAfterURL: "/gemini-samples/sample_4_loupe_after.webp",
  },
  {
    id: "sample_5",
    title: "Astronaut Floral Cavern",
    tag: "Cinematic · 1:1",
    w: 720,
    h: 720,
    boxSize: 72,
    beforeURL: "/gemini-samples/sample_5_before.webp",
    afterURL: "/gemini-samples/sample_5_after.webp",
    loupeBeforeURL: "/gemini-samples/sample_5_loupe_before.webp",
    loupeAfterURL: "/gemini-samples/sample_5_loupe_after.webp",
  },
  {
    id: "sample_6",
    title: "Cyberpunk Neon Rain",
    tag: "Cityscape · 16:9",
    w: 960,
    h: 540,
    boxSize: 54,
    beforeURL: "/gemini-samples/sample_6_before.webp",
    afterURL: "/gemini-samples/sample_6_after.webp",
    loupeBeforeURL: "/gemini-samples/sample_6_loupe_before.webp",
    loupeAfterURL: "/gemini-samples/sample_6_loupe_after.webp",
  },
  {
    id: "sample_7",
    title: "Desert Dune Crest",
    tag: "Landscape · 4:3",
    w: 800,
    h: 600,
    boxSize: 60,
    beforeURL: "/gemini-samples/sample_7_before.webp",
    afterURL: "/gemini-samples/sample_7_after.webp",
    loupeBeforeURL: "/gemini-samples/sample_7_loupe_before.webp",
    loupeAfterURL: "/gemini-samples/sample_7_loupe_after.webp",
  },
  {
    id: "sample_8",
    title: "Pacific Ocean Swells",
    tag: "Oceanic · 3:4",
    w: 600,
    h: 800,
    boxSize: 60,
    beforeURL: "/gemini-samples/sample_8_before.webp",
    afterURL: "/gemini-samples/sample_8_after.webp",
    loupeBeforeURL: "/gemini-samples/sample_8_loupe_before.webp",
    loupeAfterURL: "/gemini-samples/sample_8_loupe_after.webp",
  },
];

export const INITIAL_GALLERY_SAMPLES: GallerySample[] = [
  {
    id: "gallery_9",
    title: "Sunglasses Pup Portrait",
    width: 1170,
    height: 1280,
    beforeURL: "/gemini-samples/gallery_9_before.webp",
    afterURL: "/gemini-samples/gallery_9_after.webp",
    loupe: [
      "/gemini-samples/gallery_9_loupe_before.webp",
      "/gemini-samples/gallery_9_loupe_after.webp",
    ],
    boxSize: 96,
  },
  {
    id: "gallery_10",
    title: "Home Run Swing",
    width: 958,
    height: 1280,
    beforeURL: "/gemini-samples/gallery_10_before.webp",
    afterURL: "/gemini-samples/gallery_10_after.webp",
    loupe: [
      "/gemini-samples/gallery_10_loupe_before.webp",
      "/gemini-samples/gallery_10_loupe_after.webp",
    ],
    boxSize: 96,
  },
  {
    id: "gallery_11",
    title: "Blue Sky Bouquet",
    width: 960,
    height: 1280,
    beforeURL: "/gemini-samples/gallery_11_before.webp",
    afterURL: "/gemini-samples/gallery_11_after.webp",
    loupe: [
      "/gemini-samples/gallery_11_loupe_before.webp",
      "/gemini-samples/gallery_11_loupe_after.webp",
    ],
    boxSize: 96,
  },
  {
    id: "gallery_12",
    title: "Monochrome Studio Portrait",
    width: 959,
    height: 1280,
    beforeURL: "/gemini-samples/gallery_12_before.webp",
    afterURL: "/gemini-samples/gallery_12_after.webp",
    loupe: [
      "/gemini-samples/gallery_12_loupe_before.webp",
      "/gemini-samples/gallery_12_loupe_after.webp",
    ],
    boxSize: 96,
  },
  {
    id: "gallery_13",
    title: "Heart-Shades Duckling",
    width: 958,
    height: 1280,
    beforeURL: "/gemini-samples/gallery_13_before.webp",
    afterURL: "/gemini-samples/gallery_13_after.webp",
    loupe: [
      "/gemini-samples/gallery_13_loupe_before.webp",
      "/gemini-samples/gallery_13_loupe_after.webp",
    ],
    boxSize: 96,
  },
  {
    id: "gallery_14",
    title: "Bokeh Neon Portrait",
    width: 958,
    height: 1280,
    beforeURL: "/gemini-samples/gallery_14_before.webp",
    afterURL: "/gemini-samples/gallery_14_after.webp",
    loupe: [
      "/gemini-samples/gallery_14_loupe_before.webp",
      "/gemini-samples/gallery_14_loupe_after.webp",
    ],
    boxSize: 96,
  },
  {
    id: "gallery_15",
    title: "Sunny Lamb Lily",
    width: 958,
    height: 1280,
    beforeURL: "/gemini-samples/gallery_15_before.webp",
    afterURL: "/gemini-samples/gallery_15_after.webp",
    loupe: [
      "/gemini-samples/gallery_15_loupe_before.webp",
      "/gemini-samples/gallery_15_loupe_after.webp",
    ],
    boxSize: 96,
  },
  {
    id: "gallery_16",
    title: "Golden Hour Black Cat",
    width: 853,
    height: 1280,
    beforeURL: "/gemini-samples/gallery_16_before.webp",
    afterURL: "/gemini-samples/gallery_16_after.webp",
    loupe: [
      "/gemini-samples/gallery_16_loupe_before.webp",
      "/gemini-samples/gallery_16_loupe_after.webp",
    ],
    boxSize: 96,
  },
];

function GallerySampleCard({ sample, index }: { sample: GallerySample; index: number }) {
  const [sliderPos, setSliderPos] = useState<number>(50);
  const isDragging = useRef<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updatePos = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const pct = Math.round((x / rect.width) * 100);
    setSliderPos(pct);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDragging.current = true;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture failures on unsupported touch drivers
    }
    updatePos(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging.current) {
      updatePos(e.clientX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDragging.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Best effort: a failure here is safe to ignore.
    }
  };

  return (
    <div className="group rounded-xl border-[2.5px] border-[#0b0f0d] bg-white p-3 sm:p-4 shadow-[5px_5px_0px_#0b0f0d] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0px_#0b0f0d] transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono font-black text-[#0b0f0d] pb-2 border-b-2 border-[#0b0f0d] mb-2.5 sm:mb-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#d0f471] border border-[#0b0f0d]" />
            Watermark removed
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#f7f5ee] border border-[#0b0f0d] font-bold">
            {sample.width}×{sample.height} px
          </span>
        </div>

        {/* Tall Portrait Before/After Interactive Slider */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative aspect-[4/3] sm:aspect-[3/4] min-h-[210px] sm:min-h-[380px] rounded-lg border-2 border-[#0b0f0d] overflow-hidden bg-black select-none cursor-ew-resize touch-none"
        >
          {/* Clean sample (After) */}
          <img
            src={sample.afterURL}
            alt="Clean sample"
            width={sample.width}
            height={sample.height}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover pointer-events-none"
          />

          {/* Original with sparkle (Before) */}
          <div
            className="absolute inset-0 size-full overflow-hidden pointer-events-none"
            style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
          >
            <img
              src={sample.beforeURL}
              alt="Original with sparkle"
              width={sample.width}
              height={sample.height}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover pointer-events-none"
            />
          </div>

          {/* Divider line and center dragger */}
          <div
            className="absolute top-0 bottom-0 w-[2.5px] bg-[#d0f471] pointer-events-none"
            style={{ left: `${sliderPos}%` }}
          >
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-7 rounded-full bg-[#d0f471] border-2 border-[#0b0f0d] shadow-[1px_1px_0px_#0b0f0d] flex items-center justify-center text-[10px] font-black text-[#0b0f0d]">
              ↔
            </div>
          </div>

          <span className="absolute top-2.5 left-2.5 text-[10px] font-mono font-black bg-[#d0f471] text-[#0b0f0d] border border-[#0b0f0d] px-2 py-0.5 rounded pointer-events-none shadow-sm">
            Clean
          </span>
          <span className="absolute top-2.5 right-2.5 text-[10px] font-mono font-black bg-black text-white border border-white/40 px-2 py-0.5 rounded pointer-events-none shadow-sm">
            Sparkle
          </span>
        </div>

        <h3 className="text-base font-black text-[#0b0f0d] mt-3">{sample.title}</h3>
        <span className="text-xs font-mono font-semibold text-[#26302b] block mt-0.5">
          Target box {sample.boxSize} px
        </span>
      </div>

      {/* Macro Loupes Footer */}
      <div className="pt-3 mt-3 border-t-2 border-[#0b0f0d] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src={sample.loupe[0]}
            alt="Before"
            width={40}
            height={40}
            loading="lazy"
            decoding="async"
            className="size-10 rounded-md object-cover border-2 border-[#0b0f0d]"
            title="Corner with sparkle"
          />
          <img
            src={sample.loupe[1]}
            alt="After"
            width={40}
            height={40}
            loading="lazy"
            decoding="async"
            className="size-10 rounded-md object-cover border-2 border-[#0b0f0d]"
            title="Corner restored"
          />
        </div>
        <span className="text-[10px] font-mono font-black text-[#0b0f0d] bg-[#d0f471] border border-[#0b0f0d] px-2 py-1 rounded">
          Restored
        </span>
      </div>
    </div>
  );
}

export default function GeminiImageWatermarkRemoverPage() {
  const [sizePct, setSizePct] = useState<number>(7);
  const [marginPct, setMarginPct] = useState<number>(15.6);
  const [showTargetBox, setShowTargetBox] = useState<boolean>(true);
  const [showCleanOnly, setShowCleanOnly] = useState<boolean>(false);
  const [sliderPos, setSliderPos] = useState<number>(46);
  const [items, setItems] = useState<ImageItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [gallerySamples, setGallerySamples] = useState<GallerySample[]>(INITIAL_GALLERY_SAMPLES);
  const [scanStage, setScanStage] = useState(0);
  const [scanProgress, setScanProgress] = useState(0);

  const runWithLiveScanProgress = useCallback(async <T,>(task: Promise<T>): Promise<T> => {
    const start = performance.now();
    const minShowcaseMs = 3100;
    const stages = [
      { at: 18, labelIdx: 0 },
      { at: 40, labelIdx: 1 },
      { at: 66, labelIdx: 2 },
      { at: 84, labelIdx: 3 },
    ];
    setScanStage(0);
    setScanProgress(6);
    const timer = setInterval(() => {
      const elapsed = performance.now() - start;
      const linear = Math.min(1, elapsed / minShowcaseMs);
      const eased = Math.min(96, Math.round(6 + 90 * linear));
      setScanProgress(eased);
      const st = stages.findIndex((s) => eased < s.at);
      setScanStage(st === -1 ? 3 : st);
    }, 90);
    try {
      const done = await task;
      const remaining = Math.max(0, minShowcaseMs - (performance.now() - start));
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }
      setScanStage(4);
      setScanProgress(100);
      await new Promise((resolve) => setTimeout(resolve, 450));
      return done;
    } finally {
      clearInterval(timer);
    }
  }, []);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [loupeZoom, setLoupeZoom] = useState<"off" | "4x" | "8x">("off");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [compressFormat, setCompressFormat] = useState<ImageCompressFormat>("webp");
  const [compressPreset, setCompressPreset] = useState<CompressPreset>("balanced");
  const [isCalculatingCompression, setIsCalculatingCompression] = useState<boolean>(false);
  const [isDownloadingCompressed, setIsDownloadingCompressed] = useState<boolean>(false);
  const [compressedCache, setCompressedCache] = useState<
    Record<string, { blob: Blob; extension: string; mimeType: string; size: number }>
  >({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const inlineSliderRef = useRef<HTMLDivElement>(null);
  const fullscreenSliderRef = useRef<HTMLDivElement>(null);
  const isDraggingSlider = useRef<boolean>(false);
  const activePointerId = useRef<number | null>(null);

  const currentItem = items[currentIndex] || null;

  useEffect(() => {
    // Preload the 3D particle loader bundle on page mount so processing starts on frame 1
    void import("@/components/site/ParticleGlobeLoader");
  }, []);

  useEffect(() => {
    const updateProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  // Process a canvas item with current slider settings
  const processItem = useCallback(
    async (item: ImageItem, sPct: number, mPct: number): Promise<ImageItem> => {
      const W = item.canvas.width;
      const H = item.canvas.height;
      let R = calcRect(W, H, sPct, mPct);

      const afterCanvas = document.createElement("canvas");
      afterCanvas.width = W;
      afterCanvas.height = H;
      const g = afterCanvas.getContext("2d", { willReadFrequently: true });
      if (!g) {
        return {
          ...item,
          afterURL: item.beforeURL,
          cleaned: false,
          status: "processing-error",
          diagnosticCode: "CONTEXT_2D_UNAVAILABLE",
          diagnosticReason: "Could not initialize canvas 2D context.",
          errorMessage: "Could not initialize canvas 2D context.",
          key: `${sPct}|${mPct}`,
        };
      }

      // Draw original
      g.drawImage(item.canvas, 0, 0);

      let watermarkCleaned = false;
      let directBlob: Blob | undefined;
      let status: DetectionDiagnosticStatus = "no-watermark";
      let diagnosticCode = "NO_WATERMARK_FOUND";
      let diagnosticReason = "no-watermark-found";
      let confidence = 0;
      let errorMessage: string | undefined;

      try {
        const { cleanGeminiWatermarkPrecision } = await import("@/lib/geminiPrecisionEngine");
        const cleanResult = await cleanGeminiWatermarkPrecision(afterCanvas, {
          sourceFile: item.sourceFile,
        });
        status = cleanResult.status;
        diagnosticCode = cleanResult.diagnostic.code;
        diagnosticReason = cleanResult.diagnostic.reason;
        confidence = cleanResult.confidence;

        if (cleanResult.applied) {
          g.clearRect(0, 0, W, H);
          g.drawImage(cleanResult.canvas, 0, 0);
          watermarkCleaned = true;
          directBlob = cleanResult.processedBlob;

          if (cleanResult.box && cleanResult.box.w > 0) {
            R = {
              x: cleanResult.box.x,
              y: cleanResult.box.y,
              w: cleanResult.box.w,
              h: cleanResult.box.h,
              g: Math.round(Math.min(W, H) * (mPct / 100)),
            };
          }
        }
      } catch (err) {
        status = "processing-error";
        diagnosticCode = "PROCESSING_ERROR";
        errorMessage = err instanceof Error ? err.message : "Image processing failed.";
        diagnosticReason = errorMessage;
        console.error("[GWR-UI] Processing error:", err);
        emitToolEvent("processing_failed", "gemini-image-watermark-remover");
      }

      // Preserve exact original bytes/URL untouched whenever watermark removal did not apply!
      let afterURL = item.beforeURL;
      let cleanOriginalBytes = item.sourceFile.size;
      if (watermarkCleaned) {
        const blob =
          directBlob ??
          (await new Promise<Blob | null>((resolve) => afterCanvas.toBlob(resolve, "image/png")));
        if (!blob) {
          return {
            ...item,
            afterURL: item.beforeURL,
            afterCanvas: item.canvas,
            cleanOriginalBytes: item.sourceFile.size,
            rect: R,
            loupe: generateLoupes(item.canvas, item.canvas, R),
            key: `${sPct}|${mPct}`,
            cleaned: false,
            status: "processing-error",
            diagnosticCode: "ENCODE_FAILED",
            diagnosticReason: "Could not encode restored PNG output.",
            errorMessage: "Could not encode restored PNG output.",
          };
        }
        afterURL = URL.createObjectURL(blob);
        cleanOriginalBytes = blob.size;
        const job = useUserStore.getState().addJob({
          file_name: item.name,
          file_type: "image",
          status: "completed",
          quality: `${W} × ${H}`,
          credits_used: 0,
        });
        saveMediaBlob(job.id, blob);
        emitToolEvent("processing_completed", "gemini-image-watermark-remover");
      }

      const loupes = generateLoupes(item.canvas, watermarkCleaned ? afterCanvas : item.canvas, R);

      return {
        ...item,
        afterCanvas: watermarkCleaned ? afterCanvas : item.canvas,
        afterURL,
        cleanOriginalBytes,
        rect: R,
        loupe: loupes,
        key: `${sPct}|${mPct}`,
        cleaned: watermarkCleaned,
        status,
        diagnosticCode,
        diagnosticReason,
        confidence,
        errorMessage,
      };
    },
    [],
  );

  // Handle file uploads (multiple images of all sizes and browser-supported formats)
  const handleIncomingFiles = useCallback(
    async (fileList: FileList | File[]) => {
      setValidationError(null);
      const imageExtRe = /\.(png|jpe?g|webp|bmp|gif|avif|tiff?|svg|ico)$/i;
      const files = Array.from(fileList);
      const invalid = files.find((file) => {
        if (file.size === 0) return true;
        if (file.type && !file.type.startsWith("image/")) return true;
        if (!file.type && file.name && !imageExtRe.test(file.name)) return true;
        return false;
      });
      if (invalid) {
        const reason =
          invalid.size === 0
            ? "Selected file is empty (0 bytes)."
            : "Unsupported file format — choose an image file (PNG, JPG, WebP, BMP, GIF, AVIF, TIFF).";
        setValidationError(reason);
        toast.error(reason);
        return;
      }
      const validFiles = files;
      if (validFiles.length === 0) {
        toast.error("Please drop an image file.");
        return;
      }

      toast.info(`Importing ${validFiles.length} image(s)...`);
      const newItems: ImageItem[] = [];

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        const objUrl = URL.createObjectURL(file);
        const img = new Image();
        img.src = objUrl;

        const loaded = await new Promise<boolean>((res) => {
          img.onload = () => res(true);
          img.onerror = () => res(false);
        });
        if (!loaded || !img.naturalWidth || !img.naturalHeight) {
          URL.revokeObjectURL(objUrl);
          toast.error(`Could not decode ${file.name} — unsupported or corrupted image file.`);
          continue;
        }

        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const g = canvas.getContext("2d", { willReadFrequently: true });
        if (g) {
          g.drawImage(img, 0, 0);
        }

        const rawItem: ImageItem = {
          id: `upload_${Date.now()}_${i}`,
          name: file.name,
          sourceFile: file,
          canvas,
          beforeURL: objUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
        };

        newItems.push(rawItem);
      }

      if (!newItems.length) return;

      // 1. Immediately insert raw items into view so user sees image in viewfinder right away
      const initialIdx = items.length;
      setItems((prev) => [...prev, ...newItems]);
      setCurrentIndex(initialIdx);
      setIsProcessing(true);
      setScanStage(0);
      setScanProgress(10);

      // Run inpainting immediately without artificial delay while updating scan stage cleanly
      emitToolEvent("tool_started", "gemini-image-watermark-remover");
      const processedItems = await runWithLiveScanProgress(
        Promise.all(newItems.map((item) => processItem(item, sizePct, marginPct))),
      );

      setItems((prev) =>
        prev.map((item) => {
          const match = processedItems.find((p) => p.id === item.id);
          return match || item;
        }),
      );
      setIsProcessing(false);
      setScanProgress(0);
      const cleanedCount = processedItems.filter((p) => p.cleaned).length;
      const errItem = processedItems.find(
        (p) => p.status === "processing-error" || p.status === "unsupported-input",
      );
      const lowConfItem = processedItems.find((p) => p.status === "low-confidence");
      if (cleanedCount === processedItems.length) {
        toast.success(
          processedItems.length > 1
            ? `${processedItems.length} images cleaned automatically!`
            : "Gemini watermark removed cleanly!",
        );
      } else if (cleanedCount > 0) {
        toast.warning(
          `Cleaned ${cleanedCount} of ${processedItems.length} images. Remaining image(s) were preserved untouched.`,
        );
      } else if (errItem) {
        toast.error(
          errItem.errorMessage ||
            errItem.diagnosticReason ||
            "Image processing failed — original preserved untouched.",
        );
      } else if (lowConfItem) {
        toast.warning(
          "Possible Gemini sparkle match fell below confidence threshold — original image preserved untouched.",
        );
      } else {
        toast.warning(
          "No supported visible Gemini sparkle detected — original image preserved untouched.",
        );
      }
    },
    [items.length, processItem, sizePct, marginPct],
  );

  const runScan = useCallback(
    async (targetItem?: ImageItem) => {
      const target = targetItem || currentItem;
      const pending = target
        ? [target]
        : items.filter((item) => !item.afterURL || item.key !== `${sizePct}|${marginPct}`);
      if (!pending.length || isProcessing) return;

      setIsProcessing(true);
      setScanStage(0);
      setScanProgress(10);

      try {
        emitToolEvent("tool_started", "gemini-image-watermark-remover");
        const processedList = await runWithLiveScanProgress(
          Promise.all(pending.map((item) => processItem(item, sizePct, marginPct))),
        );

        setItems((prev) =>
          prev.map((candidate) => {
            const match = processedList.find((p) => p.id === candidate.id);
            return match || candidate;
          }),
        );
        const cleanedCount = processedList.filter((p) => p.cleaned).length;
        const errItem = processedList.find(
          (p) => p.status === "processing-error" || p.status === "unsupported-input",
        );
        const lowConfItem = processedList.find((p) => p.status === "low-confidence");
        if (cleanedCount === processedList.length) {
          toast.success(
            pending.length > 1
              ? `${pending.length} image(s) cleaned successfully!`
              : "Gemini watermark removed successfully!",
          );
        } else if (cleanedCount > 0) {
          toast.warning(
            `Cleaned ${cleanedCount} of ${processedList.length} image(s). Remaining image(s) were preserved untouched.`,
          );
        } else if (errItem) {
          toast.error(
            errItem.errorMessage ||
              errItem.diagnosticReason ||
              "Image processing failed — original preserved untouched.",
          );
        } else if (lowConfItem) {
          toast.warning(
            "Possible Gemini sparkle match fell below confidence threshold — original image preserved untouched.",
          );
        } else {
          toast.warning(
            "No supported visible Gemini sparkle detected — original image preserved untouched.",
          );
        }
      } catch (error) {
        console.error("Image processing failed:", error);
        toast.error(
          error instanceof Error ? error.message : "Image processing failed. Please try again.",
        );
      } finally {
        setIsProcessing(false);
        setScanProgress(0);
      }
    },
    [currentItem, items, isProcessing, processItem, sizePct, marginPct],
  );

  const processPendingImages = runScan;

  // Clipboard paste listener
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = e.clipboardData?.files;
      if (files && files.length > 0) {
        e.preventDefault();
        handleIncomingFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleIncomingFiles]);

  // Slider pointer & touch dragging
  const updateSliderPos = (clientX: number, targetEl?: HTMLElement | null) => {
    const el = targetEl ?? (fullscreen ? fullscreenSliderRef.current : inlineSliderRef.current);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
    setSliderPos(pct);
  };

  const stopSliderDrag = (el?: HTMLElement | null, pointerId?: number) => {
    isDraggingSlider.current = false;
    activePointerId.current = null;
    if (el && pointerId !== undefined) {
      try {
        if (el.hasPointerCapture(pointerId)) {
          el.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release errors when pointer capture was already cleared
      }
    }
  };

  const handleSliderPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if ((event.target as HTMLElement | null)?.closest(".gemini-loupe-hud")) return;
    isDraggingSlider.current = true;
    activePointerId.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Fallback gracefully if synthetic pointer capture is unsupported
    }
    updateSliderPos(event.clientX, event.currentTarget);
  };

  const handleSliderPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSlider.current) return;
    if (activePointerId.current !== null && event.pointerId !== activePointerId.current) return;
    updateSliderPos(event.clientX, event.currentTarget);
  };

  const handleSliderKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setSliderPos((prev) => Math.max(2, prev - 3));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setSliderPos((prev) => Math.min(98, prev + 3));
    } else if (event.key === "Home") {
      event.preventDefault();
      setSliderPos(2);
    } else if (event.key === "End") {
      event.preventDefault();
      setSliderPos(98);
    }
  };

  const currentCompressKey = currentItem?.afterURL
    ? `${currentItem.id}|${currentItem.key || ""}|${compressFormat}|${compressPreset}`
    : null;
  const currentCompressedEntry = currentCompressKey
    ? compressedCache[currentCompressKey]
    : undefined;

  useEffect(() => {
    if (!currentItem || !currentItem.afterURL || !currentCompressKey) {
      setIsCalculatingCompression(false);
      return;
    }
    if (compressedCache[currentCompressKey]) {
      setIsCalculatingCompression(false);
      return;
    }

    let cancelled = false;
    setIsCalculatingCompression(true);

    (async () => {
      try {
        const sourceCanvas =
          currentItem.cleaned && currentItem.afterCanvas
            ? currentItem.afterCanvas
            : currentItem.cleaned && currentItem.afterURL
              ? await urlToCanvas(currentItem.afterURL, currentItem.width, currentItem.height)
              : currentItem.canvas;
        const result = await compressCanvasImage(sourceCanvas, compressFormat, compressPreset);
        if (cancelled) return;
        setCompressedCache((prev) => ({
          ...prev,
          [currentCompressKey]: {
            blob: result.blob,
            extension: result.extension,
            mimeType: result.mimeType,
            size: result.blob.size,
          },
        }));
      } catch (err) {
        if (!cancelled) {
          console.error("[GWR-UI] Compression preview failed:", err);
        }
      } finally {
        if (!cancelled) {
          setIsCalculatingCompression(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentItem, currentCompressKey, compressFormat, compressPreset, compressedCache]);

  // Download single original/uncompressed image (preserving untouched original file bytes if detection did not apply)
  const downloadCleanImage = async (item: ImageItem, format: "png" | "jpeg" = "png") => {
    if (!item.afterURL) return;
    if (!item.cleaned) {
      const a = document.createElement("a");
      a.href = item.beforeURL;
      a.download = item.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.info(
        `Downloaded original untouched ${item.name} (${formatFileSize(item.sourceFile.size)}).`,
      );
      return;
    }
    let downloadUrl = item.afterURL;
    if (format === "jpeg") {
      const image = new Image();
      image.src = item.afterURL;
      await new Promise<void>((resolve) => {
        image.onload = () => resolve();
        image.onerror = () => resolve();
      });
      const canvas = document.createElement("canvas");
      canvas.width = item.width;
      canvas.height = item.height;
      const context = canvas.getContext("2d");
      if (context) {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, item.width, item.height);
        context.drawImage(image, 0, 0);
        const jpeg = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.98),
        );
        if (jpeg) downloadUrl = URL.createObjectURL(jpeg);
      }
    }
    const a = document.createElement("a");
    a.href = downloadUrl;
    const baseName = item.name.replace(/\.[^/.]+$/, "");
    a.download = `${baseName}_clean.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    emitToolEvent("download_requested", "gemini-image-watermark-remover");
    toast.success(
      `Downloaded ${baseName}_clean.${format} (${formatFileSize(item.cleanOriginalBytes ?? item.sourceFile.size)}).`,
    );
    if (downloadUrl !== item.afterURL) URL.revokeObjectURL(downloadUrl);
    try {
      useUserStore.getState().addJob({
        file_name: item.name,
        file_type: "image",
        status: "completed",
        quality: `${item.width}x${item.height} Clean`,
        credits_used: 0,
        file_url: item.beforeURL,
        result_url: item.afterURL,
      });
    } catch (e) {
      console.error("Failed to save to history:", e);
    }
  };

  // Download compressed image in the chosen format & quality preset
  const downloadCompressedImage = async (item: ImageItem) => {
    if (!item.afterURL) return;
    const key = `${item.id}|${item.key || ""}|${compressFormat}|${compressPreset}`;
    let entry = compressedCache[key];

    if (!entry) {
      setIsDownloadingCompressed(true);
      try {
        const sourceCanvas =
          item.cleaned && item.afterCanvas
            ? item.afterCanvas
            : item.cleaned && item.afterURL
              ? await urlToCanvas(item.afterURL, item.width, item.height)
              : item.canvas;
        const result = await compressCanvasImage(sourceCanvas, compressFormat, compressPreset);
        entry = {
          blob: result.blob,
          extension: result.extension,
          mimeType: result.mimeType,
          size: result.blob.size,
        };
        setCompressedCache((prev) => ({ ...prev, [key]: entry! }));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not compress image.");
        setIsDownloadingCompressed(false);
        return;
      } finally {
        setIsDownloadingCompressed(false);
      }
    }

    const url = URL.createObjectURL(entry.blob);
    const a = document.createElement("a");
    const baseName = item.name.replace(/\.[^/.]+$/, "");
    const suffix = item.cleaned ? "_clean_compressed" : "_compressed";
    const filename = `${baseName}${suffix}.${entry.extension}`;
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Only cleaned results count as a conversion; an untouched original is not one.
    if (item.cleaned) emitToolEvent("download_requested", "gemini-image-watermark-remover");
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);

    const origBytes = item.cleaned
      ? (item.cleanOriginalBytes ?? item.sourceFile.size)
      : item.sourceFile.size;
    const pct = formatSavingsPercent(origBytes, entry.size);
    toast.success(
      pct !== null && pct > 0
        ? `Downloaded ${filename} (${formatFileSize(entry.size)} · ${pct}% smaller).`
        : `Downloaded ${filename} (${formatFileSize(entry.size)}).`,
    );

    try {
      useUserStore.getState().addJob({
        file_name: filename,
        file_type: "image",
        status: "completed",
        quality: `${item.width}x${item.height} Compressed (${entry.extension.toUpperCase()})`,
        credits_used: 0,
        file_url: item.beforeURL,
        result_url: item.afterURL,
      });
    } catch (e) {
      console.error("Failed to save to history:", e);
    }
  };

  // Download all images (original or compressed)
  const downloadAllImages = (mode: "original" | "compressed" = "original") => {
    const ready = items.filter((item) => item.afterURL);
    if (!ready.length) return;
    ready.forEach((item, idx) => {
      setTimeout(() => {
        if (mode === "compressed") {
          void downloadCompressedImage(item);
        } else {
          void downloadCleanImage(item, "png");
        }
      }, idx * 250);
    });
    toast.success(
      mode === "compressed"
        ? `Started compressed download for ${ready.length} images.`
        : `Started original download for ${ready.length} images.`,
    );
  };

  return (
    <div className="gemini-page min-h-screen bg-[#f7f5ee] text-[#0b0f0d] font-sans pb-24">
      <div
        className="gemini-scroll-progress"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />
      {/* ── 1. HERO SECTION & SINGLE WORKSPACE CONTAINER ── */}
      <section className="relative pt-5 pb-8 sm:pt-8 sm:pb-12 px-3.5 sm:px-6 lg:px-8 bg-white text-[#0b0f0d] border-b-[3px] border-[#0b0f0d] overflow-hidden">
        <div className="relative mx-auto max-w-7xl z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-start">
            {/* Left Copy (Constant across all states — never changes or sprouts extra cards) */}
            <div className="lg:col-span-5 min-w-0 space-y-3 sm:space-y-4 lg:pt-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-4 sm:py-1.5 rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d]">
                <Sparkles className="size-3.5 sm:size-4 text-[#0b0f0d] stroke-[2.5]" />
                <span className="text-[10px] sm:text-sm font-black text-[#0b0f0d] tracking-wider uppercase font-mono">
                  ClearCorner • Gemini image cleaner
                </span>
              </div>

              <h1 className="text-[26px] sm:text-4xl lg:text-[clamp(22px,2.3vw,36px)] lg:pr-4 font-black tracking-tight text-[#0b0f0d] leading-[1.1]">
                <span className="block">Gemini Image Watermark Remover – </span>
                <span className="block">Remove Visible Gemini Logos Online</span>
              </h1>

              <p className="text-sm sm:text-base text-[#26302b] font-semibold leading-relaxed max-w-md">
                Drop in a picture, aim the box at the corner mark, and get a clean copy at the exact
                same resolution.
              </p>

              {/* 3 Value Points */}
              <div className="grid grid-cols-2 gap-2 pt-0.5 sm:pt-2 max-w-md">
                <span className="inline-flex items-center justify-center whitespace-nowrap gap-1.5 px-2.5 py-1 sm:px-3 sm:py-2 rounded-md bg-[#d0f471] border-2 border-[#0b0f0d] text-[11px] sm:text-sm font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]">
                  <CheckCircle2 className="size-3.5 sm:size-4 text-[#0b0f0d] shrink-0 stroke-[2.5]" />
                  <span>No sign-up required</span>
                </span>
                <span className="inline-flex items-center justify-center whitespace-nowrap gap-1.5 px-2.5 py-1 sm:px-3 sm:py-2 rounded-md bg-white border-2 border-[#0b0f0d] text-[11px] sm:text-sm font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]">
                  <Layers className="size-3.5 sm:size-4 text-[#0b0f0d] shrink-0 stroke-[2.5]" />
                  <span>Batch process</span>
                </span>
                <span className="inline-flex items-center justify-center whitespace-nowrap gap-1.5 px-2.5 py-1 sm:px-3 sm:py-2 rounded-md bg-[#a8e6cf] border-2 border-[#0b0f0d] text-[11px] sm:text-sm font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]">
                  <ShieldCheck className="size-3.5 sm:size-4 text-[#0b0f0d] shrink-0 stroke-[2.5]" />
                  <span>Original resolution</span>
                </span>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-2 rounded-md bg-white hover:bg-[#ffe500] border-2 border-[#0b0f0d] text-[11px] sm:text-sm font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] transition-all whitespace-nowrap"
                >
                  <span>How it works</span>
                  <ArrowRight className="size-3.5 sm:size-4 stroke-[2.5]" />
                </a>
              </div>
            </div>

            {/* Right: The SINGLE Upload, Preview, Process & Result Workspace */}
            <div className="lg:col-span-7">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) handleIncomingFiles(e.target.files);
                  e.target.value = "";
                }}
              />

              {/* STATE 1: IDLE (No image selected yet) */}
              {!currentItem && (
                <div
                  id="gemini-image-upload-card"
                  tabIndex={-1}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setIsDraggingOver(false);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(false);
                    if (e.dataTransfer.files) {
                      handleIncomingFiles(e.dataTransfer.files);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative min-h-[280px] sm:min-h-[380px] lg:min-h-[420px] rounded-xl border-[3px] border-[#0b0f0d] p-4 sm:p-8 flex flex-col items-center justify-center text-center transition-all duration-150 group cursor-pointer ${
                    isDraggingOver
                      ? "bg-[#d0f471] shadow-[9px_9px_0px_#0b0f0d] -translate-x-0.5 -translate-y-0.5"
                      : "bg-white hover:bg-[#fffef5] shadow-[6px_6px_0px_#0b0f0d] sm:shadow-[7px_7px_0px_#0b0f0d]"
                  }`}
                >
                  {/* Viewfinder brackets */}
                  <div className="absolute inset-3 sm:inset-4 pointer-events-none">
                    <div className="absolute top-0 left-0 size-4 sm:size-6 border-t-[3px] border-l-[3px] border-[#0b0f0d]" />
                    <div className="absolute top-0 right-0 size-4 sm:size-6 border-t-[3px] border-r-[3px] border-[#0b0f0d]" />
                    <div className="absolute bottom-0 left-0 size-4 sm:size-6 border-b-[3px] border-l-[3px] border-[#0b0f0d]" />
                    <div className="absolute bottom-0 right-0 size-4 sm:size-6 border-b-[3px] border-r-[3px] border-[#0b0f0d]" />
                  </div>

                  <span className="size-14 sm:size-20 rounded-xl bg-[#d0f471] border-[2.5px] border-[#0b0f0d] text-[#0b0f0d] flex items-center justify-center shadow-[4px_4px_0px_#0b0f0d] mb-3 sm:mb-5 group-hover:scale-105 transition-transform">
                    <Upload className="size-6 sm:size-9 text-[#0b0f0d] stroke-[2.4]" />
                  </span>

                  <h2 className="text-xl sm:text-3xl font-black text-[#0b0f0d] tracking-tight">
                    Drop Gemini images here
                  </h2>

                  <p className="text-xs sm:text-base text-[#26302b] font-semibold mt-1 sm:mt-2 max-w-sm leading-relaxed">
                    <kbd className="px-1.5 py-0.5 rounded bg-[#ffe500] border-2 border-[#0b0f0d] font-mono text-[11px] sm:text-xs font-black text-[#0b0f0d]">
                      Ctrl+V
                    </kbd>{" "}
                    /{" "}
                    <kbd className="px-1.5 py-0.5 rounded bg-[#ffe500] border-2 border-[#0b0f0d] font-mono text-[11px] sm:text-xs font-black text-[#0b0f0d]">
                      Cmd+V
                    </kbd>
                  </p>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="mt-3.5 sm:mt-5 px-5 py-2.5 sm:px-7 sm:py-3 rounded-lg bg-[#d0f471] hover:bg-[#ffe500] text-[#0b0f0d] font-black text-xs sm:text-base border-2 border-[#0b0f0d] shadow-[4px_4px_0px_#0b0f0d] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#0b0f0d] transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    <Upload className="size-4 text-[#0b0f0d] stroke-[2.5]" />
                    <span>Choose image</span>
                  </button>

                  <span className="mt-3.5 sm:mt-5 px-2.5 py-1 rounded bg-[#f7f5ee] border-2 border-[#0b0f0d] text-[10px] sm:text-xs font-mono font-bold text-[#0b0f0d]">
                    All image sizes &amp; dimensions supported
                  </span>

                  {validationError && (
                    <p className="mt-3 px-3 py-1.5 rounded bg-[#ff5c5c] border-2 border-[#0b0f0d] flex items-center gap-2 text-sm font-black text-white">
                      <AlertCircle className="size-4" />
                      {validationError}
                    </p>
                  )}
                </div>
              )}

              {/* STATES 2, 3, 4: UPLOADED / PROCESSING / COMPLETED IN THE SAME SINGLE CONTAINER */}
              {currentItem && (
                <div
                  role="region"
                  className="gemini-workspace overflow-hidden rounded-2xl sm:rounded-3xl border-[3px] border-[#0b0f0d] bg-white p-4 sm:p-6 text-[#0b0f0d] shadow-[7px_7px_0px_#0b0f0d] transition-all"
                  aria-label="Image cleanup workspace"
                  style={{ backgroundColor: "#FFFFFF", color: "#0b0f0d" }}
                >
                  {/* Top Bar inside the container */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#0b0f0d]/15">
                    <div className="flex items-center gap-2">
                      {isProcessing ? (
                        <span
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d0f471]/40 border border-[#0b0f0d]/25 text-xs font-mono font-bold text-[#0b0f0d] shadow-xs"
                          style={{ color: "#0b0f0d" }}
                        >
                          <span className="size-2 rounded-full bg-[#10241e] animate-ping" />
                          <span>Scanning watermark...</span>
                        </span>
                      ) : currentItem.afterURL ? (
                        currentItem.cleaned ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 border border-emerald-500/40 text-xs font-mono font-bold text-emerald-900 shadow-xs"
                            style={{ color: "#065f46" }}
                          >
                            <Check className="size-3.5 text-emerald-700" />
                            <span>Restoration complete</span>
                          </span>
                        ) : currentItem.status === "processing-error" ||
                          currentItem.status === "unsupported-input" ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 border border-red-500/40 text-xs font-mono font-bold text-red-900 shadow-xs"
                            style={{ color: "#991b1b" }}
                          >
                            <AlertCircle className="size-3.5 text-red-700" />
                            <span>
                              {currentItem.status === "unsupported-input"
                                ? "Unsupported input · Original preserved"
                                : "Processing error · Original preserved"}
                            </span>
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-500/40 text-xs font-mono font-bold text-amber-900 shadow-xs"
                            style={{ color: "#92400e" }}
                          >
                            <AlertCircle className="size-3.5 text-amber-700" />
                            <span>
                              {currentItem.status === "low-confidence"
                                ? "Low-confidence match skipped · Original preserved"
                                : "No supported sparkle detected · Original preserved"}
                            </span>
                          </span>
                        )
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f7f5ee] border border-[#0b0f0d]/20 text-xs font-mono font-bold text-[#0b0f0d] shadow-xs"
                          style={{ color: "#0b0f0d" }}
                        >
                          <FileCheck2
                            className="size-3.5 text-[#10241e]"
                            style={{ color: "#10241e" }}
                          />
                          <span>Image ready to scan</span>
                        </span>
                      )}
                    </div>

                    <div
                      className="gemini-dimensions flex items-center gap-2 text-xs font-mono font-bold"
                      style={{ color: "#26302b" }}
                    >
                      <span className="text-[#26302b]" style={{ color: "#26302b" }}>
                        {currentItem.width} × {currentItem.height} px
                      </span>
                    </div>
                  </div>

                  {/* Batch Switcher (if >1 images loaded) */}
                  {items.length > 1 && (
                    <div className="pt-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                      {items.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setCurrentIndex(idx)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                            idx === currentIndex
                              ? "border-[#0b0f0d] bg-[#d0f471] text-[#0b0f0d]"
                              : "border-[#0b0f0d]/20 bg-[#f7f5ee] text-[#26302b] hover:bg-[#e9ece4] hover:text-[#0b0f0d]"
                          }`}
                          style={{
                            backgroundColor: idx === currentIndex ? "#d0f471" : "#f7f5ee",
                            color: idx === currentIndex ? "#0b0f0d" : "#26302b",
                          }}
                        >
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: item.afterURL ? "#16a34a" : "#f59e0b" }}
                          />
                          <span className="max-w-[120px] truncate">{item.name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* STATE 2: UPLOADED (Before Scan) */}
                  {!isProcessing && !currentItem.afterURL && (
                    <div className="pt-3.5 space-y-3.5">
                      <div
                        className="relative mx-auto overflow-hidden rounded-2xl bg-white border border-[#0b0f0d]/15 flex items-center justify-center shadow-inner"
                        style={{
                          aspectRatio: `${currentItem.width} / ${currentItem.height}`,
                          width: `min(100%, calc(55vh * ${currentItem.width / currentItem.height}))`,
                        }}
                      >
                        <img
                          src={currentItem.beforeURL}
                          alt="Uploaded preview"
                          className="size-full object-contain"
                        />
                        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/85 border border-white/30 text-xs font-mono font-bold text-white shadow-lg backdrop-blur">
                          <Sparkles className="size-3.5 text-[#d0f471]" />
                          <span>Target corner detected</span>
                        </div>
                      </div>

                      {/* Compact Action Bar */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#0b0f0d]/15">
                        <button
                          type="button"
                          onClick={() => runScan(currentItem)}
                          disabled={isProcessing}
                          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#d0f471] hover:bg-[#dbff83] border border-[#0b0f0d] text-black font-extrabold text-xs sm:text-sm shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                          style={{ backgroundColor: "#d0f471", color: "#000000" }}
                        >
                          <Sparkles
                            className="size-4 text-black fill-black"
                            style={{ color: "#000000" }}
                          />
                          <span style={{ color: "#000000", fontWeight: "800" }}>
                            Remove Watermark Now
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isProcessing}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#f7f5ee] hover:bg-[#e9ece4] border border-[#0b0f0d]/25 text-[#0b0f0d] font-bold text-xs sm:text-sm hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-sm"
                          style={{ backgroundColor: "#f7f5ee", color: "#0b0f0d" }}
                        >
                          <RotateCcw
                            className="size-3.5 text-[#0b0f0d]"
                            style={{ color: "#0b0f0d" }}
                          />
                          <span style={{ color: "#0b0f0d" }}>Replace Image</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const newItems = items.filter((item) => item.id !== currentItem.id);
                            setItems(newItems);
                            if (currentIndex >= newItems.length) {
                              setCurrentIndex(Math.max(0, newItems.length - 1));
                            }
                          }}
                          className="ml-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-300 text-red-700 font-bold text-xs sm:text-sm hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-sm"
                          style={{ backgroundColor: "#fef2f2", color: "#b91c1c" }}
                        >
                          <X className="size-3.5 text-red-600" style={{ color: "#dc2626" }} />
                          <span style={{ color: "#b91c1c" }}>Remove</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STATE 3: PROCESSING (Transparent Ocean-Flow 3D Particle Animation) */}
                  {isProcessing && (
                    <div className="pt-3.5">
                      <div
                        className="gemini-scan-stage relative mx-auto flex items-center justify-center overflow-hidden rounded-2xl border border-[#0b0f0d]/15 bg-white shadow-inner"
                        style={{
                          aspectRatio: `${currentItem.width} / ${currentItem.height}`,
                          width: `min(100%, calc(55vh * ${currentItem.width / currentItem.height}))`,
                        }}
                      >
                        <ParticleGlobeLoader
                          imageUrl={currentItem.beforeURL}
                          sourceCanvas={currentItem.canvas}
                          width={currentItem.width}
                          height={currentItem.height}
                          progress={scanProgress}
                          label={
                            [
                              "Loading image",
                              "Detecting corner sparkle",
                              "Restoring clean background",
                              "Polishing details",
                              "Finalizing preview",
                            ][scanStage] || "Processing..."
                          }
                          sublabel="Ocean flow restoration"
                        />
                      </div>
                    </div>
                  )}

                  {/* STATE 4: COMPLETED (Before/After Slider + Compact CTA Actions) */}
                  {!isProcessing && currentItem.afterURL && (
                    <div className="pt-3.5 space-y-3.5">
                      <div
                        ref={inlineSliderRef}
                        className="gemini-compare relative mx-auto overflow-hidden rounded-2xl bg-white select-none shadow-inner border border-[#0b0f0d]/15 touch-none cursor-ew-resize"
                        style={{
                          aspectRatio: `${currentItem.width} / ${currentItem.height}`,
                          width: `min(100%, calc(55vh * ${currentItem.width / currentItem.height}))`,
                        }}
                        onPointerDown={handleSliderPointerDown}
                        onPointerMove={handleSliderPointerMove}
                        onPointerUp={(event) =>
                          stopSliderDrag(event.currentTarget, event.pointerId)
                        }
                        onPointerCancel={(event) =>
                          stopSliderDrag(event.currentTarget, event.pointerId)
                        }
                        onLostPointerCapture={() => stopSliderDrag()}
                      >
                        {/* After Image */}
                        <img
                          src={currentItem.afterURL}
                          alt="After: watermark removed"
                          draggable={false}
                          className="pointer-events-none absolute inset-0 size-full object-contain transition-transform duration-200"
                          style={{ transform: `scale(${zoom})` }}
                        />

                        {/* Before Image with clipPath */}
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                        >
                          <img
                            src={currentItem.beforeURL}
                            alt="Before: original with watermark"
                            draggable={false}
                            className="pointer-events-none absolute inset-0 size-full object-contain"
                            style={{ transform: `scale(${zoom})` }}
                          />
                        </div>

                        {/* Draggable Divider Line & Full-Height Touch Rail */}
                        <div
                          className="absolute inset-y-0 z-10 w-12 -translate-x-1/2 cursor-ew-resize touch-none flex justify-center"
                          style={{ left: `${sliderPos}%` }}
                        >
                          <div className="h-full w-0.5 bg-[#d0f471] shadow-[0_0_16px_#d0f471]" />
                          <button
                            type="button"
                            role="slider"
                            aria-label="Drag before and after comparison"
                            aria-valuemin={2}
                            aria-valuemax={98}
                            aria-valuenow={Math.round(sliderPos)}
                            onKeyDown={handleSliderKeyDown}
                            className="absolute left-1/2 top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 border-black bg-white text-black shadow-[0_8px_25px_rgba(0,0,0,0.6)] transition-transform duration-150 hover:scale-110 active:scale-95 touch-none"
                          >
                            <ChevronLeft className="size-4 text-black pointer-events-none" />
                            <ChevronRight className="-ml-1.5 size-4 text-black pointer-events-none" />
                          </button>
                        </div>

                        {/* Corner Badges */}
                        <span
                          className="gemini-before-badge absolute left-2.5 top-2.5 sm:left-3.5 sm:top-3.5 z-20 rounded-full bg-black/90 backdrop-blur-md border border-white/40 px-2.5 py-1 sm:px-3 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-white shadow-md select-none pointer-events-none"
                          style={{ color: "#FFFFFF", backgroundColor: "rgba(0, 0, 0, 0.9)" }}
                        >
                          Before · Original
                        </span>
                        <span
                          className="gemini-after-badge absolute right-2.5 top-2.5 sm:right-3.5 sm:top-3.5 z-20 rounded-full bg-[#d0f471] px-2.5 py-1 sm:px-3 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-black shadow-md select-none pointer-events-none"
                          style={{
                            color: "#000000",
                            backgroundColor: currentItem.cleaned ? "#d0f471" : "#fde68a",
                          }}
                        >
                          {currentItem.cleaned ? "After · Result" : "After · Original Preserved"}
                        </span>

                        {/* Interactive 4x / 8x Zoom Loupe HUD */}
                        {loupeZoom !== "off" && currentItem.loupe && (
                          <div
                            onPointerDown={(event) => event.stopPropagation()}
                            className="gemini-loupe-hud absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-30 w-48 sm:w-72 rounded-2xl border-2 border-[#d0f471] bg-black/95 p-2.5 sm:p-3 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 select-none"
                          >
                            <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-800">
                              <div className="flex items-center gap-1.5">
                                <Sparkles className="size-3.5 text-[#d0f471]" />
                                <span className="text-xs font-mono font-bold text-[#d0f471] tracking-wide uppercase">
                                  {loupeZoom} Corner Loupe
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setLoupeZoom(loupeZoom === "4x" ? "8x" : "4x")}
                                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] font-mono font-bold text-white border border-zinc-700 cursor-pointer"
                                >
                                  {loupeZoom === "4x" ? "8x" : "4x"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setLoupeZoom("off")}
                                  className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                                  title="Close loupe"
                                >
                                  <X className="size-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Split high-mag corner preview */}
                            <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950">
                              {/* Clean Result */}
                              <img
                                src={currentItem.loupe[1]}
                                alt="After high-magnification"
                                className="absolute inset-0 size-full object-cover"
                                style={{
                                  transform: `scale(${loupeZoom === "8x" ? 2.2 : 1.35})`,
                                  transformOrigin: "center center",
                                  imageRendering: "pixelated",
                                }}
                              />
                              {/* Before Original with split */}
                              <div
                                className="absolute inset-0 pointer-events-none"
                                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                              >
                                <img
                                  src={currentItem.loupe[0]}
                                  alt="Before original watermark"
                                  className="absolute inset-0 size-full object-cover"
                                  style={{
                                    transform: `scale(${loupeZoom === "8x" ? 2.2 : 1.35})`,
                                    transformOrigin: "center center",
                                    imageRendering: "pixelated",
                                  }}
                                />
                              </div>
                              {/* Divider */}
                              <div
                                className="absolute inset-y-0 w-0.5 bg-[#d0f471] shadow-[0_0_8px_#d0f471]"
                                style={{ left: `${sliderPos}%` }}
                              />
                              {/* Badges */}
                              <span className="absolute left-2 top-2 rounded bg-black/85 px-1.5 py-0.5 text-[9px] font-mono font-bold text-white border border-white/20 select-none">
                                Before
                              </span>
                              <span className="absolute right-2 top-2 rounded bg-[#d0f471] px-1.5 py-0.5 text-[9px] font-mono font-bold text-black shadow-xs select-none">
                                After (0% Shadow)
                              </span>
                            </div>

                            <div className="mt-2 text-center text-[10px] font-mono text-zinc-400">
                              {currentItem.cleaned ? (
                                <>
                                  <span className="text-emerald-400 font-semibold">
                                    ✓ Zero star outline
                                  </span>{" "}
                                  • 100% clean background
                                </>
                              ) : (
                                <span className="text-amber-300 font-semibold">
                                  Original image preserved untouched (
                                  {currentItem.diagnosticCode || "NO_WATERMARK"})
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Slider Toolbar (Zoom Out, %, Zoom In, Reset, 4x/8x Loupe, Fullscreen) */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            className="inline-flex items-center justify-center size-8 rounded-lg border border-[#0b0f0d]/25 bg-[#f7f5ee] hover:bg-[#e9ece4] text-[#0b0f0d] transition-all cursor-pointer shadow-sm"
                            onClick={() => setZoom((value) => Math.max(1, value - 0.1))}
                            aria-label="Zoom out"
                            title="Zoom out"
                            style={{ backgroundColor: "#f7f5ee", color: "#0b0f0d" }}
                          >
                            <ZoomOut
                              className="size-3.5 text-[#0b0f0d]"
                              style={{ color: "#0b0f0d" }}
                            />
                          </button>
                          <span
                            className="gemini-zoom-text min-w-12 text-center text-xs font-mono font-bold text-[#0b0f0d]"
                            style={{ color: "#0b0f0d" }}
                          >
                            {Math.round(zoom * 100)}%
                          </span>
                          <button
                            type="button"
                            className="inline-flex items-center justify-center size-8 rounded-lg border border-[#0b0f0d]/25 bg-[#f7f5ee] hover:bg-[#e9ece4] text-[#0b0f0d] transition-all cursor-pointer shadow-sm"
                            onClick={() => setZoom((value) => Math.min(2.5, value + 0.1))}
                            aria-label="Zoom in"
                            title="Zoom in"
                            style={{ backgroundColor: "#f7f5ee", color: "#0b0f0d" }}
                          >
                            <ZoomIn
                              className="size-3.5 text-[#0b0f0d]"
                              style={{ color: "#0b0f0d" }}
                            />
                          </button>
                          <button
                            type="button"
                            className="inline-flex items-center justify-center size-8 rounded-lg border border-[#0b0f0d]/25 bg-[#f7f5ee] hover:bg-[#e9ece4] text-[#0b0f0d] transition-all cursor-pointer shadow-sm"
                            onClick={() => {
                              setZoom(1);
                              setSliderPos(50);
                            }}
                            aria-label="Reset comparison"
                            title="Reset comparison & zoom"
                            style={{ backgroundColor: "#f7f5ee", color: "#0b0f0d" }}
                          >
                            <RotateCcw
                              className="size-3.5 text-[#0b0f0d]"
                              style={{ color: "#0b0f0d" }}
                            />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0b0f0d]/25 bg-[#f7f5ee] hover:bg-[#e9ece4] text-[#0b0f0d] text-xs font-bold transition-all cursor-pointer shadow-sm"
                          onClick={() => setFullscreen(true)}
                          style={{ backgroundColor: "#f7f5ee", color: "#0b0f0d" }}
                        >
                          <Maximize2
                            className="size-3.5 text-[#0b0f0d]"
                            style={{ color: "#0b0f0d" }}
                          />
                          <span style={{ color: "#0b0f0d" }}>Fullscreen</span>
                        </button>
                      </div>

                      {/* Export & Compress Controls + Original / Compressed CTA Row */}
                      {(() => {
                        const originalOutputBytes = currentItem.cleaned
                          ? (currentItem.cleanOriginalBytes ?? currentItem.sourceFile.size)
                          : currentItem.sourceFile.size;
                        const savingsPct = currentCompressedEntry
                          ? formatSavingsPercent(originalOutputBytes, currentCompressedEntry.size)
                          : null;
                        const readyCount = items.filter((item) => item.afterURL).length;

                        return (
                          <div className="pt-2 border-t border-[#0b0f0d]/15 space-y-2.5">
                            {/* File size comparison + format & quality presets */}
                            <div
                              className="rounded-xl border border-[#0b0f0d]/20 bg-[#f7f5ee] p-3 space-y-2.5"
                              style={{ backgroundColor: "#f7f5ee", color: "#0b0f0d" }}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                  className="text-[11px] font-mono font-black uppercase tracking-wider text-[#0b0f0d]"
                                  style={{ color: "#0b0f0d" }}
                                >
                                  Export &amp; Compress
                                </span>

                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs font-mono font-bold">
                                  <span
                                    className="px-2 py-0.5 rounded-md bg-white border border-[#0b0f0d]/25 text-[#0b0f0d]"
                                    style={{ backgroundColor: "#ffffff", color: "#0b0f0d" }}
                                  >
                                    Original: {formatFileSize(originalOutputBytes)}
                                  </span>
                                  <span aria-hidden="true" style={{ color: "#26302b" }}>
                                    →
                                  </span>
                                  <span
                                    className="px-2 py-0.5 rounded-md border border-[#0b0f0d]/30 font-black"
                                    style={{
                                      backgroundColor:
                                        isCalculatingCompression || !currentCompressedEntry
                                          ? "#ffffff"
                                          : currentCompressedEntry.size < originalOutputBytes
                                            ? "#d0f471"
                                            : "#ffe500",
                                      color: "#0b0f0d",
                                    }}
                                  >
                                    {isCalculatingCompression || !currentCompressedEntry
                                      ? "Compressed: calculating..."
                                      : `Compressed (${currentCompressedEntry.extension.toUpperCase()}): ${formatFileSize(currentCompressedEntry.size)}${
                                          savingsPct !== null && savingsPct > 0
                                            ? ` · -${savingsPct}%`
                                            : savingsPct !== null && savingsPct < 0
                                              ? ` · +${Math.abs(savingsPct)}%`
                                              : ""
                                        }`}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#0b0f0d]/10">
                                {/* Format selector */}
                                <div
                                  className="flex items-center gap-1 flex-wrap"
                                  role="group"
                                  aria-label="Compressed file format"
                                >
                                  <span
                                    className="text-[11px] font-mono font-bold mr-1"
                                    style={{ color: "#26302b" }}
                                  >
                                    Format:
                                  </span>
                                  {(["webp", "jpeg", "png"] as ImageCompressFormat[]).map((fmt) => {
                                    const active = compressFormat === fmt;
                                    return (
                                      <button
                                        key={fmt}
                                        type="button"
                                        onClick={() => setCompressFormat(fmt)}
                                        aria-pressed={active}
                                        className="px-2.5 py-1 rounded-lg border text-[11px] font-extrabold transition-all cursor-pointer"
                                        style={{
                                          backgroundColor: active ? "#d0f471" : "#ffffff",
                                          color: "#0b0f0d",
                                          borderColor: active
                                            ? "#0b0f0d"
                                            : "rgba(11, 15, 13, 0.25)",
                                          boxShadow: active ? "2px 2px 0px #0b0f0d" : "none",
                                        }}
                                      >
                                        {IMAGE_FORMAT_LABELS[fmt]}
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Quality preset selector */}
                                <div
                                  className="flex items-center gap-1 flex-wrap"
                                  role="group"
                                  aria-label="Compression quality preset"
                                >
                                  <span
                                    className="text-[11px] font-mono font-bold mr-1"
                                    style={{ color: "#26302b" }}
                                  >
                                    Quality:
                                  </span>
                                  {(["high", "balanced", "compact"] as CompressPreset[]).map(
                                    (preset) => {
                                      const active = compressPreset === preset;
                                      return (
                                        <button
                                          key={preset}
                                          type="button"
                                          onClick={() => setCompressPreset(preset)}
                                          aria-pressed={active}
                                          className="px-2.5 py-1 rounded-lg border text-[11px] font-extrabold transition-all cursor-pointer"
                                          style={{
                                            backgroundColor: active ? "#ffe500" : "#ffffff",
                                            color: "#0b0f0d",
                                            borderColor: active
                                              ? "#0b0f0d"
                                              : "rgba(11, 15, 13, 0.25)",
                                            boxShadow: active ? "2px 2px 0px #0b0f0d" : "none",
                                          }}
                                        >
                                          {COMPRESS_PRESET_LABELS[preset]}
                                        </button>
                                      );
                                    },
                                  )}
                                </div>
                              </div>

                              {currentCompressedEntry &&
                                !isCalculatingCompression &&
                                currentCompressedEntry.size >= originalOutputBytes &&
                                compressFormat === "png" && (
                                  <p
                                    className="text-[11px] font-medium"
                                    style={{ color: "#26302b" }}
                                  >
                                    This image is already smaller than an indexed PNG — pick WebP or
                                    JPEG for maximum compression.
                                  </p>
                                )}
                            </div>

                            {/* Download Buttons: Original File vs Compressed File */}
                            <div className="flex flex-wrap items-center gap-2">
                              {/* Original File Download */}
                              <button
                                type="button"
                                onClick={() => void downloadCleanImage(currentItem, "png")}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#0b0f0d] font-bold text-xs sm:text-[13px] shadow-sm transition-all cursor-pointer whitespace-nowrap"
                                style={{ backgroundColor: "#d0f471", color: "#000000" }}
                              >
                                <Download
                                  className="size-3.5 text-black shrink-0"
                                  style={{ color: "#000000" }}
                                />
                                <span style={{ color: "#000000", fontWeight: "700" }}>
                                  {currentItem.cleaned ? "Original PNG" : "Original File"}
                                </span>
                                <span
                                  className="px-1.5 py-0.5 rounded font-mono text-[10px] font-extrabold"
                                  style={{ backgroundColor: "rgba(0,0,0,0.1)", color: "#000000" }}
                                >
                                  {formatFileSize(originalOutputBytes)}
                                </span>
                              </button>

                              {/* Compressed File Download */}
                              <button
                                type="button"
                                onClick={() => void downloadCompressedImage(currentItem)}
                                disabled={isDownloadingCompressed}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#0b0f0d] font-bold text-xs sm:text-[13px] shadow-sm transition-all cursor-pointer whitespace-nowrap disabled:opacity-60"
                                style={{ backgroundColor: "#ffe500", color: "#000000" }}
                              >
                                <Minimize2
                                  className="size-3.5 text-black shrink-0"
                                  style={{ color: "#000000" }}
                                />
                                <span style={{ color: "#000000", fontWeight: "700" }}>
                                  {isDownloadingCompressed
                                    ? "Compressing..."
                                    : isCalculatingCompression
                                      ? `Compressed (${IMAGE_FORMAT_LABELS[compressFormat]})`
                                      : "Compressed"}
                                </span>
                                {currentCompressedEntry && !isCalculatingCompression && (
                                  <span
                                    className="px-1.5 py-0.5 rounded font-mono text-[10px] font-extrabold"
                                    style={{ backgroundColor: "rgba(0,0,0,0.1)", color: "#000000" }}
                                  >
                                    {formatFileSize(currentCompressedEntry.size)}
                                  </span>
                                )}
                              </button>

                              {/* Replace Image */}
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#f7f5ee] hover:bg-[#e9ece4] border border-[#0b0f0d]/25 text-[#0b0f0d] text-xs sm:text-[13px] font-bold transition-all cursor-pointer shadow-sm whitespace-nowrap"
                                style={{ backgroundColor: "#f7f5ee", color: "#0b0f0d" }}
                              >
                                <RotateCcw
                                  className="size-3.5 text-[#0b0f0d]"
                                  style={{ color: "#0b0f0d" }}
                                />
                                <span style={{ color: "#0b0f0d" }}>Replace</span>
                              </button>

                              {/* Remove Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  const newItems = items.filter(
                                    (item) => item.id !== currentItem.id,
                                  );
                                  setItems(newItems);
                                  if (currentIndex >= newItems.length) {
                                    setCurrentIndex(Math.max(0, newItems.length - 1));
                                  }
                                }}
                                className="ml-auto inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-300 text-red-700 text-xs sm:text-[13px] font-bold transition-all cursor-pointer shadow-sm whitespace-nowrap"
                                style={{ backgroundColor: "#fef2f2", color: "#b91c1c" }}
                              >
                                <X className="size-3.5 text-red-600" style={{ color: "#dc2626" }} />
                                <span style={{ color: "#b91c1c" }}>Remove</span>
                              </button>
                            </div>

                            {/* Batch Download All if >1 images */}
                            {readyCount > 1 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => downloadAllImages("original")}
                                  className="w-full rounded-xl border border-[#0b0f0d]/25 bg-[#f7f5ee] hover:bg-[#e9ece4] text-[#0b0f0d] px-3.5 py-2 font-bold text-xs shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                                  style={{ backgroundColor: "#f7f5ee", color: "#0b0f0d" }}
                                >
                                  <Download
                                    className="size-3.5 text-[#0b0f0d]"
                                    style={{ color: "#0b0f0d" }}
                                  />
                                  <span>Download All Original ({readyCount})</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadAllImages("compressed")}
                                  className="w-full rounded-xl border border-[#0b0f0d]/25 bg-[#fff8cc] hover:bg-[#ffe500] text-[#0b0f0d] px-3.5 py-2 font-bold text-xs shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                                  style={{ backgroundColor: "#fff8cc", color: "#0b0f0d" }}
                                >
                                  <Minimize2
                                    className="size-3.5 text-[#0b0f0d]"
                                    style={{ color: "#0b0f0d" }}
                                  />
                                  <span>
                                    Download All Compressed ({readyCount} ·{" "}
                                    {IMAGE_FORMAT_LABELS[compressFormat]})
                                  </span>
                                </button>
                              </div>
                            )}
                            {currentItem.afterURL && (
                              <ShareToolBlock
                                path="/gemini-image-watermark-remover"
                                text="Remove the Gemini watermark from images with Bellix"
                              />
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <HowItWorksGuide guide={howItWorksGuides.en.geminiImage} />

      {fullscreen && currentItem?.afterURL && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#091712]/95 p-4 sm:p-6 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen image comparison"
        >
          <button
            type="button"
            className="absolute right-5 top-5 z-20 rounded-full bg-white/10 hover:bg-white/20 p-3 text-white transition-colors cursor-pointer"
            onClick={() => setFullscreen(false)}
            aria-label="Close fullscreen"
            style={{ color: "#FFFFFF" }}
          >
            <X className="size-6 text-white" />
          </button>
          <div className="w-full max-w-6xl">
            <div
              className="gemini-compare relative aspect-[4/5] sm:aspect-video max-h-[85vh] overflow-hidden rounded-2xl bg-black select-none shadow-2xl touch-none cursor-ew-resize"
              ref={fullscreenSliderRef}
              onPointerDown={handleSliderPointerDown}
              onPointerMove={handleSliderPointerMove}
              onPointerUp={(event) => stopSliderDrag(event.currentTarget, event.pointerId)}
              onPointerCancel={(event) => stopSliderDrag(event.currentTarget, event.pointerId)}
              onLostPointerCapture={() => stopSliderDrag()}
            >
              <img
                src={currentItem.afterURL}
                alt="After comparison fullscreen"
                draggable={false}
                className="pointer-events-none absolute inset-0 size-full object-contain"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                <img
                  src={currentItem.beforeURL}
                  alt="Before comparison fullscreen"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 size-full object-contain"
                />
              </div>
              <div
                className="absolute inset-y-0 z-10 w-12 -translate-x-1/2 cursor-ew-resize touch-none flex justify-center"
                style={{ left: `${sliderPos}%` }}
              >
                <div className="h-full w-0.5 bg-[#d0f471] shadow-[0_0_16px_#d0f471]" />
                <button
                  type="button"
                  role="slider"
                  aria-label="Drag fullscreen before and after comparison"
                  aria-valuemin={2}
                  aria-valuemax={98}
                  aria-valuenow={Math.round(sliderPos)}
                  onKeyDown={handleSliderKeyDown}
                  className="absolute left-1/2 top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 border-[#10241e] bg-white text-[#10241e] shadow-lg touch-none"
                >
                  <ChevronLeft className="size-4 text-[#10241e] pointer-events-none" />
                  <ChevronRight className="-ml-1.5 size-4 text-[#10241e] pointer-events-none" />
                </button>
              </div>
              <span
                className="gemini-before-badge absolute left-3 top-3 sm:left-4 sm:top-4 z-20 rounded-full bg-black/75 backdrop-blur-md border border-white/20 px-2.5 py-1 sm:px-3.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white shadow-md select-none pointer-events-none"
                style={{ color: "#FFFFFF", backgroundColor: "rgba(0, 0, 0, 0.75)" }}
              >
                Before · Original
              </span>
              <span
                className="gemini-after-badge absolute right-3 top-3 sm:right-4 sm:top-4 z-20 rounded-full bg-[#d0f471] px-2.5 py-1 sm:px-3.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#10241e] shadow-md select-none pointer-events-none"
                style={{ color: "#10241e", backgroundColor: "#d0f471" }}
              >
                After · Result
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. CONTACT SHEET GALLERY (8 Frames with Drag Sliders) ── */}
      <section className="py-10 sm:py-24 px-3.5 sm:px-6 lg:px-8 bg-[#f7f5ee] border-b-[3px] border-[#0b0f0d]">
        <div className="max-w-7xl mx-auto space-y-6 sm:space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-3">
            <span className="inline-block px-3 py-1 rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#0b0f0d] font-mono">
              Contact Sheet
            </span>
            <h2 className="text-2xl sm:text-5xl lg:text-6xl font-black text-[#0b0f0d] tracking-tight leading-[1.12] text-balance">
              See every watermark disappear.
            </h2>
            <p className="text-sm sm:text-lg text-[#26302b] font-medium max-w-2xl mx-auto">
              Drag the slider on any card to compare the original with the clean result.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {gallerySamples.map((sample, i) => (
              <GallerySampleCard key={sample.id} sample={sample} index={i} />
            ))}
          </div>

          <p className="text-center text-[11px] sm:text-xs font-mono font-bold text-[#26302b] max-w-2xl mx-auto">
            These frames demonstrate edge-blend inpainting on diverse scenes (gradients, mountains,
            skies, dunes). Clean results are achieved without smudging or plastic blur.
          </p>
        </div>
      </section>

      {/* ── 4. HOW IT WORKS IN 3 STEPS ── */}
      <section className="py-10 sm:py-24 px-3.5 sm:px-6 lg:px-8 bg-white border-b-[3px] border-[#0b0f0d]">
        <div className="max-w-6xl mx-auto space-y-6 sm:space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2.5 sm:space-y-3">
            <span className="inline-block px-3 py-1 rounded-md bg-[#a8e6cf] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#0b0f0d] font-mono">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-5xl font-black text-[#0b0f0d] tracking-tight leading-[1.12] text-balance">
              Three moves, no account.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <div className="rounded-xl bg-[#d0f471] p-5 sm:p-8 border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d] text-center flex flex-col justify-between">
              <div>
                <span className="size-11 sm:size-14 mx-auto rounded-lg bg-white border-2 border-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] text-[#0b0f0d] font-black text-lg sm:text-2xl flex items-center justify-center mb-3 sm:mb-5 font-mono">
                  01
                </span>
                <h3 className="text-lg sm:text-2xl font-black text-[#0b0f0d] mb-1.5 sm:mb-2">
                  Add your images
                </h3>
                <p className="text-xs sm:text-base font-semibold text-[#0b0f0d] leading-relaxed">
                  Drop one or multiple Gemini pictures. Images from the same source carry the
                  sparkle mark in the exact same bottom-right spot.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#ffe500] p-5 sm:p-8 border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d] text-center flex flex-col justify-between">
              <div>
                <span className="size-11 sm:size-14 mx-auto rounded-lg bg-white border-2 border-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] text-[#0b0f0d] font-black text-lg sm:text-2xl flex items-center justify-center mb-3 sm:mb-5 font-mono">
                  02
                </span>
                <h3 className="text-lg sm:text-2xl font-black text-[#0b0f0d] mb-1.5 sm:mb-2">
                  Aim the box
                </h3>
                <p className="text-xs sm:text-base font-semibold text-[#0b0f0d] leading-relaxed">
                  Turn on the target box outline and adjust the box size and distance sliders until
                  the dashed line squarely covers the sparkle.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#a8e6cf] p-5 sm:p-8 border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d] text-center flex flex-col justify-between">
              <div>
                <span className="size-11 sm:size-14 mx-auto rounded-lg bg-white border-2 border-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] text-[#0b0f0d] font-black text-lg sm:text-2xl flex items-center justify-center mb-3 sm:mb-5 font-mono">
                  03
                </span>
                <h3 className="text-lg sm:text-2xl font-black text-[#0b0f0d] mb-1.5 sm:mb-2">
                  Save the clean copy
                </h3>
                <p className="text-xs sm:text-base font-semibold text-[#0b0f0d] leading-relaxed">
                  Compare with the slider, inspect the zoomed loupe, and save your clean PNG at the
                  original pixel resolution.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. TRUST & ETHICAL USAGE ── */}
      <section className="py-10 sm:py-24 px-3.5 sm:px-6 lg:px-8 bg-[#f7f5ee] border-b-[3px] border-[#0b0f0d]">
        <div className="max-w-6xl mx-auto space-y-6 sm:space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2.5 sm:space-y-3">
            <span className="inline-block px-3 py-1 rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#0b0f0d] font-mono">
              Trust &amp; Guarantees
            </span>
            <h2 className="text-2xl sm:text-5xl font-black text-[#0b0f0d] tracking-tight leading-[1.12] text-balance">
              What stays on your side.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {[
              {
                icon: Lock,
                title: "Nothing is uploaded",
                desc: "Images are opened and edited in an HTML5 canvas inside this page. No external server receives your private files.",
                bg: "bg-[#d0f471]",
              },
              {
                icon: FileImage,
                title: "Same pixels out",
                desc: "A successful export keeps the source dimensions. Compare the edited corner with the original.",
                bg: "bg-[#ffe500]",
              },
              {
                icon: CheckCircle2,
                title: "No account, no stamp",
                desc: "There is no sign-in, subscription, or watermark added to your picture. Review the result before exporting.",
                bg: "bg-[#a8e6cf]",
              },
              {
                icon: ShieldCheck,
                title: "Clear about limits",
                desc: "It removes the visible corner sparkle only. Invisible provenance data such as Google SynthID is not altered.",
                bg: "bg-[#bae6fd]",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-xl bg-white p-4 sm:p-6 border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d] space-y-2 sm:space-y-3"
              >
                <span
                  className={`size-10 sm:size-12 rounded-lg ${card.bg} border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] text-[#0b0f0d] flex items-center justify-center`}
                >
                  <card.icon className="size-5 sm:size-6 stroke-[2.3]" />
                </span>
                <h3 className="text-lg sm:text-xl font-black text-[#0b0f0d]">{card.title}</h3>
                <p className="text-xs sm:text-sm text-[#26302b] font-medium leading-relaxed">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Honest Usage Note */}
          <div className="rounded-xl border-[2.5px] border-[#0b0f0d] bg-[#ffe500] p-4 sm:p-8 shadow-[5px_5px_0px_#0b0f0d] flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
            <span className="size-10 sm:size-12 rounded-lg bg-white border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] text-[#0b0f0d] flex items-center justify-center shrink-0">
              <ShieldCheck className="size-5 sm:size-6 stroke-[2.4]" />
            </span>
            <div className="space-y-1">
              <h4 className="text-sm sm:text-base font-black text-[#0b0f0d]">
                Use it on images you created or have the legal right to edit.
              </h4>
              <p className="text-xs sm:text-sm text-[#0b0f0d] font-semibold leading-relaxed">
                If a platform or client requires you to label generated media, continue to follow
                their guidelines. The media retains its provenance after visible cleanup.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. COMPREHENSIVE FAQ ACCORDION ── */}
      <section className="py-10 sm:py-24 px-3.5 sm:px-6 lg:px-8 bg-white border-b-[3px] border-[#0b0f0d]">
        <div className="max-w-4xl mx-auto space-y-6 sm:space-y-10">
          <div className="text-center space-y-2.5 sm:space-y-3">
            <span className="inline-block px-3 py-1 rounded-md bg-[#d0f471] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#0b0f0d] font-mono">
              FAQ
            </span>
            <h2 className="text-2xl sm:text-5xl font-black text-[#0b0f0d] tracking-tight leading-[1.12] text-balance">
              Questions people ask first.
            </h2>
            <p className="text-sm sm:text-lg text-[#26302b] font-medium">
              Clear answers about privacy, output resolution, and inpainting quality.
            </p>
          </div>

          <div className="divide-y-2 divide-[#0b0f0d] rounded-xl border-[2.5px] border-[#0b0f0d] bg-[#f7f5ee] px-4 sm:px-8 shadow-[6px_6px_0px_#0b0f0d]">
            {[
              {
                q: "Do my images get uploaded to a cloud server?",
                a: "No. Your image file is read by your browser, rendered on an HTML5 canvas in this tab, and cleaned entirely in your device's memory. You can confirm this by checking the Network tab in your browser's Developer Tools — zero bytes leave your machine.",
                open: true,
              },
              {
                q: "What exactly does this tool remove?",
                a: "The four-point white sparkle logo that Google Gemini places in the bottom-right corner of generated artwork and photos. It fills that square patch from the surrounding pixels with matching grain.",
              },
              {
                q: "Does it remove SynthID or invisible watermarks?",
                a: "No. SynthID and similar imperceptible cryptographic watermarks exist across the latent frequency domain of the entire image. This tool only reconstructs the visible corner pixels.",
              },
              {
                q: "How good is the restored corner quality?",
                a: "Smooth gradients, skies, out-of-focus bokeh, and solid backdrops restore seamlessly. For intricate textures or edges, tuning the Box Size and Distance from Corner sliders ensures the patch fits tightly around the mark.",
              },
              {
                q: "Which file formats are supported?",
                a: "PNG, JPEG and WebP are good starting formats. Export as PNG or JPEG.",
              },
              {
                q: "Can I clean multiple Gemini images at the same time?",
                a: "Yes! You can drop 10, 20, or 50 images at once. They share the calibrated box coordinates and you can click Download All to save every cleaned file in one batch.",
              },
            ].map((item) => (
              <details key={item.q} className="group py-5" open={item.open}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-lg font-black text-[#0b0f0d]">
                  <span>{item.q}</span>
                  <span className="size-8 rounded-md border-2 border-[#0b0f0d] bg-white text-[#0b0f0d] flex items-center justify-center text-lg font-mono font-black group-open:bg-[#d0f471] shadow-[2px_2px_0px_#0b0f0d] transition-all shrink-0">
                    +
                  </span>
                </summary>
                <p className="pt-3 text-base text-[#26302b] font-medium leading-relaxed max-w-2xl">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. FINAL CALL TO ACTION ── */}
      <section className="py-10 sm:py-24 px-3.5 sm:px-6 lg:px-8 bg-[#f7f5ee]">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-xl bg-[#ffe500] border-[3px] border-[#0b0f0d] p-5 sm:p-14 text-[#0b0f0d] text-center shadow-[6px_6px_0px_#0b0f0d] sm:shadow-[7px_7px_0px_#0b0f0d] relative overflow-hidden">
            <div className="relative z-10 max-w-2xl mx-auto space-y-3.5 sm:space-y-5">
              <span className="inline-flex items-center gap-2 px-3 py-1 sm:px-4 sm:py-1.5 rounded-md bg-white border-2 border-[#0b0f0d] text-[#0b0f0d] text-[10px] sm:text-xs font-mono font-black shadow-[2px_2px_0px_#0b0f0d]">
                <Sparkles className="size-3.5" />
                <span>CLEAN YOUR GEMINI IMAGES NOW</span>
              </span>

              <h2 className="text-2xl sm:text-5xl font-black tracking-tight text-[#0b0f0d] leading-[1.12] text-balance">
                Got an image with the corner mark?
              </h2>

              <p className="text-sm sm:text-lg text-[#0b0f0d] font-semibold leading-relaxed">
                Add it now and review the locally restored corner before exporting. No sign-up
                required.
              </p>

              <div className="pt-1 sm:pt-2 flex flex-wrap justify-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    fileInputRef.current?.click();
                  }}
                  className="px-6 py-3 sm:px-8 sm:py-4 rounded-lg bg-[#d0f471] hover:bg-white text-[#0b0f0d] text-sm sm:text-lg font-black border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0px_#0b0f0d] transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <Upload className="size-4 sm:size-5 stroke-[2.5]" />
                  <span>Add Images Free</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 text-center text-xs font-mono font-bold text-[#26302b]">
            <span>
              The image cleanup engine processes your file in the browser. Bellix is independent of
              Google.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
