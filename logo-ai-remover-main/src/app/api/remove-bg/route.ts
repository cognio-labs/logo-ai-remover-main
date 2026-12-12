import type { NextRequest } from "next/server";
import sharp, { type Metadata } from "sharp";
import { validateCutout } from "@/lib/server/validate-cutout";
import {
  isCanvaBackgroundRemovalAuthorized,
  tryCanvaBackgroundRemoval,
} from "@/lib/server/canva/background-removal";
import { isCanvaIntegrationEnabled } from "@/lib/server/canva/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_IMAGE_BYTES = 35 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_IMAGE_BYTES + 64 * 1024;
const WORKER_TIMEOUT_MS = 105_000;

async function removeWithWorker(
  form: FormData,
  image: File,
  signal: AbortSignal,
  onStage?: (stage: string) => void,
) {
  const workerUrl =
    process.env.IMAGE_WORKER_URL ||
    process.env.VIDEO_WORKER_URL ||
    process.env.BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_VIDEO_API ||
    "http://127.0.0.1:5000";
  const outbound = new FormData();
  outbound.append("image", image, image.name || "image.png");
  for (const field of ["model", "image_type", "text_mode", "skip_text_detection"]) {
    const value = form.get(field);
    if (typeof value === "string" && value) outbound.append(field, value);
  }
  const isHostedProd = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
  if (isHostedProd && /localhost|127\.0\.0\.1/u.test(workerUrl)) {
    throw new Error(
      "The background processing service is not configured for production. Set VIDEO_WORKER_URL to your deployed worker URL.",
    );
  }
  const endpoint = `${workerUrl}/api/background/remove-advanced${onStage ? "?stream=true" : ""}`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      body: outbound,
      signal: AbortSignal.any([signal, AbortSignal.timeout(WORKER_TIMEOUT_MS)]),
    });
  } catch (error) {
    // One short retry handles a worker process starting at the same time as a request.
    if (signal.aborted) throw error;
    if (error instanceof Error && error.name === "TimeoutError") throw error;
    await new Promise((resolve) => setTimeout(resolve, 250));
    try {
      response = await fetch(endpoint, {
        method: "POST",
        body: outbound,
        signal: AbortSignal.any([signal, AbortSignal.timeout(WORKER_TIMEOUT_MS)]),
      });
    } catch {
      throw new Error(
        "The background processing service could not be reached. Verify VIDEO_WORKER_URL and that the Python worker is running.",
      );
    }
  }
  if (
    response.ok &&
    response.headers.get("Content-Type")?.includes("application/x-ndjson") &&
    response.body
  ) {
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let pending = "";
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        pending += value;
        if (pending.length > 64 * 1024 * 1024) throw new Error("The worker result is too large.");
        const lines = pending.split("\n");
        pending = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.error) throw new Error("The image worker could not remove the background.");
          if (typeof event.png === "string") {
            return new Response(Buffer.from(event.png, "base64"), {
              headers: {
                "Content-Type": "image/png",
                "X-Bellix-Model": event.engine || "Bellix image worker",
                "X-Bellix-Operation": event.operation || "neural-background-removal",
              },
            });
          }
          if (typeof event.stage === "string") onStage?.(event.stage);
        }
      }
      throw new Error("The image worker finished without a cutout.");
    } finally {
      await reader.cancel().catch(() => {});
    }
  }
  if (!response.ok || !response.headers.get("Content-Type")?.startsWith("image/png")) {
    console.error("Background worker returned an error", response.status);
    return Response.json(
      {
        error: `Background processing failed (worker HTTP ${response.status}). Check the Python worker logs.`,
      },
      {
        status: 502,
      },
    );
  }
  return new Response(response.body, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
      "X-Bellix-Model": response.headers.get("X-Bellix-Model") || "Bellix image worker",
      "X-Bellix-Quality-Pass": response.headers.get("X-Bellix-Quality-Pass") || "false",
      "X-Bellix-Text-Mode": response.headers.get("X-Bellix-Text-Mode") || "auto",
      "X-Bellix-Has-Text": response.headers.get("X-Bellix-Has-Text") || "false",
      "X-Bellix-Operation":
        response.headers.get("X-Bellix-Operation") || "neural-background-removal",
    },
  });
}

export async function POST(req: NextRequest) {
  if (Number(req.headers.get("Content-Length")) > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Image exceeds the 35 MB limit." }, { status: 413 });
  }
  const contentType = req.headers.get("Content-Type");
  if (!req.body || !contentType?.startsWith("multipart/form-data;")) {
    return Response.json({ error: "Upload one image as multipart form data." }, { status: 400 });
  }

  let received = 0;
  const limited = req.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > MAX_REQUEST_BYTES) throw new Error("Upload too large");
        controller.enqueue(chunk);
      },
    }),
  );
  let form: FormData;
  try {
    form = await new Response(limited, { headers: { "Content-Type": contentType } }).formData();
  } catch {
    return received > MAX_REQUEST_BYTES
      ? Response.json({ error: "Image exceeds the 35 MB limit." }, { status: 413 })
      : Response.json({ error: "Invalid image upload." }, { status: 400 });
  }
  const image = form.get("image");
  if (!(image instanceof File) || image.size === 0 || form.getAll("image").length !== 1) {
    return Response.json({ error: "Upload exactly one non-empty image." }, { status: 400 });
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return Response.json({ error: "Image exceeds the 35 MB limit." }, { status: 413 });
  }

  const bytes = Buffer.from(await image.arrayBuffer());
  let metadata: Metadata;
  try {
    metadata = await sharp(bytes, { limitInputPixels: 32_000_000 }).metadata();
    if (
      !metadata.format ||
      !["jpeg", "png", "webp", "heif", "gif", "tiff"].includes(metadata.format)
    ) {
      throw new Error("Unsupported image");
    }
  } catch {
    return Response.json(
      { error: "Unsupported or invalid image. Upload a photo under 32 megapixels." },
      { status: 415 },
    );
  }

  async function validateWorker(response: Response) {
    const preserveExisting =
      response.headers.get("X-Bellix-Operation") === "preserved-existing-transparency";
    return validateCutout(
      Buffer.from(await response.arrayBuffer()),
      metadata.autoOrient.width,
      metadata.autoOrient.height,
      preserveExisting ? { preserveExisting, original: bytes } : {},
    );
  }

  const workerRequested = process.env.BELLIX_IMAGE_TOOLS_ENGINE === "worker";
  const canvaRequested = req.headers.get("X-Bellix-Use-Canva") === "true" && !workerRequested;
  const canvaAuthorized = canvaRequested && isCanvaBackgroundRemovalAuthorized(req);

  if (!req.headers.get("accept")?.includes("application/x-ndjson")) {
    let canvaFailure: string | undefined;
    try {
      if (canvaAuthorized) {
        const canvaResult = await tryCanvaBackgroundRemoval(bytes, metadata, req.signal, () => {});
        if ("png" in canvaResult) {
          req.signal.throwIfAborted();
          const headers = new Headers({
            "Content-Type": "image/png",
            "Cache-Control": "no-store",
            "X-Bellix-Model": "Canva",
            "X-Bellix-Operation": "neural-background-removal",
          });
          if (canvaResult.warning) headers.set("X-Bellix-Quality-Warning", canvaResult.warning);
          return new Response(canvaResult.png, { status: 200, headers });
        }
        canvaFailure = canvaResult.warning;
        console.warn("[remove-bg] Canva failed, falling back to worker:", canvaFailure);
      } else if (canvaRequested && !isCanvaIntegrationEnabled()) {
        canvaFailure = "Canva background removal is not enabled on this server.";
      }

      const result = await removeWithWorker(form, image, req.signal).catch((error: unknown) => {
        req.signal.throwIfAborted();
        console.error("Background worker unavailable", error);
        return Response.json(
          {
            error:
              canvaFailure ||
              (error instanceof Error
                ? error.message
                : "The Bellix image worker could not process the image."),
          },
          { status: 502 },
        );
      });
      if (!result.ok) {
        if (canvaFailure) {
          return Response.json({ error: canvaFailure }, { status: 502 });
        }
        return result;
      }
      const validation = await validateWorker(result).catch(() => null);
      if (!validation) {
        return Response.json(
          { error: canvaFailure || "The image worker returned an unusable cutout." },
          { status: 502 },
        );
      }
      req.signal.throwIfAborted();
      const response = new Response(validation.png, {
        status: result.status,
        headers: result.headers,
      });
      if (validation.warning) response.headers.set("X-Bellix-Quality-Warning", validation.warning);
      return response;
    } catch (error) {
      console.error("Background removal request failed", error);
      return Response.json(
        {
          error:
            canvaFailure ||
            (error instanceof Error ? error.message : "Background processing failed."),
        },
        { status: 503 },
      );
    }
  }

  const cancellation = new AbortController();
  const signal = AbortSignal.any([req.signal, cancellation.signal]);
  const encoder = new TextEncoder();
  const events = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: object) => {
        if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };
      let canvaFailure: string | undefined;
      try {
        if (canvaAuthorized) {
          const result = await tryCanvaBackgroundRemoval(
            bytes,
            metadata,
            signal,
            (stage, percent) => send({ stage, percent }),
          );
          if ("png" in result) {
            signal.throwIfAborted();
            send({
              engine: "canva",
              png: result.png.toString("base64"),
              operation: "neural-background-removal",
              qualityWarning: result.warning,
            });
            return;
          }
          canvaFailure = result.warning || "Canva background removal failed.";
          console.warn("[remove-bg] Canva stream failed, falling back to worker:", canvaFailure);
        }
        send({ stage: "Sending image to the processor" });
        const fallback = await removeWithWorker(form, image, signal, (stage) => send({ stage }));
        if (!fallback.ok) throw new Error(canvaFailure || "Worker failed");
        send({ stage: "Checking the transparent cutout" });
        const validated = await validateWorker(fallback);
        signal.throwIfAborted();
        send({
          engine: fallback.headers.get("X-Bellix-Model"),
          operation: fallback.headers.get("X-Bellix-Operation"),
          png: validated.png.toString("base64"),
          qualityWarning: validated.warning,
        });
      } catch (error) {
        send({
          error:
            canvaFailure ||
            (error instanceof Error
              ? error.message
              : "The Bellix image worker could not process the image."),
        });
      } finally {
        if (!cancellation.signal.aborted) controller.close();
      }
    },
    cancel() {
      cancellation.abort();
    },
  });
  return new Response(events, {
    headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" },
  });
}
