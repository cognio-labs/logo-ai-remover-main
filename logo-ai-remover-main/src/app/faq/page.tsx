import { pageMetadata } from "@/lib/seo";
import FaqPage from "@/routes/faq";

export const metadata = pageMetadata(
  "/faq",
  "FAQ — Supported File Formats, Limits & SynthID",
  "Answers on supported image, video (500 MB MP4/MOV/WebM/MKV), and PDF (50 MB / 25 pages) limits, and why SynthID is not removed.",
  true,
  {
    keywords: [
      "watermark remover faq",
      "video upload size limit 500mb",
      "does bellix remove synthid",
    ],
  },
);

export default function Page() {
  return <FaqPage />;
}
