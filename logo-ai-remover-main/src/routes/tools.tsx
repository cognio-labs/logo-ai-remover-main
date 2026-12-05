"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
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
  })),
  {
    title: "Image Watermark Cleaner",
    desc: "Clean visible corner sparkles from PNG, JPEG, or WebP photos you own in-browser via HTML5 Canvas.",
    to: "/image",
  },
  {
    title: "Video Watermark Cleaner",
    desc: "Clean supported visible marks from Gemini, Veo, MP4, MOV, WebM, and MKV videos up to 500 MB.",
    to: "/video",
  },
  {
    title: "Image Background Remover",
    desc: "Remove backgrounds from products, portraits, or pets and export transparent PNGs, plus Text & Object removal.",
    to: "/background-remover",
  },
  {
    title: "PDF Watermark Cleanup",
    desc: "Strip removable watermark layers from PDF documents up to 50 MB and 25 pages while keeping text.",
    to: "/pdf-watermark-remover",
  },
  {
    title: "AI Watermark Remover Hub",
    desc: "Compare visible corner sparkle, video, PDF, and photo text cleanup options in one workflow guide.",
    to: "/ai-watermark-remover",
  },
  {
    title: "Transparent Background Maker",
    desc: "Inspect real product, portrait, and pet PNG cutouts and learn manual Erase/Restore edge refinement.",
    to: "/transparent-background-maker",
  },
  {
    title: "Remove Text & Objects From Photos",
    desc: "Step-by-step guide to brushing away captions, labels, or distractions inside the studio editor.",
    to: "/remove-text-from-image",
  },
  {
    title: "Gemini Image Watermark Guide",
    desc: "How browser-local corner sparkle reconstruction preserves original width and height cleanly.",
    to: "/gemini-image-watermark-remover",
  },
  {
    title: "Gemini & Veo Video Watermark Guide",
    desc: "Compare Restore vs. Crop modes, synchronized 2x zoom inspection, and MP4 export specs.",
    to: "/gemini-video-watermark-remover",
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
        <button type="button" className="active" onClick={() => setSearch("")}>
          All Tools ({filtered.length})
        </button>
      </nav>
      {filtered.length === 0 ? (
        <div className="tools-empty-state">
          <p>No tools matched &ldquo;{search}&rdquo;.</p>
          <button type="button" className="tool-cta-pill" onClick={() => setSearch("")}>
            <span>Show all tools</span>
            <ArrowRight size={16} strokeWidth={2.6} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="tool-grid">
          {filtered.map((tool) => (
            <Link key={tool.to} href={tool.to} className="tool-cta-button group">
              <div className="tool-cta-copy">
                <h2 className="tool-cta-title">{tool.title}</h2>
                <p>{tool.desc}</p>
              </div>
              <span className="tool-cta-pill">
                <span>Open Tool</span>
                <ArrowRight size={16} strokeWidth={2.6} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
