import Image from "next/image";
import Link from "next/link";
import { GuideCtaLink } from "@/components/site/GuideCtaLink";
import {
  absoluteUrl,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildHowToSchema,
  ogImagePath,
  serializeJsonLd,
  siteUrl,
} from "@/lib/seo";

export interface GuideSection {
  id: string;
  heading: string;
  body?: string[];
  list?: string[];
  table?: { head: string[]; rows: string[][] };
  figure?: {
    before: { src: string; alt: string };
    after: { src: string; alt: string };
    caption: string;
  };
}

export interface GuideProps {
  path: string;
  title: string;
  summary: string;
  published: string;
  updated: string;
  sections: GuideSection[];
  steps?: Array<{ name: string; text: string }>;
  stepsHeading?: string;
  faqs: Array<{ question: string; answer: string }>;
  related: Array<{ href: string; label: string }>;
  cta: { href: string; label: string };
  sources?: Array<{ href: string; label: string }>;
}

/**
 * Plain, text-first guide layout used for the few supporting articles.
 * Every page renders Article + BreadcrumbList + FAQPage (+ HowTo when steps exist) JSON-LD
 * built from the same content that is visible on the page.
 */
export function GuidePage(props: GuideProps) {
  const url = absoluteUrl(props.path);
  const graph: unknown[] = [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: props.title,
      description: props.summary,
      image: absoluteUrl(ogImagePath(props.path)),
      mainEntityOfPage: url,
      datePublished: props.published,
      dateModified: props.updated,
      author: { "@type": "Organization", name: "Bellix", url: `${siteUrl}/` },
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Guides", path: "/guides" },
      { name: props.title, path: props.path },
    ]),
    buildFaqSchema(props.faqs),
  ];
  if (props.steps && props.steps.length > 0) {
    graph.push(
      buildHowToSchema({ name: props.title, description: props.summary, steps: props.steps }),
    );
  }

  return (
    <article className="premium-page mx-auto max-w-3xl space-y-8 px-5 py-16 leading-relaxed">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({ "@context": "https://schema.org", "@graph": graph }),
        }}
      />
      <header className="premium-head premium-head--guides space-y-3">
        <nav aria-label="Breadcrumb" className="text-sm">
          <Link href="/" className="underline">
            Bellix.us
          </Link>{" "}
          /{" "}
          <Link href="/guides" className="underline">
            Guides
          </Link>
        </nav>
        <h1 className="text-4xl font-semibold">{props.title}</h1>
        <p className="text-lg">{props.summary}</p>
        <p className="text-sm">
          Published {props.published}. Last updated {props.updated}.
        </p>
      </header>

      {props.sections.map((section) => (
        <section key={section.id} id={section.id} className="space-y-3">
          <h2 className="text-2xl font-semibold">{section.heading}</h2>
          {section.body?.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {section.list && (
            <ul className="list-disc space-y-1 pl-6">
              {section.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {section.table && (
            <div
              className="overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label={section.heading}
            >
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr>
                    {section.table.head.map((cell) => (
                      <th key={cell} scope="col" className="border p-2 text-left align-top">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.table.rows.map(([name, ...cells]) => (
                    <tr key={name}>
                      <th scope="row" className="border p-2 text-left align-top">
                        {name}
                      </th>
                      {cells.map((cell, index) => (
                        <td key={index} className="border p-2 align-top">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {section.figure && (
            <figure className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Image
                    src={section.figure.before.src}
                    alt={section.figure.before.alt}
                    width={420}
                    height={420}
                    className="h-auto w-full rounded-lg border"
                  />
                  <p className="mt-1 text-center text-sm font-medium">Before</p>
                </div>
                <div>
                  <Image
                    src={section.figure.after.src}
                    alt={section.figure.after.alt}
                    width={420}
                    height={420}
                    className="h-auto w-full rounded-lg border"
                  />
                  <p className="mt-1 text-center text-sm font-medium">After</p>
                </div>
              </div>
              <figcaption className="text-sm">{section.figure.caption}</figcaption>
            </figure>
          )}
          {section.id === "steps" && props.steps && (
            <ol className="list-decimal space-y-2 pl-6">
              {props.steps.map((step) => (
                <li key={step.name}>
                  <strong>{step.name}.</strong> {step.text}
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}

      <section id="faq" className="space-y-4">
        <h2 className="text-2xl font-semibold">Frequently asked questions</h2>
        {props.faqs.map((faq) => (
          <div key={faq.question} className="space-y-1">
            <h3 className="text-lg font-semibold">{faq.question}</h3>
            <p>{faq.answer}</p>
          </div>
        ))}
      </section>

      {props.sources && (
        <section id="sources" className="space-y-3">
          <h2 className="text-2xl font-semibold">Sources</h2>
          <ul className="list-disc space-y-1 pl-6">
            {props.sources.map((source) => (
              <li key={source.href}>
                <a href={source.href} className="underline" rel="noopener">
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <aside className="space-y-3 rounded-xl border p-5">
        <p className="text-lg font-semibold">Try it on your own file</p>
        <p>
          <GuideCtaLink href={props.cta.href}>{props.cta.label}</GuideCtaLink>
        </p>
        <p className="text-sm">Related:</p>
        <ul className="list-disc space-y-1 pl-6 text-sm">
          {props.related.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className="underline">
                {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </article>
  );
}
