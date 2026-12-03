import { ToolDetails } from "@/components/site/ToolDetails";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { pageMetadata } from "@/lib/seo";
import GeminiImageWatermarkRemoverPage from "@/routes/gemini-image-watermark-remover";

export const metadata = pageMetadata(
  "/image",
  "Image Watermark Remover — Remove Visible Corner Marks Online",
  "Clean visible corner sparkles and overlay marks from PNG, JPEG, and WebP photos in your browser via HTML5 Canvas. Batch queue support with original dimensions preserved.",
  true,
  {
    keywords: [
      "image watermark remover",
      "remove corner sparkle from photo",
      "clean visible watermark from png",
      "batch image watermark cleaner",
      "browser html5 canvas watermark removal",
    ],
  },
);

export default function Page() {
  return (
    <>
      <ToolMeasurement tool="gemini-image-watermark-remover" />
      <GeminiImageWatermarkRemoverPage />
      <ToolDetails tool="gemini-image-watermark-remover" />
    </>
  );
}
