import { ToolDetails } from "@/components/site/ToolDetails";
import { ToolGuideLinks } from "@/components/site/ToolGuideLinks";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { VideoDemo } from "@/components/site/VideoDemo";
import { pageMetadata } from "@/lib/seo";
import GeminiVideoRemoverPage from "@/routes/gemini-video-watermark-remover";

export const metadata = pageMetadata(
  "/video",
  "Free Gemini & Veo Video Watermark Remover | Bellix",
  "Clean supported visible Gemini and Veo marks from your own videos. Compare the original and processed clips, then export MP4. Supports files up to 500 MB.",
  true,
  {
    ogImage: "/og/video.jpg",
    ogAlt:
      "Before and after: a Gemini or Veo video frame with the visible sparkle watermark cleaned by Bellix",
    keywords: [
      "gemini video watermark remover",
      "remove gemini watermark from video",
      "veo watermark remover",
      "google gemini video watermark remover",
      "remove gemini logo from video",
      "gemini video logo remover",
      "remove veo watermark from video",
    ],
  },
);

export default function Page() {
  return (
    <>
      <ToolMeasurement tool="gemini-video-watermark-remover" />
      <GeminiVideoRemoverPage />
      <ToolDetails tool="gemini-video-watermark-remover" />
      <VideoDemo />
      <ToolGuideLinks
        path="/video"
        name="Bellix Gemini & Veo Video Watermark Remover"
        description="Cleanup of the visible Gemini and Veo sparkle watermark from MP4, MOV, WebM and MKV videos up to 500 MB, exported as Original or Compressed MP4. It does not remove invisible watermarks such as SynthID."
        features={[
          "Cleans the visible Gemini and Veo sparkle mark",
          "MP4, MOV, WebM and MKV input up to 500 MB",
          "Restore or Crop modes",
          "Side-by-side comparison",
          "Exports Original or Compressed MP4 (High, Balanced, Compact)",
        ]}
        guides={[
          {
            href: "/guides/remove-gemini-watermark-from-video",
            label: "How to remove the Gemini watermark from a video",
          },
          {
            href: "/guides/gemini-watermark-vs-synthid",
            label: "Visible Gemini watermark vs SynthID",
          },
          {
            href: "/guides/remove-veo-watermark-from-video",
            label: "How to remove the Veo watermark from a video",
          },
          {
            href: "/guides/gemini-watermark-not-removed",
            label: "Watermark still visible? What to check",
          },
          {
            href: "/guides/turn-off-gemini-watermark",
            label: "How to turn off the Gemini watermark",
          },
          { href: "/image", label: "Gemini sparkle image cleaner" },
        ]}
      />
    </>
  );
}
