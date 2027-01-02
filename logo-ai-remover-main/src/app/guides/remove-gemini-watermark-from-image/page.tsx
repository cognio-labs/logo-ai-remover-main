import { GuidePage } from "@/components/site/GuidePage";
import { pageMetadata } from "@/lib/seo";

const path = "/guides/remove-gemini-watermark-from-image";
const title = "How to Remove the Visible Gemini Watermark from an Image";
const summary =
  "A step-by-step guide to cleaning the visible Gemini sparkle from your own PNG, JPEG or WebP images in the browser, with a real before-and-after example and the limits you should know.";

export const metadata = pageMetadata(
  path,
  "How to Remove a Gemini Image Watermark",
  "A practical guide to editing supported Gemini images you own. See file requirements, a real before-and-after example, export options and cleanup limits.",
  true,
  {
    type: "article",
    ogAlt:
      "Guide: how to remove the Gemini sparkle watermark from an image, with a before and after example",
  },
);

const steps = [
  {
    name: "Open the image cleaner",
    text: "Go to bellix.us/image. The image workspace can be used without signing in.",
  },
  {
    name: "Add your original file",
    text: "Drop a PNG, JPEG or WebP that you created or have permission to edit. You can add several files to the batch queue.",
  },
  {
    name: "Wait for the preview",
    text: "The cleanup engine runs in your browser and keeps the original pixel dimensions.",
  },
  {
    name: "Check the corner",
    text: "Zoom into the corner where the sparkle was. If the result is not clean, keep your original and try the unedited export from Gemini.",
  },
  {
    name: "Export",
    text: "Download the result as PNG, JPEG, WebP, or Compressed PNG.",
  },
];

export default function Page() {
  return (
    <GuidePage
      path={path}
      title={title}
      summary={summary}
      published="2026-12-15"
      updated="2027-01-01"
      steps={steps}
      cta={{ href: "/image", label: "Open the Bellix image watermark cleaner" }}
      related={[
        {
          href: "/guides/gemini-watermark-remover-comparison",
          label: "Gemini watermark removers compared",
        },
        {
          href: "/research/gemini-watermark-cleanup-test",
          label: "Test results: 16 Gemini images cleaned and measured",
        },
        { href: "/gallery", label: "Before and after gallery" },
        {
          href: "/guides/gemini-watermark-size-and-position",
          label: "Gemini watermark size and position by image size",
        },
        {
          href: "/guides/turn-off-gemini-watermark",
          label: "How to turn off the Gemini watermark",
        },
        {
          href: "/guides/remove-gemini-watermark-from-video",
          label: "Remove the Gemini watermark from a video",
        },
        {
          href: "/guides/gemini-watermark-vs-synthid",
          label: "Visible Gemini watermark vs SynthID: what can and cannot be removed",
        },
      ]}
      sections={[
        {
          id: "short-answer",
          heading: "The short answer",
          body: [
            "Open the Bellix image cleaner, add the original image Gemini gave you, check the corner in the preview and download the result. The tool targets the visible Gemini sparkle mark only.",
            "Use it only on images you created or are allowed to edit.",
            "Making a new image? Most Gemini users can turn the visible mark off first, in Settings, then Media Watermark. That is better than cleaning it afterwards.",
          ],
        },
        {
          id: "what-it-does",
          heading: "What it removes, and what it does not",
          body: [
            "It removes the visible sparkle mark that Gemini places in the corner of generated images. It does not remove invisible provenance signals such as SynthID, and it does not remove other kinds of watermark, logos or text.",
          ],
        },
        {
          id: "nano-banana",
          heading: "Does it work with Nano Banana images?",
          body: [
            "Yes, when the image has the visible sparkle in its usual bottom-right corner. Nano Banana is the nickname of Google's Gemini image model. Bellix cleans that visible sparkle from your PNG, JPEG or WebP file. It does not remove SynthID.",
          ],
        },
        {
          id: "before-you-start",
          heading: "Before you start",
          list: [
            "Use the original PNG, JPEG or WebP export. Screenshots, resized, cropped or heavily recompressed copies often do not match the mark the tool looks for.",
            "Keep your original file. Cleaning produces a new file and never replaces the source.",
            "Other still-image formats depend on your browser's decoding and available memory.",
          ],
        },
        {
          id: "steps",
          heading: "Step by step",
        },
        {
          id: "example",
          heading: "A real example from our own test",
          body: [
            "We ran the same cleanup engine on a 1024 by 1024 PNG that contains the Gemini sparkle in the bottom-right corner. Of 1,048,576 pixels, 1,818 changed, and all of them were inside a 50 by 50 pixel box around the mark. Every other pixel was identical to the original.",
            "This is one image from one test on 15 December 2026, not a promise about every image.",
          ],
          figure: {
            before: {
              src: "/seo/gemini-sparkle-before.png",
              alt: "Enlarged corner of an AI-generated landscape showing the grey Gemini sparkle mark over a wooden bridge",
            },
            after: {
              src: "/seo/gemini-sparkle-after.png",
              alt: "The same enlarged corner after cleanup with the sparkle mark gone and the bridge planks continuous",
            },
            caption:
              "Same corner, enlarged 3 times. Left: original. Right: after cleanup. Only the area around the mark was changed.",
          },
        },
        {
          id: "quality",
          heading: "Quality and limits",
          list: [
            "Original pixel dimensions are kept.",
            "Export as PNG for lossless quality. WebP, JPEG and Compressed PNG options let you trade size for compression.",
            "If the mark was resized, cropped, blended with other content or the file was recompressed, the match can fail and the corner may look wrong. Review every result before you use it.",
            "Results depend on the source image. Some files will not clean well.",
          ],
        },
        {
          id: "privacy",
          heading: "Privacy",
          body: [
            "The image cleanup engine runs in your browser. See the Bellix privacy policy for what the site collects.",
          ],
        },
      ]}
      faqs={[
        {
          question: "Which image formats can I use?",
          answer:
            "Use an original PNG, JPEG or WebP. You can clean one image or a batch queue and export PNG, JPEG, WebP or Compressed PNG.",
        },
        {
          question: "Does this remove SynthID?",
          answer:
            "No. Bellix removes only the visible Gemini sparkle mark. It does not remove invisible watermarks such as SynthID.",
        },
        {
          question: "Does cleaning reduce the size or resolution of my image?",
          answer: "No. The cleanup keeps the original pixel dimensions.",
        },
        {
          question: "Do I need an account?",
          answer:
            "The current image workspace can be used without signing in. Bellix is free to use.",
        },
        {
          question: "Can I do this on an iPhone or Android phone?",
          answer:
            "Yes. The image tool is a web page, so there is nothing to install. Open bellix.us/image in your phone browser, choose the picture, then tap Download clean PNG.",
        },
        {
          question: "Can I clean several images at once?",
          answer:
            "Yes. Add several PNG, JPEG or WebP images together. They are processed as a batch, and you can download the results together or one by one.",
        },
        {
          question: "Why does the result still show a mark?",
          answer:
            "The source may have been resized, cropped or recompressed, or the mark may not be the supported Gemini sparkle. Try the original export, and keep your original file either way.",
        },
      ]}
    />
  );
}
