import { pageMetadata } from "@/lib/seo";
import SynthIDVerificationPage from "@/routes/synthid-verification";

export const metadata = pageMetadata(
  "/synthid-verification",
  "Check Media Provenance and SynthID",
  "Inspect available provenance clues in images and videos, and find Google’s official SynthID verification workflow.",
  false,
);

export default function Page() {
  return <SynthIDVerificationPage />;
}
