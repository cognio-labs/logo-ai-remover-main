import { pageMetadata } from "@/lib/seo";
import AboutPage from "@/routes/about";

export const metadata = pageMetadata(
  "/about",
  "About Bellix — Browser Tools for Image, Video & PDF Editing",
  "Learn how Bellix builds transparent, browser-based tools for background cutouts, corner watermark cleanup, text and object erasure, and PDF cleaning.",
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
