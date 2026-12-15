import Link from "next/link";
import { absoluteUrl, buildSoftwareAppSchema, serializeJsonLd } from "@/lib/seo";

/**
 * SoftwareApplication structured data (no price or rating claims) plus internal links
 * to the supporting guides. Rendered under each product page.
 */
export function ToolGuideLinks({
  path,
  name,
  description,
  features,
  guides,
}: {
  path: string;
  name: string;
  description: string;
  features: string[];
  guides: Array<{ href: string; label: string }>;
}) {
  const schema = {
    "@context": "https://schema.org",
    ...buildSoftwareAppSchema({
      path,
      name,
      description,
      featureList: features,
      includeOffer: false,
    }),
  };
  return (
    <section
      aria-label={`${name} guides`}
      className="mx-auto max-w-5xl px-4 sm:px-6 pb-12 text-[#0b0f0d]"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <h2 className="text-xl font-black">Guides and related pages</h2>
      <ul className="mt-3 list-disc space-y-1 pl-6 text-sm sm:text-base">
        {guides.map((g) => (
          <li key={g.href}>
            <Link href={g.href} className="underline font-semibold">
              {g.label}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/pricing" className="underline font-semibold">
            Plans and tool credits
          </Link>
        </li>
        <li>
          <a href={absoluteUrl("/privacy-policy")} className="underline font-semibold">
            Privacy policy
          </a>
        </li>
      </ul>
    </section>
  );
}
