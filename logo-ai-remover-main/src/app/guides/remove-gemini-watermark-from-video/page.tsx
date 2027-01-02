import { GuidePage } from "@/components/site/GuidePage";
import { pageMetadata } from "@/lib/seo";

const path = "/guides/remove-gemini-watermark-from-video";
const title = "How to Remove a Visible Gemini Watermark from a Video";
const summary =
  "A step-by-step guide to cleaning the visible Gemini or Veo sparkle from your own MP4, MOV, WebM or MKV video, with notes on audio, file size and what changes when the video is re-encoded.";

export const metadata = pageMetadata(
  path,
  "How to Remove Gemini Watermarks from Video",
  "Learn about supported Gemini video cleanup, MP4 exports, audio handling and re-encoding limits, with practical checks for videos you have permission to edit.",
  true,
  {
    type: "article",
    ogAlt:
      "Guide: how to remove the Gemini or Veo watermark from a video, with a before and after example",
  },
);

const steps = [
  {
    name: "Open the video cleaner",
    text: "Go to bellix.us/video.",
  },
  {
    name: "Add your original video",
    text: "Choose an MP4, MOV, WebM or MKV up to 500 MB that you created or have permission to edit.",
  },
  {
    name: "Pick a mode",
    text: "Restore tries to rebuild the pixels under the mark. Crop removes the corner by changing the framing.",
  },
  {
    name: "Compare",
    text: "Use the side-by-side view while the clip plays to check the corner and motion.",
  },
  {
    name: "Export and review the whole clip",
    text: "Download the MP4 and watch it through, including audio, before you publish.",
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
      cta={{ href: "/video", label: "Open the Bellix video watermark cleaner" }}
      related={[
        {
          href: "/guides/gemini-watermark-remover-comparison",
          label: "Gemini watermark removers compared",
        },
        {
          href: "/guides/remove-gemini-watermark-from-image",
          label: "Remove the Gemini watermark from an image",
        },
        {
          href: "/guides/gemini-watermark-vs-synthid",
          label: "Visible Gemini watermark vs SynthID: what can and cannot be removed",
        },
        {
          href: "/guides/remove-veo-watermark-from-video",
          label: "Remove the Veo watermark from a video",
        },
        { href: "/guides/gemini-watermark-not-removed", label: "Watermark still visible?" },
      ]}
      sections={[
        {
          id: "short-answer",
          heading: "The short answer",
          body: [
            "Open the Bellix video cleaner, add your original Gemini or Veo video, choose a mode, compare the result and export an MP4. The tool targets the visible sparkle mark only, and you should review the full clip before using it.",
            "Use it only on videos you created or are allowed to edit.",
          ],
        },
        {
          id: "what-it-does",
          heading: "What it removes, and what it does not",
          body: [
            "It cleans the visible sparkle mark that Gemini and Veo place in a corner of generated video. It does not remove invisible provenance signals such as SynthID, and it does not remove other logos, captions or burned-in text.",
          ],
        },
        {
          id: "steps",
          heading: "Step by step",
        },
        {
          id: "audio-and-frames",
          heading: "Audio and frame count",
          body: [
            "In the browser engine, Bellix copies the original audio track into the exported file and stops with an error if it cannot preserve that audio, for example for an unsupported audio codec or a file with several audio tracks. It does not silently drop sound.",
            "We tested the same engine on a 10 second, 24 frames-per-second sample on 15 December 2026. The export had all 240 of 240 frames, the same frame rate, and the same AAC audio track as the source. That is one test, so always check your own export.",
          ],
        },
        {
          id: "limits",
          heading: "Limits you should know",
          list: [
            "Supported inputs are MP4, MOV, WebM and MKV up to 500 MB. Codec support depends on your browser or the video worker.",
            "The output is a re-encoded MP4. Re-encoding can change pixels outside the mark, so check the whole clip, not just the corner.",
            "Crop mode changes the framing of the video.",
            "Long or high-resolution clips take longer on phones and older computers because the work happens on your device.",
            "Results depend on the source. Some clips will not clean well.",
          ],
        },
        {
          id: "privacy",
          heading: "Privacy",
          body: [
            "The tool can process video in your browser. Some modes and formats send the file to Bellix's video worker. Download your result before leaving the tab. See the Bellix privacy policy for details.",
          ],
        },
      ]}
      faqs={[
        {
          question: "Which video formats and sizes are supported?",
          answer:
            "MP4, MOV, WebM and MKV up to 500 MB. Codec support depends on your browser or the video worker, and the output is a re-encoded MP4.",
        },
        {
          question: "Will my audio be kept?",
          answer:
            "The browser engine copies the original audio track and stops with an error if it cannot preserve it. Always play your exported file to confirm.",
        },
        {
          question: "Does this remove SynthID?",
          answer:
            "No. Bellix removes only the visible sparkle mark. It does not remove invisible watermarks such as SynthID.",
        },
        {
          question: "Does it work on Veo videos?",
          answer:
            "It targets the visible sparkle on supported Gemini and Veo exports. Results depend on the individual file.",
        },
        {
          question: "Why is processing slow on my phone?",
          answer:
            "Much of the work runs on your device, so long, high-resolution clips take longer on phones. Try a shorter clip or a desktop browser.",
        },
      ]}
    />
  );
}
