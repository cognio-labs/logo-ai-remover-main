import { SeoLandingPage } from "@/components/site/SeoLandingPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/transparent-background-maker",
  "Transparent Background Maker & PNG Cutout Studio Online",
  "Turn any product photo, portrait, pet picture, or logo into a clean transparent PNG online, then refine hair or edges with Erase/Restore brushes.",
  true,
  {
    ogImage: "/examples/background-removal/amber-bottle-product-cutout.png",
    ogAlt: "Transparent PNG product cutout preview",
    keywords: [
      "transparent background maker",
      "make image background transparent",
      "transparent png generator online",
      "product photo cutout tool",
      "remove background transparent png",
    ],
  },
);

export default function TransparentBackgroundMakerPage() {
  return (
    <SeoLandingPage
      path="/transparent-background-maker"
      badge="Transparent PNG Cutout Studio"
      title="Make Any Image Background Transparent Online"
      subtitle="Generate crisp transparent PNG cutouts for e-commerce products, curly-hair portraits, pets, and logos. Swap in solid colors or studio scenes, adjust aspect ratios, and polish fine edges with manual Erase/Restore brushes."
      appName="Transparent Background & PNG Cutout Maker"
      appDescription="Online background remover and transparent PNG cutout studio with manual Erase/Restore brush refinement and backdrop presets."
      highlights={[
        "True alpha transparent PNG export",
        "Hair, fur & glass edge handling",
        "Manual Erase & Restore brush",
        "Backdrop & aspect-ratio presets",
      ]}
      primaryCta={{ label: "Start Transparent Cutout", href: "/background-remover" }}
      secondaryCta={{ label: "Try Sample Images", href: "/background-remover/sample-images" }}
      examples={[
        {
          title: "E-Commerce Product Cutout",
          caption: "Clean amber skincare bottle isolated on transparent PNG ready for white or colored listings.",
          beforeSrc: "/examples/background-removal/amber-bottle-product-original.jpg",
          beforeAlt: "Amber glass skincare bottle on original tabletop background",
          afterSrc: "/examples/background-removal/amber-bottle-product-cutout.png",
          afterAlt: "Amber glass bottle cutout on transparent background",
        },
        {
          title: "Fine Hair Portrait Cutout",
          caption: "Preserves natural curls and edge transitions without blocky halos.",
          beforeSrc: "/examples/background-removal/curly-hair-portrait-original.jpg",
          beforeAlt: "Curly hair portrait on original outdoor background",
          afterSrc: "/examples/background-removal/curly-hair-portrait-cutout.png",
          afterAlt: "Curly hair portrait isolated cleanly on transparent PNG",
        },
        {
          title: "Pet Fur Cutout",
          caption: "Detailed fur isolation around golden retriever ears and coat edges.",
          beforeSrc: "/examples/background-removal/golden-retriever-pet-original.jpg",
          beforeAlt: "Golden retriever dog on original background",
          afterSrc: "/examples/background-removal/golden-retriever-pet-cutout.png",
          afterAlt: "Golden retriever dog isolated on transparent background",
        },
      ]}
      featureList={[
        "One-click subject isolation for products, people, pets, vehicles, and logos",
        "Transparent PNG export or instant replacement with solid colors & scenes",
        "Direct original-image retention for manual Erase & Restore brush touch-ups",
        "Resize & social aspect ratio presets plus studio effects inside the editor",
      ]}
      howToTitle="How to Make a Transparent PNG in Three Steps"
      steps={[
        {
          title: "Upload Your Image or Pick a Sample",
          description:
            "Open the studio at /background-remover or choose a test image from our Sample Images gallery.",
        },
        {
          title: "Automatic Cutout + Manual Polish",
          description:
            "Inspect the transparent checkerboard preview and touch up tricky hair strands or shadows with Erase/Restore.",
        },
        {
          title: "Download Transparent PNG or New Scene",
          description:
            "Keep transparency enabled for PNG overlays, or apply a white e-commerce backdrop or custom scene before saving.",
        },
      ]}
      specsTitle="Cutout Studio Capabilities"
      specs={[
        { label: "Transparent Output", value: "RGBA Transparent PNG" },
        { label: "Backdrop Options", value: "Transparent, Pure White, Solid Hex Colors, Studio & Lifestyle Backdrops" },
        { label: "Edge Refinement", value: "Manual Erase & Restore brush with adjustable brush size & zoom" },
        { label: "Extra Built-in Modes", value: "Text Removal, Object Removal, Effects, and Resize presets" },
      ]}
      limitationsNote="Best results start from clear subject-background separation and sharp original images. Complex translucent glass or wispy fur can be fine-tuned before export using the built-in Restore and Erase brushes."
      faqs={[
        {
          question: "Does the downloaded file keep true alpha transparency?",
          answer:
            "Yes. Exporting in Transparent mode outputs an RGBA PNG file with an alpha channel ready for Shopify, Canva, Figma, or Photoshop.",
        },
        {
          question: "Can I fix a small missed detail or stray edge before downloading?",
          answer:
            "Yes. The editor retains your original image so you can paint areas back in with Restore or trim edges with Erase at any zoom level.",
        },
        {
          question: "Can I test the background remover before uploading my own files?",
          answer:
            "Yes. Visit /background-remover/sample-images or click the studio's preset samples to preview real cutouts.",
        },
      ]}
      relatedLinks={[
        {
          title: "Open Background Remover Studio",
          description: "Upload a product photo, portrait, or logo and export a transparent PNG.",
          href: "/background-remover",
          tag: "Interactive Tool",
        },
        {
          title: "Browse Sample Cutouts",
          description: "Inspect sample subjects including portraits, pets, and retail bottles.",
          href: "/background-remover/sample-images",
          tag: "Samples",
        },
        {
          title: "Remove Text & Objects",
          description: "Clean unwanted captions or objects directly inside the same workspace.",
          href: "/remove-text-from-image",
          tag: "Cleanup Guide",
        },
      ]}
    />
  );
}
