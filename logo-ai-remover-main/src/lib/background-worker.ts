import type { InferenceSession, Tensor } from "gwr-onnxruntime-web/webgpu";
import { inspectCutout } from "./cutout-quality";
import type {
  BackgroundTimings,
  BackgroundWorkerRequest,
  BackgroundWorkerResponse,
  BackgroundWorkerResult,
} from "./background-worker-types";

const SIDE = 320;
const PIXELS = SIDE * SIDE;
const MAX_PIXELS = 32_000_000;
const MODEL_BYTES = 4_574_861;
const MODEL = "/background-engine/u2netp-309c8469.onnx";
const MODEL_CACHE = "bellix-background-models";
const RUNTIME = "/gwr-engine/onnxruntime/";

type Provider = "webgpu" | "wasm";
type Processor = { session: InferenceSession; provider: Provider; TensorType: typeof Tensor };
let processor: Processor | undefined;

function canvas2d(width: number, height: number, read = false) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", read ? { willReadFrequently: true } : undefined);
  if (!context) throw new Error("This browser could not open the image canvas.");
  return { canvas, context };
}

async function loadProcessor(
  provider: Provider,
  timings: BackgroundTimings,
  progress: (stage: string, percent: number) => void,
) {
  const start = performance.now();
  progress("Loading background model…", 25);
  const cache = await self.caches?.open(MODEL_CACHE).catch(() => undefined);
  const stored = await cache?.match(MODEL).catch(() => undefined);
  let bytes = await stored?.arrayBuffer().catch(() => undefined);
  if (bytes?.byteLength !== MODEL_BYTES) {
    const downloadStart = performance.now();
    const response = await fetch(MODEL, { cache: "force-cache" });
    if (!response.ok) throw new Error("The background model is unavailable. Please retry.");
    bytes = await response.arrayBuffer();
    const transfer = performance.getEntriesByName(response.url, "resource").at(-1) as
      PerformanceResourceTiming | undefined;
    if (!transfer) timings.modelDownloadMs += performance.now() - downloadStart;
    else if (transfer.transferSize > 0) timings.modelDownloadMs += transfer.duration;
    if (bytes.byteLength === MODEL_BYTES && cache) {
      const reusable = new Response(bytes, {
        headers: { "Content-Type": "application/octet-stream" },
      });
      await cache.put(MODEL, reusable).catch(() => {});
    }
  }
  if (bytes.byteLength !== MODEL_BYTES)
    throw new Error("The background model download is incomplete.");
  timings.modelBytes = bytes.byteLength;
  timings.modelLoadMs += performance.now() - start;

  progress("Starting image processor…", 45);
  const initStart = performance.now();
  const createProcessor = async (target: Provider): Promise<Processor> => {
    const runtime =
      target === "webgpu"
        ? await import("gwr-onnxruntime-web/webgpu")
        : await import("gwr-onnxruntime-web/wasm");
    runtime.env.wasm.wasmPaths = new URL(RUNTIME, self.location.origin).href;
    runtime.env.wasm.numThreads = self.crossOriginIsolated
      ? Math.min(4, navigator.hardwareConcurrency || 1)
      : 1;
    runtime.env.logLevel = "error";
    const session = await runtime.InferenceSession.create(bytes, {
      executionProviders: target === "webgpu" ? ["webgpu", "wasm"] : ["wasm"],
      graphOptimizationLevel: "all",
    });
    return { session, provider: target, TensorType: runtime.Tensor };
  };
  try {
    processor = await createProcessor(provider);
  } catch (error) {
    if (provider === "wasm") throw error;
    processor = await createProcessor("wasm");
  } finally {
    timings.modelInitializationMs += performance.now() - initStart;
  }
  return processor;
}

async function selectProvider(): Promise<Provider> {
  try {
    const gpu = (
      navigator as Navigator & {
        gpu?: { requestAdapter: () => Promise<{ info?: { isFallbackAdapter?: boolean } } | null> };
      }
    ).gpu;
    const adapter = await gpu?.requestAdapter();
    if (adapter && !adapter.info?.isFallbackAdapter) return "webgpu";
  } catch {
    // Some browsers expose the API without permitting adapter access.
  }
  return "wasm";
}

function sourceAlpha(context: OffscreenCanvasRenderingContext2D, width: number, height: number) {
  let hasVisible = false;
  let hasTransparency = false;
  for (let y = 0; y < height; y += 256) {
    const data = context.getImageData(0, y, width, Math.min(256, height - y)).data;
    for (let i = 3; i < data.length; i += 4) {
      hasVisible ||= data[i] > 0;
      hasTransparency ||= data[i] < 255;
      if (hasVisible && hasTransparency) return true;
    }
  }
  if (!hasVisible) throw new Error("The source image is fully transparent.");
  return false;
}

function inputTensor(bitmap: ImageBitmap) {
  const { context } = canvas2d(SIDE, SIDE, true);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, SIDE, SIDE);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, SIDE, SIDE);
  const data = context.getImageData(0, 0, SIDE, SIDE).data;
  const input = new Float32Array(PIXELS * 3);
  for (let i = 0; i < PIXELS; i++) {
    input[i] = (data[i * 4] / 255 - 0.485) / 0.229;
    input[i + PIXELS] = (data[i * 4 + 1] / 255 - 0.456) / 0.224;
    input[i + PIXELS * 2] = (data[i * 4 + 2] / 255 - 0.406) / 0.225;
  }
  return input;
}

async function predict(current: Processor, input: Float32Array) {
  const outputName = current.session.outputNames[0];
  const tensor = new current.TensorType("float32", input, [1, 3, SIDE, SIDE]);
  try {
    const output = await current.session.run({ [current.session.inputNames[0]]: tensor }, [
      outputName,
    ]);
    return output[outputName];
  } finally {
    tensor.dispose();
  }
}

async function remove(
  image: Blob,
  preserveAlpha: boolean,
  progress: (stage: string, percent: number) => void,
  checkCancelled: () => void,
): Promise<BackgroundWorkerResult> {
  const start = performance.now();
  const timings: BackgroundTimings = {
    modelBytes: 0,
    modelLoadMs: 0,
    modelDownloadMs: 0,
    modelInitializationMs: 0,
    preprocessingMs: 0,
    inferenceMs: 0,
    pngGenerationMs: 0,
    totalMs: 0,
  };
  const bitmap = await createImageBitmap(image).catch(() => {
    throw new Error("This browser could not decode the image. Try PNG, JPEG or WebP.");
  });
  try {
    const { width, height } = bitmap;
    if (width * height > MAX_PIXELS)
      throw new Error("Image exceeds the 32 megapixel processing limit.");
    checkCancelled();
    const { canvas, context } = canvas2d(width, height);
    context.drawImage(bitmap, 0, 0);
    const signature = new Uint8Array(await image.slice(0, 2).arrayBuffer());
    const jpeg = signature[0] === 0xff && signature[1] === 0xd8;
    const keepAlpha = preserveAlpha && !jpeg && sourceAlpha(context, width, height);
    let provider: BackgroundWorkerResult["provider"] = "source-alpha";
    let qualityWarning: string | undefined;
    if (keepAlpha) {
      timings.preprocessingMs = performance.now() - start;
    } else {
      const input = inputTensor(bitmap);
      timings.preprocessingMs = performance.now() - start;
      let current = processor ?? (await loadProcessor(await selectProvider(), timings, progress));
      checkCancelled();
      progress("Removing background…", 65);
      let prediction: Tensor;
      try {
        const inference = performance.now();
        try {
          prediction = await predict(current, input);
        } finally {
          timings.inferenceMs += performance.now() - inference;
        }
      } catch (error) {
        if (current.provider === "wasm") throw error;
        await current.session.release().catch(() => {});
        processor = undefined;
        checkCancelled();
        current = await loadProcessor("wasm", timings, progress);
        checkCancelled();
        progress("Removing background…", 65);
        const retryStart = performance.now();
        prediction = await predict(current, input);
        timings.inferenceMs += performance.now() - retryStart;
      }
      provider = current.provider;
      const output = prediction.data as Float32Array;
      try {
        if (output.length !== PIXELS)
          throw new Error("The background model returned an invalid mask.");
        const { canvas: mask, context: maskContext } = canvas2d(SIDE, SIDE);
        const pixels = maskContext.createImageData(SIDE, SIDE);
        for (let i = 0; i < PIXELS; i++) {
          if (!Number.isFinite(output[i]))
            throw new Error("The background model returned an invalid mask.");
          // Suppress faint backdrop noise while keeping soft edge opacity.
          pixels.data[i * 4 + 3] = (output[i] - 0.06) * (255 / 0.93);
        }
        const quality = inspectCutout(pixels.data, SIDE, SIDE);
        if (quality.error) throw new Error(quality.error);
        qualityWarning = quality.warning;
        maskContext.putImageData(pixels, 0, 0);
        checkCancelled();
        context.globalCompositeOperation = "destination-in";
        context.imageSmoothingQuality = "high";
        context.drawImage(mask, 0, 0, width, height);
      } finally {
        prediction.dispose();
      }
    }
    checkCancelled();
    progress("Preparing transparent PNG…", 90);
    const pngStart = performance.now();
    const blob =
      keepAlpha && image.type === "image/png"
        ? image
        : await canvas.convertToBlob({ type: "image/png" });
    timings.pngGenerationMs = performance.now() - pngStart;
    timings.totalMs = performance.now() - start;
    return { blob, width, height, provider, qualityWarning, timings };
  } finally {
    bitmap.close();
  }
}

const jobs = new Set<number>();
let queue = Promise.resolve();
const send = (message: BackgroundWorkerResponse) => self.postMessage(message);
self.addEventListener("message", ({ data }: MessageEvent<BackgroundWorkerRequest>) => {
  const { id } = data;
  if (data.type === "cancel") {
    jobs.delete(id);
    return;
  }
  jobs.add(id);
  queue = queue.then(async () => {
    if (!jobs.has(id)) return;
    try {
      const result = await remove(
        data.image,
        data.preserveAlpha,
        (stage, progress) => {
          if (jobs.has(id)) send({ id, type: "progress", stage, progress });
        },
        () => {
          if (!jobs.has(id)) throw new DOMException("Cancelled", "AbortError");
        },
      );
      if (jobs.has(id)) send({ id, type: "result", result });
    } catch (error) {
      if (jobs.has(id)) {
        send({
          id,
          type: "error",
          message: error instanceof Error ? error.message : "Local background removal failed.",
        });
      }
    } finally {
      jobs.delete(id);
    }
  });
});
