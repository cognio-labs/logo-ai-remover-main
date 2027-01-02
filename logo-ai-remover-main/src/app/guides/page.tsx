import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import {
  buildBreadcrumbSchema,
  buildItemListSchema,
  pageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata = pageMetadata(
  "/guides",
  "Gemini and Veo Watermark Guides",
  "Plain guides to the visible Gemini and Veo watermark: how to turn it off in Gemini, how to clean it from your own files, and what SynthID means.",
  true,
  {
    ogAlt: "Bellix guides to the visible Gemini and Veo watermark",
  },
);

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Guides", path: "/guides" },
    ]),
    buildItemListSchema({
      name: "Bellix guides",
      items: GUIDES.map(({ href, title, description }) => ({
        name: title,
        path: href,
        description,
      })),
    }),
  ],
};

export default function GuidesPage() {
  return (
    <div className="premium-page mx-auto max-w-6xl space-y-8 px-5 py-16 leading-relaxed">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <header className="premium-head premium-head--guides mx-auto max-w-3xl space-y-3">
        <nav aria-label="Breadcrumb" className="text-sm">
          <Link href="/" className="underline">
            Bellix.us
          </Link>{" "}
          / Guides
        </nav>
        <h1 className="text-4xl font-semibold">Gemini and Veo watermark guides</h1>
        <p className="text-lg">
          How the visible mark works, how to avoid it, and how to clean it from files you made or
          are allowed to edit.
        </p>
        <p className="text-sm">
          <Link href="/research/gemini-watermark-cleanup-test" className="underline">
            Test results: 16 Gemini images cleaned and measured
          </Link>
          {" · "}
          <Link href="/guides/gemini-watermark-remover-comparison" className="underline">
            Gemini watermark removers compared
          </Link>
        </p>
      </header>
      <ul className="flex flex-wrap justify-center gap-5">
        {GUIDES.map(({ href, title, description, image, imageAlt, category }) => (
          <li
            key={href}
            className="flex w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(25%-0.9375rem)]"
          >
            <Link
              href={href}
              className="group flex w-full flex-col overflow-hidden rounded-[20px] border border-[#0b0f0d]/10 bg-white shadow-[0_8px_26px_-18px_rgba(11,15,13,0.2)] transition-all duration-300 hover:-translate-y-1 hover:border-[#0b0f0d]/25"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#eef1ea]">
                <img
                  src={image}
                  alt={imageAlt}
                  width={800}
                  height={450}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <span className="inline-flex w-fit items-center rounded-full bg-[#f2f4ee] px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#354433]">
                  {category}
                </span>
                <h2 className="px-guide-card-title mt-3 text-lg font-normal leading-snug tracking-[-0.015em] text-[#0b0f0d]">
                  {title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">{description}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
