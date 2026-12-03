import { SeoLandingPage } from "@/components/site/SeoLandingPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/gemini-video-watermark-remover",
  "Gemini & Veo Video Watermark Remover Online (MP4, MOV, WebM)",
  "Remove visible corner watermarks and logos from Gemini, Veo, and MP4/MOV/WebM/MKV videos up to 500 MB with Restore or Crop modes and a 2x dual comparison player.",
  true,
  {
    keywords: [
      "gemini video watermark remover",
      "veo video watermark remover",
      "remove watermark from mp4 online",
      "ai video logo remover",
      "clean corner mark from video",
    ],
  },
);

export default function GeminiVideoWatermarkRemoverPage() {
  return (
    <SeoLandingPage
      path="/gemini-video-watermark-remover"
      badge="Video Watermark Remover"
      title="Remove Visible Watermarks From Gemini & Veo Videos"
      subtitle="Upload MP4, MOV, WebM, or MKV clips up to 500 MB, choose full-frame Restore or clean edge Crop, verify the result in a synchronized 2x zoom side-by-side player, and export standard MP4."
      appName="Online AI Video Watermark Remover"
      appDescription="Clean visible corner watermarks from MP4, MOV, WebM, and MKV videos up to 500 MB with Restore or Crop workflows."
      highlights={[
        "MP4, MOV, WebM & MKV up to 500 MB",
        "Restore or Crop modes",
        "Synchronized 2x zoom comparison",
        "Clean MP4 export",
      ]}
      primaryCta={{ label: "Open Video Watermark Studio", href: "/video" }}
      secondaryCta={{ label: "Remove Image Watermarks", href: "/image" }}
      examples={[
        {
          title: "Dual-Player Corner Cleanup Preview",
          caption: "Inspect Restore vs. original frames before downloading your clean MP4 file.",
          afterSrc: "/gemini-video-demo.jpg",
          afterAlt: "Video watermark cleanup comparison preview",
        },
      ]}
      featureList={[
        "Restore mode reconstructs corner pixels while preserving frame aspect ratio",
        "Crop mode trims the corner border cleanly when re-framing for vertical or widescreen",
        "Dual synchronized playback with 2x magnifying inspection lens",
        "Standard MP4 download compatible with CapCut, Premiere, Reels, and Shorts",
      ]}
      howToTitle="How to Remove Visible Marks From Videos Online"
      steps={[
        {
          title: "Upload Your Video Clip",
          description:
            "Select an MP4, MOV, WebM, or MKV file up to 500 MB inside the Video Watermark Remover studio.",
        },
        {
          title: "Choose Restore or Crop",
          description:
            "Use Restore to keep the full canvas dimensions or Crop to remove the watermarked edge slice cleanly.",
        },
        {
          title: "Inspect at 2x & Export MP4",
          description:
            "Scrub frame-by-frame in the synchronized dual viewer with the 2x zoom lens, then save your clean MP4.",
        },
      ]}
      specsTitle="Video Processing Specifications"
      specs={[
        { label: "Accepted Video Containers", value: "MP4, MOV, WebM, MKV" },
        { label: "Maximum Upload Size", value: "Up to 500 MB per video" },
        { label: "Removal Modes", value: "Restore (full frame) and Crop (trimmed frame)" },
        { label: "Inspection Tools", value: "Synchronized dual player + 2x corner zoom lens" },
        { label: "Output Container", value: "Standard MP4" },
      ]}
      limitationsNote="Process only videos you generated, own, or have permission to edit. Video cleanup targets visible corner marks only and does not remove invisible provenance watermarks such as SynthID."
      faqs={[
        {
          question: "Should I pick Restore or Crop for my video?",
          answer:
            "Choose Restore if you want to keep your full original framing intact. Choose Crop when trimming the margin around the watermark is cleaner for your target layout.",
        },
        {
          question: "What file size limit applies to video uploads?",
          answer:
            "The online Video Watermark Remover supports MP4, MOV, WebM, and MKV files up to 500 MB.",
        },
        {
          question: "Can I check the cleaned corner closely before exporting?",
          answer:
            "Yes. The studio includes a synchronized before/after player with a 2x zoom lens focused on the corner area.",
        },
        {
          question: "Does this remove invisible SynthID metadata from Veo clips?",
          answer:
            "No. It cleans only visible corner overlays and does not alter hidden provenance watermarks.",
        },
      ]}
      relatedLinks={[
        {
          title: "Launch Video Watermark Studio",
          description: "Upload an MP4, MOV, WebM, or MKV file up to 500 MB right now.",
          href: "/video",
          tag: "Interactive Tool",
        },
        {
          title: "AI Watermark Remover Hub",
          description: "Compare image, video, text, and PDF cleanup options side by side.",
          href: "/ai-watermark-remover",
          tag: "Overview",
        },
        {
          title: "Background Remover & Text Cleanup",
          description: "Clean product photos, thumbnails, or remove text overlays from still frames.",
          href: "/background-remover",
          tag: "Images",
        },
      ]}
    />
  );
}
