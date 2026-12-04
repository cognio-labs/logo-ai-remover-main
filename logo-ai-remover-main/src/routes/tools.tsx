"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IMAGE_TOOLS } from "@/lib/imageTools/catalog";

export const Route = createFileRoute("/tools")({
  head: () => ({
    meta: [
      { title: "All AI Tools — Background Remover, PDF Cleaner & More | Bellix.us" },
      {
        name: "description",
        content:
          "Browse all Bellix.us AI tools: background remover, image watermark remover, PDF cleaner, and video watermark remover. All free to try.",
      },
      { rel: "canonical", href: "https://www.bellix.us/tools" },
      { property: "og:url", content: "https://www.bellix.us/tools" },
      { property: "og:title", content: "All AI Tools — Background Remover, PDF Cleaner & More" },
      { property: "og:image", content: "https://www.bellix.us/og-image.jpg" },
      { property: "og:image:secure_url", content: "https://www.bellix.us/og-image.jpg" },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://www.bellix.us/og-image.jpg" },
    ],
  }),
  component: Tools,
});

const TOOLS = [
  ...IMAGE_TOOLS.map((tool) => ({
    title: tool.title,
    desc: tool.description,
    to: `/tools/${tool.slug}`,
    image: tool.image,
  })),
  {
    title: "Image Watermark Cleaner",
    desc: "Clean visible corner sparkles from PNG, JPEG, or WebP photos you own in-browser via HTML5 Canvas.",
    to: "/image",
    image: "/tool-guides/image-card.webp",
  },
  {
    title: "Video Watermark Cleaner",
    desc: "Clean supported visible marks from Gemini, Veo, MP4, MOV, WebM, and MKV videos up to 500 MB.",
    to: "/video",
    image: "/tool-guides/video-card.webp",
  },
  {
    title: "Image Background Remover",
    desc: "Remove backgrounds from products, portraits, or pets and export transparent PNGs, plus Text & Object removal.",
    to: "/background-remover",
    image: "/tool-guides/background-card.webp",
  },
  {
    title: "PDF Watermark Cleanup",
    desc: "Strip removable watermark layers from PDF documents up to 50 MB and 25 pages while keeping text.",
    to: "/pdf-watermark-remover",
    image: "/tool-guides/pdf-card.webp",
  },
  {
    title: "AI Watermark Remover Hub",
    desc: "Compare visible corner sparkle, video, PDF, and photo text cleanup options in one workflow guide.",
    to: "/ai-watermark-remover",
    image: "/tool-guides/image-card.webp",
  },
  {
    title: "Transparent Background Maker",
    desc: "Inspect real product, portrait, and pet PNG cutouts and learn manual Erase/Restore edge refinement.",
    to: "/transparent-background-maker",
    image: "/tool-guides/background-card.webp",
  },
  {
    title: "Remove Text & Objects From Photos",
    desc: "Step-by-step guide to brushing away captions, labels, or distractions inside the studio editor.",
    to: "/remove-text-from-image",
    image: "/tool-guides/background-card.webp",
  },
  {
    title: "Gemini Image Watermark Guide",
    desc: "How browser-local corner sparkle reconstruction preserves original width and height cleanly.",
    to: "/gemini-image-watermark-remover",
    image: "/tool-guides/image-card.webp",
  },
  {
    title: "Gemini & Veo Video Watermark Guide",
    desc: "Compare Restore vs. Crop modes, synchronized 2x zoom inspection, and MP4 export specs.",
    to: "/gemini-video-watermark-remover",
    image: "/tool-guides/video-card.webp",
  },
];

export default function Tools() {
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery) {
      setSearch(initialQuery);
    }
  }, []);

  const filtered = TOOLS.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.desc.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="tools-page">
      <header>
        <h1>Image, Video and PDF Editing Tools</h1>
        <span>
          Pick a tool for your file. Each tool lists supported formats and explains how to review
          the result.
        </span>
      </header>
      <input
        aria-label="Search tools"
        placeholder="⌕   Search tools..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <nav>
        <button className="active">All Tools ({filtered.length})</button>
      </nav>
      <div className="tool-grid">
        {filtered.map((tool, index) => (
          <Link key={tool.to} href={tool.to} className="relative group">
            <img
              src={tool.image}
              alt=""
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              width={560}
              height={412}
              className="object-cover w-full h-full"
            />
            <h2>{tool.title}</h2>
            <p>{tool.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
