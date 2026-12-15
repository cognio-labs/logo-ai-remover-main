// Local video processing with the Bellix/GWR WebCodecs engine. Runs in a full tab, not the popup,
// because a popup is destroyed when it loses focus.
import { detectGeminiVideoWatermark, removeGeminiVideoWatermark } from "gwr/video/videoExport.js";
import { VIDEO_DENOISE_BACKENDS } from "gwr/video/videoCleanupBackends.js";
import { getAutomaticVideoPresetConfig } from "gwr/video/videoPresetPolicy.js";

const SAMPLE_COUNT = 4;

export function videoSupportError() {
  if (typeof VideoDecoder === "undefined" || typeof VideoEncoder === "undefined")
    return "Video needs desktop Chrome 116 or newer with WebCodecs.";
  if (typeof OffscreenCanvas === "undefined") return "This browser lacks OffscreenCanvas, which video needs.";
  return null;
}

function yielder(minMs = 40) {
  let next = 0;
  return () => {
    const now = performance.now();
    if (now < next) return Promise.resolve();
    next = now + minMs;
    return new Promise((resolve) => {
      const c = new MessageChannel();
      c.port1.onmessage = () => {
        c.port1.close();
        resolve();
      };
      c.port2.postMessage(null);
    });
  };
}

/**
 * Same cleanup selection the website uses, minus the optional ONNX denoiser (about 60 MB of
 * runtime files). Confident Gemini sparkles take the canvas path on the website too.
 */
function cleanupPlan(detection, metadata) {
  const preset = getAutomaticVideoPresetConfig(detection, metadata);
  const veo = detection?.watermarkKind === "veo-text";
  const relocated = preset.id === "relocated-review";
  const confident = !veo && !relocated && Boolean(detection?.isConfident);
  return {
    denoiseBackend: VIDEO_DENOISE_BACKENDS.CANVAS_FOOTPRINT_POLISH,
    edgeDenoiseStrength: veo ? preset.edgeDenoiseStrength : confident ? 0.45 : relocated ? 0.75 : 0.85,
    residualCleanupStrength: veo ? preset.residualCleanupStrength : confident ? 0 : 0.45,
    allowLowConfidence: Boolean(preset.allowLowConfidence),
  };
}

function readShape(blob, signal) {
  const url = URL.createObjectURL(blob);
  const video = document.createElement("video");
  video.preload = "metadata";
  return new Promise((resolve, reject) => {
    const done = (fn, v) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      fn(v);
    };
    const onAbort = () => done(reject, new DOMException("Aborted", "AbortError"));
    const timer = setTimeout(() => done(reject, new Error("Video metadata timed out.")), 15000);
    video.onloadedmetadata = () =>
      done(resolve, { duration: video.duration, width: video.videoWidth, height: video.videoHeight });
    video.onerror = () => done(reject, new Error("The exported video cannot be decoded."));
    signal?.addEventListener("abort", onAbort, { once: true });
    video.src = url;
  });
}

/** @returns {Promise<{blob:Blob, frames:number, width:number, height:number, duration:number}>} */
export async function processVideo(file, { signal, onProgress = () => {} } = {}) {
  const unsupported = videoSupportError();
  if (unsupported) throw new Error(unsupported);
  signal?.throwIfAborted();

  onProgress(0.02, "Starting video engine");
  const yieldToMainThread = yielder();
  const detected = await detectGeminiVideoWatermark(file, {
    signal,
    fastDetection: true,
    sampleCount: SAMPLE_COUNT,
    yieldToMainThread,
    onProgress: (info) => {
      signal?.throwIfAborted();
      onProgress(0.05 + 0.1 * Math.max(0, Math.min(1, info.progress ?? 0)), "Scanning for the Gemini sparkle");
    },
  });
  signal?.throwIfAborted();
  const plan = cleanupPlan(detected?.detection, detected?.metadata);

  let last = 0.15;
  const result = await removeGeminiVideoWatermark(file, {
    signal,
    detection: detected,
    fastDetection: true,
    sampleCount: SAMPLE_COUNT,
    highQualityCleanup: true,
    ...plan,
    allenkFdncnnRuntime: null,
    fastEncoding: true,
    requireAudioPreserved: true,
    yieldToMainThread,
    onProgress: (info) => {
      signal?.throwIfAborted();
      if (info.phase === "detect") return;
      const raw = Math.max(0, Math.min(1, info.progress ?? 0));
      last = Math.max(last, Math.min(0.96, 0.15 + raw * 0.81));
      onProgress(last, info.phase === "export" && raw > 0.94 ? "Finalizing MP4" : "Removing watermark frame by frame");
    },
  });
  signal?.throwIfAborted();

  const blob = result?.blob;
  if (!blob?.size || !blob.type.includes("mp4")) throw new Error("The engine returned an invalid MP4.");
  const frames = Number(result.processedFrames) || 0;
  if (frames < 1) throw new Error("No video frames were exported.");

  onProgress(0.98, "Verifying the export");
  const [src, out] = await Promise.all([readShape(file, signal), readShape(blob, signal)]);
  if (
    !Number.isFinite(out.duration) ||
    out.duration <= 0 ||
    out.width !== src.width ||
    out.height !== src.height ||
    Math.abs(out.duration - src.duration) > Math.max(0.25, src.duration * 0.01)
  ) {
    throw new Error("The export's size or duration does not match the original, so it was discarded.");
  }
  return { blob, frames, width: out.width, height: out.height, duration: out.duration };
}
