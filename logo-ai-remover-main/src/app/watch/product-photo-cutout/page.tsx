import Link from "next/link";
import { pageMetadata, siteUrl } from "@/lib/seo";

const path = "/watch/product-photo-cutout";
const asset = "/examples/background-removal/product-photo-cutout-demo";
const title = "Product Photo Background Removal Video Demo — Transparent PNG";
const description =
  "Watch how online product background removal isolates an amber bottle, previews the checkerboard cutout, and exports a transparent PNG.";

export const metadata = pageMetadata(path, title, description, true, {
  ogImage: `${asset}-poster.jpg`,
  ogAlt: "Product photo background removal video demo thumbnail",
  keywords: [
    "product photo background removal demo",
    "ecommerce transparent png tutorial",
    "bottle cutout background eraser demo",
  ],
});

export default function Page() {
  const video = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: title,
    description,
    thumbnailUrl: siteUrl + asset + "-poster.jpg",
    uploadDate: "2026-11-30",
    duration: "PT14.4S",
    contentUrl: siteUrl + asset + ".mp4",
    inLanguage: "en",
  };

  return (
    <article className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(video) }} />
      <h1 className="text-3xl font-black tracking-tight sm:text-5xl">{title}</h1>
      <p className="mb-5 mt-3">{description}</p>
      <video
        controls
        playsInline
        preload="metadata"
        width={960}
        height={540}
        poster={asset + "-poster.jpg"}
        className="w-full rounded-xl border-2 border-[#0b0f0d] bg-white"
        aria-label="Bellix product photo background removal screen recording"
      >
        <source src={asset + ".mp4"} type="video/mp4" />
        <track src={asset + ".vtt"} kind="captions" srcLang="en" label="English" default />
        <a href={asset + ".mp4"}>Download the demo video</a>
      </video>
      <div className="mt-7 max-w-3xl space-y-3">
        <h2 className="text-xl font-black">What the demo shows</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Load an amber pump bottle photo in the background remover.</li>
          <li>Review the bottle and its pump on the checkerboard after processing.</li>
          <li>Choose a transparent PNG in the download controls.</li>
        </ol>
        <p>The screen recording is silent and edited for length. Review fine details on your own cutout before exporting.</p>
        <Link href="/background-remover#cutout-examples" className="inline-block font-bold underline">
          Try background removal and compare the samples
        </Link>
      </div>
    </article>
  );
}
