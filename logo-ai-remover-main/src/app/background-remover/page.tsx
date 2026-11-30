import { ToolDetails } from "@/components/site/ToolDetails";
import { BackgroundCutoutExamples } from "@/components/site/BackgroundCutoutExamples";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { pageMetadata } from "@/lib/seo";
import BackgroundRemoverPage from "@/routes/background-remover";

export const metadata = pageMetadata(
  "/background-remover",
  "Remove Image Backgrounds Online",
  "Remove the background from a photo. Review product, portrait and pet cutouts, then export a transparent PNG.",
  true,
);

export default function Page() {
  return (
    <>
      <ToolMeasurement tool="background-remover" />
      <BackgroundRemoverPage />
      <BackgroundCutoutExamples />
      <ToolDetails tool="background-remover" />
    </>
  );
}
