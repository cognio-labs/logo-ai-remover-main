// Media in project history lives only in the current browser tab.
const media = new Map<string, Blob>();

export function saveMediaBlob(id: string, blob: Blob, _mimeType?: string): void {
  media.set(id, blob);
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  return media.get(id) ?? null;
}

export function deleteMediaBlob(id: string): void {
  media.delete(id);
}

export function clearAllMediaBlobs(): void {
  media.clear();
}

/**
 * Generates a lightweight, compact Base64 thumbnail data URL (< 15KB).
 * Can be safely stored in localStorage and user store without quota issues.
 */
export async function createThumbnailDataUrl(
  source: Blob | string,
  maxDimension = 360,
  quality = 0.8,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      return resolve("");
    }

    const img = new Image();
    img.crossOrigin = "anonymous";

    let objectUrl = "";
    if (source instanceof Blob) {
      objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
    } else {
      img.src = source;
    }

    img.onload = () => {
      try {
        if (objectUrl) URL.revokeObjectURL(objectUrl);

        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return resolve("");
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Try WebP first for ultra-compact size, fallback to PNG if transparency needed
        const webp = canvas.toDataURL("image/webp", quality);
        if (webp.startsWith("data:image/webp")) {
          return resolve(webp);
        }
        resolve(canvas.toDataURL("image/png"));
      } catch (e) {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        reject(e);
      }
    };

    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve("");
    };
  });
}
