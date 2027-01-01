import Link from "next/link";

export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: Array<{ heading: string; body: string[]; link?: { href: string; label: string } }>;
}) {
  return (
    <article className="premium-page mx-auto max-w-3xl space-y-8 px-5 py-16 leading-relaxed">
      <header className="premium-head premium-head--light space-y-2">
        <p>
          <Link href="/" className="underline">
            Bellix.us
          </Link>
        </p>
        <h1 className="text-4xl font-semibold">{title}</h1>
        <p className="text-sm">Last updated: {updated}</p>
      </header>
      {sections.map((section) => (
        <section key={section.heading} className="space-y-3">
          <h2 className="text-xl font-semibold">{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {section.link && (
            <p>
              <Link href={section.link.href} className="underline">
                {section.link.label}
              </Link>
            </p>
          )}
        </section>
      ))}
      <p>
        Contact:{" "}
        Use the{" "}
        <Link href="/contact" className="underline">
          contact form
        </Link>
        .
      </p>
    </article>
  );
}
