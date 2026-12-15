// Pure file validation. No DOM or chrome.* access so it can be unit-tested in Node.

const MB = 1024 * 1024;

export const LIMITS = Object.freeze({
  imageBytes: 25 * MB,
  imageMaxSide: 16384,
  imageMaxPixels: 64_000_000,
  // Matches MAX_UPLOAD_SIZE in watermark-backend/main.py so the website and the extension agree.
  videoBytes: 500 * MB,
});

const IMAGE_EXT = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };
const VIDEO_EXT = { ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm" };

export const ACCEPT = [...Object.keys(IMAGE_EXT), ...Object.keys(VIDEO_EXT)].join(",");

export function extensionOf(name) {
  const i = String(name).lastIndexOf(".");
  return i < 0 ? "" : String(name).slice(i).toLowerCase();
}

export function formatBytes(n) {
  if (!Number.isFinite(n) || n < 0) return "—";
  if (n < 1024) return `${n} B`;
  if (n < MB) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 * MB) return `${(n / MB).toFixed(n < 10 * MB ? 1 : 0)} MB`;
  return `${(n / (1024 * MB)).toFixed(2)} GB`;
}

/** Magic-byte sniffing so a renamed file cannot pass on its extension alone. */
export function sniffKind(bytes) {
  const b = bytes;
  const at = (i, ...v) => v.every((x, k) => b[i + k] === x);
  if (b.length >= 8 && at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (b.length >= 3 && at(0, 0xff, 0xd8, 0xff)) return "jpeg";
  if (b.length >= 12 && at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "webp";
  if (b.length >= 12 && at(4, 0x66, 0x74, 0x79, 0x70)) return "isobmff"; // mp4 / mov / m4v
  if (b.length >= 4 && at(0, 0x1a, 0x45, 0xdf, 0xa3)) return "webm"; // EBML (webm / mkv)
  return null;
}

/**
 * Synchronous checks (type by declared MIME/extension and size).
 * Returns { ok: true, kind } or { ok: false, message }.
 */
export function checkFile(file) {
  if (!file || typeof file.size !== "number") return { ok: false, message: "That is not a file." };
  if (file.size === 0) return { ok: false, message: "This file is empty." };
  const ext = extensionOf(file.name);
  const mime = (file.type || "").toLowerCase();
  const isImage = mime in { "image/png": 1, "image/jpeg": 1, "image/webp": 1 } || (!mime && ext in IMAGE_EXT);
  const isVideo =
    mime in { "video/mp4": 1, "video/quicktime": 1, "video/webm": 1 } || (!mime && ext in VIDEO_EXT);
  if (isImage && (ext in IMAGE_EXT || !ext)) {
    if (file.size > LIMITS.imageBytes)
      return { ok: false, message: `Images can be up to ${formatBytes(LIMITS.imageBytes)}. This one is ${formatBytes(file.size)}.` };
    return { ok: true, kind: "image" };
  }
  if (isVideo && (ext in VIDEO_EXT || !ext)) {
    if (file.size > LIMITS.videoBytes)
      return { ok: false, message: `Videos can be up to ${formatBytes(LIMITS.videoBytes)}. This one is ${formatBytes(file.size)}.` };
    return { ok: true, kind: "video" };
  }
  return { ok: false, message: "Unsupported file. Use PNG, JPG or WebP images, or MP4, MOV or WebM videos." };
}

/** Async check that also verifies the file's real signature matches the declared kind. */
export async function validateFile(file) {
  const quick = checkFile(file);
  if (!quick.ok) return quick;
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const sig = sniffKind(head);
  const allowed = quick.kind === "image" ? ["png", "jpeg", "webp"] : ["isobmff", "webm"];
  if (!sig || !allowed.includes(sig))
    return { ok: false, message: "This file's contents do not match its type, so it was not opened." };
  return quick;
}

export function checkImageDimensions(width, height) {
  if (!(width > 0 && height > 0)) return { ok: false, message: "This image has no readable size." };
  if (width > LIMITS.imageMaxSide || height > LIMITS.imageMaxSide || width * height > LIMITS.imageMaxPixels)
    return {
      ok: false,
      message: `This image is ${width}×${height}. The limit is ${LIMITS.imageMaxSide}px per side and ${LIMITS.imageMaxPixels / 1e6} megapixels.`,
    };
  return { ok: true };
}

/** Output file name: strips the extension and any path/control characters. */
export function outputName(original, suffix, ext) {
  const base = String(original || "bellix")
    .replace(/^.*[\\/]/, "")
    .replace(/\.[^.]*$/, "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f<>:"|?*]/g, "")
    .trim()
    .slice(0, 80);
  return `${base || "bellix"}${suffix}${ext}`;
}
