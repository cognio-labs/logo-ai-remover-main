import sharp from "sharp";
import { inspectCutout } from "../cutout-quality";

export async function validateCutout(
  png: Buffer<ArrayBuffer>,
  width: number,
  height: number,
  options: { preserveExisting?: boolean; original?: Buffer } = {},
) {
  const decoded = sharp(png, { limitInputPixels: 32_000_000, failOn: "error" });
  const metadata = await decoded.metadata();
  if (
    metadata.format !== "png" ||
    !metadata.hasAlpha ||
    metadata.width !== width ||
    metadata.height !== height ||
    (metadata.pages ?? 1) !== 1
  ) {
    throw new Error("Expected a single transparent PNG at the original dimensions.");
  }
  const decodeCutout = decoded.toColourspace("srgb").ensureAlpha().raw().toBuffer();
  if (options.preserveExisting) {
    const [rgba, original] = await Promise.all([
      decodeCutout,
      sharp(options.original, { limitInputPixels: 32_000_000 })
        .autoOrient()
        .toColourspace("srgb")
        .ensureAlpha()
        .raw()
        .toBuffer(),
    ]);
    let visible = false;
    let transparent = false;
    for (let i = 3; i < rgba.length; i += 4) {
      if (rgba[i] !== original[i]) throw new Error("The original alpha was changed.");
      visible ||= rgba[i] > 0;
      transparent ||= rgba[i] < 255;
    }
    if (!visible || !transparent)
      throw new Error("There is no usable original transparency to preserve.");
    return { png };
  }
  if (!options.original) {
    const rgba = await decodeCutout;
    const quality = inspectCutout(rgba, width, height);
    if (quality.error) throw new Error(quality.error);
    return { png, warning: quality.warning };
  }

  // Decode Canva's cutout and the original photo in parallel, then inspect and restore exact opaque RGB.
  const [rgba, original] = await Promise.all([
    decodeCutout,
    sharp(options.original, { limitInputPixels: 32_000_000 })
      .autoOrient()
      .toColourspace("srgb")
      .ensureAlpha()
      .raw()
      .toBuffer(),
  ]);
  const quality = inspectCutout(rgba, width, height);
  if (quality.error) throw new Error(quality.error);
  if (rgba.equals(original)) throw new Error("The transformation returned the original image.");

  let changed = false;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] !== 255 || original[i + 3] !== 255) continue;
    if (
      rgba[i] !== original[i] ||
      rgba[i + 1] !== original[i + 1] ||
      rgba[i + 2] !== original[i + 2]
    ) {
      rgba[i] = original[i];
      rgba[i + 1] = original[i + 1];
      rgba[i + 2] = original[i + 2];
      changed = true;
    }
  }
  if (!changed) {
    return { png, warning: quality.warning };
  }
  return {
    png: await sharp(rgba, { raw: { width, height, channels: 4 } })
      .png({ compressionLevel: 1 })
      .toBuffer(),
    warning: quality.warning,
  };
}
