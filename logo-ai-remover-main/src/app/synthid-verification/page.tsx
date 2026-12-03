import { pageMetadata } from "@/lib/seo";
import SynthIDVerificationPage from "@/routes/synthid-verification";

export const metadata = pageMetadata(
  "/synthid-verification",
  "Media Provenance & SynthID Verification Guide (Visible vs. Hidden Marks)",
  "Understand the difference between visible corner sparkle cleanup and imperceptible provenance watermarks, and inspect official SynthID verification guidance.",
  true,
  {
    keywords: [
      "synthid verification guide",
      "visible watermark vs synthid",
      "ai media provenance check",
      "does watermark remover remove synthid",
    ],
  },
);

export default function Page() {
  return <SynthIDVerificationPage />;
}
