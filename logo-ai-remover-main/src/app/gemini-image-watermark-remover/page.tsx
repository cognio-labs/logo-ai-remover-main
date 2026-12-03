import { SeoLandingPage } from "@/components/site/SeoLandingPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/gemini-image-watermark-remover",
  "Gemini Image Watermark Remover — Clean Corner Sparkles Online",
  "Remove visible Gemini corner sparkle marks from PNG, JPEG, and WebP photos in your browser with HTML5 Canvas, batch queue support, and original dimensions.",
  true,
  {
    keywords: [
      "gemini image watermark remover",
      "remove gemini sparkle watermark",
      "remove corner watermark from image",
      "ai image watermark cleaner",
      "browser canvas watermark remover",
    ],
  },
);

export default function GeminiImageWatermarkRemoverPage() {
  return (
    <SeoLandingPage
      path="/gemini-image-watermark-remover"
      badge="Image Corner Watermark Cleaner"
      title="Gemini Image Watermark Remover & Visible Sparkle Cleaner"
      subtitle="Clean visible corner sparkle marks from your generated PNG, JPEG, and WebP images directly inside your browser using HTML5 Canvas. Supports batch queues while preserving your exact original resolution."
      appName="Visible Image Watermark Cleaner"
      appDescription="Client-side HTML5 Canvas utility for removing visible corner sparkles from PNG, JPEG, and WebP images."
      highlights={[
        "Runs locally via HTML5 Canvas",
        "Keeps original pixel dimensions",
        "Single or batch ZIP export",
        "PNG, JPEG & WebP supported",
      ]}
      primaryCta={{ label: "Launch Image Watermark Cleaner", href: "/image" }}
      secondaryCta={{ label: "Clean a Video Instead", href: "/video" }}
      examples={[
        {
          title: "Visible Corner Sparkle Cleanup",
          caption: "Removes the visible corner overlay while matching surrounding pixel textures.",
          beforeSrc: "/hero-before-gemini.png",
          beforeAlt: "Image with visible corner sparkle mark before cleanup",
          afterSrc: "/hero-after-clean.png",
          afterAlt: "Clean image with corner sparkle removed",
        },
      ]}
      featureList={[
        "Browser-local HTML5 Canvas pixel reconstruction",
        "Exact resolution preserved without forced downscaling",
        "Multi-file batch queue with one-click ZIP archive download",
        "Instant before/after comparison preview before saving",
      ]}
      howToTitle="How to Remove Visible Corner Watermarks from Images"
      steps={[
        {
          title: "Drop Single or Batch Images",
          description:
            "Open the Image Cleaner studio and drop one or multiple PNG, JPEG, or WebP files containing visible corner sparkles.",
        },
        {
          title: "Browser Canvas Cleanup",
          description:
            "Your browser runs localized reverse reconstruction directly over the visible corner mark without resizing your image.",
        },
        {
          title: "Compare & Download Clean Files",
          description:
            "Verify the cleaned corner in the preview and download individual clean images or the entire batch as a ZIP file.",
        },
      ]}
      specsTitle="Technical Specifications"
      specs={[
        { label: "Supported Image Formats", value: "PNG, JPEG, WebP" },
        { label: "Processing Method", value: "Client-side HTML5 Canvas in your browser" },
        { label: "Output Dimensions", value: "Matches original uploaded width & height" },
        { label: "Batch Support", value: "Multiple files queued with ZIP export" },
        { label: "SynthID Scope", value: "Does NOT remove hidden/imperceptible SynthID provenance" },
      ]}
      limitationsNote="Use this tool strictly on images you created or hold rights to edit. Visible corner removal cleans the surface mark only and does not remove embedded cryptographic watermarks such as Google SynthID."
      faqs={[
        {
          question: "Do I lose image quality or resolution after cleaning the corner mark?",
          answer:
            "No. Only the small visible corner region is reconstructed via HTML5 Canvas, and the output keeps your original width and height.",
        },
        {
          question: "Can I clean multiple images at once?",
          answer:
            "Yes. Drop a batch of supported PNG, JPEG, or WebP images into /image and export them together.",
        },
        {
          question: "Does this work if I need to remove text or objects across the center of a photo?",
          answer:
            "For unwanted text, timestamps, captions, or objects inside the scene itself, use Text Removal or Object Removal inside /background-remover.",
        },
        {
          question: "Does it remove Google SynthID?",
          answer:
            "No. Visible pixel cleanup leaves imperceptible provenance signals like SynthID untouched.",
        },
      ]}
      relatedLinks={[
        {
          title: "Open Image Cleaner Studio",
          description: "Start cleaning single or batch images immediately in your browser.",
          href: "/image",
          tag: "Interactive Tool",
        },
        {
          title: "Remove Text From Image",
          description: "Clean labels, captions, or distracting objects inside photos with our editor.",
          href: "/remove-text-from-image",
          tag: "Guide",
        },
        {
          title: "Media Provenance & SynthID",
          description: "Learn the difference between visible marks and imperceptible SynthID provenance.",
          href: "/synthid-verification",
          tag: "Transparency",
        },
      ]}
    />
  );
}
