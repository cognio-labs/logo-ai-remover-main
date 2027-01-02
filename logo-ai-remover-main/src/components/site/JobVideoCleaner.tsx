"use client";
import { emitToolEvent } from "@/lib/tool-events";
import { takePendingFiles } from "@/lib/pending-files";

import { accountFetch } from "@/components/account/AccountPanel";
import { useUserStore } from "@/lib/userStore";
import { saveMediaBlob } from "@/lib/historyDb";
import * as React from "react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Copy,
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Upload,
  UploadCloud,
  Volume2,
  VolumeX,
  Sparkles,
  AlertTriangle,
  Columns2,
  Minimize2,
} from "lucide-react";
import { toast } from "sonner";
import {
  COMPRESS_PRESET_LABELS,
  formatFileSize,
  formatSavingsPercent,
  type CompressPreset,
} from "@/lib/mediaCompression";
import {
  VIDEO_PRESET_DETAILS,
  compressProcessedVideo,
  type WorkerCompressionContext,
} from "@/lib/videoCompression";
import {
  createProcessedFramePreview,
  preloadGeminiVideoEngine,
  processWithGeminiEngine,
} from "@/lib/geminiVideoEngine";
import { ProcessingDots } from "@/components/ui/ProcessingDots";

const VideoCompareSlider = dynamic(
  () => import("@/components/site/VideoCompareSlider").then((m) => m.VideoCompareSlider),
  { ssr: false },
);
const CuteShapesLoader = dynamic(() => import("@/components/site/CuteShapesLoader"), {
  ssr: false,
});

/** Matches COMPLETION_MS in CuteShapesLoader, which stays out of the initial bundle. */
const COMPLETION_ANIMATION_MS = 3800;

function captureVideoFrameCanvas(video: HTMLVideoElement | null): HTMLCanvasElement | null {
  if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}
type Point = [number, number];
type Selection = [number, number, number, number];
type WorkerResponse = {
  detail?: string;
  error?: string;
  origin?: string;
  ok?: boolean;
  ffmpeg?: boolean;
  job_id?: string;
  job_token?: string;
  state?: string;
  progress?: number;
  stage?: string;
  frames_processed?: number;
  quality?: {
    frames_processed: number;
    decoded_frames_verified: number;
    total_frames: number;
    method?: string;
    watermark_box?: [number, number, number, number];
    width?: number;
    height?: number;
  };
  log_tail?: string[];
};

const ACCEPT = "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.mkv,.avi,.m4v";

function fmt(t: number): string {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

async function readWorkerResponse(response: Response): Promise<WorkerResponse | null> {
  return (await response.json().catch(() => null)) as WorkerResponse | null;
}

function workerError(response: Response, payload: WorkerResponse | null, fallback: string): Error {
  return new Error(payload?.detail || payload?.error || `${fallback} (HTTP ${response.status}).`);
}

export function JobVideoCleaner() {
  const npmCommand =
    typeof navigator !== "undefined" && /Windows/i.test(navigator.userAgent) ? "npm.cmd" : "npm";
  const workerCommand = `${npmCommand} run worker`;
  const accountRequestKey = useRef<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  const [origUrl, setOrigUrl] = useState<string | null>(null);
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);
  const [cleanBlob, setCleanBlob] = useState<Blob | null>(null);
  const [workerJobContext, setWorkerJobContext] = useState<WorkerCompressionContext | null>(null);
  const [compressPreset, setCompressPreset] = useState<CompressPreset>("balanced");
  const [isCompressingVideo, setIsCompressingVideo] = useState(false);
  const [compressProgress, setCompressProgress] = useState(0);
  const [compressStage, setCompressStage] = useState("");
  const [compressedVideos, setCompressedVideos] = useState<
    Partial<Record<CompressPreset, { blob: Blob; url: string; size: number }>>
  >({});
  const [framePreviewUrl, setFramePreviewUrl] = useState<string | null>(null);
  const [resultNote, setResultNote] = useState<string | null>(null);
  const [watermarkRegion, setWatermarkRegion] = useState<
    | {
        x: number;
        y: number;
        width: number;
        height: number;
      }
    | undefined
  >(undefined);
  const [previewLayout] = useState<"side-by-side" | "up-down">("side-by-side");

  const processingControllerRef = useRef<AbortController | null>(null);
  const compressControllerRef = useRef<AbortController | null>(null);
  const origUrlRef = useRef<string | null>(null);
  const cleanUrlRef = useRef<string | null>(null);
  const framePreviewRef = useRef<string | null>(null);
  const compressedVideosRef = useRef<
    Partial<Record<CompressPreset, { blob: Blob; url: string; size: number }>>
  >({});
  const syncLockRef = useRef<boolean>(false);

  const [manual, setManual] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [videoRatio, setVideoRatio] = useState(0);
  const [previewError, setPreviewError] = useState(false);
  const selectionStart = useRef<Point | null>(null);

  const [dragOver, setDragOver] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seekValue, setSeekValue] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  // Processing State
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSettlingResult, setIsSettlingResult] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [processingVisual, setProcessingVisual] = useState<{
    canvas: HTMLCanvasElement | null;
    width: number;
    height: number;
  } | null>(null);
  const [cleanMode, setCleanMode] = useState<"clean" | "crop">("clean");
  const [isDone, setIsDone] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Ready to process.");
  const [progress, setProgress] = useState(0);
  const [isError, setIsError] = useState(false);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const origVideoRef = useRef<HTMLVideoElement>(null);
  const secondVideoRef = useRef<HTMLVideoElement>(null);
  const capturedFrameRef = useRef<{
    canvas: HTMLCanvasElement;
    width: number;
    height: number;
  } | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  const clearCompressedVideos = useCallback(() => {
    compressControllerRef.current?.abort();
    compressControllerRef.current = null;
    const prev = compressedVideosRef.current;
    Object.values(prev).forEach((entry) => {
      if (entry?.url) URL.revokeObjectURL(entry.url);
    });
    compressedVideosRef.current = {};
    setCompressedVideos({});
    setIsCompressingVideo(false);
    setCompressProgress(0);
    setCompressStage("");
  }, []);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      processingControllerRef.current?.abort();
      compressControllerRef.current?.abort();
      if (origUrlRef.current) {
        URL.revokeObjectURL(origUrlRef.current);
        origUrlRef.current = null;
      }
      if (cleanUrlRef.current) {
        URL.revokeObjectURL(cleanUrlRef.current);
        cleanUrlRef.current = null;
      }
      Object.values(compressedVideosRef.current).forEach((entry) => {
        if (entry?.url) URL.revokeObjectURL(entry.url);
      });
      if (framePreviewRef.current) URL.revokeObjectURL(framePreviewRef.current);
    };
  }, []);

  const clearFramePreview = useCallback(() => {
    const stale = framePreviewRef.current;
    framePreviewRef.current = null;
    setFramePreviewUrl(null);
    if (stale) {
      window.setTimeout(() => URL.revokeObjectURL(stale), 1500);
    }
  }, []);

  useEffect(() => {
    if (!origUrl) return;
    let cancelled = false;
    const testVideo = document.createElement("video");
    testVideo.preload = "auto";
    testVideo.muted = true;
    testVideo.playsInline = true;
    testVideo.src = origUrl;
    const onMeta = () => {
      if (cancelled) return;
      if (testVideo.videoWidth && testVideo.videoHeight) {
        setVideoRatio(testVideo.videoWidth / testVideo.videoHeight);
        setDuration(testVideo.duration || 0);
      }
    };
    const onFrameReady = () => {
      if (cancelled) return;
      onMeta();
      const snap = captureVideoFrameCanvas(testVideo);
      if (snap && !capturedFrameRef.current) {
        capturedFrameRef.current = {
          canvas: snap,
          width: testVideo.videoWidth,
          height: testVideo.videoHeight,
        };
        // Upgrade once with authentic video frame colors if processing started before decode finished
        setProcessingVisual((prev) =>
          prev && !prev.canvas
            ? { canvas: snap, width: testVideo.videoWidth, height: testVideo.videoHeight }
            : prev,
        );
      }
    };
    testVideo.addEventListener("loadedmetadata", onMeta);
    testVideo.addEventListener("loadeddata", onFrameReady);
    return () => {
      cancelled = true;
      testVideo.removeEventListener("loadedmetadata", onMeta);
      testVideo.removeEventListener("loadeddata", onFrameReady);
      testVideo.removeAttribute("src");
      testVideo.load();
    };
  }, [origUrl]);

  // Load Video File (allow any video size for browser WebCodecs processing)
  const loadFile = useCallback(
    (f: File) => {
      const ok =
        /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(f.name) || (f.type && f.type.startsWith("video/"));
      if (!ok) {
        toast.error("Unsupported video format. Choose an MP4, MOV, WebM, MKV, AVI or M4V video.");
        return;
      }
      if (!f.size) {
        toast.error("This file is empty. Choose a video with footage.");
        return;
      }

      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      processingControllerRef.current?.abort();
      processingControllerRef.current = null;
      clearFramePreview();
      clearCompressedVideos();
      selectionStart.current = null;
      capturedFrameRef.current = null;
      void import("@/components/site/CuteShapesLoader");

      if (origUrlRef.current) URL.revokeObjectURL(origUrlRef.current);
      if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current);

      const url = URL.createObjectURL(f);
      origUrlRef.current = url;
      cleanUrlRef.current = null;
      setFile(f);
      accountRequestKey.current = crypto.randomUUID();
      setOrigUrl(url);
      setCleanUrl(null);
      setCleanBlob(null);
      setWorkerJobContext(null);
      setProcessingVisual(null);
      setManual(false);
      setSelection(null);
      setVideoRatio(0);
      setPreviewError(false);
      setIsMuted(true);
      setIsDone(false);
      setIsSettlingResult(false);
      setIsProcessing(false);
      setIsError(false);
      setErrorDetails(null);
      setProgress(0);
      setCurrentTime(0);
      setSeekValue(0);
      setIsPlaying(false);
      setStatusMsg("Preparing video upload");
    },
    [clearFramePreview, clearCompressedVideos],
  );

  // A video picked on the home page arrives here once.
  useEffect(() => {
    const [picked] = takePendingFiles();
    if (!picked) return;
    emitToolEvent("upload_started", "gemini-video-watermark-remover");
    loadFile(picked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clipboard Paste Handler (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      const clipFiles = Array.from(e.clipboardData?.files || []);
      const vidFile = clipFiles.find(
        (f) => f.type.startsWith("video/") || /\.(mp4|mov|webm|avi|mkv)$/i.test(f.name),
      );
      if (vidFile) {
        e.preventDefault();
        loadFile(vidFile);
        return;
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [loadFile]);

  useEffect(() => {
    if (!origUrl || manual || isDone) return;
    const v1 = origVideoRef.current;
    const v2 = secondVideoRef.current;
    if (!v1 || !v2) return;
    let cancelled = false;

    const startBothSynced = () => {
      if (cancelled) return;
      if (v1.readyState < 2 || v2.readyState < 2) return;
      if (Math.abs(v1.currentTime - v2.currentTime) > 0.02) {
        const minT = Math.min(v1.currentTime, v2.currentTime);
        v1.currentTime = minT;
        v2.currentTime = minT;
      }
      Promise.all([v1.play(), v2.play()])
        .then(() => {
          if (!cancelled) setIsPlaying(true);
        })
        .catch(() => {});
    };

    if (v1.readyState >= 2 && v2.readyState >= 2) {
      v1.currentTime = 0;
      v2.currentTime = 0;
      startBothSynced();
    } else {
      v1.pause();
      v2.pause();
      v1.currentTime = 0;
      v2.currentTime = 0;
      v1.addEventListener("canplay", startBothSynced);
      v2.addEventListener("canplay", startBothSynced);
    }

    return () => {
      cancelled = true;
      v1.removeEventListener("canplay", startBothSynced);
      v2.removeEventListener("canplay", startBothSynced);
    };
  }, [origUrl, previewLayout, manual, isDone]);

  // Continuous 60fps requestAnimationFrame lockstep sync while upload/processing frames play
  useEffect(() => {
    if (!origUrl || manual || isDone || !isPlaying) return;
    let rafId = 0;
    const syncStep = () => {
      const v1 = origVideoRef.current;
      const v2 = secondVideoRef.current;
      if (v1 && v2 && !v1.seeking && !v2.seeking && Number.isFinite(v2.duration)) {
        if (v1.paused !== v2.paused) {
          if (v1.paused) v2.pause();
          else v2.play().catch(() => {});
        }
        if (Math.abs(v2.currentTime - v1.currentTime) > 0.025) {
          v2.currentTime = Math.min(v1.currentTime, v2.duration);
        }
      }
      if (v1 && Number.isFinite(v1.duration) && v1.duration > 0 && !v1.seeking) {
        setCurrentTime(v1.currentTime);
        setSeekValue(Math.round((v1.currentTime / v1.duration) * 1000));
      }
      rafId = requestAnimationFrame(syncStep);
    };
    rafId = requestAnimationFrame(syncStep);
    return () => cancelAnimationFrame(rafId);
  }, [origUrl, manual, isDone, isPlaying, previewLayout]);

  // Synchronized Playback
  const playBoth = () => {
    const v1 = origVideoRef.current;
    const v2 = secondVideoRef.current;
    if (v1) {
      v1.play().catch(() => {});
    }
    if (v2) {
      v2.play().catch(() => {});
    }
    setIsPlaying(true);
  };

  const pauseBoth = () => {
    origVideoRef.current?.pause();
    secondVideoRef.current?.pause();
    setIsPlaying(false);
  };

  const togglePlay = () => {
    const video = origVideoRef.current;
    if (!video) return;
    if (video.paused) {
      playBoth();
    } else {
      pauseBoth();
    }
  };

  const handleTimeUpdate = () => {
    const v1 = origVideoRef.current;
    const v2 = secondVideoRef.current;
    if (!v1) return;
    setCurrentTime(v1.currentTime);
    const dur = v1.duration || 0;
    if (dur > 0) {
      setSeekValue(Math.round((v1.currentTime / dur) * 1000));
    }
    if (
      v2 &&
      !syncLockRef.current &&
      !v2.seeking &&
      Number.isFinite(v2.duration) &&
      Math.abs(v2.currentTime - v1.currentTime) > 0.04
    ) {
      syncLockRef.current = true;
      v2.currentTime = Math.min(v1.currentTime, v2.duration);
      requestAnimationFrame(() => {
        syncLockRef.current = false;
      });
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setSeekValue(val);
    const v1 = origVideoRef.current;
    const v2 = secondVideoRef.current;
    const dur = v1?.duration || 0;
    const targetTime = (val / 1000) * dur;
    if (v1) v1.currentTime = targetTime;
    if (v2 && Number.isFinite(v2.duration)) v2.currentTime = Math.min(targetTime, v2.duration);
    setCurrentTime(targetTime);
  };

  const toggleMute = () => {
    const video = origVideoRef.current;
    if (video) {
      video.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const resetState = () => {
    if (settleTimerRef.current) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    pauseBoth();
    clearFramePreview();
    clearCompressedVideos();
    processingControllerRef.current?.abort();
    processingControllerRef.current = null;
    capturedFrameRef.current = null;
    if (origUrlRef.current) URL.revokeObjectURL(origUrlRef.current);
    if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current);
    origUrlRef.current = null;
    cleanUrlRef.current = null;
    setFile(null);
    setOrigUrl(null);
    setCleanUrl(null);
    setCleanBlob(null);
    setWorkerJobContext(null);
    setProcessingVisual(null);
    setManual(false);
    setSelection(null);
    setVideoRatio(0);
    setIsDone(false);
    setIsSettlingResult(false);
    setIsProcessing(false);
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
    setSeekValue(0);
    setStatusMsg("Ready to process.");
    setIsError(false);
    setErrorDetails(null);
  };

  const handleCancel = () => {
    if (settleTimerRef.current) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    // The export already exists: skip the closing animation and keep it
    if (isSettlingResult) {
      setIsSettlingResult(false);
      return;
    }
    processingControllerRef.current?.abort();
    processingControllerRef.current = null;
    clearFramePreview();
    setIsSettlingResult(false);
    setIsProcessing(false);
    setProgress(0);
    setStatusMsg("Processing cancelled.");
    toast.info("Video processing cancelled.");
  };

  // When a video is loaded, bring the preview cards fully into view so Original and Processed are both visible.
  // Runs again once the clip's real aspect ratio is known, because that changes the card heights.
  const hasVideoRatio = videoRatio > 0;
  useEffect(() => {
    if (!origUrl) return;
    const timer = window.setTimeout(() => {
      const card = document.getElementById("gemini-video-upload-card");
      // scrollTo (not scrollIntoView) so the site-wide 84px scroll-padding does not push the cards off screen.
      if (card)
        window.scrollTo({
          top: card.getBoundingClientRect().top + window.scrollY - 8,
          behavior: "smooth",
        });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [origUrl, hasVideoRatio]);

  const handleProcess = async (position?: Selection) => {
    if (!file || !origUrl || processingControllerRef.current) return;
    if (settleTimerRef.current) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    const controller = new AbortController();
    const { signal } = controller;
    processingControllerRef.current = controller;

    // Capture the active video frame BEFORE switching to the 3D ocean-flow loader
    const activeVideo = origVideoRef.current ?? secondVideoRef.current;
    const snapCanvas =
      captureVideoFrameCanvas(origVideoRef.current) ||
      captureVideoFrameCanvas(secondVideoRef.current) ||
      capturedFrameRef.current?.canvas ||
      null;
    const vw =
      activeVideo?.videoWidth ||
      snapCanvas?.width ||
      capturedFrameRef.current?.width ||
      Math.round((videoRatio > 0 ? videoRatio : 16 / 9) * 720);
    const vh =
      activeVideo?.videoHeight || snapCanvas?.height || capturedFrameRef.current?.height || 720;
    setProcessingVisual({ canvas: snapCanvas, width: vw, height: vh });

    pauseBoth();
    clearFramePreview();
    clearCompressedVideos();
    if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current);
    cleanUrlRef.current = null;
    setCleanUrl(null);
    setCleanBlob(null);
    setWorkerJobContext(null);
    setWatermarkRegion(undefined);
    setResultNote(null);
    setIsDone(false);
    setIsSettlingResult(false);
    setShowCompare(false);
    setIsProcessing(true);
    setIsError(false);
    setErrorDetails(null);
    setProgress(2);

    setStatusMsg("Preparing video...");
    emitToolEvent("tool_started", "gemini-video-watermark-remover");
    let workerOrigin: string | null = null;
    let checkingConnection = false;
    let browserRejectionMessage: string | null = null;

    const finalizeCleanBlob = (
      blob: Blob,
      qualityLabel: string,
      workerCtx: WorkerCompressionContext | null = null,
    ) => {
      const cleanBlobUrl = URL.createObjectURL(blob);
      if (cleanUrlRef.current) URL.revokeObjectURL(cleanUrlRef.current);
      cleanUrlRef.current = cleanBlobUrl;
      setCleanUrl(cleanBlobUrl);
      setCleanBlob(blob);
      setWorkerJobContext(workerCtx);
      setManual(false);
      setIsDone(true);
      setIsSettlingResult(true);
      setProgress(100);
      setStatusMsg("Processing complete. Review the result before downloading.");
      emitToolEvent("processing_completed", "gemini-video-watermark-remover");
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        setIsSettlingResult(false);
        settleTimerRef.current = null;
        toast.success("Done ✓");
      }, COMPLETION_ANIMATION_MS);

      try {
        const newJob = useUserStore.getState().addJob({
          file_name: file.name,
          file_type: "video",
          tool_name: "Video Cleaner",
          status: "completed",
          quality: qualityLabel,
          credits_used: 0,
        });
        saveMediaBlob(newJob.id, blob);
      } catch {
        // The processed MP4 remains available if local history storage fails.
      }
      setCurrentTime(0);
      setSeekValue(0);
      setIsPlaying(false);
    };

    try {
      // Load the browser engine in parallel with the worker probe so a fallback starts instantly.
      preloadGeminiVideoEngine();

      // Eagerly compute a single-frame cleaned preview so the Processed card shows clean output immediately
      const currentVideo = origVideoRef.current;
      if (currentVideo && currentVideo.videoWidth > 0 && currentVideo.readyState >= 2) {
        createProcessedFramePreview(currentVideo)
          .then((preview) => {
            if (!signal.aborted && preview.applied && preview.url) {
              setFramePreviewUrl(preview.url);
            }
          })
          .catch(() => {});
      }

      // Priority 1: Check if fast FFmpeg Python worker is online and healthy
      let usedWorker = false;
      try {
        // Probe quickly: an unreachable worker must not delay the in-browser engine.
        const probeSignal = AbortSignal.any([signal, AbortSignal.timeout(1500)]);
        const config = await fetch("/api/video-worker", {
          signal: probeSignal,
          cache: "no-store",
        }).catch(() => null);
        const worker = config?.ok ? await readWorkerResponse(config) : null;
        if (worker?.origin) {
          checkingConnection = true;
          const healthResponse = await accountFetch(`${worker.origin}/health`, {
            signal: AbortSignal.any([signal, AbortSignal.timeout(2000)]),
            cache: "no-store",
          }).catch(() => null);
          const health = healthResponse?.ok ? await readWorkerResponse(healthResponse) : null;
          checkingConnection = false;
          if (health?.ok && health.ffmpeg === true) {
            workerOrigin = worker.origin;
            setStatusMsg("Uploading video to fast engine...");
            const form = new FormData();
            form.append("file", file);
            form.append("request_key", accountRequestKey.current ?? crypto.randomUUID());
            form.append("mode", cleanMode);
            if (position) form.append("manual_box", JSON.stringify(position));
            const response = await accountFetch(`${workerOrigin}/api/video/process`, {
              method: "POST",
              body: form,
              signal,
            });
            const job = await readWorkerResponse(response);
            if (!response.ok || !job?.job_id) {
              throw workerError(response, job, "The worker could not accept the video");
            }
            if (!job.job_token)
              throw new Error("This worker requires the current video cleaner release.");

            const jobId = encodeURIComponent(job.job_id);
            const options = { signal, headers: { "X-Video-Job-Token": job.job_token } };
            while (true) {
              await new Promise((resolve) => setTimeout(resolve, 250));
              signal.throwIfAborted();
              const statusResponse = await accountFetch(
                `${workerOrigin}/api/video/status/${jobId}`,
                options,
              );
              const status = await readWorkerResponse(statusResponse);
              if (!statusResponse.ok || !status) {
                throw workerError(statusResponse, status, "The worker could not retrieve this job");
              }
              if (status.state === "error")
                throw new Error(status.error || "Video processing failed.");
              if (status.state === "done") {
                const quality = status.quality;
                if (
                  !quality ||
                  quality.total_frames < 1 ||
                  quality.frames_processed !== quality.total_frames ||
                  quality.decoded_frames_verified !== quality.total_frames
                ) {
                  throw new Error("The worker did not verify every export frame.");
                }
                if (quality.watermark_box && quality.width && quality.height) {
                  const [bx, by, bw, bh] = quality.watermark_box;
                  const region = {
                    x: bx / quality.width,
                    y: by / quality.height,
                    width: bw / quality.width,
                    height: bh / quality.height,
                  };
                  setWatermarkRegion(region);
                }
                if (
                  quality.method === "calibrated-opaque-inpainting" ||
                  quality.method === "manual-box-inpainting"
                ) {
                  setResultNote(
                    "The worker estimated covered pixels from nearby detail. Review the restored texture and edges.",
                  );
                }
                break;
              }
              setProgress(Math.min(99, Math.max(2, status.progress ?? 0)));
              setStatusMsg(
                status.stage ||
                  (status.state === "queued" ? "Waiting for the worker" : "Removing watermark..."),
              );
            }

            setProgress(99);
            setStatusMsg("Finalizing video...");
            const result = await accountFetch(
              `${workerOrigin}/api/video/download/${jobId}`,
              options,
            );
            if (!result.ok) {
              throw workerError(
                result,
                await readWorkerResponse(result),
                "The worker could not download this MP4",
              );
            }
            const blob = await result.blob();
            signal.throwIfAborted();
            if (!blob.size) throw new Error("The worker returned an empty MP4.");
            if (blob.type !== "video/mp4")
              throw new Error("The worker returned an unexpected file type.");
            finalizeCleanBlob(blob, "Original resolution MP4", {
              origin: workerOrigin,
              jobId: job.job_id,
              jobToken: job.job_token,
            });
            usedWorker = true;
            return;
          }
        }
      } catch (workerErr) {
        if (signal.aborted || processingControllerRef.current !== controller) return;
        console.info("[GWR-WORKER-FALLBACK]", workerErr);
      }

      // Priority 2: Fallback to local browser WebCodecs engine if worker is unavailable
      const canUseBrowserEngine =
        !position &&
        cleanMode === "clean" &&
        typeof VideoDecoder !== "undefined" &&
        typeof VideoEncoder !== "undefined" &&
        typeof OffscreenCanvas !== "undefined";

      if (canUseBrowserEngine) {
        try {
          const browserResult = await processWithGeminiEngine(
            file,
            (prog) => {
              setProgress(Math.min(99, Math.max(2, Math.round(prog.progress * 100))));
              setStatusMsg(prog.message || "Removing watermark...");
            },
            signal,
            (blob) => {
              if (signal.aborted) return;
              const prev = framePreviewRef.current;
              const nextUrl = URL.createObjectURL(blob);
              framePreviewRef.current = nextUrl;
              setFramePreviewUrl(nextUrl);
              if (prev) {
                window.setTimeout(() => URL.revokeObjectURL(prev), 1500);
              }
            },
          );
          signal.throwIfAborted();
          if (browserResult.watermarkRegion) {
            setWatermarkRegion(browserResult.watermarkRegion);
          }
          finalizeCleanBlob(browserResult.blob, "Browser-processed MP4");
          return;
        } catch (browserErr) {
          if (signal.aborted || processingControllerRef.current !== controller) return;
          clearFramePreview();
          const msg = browserErr instanceof Error ? browserErr.message : String(browserErr);
          const isDetectionReject =
            /未检测到|没有检测到|置信度|no watermark|matches the original|unchanged/i.test(msg);
          console.info("[GWR-VID-DIAG]", {
            stage: "browser-video-engine",
            classification: isDetectionReject ? "low-confidence" : "processing-fallback",
            fileBytes: file.size,
            mimeType: file.type || "unknown",
            reason: msg.slice(0, 120),
          });
          if (isDetectionReject) {
            browserRejectionMessage = "No confident Gemini sparkle was detected in this video.";
          }
          throw browserErr;
        }
      }

      throw new Error(
        "No processing engine is available. Start the video worker or use a WebCodecs-compatible browser.",
      );
    } catch (error) {
      if (signal.aborted || processingControllerRef.current !== controller) return;
      if (browserRejectionMessage && checkingConnection) {
        setIsError(true);
        setErrorDetails(browserRejectionMessage);
        setStatusMsg("Processing failed");
        emitToolEvent("processing_failed", "gemini-video-watermark-remover");
        toast.error("No Gemini sparkle detected.");
        return;
      }
      const isConnectionError =
        checkingConnection && error instanceof TypeError && /fetch|network/i.test(error.message);

      const localWorker = workerOrigin?.startsWith("http://127.0.0.1");
      const details = isConnectionError
        ? localWorker
          ? `The video worker at ${workerOrigin} is unreachable. Start it with ${workerCommand} or ${npmCommand} run dev:all.`
          : "The video worker is unreachable. Try again in a moment."
        : error instanceof Error
          ? error.message
          : "Unable to process this video.";
      setIsError(true);
      setErrorDetails(details);
      setStatusMsg("Processing failed");
      emitToolEvent("processing_failed", "gemini-video-watermark-remover");
      toast.error(isConnectionError ? "Video worker is offline." : "Video processing failed.");
    } finally {
      if (processingControllerRef.current === controller) {
        processingControllerRef.current = null;
        clearFramePreview();
        setIsProcessing(false);
      }
    }
  };

  const selectionPoint = (event: React.PointerEvent<HTMLDivElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    const clamp = (value: number) => Math.max(0, Math.min(1, value));
    return [
      clamp((event.clientX - rect.left) / rect.width),
      clamp((event.clientY - rect.top) / rect.height),
    ];
  };

  const updateSelection = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!selectionStart.current) return;
    const [startX, startY] = selectionStart.current;
    const [x, y] = selectionPoint(event);
    setSelection([
      Math.min(startX, x),
      Math.min(startY, y),
      Math.abs(x - startX),
      Math.abs(y - startY),
    ]);
  };

  const triggerVideoDownload = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCompressVideoDownload = async () => {
    if (!file || !cleanBlob) return;
    const baseName = file.name.replace(/\.[^/.]+$/, "");
    const existing = compressedVideos[compressPreset];
    if (existing) {
      emitToolEvent("download_requested", "gemini-video-watermark-remover");
      triggerVideoDownload(existing.url, `cleaned-${baseName}-compressed-${compressPreset}.mp4`);
      const pct = formatSavingsPercent(cleanBlob.size, existing.size);
      toast.success(
        pct !== null && pct > 0
          ? `Downloaded compressed MP4 (${formatFileSize(existing.size)} · ${pct}% smaller).`
          : `Downloaded compressed MP4 (${formatFileSize(existing.size)}).`,
      );
      return;
    }
    if (isCompressingVideo) return;

    const controller = new AbortController();
    compressControllerRef.current = controller;
    setIsCompressingVideo(true);
    setCompressProgress(5);
    setCompressStage(`Preparing ${VIDEO_PRESET_DETAILS[compressPreset].label} compression...`);

    try {
      const result = await compressProcessedVideo(cleanBlob, compressPreset, {
        workerJob: workerJobContext ? { ...workerJobContext, fetcher: accountFetch } : null,
        onProgress: (pct, stage) => {
          setCompressProgress(pct);
          setCompressStage(stage);
        },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      const compressedUrl = URL.createObjectURL(result.blob);
      const entry = { blob: result.blob, url: compressedUrl, size: result.blob.size };
      compressedVideosRef.current = { ...compressedVideosRef.current, [compressPreset]: entry };
      setCompressedVideos((prev) => ({ ...prev, [compressPreset]: entry }));

      const outName = `cleaned-${baseName}-compressed-${compressPreset}.mp4`;
      emitToolEvent("download_requested", "gemini-video-watermark-remover");
      triggerVideoDownload(compressedUrl, outName);

      const pct = formatSavingsPercent(cleanBlob.size, entry.size);
      toast.success(
        pct !== null && pct > 0
          ? `Downloaded ${outName} (${formatFileSize(entry.size)} · ${pct}% smaller).`
          : `Downloaded ${outName} (${formatFileSize(entry.size)}).`,
      );
    } catch (err) {
      if (controller.signal.aborted) return;
      toast.error(err instanceof Error ? err.message : "Could not compress video.");
    } finally {
      if (compressControllerRef.current === controller) {
        compressControllerRef.current = null;
        setIsCompressingVideo(false);
      }
    }
  };

  // A new selection starts processing; progress renders do not restart the job.
  useEffect(() => {
    if (file && origUrl) void handleProcess();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, origUrl]);

  /* -------------------------------------------------------------------------- */
  /* STEP 1: UPLOAD BOX                                                         */
  /* -------------------------------------------------------------------------- */
  if (!origUrl || !file) {
    return (
      <div id="gemini-video-upload-card" tabIndex={-1} className="w-full">
        <div
          className={`relative flex min-h-[170px] sm:min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-xl border-[3px] px-4 py-4 sm:px-6 sm:py-5 text-center transition-all duration-150 ${
            dragOver
              ? "border-[#0b0f0d] bg-[#d0f471] shadow-[8px_8px_0px_#0b0f0d] -translate-x-0.5 -translate-y-0.5"
              : "border-[#0b0f0d] bg-white hover:bg-[#fffef5] shadow-[6px_6px_0px_#0b0f0d] sm:shadow-[7px_7px_0px_#0b0f0d]"
          }`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const dropped = e.dataTransfer.files[0];
            if (dropped) loadFile(dropped);
          }}
        >
          <div className="relative mb-1 sm:mb-2">
            <span className="flex size-14 sm:size-16 items-center justify-center rounded-xl bg-[#d0f471] border-[2.5px] border-[#0b0f0d] text-[#0b0f0d] shadow-[4px_4px_0px_#0b0f0d] transition-transform duration-200 hover:scale-105">
              <UploadCloud className="size-8 sm:size-10 stroke-[2.3]" />
            </span>
            <span className="absolute -bottom-2 -right-2 flex size-7 sm:size-9 items-center justify-center rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]">
              <Film className="size-3.5 sm:size-4 stroke-[2.4]" />
            </span>
          </div>

          <h3
            aria-level={2}
            className="mt-3 sm:mt-3 text-xl sm:text-3xl font-black tracking-tight text-[#0b0f0d]"
          >
            Drop a Gemini or Veo video
          </h3>

          <p className="mt-2 sm:mt-3 text-xs sm:text-base text-[#26302b] font-semibold max-w-lg">
            MP4, MOV, WebM or MKV.
          </p>

          <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#d0f471] hover:bg-[#ffe500] border-2 border-[#0b0f0d] text-[#0b0f0d] px-5 py-2.5 sm:px-7 sm:py-3.5 text-sm sm:text-base font-black shadow-[4px_4px_0px_#0b0f0d] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#0b0f0d] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              <UploadCloud className="size-5 stroke-[2.4]" /> Browse Video
            </button>

            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                try {
                  if (navigator.clipboard?.read) {
                    const clipItems = await navigator.clipboard.read();
                    for (const item of clipItems) {
                      const vidType = item.types.find((t) => t.startsWith("video/"));
                      if (vidType) {
                        const blob = await item.getType(vidType);
                        const pasted = new File([blob], "clipboard-video.mp4", { type: vidType });
                        loadFile(pasted);
                        return;
                      }
                    }
                  }
                  toast.info("Press Ctrl+V to paste your video file from clipboard.");
                } catch {
                  toast.info("Press Ctrl+V to paste your video file from clipboard.");
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-[#0b0f0d] bg-white hover:bg-[#ffe500] text-[#0b0f0d] px-5 py-3.5 text-sm sm:text-base font-black shadow-[3px_3px_0px_#0b0f0d] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0b0f0d] transition-all cursor-pointer"
            >
              <Copy className="size-4 text-[#0b0f0d] stroke-[2.4]" />
              <span>Paste from Clipboard</span>
            </button>
          </div>

          <div className="mt-6 inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-md bg-[#f7f5ee] border-2 border-[#0b0f0d] text-xs font-bold text-[#0b0f0d]">
            <ShieldCheck className="size-4 text-[#0b0f0d] stroke-[2.3]" />
            <span>Reverse-alpha cleanup with MP4 export</span>
          </div>

          <input
            ref={fileInputRef}
            className="hidden"
            type="file"
            accept={ACCEPT}
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected) loadFile(selected);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------- */
  /* STEP 2: SINGLE VIDEO WORKSPACE                                              */
  /* -------------------------------------------------------------------------- */
  const isPortrait = videoRatio > 0 && videoRatio < 0.95;
  // Cap card height to the viewport so both cards and the action buttons stay visible without scrolling.
  const fitPortraitH = "max(320px, calc(100vh - 300px))";
  // Original + Processed sit left/right, each card sized to the uploaded video's real aspect ratio (no black bars).
  const cardRatio = videoRatio > 0 ? videoRatio : 16 / 9;
  const cleanPreviewReady = Boolean(framePreviewUrl);
  const showLoaderStage = isProcessing || isSettlingResult;
  // Landscape clips: Original on top, Processed below. Each card is as large as possible while BOTH
  // still fit inside one screen (the page scrolls to the card when processing starts).
  // Portrait clips: left/right cards, height-limited so they fit the screen.
  const fitStackH = "max(170px, calc((100vh - 90px) / 2))";
  const cardStyle: React.CSSProperties = isPortrait
    ? {
        aspectRatio: String(cardRatio),
        maxHeight: fitPortraitH,
        maxWidth: `calc(${fitPortraitH} * ${cardRatio})`,
      }
    : {
        aspectRatio: String(cardRatio),
        maxHeight: fitStackH,
        maxWidth: `calc(${fitStackH} * ${cardRatio})`,
      };

  return (
    <div
      id="gemini-video-upload-card"
      className={`mx-auto w-full max-w-6xl rounded-2xl border-[3px] border-[#0b0f0d] bg-white p-4 sm:p-6 shadow-[7px_7px_0px_#0b0f0d] text-left transition-all duration-200 grid gap-5 lg:gap-6 lg:items-start ${
        isPortrait
          ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
          : "lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)]"
      }`}
    >
      {/* LEFT: 3D ocean-flow processor stage, final comparison result, or video preview cards */}
      <div className="min-w-0 space-y-5">
        {isDone && cleanUrl && !manual && !showLoaderStage && resultNote && (
          <p className="text-sm font-semibold text-[#0b0f0d]">{resultNote}</p>
        )}

        {showLoaderStage ? (
          <div className="overflow-hidden bg-white p-2 sm:p-3 transition-all duration-300">
            <div
              className="gemini-video-scan-stage relative mx-auto flex items-center justify-center overflow-hidden rounded-2xl border-2 border-[#0b0f0d]/20 bg-white shadow-inner"
              style={{
                aspectRatio: String(cardRatio),
                width: `min(100%, calc(min(68vh, 540px) * ${cardRatio}))`,
              }}
            >
              <CuteShapesLoader progress={progress} label={statusMsg} complete={isSettlingResult} />
            </div>
          </div>
        ) : isDone && cleanUrl && !manual && !showCompare ? (
          <div className="space-y-2 p-2 sm:p-3 animate-in fade-in duration-700">
            <div
              className="relative mx-auto overflow-hidden rounded-2xl border-2 border-[#0b0f0d] bg-[#091712]"
              style={{
                aspectRatio: String(cardRatio),
                width: `min(100%, calc(min(68vh, 540px) * ${cardRatio}))`,
              }}
            >
              <video
                src={cleanUrl}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="size-full object-contain"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowCompare(true)}
              className="mx-auto flex items-center gap-1.5 rounded-lg border-2 border-[#0b0f0d] bg-white px-3 py-1.5 text-xs font-black text-[#0b0f0d] hover:bg-[#ffe500] cursor-pointer"
            >
              <Columns2 className="size-3.5" /> Compare with original
            </button>
          </div>
        ) : isDone && cleanUrl && !manual ? (
          <VideoCompareSlider
            beforeSrc={origUrl}
            afterSrc={cleanUrl}
            beforeLabel="Original"
            afterLabel="Processed"
            initialRatio={videoRatio}
            defaultViewMode={previewLayout}
            watermarkRegion={watermarkRegion}
            defaultFit="contain"
            autoPlay
            loop
            controlsOutside
            largeStack
            className="!border-0 !shadow-none !rounded-none"
          />
        ) : (
          <div className="overflow-hidden bg-white transition-all duration-300">
            <div
              className={`grid gap-3 p-3 bg-white ${
                manual
                  ? "grid-cols-1 max-w-2xl mx-auto"
                  : previewLayout === "up-down"
                    ? "grid-cols-1 max-w-2xl mx-auto"
                    : isPortrait
                      ? "grid-cols-2"
                      : "grid-cols-1"
              }`}
            >
              {/* CARD FRAME 1: ORIGINAL VIDEO (watermark stays visible for comparison) */}
              <div
                className="relative flex items-center justify-center overflow-hidden rounded-xl border-2 border-[#0b0f0d] bg-[#091712] mx-auto w-full"
                style={cardStyle}
              >
                <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-md bg-[#0b0f0d]/85 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                  Original
                </span>
                <video
                  ref={origVideoRef}
                  src={origUrl}
                  playsInline
                  loop
                  muted={isMuted}
                  autoPlay={!manual}
                  preload="auto"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onError={() => setPreviewError(true)}
                  className="h-full w-full cursor-pointer object-contain"
                  onClick={togglePlay}
                  onLoadedMetadata={(event) => {
                    const video = event.currentTarget;
                    setDuration(video.duration);
                    if (video.videoWidth && video.videoHeight) {
                      setVideoRatio(video.videoWidth / video.videoHeight);
                    }
                    if (manual) video.currentTime = currentTime;
                  }}
                  onLoadedData={(event) => {
                    const video = event.currentTarget;
                    if (video.videoWidth && video.videoHeight && videoRatio === 0) {
                      setVideoRatio(video.videoWidth / video.videoHeight);
                    }
                    const snap = captureVideoFrameCanvas(video);
                    if (snap) {
                      capturedFrameRef.current = {
                        canvas: snap,
                        width: video.videoWidth,
                        height: video.videoHeight,
                      };
                    }
                  }}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={() => setIsPlaying(false)}
                />
                {previewError && !framePreviewUrl && (
                  <p className="absolute px-5 text-center text-sm text-white">
                    This browser cannot preview the original format. The worker can still process
                    it.
                  </p>
                )}
                {manual && videoRatio > 0 && !isProcessing && (
                  <div
                    className="absolute inset-0 z-20 touch-none cursor-crosshair"
                    onPointerDown={(event) => {
                      event.currentTarget.setPointerCapture(event.pointerId);
                      selectionStart.current = selectionPoint(event);
                      updateSelection(event);
                    }}
                    onPointerMove={updateSelection}
                    onPointerUp={(event) => {
                      updateSelection(event);
                      selectionStart.current = null;
                      accountRequestKey.current = crypto.randomUUID();
                    }}
                    onPointerCancel={() => {
                      selectionStart.current = null;
                      setSelection(null);
                    }}
                  >
                    {selection && (
                      <div
                        className="pointer-events-none absolute border-2 border-[#d0f471] bg-[#d0f471]/15"
                        style={{
                          left: `${selection[0] * 100}%`,
                          top: `${selection[1] * 100}%`,
                          width: `${selection[2] * 100}%`,
                          height: `${selection[3] * 100}%`,
                        }}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* CARD FRAME 2: MIRRORED / LIVE PROCESSED PREVIEW VIDEO */}
              {!manual && (
                <div
                  className="relative flex items-center justify-center overflow-hidden rounded-xl border-2 border-[#0b0f0d] bg-[#091712] mx-auto w-full"
                  style={cardStyle}
                >
                  <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-md bg-[#0b0f0d]/85 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                    Processed
                  </span>
                  <video
                    ref={secondVideoRef}
                    src={origUrl}
                    playsInline
                    loop
                    muted
                    autoPlay={!manual}
                    preload="auto"
                    className="h-full w-full cursor-pointer object-contain"
                    onClick={togglePlay}
                  />
                  {!isDone && framePreviewUrl && (
                    <img
                      src={framePreviewUrl}
                      alt="Live watermark-removed preview"
                      className="pointer-events-none absolute inset-0 size-full bg-[#091712] object-contain"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: progress, playback and action controls */}
      <div className="min-w-0 space-y-5 lg:sticky lg:top-4">
        {showLoaderStage && (
          <div className="rounded-xl border-[2.5px] border-[#0b0f0d] bg-[#f7f5ee] p-4 shadow-[4px_4px_0px_#0b0f0d]">
            <div
              role="status"
              className="mb-2.5 flex items-center justify-between gap-3 text-xs font-black text-[#0b0f0d]"
            >
              <span className="inline-flex items-center gap-2">
                <span className="relative flex size-3 items-center justify-center">
                  <span
                    className="gemini-pulse-ring"
                    style={{ borderColor: "rgba(16, 36, 30, 0.55)" }}
                  />
                  <span className="relative size-2 rounded-full bg-[#10241e]" />
                </span>
                <span>{statusMsg}</span>
                <ProcessingDots color="#10241e" gap="2px" size="3.5px" />
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono bg-[#ffe500] border-[1.5px] border-[#0b0f0d] px-2 py-0.5 rounded-md shadow-[1px_1px_0px_#0b0f0d] text-xs font-black">
                  {progress}%
                </span>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-md border-[1.5px] border-[#0b0f0d] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#0b0f0d] hover:bg-[#ffdad6] shadow-[1px_1px_0px_#0b0f0d] active:translate-y-0.5 cursor-pointer transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Liquid Fill Progress Chamber */}
            <div
              role="progressbar"
              aria-label="Video cleanup progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className={`liquid-fill-vessel ${cleanPreviewReady ? "liquid-steady" : ""}`}
            >
              <div
                className="liquid-fill-stream"
                style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
              >
                <div className="liquid-wave-layer liquid-wave-stream-1" />
                <div className="liquid-wave-layer liquid-wave-stream-2" />
                <div
                  className="liquid-bubble"
                  style={{
                    left: "20%",
                    bottom: "4px",
                    width: "5px",
                    height: "5px",
                    animationDelay: "0.2s",
                  }}
                />
                <div
                  className="liquid-bubble"
                  style={{
                    left: "55%",
                    bottom: "2px",
                    width: "7px",
                    height: "7px",
                    animationDelay: "0.9s",
                  }}
                />
                <div
                  className="liquid-bubble"
                  style={{
                    left: "80%",
                    bottom: "3px",
                    width: "4px",
                    height: "4px",
                    animationDelay: "1.4s",
                  }}
                />
              </div>
              <div className="liquid-fill-sheen" />
              <div className="liquid-fill-label-badge font-mono">
                <span
                  className={`inline-block size-1.5 rounded-full bg-[#0b0f0d] ${cleanPreviewReady ? "" : "animate-pulse"}`}
                />
                <span>LIQUID CLEAN • {progress}%</span>
              </div>
            </div>
          </div>
        )}

        {/* Playback Control Bar (hidden while 3D ocean-flow animation runs or finished compare slider is active) */}
        {(!isDone || manual) && !showLoaderStage && (
          <div className="flex flex-wrap items-center gap-2.5 px-3 py-2.5 bg-white rounded-xl border-[2.5px] border-[#0b0f0d] shadow-[4px_4px_0px_#0b0f0d]">
            <button
              type="button"
              onClick={togglePlay}
              className="size-10 rounded-lg bg-[#d0f471] hover:bg-[#ffe500] text-[#0b0f0d] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] flex items-center justify-center transition-all cursor-pointer shrink-0"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? <Pause className="size-4" /> : <Play className="size-4 ml-0.5" />}
            </button>

            <input
              type="range"
              min={0}
              max={1000}
              value={seekValue}
              onChange={handleSeek}
              className="flex-1 min-w-[110px] accent-[#0b0f0d] cursor-pointer h-2 bg-[#f7f5ee] rounded-lg"
              aria-label="Seek video position"
            />

            <span className="font-mono text-xs sm:text-sm font-black text-[#0b0f0d] whitespace-nowrap">
              {fmt(currentTime)} / {fmt(duration)}
            </span>

            {!manual && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={true}
                  className={`px-2 py-1 rounded-md border-2 border-[#0b0f0d] text-[11px] font-black cursor-pointer inline-flex items-center gap-1 ${
                    previewLayout === "side-by-side"
                      ? "bg-[#ffe500]"
                      : "bg-[#f7f5ee] hover:bg-[#ffe500]"
                  }`}
                  title="Side by Side View"
                >
                  <Columns2 className="size-3.5" />
                  <span>Side by Side</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleMute}
              className="size-8 rounded-lg bg-[#f7f5ee] border-2 border-[#0b0f0d] text-[#0b0f0d] hover:bg-[#ffe500] flex items-center justify-center transition-all cursor-pointer"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? (
                <VolumeX className="size-4 text-[#0b0f0d]" />
              ) : (
                <Volume2 className="size-4" />
              )}
            </button>
          </div>
        )}

        {/* Error Message Box (Clean, friendly, actionable) */}
        {isError && (
          <div className="rounded-xl border-[2.5px] border-[#0b0f0d] bg-[#ffdad6] p-4 sm:p-5 flex flex-col gap-3 text-left shadow-[4px_4px_0px_#0b0f0d]">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-[#0b0f0d] text-sm font-bold">
                <AlertTriangle className="size-5 text-[#ff5c5c] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="block font-black text-[#0b0f0d] text-sm">
                    {errorDetails?.includes("npm run worker")
                      ? "Video Processing Worker Offline"
                      : "Processing Error"}
                  </span>
                  <span className="text-xs text-[#0b0f0d] font-medium block leading-relaxed">
                    {errorDetails ||
                      "Unable to process this video. Please try again or upload a different file."}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                {errorDetails?.includes(workerCommand) && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(workerCommand);
                      toast.success("Worker command copied.");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border-2 border-[#0b0f0d] hover:bg-[#ffe500] text-[#0b0f0d] text-xs font-mono font-bold transition-all cursor-pointer shadow-[2px_2px_0px_#0b0f0d]"
                    title="Copy command to clipboard"
                  >
                    <Copy className="size-3.5" />
                    <span>Copy worker command</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    accountRequestKey.current = crypto.randomUUID();
                    void handleProcess(manual ? (selection ?? undefined) : undefined);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ff5c5c] hover:bg-[#ffe500] text-[#0b0f0d] border-2 border-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] text-xs font-black transition-all cursor-pointer shrink-0"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Try Again</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Removal mode */}
        <div className="flex flex-col items-stretch justify-between gap-3 p-3.5 rounded-xl bg-[#f7f5ee] border-[2.5px] border-[#0b0f0d] shadow-[4px_4px_0px_#0b0f0d] text-left">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-[#0b0f0d] uppercase tracking-wider">
                Removal Mode
              </span>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded border border-[#0b0f0d] ${
                  cleanMode === "crop"
                    ? "bg-[#ffe500] text-[#0b0f0d]"
                    : "bg-[#d0f471] text-[#0b0f0d]"
                }`}
              >
                {cleanMode === "crop" ? "Cropped export" : "Original size"}
              </span>
            </div>
            <p className="text-xs text-[#1f2924] font-medium">
              {cleanMode === "clean"
                ? "Reconstruct pixels around the detected sparkle."
                : "Crop out a detected stationary sparkle and resize to the source dimensions."}
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-white border-2 border-[#0b0f0d] min-w-0 flex-wrap self-stretch justify-center">
            <button
              type="button"
              onClick={() => setCleanMode("clean")}
              disabled={showLoaderStage}
              className={`px-3.5 py-1.5 rounded-md text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                cleanMode === "clean"
                  ? "bg-[#d0f471] text-[#0b0f0d] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]"
                  : "text-[#0b0f0d] hover:bg-[#f7f5ee] border-2 border-transparent"
              }`}
            >
              <Sparkles className="size-3.5" />
              <span>Restore</span>
            </button>

            <button
              type="button"
              onClick={() => setCleanMode("crop")}
              disabled={showLoaderStage}
              className={`px-3.5 py-1.5 rounded-md text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                cleanMode === "crop"
                  ? "bg-[#ffe500] text-[#0b0f0d] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]"
                  : "text-[#0b0f0d] hover:bg-[#f7f5ee] border-2 border-transparent"
              }`}
            >
              <ShieldCheck className="size-3.5 text-[#0b0f0d]" />
              <span>Crop and scale</span>
            </button>
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-col items-stretch gap-3 pt-1">
          <button
            type="button"
            disabled={showLoaderStage || isCompressingVideo}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex w-full items-center justify-center whitespace-nowrap gap-2 rounded-lg border-2 border-[#0b0f0d] bg-white hover:bg-[#ffe500] text-[#0b0f0d] px-5 py-3 text-sm font-black shadow-[3px_3px_0px_#0b0f0d] transition-all cursor-pointer disabled:opacity-50"
          >
            <Upload className="size-4 text-[#0b0f0d]" />
            Choose Another Video
          </button>

          {!isDone || manual || isSettlingResult ? (
            <button
              type="button"
              disabled={
                showLoaderStage ||
                (manual &&
                  (!selection ||
                    selection[2] < 0.005 ||
                    selection[3] < 0.005 ||
                    selection[2] > 0.35 ||
                    selection[3] > 0.35))
              }
              onClick={() => {
                accountRequestKey.current = crypto.randomUUID();
                void handleProcess(manual ? (selection ?? undefined) : undefined);
              }}
              className="inline-flex w-full items-center justify-center whitespace-nowrap gap-2 rounded-lg bg-[#d0f471] hover:bg-[#ffe500] text-[#0b0f0d] border-[2.5px] border-[#0b0f0d] shadow-[4px_4px_0px_#0b0f0d] px-5 py-3 text-sm font-black uppercase tracking-wide transition-all cursor-pointer disabled:opacity-50"
            >
              {showLoaderStage ? (
                <>
                  <span className="size-4 border-2 border-[#0b0f0d] border-t-transparent rounded-full animate-spin" />
                  <span>Removing Watermark...</span>
                </>
              ) : (
                <>
                  <Sparkles className="size-4 text-[#0b0f0d]" />
                  <span>Remove Watermark</span>
                </>
              )}
            </button>
          ) : (
            (() => {
              const originalBytes = cleanBlob?.size ?? 0;
              const cachedCompressed = compressedVideos[compressPreset];
              const savingsPct =
                cachedCompressed && originalBytes > 0
                  ? formatSavingsPercent(originalBytes, cachedCompressed.size)
                  : null;

              return (
                <div className="space-y-2.5">
                  {/* Export & Compression Controls */}
                  <div className="rounded-xl border-[2.5px] border-[#0b0f0d] bg-[#f7f5ee] p-3.5 shadow-[4px_4px_0px_#0b0f0d] space-y-2.5 text-left">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-[#0b0f0d]">
                        Export &amp; Compress
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono font-bold">
                        <span className="px-2 py-0.5 rounded border border-[#0b0f0d]/25 bg-white text-[#0b0f0d]">
                          Original: {formatFileSize(originalBytes)}
                        </span>
                        {cachedCompressed && (
                          <span className="px-2 py-0.5 rounded border border-[#0b0f0d] bg-[#d0f471] text-[#0b0f0d] font-black">
                            {formatFileSize(cachedCompressed.size)}
                            {savingsPct !== null && savingsPct > 0 ? ` (-${savingsPct}%)` : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Preset Pills */}
                    <div className="space-y-1.5">
                      <div
                        className="grid grid-cols-3 gap-1.5"
                        role="group"
                        aria-label="Video compression preset"
                      >
                        {(["high", "balanced", "compact"] as CompressPreset[]).map((preset) => {
                          const active = compressPreset === preset;
                          return (
                            <button
                              key={preset}
                              type="button"
                              disabled={isCompressingVideo}
                              onClick={() => setCompressPreset(preset)}
                              aria-pressed={active}
                              className={`px-2 py-1.5 rounded-lg border-2 text-xs font-black transition-all cursor-pointer disabled:opacity-60 ${
                                active
                                  ? "bg-[#ffe500] border-[#0b0f0d] text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]"
                                  : "bg-white border-[#0b0f0d]/30 text-[#0b0f0d] hover:bg-[#fff8cc]"
                              }`}
                            >
                              {COMPRESS_PRESET_LABELS[preset]}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] font-medium text-[#26302b]">
                        {VIDEO_PRESET_DETAILS[compressPreset].shortHint}
                      </p>
                    </div>

                    {isCompressingVideo && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#0b0f0d]">
                          <span className="truncate">{compressStage || "Compressing MP4..."}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span>{compressProgress}%</span>
                            <button
                              type="button"
                              onClick={() => compressControllerRef.current?.abort()}
                              className="underline font-black text-red-700 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-white border border-[#0b0f0d] overflow-hidden">
                          <div
                            className="h-full bg-[#ffe500] transition-all duration-200"
                            style={{ width: `${Math.max(4, Math.min(100, compressProgress))}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 1. Original Processed MP4 */}
                  <a
                    href={cleanUrl || "#"}
                    onClick={() =>
                      emitToolEvent("download_requested", "gemini-video-watermark-remover")
                    }
                    download={`cleaned-${file.name.replace(/\.[^/.]+$/, "")}.mp4`}
                    className="inline-flex w-full flex-wrap items-center justify-between gap-1.5 rounded-lg bg-[#d0f471] hover:bg-[#dbff83] text-[#0b0f0d] border-[2.5px] border-[#0b0f0d] shadow-[4px_4px_0px_#0b0f0d] px-3 py-2.5 text-xs sm:text-[13px] font-black transition-all cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Download className="size-4 shrink-0" />
                      <span>Download Processed MP4</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-black/10 font-mono text-[10px] font-black shrink-0">
                      Original · {formatFileSize(originalBytes)}
                    </span>
                  </a>

                  {/* 2. Compressed MP4 */}
                  <button
                    type="button"
                    disabled={isCompressingVideo}
                    onClick={() => void handleCompressVideoDownload()}
                    className="inline-flex w-full flex-wrap items-center justify-between gap-1.5 rounded-lg bg-[#ffe500] hover:bg-[#ffec3d] text-[#0b0f0d] border-[2.5px] border-[#0b0f0d] shadow-[4px_4px_0px_#0b0f0d] px-3 py-2.5 text-xs sm:text-[13px] font-black transition-all cursor-pointer disabled:opacity-70"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Minimize2 className="size-4 shrink-0" />
                      <span>
                        {isCompressingVideo
                          ? `Compressing (${compressProgress}%)...`
                          : cachedCompressed
                            ? "Download Compressed MP4"
                            : "Compress & Download"}
                      </span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-black/10 font-mono text-[10px] font-black shrink-0">
                      {cachedCompressed
                        ? `${formatFileSize(cachedCompressed.size)}${
                            savingsPct !== null && savingsPct > 0 ? ` · -${savingsPct}%` : ""
                          }`
                        : VIDEO_PRESET_DETAILS[compressPreset].label}
                    </span>
                  </button>
                </div>
              );
            })()
          )}
        </div>

        {manual && !isProcessing && (
          <p className="text-xs text-[#637069]">
            Pause on a clear moment and drag a small box around the entire visible sparkle.
          </p>
        )}
        {isDone && !manual && !isSettlingResult && (
          <p className="text-xs text-[#637069]">
            Review the full result before use. Removal quality depends on whether the detector
            recognizes the watermark.
          </p>
        )}
      </div>

      <input
        ref={fileInputRef}
        className="hidden"
        type="file"
        accept={ACCEPT}
        onChange={(e) => {
          const selected = e.target.files?.[0];
          if (selected) loadFile(selected);
          e.target.value = "";
        }}
      />
    </div>
  );
}
