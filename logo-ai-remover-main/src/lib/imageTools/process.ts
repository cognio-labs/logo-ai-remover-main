import { removeImageBackground } from "../backgroundRemoverEngine";

export async function processImageTool(
  file: File,
  mode: string,
  options: {
    amount?: number;
    color?: string;
    backgroundUrl?: string;
    onProgress?: (progress: number, stage: string) => void;
  } = {},
): Promise<Blob> {
  options.onProgress?.(8, "Reading image");
  if (
    !file.type.startsWith("image/") ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw new Error("Choose a JPG, PNG, or WebP image.");
  if (!file.size || file.size > 35 * 1024 * 1024)
    throw new Error("Choose an image smaller than 35 MB.");
  if (mode === "remove" || mode === "change-bg" || mode === "blur-bg") {
    const sourceUrl = URL.createObjectURL(file);
    try {
      const cutout = await removeImageBackground(
        sourceUrl,
        "transparent",
        "#ffffff",
        undefined,
        (_stage, progress) => options.onProgress?.(progress, "Separating subject"),
        true,
        undefined,
        file,
      );
      options.onProgress?.(88, "Building preview");
      if (mode === "remove")
        return cutout.transparentBlob ?? (await (await fetch(cutout.transparentBlobUrl)).blob());
      const original = await createImageBitmap(file);
      const subject = await createImageBitmap(cutout.transparentBlob!);
      const canvas = document.createElement("canvas");
      canvas.width = original.width;
      canvas.height = original.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Your browser could not create an image preview.");
      if (mode === "blur-bg") {
        ctx.filter = `blur(${Math.max(0, options.amount ?? 12)}px)`;
        ctx.drawImage(original, 0, 0);
        ctx.filter = "none";
      } else if (options.backgroundUrl) {
        const bg = await createImageBitmap(await (await fetch(options.backgroundUrl)).blob());
        ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
        bg.close();
      } else {
        ctx.fillStyle = options.color ?? "#f1f5f9";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(subject, 0, 0, canvas.width, canvas.height);
      original.close();
      subject.close();
      return await canvasBlob(canvas, "image/png");
    } finally {
      URL.revokeObjectURL(sourceUrl);
    }
  }
  const bitmap = await createImageBitmap(file);
  if (bitmap.width * bitmap.height > 40_000_000) {
    bitmap.close();
    throw new Error(
      "This image has too many pixels for a safe browser edit. Resize it and try again.",
    );
  }
  options.onProgress?.(40, "Applying effect");
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    bitmap.close();
    throw new Error("Your browser could not start the image editor.");
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  if (mode === "blur") {
    const source = await createImageBitmap(canvas);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = `blur(${Math.max(0, options.amount ?? 8)}px)`;
    ctx.drawImage(source, 0, 0);
    ctx.filter = "none";
    source.close();
  }
  if (mode === "pixelate") {
    const step = Math.max(2, options.amount ?? 12);
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(canvas.width / step));
    small.height = Math.max(1, Math.round(canvas.height / step));
    const s = small.getContext("2d");
    if (!s) throw new Error("Pixel effect could not start.");
    s.drawImage(canvas, 0, 0, small.width, small.height);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
  }
  if (mode === "key-white" || mode === "key-black") {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = image.data;
    const tolerance = options.amount ?? 40;
    for (let i = 0; i < data.length; i += 4) {
      const delta =
        mode === "key-white"
          ? Math.min(255 - data[i], 255 - data[i + 1], 255 - data[i + 2])
          : Math.max(data[i], data[i + 1], data[i + 2]);
      if (delta <= tolerance) {
        data[i + 3] = 0;
      } else if (delta < tolerance + 30) {
        data[i + 3] = Math.round((data[i + 3] * (delta - tolerance)) / 30);
      }
    }
    ctx.putImageData(image, 0, 0);
  }
  options.onProgress?.(92, "Finishing export");
  return canvasBlob(canvas, "image/png");
}

export async function styleScreenshot(
  file: File,
  opts: { color: string; padding: number; radius: number; shadow: boolean; frame: boolean },
): Promise<Blob> {
  const image = await createImageBitmap(file);
  if (image.width * image.height > 40_000_000) {
    image.close();
    throw new Error(
      "This screenshot has too many pixels for a safe browser edit. Resize it and try again.",
    );
  }
  const pad = opts.padding;
  const canvas = document.createElement("canvas");
  canvas.width = image.width + pad * 2;
  canvas.height = image.height + pad * 2 + (opts.frame ? 30 : 0);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create screenshot canvas.");
  ctx.fillStyle = opts.color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (opts.frame) {
    ctx.fillStyle = "#20232a";
    ctx.fillRect(pad - 2, pad - 2, image.width + 4, 38);
  }
  if (opts.shadow) {
    ctx.shadowColor = "rgba(0,0,0,.22)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
  }
  const y = pad + (opts.frame ? 30 : 0);
  const r = opts.radius;
  ctx.beginPath();
  ctx.roundRect(pad, y, image.width, image.height, r);
  ctx.clip();
  ctx.drawImage(image, pad, y);
  image.close();
  return canvasBlob(canvas, "image/png");
}
function canvasBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Image export failed. Try a smaller image.")),
      type,
    ),
  );
}
