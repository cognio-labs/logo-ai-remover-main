// Local image processing with the same MIT-licensed Gemini engine the Bellix website uses.
// Nothing is uploaded: the file is decoded, cleaned and re-encoded inside this extension page.
import { createWatermarkEngine, removeWatermarkFromImage } from "gwr/sdk/browser.js";
import { checkImageDimensions } from "./validate.js";

let enginePromise = null;
function getEngine() {
  enginePromise ??= createWatermarkEngine().catch((e) => {
    enginePromise = null;
    throw e;
  });
  return enginePromise;
}

function toBlob(canvas, type) {
  if ("convertToBlob" in canvas) return canvas.convertToBlob({ type });
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not encode the result."))), type),
  );
}

/**
 * @returns {Promise<{applied:false, reason:string} | {applied:true, blob:Blob, width:number, height:number, tier:string|null}>}
 */
export async function processImage(file, { signal, onStage = () => {} } = {}) {
  signal?.throwIfAborted();
  onStage("Reading image", 0.1);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This image could not be decoded. It may be damaged.");
  }
  try {
    const dims = checkImageDimensions(bitmap.width, bitmap.height);
    if (!dims.ok) throw new Error(dims.message);

    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas is unavailable in this browser.");
    ctx.drawImage(bitmap, 0, 0);

    signal?.throwIfAborted();
    onStage("Loading engine", 0.3);
    const engine = await getEngine();

    signal?.throwIfAborted();
    onStage("Detecting the Gemini sparkle", 0.55);
    const result = await removeWatermarkFromImage(canvas, { adaptiveMode: "auto", engine });
    signal?.throwIfAborted();

    if (!result.meta?.applied) {
      return {
        applied: false,
        reason:
          "No confident Gemini sparkle was found, so nothing was changed. The file is left untouched.",
      };
    }
    onStage("Encoding PNG", 0.85);
    const blob = await toBlob(result.canvas, "image/png");
    if (!blob?.size) throw new Error("The engine returned an empty image.");
    return {
      applied: true,
      blob,
      width: canvas.width,
      height: canvas.height,
      tier: result.meta.decisionTier ?? null,
    };
  } finally {
    bitmap.close?.();
  }
}
