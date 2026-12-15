import { ToolDetails } from "@/components/site/ToolDetails";
import { ToolGuideLinks } from "@/components/site/ToolGuideLinks";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { pageMetadata } from "@/lib/seo";
import GeminiImageWatermarkRemoverPage from "@/routes/gemini-image-watermark-remover";

export const metadata = pageMetadata(
  "/image",
  "Gemini Watermark Remover – Remove Gemini Logo from Images | Bellix",
  "Remove visible Gemini sparkle watermarks and logos from images online with Bellix. Clean supported Gemini-generated images and download your edited photo.",
  true,
  {
    ogImage: "/og/image.jpg",
    ogAlt: "Before and after: a Gemini image with the visible sparkle watermark cleaned by Bellix",
    keywords: [
      "gemini watermark remover",
      "gemini image watermark remover",
      "gemini ai image watermark remover",
      "remove gemini watermark",
      "gemini watermark remover online",
      "remove gemini logo from image",
      "gemini sparkle watermark remover",
      "google gemini watermark remover",
      "remove gemini sparkle from image",
      "gemini watermark cleaner",
    ],
  },
);

export default function Page() {
  return (
    <>
      <ToolMeasurement tool="gemini-image-watermark-remover" />
      <GeminiImageWatermarkRemoverPage />
      <ToolDetails tool="gemini-image-watermark-remover" />
      <ToolGuideLinks
        path="/image"
        name="Bellix Gemini Sparkle Image Cleaner"
        description="Browser-based cleanup of the visible Gemini sparkle watermark from PNG, JPEG and WebP images. It does not remove invisible watermarks such as SynthID."
        features={[
          "Cleans the visible Gemini sparkle mark",
          "PNG, JPEG and WebP input",
          "Batch queue",
          "Original pixel dimensions kept",
          "Runs in the browser",
        ]}
        guides={[
          {
            href: "/guides/remove-gemini-watermark-from-image",
            label: "How to remove the Gemini sparkle watermark from an image",
          },
          {
            href: "/guides/gemini-watermark-vs-synthid",
            label: "Visible Gemini watermark vs SynthID",
          },
          { href: "/video", label: "Gemini video watermark remover" },
        ]}
      />
    </>
  );
}
