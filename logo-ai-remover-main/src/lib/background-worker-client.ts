import type {
  BackgroundWorkerRequest,
  BackgroundWorkerResponse,
  BackgroundWorkerResult,
} from "./background-worker-types";

let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<
  number,
  {
    receive: (message: BackgroundWorkerResponse) => void;
    fail: (error: Error) => void;
  }
>();

function stopWorker(error: Error) {
  worker?.terminate();
  worker = undefined;
  for (const job of pending.values()) job.fail(error);
}

function getWorker() {
  if (worker) return worker;
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") {
    throw new Error(
      "Local background removal needs a browser with worker and canvas support. Try an up-to-date browser.",
    );
  }
  const instance = new Worker("/background-engine/worker-v1.js", { type: "module" });
  instance.onmessage = ({ data }: MessageEvent<BackgroundWorkerResponse>) => {
    pending.get(data.id)?.receive(data);
  };
  instance.onerror = () => {
    if (worker === instance)
      stopWorker(new Error("The local image processor could not start. Please retry."));
  };
  worker = instance;
  return instance;
}

export function processBackgroundInBrowser(
  image: Blob,
  preserveAlpha: boolean,
  onProgress?: (stage: string, progress: number) => void,
  signal?: AbortSignal,
) {
  return new Promise<BackgroundWorkerResult>((resolve, reject) => {
    signal?.throwIfAborted();
    const instance = getWorker();
    const id = ++nextId;
    const send = (message: BackgroundWorkerRequest) => instance.postMessage(message);
    const timeout = window.setTimeout(
      () => stopWorker(new Error("Local background removal timed out. Please retry.")),
      90_000,
    );
    const cleanup = () => {
      window.clearTimeout(timeout);
      signal?.removeEventListener("abort", cancel);
      pending.delete(id);
    };
    const fail = (error: Error) => {
      cleanup();
      reject(error);
    };
    const cancel = () => {
      send({ id, type: "cancel" });
      fail(signal?.reason ?? new DOMException("Cancelled", "AbortError"));
    };
    pending.set(id, {
      fail,
      receive: (message) => {
        if (message.type === "progress") {
          onProgress?.(message.stage, message.progress);
        } else if (message.type === "error") {
          fail(new Error(message.message));
        } else {
          cleanup();
          resolve(message.result);
        }
      },
    });
    signal?.addEventListener("abort", cancel, { once: true });
    try {
      send({ id, type: "process", image, preserveAlpha });
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}
