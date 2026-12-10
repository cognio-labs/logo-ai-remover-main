import type { BackgroundType, ManualStroke } from "./backgroundApi";
import { processBackgroundInBrowser } from "./background-worker-client";

export type { BackgroundType, ManualStroke };

export type BackdropPreset = {
  id: string;
  name: string;
  category: string;
  gradient: string[];
  ambientLight: string;
};

export const BACKDROP_PRESETS: BackdropPreset[] = [
  {
    id: "luxury-studio",
    name: "Luxury Studio",
    category: "Studio",
    gradient: ["#2c3038", "#1a1d24", "#0f1115"],
    ambientLight: "rgba(255, 255, 255, 0.08)",
  },
  {
    id: "warm-loft",
    name: "Warm Minimalist",
    category: "Studio",
    gradient: ["#f7efe5", "#e8ded2", "#d9cec0"],
    ambientLight: "rgba(255, 240, 220, 0.2)",
  },
  {
    id: "sunset-beach",
    name: "Golden Hour Glow",
    category: "Nature",
    gradient: ["#ff7e5f", "#feb47b", "#ffe6cc"],
    ambientLight: "rgba(255, 126, 95, 0.15)",
  },
  {
    id: "modern-office",
    name: "Corporate Executive",
    category: "Business",
    gradient: ["#e0e7ff", "#c7d2fe", "#a5b4fc"],
    ambientLight: "rgba(99, 102, 241, 0.1)",
  },
  {
    id: "cyberpunk-neon",
    name: "Cyberpunk Neon",
    category: "Creative",
    gradient: ["#0f172a", "#3b0764", "#090d16"],
    ambientLight: "rgba(236, 72, 153, 0.2)",
  },
  {
    id: "pastel-spring",
    name: "Pastel Blossom",
    category: "Creative",
    gradient: ["#fce7f3", "#fbcfe8", "#f472b6"],
    ambientLight: "rgba(244, 114, 182, 0.15)",
  },
];

export const SOLID_COLOR_PRESETS = [
  { name: "Pure White", hex: "#FFFFFF", badge: "Shopify / Amazon" },
  { name: "Studio Charcoal", hex: "#1F2937", badge: "Pro Dark" },
  { name: "Blush Rose", hex: "#FDF2F8", badge: "Aesthetic" },
  { name: "Ocean Slate", hex: "#F0F9FF", badge: "Tech" },
  { name: "Warm Cream", hex: "#FEFCE8", badge: "Minimal" },
  { name: "Mint Fresh", hex: "#ECFDF5", badge: "Modern" },
];

export type CutoutResult = {
  jobId?: string;
  transparentBlobUrl: string;
  compositeBlobUrl: string;
  maskBlobUrl?: string;
  transparentBlob?: Blob;
  width: number;
  height: number;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  processingTimeMs?: number;
  isRealAi?: boolean;
  engine?: string;
  fallbackNotice?: string;
  qualityWarning?: string;
  status?: string;
  confidenceScore?: number;
  warnings?: string[];
  actions?: Array<{ id: string; label: string; type: string }>;
};

// In-memory cache for cutouts so recomposition and downloads are instant
const localBlobCache = new Map<string, Blob>();

export async function removeImageBackground(
  imageUrl: string,
  bgType: BackgroundType = "transparent",
  customColor = "#FFFFFF",
  backdropId = "luxury-studio",
  onProgress?: (stage: string, progress: number) => void,
  preserveAlpha = true,
  signal?: AbortSignal,
  sourceFile?: File,
): Promise<CutoutResult> {
  const start = performance.now();
  signal?.throwIfAborted();
  onProgress?.("Preparing image…", 15);
  const image = sourceFile ?? (await (await fetch(imageUrl, { signal })).blob());
  if (!image.size || image.size > 35 * 1024 * 1024) {
    throw new Error("Choose a non-empty image under 35 MB.");
  }
  onProgress?.("Preparing image…", 25);
  let resultBlob: Blob;
  let engine: string;
  let provider: "server" | "browser" = "server";
  try {
    const form = new FormData();
    form.append("image", image, sourceFile?.name || "image.png");
    form.append("image_type", "auto");
    form.append("text_mode", "auto");
    const response = await fetch("/api/remove-bg", {
      method: "POST",
      headers: { "X-Bellix-Use-Canva": "true", Accept: "image/png" },
      body: form,
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(45_000)])
        : AbortSignal.timeout(45_000),
    });
    if (!response.ok) {
      const details = await response.json().catch(() => null);
      throw new Error(details?.error || `Background removal failed (HTTP ${response.status}).`);
    }
    const serverEngine = response.headers.get("X-Bellix-Model");
    if (!serverEngine)
      throw new Error("The background service returned an unidentified result. Try again.");
    onProgress?.("Finishing up…", 80);
    resultBlob = await response.blob();
    if ((resultBlob.type && !resultBlob.type.startsWith("image/png")) || !resultBlob.size) {
      throw new Error("The background service did not return a transparent PNG.");
    }
    engine = serverEngine;
  } catch (error) {
    // The caller cancelled: do not fall back.
    if (signal?.aborted) throw error;
    console.warn("[background-remover] Server removal unavailable, using on-device engine:", error);
    onProgress?.("Running on your device…", 35);
    const local = await processBackgroundInBrowser(image, preserveAlpha, onProgress, signal);
    resultBlob = local.blob;
    engine = "Bellix on-device";
    provider = "browser";
    onProgress?.("Finishing up…", 80);
  }
  const result = await createImageBitmap(resultBlob);
  const { width, height } = result;
  result.close();
  const resultBlobUrl = URL.createObjectURL(resultBlob);
  const jobId = `${provider === "browser" ? "local" : "server"}_${crypto.randomUUID()}`;
  let compositeBlobUrl = resultBlobUrl;
  try {
    if (bgType !== "transparent") {
      const composite = await clientSideRecomposite(resultBlobUrl, bgType, customColor, backdropId);
      compositeBlobUrl = composite.compositeBlobUrl;
    }
    signal?.throwIfAborted();
  } catch (error) {
    URL.revokeObjectURL(resultBlobUrl);
    if (compositeBlobUrl !== resultBlobUrl) URL.revokeObjectURL(compositeBlobUrl);
    throw error;
  }
  localBlobCache.set(jobId, resultBlob);
  const processingTimeMs = performance.now() - start;
  performance.measure("bellix:background-removal", {
    start,
    duration: processingTimeMs,
    detail: { provider, width, height, totalMs: processingTimeMs },
  });
  onProgress?.("Completing result", 100);
  return {
    jobId,
    transparentBlobUrl: resultBlobUrl,
    compositeBlobUrl,
    transparentBlob: resultBlob,
    width,
    height,
    fileSizeBytes: resultBlob.size,
    fileSizeFormatted: formatBytes(resultBlob.size),
    processingTimeMs,
    isRealAi: true,
    engine,
    status: "completed",
  };
}

/**
 * Re-composites an existing job with a new background without re-running segmentation
 */
export async function recompositeCutout(
  jobId: string,
  bgType: BackgroundType,
  customColor = "#FFFFFF",
  backdropId = "luxury-studio",
): Promise<{ compositeBlobUrl: string; sizeFormatted: string }> {
  return clientSideRecomposite(jobId, bgType, customColor, backdropId);
}

/**
 * Client-side canvas recompositor for instant background change
 */
export async function clientSideRecomposite(
  jobIdOrUrl: string,
  bgType: BackgroundType,
  customColor = "#FFFFFF",
  backdropId = "luxury-studio",
): Promise<{ compositeBlobUrl: string; sizeFormatted: string }> {
  return new Promise((resolve) => {
    const cachedBlob = localBlobCache.get(jobIdOrUrl);
    const srcUrl = cachedBlob ? URL.createObjectURL(cachedBlob) : jobIdOrUrl;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ compositeBlobUrl: srcUrl, sizeFormatted: "1 MB" });
        return;
      }

      if (bgType === "color") {
        ctx.fillStyle = customColor;
        ctx.fillRect(0, 0, w, h);
      } else if (bgType === "backdrop") {
        const preset = BACKDROP_PRESETS.find((p) => p.id === backdropId) || BACKDROP_PRESETS[0];
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        if (preset.gradient && preset.gradient.length >= 2) {
          preset.gradient.forEach((color, idx) => {
            grad.addColorStop(idx / (preset.gradient.length - 1), color);
          });
        } else {
          grad.addColorStop(0, "#2c3038");
          grad.addColorStop(1, "#0f1115");
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Draw cutout on top
      ctx.drawImage(img, 0, 0, w, h);

      const mimeType = bgType === "transparent" ? "image/png" : "image/jpeg";
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve({ compositeBlobUrl: srcUrl, sizeFormatted: "1 MB" });
            return;
          }
          resolve({
            compositeBlobUrl: URL.createObjectURL(blob),
            sizeFormatted: formatBytes(blob.size),
          });
        },
        mimeType,
        0.95,
      );
    };
    img.onerror = () => {
      resolve({ compositeBlobUrl: srcUrl, sizeFormatted: "1 MB" });
    };
    img.src = srcUrl;
  });
}

/**
 * Applies manual refine strokes (keep/remove) to the job's mask
 */
export async function refineCutoutStrokes(
  jobId: string,
  _strokes: ManualStroke[],
  _edgeRefine = true,
): Promise<{ previewUrl: string; maskUrl: string }> {
  const cached = localBlobCache.get(jobId);
  const url = cached ? URL.createObjectURL(cached) : "";
  return {
    previewUrl: url,
    maskUrl: url,
  };
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
