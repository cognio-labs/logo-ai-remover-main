import { pageMetadata } from "@/lib/seo";
import ContactPage from "@/routes/contact";

export const metadata = pageMetadata(
  "/contact",
  "Contact Support — File Formats, Exports & Account Help",
  "Contact Bellix support at bellixus062@gmail.com for questions about background removal, image/video cleanup formats, PDF layers, or billing.",
  true,
  {
    keywords: [
      "bellix support email",
      "watermark remover customer help",
      "background cutout export support",
    ],
  },
);

export default function Page() {
  return <ContactPage />;
}
