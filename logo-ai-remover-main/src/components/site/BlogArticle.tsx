import Link from "next/link";
import { absoluteUrl, buildBreadcrumbSchema, serializeJsonLd } from "@/lib/seo";

export interface BlogSection {
  heading: string;
  paragraphs?: string[];
  steps?: string[];
  bullets?: string[];
}

export interface BlogArticleProps {
  path: string;
  title: string;
  description: string;
  datePublished: string; // ISO 8601 date
  quickAnswer: string;
  sections: BlogSection[];
  cta: { label: string; href: string };
  related: Array<{ label: string; href: string }>;
}

export function BlogArticle({
  path,
  title,
  description,
  datePublished,
  quickAnswer,
  sections,
  cta,
  related,
}: BlogArticleProps) {
  const url = absoluteUrl(path);
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: title, path },
      ]),
      {
        "@type": "Article",
        headline: title,
        description,
        url,
        mainEntityOfPage: url,
        datePublished,
        dateModified: datePublished,
        author: { "@id": "https://www.bellix.us/#organization" },
        publisher: { "@id": "https://www.bellix.us/#organization" },
      },
    ],
  };

  return (
    <article className="bg-[#f7f5ee] text-[#0b0f0d] min-h-screen py-8 sm:py-16 px-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <div className="max-w-3xl mx-auto space-y-8">
        <nav
          aria-label="Breadcrumb"
          className="text-xs font-bold uppercase tracking-wider text-[#26302b]"
        >
          <Link href="/" className="hover:underline">
            Home
          </Link>{" "}
          / <span>Guide</span>
        </nav>
        <header className="space-y-4">
          <h1 className="text-3xl sm:text-5xl font-black leading-tight text-balance">{title}</h1>
          <p className="text-xs font-bold text-[#26302b]">
            Published <time dateTime={datePublished}>{datePublished}</time> · By Bellix
          </p>
        </header>
        <section
          aria-label="Quick answer"
          className="rounded-xl border-[3px] border-[#0b0f0d] bg-[#d0f471] p-5 shadow-[5px_5px_0px_#0b0f0d]"
        >
          <h2 className="text-sm font-black uppercase tracking-wider mb-2">Quick answer</h2>
          <p className="text-base font-semibold leading-relaxed">{quickAnswer}</p>
        </section>
        {sections.map((s) => (
          <section key={s.heading} className="space-y-3">
            <h2 className="text-2xl font-black">{s.heading}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="text-base leading-relaxed font-medium text-[#26302b]">
                {p}
              </p>
            ))}
            {s.steps && (
              <ol className="list-decimal pl-6 space-y-2 text-base font-medium text-[#26302b]">
                {s.steps.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            )}
            {s.bullets && (
              <ul className="list-disc pl-6 space-y-2 text-base font-medium text-[#26302b]">
                {s.bullets.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <div className="pt-2">
          <Link
            href={cta.href}
            className="inline-flex items-center px-5 py-3 rounded-lg border-2 border-[#0b0f0d] bg-[#ffe500] text-sm font-black shadow-[4px_4px_0px_#0b0f0d]"
          >
            {cta.label} →
          </Link>
        </div>
        <aside className="border-t-2 border-[#0b0f0d] pt-4">
          <h2 className="text-lg font-black mb-2">Related guides</h2>
          <ul className="flex flex-wrap gap-3 text-sm font-bold">
            {related.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="underline">
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </article>
  );
}
