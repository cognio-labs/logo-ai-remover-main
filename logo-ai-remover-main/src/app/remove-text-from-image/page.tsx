import { SeoLandingPage } from "@/components/site/SeoLandingPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/remove-text-from-image",
  "Remove Text & Unwanted Objects From Images Online",
  "Erase text overlays, captions, labels, timestamps, or unwanted objects from photos directly inside the Bellix online editor.",
  true,
  {
    keywords: [
      "remove text from image",
      "erase text from photo online",
      "remove object from photo",
      "clean caption overlay image",
      "photo text eraser online",
    ],
  },
);

export default function RemoveTextFromImagePage() {
  return (
    <SeoLandingPage
      path="/remove-text-from-image"
      badge="Text & Object Cleanup"
      title="Remove Text & Unwanted Objects From Photos Online"
      subtitle="Upload your photo into the Bellix studio and switch to Text Removal or Object Removal mode to brush away captions, date stamps, stickers, labels, or background distractions."
      appName="Image Text & Object Removal Tool"
      appDescription="Browser editor mode for erasing unwanted text overlays, labels, and distracting objects from photos."
      highlights={[
        "Text Removal & Object Removal modes",
        "Precision brush sizing",
        "Also includes Background Cutout",
        "PNG & JPG downloads",
      ]}
      primaryCta={{ label: "Open Text & Object Studio", href: "/background-remover" }}
      secondaryCta={{ label: "Need Transparent Cutout Only?", href: "/transparent-background-maker" }}
      examples={[
        {
          title: "Distraction & Scene Cleanup",
          caption: "Brush over unwanted background elements or overlaid text labels before exporting.",
          beforeSrc: "/crowd-before-photo.jpg",
          beforeAlt: "Photo containing unwanted people and background distractions",
          afterSrc: "/crowd-clean-photo.jpg",
          afterAlt: "Cleaned photo after removing unwanted distractions",
        },
      ]}
      featureList={[
        "Dedicated Text Removal mode inside the studio workspace",
        "Dedicated Object Removal brush for distracting elements or props",
        "Switch seamlessly to Background Removal or manual Erase/Restore brushes",
        "Preview cleaned result against the original before downloading",
      ]}
      howToTitle="How to Remove Text or Objects From a Photo"
      steps={[
        {
          title: "Upload Photo to the Studio",
          description:
            "Open the editor at /background-remover and upload your JPEG, PNG, or WebP photo.",
        },
        {
          title: "Select Text or Object Removal",
          description:
            "Choose Text Removal for words/captions/timestamps or Object Removal for unwanted people, wires, or items.",
        },
        {
          title: "Review & Export",
          description:
            "Inspect the cleaned photo area, toggle before/after if needed, and download your finished image.",
        },
      ]}
      specsTitle="Editor Cleanup Modes & Options"
      specs={[
        { label: "Available Cleanup Modes", value: "Text Removal, Object Removal, Background Cutout, Manual Erase/Restore" },
        { label: "Where to Access", value: "Integrated inside the studio editor (/background-remover)" },
        { label: "Ideal Use Cases", value: "E-commerce product labels, meme captions, camera timestamps, photo clutter" },
        { label: "Output Formats", value: "PNG and JPEG downloads in your browser" },
      ]}
      limitationsNote="Only remove text, captions, or objects from photos you own or are licensed to modify. Do not use cleanup tools to strip third-party copyright notices or attribution credits."
      faqs={[
        {
          question: "Where do I find Text Removal and Object Removal on Bellix?",
          answer:
            "Upload your image on /background-remover and select the Text Removal or Object Removal tabs inside the studio toolbar.",
        },
        {
          question: "What is the difference between Text Removal and the Corner Image Watermark Cleaner?",
          answer:
            "Use /image for batch corner sparkle removal via HTML5 Canvas. Use the Text Removal and Object Removal modes in /background-remover when words or objects sit anywhere across the scene.",
        },
        {
          question: "Can I refine edges manually after automatic cleanup?",
          answer:
            "Yes. The editor includes manual Erase and Restore brushes alongside automated cutout and cleanup tools.",
        },
      ]}
      relatedLinks={[
        {
          title: "Open Studio Editor",
          description: "Start Text Removal, Object Removal, or Background Removal in one workspace.",
          href: "/background-remover",
          tag: "Interactive Studio",
        },
        {
          title: "Transparent Background Maker",
          description: "Export crisp transparent PNGs for stores, thumbnails, and portraits.",
          href: "/transparent-background-maker",
          tag: "Cutouts",
        },
        {
          title: "Image Corner Watermark Cleaner",
          description: "Fast browser HTML5 Canvas cleanup for corner sparkle icons.",
          href: "/image",
          tag: "Corner Marks",
        },
      ]}
    />
  );
}
