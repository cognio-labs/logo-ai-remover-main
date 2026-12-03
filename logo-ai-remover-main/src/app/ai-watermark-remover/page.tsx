import { SeoLandingPage } from "@/components/site/SeoLandingPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/ai-watermark-remover",
  "AI Watermark Remover Online for Images, Videos & PDFs",
  "Remove visible AI corner sparkles, text overlays, unwanted objects, and draft watermarks across images, videos, and PDFs in your browser.",
  true,
  {
    keywords: [
      "ai watermark remover",
      "remove watermark online",
      "clean ai watermark",
      "visible watermark cleaner",
      "remove corner watermark image video pdf",
    ],
  },
);

export default function AiWatermarkRemoverHubPage() {
  return (
    <SeoLandingPage
      path="/ai-watermark-remover"
      badge="AI Watermark Remover Hub"
      title="Remove Visible Watermarks From Images, Videos & PDFs Online"
      subtitle="Choose the right browser studio for your file type: clean visible corner sparkles on AI images, restore or crop Gemini and Veo videos up to 500 MB, strip removable PDF watermark layers, or erase unwanted text and objects from photos."
      appName="AI Watermark Remover Suite"
      appDescription="Browser-based suite for cleaning visible corner sparkles, overlays, unwanted text/objects, and removable PDF watermark layers."
      highlights={[
        "Images: PNG, JPEG, WebP (HTML5 Canvas)",
        "Videos: MP4, MOV, WebM, MKV up to 500 MB",
        "PDFs: Up to 50 MB / 25 pages",
        "Text & Object cleanup inside editor",
      ]}
      primaryCta={{ label: "Open Image Watermark Cleaner", href: "/image" }}
      secondaryCta={{ label: "Open Video Watermark Remover", href: "/video" }}
      featureList={[
        "Visible corner sparkle cleanup in-browser with HTML5 Canvas",
        "Batch image queue with ZIP download and preserved resolution",
        "Video Restore & Crop modes with side-by-side 2x zoom preview",
        "PDF watermark layer and annotation removal preserving selectable text",
        "Photo Background Remover with Erase/Restore, Text Removal, and Object Removal",
      ]}
      howToTitle="How Online Visible Watermark Cleanup Works"
      steps={[
        {
          title: "Pick Your File Type Tool",
          description:
            "Open the Image Cleaner for corner sparkles, Video Remover for MP4/MOV clips, PDF Remover for documents, or Background Studio for text/object cleanup.",
        },
        {
          title: "Preview Before Saving",
          description:
            "Compare the cleaned region side-by-side at full clarity (or zoom in 2x on video frames and refine cutouts with manual brushes).",
        },
        {
          title: "Download Clean Media",
          description:
            "Export clean PNG/JPEG/WebP images, standard MP4 video, transparent PNGs, or watermark-free PDFs directly to your device.",
        },
      ]}
      specsTitle="Supported Media & Tool Routing"
      specs={[
        {
          label: "AI Images (Corner Marks)",
          value: "PNG, JPEG, WebP — client-side HTML5 Canvas cleanup with batch ZIP export (/image)",
        },
        {
          label: "AI Videos (Gemini / Veo)",
          value: "MP4, MOV, WebM, MKV up to 500 MB — Restore or Crop modes (/video)",
        },
        {
          label: "PDF Documents",
          value: "Up to 50 MB / 25 pages — strips removable watermark layers while keeping selectable text (/pdf-watermark-remover)",
        },
        {
          label: "Text, Objects & Backgrounds",
          value: "Text Removal, Object Removal, Background Cutout & Erase/Restore brush (/background-remover)",
        },
      ]}
      limitationsNote="Only clean media you created, own, or are authorized to edit. Bellix removes visible corner marks, text overlays, and compatible PDF layers; it does not bypass or remove imperceptible cryptographic provenance such as SynthID."
      faqs={[
        {
          question: "Which tool should I use to remove a visible corner logo from an AI image?",
          answer:
            "Use the Image Watermark Cleaner at /image. It processes visible corner sparkle marks locally in your browser via HTML5 Canvas and keeps your original image dimensions.",
        },
        {
          question: "Can I remove a watermark from an AI video without installing desktop software?",
          answer:
            "Yes. Upload MP4, MOV, WebM, or MKV videos up to 500 MB on /video, choose Restore or Crop mode, inspect frames in the dual 2x comparison player, and download an MP4.",
        },
        {
          question: "How do I erase text or unwanted objects from the middle of a photo?",
          answer:
            "Open /background-remover and switch to Text Removal or Object Removal mode inside the studio, or use manual Erase and Restore brushes for cutout refinement.",
        },
        {
          question: "Does this remove invisible SynthID watermarks?",
          answer:
            "No. Bellix strictly removes visible overlays and removable PDF layers. It does not remove imperceptible provenance signals such as SynthID.",
        },
      ]}
      relatedLinks={[
        {
          title: "Gemini Image Watermark Remover",
          description: "Detailed workflow for cleaning visible corner sparkle icons from PNG, JPEG, and WebP images.",
          href: "/gemini-image-watermark-remover",
          tag: "Images",
        },
        {
          title: "Gemini & Veo Video Remover",
          description: "Restore vs. Crop comparison and 2x inspection workflow for MP4/MOV/WebM clips.",
          href: "/gemini-video-watermark-remover",
          tag: "Video",
        },
        {
          title: "PDF Watermark Layer Remover",
          description: "Clean draft overlays and header marks from PDF files up to 50 MB / 25 pages.",
          href: "/pdf-watermark-remover",
          tag: "PDF",
        },
      ]}
    />
  );
}
