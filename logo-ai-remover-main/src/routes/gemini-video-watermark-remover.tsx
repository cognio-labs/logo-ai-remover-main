"use client";

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Download,
  Upload,
  ArrowRight,
  ShieldCheck,
  FileVideo,
  Monitor,
  Crop,
  Layers,
  Check,
  CheckCircle2,
  Zap,
} from "lucide-react";
import { JobVideoCleaner } from "@/components/site/JobVideoCleaner";
import { VideoTrustBadges } from "@/components/site/VideoTrustBadges";
import "@/video-card.css";
import { VideoDemo } from "@/components/site/VideoDemo";
import { HowItWorksGuide } from "@/components/site/HowItWorksGuide";
import { howItWorksGuides } from "@/data/howItWorksGuides";

export const Route = createFileRoute("/gemini-video-watermark-remover")({
  head: () => ({
    meta: [
      { title: "Gemini & Veo Video Watermark Remover | Bellix.us" },
      {
        name: "description",
        content:
          "Remove Google Gemini stars and Veo video watermarks frame by frame. Restore clean video with consistent motion and no blur — supports MP4 and MOV.",
      },
      { rel: "canonical", href: "https://www.bellix.us/video" },
      { property: "og:url", content: "https://www.bellix.us/video" },
      {
        property: "og:title",
        content: "Gemini & Veo Video Watermark Remover",
      },
      {
        property: "og:description",
        content:
          "Remove Google Gemini stars and Veo video watermarks. Supports MP4 and MOV. Clean, flicker-free results.",
      },
      { property: "og:image", content: "https://www.bellix.us/og-image.jpg" },
      { property: "og:image:secure_url", content: "https://www.bellix.us/og-image.jpg" },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Bellix.us — Gemini & Veo Video Watermark Remover" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "Gemini & Veo Video Watermark Remover",
      },
      {
        name: "twitter:description",
        content:
          "Remove Google Gemini stars and Veo video watermarks. Supports MP4 and MOV. Clean, flicker-free results.",
      },
      { name: "twitter:image", content: "https://www.bellix.us/og-image.jpg" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Gemini & Veo Video Watermark Remover",
          url: "https://www.bellix.us/video",
          applicationCategory: "VideoEditor",
          operatingSystem: "Web",
          description:
            "Remove Google Gemini and Veo video watermarks online with frame-by-frame reconstruction. Supports MP4 and MOV formats.",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          provider: { "@type": "Organization", name: "Bellix.us", url: "https://www.bellix.us/" },
        }),
      },
    ],
  }),
  component: GeminiVideoRemoverPage,
});

const INSPIRATION_ITEMS = [
  {
    id: 1,
    img: "/inspirations/insp_1.webp",
    title: "Cool Puppy Sunglasses",
    category: "Character Design",
    prompt:
      "A stylish cute golden puppy wearing sunglasses and yellow turtleneck knitted sweater, soft lighting, 8k",
  },
  {
    id: 2,
    img: "/inspirations/insp_2.webp",
    title: "Astronaut in Floral Cave",
    category: "Illustration",
    prompt:
      "An astronaut standing in a surreal blooming orange flower cavern tunnel, golden hour glow, volumetric rays",
  },
  {
    id: 3,
    img: "/inspirations/insp_3.webp",
    title: "Baseball Batter Motion",
    category: "Video Storyboard",
    prompt:
      "Dynamic slow motion shot of a professional baseball player hitting a fastball under stadium floodlights",
  },
  {
    id: 4,
    img: "/inspirations/insp_4.webp",
    title: "Cyberpunk VR Visor",
    category: "Product Design",
    prompt:
      "Futuristic VR headset eyewear worn by a model in a neon purple cyber room, photorealistic reflections",
  },
  {
    id: 5,
    img: "/inspirations/insp_5.webp",
    title: "Pastel Flower Portrait",
    category: "Poster Advertising",
    prompt:
      "Editorial beauty portrait of a Korean woman holding pink wildflowers against vivid sky blue background",
  },
  {
    id: 6,
    img: "/inspirations/insp_6.webp",
    title: "Classic Flower Still Life",
    category: "Illustration",
    prompt:
      "Oil painting still life of lilies, peonies, tulips and fruit in a glass vase against a dark backdrop",
  },
  {
    id: 7,
    img: "/inspirations/insp_7.webp",
    title: "Black and White Portrait",
    category: "Poster Advertising",
    prompt:
      "Editorial black and white portrait with short tousled hair and a raised collar, soft side light",
  },
  {
    id: 8,
    img: "/inspirations/insp_8.webp",
    title: "Neon Motion Blur",
    category: "Video Storyboard",
    prompt:
      "Silhouette of a person with flowing hair moving through streaks of neon city light, long exposure look",
  },
  {
    id: 9,
    img: "/inspirations/insp_9.webp",
    title: "Plush Chick with Heart Shades",
    category: "Character Design",
    prompt:
      "Fluffy yellow plush chick in pink heart sunglasses and a pink hair wrap, holding a pink toy water gun",
  },
  {
    id: 10,
    img: "/inspirations/insp_10.webp",
    title: "Profile Line-up",
    category: "Poster Advertising",
    prompt:
      "Five people of different ages standing in a row in side profile, plain light studio background",
  },
  {
    id: 11,
    img: "/inspirations/insp_11.webp",
    title: "Neon Bokeh Portrait",
    category: "Video Storyboard",
    prompt: "Portrait looking over one shoulder, surrounded by pink and blue bokeh lights",
  },
  {
    id: 12,
    img: "/inspirations/insp_12.webp",
    title: "Red Gown Fashion Sketch",
    category: "Product Design",
    prompt:
      "Fashion illustration of a layered red and black ruffled gown, ink and watercolour on white",
  },
  {
    id: 13,
    img: "/inspirations/insp_13.webp",
    title: "Plush Lamb with Lily",
    category: "Character Design",
    prompt:
      "Soft plush lamb in yellow sunglasses and yellow dungarees holding a pink lily under a blue sky",
  },
  {
    id: 14,
    img: "/inspirations/insp_14.webp",
    title: "Low Key Portrait",
    category: "Other",
    prompt: "Close portrait in warm low light with loose dark hair and a deep shadow background",
  },
  {
    id: 15,
    img: "/inspirations/insp_15.webp",
    title: "Doodle Selfie",
    category: "Poster Advertising",
    prompt:
      "Sunny selfie with an iced drink, decorated with hand drawn white doodles of headphones and music notes",
  },
  {
    id: 16,
    img: "/inspirations/insp_16.webp",
    title: "Colourful Group Portrait",
    category: "Brand Design",
    prompt:
      "Four smiling friends in bright patterned clothes posing together on a white background",
  },
  {
    id: 17,
    img: "/inspirations/insp_17.webp",
    title: "Eyes Above the Water",
    category: "Other",
    prompt: "Extreme close up of blue eyes and wet hair just above rippling water",
  },
  {
    id: 18,
    img: "/inspirations/insp_18.webp",
    title: "Cartoon Mirror Selfie",
    category: "Illustration",
    prompt:
      "Cute illustrated mirror selfie in a blue college sweatshirt, surrounded by teddy bear stickers",
  },
  {
    id: 19,
    img: "/inspirations/insp_19.webp",
    title: "Watercolor Café Moment",
    category: "Illustration",
    prompt:
      "Watercolor drawing of a person enjoying cake and coffee at a small table, with handwritten notes",
  },
  {
    id: 20,
    img: "/inspirations/insp_20.webp",
    title: "Wet Skin Close Up",
    category: "Video Storyboard",
    prompt: "Cinematic close up of a face with wet hair and water droplets on the skin, warm light",
  },
  {
    id: 21,
    img: "/inspirations/insp_21.webp",
    title: "Black Cat Painting",
    category: "Illustration",
    prompt:
      "Painted portrait of a black cat with amber eyes beside a golden leaf branch on a textured backdrop",
  },
];

const VIDEO_FAQS = [
  {
    question: "Can I upload my own video?",
    answer: "Choose an MP4, MOV, WebM or MKV clip up to 500 MB.",
  },
  {
    question: "Will the output keep the original quality?",
    answer:
      "The MP4 export keeps the source dimensions and frame timing. H.264 re-encodes the picture. In your browser the original audio track is copied, and processing stops with an error if it cannot be kept. If the video worker handles a clip, audio is converted to AAC.",
  },
  {
    question: "Where is the Gemini mark shown?",
    answer:
      "In the demonstration, the Gemini mark is shown only on the Before frame. The After frame stays clean so the comparison is easy to inspect.",
  },
  {
    question: "Can I download the result?",
    answer:
      "Yes. Video downloads as MP4 and images download as full-resolution PNG. JPG uploads also get a quality-95 JPG option.",
  },
];

const CATEGORIES = [
  "All",
  "UI Design",
  "Poster Advertising",
  "Product Design",
  "Brand Design",
  "Illustration",
  "Character Design",
  "Video Storyboard",
  "Architecture Design",
  "Other",
].filter(
  (name) =>
    name === "All" ||
    INSPIRATION_ITEMS.some((item) => item.category === name),
);

export default function GeminiVideoRemoverPage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeModalItem, setActiveModalItem] = useState<(typeof INSPIRATION_ITEMS)[0] | null>(
    null,
  );

  const filteredInspirations =
    selectedCategory === "All"
      ? INSPIRATION_ITEMS
      : INSPIRATION_ITEMS.filter((item) => item.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#f7f5ee] text-[#0b0f0d] font-sans pb-24">
      {/* 1. HERO & UPLOAD SECTION (Landscape Header + Wide Dual-View Card Below) */}
      <section className="premium-tool-hero relative pt-3 pb-8 sm:pt-4 sm:pb-10 px-3.5 sm:px-6 lg:px-8 bg-white text-[#0b0f0d] border-b-[3px] border-[#0b0f0d] overflow-hidden">
        <div className="relative mx-auto max-w-6xl z-10 space-y-3 sm:space-y-4">
          {/* Top Landscape Hero Copy & CTAs */}
          <div className="max-w-4xl mx-auto text-center space-y-1.5 sm:space-y-2">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-4 sm:py-1.5 rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d]">
              <img
                src="/gemini-logo.png"
                alt="Gemini"
                className="size-3.5 sm:size-4 object-contain"
              />
              <span className="text-[10px] sm:text-sm font-black text-[#0b0f0d] tracking-wide uppercase font-mono">
                Gemini &amp; Veo Video Cleaner
              </span>
            </div>

            {/* Landscape Main Heading */}
            <h1 className="text-[22px] sm:text-3xl lg:text-[34px] font-black text-[#0b0f0d] tracking-tight leading-[1.1] text-balance">
              Gemini &amp; Veo Video Watermark Remover
            </h1>

            {/* Subheading */}
            <p className="text-xs sm:text-sm text-[#26302b] font-semibold leading-snug max-w-2xl mx-auto">
              Clean the Gemini or Veo mark from your own clip.
            </p>
          </div>

          {/* Wide Landscape Upload & Dual Comparison Card Below Header */}
          <div className="w-full max-w-6xl mx-auto">
            <JobVideoCleaner />
          </div>

          {/* Trust Guarantees */}
          <div className="mt-8 sm:mt-16 pt-6 sm:pt-8 border-t-[2.5px] border-[#0b0f0d]">
            <VideoTrustBadges />
          </div>
        </div>
      </section>

      {/* A short, self-contained answer for visitors and for search and answer engines. */}
      <section className="px-3.5 sm:px-6 py-8 bg-white border-b-[3px] border-[#0b0f0d]">
        <div className="mx-auto max-w-3xl space-y-2">
          <h2 className="text-xl sm:text-2xl font-black text-[#0b0f0d]">What this tool does</h2>
          <p className="text-sm sm:text-base font-medium text-[#26302b] leading-relaxed">
            Bellix is a free, no-sign-up tool that removes the visible Gemini or Veo mark from videos you own (MP4, MOV, WebM or MKV up to 500 MB) and exports MP4. Standard cleanup can run on your device; some modes and formats use Bellix&apos;s video worker, which deletes the upload and keeps the result 15 minutes. SynthID is not removed.
          </p>
        </div>
      </section>

      {/* Real proof comes before the longer explanations. */}
      <div className="pt-8">
        <VideoDemo />
      </div>

      <HowItWorksGuide guide={howItWorksGuides.en.geminiVideo} />

      {/* 2. BENTO GRID FEATURES SECTION */}
      <section className="py-10 sm:py-24 px-3.5 sm:px-6 lg:px-8 bg-[#f7f5ee] border-b-[3px] border-[#0b0f0d]">
        <div className="mx-auto max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-14 space-y-3 sm:space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-4 sm:py-1.5 rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d]">
              <img src="/gemini-logo.png" alt="Gemini Logo" className="size-3.5" />
              <span className="text-[11px] sm:text-xs font-black text-[#0b0f0d] uppercase font-mono">
                Fixed sparkle matte
              </span>
            </div>
            <h2 className="text-2xl sm:text-5xl font-black text-[#0b0f0d] tracking-tight leading-[1.12] text-balance">
              Keep the full frame and smooth motion
            </h2>
          </div>

          {/* Feature cards — 2x2 bento grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {[
              {
                icon: ShieldCheck,
                title: "Restore the marked area frame by frame",
                desc: "Detect visible Gemini and Veo marks across adjacent frames while aiming to keep motion, color, and texture consistent.",
                badge: "Reverse alpha blending",
                accent: "bg-[#d0f471]",
              },
              {
                icon: FileVideo,
                title: "Full-length video processing",
                desc: "Import a supported clip and review the MP4 export. Crop mode changes the framing.",
                badge: "4 upload formats",
                accent: "bg-[#ffe500]",
              },
              {
                icon: Monitor,
                title: "Runs in your browser",
                desc: "Standard cleanup can run on your device. If the video worker handles a clip instead, it deletes the upload and keeps the result for 15 minutes.",
                badge: "Browser processing",
                accent: "bg-[#a8e6cf]",
              },
              {
                icon: Crop,
                title: "Full-frame aware cleanup",
                desc: "Restore mode cleans the watermark area and keeps the frame size. Crop mode trims the edges instead. Export re-encodes the picture.",
                badge: "Restore or Crop",
                accent: "bg-[#bae6fd]",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="p-7 sm:p-9 rounded-xl bg-white border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0px_#0b0f0d] transition-all duration-150 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`size-14 rounded-lg ${card.accent} border-2 border-[#0b0f0d] text-[#0b0f0d] flex items-center justify-center shadow-[3px_3px_0px_#0b0f0d]`}
                    >
                      <card.icon className="size-7 stroke-[2.3]" />
                    </div>
                    <span className="px-3 py-1 rounded-md text-xs font-black bg-[#f7f5ee] text-[#0b0f0d] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#0b0f0d]">{card.title}</h3>
                  <p className="text-sm sm:text-base text-[#26302b] font-medium leading-relaxed">
                    {card.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. "REMOVE A GEMINI VIDEO WATERMARK IN 3 STEPS" SECTION */}
      <section className="py-10 sm:py-24 px-3.5 sm:px-6 lg:px-8 bg-white border-b-[3px] border-[#0b0f0d]">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="text-2xl sm:text-5xl lg:text-6xl font-black text-[#0b0f0d] tracking-tight leading-[1.12] text-balance mb-7 sm:mb-14">
            Remove a Gemini video watermark in 3 steps
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 relative">
            {/* Step 1 */}
            <div className="flex flex-col items-center text-center p-5 sm:p-8 rounded-xl bg-[#d0f471] border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d]">
              <div className="size-12 sm:size-16 rounded-lg bg-white border-2 border-[#0b0f0d] text-[#0b0f0d] flex items-center justify-center mb-3 sm:mb-5 shadow-[3px_3px_0px_#0b0f0d]">
                <Upload className="size-5 sm:size-7 stroke-[2.4]" />
              </div>
              <span className="px-2.5 py-0.5 rounded bg-[#0b0f0d] text-[#d0f471] text-[10px] sm:text-xs font-black uppercase tracking-widest mb-2 sm:mb-3 font-mono">
                Step 01
              </span>
              <h3 className="text-lg sm:text-2xl font-black text-[#0b0f0d] mb-1.5 sm:mb-2">
                Upload your clip
              </h3>
              <p className="text-xs sm:text-base text-[#0b0f0d] leading-relaxed font-semibold">
                Choose an MP4, MOV, WebM or MKV file up to 500 MB.
              </p>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col items-center text-center p-5 sm:p-8 rounded-xl bg-[#ffe500] border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d]">
              <div className="size-12 sm:size-16 rounded-lg bg-white border-2 border-[#0b0f0d] text-[#0b0f0d] flex items-center justify-center mb-3 sm:mb-5 shadow-[3px_3px_0px_#0b0f0d]">
                <Sparkles className="size-5 sm:size-7 stroke-[2.4]" />
              </div>
              <span className="px-2.5 py-0.5 rounded bg-[#0b0f0d] text-[#ffe500] text-[10px] sm:text-xs font-black uppercase tracking-widest mb-2 sm:mb-3 font-mono">
                Step 02
              </span>
              <h3 className="text-lg sm:text-2xl font-black text-[#0b0f0d] mb-1.5 sm:mb-2">
                Mark and clean the logo
              </h3>
              <p className="text-xs sm:text-base text-[#0b0f0d] leading-relaxed font-semibold">
                The sparkle is detected and cleaned automatically as soon as your video loads.
              </p>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col items-center text-center p-5 sm:p-8 rounded-xl bg-[#a8e6cf] border-[2.5px] border-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d]">
              <div className="size-12 sm:size-16 rounded-lg bg-white border-2 border-[#0b0f0d] text-[#0b0f0d] flex items-center justify-center mb-3 sm:mb-5 shadow-[3px_3px_0px_#0b0f0d]">
                <Download className="size-5 sm:size-7 stroke-[2.4]" />
              </div>
              <span className="px-2.5 py-0.5 rounded bg-[#0b0f0d] text-[#a8e6cf] text-[10px] sm:text-xs font-black uppercase tracking-widest mb-2 sm:mb-3 font-mono">
                Step 03
              </span>
              <h3 className="text-lg sm:text-2xl font-black text-[#0b0f0d] mb-1.5 sm:mb-2">
                Download the result
              </h3>
              <p className="text-xs sm:text-base text-[#0b0f0d] leading-relaxed font-semibold">
                When processing finishes, download the cleaned MP4 from the task result.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FAQ: Clear Answers */}
      <section className="border-b-[3px] border-[#0b0f0d] bg-[#f7f5ee] px-3.5 py-10 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
          <div>
            <span className="inline-block px-3 py-1 rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] text-[11px] sm:text-xs font-black uppercase tracking-wider font-mono text-[#0b0f0d]">
              Clear answers
            </span>
            <h2 className="mt-3 sm:mt-4 text-2xl sm:text-5xl font-black tracking-tight leading-[1.12] text-balance text-[#0b0f0d]">
              Questions before you start
            </h2>
            <p className="mt-2.5 sm:mt-4 max-w-md text-sm sm:text-lg font-medium leading-relaxed text-[#26302b]">
              A simple workflow, an easy-to-read comparison, and clear expectations about processing
              and downloads.
            </p>
          </div>
          <div className="divide-y-2 divide-[#0b0f0d] rounded-xl border-[2.5px] border-[#0b0f0d] bg-white px-4 sm:px-8 shadow-[6px_6px_0px_#0b0f0d]">
            {VIDEO_FAQS.map((faq) => (
              <details key={faq.question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-left text-base sm:text-lg font-black text-[#0b0f0d] marker:content-none">
                  {faq.question}
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border-2 border-[#0b0f0d] bg-[#f7f5ee] text-xl font-black text-[#0b0f0d] group-open:bg-[#d0f471] transition-transform group-open:rotate-45 shadow-[2px_2px_0px_#0b0f0d]">
                    +
                  </span>
                </summary>
                <p className="max-w-xl pt-4 text-sm sm:text-base font-medium leading-relaxed text-[#26302b]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 7. "DISCOVER INSPIRATIONS" GALLERY SECTION (21 High-Definition images) */}
      <section className="py-10 sm:py-24 px-3.5 sm:px-6 lg:px-8 bg-white" id="inspirations">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-10 space-y-2.5 sm:space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-4 sm:py-1.5 rounded-md bg-[#a8e6cf] border-2 border-[#0b0f0d] text-[10px] sm:text-xs font-black text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] font-mono uppercase">
              <Layers className="size-3.5 text-[#0b0f0d]" />
              <span>Prompt Inspiration Library</span>
            </div>
            <h2 className="text-2xl sm:text-5xl lg:text-6xl font-black text-[#0b0f0d] tracking-tight leading-[1.12]">
              Discover Inspirations
            </h2>
            <p className="text-sm sm:text-lg font-medium text-[#26302b]">
              Example prompts to try in your own video or image generator
            </p>
            <p className="text-sm font-medium text-[#26302b]">
              <a href="/gallery#videos" className="underline">
                Watch real before and after videos in the gallery
              </a>
            </p>
          </div>

          {/* Category Filter Tabs (Pills) */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6 sm:mb-12">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-md text-[11px] sm:text-xs font-black border-2 border-[#0b0f0d] transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#d0f471] text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d]"
                    : "bg-white text-[#0b0f0d] hover:bg-[#ffe500] shadow-[2px_2px_0px_#0b0f0d]"
                }`}
              >
                <span>{cat}</span>
              </button>
            ))}
          </div>

          {/* Grid of 21 User Inspiration Cards with Visible Prompts */}
          {filteredInspirations.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredInspirations.map((item) => (
              <div
                key={item.id}
                onClick={() => setActiveModalItem(item)}
                className="group relative rounded-xl overflow-hidden bg-white border-[2.5px] border-[#0b0f0d] shadow-[4px_4px_0px_#0b0f0d] sm:shadow-[5px_5px_0px_#0b0f0d] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0px_#0b0f0d] transition-all duration-150 cursor-pointer flex flex-col justify-between"
              >
                {/* Visual Card Image */}
                <div className="relative aspect-square sm:aspect-[3/4] overflow-hidden bg-[#0b0f0d]">
                  <img
                    src={item.img}
                    alt={item.title}
                    loading="lazy"
                    className="size-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10">
                    <span className="px-1.5 py-0.5 sm:px-2.5 rounded bg-[#ffe500] border-2 border-[#0b0f0d] text-[9px] sm:text-[10px] font-black text-[#0b0f0d] uppercase tracking-wider shadow-[2px_2px_0px_#0b0f0d]">
                      {item.category}
                    </span>
                  </div>
                </div>

                {/* Card Details: Title & Prompt */}
                <div className="p-2.5 sm:p-5 bg-white flex flex-col justify-between flex-1 border-t-[2.5px] border-[#0b0f0d] space-y-2 sm:space-y-3">
                  <div className="flex items-center justify-between gap-1.5">
                    <h4 className="text-xs sm:text-base font-black text-[#0b0f0d] truncate leading-snug">
                      {item.title}
                    </h4>
                    <span className="hidden sm:inline-block shrink-0 text-[10px] font-mono font-black text-[#0b0f0d] bg-[#d0f471] px-2 py-0.5 rounded border border-[#0b0f0d]">
                      Prompt
                    </span>
                  </div>

                  <p className="text-[11px] sm:text-sm text-[#26302b] line-clamp-2 leading-relaxed bg-[#f7f5ee] p-2 sm:p-3 rounded-lg border border-[#0b0f0d] sm:border-2 font-medium">
                    "{item.prompt}"
                  </p>

                  <div className="pt-0.5 sm:pt-1 flex items-center justify-between text-[11px] sm:text-xs text-[#0b0f0d] font-black">
                    <span className="group-hover:underline">Inspect</span>
                    <ArrowRight className="size-3.5 sm:size-4 text-[#0b0f0d] group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal for Inspirations */}
      {activeModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setActiveModalItem(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-xl overflow-hidden shadow-[8px_8px_0px_#d0f471] p-6 sm:p-8 text-left space-y-4 border-[3px] border-[#0b0f0d] text-[#0b0f0d]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-video w-full rounded-lg overflow-hidden bg-black border-2 border-[#0b0f0d]">
              <img
                src={activeModalItem.img}
                alt={activeModalItem.title}
                className="size-full object-contain"
              />
            </div>

            <div>
              <span className="inline-block px-2.5 py-0.5 rounded bg-[#ffe500] border-2 border-[#0b0f0d] text-xs font-black text-[#0b0f0d] uppercase tracking-wider">
                {activeModalItem.category}
              </span>
              <h3 className="text-2xl font-black text-[#0b0f0d] mt-2">{activeModalItem.title}</h3>
              <div className="mt-3 p-3.5 rounded-lg bg-[#f7f5ee] border-2 border-[#0b0f0d] text-sm text-[#0b0f0d] font-mono">
                <span className="font-black text-[#0b0f0d] block mb-1">Prompt:</span>"
                {activeModalItem.prompt}"
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveModalItem(null)}
                className="px-5 py-2.5 rounded-lg border-2 border-[#0b0f0d] bg-white text-sm font-black text-[#0b0f0d] hover:bg-[#ffe500] shadow-[3px_3px_0px_#0b0f0d] cursor-pointer"
              >
                Close
              </button>
              <Link
                href="/video"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-black bg-[#d0f471] text-[#0b0f0d] border-2 border-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] hover:bg-[#ffe500] transition-all"
              >
                <span>Clean Similar Video</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
