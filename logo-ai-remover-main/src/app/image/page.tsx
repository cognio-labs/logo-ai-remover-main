import { ToolDetails } from "@/components/site/ToolDetails";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { pageMetadata } from "@/lib/seo";
import GeminiImageWatermarkRemoverPage from "@/routes/gemini-image-watermark-remover";

export const metadata = pageMetadata(
  "/image",
  "Gemini Image Watermark Remover",
  "Remove a supported visible Gemini sparkle from your own image. Preview the edited corner and export a PNG or JPEG.",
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
