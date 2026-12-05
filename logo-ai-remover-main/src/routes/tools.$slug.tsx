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
  const fileInput = useRef<HTMLInputElement>(null);
  const trackedSlugRef = useRef<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [bgFile, setBgFile] = useState<File | null>(null);
  const [result, setResult] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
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

  const setUpload = (next: File) => {
    setError("");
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
    emitToolEvent("upload_started", tool.slug);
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
  const process = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    setProgress(3);
    setStage("Starting");
    emitToolEvent("tool_started", tool.slug);
    const backgroundUrl = bgFile ? URL.createObjectURL(bgFile) : undefined;
    try {
      const blob =
        tool.mode === "screenshot"
          ? await styleScreenshot(file, { color, padding, radius, shadow, frame })
          : await processImageTool(file, tool.mode, {
              amount,
              color,
              backgroundUrl,
              onProgress: (value, label) => {
                setProgress(value);
                setStage(label);
              },
            });
      setResult(URL.createObjectURL(blob));
      setProgress(100);
      setStage("Ready to download");
      emitToolEvent("processing_completed", tool.slug);
    } catch (reason) {
      emitToolEvent("processing_failed", tool.slug);
      setError(
        reason instanceof Error
          ? reason.message
          : "The image could not be processed. Try again with another file.",
      );
    } finally {
      if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
      setBusy(false);
    }
  };
  const processBatch = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files).slice(0, 20);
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
        const blob = await processImageTool(rows[i].file, "remove");
        rows[i] = { ...rows[i], state: "Done", url: URL.createObjectURL(blob) };
        completed += 1;
      } catch (reason) {
        rows[i] = { ...rows[i], state: reason instanceof Error ? reason.message : "Failed" };
      }
      setQueue([...rows]);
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
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-950">
            <Sparkles size={16} /> Bellix image studio
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{tool.title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            {tool.description}
          </p>
        </div>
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
                <img
                  src={preview}
                  alt="Selected image preview"
                  className="h-28 w-full rounded-xl object-contain bg-slate-100 sm:w-[120px]"
                />
                <div>
                  <strong className="block truncate">{file.name}</strong>
                  <span className="text-sm text-slate-500">
                    {(file.size / 1048576).toFixed(2)} MB · {file.type.split("/")[1].toUpperCase()}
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
                      max={tool.mode === "pixelate" ? 48 : tool.mode.startsWith("key-") ? 180 : 30}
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
              <div className="mt-5" role="status" aria-live="polite">
                <div className="mb-2 flex justify-between text-sm">
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle className="animate-spin" size={16} />
                    {stage}
                  </span>
                  <span>{progress}%</span>
                </div>
                <progress className="w-full accent-violet-600" max="100" value={progress} />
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

        {result && file && (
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
