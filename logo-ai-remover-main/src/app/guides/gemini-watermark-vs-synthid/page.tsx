import { GuidePage } from "@/components/site/GuidePage";
import { pageMetadata } from "@/lib/seo";

const path = "/guides/gemini-watermark-vs-synthid";
const title = "Visible Gemini watermark vs SynthID: what can and cannot be removed";
const summary =
  "Gemini images and videos can carry a visible sparkle mark and an invisible SynthID signal. This guide explains the difference, what Bellix does and does not remove, and how to use editing tools responsibly.";

export const metadata = pageMetadata(
  path,
  "Gemini Watermark vs SynthID: What Can Be Removed",
  "The visible Gemini sparkle and the invisible SynthID signal are different. What each is, what Bellix removes, and how to edit your own AI media responsibly.",
  true,
  {
    type: "article",
    ogImage: "/og/guide-synthid.jpg",
    ogAlt:
      "Guide: the visible Gemini sparkle can be cleaned, the invisible SynthID mark is not removed by Bellix",
  },
);

export default function Page() {
  return (
    <GuidePage
      path={path}
      title={title}
      summary={summary}
      published="2026-12-15"
      updated="2026-12-15"
      cta={{ href: "/image", label: "Open the Bellix image cleaner" }}
      related={[
        {
          href: "/guides/remove-gemini-watermark-from-image",
          label: "Remove the Gemini watermark from an image",
        },
        {
          href: "/guides/remove-gemini-watermark-from-video",
          label: "Remove the Gemini watermark from a video",
        },
        { href: "/privacy-policy", label: "Privacy policy" },
      ]}
      sections={[
        {
          id: "two-different-things",
          heading: "Two different things",
          body: [
            "The visible Gemini watermark is the small sparkle mark you can see in the corner of generated images and videos. It is part of the picture's pixels, so an editing tool can work on it.",
            "SynthID is a separate, invisible signal that Google describes as embedded in AI-generated content so it can later be identified. You cannot see it, and it is not the sparkle.",
          ],
        },
        {
          id: "what-bellix-does",
          heading: "What Bellix does and does not do",
          list: [
            "Bellix cleans the visible Gemini sparkle from supported images and videos.",
            "Bellix does not remove SynthID or any other invisible provenance signal, and it does not claim to.",
            "Bellix does not detect SynthID. Cleaning the visible mark does not tell you whether an invisible signal is present.",
            "Bellix does not remove other logos, captions, stock-photo marks or text.",
          ],
        },
        {
          id: "authorised-use",
          heading: "Use editing tools responsibly",
          body: [
            "Only clean media you created or have permission to edit. Removing a mark from someone else's work, or from material whose terms forbid it, can infringe copyright or breach a platform's rules.",
            "If you publish AI-generated media, follow the disclosure rules of the platform and your country. Removing the visible mark does not change whether your content is AI-generated, and you should not use cleaned media to mislead people. This page is general information, not legal advice.",
          ],
        },
        {
          id: "next-steps",
          heading: "How to clean the visible mark",
          body: [
            "If you own the image or video, the step-by-step guides for images and for videos explain formats, limits and what to check before you publish.",
          ],
        },
      ]}
      faqs={[
        {
          question: "Does Bellix remove SynthID?",
          answer:
            "No. Bellix removes only the visible Gemini sparkle mark and does not remove invisible watermarks such as SynthID.",
        },
        {
          question: "If I remove the sparkle, is the image no longer marked as AI?",
          answer:
            "Not necessarily. Removing the visible mark does not change how the content was made, and an invisible signal may still be present. Bellix cannot tell you either way.",
        },
        {
          question: "Is it legal to remove a watermark?",
          answer:
            "It depends on who owns the work and the terms attached to it. Clean only media you created or are allowed to edit. This is general information, not legal advice.",
        },
        {
          question: "Does Gemini add a watermark to every image?",
          answer:
            "Gemini can add a visible sparkle mark to generated media and may also embed invisible signals. What appears depends on the product and settings, so check the tool you used.",
        },
      ]}
    />
  );
}
