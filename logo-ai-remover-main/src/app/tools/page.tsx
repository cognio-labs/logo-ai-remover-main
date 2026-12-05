import { buildItemListSchema, pageMetadata, serializeJsonLd } from "@/lib/seo";
import { IMAGE_TOOLS } from "@/lib/imageTools/catalog";
import Tools from "@/routes/tools";

export const metadata = pageMetadata(
  "/tools",
  "All Online Editing Tools — Watermark, Background, Text & PDF",
  "Search and open online editing tools for image background removal, transparent PNG cutouts, visible corner sparkle cleanup, video watermark removal, text removal, and PDF cleanup.",
  true,
  {
    keywords: [
      "online media editing tools",
      "watermark and background tools directory",
      "ai image video pdf cleanup tools",
      "transparent png and text eraser tools",
    ],
  },
);

const toolsListSchema = {
  "@context": "https://schema.org",
  ...buildItemListSchema({
    name: "Bellix Online Editing Tools & Guides",
    items: [
      ...IMAGE_TOOLS.map((tool) => ({
        name: tool.title,
        path: `/tools/${tool.slug}`,
        description: tool.description,
      })),
      {
        name: "Image Watermark Cleaner",
        path: "/image",
        description: "Clean visible corner sparkles in-browser via HTML5 Canvas.",
      },
      {
        name: "Video Watermark Cleaner",
        path: "/video",
        description: "Clean visible corner marks on MP4/MOV/WebM/MKV clips up to 500 MB.",
      },
      {
        name: "Background Remover & Text Studio",
        path: "/background-remover",
        description: "Cut out subjects into transparent PNGs or run Text & Object removal.",
      },
      {
        name: "PDF Watermark Cleanup",
        path: "/pdf-watermark-remover",
        description: "Remove removable watermark layers up to 50 MB / 25 pages.",
      },
      {
        name: "AI Watermark Remover Hub",
        path: "/ai-watermark-remover",
        description: "Compare image, video, text, and PDF cleanup options.",
      },
      {
        name: "Transparent Background Maker",
        path: "/transparent-background-maker",
        description: "Make product, portrait, and pet PNGs transparent.",
      },
      {
        name: "Remove Text From Image Guide",
        path: "/remove-text-from-image",
        description: "Erase captions, timestamps, and objects from photos.",
      },
      {
        name: "Gemini Image Watermark Guide",
        path: "/gemini-image-watermark-remover",
        description: "Corner sparkle removal specifications and FAQs.",
      },
      {
        name: "Gemini & Veo Video Guide",
        path: "/gemini-video-watermark-remover",
        description: "Restore vs. Crop comparison and MP4 export specs.",
      },
    ],
  }),
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(toolsListSchema) }}
      />
      <Tools />
    </>
  );
}
