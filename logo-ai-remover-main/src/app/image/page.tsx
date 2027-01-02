import { ToolDetails } from "@/components/site/ToolDetails";
import { ToolGuideLinks } from "@/components/site/ToolGuideLinks";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { pageMetadata } from "@/lib/seo";
import GeminiImageWatermarkRemoverPage from "@/routes/gemini-image-watermark-remover";

export const metadata = pageMetadata(
  "/image",
  "Free Gemini Image Watermark Remover Online | Bellix",
  "Remove the visible sparkle from Gemini (Nano Banana) PNG, JPG or WebP images. Preview in your browser and download at the original size.",
  true,
  {
    ogAlt: "Before and after: a Gemini image with the visible sparkle watermark cleaned by Bellix",
    keywords: [
      "gemini watermark remover",
      "gemini image watermark remover",
      "remove gemini watermark",
      "gemini watermark remover online",
      "remove gemini logo from image",
      "gemini sparkle watermark remover",
      "google gemini watermark remover",
      "remove gemini sparkle from image",
      "gemini watermark cleaner",
      "nano banana watermark remover",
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
        name="Bellix Gemini Image Watermark Remover"
        description="Browser-based reverse-alpha pixel cleanup of the visible Gemini sparkle watermark from Gemini (Nano Banana) PNG, JPEG and WebP images. It does not remove invisible watermarks such as SynthID."
        features={[
          "Cleans the visible Gemini sparkle mark",
          "PNG, JPEG and WebP input; PNG, JPEG, WebP and Compressed PNG export",
          "Batch queue",
          "Original pixel dimensions kept",
          "Runs in the browser",
        ]}
        image="/gemini-samples/sample_1_after.webp"
        guides={[
          {
            href: "/guides/remove-gemini-watermark-from-image",
            label: "How to remove the Gemini sparkle watermark from an image",
          },
          {
            href: "/guides/gemini-watermark-vs-synthid",
            label: "Visible Gemini watermark vs SynthID",
          },
          {
            href: "/guides/turn-off-gemini-watermark",
            label: "How to turn off the Gemini watermark",
          },
          {
            href: "/guides/gemini-watermark-size-and-position",
            label: "Gemini watermark size and position",
          },
          {
            href: "/guides/gemini-watermark-not-removed",
            label: "Watermark still visible? What to check",
          },
          { href: "/video", label: "Gemini video watermark remover" },
        ]}
      />
    </>
  );
}
