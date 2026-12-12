/**
 * =============================================================================
 * geminiPrecisionEngine.ts — Precision Gemini Image Watermark Engine
 * =============================================================================
 * Powered by the calibrated multi-profile engine transferred from
 * `gemini-watermark-remover` (adaptive multi-candidate detection, 36-v2/48/96/
 * 20260520/outline profiles, contour repair, and multi-pass residual cleanup).
 * Processes images at their native resolution.
 * =============================================================================
 */

import { canUseWatermarkWorker, WatermarkWorkerClient } from "./gwr-engine/core/workerClient.js";
import { removeWatermarkFromImage, type WatermarkMeta } from "./gwr-engine/sdk/browser.js";
import { removeWatermarkFromImageDataSync } from "./gwr-engine/sdk/image-data.js";
import { getCachedImageWatermarkEngine, loadAllenkFdncnnRuntime } from "./gwrFdncnnRuntime";
import {
  blendAllenkDenoisedRoi,
  buildAllenkFdncnnInput,
  convertAllenkFdncnnOutputToRgba,
} from "./gwr-engine/core/allenkFdncnnDenoise.js";

async function applyOptionalBrowserFdncnnPolish(
  canvas: HTMLCanvasElement,
  box: { x: number; y: number; w: number; h: number },
  meta: WatermarkMeta | null | undefined,
): Promise<void> {
  if (typeof window === "undefined" || !box || box.w < 16 || box.h < 16) return;
  const gain = Number(meta?.alphaGain ?? 0);
  const coreAlpha = Number((meta as { coreAlpha?: number } | null | undefined)?.coreAlpha ?? 0);
  if (coreAlpha < 0.44 && gain < 1.05) return;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  try {
    const tgt = box.w <= 64 ? 104 : 200;
    const rx0 = Math.max(
      0,
      Math.min(canvas.width - tgt, Math.round(box.x + box.w * 0.5 - tgt * 0.5)),
    );
    const ry0 = Math.max(
      0,
      Math.min(canvas.height - tgt, Math.round(box.y + box.h * 0.5 - tgt * 0.5)),
    );
    if (rx0 + tgt > canvas.width || ry0 + tgt > canvas.height) return;

    const runtime = await Promise.race([
      loadAllenkFdncnnRuntime({
        id: `allenk-${tgt}`,
        modelUrl: `/gwr-engine/models/allenk-fdncnn/model_core_fp32_${tgt}.onnx`,
        inputShape: [1, 4, tgt, tgt],
        outputShape: [1, 3, tgt, tgt],
      }) as Promise<{ execute: (input: Float32Array) => Promise<Float32Array> }>,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 220)),
    ]);
    if (!runtime?.execute) return;

    const patch = ctx.getImageData(rx0, ry0, tgt, tgt);
    const sigma = Math.min(60, 22 + Math.max(0, coreAlpha) * 40);
    const inputTensor = (buildAllenkFdncnnInput as (opts: Record<string, unknown>) => Float32Array)(
      {
        imageData: patch,
        sigma,
      },
    );
    const outTensor = await runtime.execute(inputTensor);
    const denoised = (
      convertAllenkFdncnnOutputToRgba as (opts: Record<string, unknown>) => Uint8ClampedArray
    )({
      output: outTensor,
      width: tgt,
      height: tgt,
    });

    const weights = new Float32Array(tgt * tgt);
    const cx = box.x - rx0 + box.w * 0.5;
    const cy = box.y - ry0 + box.h * 0.5;
    const rad = box.w * 0.54;
    for (let y = 0; y < tgt; y++) {
      for (let x = 0; x < tgt; x++) {
        const d = Math.hypot(x - cx, y - cy);
        weights[y * tgt + x] =
          d <= rad ? Math.min(0.75, Math.max(0, (1 - (d / (rad + 1)) ** 2) * 0.78)) : 0;
      }
    }
    const blended = (
      blendAllenkDenoisedRoi as (opts: Record<string, unknown>) => Uint8ClampedArray
    )({
      originalData: patch.data,
      denoisedData: denoised,
      weights,
      width: tgt,
      height: tgt,
      protectStructure: true,
    });
    const outImg = new ImageData(new Uint8ClampedArray(blended), tgt, tgt);
    ctx.putImageData(outImg, rx0, ry0);
  } catch {
    // Non-fatal: mathematical contour & noise restoration already applied
  }
}

let imageWorker: WatermarkWorkerClient | undefined;

export type DetectionDiagnosticStatus =
  "cleaned" | "low-confidence" | "no-watermark" | "unsupported-input" | "processing-error";

export interface DetectionDiagnosticInfo {
  status: DetectionDiagnosticStatus;
  code: string;
  reason: string;
  width: number;
  height: number;
  mimeType?: string;
  fileBytes?: number;
  confidence: number;
  bestCandidateScore: number;
  threshold: number;
  stage: "validate" | "worker" | "canvas" | "backend" | "sync";
  elapsedMs: number;
  errorMessage?: string;
}

export interface CleanResult {
  imageData: ImageData;
  box: { x: number; y: number; w: number; h: number };
  applied: boolean;
  confidence: number;
  status?: DetectionDiagnosticStatus;
  diagnostic?: DetectionDiagnosticInfo;
  template?: string;
  scale?: number;
}

function logDetectionDiagnostic(diag: DetectionDiagnosticInfo): void {
  const payload = {
    status: diag.status,
    code: diag.code,
    reason: diag.reason,
    dims: `${diag.width}x${diag.height}`,
    mimeType: diag.mimeType || "unknown",
    fileBytes: diag.fileBytes ?? 0,
    confidence: Number(diag.confidence.toFixed(4)),
    bestCandidateScore: Number(diag.bestCandidateScore.toFixed(4)),
    threshold: diag.threshold,
    stage: diag.stage,
    elapsedMs: Math.round(diag.elapsedMs),
  };
  if (diag.status === "processing-error" || diag.status === "unsupported-input") {
    console.warn("[GWR-DIAG]", payload, diag.errorMessage || "");
  } else {
    console.info("[GWR-DIAG]", payload);
  }
}

function classifyMetaFailure(meta: WatermarkMeta | null | undefined): {
  status: DetectionDiagnosticStatus;
  code: string;
  reason: string;
  bestCandidateScore: number;
  threshold: number;
} {
  const diag = (
    meta as
      | {
          diagnostic?: {
            category?: string;
            code?: string;
            bestCandidateScore?: number;
            threshold?: number;
          };
        }
      | null
      | undefined
  )?.diagnostic;
  const det = meta?.detection;
  const bestScore =
    Number(diag?.bestCandidateScore ?? det?.adaptiveConfidence ?? det?.originalSpatialScore ?? 0) ||
    0;
  const threshold = Number(diag?.threshold ?? 0.34) || 0.34;
  if (
    diag?.category === "low-confidence" ||
    meta?.reason === "false-positive-reverted" ||
    bestScore >= 0.16
  ) {
    return {
      status: "low-confidence",
      code: String(diag?.code || "LOW_CONFIDENCE_DETECTION"),
      reason: "low-confidence",
      bestCandidateScore: bestScore,
      threshold,
    };
  }
  return {
    status: "no-watermark",
    code: String(diag?.code || "NO_WATERMARK_FOUND"),
    reason: String(meta?.reason || "no-watermark-found"),
    bestCandidateScore: bestScore,
    threshold,
  };
}

function createImageDataCopy(data: Uint8ClampedArray, width: number, height: number): ImageData {
  const copy = new Uint8ClampedArray(data);
  if (typeof ImageData !== "undefined") {
    return new ImageData(copy, width, height);
  }
  return { data: copy, width, height, colorSpace: "srgb" } as ImageData;
}

function mapPosition(
  pos: { x?: number; y?: number; width?: number; height?: number } | null | undefined,
): { x: number; y: number; w: number; h: number } {
  if (!pos || !Number.isFinite(pos.width) || !Number.isFinite(pos.height)) {
    return { x: 0, y: 0, w: 0, h: 0 };
  }
  return {
    x: Math.max(0, Math.round(pos.x ?? 0)),
    y: Math.max(0, Math.round(pos.y ?? 0)),
    w: Math.max(0, Math.round(pos.width ?? 0)),
    h: Math.max(0, Math.round(pos.height ?? 0)),
  };
}

function mapConfidence(meta: WatermarkMeta | null, applied: boolean): number {
  const conf =
    meta?.detection?.adaptiveConfidence ??
    meta?.detection?.originalSpatialScore ??
    (applied ? 0.96 : 0);
  return Math.max(0, Math.min(1, Number(conf) || 0));
}

/**
 * Synchronous multi-profile Gemini watermark removal on an ImageData buffer.
 */
export function cleanGeminiWatermarkPrecisionSync(
  inputData: ImageData,
  _options: { minConfidence?: number } = {},
): CleanResult {
  const t0 = performance.now();
  if (!inputData || inputData.width < 16 || inputData.height < 16) {
    const diag: DetectionDiagnosticInfo = {
      status: "unsupported-input",
      code: "UNSUPPORTED_DIMENSIONS",
      reason: "image-too-small",
      width: inputData?.width ?? 0,
      height: inputData?.height ?? 0,
      confidence: 0,
      bestCandidateScore: 0,
      threshold: 0.34,
      stage: "validate",
      elapsedMs: performance.now() - t0,
    };
    logDetectionDiagnostic(diag);
    return {
      imageData: createImageDataCopy(inputData.data, inputData.width, inputData.height),
      box: { x: 0, y: 0, w: 0, h: 0 },
      applied: false,
      confidence: 0,
      status: "unsupported-input",
      diagnostic: diag,
    };
  }
  const result = removeWatermarkFromImageDataSync(inputData, {
    adaptiveMode: "auto",
  });
  const meta = result?.meta;
  const applied = Boolean(meta?.applied);
  const box = applied ? mapPosition(meta?.position) : { x: 0, y: 0, w: 0, h: 0 };
  const conf = mapConfidence(meta, applied);
  const failInfo = classifyMetaFailure(meta);
  const diag: DetectionDiagnosticInfo = {
    status: applied ? "cleaned" : failInfo.status,
    code: applied ? "CLEANED" : failInfo.code,
    reason: applied ? String(meta?.reason || "cleaned") : failInfo.reason,
    width: inputData.width,
    height: inputData.height,
    confidence: conf,
    bestCandidateScore: applied ? conf : failInfo.bestCandidateScore,
    threshold: failInfo.threshold,
    stage: "sync",
    elapsedMs: performance.now() - t0,
  };
  logDetectionDiagnostic(diag);

  return {
    imageData: createImageDataCopy(
      applied ? result.imageData.data : inputData.data,
      inputData.width,
      inputData.height,
    ),
    box,
    applied,
    confidence: conf,
    status: diag.status,
    diagnostic: diag,
    template: meta?.config?.alphaVariant || (meta?.size ? String(meta.size) : undefined),
    scale: meta?.size ?? undefined,
  };
}

/**
 * Async helper that cleans an HTMLCanvasElement using the transferred
 * multi-profile browser engine first, with optional backend fallback.
 */
export async function cleanGeminiWatermarkPrecision(
  canvas: HTMLCanvasElement,
  options: { sourceFile?: File; preferBackend?: boolean } = {},
): Promise<{
  canvas: HTMLCanvasElement;
  processedBlob?: Blob;
  box: { x: number; y: number; w: number; h: number };
  applied: boolean;
  confidence: number;
  status: DetectionDiagnosticStatus;
  diagnostic: DetectionDiagnosticInfo;
}> {
  const t0 = performance.now();
  const W = canvas.width;
  const H = canvas.height;
  const mimeType = options.sourceFile?.type || "canvas";
  const fileBytes = options.sourceFile?.size;

  if (!W || !H || W < 16 || H < 16) {
    const diag: DetectionDiagnosticInfo = {
      status: "unsupported-input",
      code: "UNSUPPORTED_DIMENSIONS",
      reason: `Image dimensions (${W}x${H}) are below the 16px minimum.`,
      width: W,
      height: H,
      mimeType,
      fileBytes,
      confidence: 0,
      bestCandidateScore: 0,
      threshold: 0.34,
      stage: "validate",
      elapsedMs: performance.now() - t0,
    };
    logDetectionDiagnostic(diag);
    return {
      canvas,
      box: mapPosition(null),
      applied: false,
      confidence: 0,
      status: diag.status,
      diagnostic: diag,
    };
  }

  let workerError: unknown = null;
  if (options.sourceFile && canUseWatermarkWorker() && typeof OffscreenCanvas !== "undefined") {
    try {
      imageWorker ??= new WatermarkWorkerClient({
        workerUrl: "/gwr-engine/workers/watermark-worker.js",
      });
      const { blob, meta } = await imageWorker.processBlob(options.sourceFile, {
        adaptiveMode: "auto",
      });
      if (!meta?.applied) {
        const failInfo = classifyMetaFailure(meta);
        const diag: DetectionDiagnosticInfo = {
          status: failInfo.status,
          code: failInfo.code,
          reason: failInfo.reason,
          width: W,
          height: H,
          mimeType,
          fileBytes,
          confidence: mapConfidence(meta, false),
          bestCandidateScore: failInfo.bestCandidateScore,
          threshold: failInfo.threshold,
          stage: "worker",
          elapsedMs: performance.now() - t0,
        };
        logDetectionDiagnostic(diag);
        return {
          canvas,
          box: mapPosition(null),
          applied: false,
          confidence: diag.confidence,
          status: diag.status,
          diagnostic: diag,
        };
      }
      const image = await createImageBitmap(blob);
      try {
        if (image.width !== W || image.height !== H) {
          throw new Error(
            `Worker decoded dimensions (${image.width}x${image.height}) differ from canvas (${W}x${H}).`,
          );
        }
        const output = document.createElement("canvas");
        output.width = W;
        output.height = H;
        const context = output.getContext("2d");
        if (!context) throw new Error("Could not get 2D canvas context.");
        context.drawImage(image, 0, 0);
        await applyOptionalBrowserFdncnnPolish(output, mapPosition(meta.position), meta);
        const conf = mapConfidence(meta, true);
        const diag: DetectionDiagnosticInfo = {
          status: "cleaned",
          code: "CLEANED_WORKER",
          reason: String(meta.reason || "cleaned"),
          width: W,
          height: H,
          mimeType,
          fileBytes,
          confidence: conf,
          bestCandidateScore: conf,
          threshold: 0.34,
          stage: "worker",
          elapsedMs: performance.now() - t0,
        };
        logDetectionDiagnostic(diag);
        return {
          canvas: output,
          processedBlob: blob,
          box: mapPosition(meta.position),
          applied: true,
          confidence: conf,
          status: "cleaned",
          diagnostic: diag,
        };
      } finally {
        image.close();
      }
    } catch (err) {
      workerError = err;
      // Fall back to main-thread canvas engine when worker fails (e.g. EXIF or OffscreenCanvas size limit)
    }
  }

  let canvasError: unknown = null;
  try {
    const engine = await getCachedImageWatermarkEngine();
    const result = await removeWatermarkFromImage(canvas, {
      adaptiveMode: "auto",
      engine: engine as never,
    });
    const meta = result?.meta;
    const applied = Boolean(meta?.applied);
    if (!applied) {
      const failInfo = classifyMetaFailure(meta);
      const diag: DetectionDiagnosticInfo = {
        status: failInfo.status,
        code: failInfo.code,
        reason: failInfo.reason,
        width: W,
        height: H,
        mimeType,
        fileBytes,
        confidence: mapConfidence(meta, false),
        bestCandidateScore: failInfo.bestCandidateScore,
        threshold: failInfo.threshold,
        stage: "canvas",
        elapsedMs: performance.now() - t0,
      };
      logDetectionDiagnostic(diag);
      return {
        canvas,
        box: { x: 0, y: 0, w: 0, h: 0 },
        applied: false,
        confidence: diag.confidence,
        status: diag.status,
        diagnostic: diag,
      };
    }
    const outCanvas = document.createElement("canvas");
    outCanvas.width = W;
    outCanvas.height = H;
    const outCtx = outCanvas.getContext("2d");
    if (outCtx) {
      outCtx.drawImage(result.canvas as CanvasImageSource, 0, 0);
      await applyOptionalBrowserFdncnnPolish(outCanvas, mapPosition(meta?.position), meta);
    }
    const conf = mapConfidence(meta, true);
    const diag: DetectionDiagnosticInfo = {
      status: "cleaned",
      code: "CLEANED_CANVAS",
      reason: String(meta?.reason || "cleaned"),
      width: W,
      height: H,
      mimeType,
      fileBytes,
      confidence: conf,
      bestCandidateScore: conf,
      threshold: 0.34,
      stage: "canvas",
      elapsedMs: performance.now() - t0,
    };
    logDetectionDiagnostic(diag);
    return {
      canvas: outCanvas,
      box: mapPosition(meta?.position),
      applied: true,
      confidence: conf,
      status: "cleaned",
      diagnostic: diag,
    };
  } catch (err) {
    canvasError = err;
    if (options.preferBackend === false) {
      const msg = err instanceof Error ? err.message : String(err);
      logDetectionDiagnostic({
        status: "processing-error",
        code: "CANVAS_ENGINE_ERROR",
        reason: msg,
        width: W,
        height: H,
        mimeType,
        fileBytes,
        confidence: 0,
        bestCandidateScore: 0,
        threshold: 0.34,
        stage: "canvas",
        elapsedMs: performance.now() - t0,
        errorMessage: msg,
      });
      throw err;
    }
  }

  // Fallback to Python backend if client worker + canvas runtime errored
  let backendError: unknown = null;
  {
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      if (blob) {
        const formData = new FormData();
        formData.append("file", blob, "image.png");
        const response = await fetch("/api/gemini-image/clean", {
          method: "POST",
          body: formData,
          signal: AbortSignal.timeout(15000),
        });
        if (response.ok) {
          const resBlob = await response.blob();
          const img = new Image();
          const url = URL.createObjectURL(resBlob);
          const loaded = await new Promise<boolean>((resolve) => {
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = url;
          });
          if (loaded) {
            const xBox = response.headers.get("X-Box") || response.headers.get("x-box");
            const xApplied = response.headers.get("X-Applied") || response.headers.get("x-applied");
            const xConf = Number(
              response.headers.get("X-Confidence") || response.headers.get("x-confidence") || 0,
            );
            const xReason =
              response.headers.get("X-Reason") || response.headers.get("x-reason") || "";
            const xCode =
              response.headers.get("X-Diagnostic-Code") ||
              response.headers.get("x-diagnostic-code") ||
              "";
            let box = { x: 0, y: 0, w: 0, h: 0 };
            if (xBox) {
              const parts = xBox.split(",").map(Number);
              if (parts.length === 4) {
                box = { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
              }
            }
            const wasApplied = xApplied === "true" && box.w > 0 && box.h > 0;
            if (wasApplied) {
              const outCanvas = document.createElement("canvas");
              outCanvas.width = W;
              outCanvas.height = H;
              const ctx = outCanvas.getContext("2d");
              if (ctx) {
                ctx.drawImage(img, 0, 0);
              }
              URL.revokeObjectURL(url);
              const diag: DetectionDiagnosticInfo = {
                status: "cleaned",
                code: xCode || "CLEANED_BACKEND",
                reason: xReason || "cleaned",
                width: W,
                height: H,
                mimeType,
                fileBytes,
                confidence: xConf || 0.99,
                bestCandidateScore: xConf || 0.99,
                threshold: 0.28,
                stage: "backend",
                elapsedMs: performance.now() - t0,
              };
              logDetectionDiagnostic(diag);
              return {
                canvas: outCanvas,
                processedBlob: resBlob,
                box,
                applied: true,
                confidence: diag.confidence,
                status: "cleaned",
                diagnostic: diag,
              };
            }
            URL.revokeObjectURL(url);
            const diag: DetectionDiagnosticInfo = {
              status: xCode === "LOW_CONFIDENCE_DETECTION" ? "low-confidence" : "no-watermark",
              code: xCode || "NO_WATERMARK_FOUND",
              reason: xReason || "no-watermark-found",
              width: W,
              height: H,
              mimeType,
              fileBytes,
              confidence: xConf || 0,
              bestCandidateScore: xConf || 0,
              threshold: 0.28,
              stage: "backend",
              elapsedMs: performance.now() - t0,
            };
            logDetectionDiagnostic(diag);
            return {
              canvas,
              box: { x: 0, y: 0, w: 0, h: 0 },
              applied: false,
              confidence: diag.confidence,
              status: diag.status,
              diagnostic: diag,
            };
          }
          URL.revokeObjectURL(url);
        } else {
          backendError = new Error(`Backend HTTP ${response.status}`);
        }
      }
    } catch (err) {
      backendError = err;
    }
  }

  try {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Could not get 2D canvas context.");
    const origData = ctx.getImageData(0, 0, W, H);
    const syncResult = cleanGeminiWatermarkPrecisionSync(origData);
    if (!syncResult.applied) {
      return {
        canvas,
        box: syncResult.box,
        applied: false,
        confidence: syncResult.confidence,
        status: syncResult.status || "no-watermark",
        diagnostic: syncResult.diagnostic!,
      };
    }
    const outCanvas = document.createElement("canvas");
    outCanvas.width = W;
    outCanvas.height = H;
    const outCtx = outCanvas.getContext("2d");
    if (outCtx) {
      outCtx.putImageData(syncResult.imageData, 0, 0);
    }
    return {
      canvas: outCanvas,
      box: syncResult.box,
      applied: true,
      confidence: syncResult.confidence,
      status: "cleaned",
      diagnostic: syncResult.diagnostic!,
    };
  } catch (syncErr) {
    const finalMsg =
      (syncErr instanceof Error ? syncErr.message : String(syncErr)) ||
      (canvasError instanceof Error ? canvasError.message : "") ||
      (workerError instanceof Error ? workerError.message : "") ||
      (backendError instanceof Error ? backendError.message : "") ||
      "Image processing error.";
    logDetectionDiagnostic({
      status: "processing-error",
      code: "PROCESSING_PIPELINE_ERROR",
      reason: finalMsg,
      width: W,
      height: H,
      mimeType,
      fileBytes,
      confidence: 0,
      bestCandidateScore: 0,
      threshold: 0.34,
      stage: "sync",
      elapsedMs: performance.now() - t0,
      errorMessage: finalMsg,
    });
    throw new Error(finalMsg);
  }
}
