import {
  absoluteUrl,
  buildItemListSchema,
  pageMetadata,
  serializeJsonLd,
  siteUrl,
} from "@/lib/seo";
import HomePage from "@/routes/index";

export const metadata = pageMetadata(
  "/",
  "Bellix.us – Free Gemini Image & Video Watermark Remover",
  "Clean supported visible Gemini and Veo watermarks from images and videos online. Free browser-based editing with no sign-up required.",
  true,
  {
    keywords: [
      "gemini watermark remover",
      "remove watermark from image",
      "video watermark remover",
    ],
  },
);

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${siteUrl}/#webpage`,
      url: `${siteUrl}/`,
      isPartOf: { "@id": `${siteUrl}/#website` },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: absoluteUrl("/gemini-samples/cta_showcase_after.webp"),
      },
    },
    buildItemListSchema({
      name: "Online Image & Video Watermark Tools",
      items: [
        {
          name: "Gemini Image Watermark Remover",
          path: "/image",
          description:
            "Clean visible corner sparkles from PNG, JPEG, and WebP images directly in the browser using HTML5 Canvas.",
        },
        {
          name: "Gemini & Veo Video Watermark Remover",
          path: "/video",
          description:
            "Clean visible corner watermarks on MP4, MOV, WebM, and MKV clips up to 500 MB with Restore or Crop modes.",
        },
      ],
    }),
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeSchema) }}
      />
      <HomePage />
    </>
  );
}
