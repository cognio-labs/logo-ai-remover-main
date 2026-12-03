import { pageMetadata } from "@/lib/seo";
import AboutPage from "@/routes/about";

export const metadata = pageMetadata(
  "/about",
  "About Bellix — Browser Tools for Image, Video & PDF Editing",
  "Learn how Bellix builds transparent, browser-based tools for photo background cutouts, visible corner sparkle cleanup, text/object erasure, and PDF watermark removal.",
  true,
  {
    keywords: [
      "about bellix",
      "online media editing platform",
      "browser canvas image cleanup",
    ],
  },
);

export default function Page() {
  return <AboutPage />;
}
