export type BackgroundTimings = {
  modelBytes: number;
  modelLoadMs: number;
  modelDownloadMs: number;
  modelInitializationMs: number;
  preprocessingMs: number;
  inferenceMs: number;
  pngGenerationMs: number;
  totalMs: number;
};

export type BackgroundWorkerResult = {
  blob: Blob;
  width: number;
  height: number;
  provider: "webgpu" | "wasm" | "source-alpha";
  qualityWarning?: string;
  timings: BackgroundTimings;
};

export type BackgroundWorkerRequest =
  | { id: number; type: "process"; image: Blob; preserveAlpha: boolean }
  | { id: number; type: "cancel" };

export type BackgroundWorkerResponse =
  | { id: number; type: "progress"; stage: string; progress: number }
  | { id: number; type: "result"; result: BackgroundWorkerResult }
  | { id: number; type: "error"; message: string };
