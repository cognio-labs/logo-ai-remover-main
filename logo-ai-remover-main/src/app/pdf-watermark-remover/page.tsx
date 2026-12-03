import { ToolDetails } from "@/components/site/ToolDetails";
import { ToolMeasurement } from "@/components/site/ToolMeasurement";
import { pageMetadata } from "@/lib/seo";
import PdfWatermarkRemoverPage from "@/routes/pdf-watermark-remover";

export const metadata = pageMetadata(
  "/pdf-watermark-remover",
  "PDF Watermark Remover Online — Clean Draft Layers & Overlays",
  "Remove removable visible watermark layers and overlays from PDF files up to 50 MB and 25 pages while preserving selectable text and page layout.",
  true,
  {
    keywords: [
      "pdf watermark remover",
      "remove watermark from pdf online",
      "clean draft overlay from pdf",
      "pdf watermark layer cleanup",
      "keep selectable text pdf remover",
    ],
  },
);

export default function Page() {
  return (
    <>
      <ToolMeasurement tool="pdf-watermark-remover" />
      <PdfWatermarkRemoverPage />
      <ToolDetails tool="pdf-watermark-remover" />
    </>
  );
}
