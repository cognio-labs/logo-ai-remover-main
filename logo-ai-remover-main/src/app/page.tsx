import {
  buildFaqSchema,
  buildItemListSchema,
  pageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import HomePage from "@/routes/index";

export const metadata = pageMetadata(
  "/",
  "AI Watermark Remover, Background Remover & PDF Cleaner Online",
  "Remove photo backgrounds into transparent PNGs, clean visible corner sparkles from AI images and Gemini/Veo videos, erase unwanted text, and strip PDF watermark layers online.",
  true,
  {
    keywords: [
      "ai watermark remover",
      "online background remover",
      "remove watermark from image",
      "video watermark remover",
      "pdf watermark remover",
      "remove text from image online",
      "transparent png maker",
    ],
  },
);

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    buildItemListSchema({
      name: "Online Image, Video & PDF Editing Tools",
      items: [
        {
          name: "Online Background Remover & Text Eraser",
          path: "/background-remover",
          description: "Remove photo backgrounds into transparent PNGs, swap backdrops, refine with Erase/Restore brushes, and run Text/Object removal.",
        },
        {
          name: "Visible Image Watermark Cleaner",
          path: "/image",
          description: "Clean visible corner sparkles from PNG, JPEG, and WebP images directly in the browser using HTML5 Canvas.",
        },
        {
          name: "Video Watermark Remover (Gemini & Veo)",
          path: "/video",
          description: "Clean visible corner watermarks on MP4, MOV, WebM, and MKV clips up to 500 MB with Restore or Crop modes.",
        },
        {
          name: "PDF Watermark Layer Remover",
          path: "/pdf-watermark-remover",
          description: "Remove separate visible watermark layers from PDF documents up to 50 MB and 25 pages.",
        },
      ],
    }),
    buildFaqSchema([
      {
        question: "What online tools does Bellix offer?",
        answer:
          "Bellix provides a photo Background Remover with Text/Object removal (/background-remover), a browser HTML5 Canvas corner Image Watermark Cleaner (/image), a Video Watermark Remover supporting MP4/MOV/WebM/MKV up to 500 MB (/video), and a PDF Watermark Layer Remover up to 50 MB and 25 pages (/pdf-watermark-remover).",
      },
      {
        question: "Do I need to install software to remove backgrounds or visible marks?",
        answer:
          "No. Every Bellix tool runs directly in modern web browsers on desktop and mobile devices.",
      },
      {
        question: "Does Bellix remove invisible SynthID watermarks?",
        answer:
          "No. Bellix cleans visible overlays and compatible PDF layers only; imperceptible cryptographic provenance such as SynthID is not removed.",
      },
    ]),
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeSchema) }}
      />
      <HomePage />
    </>
  );
}
