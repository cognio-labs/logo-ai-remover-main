import { GuidePage } from "@/components/site/GuidePage";
import { pageMetadata } from "@/lib/seo";

const path = "/guides/turn-off-gemini-watermark";
const title = "How to turn off the Gemini watermark";
const summary =
  "Gemini has a Media Watermark setting that stops the visible sparkle from being added to new images, videos and music. Here is where to find it, who gets it, and what to do with files you already have.";

export const metadata = pageMetadata(
  path,
  "How to Turn Off the Gemini Watermark in Settings",
  "Turn off the visible Gemini watermark in Settings > Media Watermark. Who gets the setting, how Google Flow differs, and what to do with files you already saved.",
  true,
  {
    type: "article",
    ogAlt: "Guide: how to turn off the visible Gemini watermark",
  },
);

const steps = [
  { name: "Open Gemini on your computer", text: "Go to gemini.google.com and sign in." },
  { name: "Open the setting", text: "At the bottom left, choose Settings, then Media Watermark." },
  { name: "Turn it off", text: "Switch the visible watermark setting off." },
  {
    name: "Create the file again",
    text: "The setting applies to media you make after the change, so generate and download a new copy.",
  },
];

export default function Page() {
  return (
    <GuidePage
      path={path}
      title={title}
      summary={summary}
      published="2027-01-01"
      updated="2027-01-02"
      steps={steps}
      cta={{ href: "/image", label: "Clean an image you already saved" }}
      related={[
        {
          href: "/guides/remove-gemini-watermark-from-image",
          label: "Remove the Gemini watermark from an image",
        },
        {
          href: "/guides/remove-gemini-watermark-from-video",
          label: "Remove the Gemini watermark from a video",
        },
        { href: "/guides/gemini-watermark-vs-synthid", label: "Visible watermark vs SynthID" },
      ]}
      sources={[
        {
          href: "https://support.google.com/gemini/answer/17405358?hl=en",
          label: "Google: Manage watermark settings in Gemini Apps",
        },
        {
          href: "https://support.google.com/flow/answer/16353333?hl=en",
          label: "Google: Get started with Google Flow",
        },
      ]}
      sections={[
        {
          id: "short-answer",
          heading: "The short answer",
          body: [
            "For new files, use Google's own setting: Settings, then Media Watermark, then off. You do not need Bellix or any other tool for that.",
            "For a file you already saved with the sparkle on it, create it again with the setting off. If you cannot create the same image or video again, a cleaner such as Bellix can work on the visible mark.",
          ],
        },
        { id: "steps", heading: "Turn it off in Gemini" },
        {
          id: "phone",
          heading: "Turn it off on an Android phone or iPhone",
          list: [
            "Open the Gemini app, or go to gemini.google.com on your phone.",
            "Tap the menu on the left, then Settings.",
            "Next to Media Watermark, tap to turn the setting off.",
            "Create the image or video again, then download the new copy.",
          ],
        },
        {
          id: "flow",
          heading: "Google Flow has its own switch",
          body: [
            "The Gemini setting covers Gemini Apps only. In Google Flow, open the menu under your profile picture and use the Visible watermarking toggle.",
          ],
        },
        {
          id: "who",
          heading: "Why you may not see the setting",
          body: [
            "Google says that in India, South Korea and Vietnam the Gemini setting appears only with an AI Ultra subscription. Flow names the AI Ultra 20x plan. For everyone else in those countries the visible mark is applied automatically.",
            "Some countries require a visible label on AI-generated media. If that applies to you, keep the mark. Do not use Bellix or another editor to get around a labelling rule.",
          ],
        },
        {
          id: "what-stays",
          heading: "What the setting does not change",
          list: [
            "Invisible SynthID watermarks are still added.",
            "Content Credentials, the metadata that records how a file was made, are still added.",
            "Files you have already downloaded stay as they are.",
          ],
        },
        {
          id: "which-option",
          heading: "Which option fits your file",
          list: [
            "New image or video: turn the setting off before you create it. This gives the best quality because nothing has to be repaired.",
            "Old image you cannot create again: use the Bellix image cleaner on the original PNG, JPEG or WebP.",
            "Old video you cannot create again: use the Bellix video cleaner on the original file, up to 500 MB. The result is a re-encoded MP4.",
            "A file someone else made: ask the owner. Edit only media you created or have permission to edit.",
          ],
        },
      ]}
      faqs={[
        {
          question: "Can I turn off the Gemini watermark for free?",
          answer:
            "Google's help page limits the setting by plan only in India, South Korea and Vietnam, where it needs an AI Ultra subscription.",
        },
        {
          question: "Does turning it off remove SynthID?",
          answer:
            "No. Google says the setting controls only the visible watermark. SynthID and Content Credentials are not affected, and Bellix does not remove SynthID either.",
        },
        {
          question: "Will it clean pictures I already downloaded?",
          answer:
            "No. It applies to media you create after changing it. Create the file again, or clean the visible mark on a copy you own.",
        },
      ]}
    />
  );
}
