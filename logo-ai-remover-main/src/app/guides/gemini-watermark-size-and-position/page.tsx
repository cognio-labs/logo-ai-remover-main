import { GuidePage, type GuideSection } from "@/components/site/GuidePage";
import {
  OFFICIAL_GEMINI_IMAGE_SIZES,
  resolveOfficialGeminiWatermarkConfig,
} from "@/lib/gwr-engine/core/geminiSizeCatalog.js";
import { pageMetadata } from "@/lib/seo";

const path = "/guides/gemini-watermark-size-and-position";
const title = "Gemini watermark size and position by image size";
const summary =
  "Where the visible Gemini sparkle sits and how big it is: usually 48 px with a 32 px margin at about 1K, and 96 px with a 64 px margin at 2K and 4K, in the bottom right corner.";

export const metadata = pageMetadata(
  path,
  "Gemini Watermark Size and Position (1K, 2K, 4K)",
  "Pixel size and margin of the visible Gemini sparkle for each 1K, 2K and 4K image size, with the formula to find its corner and the layouts that differ.",
  true,
  {
    type: "article",
    ogImage: "/og/guide-image.jpg",
    ogAlt: "Guide: size and position of the visible Gemini watermark",
  },
);

// Built from the cleaner's own size catalog, so the page cannot drift from what the tool does.
function tierSection(tier: string, label: string): GuideSection {
  const list = OFFICIAL_GEMINI_IMAGE_SIZES.filter(
    (size) => size.modelFamily === "gemini-3.x-image" && size.resolutionTier === tier,
  ).map(({ width, height, aspectRatio }) => {
    const mark = resolveOfficialGeminiWatermarkConfig(width, height)!;
    const x = width - mark.marginRight - mark.logoSize;
    const y = height - mark.marginBottom - mark.logoSize;
    return `${width} × ${height} (${aspectRatio}): ${mark.logoSize} px mark, ${mark.marginRight} px margin, starts at x ${x}, y ${y}`;
  });
  return { id: `size-${tier}`, heading: `${label} images`, list };
}

export default function Page() {
  return (
    <GuidePage
      path={path}
      title={title}
      summary={summary}
      image="/og/guide-image.jpg"
      published="2027-01-01"
      updated="2027-01-01"
      cta={{ href: "/image", label: "Clean an image you own" }}
      related={[
        {
          href: "/guides/turn-off-gemini-watermark",
          label: "How to turn off the Gemini watermark",
        },
        {
          href: "/guides/remove-gemini-watermark-from-image",
          label: "Remove the Gemini watermark from an image",
        },
        { href: "/guides/gemini-watermark-not-removed", label: "Watermark still visible?" },
      ]}
      sources={[
        {
          href: "https://github.com/GargantuaX/gemini-watermark-remover",
          label: "gemini-watermark-remover, the open-source (MIT) engine and size catalog",
        },
      ]}
      sections={[
        {
          id: "formula",
          heading: "Find the mark in your image",
          body: [
            "The sparkle is measured from the bottom right corner. Its left edge is the image width minus the margin minus the mark size, and its top edge is the image height minus the margin minus the mark size.",
            "Example: in a 1024 × 1024 image with a 48 px mark and a 32 px margin, the mark starts at x 944, y 944.",
          ],
        },
        tierSection("1k", "1K"),
        tierSection("2k", "2K"),
        tierSection("4k", "4K"),
        {
          id: "exceptions",
          heading: "When your file does not match",
          body: [
            "These values are the catalog layout for each size. The cleaner also checks other layouts, such as a 96 px mark on older 1K images and wider margins on some exports.",
            "A screenshot, crop or resized copy moves the mark and changes its size, so use the original download where you can.",
            "The values come from the size catalog of the open-source engine that Bellix builds on. Bellix did not measure every size itself, and Google can change the layout at any time.",
          ],
        },
      ]}
      faqs={[
        {
          question: "Which corner is the Gemini watermark in?",
          answer: "The bottom right corner.",
        },
        {
          question: "How big is the Gemini watermark?",
          answer:
            "Usually 48 × 48 px at about 1K and 96 × 96 px at 2K and 4K. Some layouts differ.",
        },
        {
          question: "Does this describe SynthID too?",
          answer:
            "No. SynthID is invisible and is not a mark in one corner. These values are only for the visible sparkle.",
        },
      ]}
    />
  );
}
