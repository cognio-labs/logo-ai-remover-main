import { buildItemListSchema, pageMetadata, serializeJsonLd } from "@/lib/seo";
import { IMAGE_TOOLS } from "@/lib/imageTools/catalog";
import Tools from "@/routes/tools";

export const metadata = pageMetadata(
  "/tools",
  "All Online Editing Tools — Watermark Cleaners & PDF",
  "Browse online editing tools for corner watermark cleanup on images, video watermark removal, PDF watermark cleanup, photo blur, pixelate, and screenshot styling.",
  true,
  {
    keywords: [
      "online media editing tools",
      "watermark tools directory",
      "ai image video pdf cleanup tools",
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
