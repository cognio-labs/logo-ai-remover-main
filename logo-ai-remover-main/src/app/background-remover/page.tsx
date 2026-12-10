import { ToolDetails } from "@/components/site/ToolDetails";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { pageMetadata } from "@/lib/seo";
import BackgroundRemoverPage from "@/routes/background-remover";

export const metadata = pageMetadata(
  "/background-remover",
  "Background Remover Online — Cutout, Transparent PNG & Text Eraser",
  "Remove photo backgrounds online, download transparent PNG cutouts, swap backdrops, refine edges with Erase/Restore brushes, and clean unwanted text or objects.",
  true,
  {
    keywords: [
      "remove background from image",
      "online background remover",
      "photo cutout studio",
      "transparent png background eraser",
      "erase object or text from photo",
    ],
  },
);

export default function Page() {
  return (
    <>
      <ToolMeasurement tool="background-remover" />
      <BackgroundRemoverPage />
      <ToolDetails tool="background-remover" />
    </>
  );
}
