import {
  buildItemListSchema,
  pageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import HomePage from "@/routes/index";

export const metadata = pageMetadata(
  "/",
  "Watermark Remover Online — Image & Video",
  "Clean visible AI corner watermarks from images and videos online, with a preview before you download.",
  true,
  {
    keywords: [
      "ai watermark remover",
      "remove watermark from image",
      "video watermark remover",
    ],
  },
);

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    buildItemListSchema({
      name: "Online Image & Video Watermark Tools",
      items: [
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
      ],
    }),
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
