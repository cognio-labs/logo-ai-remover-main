import { pageMetadata } from "@/lib/seo";
import HowItWorksPage from "@/routes/how-it-works";

export const metadata = pageMetadata(
  "/how-it-works",
  "How Watermark Removal Works Step by Step",
  "Step-by-step workflow for visible corner sparkle cleanup on images and Gemini/Veo videos, and PDF watermark cleanup.",
  true,
  {
    keywords: [
      "how corner sparkle removal works",
      "how to remove video watermark",
      "how pdf watermark cleanup works",
    ],
  },
);

export default function Page() {
  return <HowItWorksPage />;
}
