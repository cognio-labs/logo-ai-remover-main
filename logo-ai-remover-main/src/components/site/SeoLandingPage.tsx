import Link from "next/link";
import { ArrowRight, CheckCircle2, HelpCircle, Info, Sparkles } from "lucide-react";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildHowToSchema,
  serializeJsonLd,
} from "@/lib/seo";

export interface SeoLandingStep {
  title: string;
  description: string;
}

export interface SeoLandingComparisonRow {
  label: string;
  value: string;
}

export interface SeoLandingExample {
  title: string;
  caption: string;
  beforeSrc?: string;
  beforeAlt?: string;
  afterSrc: string;
  afterAlt: string;
}

export interface SeoLandingFaq {
  question: string;
  answer: string;
}

export interface SeoLandingRelatedLink {
  title: string;
  description: string;
  href: string;
  tag: string;
}

export interface SeoLandingPageProps {
  path: string;
  badge: string;
  title: string;
  subtitle: string;
  appName: string;
  appDescription: string;
  highlights: string[];
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  featureList: string[];
  howToTitle: string;
  steps: SeoLandingStep[];
  specsTitle: string;
  specs: SeoLandingComparisonRow[];
  examples?: SeoLandingExample[];
  limitationsNote: string;
  faqs: SeoLandingFaq[];
  relatedLinks: SeoLandingRelatedLink[];
}

export function SeoLandingPage({
  path,
  badge,
  title,
  subtitle,
  appName,
  appDescription,
  highlights,
  primaryCta,
  secondaryCta,
  featureList,
  howToTitle,
  steps,
  specsTitle,
  specs,
  examples,
  limitationsNote,
  faqs,
  relatedLinks,
}: SeoLandingPageProps) {
  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Tools", path: "/tools" },
        { name: badge, path },
      ]),
      buildHowToSchema({
        name: howToTitle,
        description: appDescription,
        steps: steps.map((step) => ({ name: step.title, text: step.description })),
      }),
      buildFaqSchema(faqs),
    ],
  };

  return (
    <div className="bg-[#f7f5ee] text-[#0b0f0d] min-h-screen py-6 sm:py-16 px-3.5 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schemaGraph) }}
      />

      <div className="max-w-5xl mx-auto space-y-8 sm:space-y-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#26302b]"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/tools" className="hover:underline">
                Tools
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#0b0f0d] font-black">{badge}</li>
          </ol>
        </nav>

        {/* Hero */}
        <header className="rounded-2xl border-[3px] border-[#0b0f0d] bg-white p-5 sm:p-10 shadow-[6px_6px_0px_#0b0f0d] sm:shadow-[7px_7px_0px_#0b0f0d] space-y-4 sm:space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#0b0f0d] bg-[#ffe500] px-3 py-1 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#0b0f0d]">
            <Sparkles className="size-3.5" />
            <span>{badge}</span>
          </div>

          <div className="space-y-3 sm:space-y-4">
            <h1 className="text-[24px] sm:text-5xl font-black tracking-tight leading-[1.12] text-balance text-[#0b0f0d]">
              {title}
            </h1>
            <p className="text-sm sm:text-lg font-medium text-[#26302b] max-w-3xl leading-relaxed">
              {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {highlights.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#0b0f0d] bg-[#d0f471] px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]"
              >
                <CheckCircle2 className="size-3.5 shrink-0" />
                {item}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 pt-1 sm:pt-2">
            <Link
              href={primaryCta.href}
              className="inline-flex items-center justify-center text-center gap-1.5 sm:gap-2 rounded-xl border-2 border-[#0b0f0d] bg-[#ffe500] px-3.5 py-2.5 sm:px-6 sm:py-3.5 text-xs sm:text-sm font-black text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] sm:shadow-[4px_4px_0px_#0b0f0d] hover:bg-[#d0f471] transition-colors"
            >
              <span>{primaryCta.label}</span>
              <ArrowRight className="size-3.5 sm:size-4 shrink-0" />
            </Link>
            {secondaryCta ? (
              <Link
                href={secondaryCta.href}
                className="inline-flex items-center justify-center text-center gap-1.5 sm:gap-2 rounded-xl border-2 border-[#0b0f0d] bg-white px-3.5 py-2.5 sm:px-5 sm:py-3.5 text-xs sm:text-sm font-black text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] sm:shadow-[4px_4px_0px_#0b0f0d] hover:bg-[#f7f5ee] transition-colors"
              >
                <span>{secondaryCta.label}</span>
              </Link>
            ) : null}
          </div>
        </header>

        {/* Visual Showcase (when examples provided) */}
        {examples && examples.length > 0 ? (
          <section className="space-y-4">
            <h2 className="text-2xl font-black tracking-tight">Visual Result Previews</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {examples.map((ex) => (
                <article
                  key={ex.title}
                  className="rounded-xl border-2 border-[#0b0f0d] bg-white p-4 shadow-[4px_4px_0px_#0b0f0d] flex flex-col gap-3"
                >
                  <div className="grid grid-cols-2 gap-2">
                    {ex.beforeSrc ? (
                      <div className="space-y-1">
                        <span className="inline-block rounded border border-[#0b0f0d] bg-[#f7f5ee] px-1.5 py-0.5 text-[10px] font-black uppercase">
                          Before
                        </span>
                        <div className="aspect-square overflow-hidden rounded-lg border-2 border-[#0b0f0d] bg-[#f7f5ee]">
                          <img
                            src={ex.beforeSrc}
                            alt={ex.beforeAlt ?? `${ex.title} before`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      </div>
                    ) : null}
                    <div className={ex.beforeSrc ? "space-y-1" : "col-span-2 space-y-1"}>
                      <span className="inline-block rounded border border-[#0b0f0d] bg-[#d0f471] px-1.5 py-0.5 text-[10px] font-black uppercase">
                        Result
                      </span>
                      <div
                        className="aspect-square overflow-hidden rounded-lg border-2 border-[#0b0f0d]"
                        style={{
                          backgroundImage:
                            "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
                          backgroundSize: "16px 16px",
                          backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
                        }}
                      >
                        <img
                          src={ex.afterSrc}
                          alt={ex.afterAlt}
                          className="h-full w-full object-contain"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-black">{ex.title}</h3>
                    <p className="text-xs font-medium text-[#26302b] mt-1 leading-relaxed">
                      {ex.caption}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* How It Works */}
        <section className="space-y-4">
          <h2 className="text-2xl font-black tracking-tight">{howToTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="rounded-xl border-2 border-[#0b0f0d] bg-white p-6 shadow-[4px_4px_0px_#0b0f0d] space-y-2.5"
              >
                <span className="inline-flex size-8 items-center justify-center rounded-lg border-2 border-[#0b0f0d] bg-[#a8e6cf] text-sm font-black">
                  {index + 1}
                </span>
                <h3 className="text-lg font-black">{step.title}</h3>
                <p className="text-sm font-medium text-[#26302b] leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Capabilities & Technical Specifications */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-xl border-2 border-[#0b0f0d] bg-white p-6 sm:p-8 shadow-[5px_5px_0px_#0b0f0d] space-y-4">
            <h2 className="text-xl sm:text-2xl font-black">{specsTitle}</h2>
            <dl className="divide-y-2 divide-[#0b0f0d]/15">
              {specs.map((row) => (
                <div key={row.label} className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <dt className="text-xs font-black uppercase tracking-wider text-[#26302b]">
                    {row.label}
                  </dt>
                  <dd className="sm:col-span-2 text-sm font-bold text-[#0b0f0d]">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-xl border-2 border-[#0b0f0d] bg-[#d0f471] p-6 shadow-[5px_5px_0px_#0b0f0d] space-y-3">
              <h3 className="text-lg font-black">Included Capabilities</h3>
              <ul className="space-y-2">
                {featureList.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-sm font-bold text-[#0b0f0d]"
                  >
                    <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 shadow-[4px_4px_0px_#0b0f0d] space-y-2">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0b0f0d]">
                <Info className="size-4 shrink-0" />
                <span>Scope & Responsible Use</span>
              </div>
              <p className="text-xs font-medium text-[#26302b] leading-relaxed">
                {limitationsNote}
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-6 sm:p-8 shadow-[5px_5px_0px_#0b0f0d] space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="size-5 text-[#0b0f0d]" />
            <h2 className="text-2xl font-black tracking-tight">Frequently Asked Questions</h2>
          </div>
          <div className="divide-y-2 divide-[#0b0f0d]/15">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-4" open>
                <summary className="cursor-pointer list-none font-black text-base text-[#0b0f0d] flex items-center justify-between gap-4">
                  <span>{faq.question}</span>
                </summary>
                <p className="mt-2 text-sm font-medium text-[#26302b] leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Related Tools & Keyword Guides */}
        <section className="space-y-4">
          <h2 className="text-2xl font-black tracking-tight">Explore Related Online Tools</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {relatedLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-xl border-2 border-[#0b0f0d] bg-white p-5 shadow-[4px_4px_0px_#0b0f0d] hover:bg-[#ffe500] transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <span className="inline-block rounded border border-[#0b0f0d] bg-[#a8e6cf] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
                    {item.tag}
                  </span>
                  <h3 className="text-base font-black text-[#0b0f0d]">{item.title}</h3>
                  <p className="text-xs font-medium text-[#26302b] leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-black text-[#0b0f0d]">
                  Open tool{" "}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
