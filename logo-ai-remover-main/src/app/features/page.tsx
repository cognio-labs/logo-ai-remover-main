import { pageMetadata } from "@/lib/seo";
import FeaturesPage from "@/routes/features";

export const metadata = pageMetadata(
  "/features",
  "Editor Capabilities — HTML5 Canvas Cleanup & MP4 Export",
  "Explore browser-based corner cleanup, video comparison, and PDF watermark removal.",
  true,
  {
    keywords: [
      "html5 canvas watermark removal",
      "dual 2x video watermark preview",
      "pdf layer cleanup capabilities",
    ],
  },
);

export default function Page() {
  return <FeaturesPage />;
}
