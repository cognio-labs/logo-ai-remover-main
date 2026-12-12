"use client";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type DragEvent, type ClipboardEvent } from "react";
import { Link, useParams } from "@/lib/router-compat";
import {
  ArrowRight,
  Check,
  Download,
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { getImageTool, IMAGE_TOOLS } from "@/lib/imageTools/catalog";
import { processImageTool, styleScreenshot } from "@/lib/imageTools/process";
import { emitToolEvent } from "@/lib/tool-events";
import { handleEditInCanva } from "@/lib/canvaIntegration";

export const Route = createFileRoute("/tools/$slug")({
  head: ({ params }: { params: { slug: string } }) => {
    const item = getImageTool(params.slug);
    if (!item) return { meta: [{ title: "Bellix image tools" }] };
    const title = `${item.title} Online — Free Image Editor | Bellix`;
    const description = `${item.description} Edit and preview your image with Bellix before downloading.`;
    const url = `https://www.bellix.us/tools/${item.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { rel: "canonical", href: url },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: `https://www.bellix.us${item.image}` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `https://www.bellix.us${item.image}` },
      ],
    };
  },
  component: ImageToolPage,
});

export function ImageToolPage() {
  const { slug } = useParams() as { slug: string };
  const tool = getImageTool(slug);
  const isLogoTool = tool?.slug === "remove-background-from-logo";
  const isBlackBackgroundTool = tool?.slug === "remove-black-background";
  const fileInput = useRef<HTMLInputElement>(null);
  const trackedSlugRef = useRef<string | null>(null);
  const processingRunRef = useRef(0);
  const [file, setFile] = useState<File | null>(null);
  const [bgFile, setBgFile] = useState<File | null>(null);
  const [result, setResult] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [canvaMessage, setCanvaMessage] = useState("");
  const [logoModalOpen, setLogoModalOpen] = useState(false);
  const [blackModalOpen, setBlackModalOpen] = useState(false);
  const [amount, setAmount] = useState(28);
  const [color, setColor] = useState("#dffafa");
  const [split, setSplit] = useState(50);
  const [padding, setPadding] = useState(48);
  const [radius, setRadius] = useState(18);
  const [shadow, setShadow] = useState(true);
  const [frame, setFrame] = useState(false);
  const [format, setFormat] = useState<"png" | "jpeg" | "webp">("png");
  const [queue, setQueue] = useState<Array<{ file: File; state: string; url?: string }>>([]);

  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result);
    },
    [result],
  );
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  useEffect(() => {
    if (tool && trackedSlugRef.current !== tool.slug) {
      trackedSlugRef.current = tool.slug;
      emitToolEvent("tool_opened", tool.slug);
    }
  }, [tool]);

  if (!tool)
    return (
      <main className="mx-auto max-w-4xl px-5 py-24 text-center">
        <h1 className="text-4xl font-black">Tool not found</h1>
        <Link to="/tools" className="mt-6 inline-block underline">
          Browse Bellix tools
        </Link>
      </main>
    );

  const logoCheckerboard = {
    backgroundColor: "#fff",
    backgroundImage:
      "linear-gradient(45deg,#e6ebf2 25%,transparent 25%),linear-gradient(-45deg,#e6ebf2 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e6ebf2 75%),linear-gradient(-45deg,transparent 75%,#e6ebf2 75%)",
    backgroundPosition: "0 0,0 12px,12px -12px,-12px 0",
    backgroundSize: "24px 24px",
  };

  const setUpload = (next: File) => {
    setError("");
    setCanvaMessage("");
    setResult((old) => {
      if (old) URL.revokeObjectURL(old);
      return "";
    });
    if (next.size > 35 * 1024 * 1024) {
      setError("This file is over 35 MB. Choose a smaller image.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type)) {
      setError("Use a JPG, PNG, or WebP image. Animated GIF is not supported here.");
      return;
    }
    setFile(next);
    if (isLogoTool) setLogoModalOpen(true);
    if (isBlackBackgroundTool) setBlackModalOpen(true);
    emitToolEvent("upload_started", tool.slug);
    if (tool.mode !== "bulk") void process(next);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files[0]) setUpload(event.dataTransfer.files[0]);
  };
  const onPaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const image = Array.from(event.clipboardData.items)
      .find((item) => item.type.startsWith("image/"))
      ?.getAsFile();
    if (image) setUpload(image);
  };
  async function process(sourceFile: File | null = file) {
    if (!sourceFile) return;
    const run = ++processingRunRef.current;
    setBusy(true);
    setError("");
    setProgress(3);
    setStage("Preparing image");
    emitToolEvent("tool_started", tool.slug);
    const backgroundUrl = bgFile ? URL.createObjectURL(bgFile) : undefined;
    try {
      const blob =
        tool.mode === "screenshot"
          ? await styleScreenshot(sourceFile, { color, padding, radius, shadow, frame })
          : await processImageTool(sourceFile, tool.mode, {
              amount,
              color,
              backgroundUrl,
              onProgress: (value, label) => {
                setProgress(value);
                setStage(label);
              },
            });
      if (run !== processingRunRef.current) return;
      setResult(URL.createObjectURL(blob));
      setProgress(100);
      setStage("Ready to download");
      emitToolEvent("processing_completed", tool.slug);
    } catch (reason) {
      if (run !== processingRunRef.current) return;
      emitToolEvent("processing_failed", tool.slug);
      setError(
        reason instanceof Error
          ? reason.message
          : "The image could not be processed. Try again with another file.",
      );
    } finally {
      if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
      if (run === processingRunRef.current) setBusy(false);
    }
  }
  const processBatch = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files).slice(0, 20);
    const run = ++processingRunRef.current;
    setBusy(true);
    setProgress(0);
    setStage("Preparing batch");
    emitToolEvent("upload_started", tool.slug);
    emitToolEvent("tool_started", tool.slug);
    const rows: Array<{ file: File; state: string; url?: string }> = selected.map((file) => ({
      file,
      state: "Waiting",
    }));
    setQueue(rows);
    let completed = 0;
    for (let i = 0; i < rows.length; i++) {
      try {
        const blob = await processImageTool(rows[i].file, "remove", {
          onProgress: (value, label) => {
            if (run !== processingRunRef.current) return;
            setProgress(Math.round(((i + value / 100) / rows.length) * 100));
            setStage(`${label} · image ${i + 1} of ${rows.length}`);
            rows[i] = { ...rows[i], state: `${label} · ${value}%` };
            setQueue([...rows]);
          },
        });
        if (run !== processingRunRef.current) return;
        rows[i] = { ...rows[i], state: "Done", url: URL.createObjectURL(blob) };
        completed += 1;
      } catch (reason) {
        if (run !== processingRunRef.current) return;
        rows[i] = { ...rows[i], state: reason instanceof Error ? reason.message : "Failed" };
      }
      setQueue([...rows]);
    }
    if (run === processingRunRef.current) {
      setProgress(100);
      setStage("Ready to download");
      setBusy(false);
    }
    emitToolEvent(completed > 0 ? "processing_completed" : "processing_failed", tool.slug);
  };
  const download = async () => {
    if (!result) return;
    emitToolEvent("download_requested", tool.slug);
    const transparent = tool.mode === "remove" || tool.mode.startsWith("key-");
    const type = transparent ? "image/png" : `image/${format}`;
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(await (await fetch(result)).blob());
    } catch {
      setError("The download could not be prepared. Try creating the preview again.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      setError("Could not prepare the download. Try again.");
      return;
    }
    if (type === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("The download could not be created. Try again.");
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${tool.slug}.${format === "jpeg" ? "jpg" : format}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      type,
      0.92,
    );
  };

  return (
    <main className="bellix-image-tool min-h-screen bg-white text-[#101820]">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:pt-20">
        {isLogoTool && (
          <section className="mx-auto max-w-5xl pb-10">
            <header className="mb-8 text-center">
              <h1 className="text-balance text-4xl font-light leading-tight tracking-[-0.045em] text-[#111827] sm:text-5xl">
                Logo Background Remover
              </h1>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                Remove the background from your logo instantly.
              </p>
            </header>
            <div className="grid items-stretch gap-5 lg:grid-cols-2">
              <div className="relative aspect-[16/9] min-h-[230px] overflow-hidden rounded-xl border border-slate-200 bg-[#8fc6ff] shadow-sm sm:min-h-[280px]">
                <div
                  className="absolute inset-y-0 right-0 w-1/2"
                  style={{
                    backgroundColor: "#fff",
                    backgroundImage:
                      "linear-gradient(45deg,#e6ebf2 25%,transparent 25%),linear-gradient(-45deg,#e6ebf2 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e6ebf2 75%),linear-gradient(-45deg,transparent 75%,#e6ebf2 75%)",
                    backgroundPosition: "0 0,0 10px,10px -10px,-10px 0",
                    backgroundSize: "20px 20px",
                  }}
                />
                <img
                  src="/bg-showcase/tab-logos-cutout.png"
                  alt="Logo preview on a solid and transparent background"
                  className="absolute inset-0 size-full object-contain p-5 sm:p-7"
                />
                <div className="absolute inset-y-0 left-1/2 w-px bg-white/90" />
              </div>

              <div
                className="flex min-h-[230px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-5 py-7 text-center transition hover:border-violet-300 sm:min-h-[280px]"
                onDrop={onDrop}
                onDragOver={(event) => event.preventDefault()}
                onPaste={onPaste}
                tabIndex={0}
                aria-label="Upload a logo image"
              >
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label="Choose a logo image"
                  onChange={(event) => {
                    if (event.target.files?.[0]) setUpload(event.target.files[0]);
                    event.target.value = "";
                  }}
                />
                {file ? (
                  <>
                    <p className="max-w-full truncate text-sm font-semibold text-slate-800">
                      {file.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {(file.size / 1048576).toFixed(2)} MB ·{" "}
                      {file.type.split("/")[1].toUpperCase()}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInput.current?.click()}
                        className="rounded-lg bg-[#853df5] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#7431e0]"
                      >
                        Choose another image
                      </button>
                      {!logoModalOpen && (
                        <button
                          type="button"
                          onClick={() => setLogoModalOpen(true)}
                          className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {busy ? "View progress" : "View result"}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mb-4 text-sm text-slate-700">Drop files here or</p>
                    <button
                      type="button"
                      onClick={() => fileInput.current?.click()}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#853df5] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7431e0]"
                    >
                      <UploadCloud size={16} /> Upload image
                    </button>
                    <span className="mt-3 text-[11px] text-slate-500">
                      PNG, JPG, or WebP · up to 35 MB
                    </span>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {!isLogoTool && (
          <div className="mb-8 text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-950">
              <Sparkles size={16} /> Bellix image studio
            </div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{tool.title}</h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
              {tool.description}
            </p>
          </div>
        )}
        {!isLogoTool && (
          <div className="grid items-center gap-6 rounded-3xl bg-[#ddfbfa] p-4 sm:p-7 lg:grid-cols-[.85fr_1.15fr] lg:p-10">
            <div className="relative min-h-[220px] overflow-hidden rounded-2xl border border-white/80 bg-white shadow-sm sm:min-h-[300px]">
              <img
                src={tool.image}
                alt={`${tool.title} example`}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold">
                Made for your next edit
              </div>
            </div>
            <div
              className="rounded-2xl border border-cyan-100 bg-white/95 p-5 shadow-[0_12px_35px_rgba(12,90,110,.08)] sm:p-8"
              onDrop={onDrop}
              onDragOver={(e) => e.preventDefault()}
              onPaste={onPaste}
              tabIndex={0}
              aria-label="Image upload area"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold">Start with an image</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Drop it here, browse your files, or paste from clipboard.
                  </p>
                </div>
                <ShieldCheck className="text-teal-600" size={22} />
              </div>
              {!file ? (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex min-h-44 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300 bg-[#fbfaff] px-4 text-center outline-none transition hover:border-violet-500 hover:bg-violet-50 focus-visible:ring-4 focus-visible:ring-violet-200"
                >
                  <span className="mb-3 grid size-12 place-items-center rounded-xl bg-violet-600 text-white">
                    <UploadCloud size={24} />
                  </span>
                  <span className="font-bold">Upload your image</span>
                  <span className="mt-1 text-sm text-slate-500">or drag and drop it here</span>
                </button>
              ) : (
                <div className="grid gap-4 sm:grid-cols-[120px_1fr] sm:items-center">
                  <div className="relative overflow-hidden rounded-xl bg-slate-100">
                    <img
                      src={preview}
                      alt="Selected image preview"
                      className="h-28 w-full object-contain sm:w-[120px]"
                    />
                    {busy && (
                      <>
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-violet-500/10 via-cyan-300/20 to-violet-500/10" />
                        <div className="bellix-image-scan pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-violet-400/55 to-transparent" />
                      </>
                    )}
                  </div>
                  <div>
                    <strong className="block truncate">{file.name}</strong>
                    <span className="text-sm text-slate-500">
                      {(file.size / 1048576).toFixed(2)} MB ·{" "}
                      {file.type.split("/")[1].toUpperCase()}
                    </span>
                    <button
                      className="mt-2 block text-sm font-semibold text-violet-700 underline"
                      onClick={() => fileInput.current?.click()}
                    >
                      Choose another image
                    </button>
                  </div>
                </div>
              )}
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple={tool.mode === "bulk"}
                className="sr-only"
                aria-label="Choose image file"
                onChange={(e) =>
                  tool.mode === "bulk"
                    ? processBatch(e.target.files)
                    : e.target.files?.[0] && setUpload(e.target.files[0])
                }
              />
              {file && tool.mode !== "bulk" && (
                <div className="mt-5 space-y-4 rounded-xl bg-slate-50 p-4">
                  {(tool.mode === "change-bg" ||
                    tool.mode === "key-white" ||
                    tool.mode === "key-black" ||
                    tool.mode === "screenshot") && (
                    <label className="flex items-center justify-between gap-3 text-sm font-semibold">
                      Background color{" "}
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        aria-label="Background color"
                      />
                    </label>
                  )}
                  {tool.mode === "change-bg" && (
                    <label className="flex items-center justify-between text-sm font-semibold">
                      Use a background photo{" "}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setBgFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                  )}
                  {(tool.mode === "blur-bg" ||
                    tool.mode === "blur" ||
                    tool.mode === "pixelate" ||
                    tool.mode.startsWith("key-")) && (
                    <label className="block text-sm font-semibold">
                      {tool.mode === "pixelate"
                        ? "Pixel size"
                        : tool.mode.startsWith("key-")
                          ? "Color tolerance"
                          : "Effect strength"}
                      <input
                        type="range"
                        min={tool.mode === "pixelate" ? 2 : 0}
                        max={
                          tool.mode === "pixelate" ? 48 : tool.mode.startsWith("key-") ? 180 : 30
                        }
                        value={amount}
                        onChange={(e) => setAmount(Number(e.target.value))}
                        className="mt-2 w-full accent-violet-600"
                      />
                      <span className="text-xs text-slate-500">{amount}</span>
                    </label>
                  )}
                  {tool.mode === "screenshot" && (
                    <>
                      <label className="block text-sm font-semibold">
                        Padding{" "}
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={padding}
                          onChange={(e) => setPadding(Number(e.target.value))}
                          className="mt-2 w-full accent-violet-600"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Corner rounding{" "}
                        <input
                          type="range"
                          min="0"
                          max="48"
                          value={radius}
                          onChange={(e) => setRadius(Number(e.target.value))}
                          className="mt-2 w-full accent-violet-600"
                        />
                      </label>
                      <label className="flex gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={shadow}
                          onChange={(e) => setShadow(e.target.checked)}
                        />{" "}
                        Add shadow
                      </label>
                      <label className="flex gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={frame}
                          onChange={(e) => setFrame(e.target.checked)}
                        />{" "}
                        Add browser frame
                      </label>
                    </>
                  )}
                </div>
              )}
              {tool.mode === "bulk" && (
                <div className="mt-4 rounded-xl bg-violet-50 p-4">
                  <p className="text-sm font-semibold">
                    Choose up to 20 images for a transparent PNG batch.
                  </p>
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-bold text-white">
                    <ImagePlus size={17} /> Select batch
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => processBatch(e.target.files)}
                    />
                  </label>
                  {queue.length > 0 && (
                    <div className="mt-3 max-h-36 space-y-2 overflow-auto">
                      {queue.map((row, i) => (
                        <div
                          key={`${row.file.name}-${i}`}
                          className="flex justify-between gap-2 text-xs"
                        >
                          <span className="truncate">{row.file.name}</span>
                          <span>{row.state}</span>
                        </div>
                      ))}
                      {queue.every((row) => row.state === "Done") && (
                        <button
                          className="mt-2 font-bold text-violet-700"
                          onClick={async () => {
                            const JSZip = (await import("jszip")).default;
                            const zip = new JSZip();
                            queue.forEach(
                              (row, i) =>
                                row.url &&
                                zip.file(
                                  `${i + 1}-${row.file.name.replace(/\.[^.]+$/, "")}.png`,
                                  fetch(row.url).then((r) => r.blob()),
                                ),
                            );
                            const blob = await zip.generateAsync({ type: "blob" });
                            const a = document.createElement("a");
                            a.href = URL.createObjectURL(blob);
                            a.download = "bellix-background-cutouts.zip";
                            a.click();
                            emitToolEvent("download_requested", tool.slug);
                          }}
                        >
                          Download all as ZIP
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                >
                  {error}{" "}
                  <button onClick={process} className="ml-1 font-bold underline">
                    Try again
                  </button>
                </div>
              )}
              {busy && (
                <div
                  className="mt-5 overflow-hidden rounded-xl border border-violet-100 bg-gradient-to-r from-sky-50 via-violet-50 to-cyan-50 p-4"
                  role="status"
                  aria-live="polite"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white shadow-[0_0_18px_rgba(139,92,246,.35)] ring-2 ring-violet-300">
                      <LoaderCircle className="animate-spin text-violet-600" size={22} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
                        <span className="truncate text-violet-700">
                          {stage || "Processing image…"}
                        </span>
                        <span className="shrink-0 text-slate-500">{progress}%</span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/90">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-400 transition-[width] duration-500"
                          style={{ width: `${Math.max(4, progress)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                {file && tool.mode !== "bulk" && (
                  <button
                    disabled={busy}
                    onClick={process}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700 disabled:opacity-50"
                  >
                    <Sparkles size={18} />
                    {result ? "Update preview" : "Create preview"}
                  </button>
                )}
                {result && (
                  <>
                    {!tool.mode.startsWith("key-") && tool.mode !== "remove" && (
                      <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold">
                        Format
                        <select
                          aria-label="Download format"
                          value={format}
                          onChange={(e) => setFormat(e.target.value as "png" | "jpeg" | "webp")}
                          className="bg-transparent py-2"
                        >
                          <option value="png">PNG</option>
                          <option value="jpeg">JPG</option>
                          <option value="webp">WebP</option>
                        </select>
                      </label>
                    )}
                    <button
                      onClick={download}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 font-bold"
                    >
                      <Download size={18} /> Download{" "}
                      {tool.mode === "remove" || tool.mode.startsWith("key-")
                        ? "PNG"
                        : format.toUpperCase()}
                    </button>
                  </>
                )}
                {file && (
                  <button
                    onClick={() => {
                      processingRunRef.current += 1;
                      setBusy(false);
                      setFile(null);
                      setResult("");
                      setError("");
                    }}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-600"
                  >
                    <RefreshCw size={16} /> Try another
                  </button>
                )}
              </div>
              <p className="mt-4 text-xs text-slate-500">
                JPG, PNG, or WebP · up to 35 MB.{" "}
                {tool.mode === "bulk" ||
                tool.mode === "remove" ||
                tool.mode === "change-bg" ||
                tool.mode === "blur-bg"
                  ? "Subject cutout uses Bellix's configured processing service."
                  : "This effect is processed in your browser."}
              </p>
            </div>
          </div>
        )}

        {isBlackBackgroundTool && (
          <div className="mx-auto max-w-6xl space-y-20 py-12 sm:space-y-28 sm:py-16">
            <section className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-slate-200 bg-[#f3efff] shadow-[0_20px_60px_rgba(34,24,70,.12)]">
                <img
                  src="/bg-showcase/tab-products-original.jpg"
                  alt="Shoes and a handbag before the backdrop is removed"
                  className="absolute inset-0 size-full object-cover"
                  loading="lazy"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 0 0 ${split}%)`, ...logoCheckerboard }}
                >
                  <img
                    src="/bg-showcase/tab-products-cutout.png"
                    alt="Shoes and a handbag isolated on transparency"
                    className="size-full object-contain p-5 sm:p-8"
                    loading="lazy"
                  />
                </div>
                <div
                  className="absolute inset-y-0 w-px bg-white shadow-[0_0_18px_rgba(15,23,42,.45)]"
                  style={{ left: `${split}%` }}
                />
                <span className="absolute left-4 top-4 rounded-full bg-slate-950/75 px-3 py-1.5 text-[11px] font-semibold text-white">
                  Original
                </span>
                <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-slate-800">
                  Transparent PNG
                </span>
                <input
                  aria-label="Compare original and transparent product image"
                  type="range"
                  min="5"
                  max="95"
                  value={split}
                  onChange={(event) => setSplit(Number(event.target.value))}
                  className="absolute inset-x-4 bottom-4 w-[calc(100%-2rem)] accent-violet-600"
                />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">
                  One image, two views
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  Clear a dark backdrop and keep the details
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  Bellix turns a dark background into transparent pixels while keeping the subject
                  visible. Move the divider to compare the source image with a clean cutout before
                  you save it.
                </p>
                <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
                  {["Portraits", "Product photos", "Logos & graphics"].map((label) => (
                    <span
                      key={label}
                      className="rounded-full border border-slate-200 bg-white px-3 py-2"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <section className="grid items-center gap-8 rounded-[2rem] bg-[#e0fbfa] p-5 sm:p-8 md:grid-cols-2 md:gap-12 md:p-10">
              <div className="order-2 md:order-1">
                <p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">
                  Build a new scene
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  Give product photos room to stand out
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  Start with a clean transparent PNG, then place it on a campaign color, a catalog
                  layout, or a background that fits your shop. Your original stays available while
                  you review the result.
                </p>
              </div>
              <div className="relative order-1 grid aspect-[5/4] grid-cols-2 overflow-hidden rounded-2xl bg-white shadow-sm md:order-2">
                <div className="relative overflow-hidden bg-[#f3e9d6]">
                  <img
                    src="/bg-showcase/tab-products-original.jpg"
                    alt="Product photo on its original studio background"
                    className="size-full object-cover"
                    loading="lazy"
                  />
                  <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold text-slate-800">
                    Source
                  </span>
                </div>
                <div className="relative grid place-items-center overflow-hidden bg-gradient-to-br from-[#b5f5ec] via-[#d4efff] to-[#efe5ff] p-3">
                  <img
                    src="/bg-showcase/tab-products-cutout.png"
                    alt="Product cutout ready for a new background"
                    className="size-full object-contain drop-shadow-[0_18px_18px_rgba(26,42,70,.2)]"
                    loading="lazy"
                  />
                  <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold text-slate-800">
                    New scene
                  </span>
                </div>
                <div className="absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-violet-600 text-lg font-bold text-white shadow-lg">
                  →
                </div>
              </div>
            </section>

            <section className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div className="relative grid aspect-[5/4] grid-cols-2 gap-3 overflow-hidden rounded-[1.75rem] bg-[#15121d] p-4 sm:p-6">
                <div className="grid place-items-center overflow-hidden rounded-xl bg-[#17212d] p-2">
                  <img
                    src="/bg-showcase/tab-objects-cutout.png"
                    alt="Flower cutout ready for a creative layout"
                    className="size-full object-contain"
                    loading="lazy"
                  />
                </div>
                <div className="grid place-items-center overflow-hidden rounded-xl bg-[#ddfbfa] p-2">
                  <img
                    src="/bg-showcase/tab-products-cutout.png"
                    alt="Product cutout ready for a store listing"
                    className="size-full object-contain"
                    loading="lazy"
                  />
                </div>
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-slate-800 shadow">
                  Transparent files, ready to place
                </span>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">
                  Made for your next edit
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  Reuse your cutout across every design
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  Add the transparent image to a listing, thumbnail, presentation, or social post.
                  The PNG keeps its clear background, so it can sit naturally on light, dark, or
                  colorful designs.
                </p>
              </div>
            </section>

            <section className="grid items-center gap-8 rounded-[2rem] border border-slate-200 bg-white p-5 sm:p-8 md:grid-cols-2 md:gap-14 md:p-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">
                  A clear, simple workflow
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  From dark backdrop to downloadable PNG
                </h2>
                <div className="mt-6 space-y-5">
                  {[
                    ["Upload", "Choose a JPG, PNG, or WebP image from your device."],
                    ["Review", "Bellix processes the dark background and shows the result here."],
                    ["Save", "Download the transparent PNG or continue editing in Canva."],
                  ].map(([title, copy], index) => (
                    <div key={title} className="flex gap-4">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-black text-violet-700">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="font-bold text-slate-900">{title}</h3>
                        <p className="mt-1 text-sm leading-6 text-slate-600">{copy}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="mt-7 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-700"
                >
                  <UploadCloud size={17} /> Upload your image
                </button>
              </div>
              <div className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-[#10131a]">
                <img
                  src="/bg-showcase/tab-objects-original.jpg"
                  alt="Pink lilies photographed against a teal backdrop"
                  className="absolute inset-0 size-full object-cover opacity-35"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/65 via-transparent to-violet-950/35" />
                <img
                  src="/bg-showcase/tab-objects-cutout.png"
                  alt="Pink lilies shown as a transparent cutout"
                  className="absolute inset-0 size-full object-contain p-5 sm:p-8"
                  loading="lazy"
                />
                <div className="absolute left-4 top-4 rounded-full border border-white/30 bg-black/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-white">
                  Bellix image studio
                </div>
              </div>
            </section>
          </div>
        )}

        {isLogoTool && logoModalOpen && file && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-md"
            role="presentation"
          >
            <section
              className="relative w-full max-w-[640px] overflow-hidden rounded-2xl bg-white shadow-[0_24px_90px_rgba(10,20,50,.28)]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="logo-remove-modal-title"
            >
              <header className="flex h-12 items-center justify-center border-b border-slate-100 px-12">
                <h2 id="logo-remove-modal-title" className="text-sm font-semibold text-slate-800">
                  Remove background
                </h2>
                <button
                  type="button"
                  onClick={() => setLogoModalOpen(false)}
                  aria-label="Close result dialog"
                  className="absolute right-3 top-2.5 grid size-7 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
                >
                  ×
                </button>
              </header>

              <div className="p-5 sm:px-10 sm:py-6">
                <div
                  className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-lg bg-slate-900"
                  style={result && !busy ? logoCheckerboard : undefined}
                >
                  <img
                    src={result || preview}
                    alt={result ? "Background-removed logo result" : "Logo being processed"}
                    className={`size-full object-contain ${busy ? "scale-[1.02] blur-[2px]" : ""}`}
                  />
                  {busy && (
                    <>
                      <div className="absolute inset-0 bg-slate-950/45" />
                      <div className="bellix-image-scan pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-violet-400/45 to-cyan-300/35" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-violet-300/70 shadow-[0_0_28px_10px_rgba(139,92,246,.38)]" />
                    </>
                  )}
                </div>
                {busy ? (
                  <div className="-mx-5 -mb-5 mt-4 flex items-center justify-center gap-3 bg-gradient-to-r from-sky-50 via-violet-50 to-fuchsia-50 px-5 py-4 text-sm text-violet-700 sm:-mx-10 sm:-mb-6">
                    <LoaderCircle className="animate-spin" size={20} />
                    <span>{stage || "Removing background…"}</span>
                    <span className="font-medium text-slate-500">{progress}%</span>
                  </div>
                ) : error ? (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-center">
                    <p className="text-sm text-red-700" role="alert">
                      {error}
                    </p>
                    <button
                      type="button"
                      onClick={() => void process(file)}
                      className="mt-3 text-sm font-semibold text-red-700 underline"
                    >
                      Try again
                    </button>
                  </div>
                ) : result ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-emerald-700">
                      Transparent PNG ready
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          processingRunRef.current += 1;
                          setBusy(false);
                          setFile(null);
                          setResult("");
                          setError("");
                          setLogoModalOpen(false);
                        }}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Try another
                      </button>
                      <button
                        type="button"
                        onClick={() => void download()}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#853df5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7431e0]"
                      >
                        <Download size={16} /> Download PNG
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </section>
          </div>
        )}

        {isBlackBackgroundTool && blackModalOpen && file && (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-md sm:p-6"
            role="presentation"
          >
            <section
              className="relative grid max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-[1.5rem] bg-white shadow-[0_30px_110px_rgba(10,15,35,.38)] md:grid-cols-[minmax(0,1.2fr)_minmax(290px,.8fr)]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="black-background-modal-title"
            >
              <button
                type="button"
                onClick={() => setBlackModalOpen(false)}
                aria-label="Close background removal dialog"
                className="absolute right-3 top-3 z-20 grid size-9 place-items-center rounded-full border border-slate-200 bg-white text-xl text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                ×
              </button>

              <div
                className="relative flex min-h-[260px] items-center justify-center overflow-hidden bg-slate-900 p-5 sm:min-h-[400px] sm:p-8"
                style={result && !busy && !error ? logoCheckerboard : undefined}
              >
                <img
                  src={result && !busy && !error ? result : preview}
                  alt={
                    result && !busy && !error
                      ? "Transparent background removal result"
                      : "Image being processed"
                  }
                  className={`max-h-[68vh] w-full object-contain ${busy ? "scale-[1.02] blur-[2px]" : ""}`}
                />
                {busy && (
                  <>
                    <div className="absolute inset-0 bg-slate-950/45" />
                    <div className="bellix-image-scan pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-violet-400/45 to-cyan-300/35" />
                    <div className="absolute inset-y-0 left-1/2 w-px bg-violet-300/70 shadow-[0_0_28px_10px_rgba(139,92,246,.38)]" />
                  </>
                )}
                {result && !busy && !error && (
                  <span className="absolute bottom-4 left-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm">
                    Transparent PNG
                  </span>
                )}
              </div>

              <div className="flex min-h-[330px] flex-col justify-center border-t border-slate-100 p-6 sm:p-9 md:border-l md:border-t-0">
                <p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">
                  Bellix image studio
                </p>
                <h2
                  id="black-background-modal-title"
                  className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                >
                  {busy
                    ? "Removing the black background"
                    : result && !error
                      ? "Your transparent image is ready"
                      : "We couldn’t finish this image"}
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {busy
                    ? "Keep this window open while Bellix creates your cutout. Your result will appear here."
                    : result && !error
                      ? "Review the cutout, then download the PNG or continue editing it in Canva."
                      : "Try processing the image again. Your original file is still available."}
                </p>

                {busy ? (
                  <div
                    className="mt-7 rounded-2xl bg-gradient-to-r from-sky-50 via-violet-50 to-fuchsia-50 p-4"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="flex items-center gap-3">
                      <LoaderCircle className="shrink-0 animate-spin text-violet-600" size={21} />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-violet-800">
                        {stage || "Preparing image…"}
                      </span>
                      <span className="text-sm font-bold tabular-nums text-slate-600">
                        {progress}%
                      </span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-400 transition-[width] duration-500"
                        style={{ width: `${Math.max(4, progress)}%` }}
                      />
                    </div>
                  </div>
                ) : error ? (
                  <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
                    <p className="text-sm leading-6 text-red-700" role="alert">
                      {error}
                    </p>
                    <button
                      type="button"
                      onClick={() => void process(file)}
                      className="mt-3 text-sm font-bold text-red-700 underline underline-offset-2"
                    >
                      Try again
                    </button>
                  </div>
                ) : result ? (
                  <div className="mt-7 space-y-3">
                    <button
                      type="button"
                      onClick={async () => {
                        const canvaWindow = window.open("https://www.canva.com/", "_blank");
                        if (canvaWindow) canvaWindow.opener = null;
                        try {
                          const imageBlob = await (await fetch(result)).blob();
                          const baseName = file.name.replace(/\.[^./\\]+$/, "") || "bellix-cutout";
                          const outcome = await handleEditInCanva(
                            imageBlob,
                            `${baseName}-transparent.png`,
                            undefined,
                            canvaWindow,
                          );
                          setCanvaMessage(outcome.message);
                        } catch {
                          setCanvaMessage(
                            "Canva could not open right now. Download the PNG and add it to your design.",
                          );
                        }
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 font-bold text-white transition hover:bg-violet-700"
                    >
                      <Sparkles size={17} /> Edit in Canva
                    </button>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => void download()}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
                      >
                        <Download size={17} /> Download PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          processingRunRef.current += 1;
                          setBusy(false);
                          setFile(null);
                          setResult("");
                          setError("");
                          setCanvaMessage("");
                          setBlackModalOpen(false);
                          fileInput.current?.click();
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                      >
                        <RefreshCw size={16} /> Try another
                      </button>
                    </div>
                    {canvaMessage && (
                      <p className="text-xs leading-5 text-slate-500" role="status">
                        {canvaMessage}
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
            </section>
          </div>
        )}

        {result && file && !isLogoTool && (
          <section className="mx-auto mt-12 max-w-4xl" aria-label="Before and after preview">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Review your result</h2>
              <span className="inline-flex items-center gap-1 text-sm text-emerald-700">
                <Check size={16} /> Preview ready
              </span>
            </div>
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border bg-[linear-gradient(45deg,#eee_25%,transparent_25%),linear-gradient(-45deg,#eee_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#eee_75%),linear-gradient(-45deg,transparent_75%,#eee_75%)] bg-[length:24px_24px] bg-[position:0_0,0_12px,12px_-12px,-12px_0px]">
              <img
                src={preview}
                alt="Before edit"
                className="absolute inset-0 h-full w-full object-contain"
              />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
              >
                <img src={result} alt="After edit" className="h-full w-full object-contain" />
              </div>
              <input
                aria-label="Compare original and edited image"
                type="range"
                min="0"
                max="100"
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
                className="absolute inset-x-4 bottom-4 w-[calc(100%-2rem)] accent-violet-600"
              />
            </div>
            <div className="mt-2 flex justify-between text-xs font-semibold text-slate-500">
              <span>Edited</span>
              <span>Original</span>
            </div>
          </section>
        )}

        {isLogoTool && (
          <div className="mx-auto max-w-6xl space-y-20 py-10 sm:space-y-28 sm:py-16">
            <section className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div
                className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 p-5 sm:p-8"
                style={logoCheckerboard}
              >
                <img
                  src="/bg-showcase/tab-logos-cutout.png"
                  alt="A logo on a transparent checkerboard"
                  className="size-full object-contain"
                  loading="lazy"
                />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-violet-700">
                  Clean edges, ready to use
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  Your one-click logo background remover
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  Remove the backdrop around your logo and get a transparent PNG for presentations,
                  storefronts, packaging, and brand kits.
                </p>
              </div>
            </section>

            <section className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div className="order-2 md:order-1">
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-violet-700">
                  Inspect the result
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  See your logo on transparency before you save it
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  Check the fine details against a checkerboard, then download the cutout when the
                  edges look right.
                </p>
              </div>
              <div className="relative order-1 aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-white md:order-2">
                <img
                  src="/bg-showcase/tab-logos-original.jpg"
                  alt="Logo before background removal"
                  className="absolute inset-0 size-full object-contain p-5"
                  loading="lazy"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 0 0 ${split}%)`, ...logoCheckerboard }}
                >
                  <img
                    src="/bg-showcase/tab-logos-cutout.png"
                    alt="Logo with its background removed"
                    className="size-full object-contain p-5"
                    loading="lazy"
                  />
                </div>
                <div
                  className="absolute inset-y-0 w-px bg-white shadow-[0_0_12px_rgba(15,23,42,.3)]"
                  style={{ left: `${split}%` }}
                />
                <input
                  aria-label="Compare logo before and after background removal"
                  type="range"
                  min="5"
                  max="95"
                  value={split}
                  onChange={(event) => setSplit(Number(event.target.value))}
                  className="absolute inset-x-4 bottom-4 w-[calc(100%-2rem)] accent-violet-600"
                />
              </div>
            </section>

            <section className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#f3efff] p-5 sm:p-8">
                <div className="rounded-xl bg-white p-4 shadow-[0_18px_50px_rgba(43,32,83,.12)] sm:p-6">
                  <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                    <span className="text-sm font-semibold text-slate-700">Brand canvas</span>
                    <span className="ml-auto rounded-md bg-violet-50 px-3 py-1 text-xs text-violet-700">
                      Transparent PNG
                    </span>
                  </div>
                  <div
                    className="grid min-h-44 place-items-center rounded-lg p-4"
                    style={logoCheckerboard}
                  >
                    <img
                      src="/bg-showcase/tab-logos-cutout.png"
                      alt="Logo ready to place in a design"
                      className="h-32 max-w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="mt-4 flex items-center justify-center gap-3" aria-hidden="true">
                    {["#853df5", "#ff5d76", "#ffb72e", "#182a45"].map((swatch) => (
                      <span
                        key={swatch}
                        className="size-5 rounded-full ring-2 ring-white shadow-sm"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-violet-700">
                  Continue your design elsewhere
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  Revamp your logo design with ease
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  Place the transparent PNG on a new color, layout, or campaign. Your logo is ready
                  to move into the design editor you already use.
                </p>
              </div>
            </section>

            <section className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-violet-700">
                  One asset, many placements
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  Keep a clean logo file for every channel
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  Use the same background-free mark on packaging, profile images, menus, and
                  storefronts without rebuilding the artwork for each surface.
                </p>
              </div>
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#c3b4ff] via-[#b5d2ff] to-[#bdf6e8] p-7 sm:p-10">
                <div className="mx-auto max-w-sm rounded-xl bg-white/95 p-5 shadow-[0_18px_45px_rgba(43,32,83,.16)]">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <span className="size-2 rounded-full bg-rose-400" />
                    <span className="size-2 rounded-full bg-amber-400" />
                    <span className="size-2 rounded-full bg-emerald-400" />
                    <span className="ml-auto text-[10px] font-medium text-slate-400">
                      brand-kit.png
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {["Packaging", "Social", "Storefront"].map((label, index) => (
                      <div
                        key={label}
                        className="rounded-lg border border-slate-100 p-2 text-center"
                      >
                        <div
                          className={`grid aspect-square place-items-center rounded-md ${
                            index === 1
                              ? "bg-[#f4efff]"
                              : index === 2
                                ? "bg-[#eff8ff]"
                                : "bg-[#fff6ed]"
                          }`}
                        >
                          <img
                            src="/bg-showcase/tab-logos-cutout.png"
                            alt=""
                            className="size-12 object-contain"
                            loading="lazy"
                          />
                        </div>
                        <span className="mt-2 block text-[9px] font-medium text-slate-500">
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="grid items-center gap-8 rounded-3xl bg-[#f6f4ff] p-6 sm:p-10 md:grid-cols-2 md:gap-14">
              <div className="relative grid grid-cols-2 gap-3">
                {["/bg-showcase/tab-products-cutout.png", "/bg-showcase/tab-people-cutout.png"].map(
                  (image) => (
                    <div
                      key={image}
                      className="grid aspect-[4/5] place-items-center overflow-hidden rounded-xl border border-white bg-white p-3 shadow-sm"
                      style={logoCheckerboard}
                    >
                      <img
                        src={image}
                        alt="Transparent background cutout example"
                        className="size-full object-contain"
                        loading="lazy"
                      />
                    </div>
                  ),
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-violet-700">
                  More than logos
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
                  Make every image ready for its next use
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  The same clean cutout workflow also works for product shots and portraits. Start
                  with a logo, then explore the other Bellix image tools when you need them.
                </p>
                <Link
                  to="/tools"
                  className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#853df5] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#7431e0]"
                >
                  Explore image tools <ArrowRight size={16} />
                </Link>
              </div>
            </section>
          </div>
        )}

        <section className="mx-auto mt-20 max-w-6xl">
          <p className="text-sm font-bold uppercase tracking-[.16em] text-violet-700">
            How it works
          </p>
          <h2 className="mt-2 text-3xl font-bold">A simple edit, in three steps</h2>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {[
              ["01", "Add your image", "Choose a supported file or drop it into the editor."],
              ["02", "Adjust and preview", "Set the effect controls and create a real preview."],
              ["03", "Download your edit", "Compare the result and save the PNG to your device."],
            ].map(([number, title, copy]) => (
              <article key={number} className="rounded-2xl border border-slate-200 bg-white p-6">
                <span className="text-sm font-black text-violet-700">{number}</span>
                <h3 className="mt-3 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-16 max-w-6xl">
          <h2 className="text-3xl font-bold">Useful tools for everyday image work</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tool.benefits.map((item) => (
              <div key={item} className="rounded-2xl bg-[#f4fbfb] p-5">
                <Sparkles className="text-violet-600" size={20} />
                <h3 className="mt-4 font-bold">{item}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Make a focused edit and review it before export.
                </p>
              </div>
            ))}
          </div>
        </section>
        <section className="mx-auto mt-16 max-w-6xl rounded-3xl bg-slate-50 p-6 sm:p-9">
          <h2 className="text-3xl font-bold">Made for real creative workflows</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            {tool.useCases.map((item) => (
              <span
                key={item}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
              >
                {item}
              </span>
            ))}
          </div>
          <p className="mt-5 max-w-3xl leading-7 text-slate-600">{tool.intro}</p>
        </section>
        <section className="mx-auto mt-16 max-w-4xl">
          <h2 className="text-3xl font-bold">Frequently asked questions</h2>
          <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200 px-5">
            {tool.faqs.map((faq) => (
              <details key={faq.question} className="py-4">
                <summary className="cursor-pointer font-bold">{faq.question}</summary>
                <p className="mt-3 text-sm leading-6 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="mx-auto mt-16 max-w-6xl">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-violet-700">
                Explore more
              </p>
              <h2 className="mt-2 text-3xl font-bold">More Bellix image tools</h2>
            </div>
            <Link to="/tools" className="hidden items-center gap-2 font-bold sm:inline-flex">
              All tools <ArrowRight size={17} />
            </Link>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {IMAGE_TOOLS.filter((item) => item.slug !== tool.slug).map((item) => (
              <Link
                key={item.slug}
                to={`/tools/${item.slug}`}
                className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-violet-300 hover:bg-violet-50"
              >
                <img src={item.image} alt="" className="size-12 rounded-lg object-cover" />
                <span className="flex-1 text-sm font-bold">{item.title}</span>
                <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </section>
        <section className="mx-auto mt-20 max-w-5xl rounded-3xl bg-[#ddfbfa] px-6 py-12 text-center sm:px-10">
          <h2 className="text-3xl font-bold sm:text-4xl">Ready for a cleaner image?</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-600">
            Open the Bellix editor and make your next image adjustment in a few steps.
          </p>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="mt-6 rounded-xl bg-violet-600 px-6 py-3 font-bold text-white"
          >
            Start editing
          </button>
        </section>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: tool.faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer },
            })),
          }),
        }}
      />
    </main>
  );
}
