import Link from "next/link";
import { buildBreadcrumbSchema, pageMetadata, serializeJsonLd } from "@/lib/seo";

export const metadata = pageMetadata(
  "/about",
  "About Bellix – Gemini Watermark Cleaner & Limits",
  "What Bellix is, how it removes visible Gemini and Veo marks with reverse-alpha pixel processing, what it cannot remove, and support.",
  true,
);

const schema = {
  "@context": "https://schema.org",
  ...buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ]),
};

export default function AboutPage() {
  return (
    <div className="premium-page mx-auto max-w-3xl space-y-8 px-5 py-16 leading-relaxed">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <header className="premium-head premium-head--dark space-y-3">
        <nav aria-label="Breadcrumb" className="text-sm">
          <Link href="/" className="underline">
            Bellix.us
          </Link>{" "}
          / About
        </nav>
        <h1 className="text-4xl font-semibold">About Bellix</h1>
        <p className="text-lg">
          Bellix (bellix.us) is a free, browser-based service for cleaning the visible Gemini
          sparkle from images and the visible Gemini or Veo mark from videos. It is independent and
          not affiliated with or endorsed by Google.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">The two tools</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <Link href="/image" className="underline">
              Gemini image watermark remover
            </Link>
            : PNG, JPEG and WebP, kept at the original dimensions.
          </li>
          <li>
            <Link href="/video" className="underline">
              Gemini and Veo video watermark remover
            </Link>
            : MP4, MOV, WebM and MKV up to 500 MB, exported as MP4.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">What Bellix does not do</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>It does not remove SynthID or any other invisible provenance signal.</li>
          <li>It does not remove other logos, captions, stock-photo marks or text.</li>
          <li>Results depend on the source file, so check every export before you use it.</li>
        </ul>
        <p>
          Edit only media you created or have permission to edit, and keep any AI disclosure that
          your platform or country requires. Do not use a cleaned file to mislead anyone about how
          it was made.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">How your files are processed</h2>
        <p>
          Bellix reverses the blend of a supported visible mark pixel by pixel, and a small
          denoising model can smooth the area the mark covered. Image cleanup runs in your
          browser. Video cleanup can run in your browser too, but some modes and formats send the
          file to a Bellix video worker. The{" "}
          <Link href="/privacy-policy" className="underline">
            privacy policy
          </Link>{" "}
          lists what is collected and which services process it, and the{" "}
          <Link href="/terms-and-conditions" className="underline">
            terms
          </Link>{" "}
          cover permitted use.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Support</h2>
        <p>
          Use the{" "}
          <Link href="/contact" className="underline">
            contact form
          </Link>{" "}
          for questions, or read the{" "}
          <Link href="/guides" className="underline">
            guides
          </Link>
          .
        </p>
      </section>

      <p className="text-sm">
        Background music: &ldquo;Sneaky Snitch&rdquo; and &ldquo;Inspired&rdquo; by Kevin MacLeod (
        <a href="https://incompetech.com" className="underline" rel="noopener noreferrer">
          incompetech.com
        </a>
        ), licensed under{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          className="underline"
          rel="noopener noreferrer"
        >
          CC BY 4.0
        </a>
        .
      </p>
    </div>
  );
}
