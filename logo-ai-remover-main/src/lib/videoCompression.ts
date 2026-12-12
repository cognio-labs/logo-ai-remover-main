import type { CompressPreset } from "./mediaCompression";

export interface WorkerCompressionContext {
  origin: string;
  jobId: string;
  jobToken: string;
  fetcher?: typeof fetch;
}

export interface VideoCompressionResult {
  blob: Blob;
  preset: CompressPreset;
  width?: number;
  height?: number;
  method: "worker-ffmpeg" | "browser-webcodecs";
}

export const VIDEO_PRESET_DETAILS: Record<
  CompressPreset,
  { label: string; crf: number; shortHint: string }
> = {
  high: { label: "High", crf: 22, shortHint: "Crisp quality · ~45–60% smaller" },
  balanced: { label: "Balanced", crf: 27, shortHint: "Best size/quality · ~65–75% smaller" },
  compact: { label: "Compact", crf: 32, shortHint: "Smallest file · 720p cap" },
};

function evenDim(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

function resolveCompressedDimensions(
  width: number,
  height: number,
  preset: CompressPreset,
): { width: number; height: number } {
  if (preset !== "compact") {
    return { width: evenDim(width), height: evenDim(height) };
  }
  const shortSide = Math.min(width, height);
  if (shortSide <= 720) {
    return { width: evenDim(width), height: evenDim(height) };
  }
  const scale = 720 / shortSide;
  return {
    width: evenDim(width * scale),
    height: evenDim(height * scale),
  };
}

function resolveCompressedBitrate(
  sourceBytes: number,
  durationSeconds: number | null,
  width: number,
  height: number,
  fps: number,
  preset: CompressPreset,
): number {
  const safeFps = Math.max(15, Math.min(60, fps || 30));
  const bppFactor = preset === "high" ? 0.08 : preset === "balanced" ? 0.045 : 0.025;
  const maxCap = preset === "high" ? 6_500_000 : preset === "balanced" ? 3_200_000 : 1_600_000;
  const minFloor = preset === "high" ? 450_000 : preset === "balanced" ? 300_000 : 200_000;

  let target = Math.round(width * height * safeFps * bppFactor);
  target = Math.min(target, maxCap);

  if (
    durationSeconds &&
    Number.isFinite(durationSeconds) &&
    durationSeconds > 0.2 &&
    sourceBytes > 0
  ) {
    const sourceTotalBps = (sourceBytes * 8) / durationSeconds;
    const estVideoBps = Math.max(200_000, sourceTotalBps - 128_000);
    const ratioCap = preset === "high" ? 0.62 : preset === "balanced" ? 0.42 : 0.26;
    target = Math.min(target, Math.round(estVideoBps * ratioCap));
  }

  return Math.max(minFloor, target);
}

async function compressViaWorker(
  workerJob: WorkerCompressionContext,
  preset: CompressPreset,
  onProgress?: (pct: number, stage: string) => void,
  signal?: AbortSignal,
): Promise<VideoCompressionResult> {
  const fetcher = workerJob.fetcher ?? fetch;
  const encodedJobId = encodeURIComponent(workerJob.jobId);
  const headers = { "X-Video-Job-Token": workerJob.jobToken };

  onProgress?.(20, `Compressing video (${VIDEO_PRESET_DETAILS[preset].label})...`);
  const prepResponse = await fetcher(
    `${workerJob.origin}/api/video/compress/${encodedJobId}?preset=${encodeURIComponent(preset)}`,
    { method: "POST", headers, signal },
  );

  if (!prepResponse.ok) {
    const payload = (await prepResponse.json().catch(() => null)) as {
      detail?: string;
      error?: string;
    } | null;
    throw new Error(
      payload?.detail || payload?.error || `Worker compression failed (${prepResponse.status}).`,
    );
  }

  const meta = (await prepResponse.json().catch(() => null)) as {
    width?: number;
    height?: number;
  } | null;

  onProgress?.(85, "Downloading compressed MP4...");
  const dlResponse = await fetcher(
    `${workerJob.origin}/api/video/download-compressed/${encodedJobId}?preset=${encodeURIComponent(preset)}`,
    { headers, signal },
  );
  if (!dlResponse.ok) {
    throw new Error(`Could not fetch compressed MP4 (${dlResponse.status}).`);
  }

  const blob = await dlResponse.blob();
  signal?.throwIfAborted();
  if (!blob.size || !blob.type.includes("mp4")) {
    throw new Error("Worker returned an invalid compressed video.");
  }

  onProgress?.(100, "Compressed MP4 ready");
  return {
    blob,
    preset,
    width: meta?.width,
    height: meta?.height,
    method: "worker-ffmpeg",
  };
}

async function compressViaBrowserWebCodecs(
  sourceBlob: Blob,
  preset: CompressPreset,
  onProgress?: (pct: number, stage: string) => void,
  signal?: AbortSignal,
): Promise<VideoCompressionResult> {
  if (
    typeof VideoDecoder === "undefined" ||
    typeof VideoEncoder === "undefined" ||
    typeof OffscreenCanvas === "undefined"
  ) {
    throw new Error("Browser video compression requires Chrome or Edge with WebCodecs support.");
  }

  onProgress?.(6, "Analyzing processed video...");
  const [
    {
      ALL_FORMATS,
      BlobSource,
      BufferTarget,
      CanvasSource,
      EncodedAudioPacketSource,
      EncodedPacketSink,
      Input,
      Mp4OutputFormat,
      Output,
      VideoSampleSink,
      canEncodeVideo,
    },
    { resolveVideoMetadata },
    { canCopyAudioCodecToMp4, normalizePacketTimestamp, applyVideoExportDecoderColorSpace },
    { createVideoDecodeStats, iterateVideoSamplesWithDecoderRecovery },
    { beginReclaimableVideoEncoding, createCodecReclaimStats },
  ] = await Promise.all([
    import("mediabunny"),
    import("@/lib/gwr-engine/video/videoMetadata.js"),
    import("@/lib/gwr-engine/video/videoExport.js"),
    import("@/lib/gwr-engine/video/videoDecodeRecovery.js"),
    import("@/lib/gwr-engine/video/videoCodecReclaim.js"),
  ]);

  signal?.throwIfAborted();
  const input = new Input({
    source: new BlobSource(sourceBlob),
    formats: ALL_FORMATS,
  });

  let output: InstanceType<typeof Output> | null = null;
  const codecReclaimStats = createCodecReclaimStats();
  const endReclaimable = beginReclaimableVideoEncoding(codecReclaimStats);
  let audioCopyPromise: Promise<void> | null = null;

  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) {
      throw new Error("No video track found in processed MP4.");
    }

    const metadata = await resolveVideoMetadata(input, videoTrack);
    const { width: targetW, height: targetH } = resolveCompressedDimensions(
      metadata.width,
      metadata.height,
      preset,
    );
    const bitrate = resolveCompressedBitrate(
      sourceBlob.size,
      metadata.duration,
      targetW,
      targetH,
      metadata.frameRate,
      preset,
    );

    let encodingConfig: {
      codec: "avc";
      bitrate: number;
      alpha: "discard";
      keyFrameInterval: number;
      latencyMode: "quality" | "realtime";
      bitrateMode: "variable";
      hardwareAcceleration: "no-preference" | "prefer-hardware";
      contentHint: "detail";
      onEncodedPacket: typeof applyVideoExportDecoderColorSpace;
    } = {
      codec: "avc",
      bitrate,
      alpha: "discard",
      keyFrameInterval: 2,
      latencyMode: "quality",
      bitrateMode: "variable",
      hardwareAcceleration: "no-preference",
      contentHint: "detail",
      onEncodedPacket: applyVideoExportDecoderColorSpace,
    };

    if (
      !(await canEncodeVideo("avc", {
        width: targetW,
        height: targetH,
        bitrate: encodingConfig.bitrate,
        latencyMode: encodingConfig.latencyMode,
        bitrateMode: encodingConfig.bitrateMode,
        hardwareAcceleration: encodingConfig.hardwareAcceleration,
        contentHint: encodingConfig.contentHint,
      }))
    ) {
      encodingConfig = {
        ...encodingConfig,
        latencyMode: "realtime",
        hardwareAcceleration: "prefer-hardware",
      };
    }

    const canvas = new OffscreenCanvas(targetW, targetH);
    const ctx = canvas.getContext("2d", { willReadFrequently: false });
    if (!ctx) {
      throw new Error("Could not initialize offscreen canvas for video compression.");
    }

    const target = new BufferTarget();
    const format = new Mp4OutputFormat({ fastStart: "in-memory" });
    output = new Output({ format, target });
    const source = new CanvasSource(canvas, encodingConfig);
    output.addVideoTrack(source, { frameRate: metadata.frameRate });

    // Copy original audio track untouched if compatible with MP4
    const audioTrack = await input.getPrimaryAudioTrack().catch(() => null);
    let audioSource: InstanceType<typeof EncodedAudioPacketSource> | null = null;
    let audioMeta: { decoderConfig?: AudioDecoderConfig } | null = null;
    if (audioTrack) {
      const audioCodec = await audioTrack.getCodec().catch(() => null);
      if (canCopyAudioCodecToMp4(format, audioCodec)) {
        audioSource = new EncodedAudioPacketSource(audioCodec!);
        output.addAudioTrack(audioSource);
        const decoderConfig = await audioTrack.getDecoderConfig().catch(() => null);
        audioMeta = { decoderConfig: decoderConfig ?? undefined };
      }
    }

    await output.start();

    if (audioSource && audioTrack) {
      const sink = new EncodedPacketSink(audioTrack);
      const startTs = metadata.firstTimestamp || 0;
      audioCopyPromise = (async () => {
        try {
          for await (const packet of sink.packets()) {
            const normalized = normalizePacketTimestamp(packet, startTs);
            if (!normalized) continue;
            await audioSource!.add(normalized, audioMeta ?? undefined);
          }
        } finally {
          audioSource!.close();
        }
      })();
      audioCopyPromise.catch(() => {});
    }

    const decodeStats = createVideoDecodeStats();
    const samples = iterateVideoSamplesWithDecoderRecovery(() => new VideoSampleSink(videoTrack), {
      stats: decodeStats,
      signal: (signal ?? null) as never,
      codecReclaimStats: codecReclaimStats as never,
    });

    const fallbackDuration = metadata.frameRate > 0 ? 1 / metadata.frameRate : 1 / 30;
    const frameEstimate =
      metadata.frameCountEstimate ||
      Math.max(1, Math.round((metadata.duration || 1) * metadata.frameRate));
    let processedFrames = 0;
    let lastTimestamp = -Infinity;
    let lastReportedAt = 0;

    for await (const sample of samples) {
      let timestamp = Math.max(0, sample.timestamp - (metadata.firstTimestamp || 0));
      if (timestamp <= lastTimestamp) {
        timestamp = lastTimestamp + fallbackDuration;
      }
      const duration =
        Number.isFinite(sample.duration) && sample.duration > 0
          ? sample.duration
          : fallbackDuration;

      try {
        signal?.throwIfAborted();
        sample.draw(ctx, 0, 0, targetW, targetH);
      } finally {
        sample.close();
      }

      signal?.throwIfAborted();
      await source.add(timestamp, duration);
      lastTimestamp = timestamp;
      processedFrames++;

      const now = performance.now();
      if (now - lastReportedAt >= 90 || processedFrames === frameEstimate) {
        lastReportedAt = now;
        const pct = Math.min(
          96,
          Math.max(10, Math.round(10 + (processedFrames / frameEstimate) * 85)),
        );
        onProgress?.(pct, `Compressing video (${VIDEO_PRESET_DETAILS[preset].label})...`);
      }
    }

    source.close();
    await audioCopyPromise;
    signal?.throwIfAborted();
    onProgress?.(98, "Finalizing compressed MP4...");
    await output.finalize();

    if (!target.buffer) {
      throw new Error("Browser video compression produced an empty output.");
    }

    const blob = new Blob([target.buffer], { type: "video/mp4" });
    onProgress?.(100, "Compressed MP4 ready");
    return {
      blob,
      preset,
      width: targetW,
      height: targetH,
      method: "browser-webcodecs",
    };
  } catch (err) {
    if (output && output.state !== "finalized" && output.state !== "canceled") {
      await output.cancel().catch(() => {});
    }
    throw err;
  } finally {
    endReclaimable();
    input.dispose();
    await audioCopyPromise?.catch(() => {});
  }
}

export async function compressProcessedVideo(
  cleanBlob: Blob,
  preset: CompressPreset,
  options: {
    workerJob?: WorkerCompressionContext | null;
    onProgress?: (pct: number, stage: string) => void;
    signal?: AbortSignal;
  } = {},
): Promise<VideoCompressionResult> {
  const { workerJob, onProgress, signal } = options;
  signal?.throwIfAborted();

  if (workerJob?.origin && workerJob?.jobId && workerJob?.jobToken) {
    try {
      return await compressViaWorker(workerJob, preset, onProgress, signal);
    } catch (err) {
      if (signal?.aborted) throw err;
      // Fall back to in-browser WebCodecs compression if worker job expired or unreachable
    }
  }

  return compressViaBrowserWebCodecs(cleanBlob, preset, onProgress, signal);
}
