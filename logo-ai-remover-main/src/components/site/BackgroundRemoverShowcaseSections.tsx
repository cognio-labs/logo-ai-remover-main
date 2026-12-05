"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Image as ImageIcon, RotateCcw, Upload } from "lucide-react";
import "./background-remover-showcase.css";

type CategoryId = "people" | "products" | "animals" | "objects" | "logos";

interface CategoryItem {
  id: CategoryId;
  label: string;
  title: string;
  original: string;
  cutout: string;
}

const SHOWCASE_CATEGORIES: CategoryItem[] = [
  {
    id: "people",
    label: "People",
    title: "Group portrait isolated with flyaway curl and shoulder detail",
    original: "/bg-showcase/tab-people-original.jpg",
    cutout: "/bg-showcase/tab-people-cutout.png",
  },
  {
    id: "products",
    label: "Products",
    title: "Cobalt satin heel and quilted handbag cutout",
    original: "/bg-showcase/tab-products-original.jpg",
    cutout: "/bg-showcase/tab-products-cutout.png",
  },
  {
    id: "animals",
    label: "Animals",
    title: "Fluffy cream Pomeranian on plush lavender cushion cutout",
    original: "/bg-showcase/tab-animals-original.jpg",
    cutout: "/bg-showcase/tab-animals-cutout.png",
  },
  {
    id: "objects",
    label: "Objects",
    title: "Blooming pink oriental lilies and green foliage cutout",
    original: "/bg-showcase/tab-objects-original.jpg",
    cutout: "/bg-showcase/tab-objects-cutout.png",
  },
  {
    id: "logos",
    label: "Logos",
    title: "Clean editorial wordmark logo on transparent canvas",
    original: "/bg-showcase/tab-logos-original.jpg",
    cutout: "/bg-showcase/tab-logos-cutout.png",
  },
];

const BULK_PRODUCTS = [
  {
    src: "/bg-showcase/bulk-01-heel-bag.png",
    alt: "Cobalt heel and magenta quilted handbag cutout",
  },
  {
    src: "/bg-showcase/bulk-02-cases.png",
    alt: "Minimalist lime and coral smartphone cases cutout",
  },
  { src: "/bg-showcase/bulk-03-sneaker.png", alt: "High-top monochrome leather sneaker cutout" },
  {
    src: "/bg-showcase/bulk-04-perfume.png",
    alt: "Frosted glass botanical fragrance bottle cutout",
  },
  { src: "/bg-showcase/bulk-05-amber-bottle.png", alt: "Amber apothecary pump bottle cutout" },
  { src: "/bg-showcase/bulk-06-daisy.png", alt: "Tangerine and yellow gerbera daisies cutout" },
  { src: "/bg-showcase/bulk-07-ring.png", alt: "Faceted emerald gemstone ring cutout" },
  { src: "/bg-showcase/bulk-08-lilies.png", alt: "Pink oriental lily floral arrangement cutout" },
  { src: "/bg-showcase/bulk-09-cube.png", alt: "3D translucent glassmorphic cube cutout" },
  { src: "/bg-showcase/bulk-10-cobalt-bag.png", alt: "Cobalt blue structured handbag cutout" },
  { src: "/bg-showcase/bulk-11-lime-case.png", alt: "Minimalist lime-green phone case cutout" },
  { src: "/bg-showcase/bulk-12-pet.png", alt: "Fluffy Pomeranian dog cutout" },
];

const HOW_TO_STEPS = [
  {
    step: "1",
    title: "Upload your image",
    text: "Upload an image from your device, drag and drop it onto this page, or paste from your clipboard with Ctrl+V. Bellix supports PNG, JPG, WebP, AVIF, and HEIC.",
  },
  {
    step: "2",
    title: "Remove the background",
    text: "Bellix automatically separates your subject once your upload begins. Preview the transparent result and compare it against the original photo before saving.",
  },
  {
    step: "3",
    title: "Download or keep editing",
    text: "Select Download PNG for a crisp transparent asset, or stay in the studio editor to refine edges with Erase and Restore, swap colors, or add backdrops.",
  },
];

const PHOTO_EDITOR_PILLS: Array<{ label: string; href?: string }> = [
  { label: "Bulk Background Remover" },
  { label: "Video Watermark Remover", href: "/video" },
  { label: "Image Cutout" },
  { label: "Remove Background from Logo" },
  { label: "Photo Background Change" },
  { label: "Blur Background" },
  { label: "Remove White Background" },
  { label: "Image Watermark Remover", href: "/image" },
  { label: "Change Background Color of an Image" },
  { label: "PDF Watermark Remover", href: "/pdf-watermark-remover" },
  { label: "Remove Black Background" },
  { label: "Sample Cutouts", href: "/background-remover/sample-images" },
  { label: "All Editing Tools", href: "/tools" },
];

function UploadImageCta({
  label = "Upload your image",
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bellix-bg-cta-btn inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold cursor-pointer"
    >
      <Upload className="size-4 stroke-[2.2]" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function BackgroundRemoverShowcaseSections({
  onTriggerUpload,
}: {
  onTriggerUpload: () => void;
}) {
  const [activeCategory, setActiveCategory] = useState<CategoryId>("people");
  const [showOriginal, setShowOriginal] = useState(false);
  const [scanRunId, setScanRunId] = useState(0);

  const activeItem =
    SHOWCASE_CATEGORIES.find((cat) => cat.id === activeCategory) ?? SHOWCASE_CATEGORIES[0];

  const handleSelectTab = (id: CategoryId) => {
    setActiveCategory(id);
    setShowOriginal(false);
    setScanRunId((n) => n + 1);
  };

  return (
    <div className="bg-white text-[#0f172a] border-b border-slate-200/80">
      {/* 1. ONE TOOL. MANY WAYS TO CREATE. */}
      <section
        aria-labelledby="one-tool-heading"
        className="mx-auto max-w-6xl px-3.5 py-10 sm:px-6 sm:py-20"
      >
        <div className="text-center">
          <h2
            id="one-tool-heading"
            className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0b0f0d] leading-[1.15] text-balance"
          >
            One tool. Many ways to create.
          </h2>

          {/* Floating Category Pill Tabs */}
          <div className="mt-4 sm:mt-7 flex justify-center">
            <div
              role="tablist"
              aria-label="Background removal subject examples"
              className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl sm:rounded-full bg-white p-1.5 shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/80"
            >
              {SHOWCASE_CATEGORIES.map((tab) => {
                const isActive = tab.id === activeCategory;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectTab(tab.id)}
                    className={`rounded-full px-3 py-1.5 text-xs sm:px-5 sm:py-2 sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? "bellix-bg-pill-active"
                        : "text-slate-700 hover:text-slate-950 hover:bg-slate-100/80"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Showcase Frame */}
        <div className="mt-8 mx-auto max-w-4xl">
          <div className="relative isolate aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200/90 shadow-[0_14px_40px_rgba(15,23,42,0.08)] bellix-bg-checkerboard">
            <img
              src={activeItem.cutout}
              alt={activeItem.title}
              className="absolute inset-0 size-full object-contain select-none"
              decoding="async"
            />

            {showOriginal ? (
              <img
                src={activeItem.original}
                alt={`${activeItem.label} original photo before background removal`}
                className="absolute inset-0 size-full object-contain bg-white select-none"
                decoding="async"
              />
            ) : (
              scanRunId > 0 && (
                <div key={`${activeCategory}-${scanRunId}`} aria-hidden="true">
                  <img
                    src={activeItem.original}
                    alt=""
                    className="bellix-showcase-original-wipe absolute inset-0 size-full object-contain bg-white pointer-events-none select-none"
                  />
                  <div className="bellix-showcase-scan-bar" />
                </div>
              )
            )}

            {/* Interactive Original / Replay Scan toggle */}
            <div className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-10 flex max-w-[calc(100%-1.25rem)] flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowOriginal((prev) => !prev)}
                className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] sm:px-3 sm:py-1.5 sm:text-xs font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                {showOriginal ? "Show cutout" : "Show original"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowOriginal(false);
                  setScanRunId((n) => n + 1);
                }}
                aria-label="Replay scan preview"
                className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] sm:px-3 sm:py-1.5 sm:text-xs font-semibold text-indigo-700 shadow-sm ring-1 ring-slate-200 hover:bg-indigo-50 cursor-pointer"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>Scan</span>
              </button>
            </div>
          </div>

          <div className="mt-8 flex justify-center">
            <UploadImageCta onClick={onTriggerUpload} />
          </div>
        </div>
      </section>

      {/* 2. FOUR ALTERNATING FEATURE SHOWCASE BLOCKS */}
      <section
        aria-label="Background remover capabilities"
        className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-10 space-y-10 sm:space-y-24"
      >
        {/* Block 1: Precision */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0b0f0d]">
              Remove backgrounds with precision
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              Remove your photo&apos;s background in seconds with one click. Bellix automatically
              isolates your subject with no tracing or manual selections needed. For finer control,
              zoom in and use Erase and Restore to refine delicate details like flyaway hair, fur,
              and jewelry for a clean finish.
            </p>
          </div>
          <div className="lg:col-span-7">
            <div className="relative isolate aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 shadow-sm bellix-bg-checkerboard">
              <img
                src="/bg-showcase/feature-precision-cutout.png"
                alt="Editorial model cutout with transparent background"
                className="absolute inset-0 size-full object-cover object-center select-none"
                loading="lazy"
                decoding="async"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ clipPath: "inset(0 43% 0 0)" }}
              >
                <img
                  src="/bg-showcase/feature-precision-original.jpg"
                  alt="Editorial model against pastel studio backdrop before removal"
                  className="size-full object-cover object-center select-none"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-[57%] w-[2px] bg-white/90 shadow-sm"
              />
              {/* Floating BG Remover UI badge */}
              <div
                aria-hidden="true"
                className="absolute top-5 left-[54%] -translate-x-1/2 flex flex-col items-end gap-1 pointer-events-none"
              >
                <span className="rounded-xl bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-indigo-700 shadow-lg ring-1 ring-slate-200/80">
                  BG Remover
                </span>
                <div className="translate-x-10 -translate-y-1 flex items-start gap-0.5">
                  <span className="inline-block size-3.5 rotate-[-20deg] border-l-[10px] border-l-yellow-400 border-y-[6px] border-y-transparent drop-shadow" />
                  <span className="mt-2 rounded-full bg-yellow-300 px-2.5 py-0.5 text-[11px] font-bold text-slate-900 shadow">
                    Maya
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Block 2: Reusable transparent asset */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 shadow-sm bellix-bg-checkerboard">
              <img
                src="/bg-showcase/feature-reusable-cutout.png"
                alt="Vibrant orange and yellow gerbera daisies on transparent background"
                className="absolute inset-0 size-full object-contain p-3 select-none"
                loading="lazy"
                decoding="async"
              />
              {/* Floating Download popover matching screenshot */}
              <div className="absolute top-5 right-5 sm:top-7 sm:right-7 w-44 sm:w-52 rounded-xl bg-white p-3 shadow-xl ring-1 ring-slate-200/90">
                <div className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon className="size-3.5 text-slate-500" aria-hidden="true" />
                    <span>PNG</span>
                  </span>
                  <ChevronDown className="size-3.5 text-slate-400" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={onTriggerUpload}
                  className="mt-2.5 w-full rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] py-2 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer"
                >
                  Download
                </button>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-5 right-2 flex items-center gap-0.5"
                >
                  <span className="inline-block size-3 rotate-[-25deg] border-l-[10px] border-l-emerald-500 border-y-[6px] border-y-transparent drop-shadow" />
                  <span className="mt-2 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                    Kiran
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 space-y-3 order-1 lg:order-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0b0f0d]">
              Create a reusable transparent asset
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              Download your finished image as a transparent PNG to layer your subject over other
              graphics or place it on any color. With no background attached, your image fits easily
              into different layouts, brand cards, and storefront listings.
            </p>
          </div>
        </div>

        {/* Block 3: Whole new look */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0b0f0d]">
              Give your image a whole new look
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              Create a new scene for your subject with solid marketplace white, custom brand colors,
              or rich scenic backdrops. Match the lighting, colors, and mood to your campaign, then
              export a polished image in seconds.
            </p>
          </div>
          <div className="lg:col-span-7">
            <div className="relative isolate aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 shadow-sm bellix-bg-checkerboard">
              <div
                aria-hidden="true"
                className="absolute inset-y-0 right-0 left-[44%] overflow-hidden"
              >
                <img
                  src="/bg-showcase/feature-scene-desert.jpg"
                  alt=""
                  className="size-full object-cover select-none"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <img
                src="/bg-showcase/feature-scene-product-cutout.png"
                alt="Minimalist floating phone cases placed over transparent and desert scenes"
                className="relative z-10 size-full object-contain p-4 pb-14 select-none"
                loading="lazy"
                decoding="async"
              />
              {/* Prompt-style backdrop preview bar */}
              <div className="absolute inset-x-4 sm:inset-x-8 bottom-4 z-20 flex items-center justify-between gap-2 rounded-xl bg-white/95 p-2 pl-3.5 shadow-lg ring-1 ring-indigo-200/80 backdrop-blur-sm">
                <span className="truncate text-xs sm:text-sm text-slate-700">
                  A desert with rolling sand dunes...
                </span>
                <button
                  type="button"
                  onClick={onTriggerUpload}
                  className="shrink-0 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
                >
                  Generate
                </button>
                <div
                  aria-hidden="true"
                  className="pointer-events-none hidden sm:flex items-center gap-0.5 absolute -top-7 right-5"
                >
                  <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                    Nia
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Block 4: Resize and create across devices */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div
              className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl p-4 sm:p-6 shadow-sm"
              style={{
                background: "linear-gradient(135deg, #fed7aa 0%, #fda4af 55%, #f472b6 100%)",
              }}
            >
              {/* Small vertical frame bottom-left */}
              <div className="absolute bottom-4 left-4 w-[21%] aspect-[3/4] rounded-md overflow-hidden bg-white shadow-md bellix-bg-checkerboard-sm">
                <img
                  src="/bg-showcase/feature-resize-cutout.png"
                  alt="Portrait cutout resized for vertical story layout"
                  className="size-full object-cover object-top select-none"
                  decoding="async"
                />
              </div>

              {/* Small wide frame top-right */}
              <div className="hidden sm:block absolute top-4 right-4 w-[34%] aspect-[16/10] rounded-md overflow-hidden bg-white shadow-md bellix-bg-checkerboard-sm">
                <img
                  src="/bg-showcase/feature-resize-cutout.png"
                  alt="Portrait cutout resized for widescreen banner"
                  className="size-full object-cover object-top select-none"
                  decoding="async"
                />
              </div>

              {/* Center selected square frame with purple resize handles */}
              <div className="relative mx-auto mt-4 sm:mt-6 w-[48%] aspect-square rounded-md border-[2.5px] border-violet-600 bg-white shadow-xl bellix-bg-checkerboard-sm">
                <img
                  src="/bg-showcase/feature-resize-cutout.png"
                  alt="Portrait cutout framed for square social post"
                  className="size-full object-cover object-top select-none"
                  decoding="async"
                />
                <span className="absolute -top-1.5 -left-1.5 size-2.5 rounded-full bg-white border-2 border-violet-600" />
                <span className="absolute -top-1.5 -right-1.5 size-2.5 rounded-full bg-white border-2 border-violet-600" />
                <span className="absolute -bottom-1.5 -left-1.5 size-2.5 rounded-full bg-white border-2 border-violet-600" />
                <span className="absolute -bottom-1.5 -right-1.5 size-2.5 rounded-full bg-white border-2 border-violet-600" />
                <div
                  aria-hidden="true"
                  className="absolute -top-8 left-1/2 -translate-x-1/2 flex items-center gap-1.5 pointer-events-none"
                >
                  <span className="rounded-full bg-cyan-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                    Hugo
                  </span>
                  <span className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-violet-700 shadow-md ring-1 ring-slate-200">
                    Resize
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 space-y-3 order-1 lg:order-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0b0f0d]">
              Resize and create across devices
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              Adapt your background-free image for square posts, vertical stories, presentations,
              and web banners while keeping your subject crisp and in proportion. Work directly in
              your browser across desktop or mobile.
            </p>
          </div>
        </div>

        <div className="pt-2 flex justify-center">
          <UploadImageCta onClick={onTriggerUpload} />
        </div>
      </section>

      {/* 3. HOW TO REMOVE + WHY CHOOSE BELLIX */}
      <section
        aria-labelledby="how-to-cards-heading"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <h2
          id="how-to-cards-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0b0f0d]"
        >
          How to remove the background from an image
        </h2>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          {HOW_TO_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl bg-[#f4f5f7] p-6 border border-slate-200/70 flex flex-col gap-3"
            >
              <span className="inline-flex size-7 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-800 shadow-xs ring-1 ring-slate-200">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-[#0b0f0d]">{item.title}</h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-4">
            <h2 className="text-2xl font-bold tracking-tight text-[#0b0f0d]">Why choose Bellix?</h2>
          </div>
          <div className="md:col-span-8 space-y-2.5">
            <h3 className="text-lg font-bold text-[#0b0f0d]">From photo to finished asset</h3>
            <p className="text-sm leading-relaxed text-slate-600">
              With Bellix, background removal fits directly into a fast editing workflow. Go from
              raw image to clean transparent PNG with manual Erase and Restore brushes, solid
              marketplace backgrounds, and custom backdrops in one workspace — without switching
              apps or losing original resolution.
            </p>
          </div>
        </div>
      </section>

      {/* 4. REMOVE BACKGROUNDS IN BULK */}
      <section
        aria-labelledby="bulk-removal-heading"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6"
      >
        <div
          className="overflow-hidden rounded-3xl border border-indigo-100/90 pt-10 sm:pt-14 px-4 sm:px-8 pb-8"
          style={{
            background: "linear-gradient(180deg, #f5f6ff 0%, #eaedff 100%)",
          }}
        >
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="bulk-removal-heading"
              className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0b0f0d]"
            >
              Remove backgrounds in bulk
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
              Create clean transparent cutouts across your product catalog without repeating manual
              tracing for every shot. Export crisp PNGs ready for storefronts, product listings, and
              marketing creatives.
            </p>
            <div className="mt-6 flex justify-center">
              <UploadImageCta label="Upload images" onClick={onTriggerUpload} />
            </div>
          </div>

          {/* Product cutout mosaic */}
          <div className="mt-9 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 sm:gap-4">
            {BULK_PRODUCTS.map((product) => (
              <button
                key={product.src}
                type="button"
                onClick={onTriggerUpload}
                title="Try removing background from your own product photo"
                className="group aspect-square rounded-xl overflow-hidden border border-white/90 shadow-sm bellix-bg-checkerboard-sm p-2 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
              >
                <img
                  src={product.src}
                  alt={product.alt}
                  className="size-full object-contain transition-transform duration-200 group-hover:scale-105 select-none"
                  decoding="async"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. EXPLORE MORE PHOTO EDITOR FEATURES + BOTTOM UPLOAD CTA */}
      <section
        aria-labelledby="more-features-heading"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4">
            <h2
              id="more-features-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0b0f0d]"
            >
              Explore more Photo Editor features
            </h2>
          </div>

          <div className="lg:col-span-8 flex flex-wrap gap-2.5">
            {PHOTO_EDITOR_PILLS.map((pill) =>
              pill.href ? (
                <Link
                  key={pill.label}
                  href={pill.href}
                  className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-800"
                >
                  {pill.label}
                </Link>
              ) : (
                <button
                  key={pill.label}
                  type="button"
                  onClick={onTriggerUpload}
                  className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-800 cursor-pointer"
                >
                  {pill.label}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <UploadImageCta onClick={onTriggerUpload} />
        </div>
      </section>
    </div>
  );
}
