import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import sharp, { type Metadata } from "sharp";
import { checkCapabilities } from "./capabilities";
import { getCanvaConfig, isCanvaIntegrationEnabled } from "./config";
import { getValidToken } from "./oauth";
import { validateCutout } from "../validate-cutout";

const API = "https://api.canva.com/rest/v1";
const MAX_OUTPUT_BYTES = 50 * 1024 * 1024;
const MAX_CANVA_PIXELS = 25_000_000;
const CANVA_TIMEOUT_MS = 60_000;

class CanvaRequestError extends Error {
  constructor(readonly status: number) {
    super("Canva request failed");
  }
}

export type CanvaCutout = { png: Buffer<ArrayBuffer>; warning?: string } | { warning: string };

type Asset = { id: string; type: string };
type Job = {
  id?: string;
  status: "in_progress" | "success" | "failed";
  asset?: Asset;
  result?: { asset?: Asset; url?: string };
};

export function isCanvaBackgroundRemovalAuthorized(req: Request): boolean {
  if (!isCanvaIntegrationEnabled() || process.env.CANVA_BG_REMOVAL_TRANSFORM_ENABLED === "false") {
    return false;
  }

  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && !["same-origin", "same-site", "none"].includes(secFetchSite)) {
    return false;
  }

  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return false;
    } catch {
      return false;
    }
  }

  return true;
}

export async function tryCanvaBackgroundRemoval(
  bytes: Buffer<ArrayBuffer>,
  metadata: Metadata,
  requestSignal: AbortSignal,
  progress: (stage: string, percent: number) => void,
): Promise<CanvaCutout> {
  if (!isCanvaIntegrationEnabled() || process.env.CANVA_BG_REMOVAL_TRANSFORM_ENABLED === "false") {
    return { warning: "Canva background removal is currently disabled." };
  }
  const { format, autoOrient, pages } = metadata;
  if (autoOrient.width * autoOrient.height > MAX_CANVA_PIXELS) {
    return { warning: "This image exceeds Canva’s 25 megapixel limit." };
  }
  if ((pages ?? 1) !== 1 || !["png", "jpeg", "webp", "heif", "gif", "tiff"].includes(format ?? "")) {
    return { warning: "Canva requires a supported single-frame photo for this workflow." };
  }
  const signal = AbortSignal.any([requestSignal, AbortSignal.timeout(CANVA_TIMEOUT_MS)]);
  try {
    progress("Connecting to Canva", 30);
    const token = await getValidToken(getCanvaConfig(), signal);
    if (!(await checkCapabilities(token, signal)).hasBackgroundRemoval) {
      return { warning: "Canva background removal is unavailable for the connected account." };
    }

    // Canva accepts PNG, JPEG, and WebP. Normalize other single-frame formats or oriented photos without resizing.
    const normalize =
      !["png", "jpeg", "webp"].includes(format ?? "") || (metadata.orientation ?? 1) !== 1;
    if (!normalize) await sharp(bytes).stats();
    const input = normalize ? await sharp(bytes).autoOrient().png().toBuffer() : bytes;
    const extension = normalize ? "png" : format === "jpeg" ? "jpg" : format;
    if (input.byteLength >= 50_000_000) {
      return { warning: "The normalized image exceeds Canva’s upload limit." };
    }

    async function apiJob(path: string, init?: RequestInit): Promise<Job> {
      const headers = new Headers(init?.headers);
      headers.set("Authorization", `Bearer ${token}`);
      const response = await fetch(API + path, {
        ...init,
        headers,
        signal,
        cache: "no-store",
        redirect: "error",
      });
      if (!response.ok) throw new CanvaRequestError(response.status);
      const data = (await response.json()) as { job: Job };
      return data.job;
    }

    async function poll(path: string, job: Job): Promise<Job> {
      if (job.status === "in_progress") {
        if (!job.id || !/^[a-z0-9_-]+$/i.test(job.id)) throw new Error("Invalid Canva job ID");
        const jobPath = `${path}/${job.id}`;
        while (job.status === "in_progress") {
          await delay(1_000, undefined, { signal });
          job = await apiJob(jobPath);
        }
      }
      if (job.status !== "success") throw new Error("Canva job did not succeed");
      return job;
    }

    const uploadPath = "/asset-uploads";
    const jobKey = randomUUID();
    progress("Uploading image to Canva", 40);
    const upload = await poll(
      uploadPath,
      await apiJob(uploadPath, {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "Asset-Upload-Metadata": JSON.stringify({
            name_base64: Buffer.from(`Bellix ${jobKey.slice(0, 8)}.${extension}`).toString(
              "base64",
            ),
          }),
        },
        body: input,
      }),
    );
    if (upload.asset?.type !== "image" || !upload.asset.id) throw new Error("Missing image asset");

    const transformPath = "/image-transformations";
    signal.throwIfAborted();
    progress("Removing background with Canva", 60);
    const transformation = await poll(
      transformPath,
      await apiJob(transformPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asset_id: upload.asset.id,
          transformations: [{ type: "background_removal" }],
          idempotency_key: jobKey,
        }),
      }),
    );
    const resultAsset = transformation.result?.asset;
    if (resultAsset?.type !== "image" || !resultAsset.id ||
        resultAsset.id === upload.asset.id || !transformation.result?.url) {
      throw new Error("Missing full-resolution image");
    }

    const url = new URL(transformation.result.url);
    if (url.origin !== "https://media-transformation.canva.com" || url.username || url.password) {
      throw new Error("Unexpected Canva output host");
    }
    progress("Preparing transparent PNG", 85);
    const output = await fetch(url, { signal, cache: "no-store", redirect: "error" });
    if (!output.ok || !output.body) throw new Error("Missing PNG response");

    const reader = output.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_OUTPUT_BYTES) {
        await reader.cancel();
        throw new Error("Canva output too large");
      }
      chunks.push(value);
    }
    return await validateCutout(Buffer.concat(chunks, size), autoOrient.width, autoOrient.height, {
      original: input,
    });
  } catch (error) {
    requestSignal.throwIfAborted();
    if (error instanceof CanvaRequestError && [402, 403].includes(error.status)) {
      return {
        warning: error.status === 402
          ? "Canva reported insufficient allowance. Falling back to local processor."
          : "Canva denied API access. Falling back to local processor.",
      };
    }
    return {
      warning: signal.aborted
        ? "Canva processing timed out."
        : "Canva could not produce a usable transparent PNG.",
    };
  }
}
