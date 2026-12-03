import { pageMetadata } from "@/lib/seo";
import SampleImagesPage from "@/routes/background-remover_.sample-images";

export const metadata = pageMetadata(
  "/background-remover/sample-images",
  "Sample Images for Testing Background Removal & Transparent PNGs",
  "Browse product, portrait, animal, object, and logo sample images to test online background removal and transparent PNG cutouts before uploading your own files.",
  true,
  {
    keywords: [
      "background remover sample images",
      "test transparent png cutout",
      "sample photos for background removal",
    ],
  },
);

export default function Page() {
  return <SampleImagesPage />;
}
