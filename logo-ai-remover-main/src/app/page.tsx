import { pageMetadata } from "@/lib/seo";
import HomePage from "@/routes/index";

export const metadata = pageMetadata(
  "/",
  "Online Image & Video Editing Tools",
  "Remove image backgrounds and clean visible marks from supported images, videos, and PDFs with Bellix. Choose a tool and review your result.",
  true,
);

export default function Page() {
  return <HomePage />;
}
