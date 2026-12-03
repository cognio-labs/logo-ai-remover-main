import { pageMetadata } from "@/lib/seo";
import FaqPage from "@/routes/faq";

export const metadata = pageMetadata(
  "/faq",
  "FAQ — Supported File Formats, Limits, Transparent PNG & SynthID",
  "Answers on supported image, video (500 MB MP4/MOV/WebM/MKV), and PDF (50 MB / 25 pages) limits, transparent PNG alpha export, and why SynthID is not removed.",
  true,
  {
    keywords: [
      "watermark remover faq",
      "background remover supported formats",
      "video upload size limit 500mb",
      "does bellix remove synthid",
      "transparent png cutout faq",
    ],
  },
);

export default function Page() {
  return <FaqPage />;
}
