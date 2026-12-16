import { pageMetadata } from "@/lib/seo";
import ContactPage from "@/routes/contact";

export const metadata = pageMetadata(
  "/contact",
  "Contact Support — File Formats, Exports & Account Help",
  "Contact Bellix support for questions about image and video cleanup formats and exports.",
  true,
  {
    keywords: ["bellix support email", "watermark remover customer help"],
  },
);

export default function Page() {
  return <ContactPage />;
}
