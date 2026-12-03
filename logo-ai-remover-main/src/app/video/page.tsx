import { ToolDetails } from "@/components/site/ToolDetails";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { pageMetadata } from "@/lib/seo";
import GeminiVideoRemoverPage from "@/routes/gemini-video-watermark-remover";

export const metadata = pageMetadata(
  "/video",
  "Video Watermark Remover Online — Restore or Crop MP4 & MOV",
  "Clean visible corner logos and sparkles from Gemini, Veo, MP4, MOV, WebM, and MKV videos up to 500 MB. Inspect side-by-side at 2x zoom and export standard MP4.",
  true,
  {
    keywords: [
      "video watermark remover online",
      "remove logo from mp4 video",
      "crop video watermark corner",
      "restore ai video corner mark",
      "mp4 mov webm watermark cleaner",
    ],
  },
);

export default function Page() {
  return (
    <>
      <ToolMeasurement tool="gemini-video-watermark-remover" />
      <GeminiVideoRemoverPage />
      <ToolDetails tool="gemini-video-watermark-remover" />
    </>
  );
}
