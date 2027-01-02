import { GuidePage } from "@/components/site/GuidePage";
import { pageMetadata } from "@/lib/seo";

const path = "/guides/remove-veo-watermark-from-video";
const title = "How to Remove a Visible Veo Mark from a Video";
const summary =
  "Veo exports can carry a small “Veo” text label or the Gemini sparkle in a corner. This guide shows how to clean either mark from a video you are allowed to edit, and how to check the result.";

export const metadata = pageMetadata(
  path,
  "How to Remove Visible Veo Video Watermarks",
  "Learn which visible Veo marks are supported, what the browser video tool accepts and how to review edited MP4 output when you have permission to edit.",
  true,
  { type: "article", ogAlt: "Guide: remove the visible Veo watermark from a video" },
);

const steps = [
  {
    name: "Keep the original export",
    text: "Work from the file you downloaded, before any resizing, cropping or recompression.",
  },
  {
    name: "Open the video cleaner",
    text: "Go to bellix.us/video and add your MP4, MOV, WebM or MKV, up to 500 MB.",
  },
  {
    name: "Pick a mode",
    text: "Restore tries to rebuild the pixels under the mark. Crop removes the corner by changing the framing.",
  },
  {
    name: "Compare the corner",
    text: "Play the side-by-side view and watch the corner through cuts, pans and dark scenes.",
  },
  {
    name: "Export and watch it through",
    text: "Download the MP4 and play the whole clip with sound before you publish.",
  },
];

export default function Page() {
  return (
    <GuidePage
      path={path}
      title={title}
      summary={summary}
      published="2026-12-16"
      updated="2027-01-01"
      steps={steps}
      cta={{ href: "/video", label: "Open the Bellix video watermark cleaner" }}
      related={[
        {
          href: "/guides/gemini-watermark-not-removed",
          label: "Watermark still visible? Things to check",
        },
        { href: "/guides/gemini-watermark-vs-synthid", label: "Visible watermark vs SynthID" },
        {
          href: "/guides/remove-gemini-watermark-from-video",
          label: "Remove the Gemini watermark from a video",
        },
      ]}
      sections={[
        {
          id: "which-mark",
          heading: "Which mark does your video have?",
          body: [
            "Look at the corners of a paused frame. Depending on where and when the video was made, you may see the word “Veo” as a small semi-transparent label, or the four-pointed Gemini sparkle. Bellix looks for both. A different logo, caption or channel bug is not something this tool removes.",
          ],
        },
        { id: "steps", heading: "Step by step" },
        {
          id: "limits",
          heading: "Limits you should know",
          list: [
            "Detection depends on the size and position of the mark. A resized or heavily compressed copy may not be recognised.",
            "The output is a re-encoded MP4, so check the whole frame, not only the corner.",
            "Crop mode changes the framing of the video.",
            "Invisible provenance signals such as SynthID are not removed.",
            "Edit only videos you created or have permission to edit, and keep any AI disclosure your platform requires.",
          ],
        },
      ]}
      faqs={[
        {
          question: "Does this work on every Veo video?",
          answer:
            "No. It targets the visible Veo label and sparkle on supported exports, and results depend on the file. Review the output before you use it.",
        },
        {
          question: "Does removing the label hide that the video is AI-generated?",
          answer:
            "No. Only the visible mark is cleaned. SynthID and other provenance signals are not removed, and platform disclosure rules still apply.",
        },
        {
          question: "Which formats are supported?",
          answer:
            "MP4, MOV, WebM and MKV up to 500 MB. Codec support depends on your browser or the video worker.",
        },
      ]}
    />
  );
}
