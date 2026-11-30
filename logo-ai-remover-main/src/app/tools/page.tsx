import { pageMetadata } from "@/lib/seo";
import Tools from "@/routes/tools";

export const metadata = pageMetadata(
  "/tools",
  "Online Image & Video Tools",
  "Choose a tool to remove a photo background, clean a supported mark from an image or video, or edit a PDF.",
  true,
);

export default function Page() {
  return <Tools />;
}
