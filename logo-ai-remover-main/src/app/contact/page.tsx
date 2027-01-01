import { buildBreadcrumbSchema, pageMetadata, serializeJsonLd, siteUrl } from "@/lib/seo";
import ContactPage from "@/routes/contact";

export const metadata = pageMetadata(
  "/contact",
  "Contact Bellix – Tool & Export Support",
  "Get help with Bellix image and video cleanup, supported formats, file requirements and export issues. Share your browser and error details if relevant.",
  true,
  {
    keywords: ["bellix support email", "watermark remover customer help"],
  },
);

const contactSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ContactPage",
      "@id": `${siteUrl}/contact#page`,
      url: `${siteUrl}/contact`,
      name: "Contact Bellix Support",
      description:
        "Support page for Bellix image and video watermark cleanup, formats, and export questions.",
      isPartOf: { "@id": `${siteUrl}/#website` },
    },
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Contact", path: "/contact" },
    ]),
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(contactSchema) }}
      />
      <ContactPage />
    </>
  );
}
