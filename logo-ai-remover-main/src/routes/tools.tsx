"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";
import { useState } from "react";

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
  {
    "title": "Image Watermark Cleaner",
    "desc": "Clean a supported corner mark from an image you own. Preview the corner and export PNG or JPEG.",
    "to": "/image",
    "image": "/tool-guides/image.webp"
  },
  {
    "title": "Video Watermark Cleaner",
    "desc": "Clean a supported visible mark from a clip you own. Compare both versions and export MP4.",
    "to": "/video",
    "image": "/tool-guides/video.webp"
  },
  {
    "title": "Image Background Remover",
    "desc": "Remove the background from a product, portrait or pet photo and download a transparent PNG.",
    "to": "/background-remover",
    "image": "/tool-guides/background.webp"
  },
  {
    "title": "PDF Watermark Cleanup",
    "desc": "Review supported document watermark cleanup for PDFs you own or have permission to edit.",
    "to": "/pdf-watermark-remover",
    "image": "/creative-suite/watermark_remover_city.jpg"
  }
];

export default function Tools() {
  const [search, setSearch] = useState("");

  const filtered = TOOLS.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.desc.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="tools-page">
      <header>
        <h1>Image, Video and PDF Editing Tools</h1>
        <span>
          Pick a tool for your file. Each tool lists supported formats and explains how to review the result.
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
            <img src={tool.image} alt="" loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"} width={960} height={600} className="object-cover w-full h-full" />
            <h2>{tool.title}</h2>
            <p>{tool.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

