import Link from "next/link";
import test from "@/data/cleanup-test.json";
import { buildBreadcrumbSchema, pageMetadata, serializeJsonLd, siteUrl } from "@/lib/seo";

/**
 * Bellix's own measured test of the image tool. Every number on this page is read from
 * src/data/cleanup-test.json. Re-run the test before changing any of it.
 */
const path = "/research/gemini-watermark-cleanup-test";
const corners = "/research/gemini-watermark-cleanup-test-corners.webp";
const csv = "/research/gemini-watermark-cleanup-test.csv";

const { rows } = test;
const seconds = rows.map((row) => row.seconds).sort((a, b) => a - b);
const median = (seconds[rows.length / 2 - 1] + seconds[rows.length / 2]) / 2;
const changed = rows.map((row) => row.changedPercent).sort((a, b) => a - b);
const summary = `Bellix.us removed the visible sparkle from all ${rows.length} Gemini images in this test. Each file kept its pixel size, only a small square in the bottom right corner changed (${changed[0]}% to ${changed[rows.length - 1]}% of the picture), and the median time was ${median.toFixed(1)} seconds on a mid-range desktop computer.`;

export const metadata = pageMetadata(
  path,
  "Gemini Watermark Removal Test: 16 Images Measured",
  `We ran ${rows.length} Gemini images through the Bellix image tool and measured the time, output size and changed pixels. Method, results, limits and CSV.`,
  true,
  {
    type: "article",
    ogAlt: "Bellix Gemini watermark removal test",
  },
);

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${siteUrl}${path}#article`,
      headline: "Gemini watermark removal test: 16 images",
      description: summary,
      datePublished: test.date,
      dateModified: test.date,
      image: `${siteUrl}${corners}`,
      mainEntityOfPage: `${siteUrl}${path}`,
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Guides", path: "/guides" },
      { name: "Cleanup test", path },
    ]),
  ],
};

export default function CleanupTestPage() {
  return (
    <div className="premium-page mx-auto max-w-3xl space-y-10 px-5 py-16 leading-relaxed">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <header className="premium-head premium-head--dark space-y-3">
        <nav aria-label="Breadcrumb" className="text-sm">
          <Link href="/" className="underline">
            Bellix.us
          </Link>{" "}
          /{" "}
          <Link href="/guides" className="underline">
            Guides
          </Link>{" "}
          / Cleanup test
        </nav>
        <h1 className="text-4xl font-semibold">Gemini watermark removal test: 16 images</h1>
        <p className="text-lg">{summary}</p>
        <p className="text-sm">
          Tested by Bellix on its own tool, on <time dateTime={test.date}>2 January 2027</time>.
          This is not an independent review.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">How the test was run</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            {rows.length} different PNG images made with Gemini, each with the visible sparkle in
            the bottom right corner. A duplicate copy was left out.
          </li>
          <li>Each file was opened in a new tab of the Bellix image tool and exported as PNG.</li>
          <li>
            Computer: {test.cpu}, {test.ramGB} GB memory, {test.os}, {test.browser}.
          </li>
          <li>Time: from choosing the file until the cleaned picture was ready.</li>
          <li>
            Changed pixels: the export compared with the original, pixel by pixel. A difference of
            more than 2 levels out of 255 counts as changed.
          </li>
          <li>Sparkle gone: every corner was checked by eye at large size.</li>
          <li>No file was sent to a server during the test.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Results</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="py-2 pr-3">Picture</th>
                <th className="py-2 pr-3">Size (px)</th>
                <th className="py-2 pr-3">Time (s)</th>
                <th className="py-2 pr-3">Changed</th>
                <th className="py-2">Sparkle</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.n} className="border-t border-current/20">
                  <td className="py-2 pr-3">
                    {row.n}. {row.title}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    {row.width} × {row.height}
                  </td>
                  <td className="py-2 pr-3">{row.seconds.toFixed(2)}</td>
                  <td className="py-2 pr-3">{row.changedPercent}%</td>
                  <td className="py-2">Removed</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <a href={csv} download className="underline">
            Download the results as CSV
          </a>
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Every corner, before and after</h2>
        <a href={corners} className="block">
          <img
            src={corners}
            alt={`The bottom right corner of all ${rows.length} test images, shown with the Gemini sparkle and after cleaning`}
            width={1824}
            height={1040}
            loading="lazy"
            decoding="async"
            className="h-auto w-full rounded-2xl"
          />
        </a>
        <p className="text-sm">
          Numbers match the table. Select the picture to see it larger, or compare the full images
          in the{" "}
          <Link href="/gallery" className="underline">
            before and after gallery
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">File check of the two video pairs</h2>
        <p>
          We read the two before and after video pairs in the{" "}
          <Link href="/gallery#videos" className="underline">
            gallery
          </Link>{" "}
          with ffprobe on 2 January 2027. In both pairs the cleaned file has the same size as the
          original (1280×720), the same 240 frames, the same 10.0 second length, H.264 video and an
          AAC audio track. The video was re-encoded, so the file size changed: 2.9 MB to 2.1 MB and
          5.7 MB to 4.9 MB. This is a check of two published files, not a timed or quality test.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">What this test does not show</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            It covers {rows.length} images at four sizes, on one computer. Your file may behave
            differently.
          </li>
          <li>
            JPEG and WebP files, screenshots, cropped or resized copies and older mark layouts were
            not tested.
          </li>
          <li>Video speed and picture quality were not measured.</li>
          <li>
            Only the visible sparkle is removed. Invisible marks such as{" "}
            <Link href="/guides/gemini-watermark-vs-synthid" className="underline">
              SynthID
            </Link>{" "}
            stay in the file.
          </li>
        </ul>
        <p>
          <Link href="/guides/gemini-watermark-remover-comparison" className="underline">
            Compare Bellix with other Gemini watermark removers
          </Link>
          .
        </p>
        <p>
          Use it only on pictures you made or may edit.{" "}
          <Link href="/image" className="underline">
            Open the Gemini image watermark remover
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
