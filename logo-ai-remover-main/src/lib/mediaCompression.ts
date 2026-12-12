export type ImageCompressFormat = "webp" | "jpeg" | "png";
export type CompressPreset = "high" | "balanced" | "compact";

export interface ImageCompressionResult {
  blob: Blob;
  format: ImageCompressFormat;
  preset: CompressPreset;
  extension: string;
  mimeType: string;
}

export const IMAGE_FORMAT_LABELS: Record<ImageCompressFormat, string> = {
  webp: "WebP",
  jpeg: "JPEG",
  png: "PNG",
};

export const COMPRESS_PRESET_LABELS: Record<CompressPreset, string> = {
  high: "High",
  balanced: "Balanced",
  compact: "Compact",
};

const LOSSY_QUALITY: Record<CompressPreset, number> = {
  high: 0.9,
  balanced: 0.78,
  compact: 0.6,
};

const PNG_MAX_COLORS: Record<CompressPreset, number> = {
  high: 256,
  balanced: 144,
  compact: 72,
};

export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 100 ? mb.toFixed(1) : Math.round(mb)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatSavingsPercent(
  originalBytes: number,
  compressedBytes: number,
): number | null {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0) return null;
  if (!Number.isFinite(compressedBytes) || compressedBytes <= 0) return null;
  return Math.round(((originalBytes - compressedBytes) / originalBytes) * 100);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  chunk[4] = type.charCodeAt(0);
  chunk[5] = type.charCodeAt(1);
  chunk[6] = type.charCodeAt(2);
  chunk[7] = type.charCodeAt(3);
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return chunk;
}

async function zlibDeflate(input: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream !== "undefined") {
    const stream = new Blob([input as unknown as BlobPart])
      .stream()
      .pipeThrough(new CompressionStream("deflate"));
    const compressedBuffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(compressedBuffer);
  }
  throw new Error("CompressionStream is not available in this browser.");
}

interface ColorBucket {
  indices: number[];
}

function buildQuantizedPalette(
  rgba: Uint8ClampedArray,
  maxColors: number,
  hasTransparency: boolean,
): { palette: Uint8Array; hasAlphaPalette: boolean } {
  const totalPixels = rgba.length / 4;
  const maxSamples = Math.min(totalPixels, 48000);
  const stride = Math.max(1, Math.floor(totalPixels / maxSamples));

  const samples: number[] = [];
  for (let p = 0; p < totalPixels; p += stride) {
    const idx = p * 4;
    if (hasTransparency && rgba[idx + 3] < 16) continue;
    samples.push(idx);
  }

  if (samples.length === 0) {
    const fallback = new Uint8Array([0, 0, 0, hasTransparency ? 0 : 255]);
    return { palette: fallback, hasAlphaPalette: hasTransparency };
  }

  const targetColors = hasTransparency ? Math.max(2, maxColors - 1) : maxColors;
  const buckets: ColorBucket[] = [{ indices: samples }];

  const getChannelRange = (bucketIndices: number[]) => {
    let minR = 255,
      maxR = 0;
    let minG = 255,
      maxG = 0;
    let minB = 255,
      maxB = 0;
    let minA = 255,
      maxA = 0;
    for (let i = 0; i < bucketIndices.length; i++) {
      const p = bucketIndices[i];
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      const a = rgba[p + 3];
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (g < minG) minG = g;
      if (g > maxG) maxG = g;
      if (b < minB) minB = b;
      if (b > maxB) maxB = b;
      if (a < minA) minA = a;
      if (a > maxA) maxA = a;
    }
    const rR = maxR - minR;
    const gR = maxG - minG;
    const bR = maxB - minB;
    const aR = hasTransparency ? maxA - minA : 0;
    let channel = 0;
    let maxRange = rR;
    if (gR > maxRange) {
      maxRange = gR;
      channel = 1;
    }
    if (bR > maxRange) {
      maxRange = bR;
      channel = 2;
    }
    if (aR > maxRange) {
      maxRange = aR;
      channel = 3;
    }
    return { channel, maxRange };
  };

  while (buckets.length < targetColors) {
    let bestIdx = -1;
    let bestScore = -1;
    let bestChannel = 0;

    for (let i = 0; i < buckets.length; i++) {
      const b = buckets[i];
      if (b.indices.length < 2) continue;
      const { channel, maxRange } = getChannelRange(b.indices);
      if (maxRange === 0) continue;
      const score = maxRange * Math.sqrt(b.indices.length);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
        bestChannel = channel;
      }
    }

    if (bestIdx === -1) break;
    const target = buckets.splice(bestIdx, 1)[0];
    target.indices.sort((a, b) => rgba[a + bestChannel] - rgba[b + bestChannel]);
    const mid = target.indices.length >> 1;
    buckets.push({ indices: target.indices.slice(0, mid) });
    buckets.push({ indices: target.indices.slice(mid) });
  }

  const colors: Array<[number, number, number, number, number]> = [];
  if (hasTransparency) {
    colors.push([0, 0, 0, 0, -1]);
  }
  for (const bucket of buckets) {
    let sumR = 0,
      sumG = 0,
      sumB = 0,
      sumA = 0;
    for (let i = 0; i < bucket.indices.length; i++) {
      const p = bucket.indices[i];
      sumR += rgba[p];
      sumG += rgba[p + 1];
      sumB += rgba[p + 2];
      sumA += rgba[p + 3];
    }
    const len = Math.max(1, bucket.indices.length);
    const r = Math.round(sumR / len);
    const g = Math.round(sumG / len);
    const b = Math.round(sumB / len);
    const a = hasTransparency ? Math.round(sumA / len) : 255;
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    colors.push([r, g, b, a, luma]);
  }

  colors.sort((a, b) => a[4] - b[4]);
  const palette = new Uint8Array(colors.length * 4);
  for (let i = 0; i < colors.length; i++) {
    palette[i * 4] = colors[i][0];
    palette[i * 4 + 1] = colors[i][1];
    palette[i * 4 + 2] = colors[i][2];
    palette[i * 4 + 3] = colors[i][3];
  }

  return { palette, hasAlphaPalette: hasTransparency };
}

async function encodeCompressedIndexedPng(
  canvas: HTMLCanvasElement,
  preset: CompressPreset,
): Promise<Blob> {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  const imageData = ctx.getImageData(0, 0, width, height);
  const rgba = imageData.data;

  let hasTransparency = false;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] < 252) {
      hasTransparency = true;
      break;
    }
  }

  const maxColors = PNG_MAX_COLORS[preset];
  const { palette, hasAlphaPalette } = buildQuantizedPalette(rgba, maxColors, hasTransparency);
  const paletteLen = palette.length / 4;

  // 6-bit RGB LUT cache for fast nearest-palette lookup during Floyd-Steinberg dithering
  const lut = hasAlphaPalette ? null : new Int16Array(64 * 64 * 64).fill(-1);

  const findNearest = (r: number, g: number, b: number, a: number): number => {
    if (hasAlphaPalette && a < 16) return 0;
    if (lut) {
      const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
      const cached = lut[key];
      if (cached !== -1) return cached;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < paletteLen; i++) {
        const pi = i * 4;
        const dr = r - palette[pi];
        const dg = g - palette[pi + 1];
        const db = b - palette[pi + 2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
          if (dist === 0) break;
        }
      }
      lut[key] = bestIdx;
      return bestIdx;
    }

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < paletteLen; i++) {
      const pi = i * 4;
      const dr = r - palette[pi];
      const dg = g - palette[pi + 1];
      const db = b - palette[pi + 2];
      const da = a - palette[pi + 3];
      const dist = dr * dr + dg * dg + db * db + da * da * 2;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
        if (dist === 0) break;
      }
    }
    return bestIdx;
  };

  // Two-row floating error buffers for Floyd-Steinberg dithering without copying full image
  const rowStride = width * 3;
  let errCurr = new Float32Array(rowStride);
  let errNext = new Float32Array(rowStride);

  // Raw PNG scanlines: 1 filter byte (0) + width bytes per row
  const rawScanlines = new Uint8Array((width + 1) * height);

  for (let y = 0; y < height; y++) {
    const scanOffset = y * (width + 1);
    rawScanlines[scanOffset] = 0; // Filter type 0 (None)
    errNext.fill(0);

    for (let x = 0; x < width; x++) {
      const pIdx = (y * width + x) * 4;
      const eIdx = x * 3;
      const r = Math.max(0, Math.min(255, Math.round(rgba[pIdx] + errCurr[eIdx])));
      const g = Math.max(0, Math.min(255, Math.round(rgba[pIdx + 1] + errCurr[eIdx + 1])));
      const b = Math.max(0, Math.min(255, Math.round(rgba[pIdx + 2] + errCurr[eIdx + 2])));
      const a = rgba[pIdx + 3];

      const best = findNearest(r, g, b, a);
      rawScanlines[scanOffset + 1 + x] = best;

      if (a >= 16) {
        const pi = best * 4;
        const dr = r - palette[pi];
        const dg = g - palette[pi + 1];
        const db = b - palette[pi + 2];

        // Clamp dithering error to avoid haloing on sharp high-contrast edges
        const cdr = Math.max(-48, Math.min(48, dr));
        const cdg = Math.max(-48, Math.min(48, dg));
        const cdb = Math.max(-48, Math.min(48, db));

        if (x + 1 < width) {
          const n = (x + 1) * 3;
          errCurr[n] += cdr * 0.4375;
          errCurr[n + 1] += cdg * 0.4375;
          errCurr[n + 2] += cdb * 0.4375;
        }
        if (y + 1 < height) {
          if (x > 0) {
            const bl = (x - 1) * 3;
            errNext[bl] += cdr * 0.1875;
            errNext[bl + 1] += cdg * 0.1875;
            errNext[bl + 2] += cdb * 0.1875;
          }
          errNext[eIdx] += cdr * 0.3125;
          errNext[eIdx + 1] += cdg * 0.3125;
          errNext[eIdx + 2] += cdb * 0.3125;
          if (x + 1 < width) {
            const br = (x + 1) * 3;
            errNext[br] += cdr * 0.0625;
            errNext[br + 1] += cdg * 0.0625;
            errNext[br + 2] += cdb * 0.0625;
          }
        }
      }
    }

    const tmp = errCurr;
    errCurr = errNext;
    errNext = tmp;
  }

  const ihdrData = new Uint8Array(13);
  const ihdrView = new DataView(ihdrData.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdrData[8] = 8; // Bit depth
  ihdrData[9] = 3; // Color type 3: Indexed-color
  ihdrData[10] = 0; // Compression
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Interlace

  const plteData = new Uint8Array(paletteLen * 3);
  for (let i = 0; i < paletteLen; i++) {
    plteData[i * 3] = palette[i * 4];
    plteData[i * 3 + 1] = palette[i * 4 + 1];
    plteData[i * 3 + 2] = palette[i * 4 + 2];
  }

  const chunks: Uint8Array[] = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    makePngChunk("IHDR", ihdrData),
    makePngChunk("PLTE", plteData),
  ];

  if (hasAlphaPalette) {
    const trnsData = new Uint8Array(paletteLen);
    for (let i = 0; i < paletteLen; i++) {
      trnsData[i] = palette[i * 4 + 3];
    }
    chunks.push(makePngChunk("tRNS", trnsData));
  }

  const compressedIdat = await zlibDeflate(rawScanlines);
  chunks.push(makePngChunk("IDAT", compressedIdat));
  chunks.push(makePngChunk("IEND", new Uint8Array(0)));

  return new Blob(chunks as unknown as BlobPart[], { type: "image/png" });
}

export async function canvasToOriginalPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Failed to encode original PNG.");
  return blob;
}

export async function urlToCanvas(
  url: string,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = url;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Could not decode image for compression."));
  });
  const canvas = document.createElement("canvas");
  canvas.width = width || image.naturalWidth;
  canvas.height = height || image.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not initialize canvas context.");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function compressCanvasImage(
  canvas: HTMLCanvasElement,
  format: ImageCompressFormat,
  preset: CompressPreset,
): Promise<ImageCompressionResult> {
  if (format === "png") {
    try {
      const quantizedBlob = await encodeCompressedIndexedPng(canvas, preset);
      // Compare against standard lossless PNG in case image is tiny/degenerate
      const losslessBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      const blob =
        losslessBlob && losslessBlob.size < quantizedBlob.size ? losslessBlob : quantizedBlob;
      return {
        blob,
        format: "png",
        preset,
        extension: "png",
        mimeType: "image/png",
      };
    } catch {
      const fallback = await canvasToOriginalPngBlob(canvas);
      return {
        blob: fallback,
        format: "png",
        preset,
        extension: "png",
        mimeType: "image/png",
      };
    }
  }

  const mimeType = format === "webp" ? "image/webp" : "image/jpeg";
  const quality = LOSSY_QUALITY[preset];

  const encodeCanvas = document.createElement("canvas");
  encodeCanvas.width = canvas.width;
  encodeCanvas.height = canvas.height;
  const ctx = encodeCanvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize compression canvas.");

  if (format === "jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, encodeCanvas.width, encodeCanvas.height);
  }
  ctx.drawImage(canvas, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) =>
    encodeCanvas.toBlob(resolve, mimeType, quality),
  );
  if (!blob) {
    throw new Error(`Browser could not encode ${format.toUpperCase()} output.`);
  }

  // Fallback check if browser silently fell back to PNG when WebP encoder is missing
  const actualExt =
    blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png";
  return {
    blob,
    format,
    preset,
    extension: actualExt,
    mimeType: blob.type || mimeType,
  };
}
