import { GuidePage } from "@/components/site/GuidePage";
import { pageMetadata } from "@/lib/seo";

const path = "/guides/gemini-watermark-not-removed";
const title = "Gemini Watermark Still Visible? What to Check";
const summary =
  "If a cleaned image or video still shows the sparkle, or the corner looks wrong, the cause is often the source file. Here is what to check before trying again.";

export const metadata = pageMetadata(
  path,
  "Gemini Watermark Still Visible? Troubleshooting",
  "Troubleshoot faint marks, smudges, unsupported sources and export issues with Bellix. Learn how to check the original file and when cleanup is not possible.",
  true,
  { type: "article", ogAlt: "Guide: what to check when a Gemini watermark is not removed" },
);

export default function Page() {
  return (
    <GuidePage
      path={path}
      title={title}
      summary={summary}
      published="2026-12-16"
      updated="2027-01-01"
      cta={{ href: "/image", label: "Try the image cleaner again with the original file" }}
      related={[
        {
          href: "/guides/gemini-watermark-size-and-position",
          label: "Gemini watermark size and position by image size",
        },
        {
          href: "/guides/remove-gemini-watermark-from-image",
          label: "Remove the Gemini watermark from an image",
        },
        {
          href: "/guides/remove-veo-watermark-from-video",
          label: "Remove the Veo watermark from a video",
        },
        { href: "/contact", label: "Contact support" },
      ]}
      sections={[
        {
          id: "original",
          heading: "Start from the original download",
          body: [
            "Screenshots, messaging apps and editors often resize or recompress a file. That can move the mark or change its pixels, which makes it harder to detect. Download the file again from where you made it and clean that copy.",
          ],
        },
        {
          id: "checklist",
          heading: "Quick checklist",
          list: [
            "The mark is the Gemini sparkle or the Veo label. Other logos and stock-photo watermarks are not supported.",
            "Images are PNG, JPEG or WebP. Videos are MP4, MOV, WebM or MKV up to 500 MB.",
            "The file has not been cropped, resized or screenshotted.",
            "For video, try Crop mode if Restore leaves a visible patch and a tighter frame is acceptable.",
          ],
        },
        {
          id: "outline",
          heading: "Faint outline or smudge",
          body: [
            "Busy textures, gradients and bright backgrounds are harder to rebuild. Zoom in on the result and compare it with the original. If it is not good enough for your use, keep the original rather than publishing a damaged corner.",
          ],
        },
      ]}
      faqs={[
        {
          question: "Why is nothing detected?",
          answer:
            "The file may have been resized or recompressed, or the mark may be one Bellix does not support. Try the original download.",
        },
        {
          question: "Can SynthID be removed by trying again?",
          answer:
            "No. Bellix does not remove or detect SynthID or other invisible provenance marks.",
        },
        {
          question: "How do I report a file that fails?",
          answer:
            "Use the contact page and describe the browser, format and dimensions. Do not post private media in public.",
        },
      ]}
    />
  );
}
