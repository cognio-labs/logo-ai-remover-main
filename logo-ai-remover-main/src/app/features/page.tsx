import { pageMetadata } from "@/lib/seo";
import FeaturesPage from "@/routes/features";

export const metadata = pageMetadata(
  "/features",
  "Editor Capabilities — Cutouts, HTML5 Canvas Cleanup & MP4 Export",
  "Explore background cutouts, Erase/Restore brushes, text and object removal, browser-based corner cleanup, video comparison, and PDF watermark removal.",
  true,
  {
    keywords: [
      "online photo cutout features",
      "erase and restore mask brush",
      "html5 canvas watermark removal",
      "dual 2x video watermark preview",
      "pdf layer cleanup capabilities",
    ],
  },
);

export default function Page() {
  return <FeaturesPage />;
}
