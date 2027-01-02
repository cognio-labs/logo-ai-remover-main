import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import sharp from "sharp";
import { GalleryCard } from "@/components/site/GalleryCard";
import { GalleryCompare } from "@/components/site/GalleryCompare";
import { GalleryTabs } from "@/components/site/GalleryTabs";
import { VideoBeforeAfterGallery } from "@/components/site/VideoBeforeAfterGallery";
import { galleryCopy } from "@/lib/gallery-copy";
import { buildBreadcrumbSchema, pageMetadata, serializeJsonLd } from "@/lib/seo";
import "./gallery.css";

/**
 * Shows whatever is in public/gallery/images, plus the video pairs in VideoBeforeAfterGallery and
 * any extra clips in public/gallery/videos.
 * An image with a file of the same name in public/gallery/before becomes a before/after card.
 * The folders are read when the site is built, so a new file appears after the next deploy.
 */
function readGallery(folder: "images" | "videos", extensions: RegExp) {
  const dir = path.join(process.cwd(), "public", "gallery", folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => extensions.test(file))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((file) => {
      // "01-family-photo.jpg" is captioned "Family photo"; a leading number only sets the order.
      const name = file
        .replace(/\.[^.]+$/, "")
        .replace(/^\d+[-_ ]+/, "")
        .replace(/[-_]+/g, " ")
        .trim();
      return {
        file,
        src: `/gallery/${folder}/${encodeURIComponent(file)}`,
        caption: name.charAt(0).toUpperCase() + name.slice(1),
      };
    });
}

const images = readGallery("images", /\.(jpe?g|png|webp|avif|gif)$/i);
const videos = readGallery("videos", /\.(mp4|webm|mov)$/i);

/** Adds the marked original, where there is one, and the size that keeps the page from jumping. */
async function readCards() {
  return Promise.all(
    images.map(async (image) => {
      const beforeFile = path.join(process.cwd(), "public", "gallery", "before", image.file);
      const { width = 1200, height = 900 } = await sharp(
        path.join(process.cwd(), "public", "gallery", "images", image.file),
      ).metadata();
      const before = fs.existsSync(beforeFile)
        ? `/gallery/before/${encodeURIComponent(image.file)}`
        : null;
      return { ...image, before, width, height };
    }),
  );
}

export const metadata = pageMetadata(
  "/gallery",
  "Gemini Watermark Before and After Gallery",
  "See Gemini images and videos before and after the visible sparkle watermark is removed. Compare the corner up close.",
  true,
);

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Gallery", path: "/gallery" },
    ]),
  ],
};

export default async function GalleryPage() {
  const cards = await readCards();

  return (
    <div className="premium-page bx-gallery mx-auto max-w-6xl space-y-12 px-3 py-10 leading-relaxed sm:px-5 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <header className="premium-head premium-head--light mx-auto max-w-3xl space-y-3">
        <nav aria-label="Breadcrumb" className="text-sm">
          <Link href="/" className="underline">
            Bellix.us
          </Link>{" "}
          / Gallery
        </nav>
        <h1 className="text-4xl font-semibold">Before and after gallery</h1>
        <p className="text-lg">
          Gemini images and videos with the visible sparkle, and the same files cleaned with Bellix.
          Drag the slider on a picture, or play a pair of videos together.
        </p>
        <p className="text-sm">
          <Link href="/image" className="underline">
            Clean your own image
          </Link>{" "}
          ·{" "}
          <Link href="/research/gemini-watermark-cleanup-test" className="underline">
            Read the measured test
          </Link>
        </p>
      </header>

      <GalleryTabs
        images={
          // A plain list: the site's effects on <figure> clip captions and blank tiles here.
          cards.length > 0 ? (
            <ul className="columns-1 gap-8 md:columns-2">
              {cards.map(({ file, src, before, caption, width, height }, index) => {
                const copy = galleryCopy(file);
                const title = copy?.title ?? caption;
                return (
                  <GalleryCard key={src}>
                    {before ? (
                      <GalleryCompare
                        before={before}
                        after={src}
                        title={title}
                        width={width}
                        height={height}
                      />
                    ) : (
                      <img
                        src={src}
                        alt={title}
                        width={width}
                        height={height}
                        loading="lazy"
                        decoding="async"
                        className="h-auto w-full rounded-2xl"
                      />
                    )}
                    <div className="bx-card-meta">
                      <span className="bx-card-tag">{copy?.tag ?? "Gemini"}</span>
                      <span className="bx-card-count">
                        {index + 1} / {cards.length}
                      </span>
                    </div>
                    <h3 className="bx-card-title">{title}</h3>
                    {copy && <p className="bx-card-text">{copy.text}</p>}
                  </GalleryCard>
                );
              })}
            </ul>
          ) : (
            <p className="text-center">No images yet. Please check back soon.</p>
          )
        }
        videos={
          <div className="space-y-8">
            <VideoBeforeAfterGallery />
            {/* Extra clips dropped into public/gallery/videos. */}
            {videos.length > 0 && (
              <ul className="grid gap-5 sm:grid-cols-2">
                {videos.map(({ src, caption }) => (
                  <li key={src}>
                    {/* The time fragment makes phones show the first frame instead of a blank box. */}
                    <video
                      src={`${src}#t=0.1`}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label={caption}
                      className="w-full rounded-2xl bg-black"
                    />
                    <p className="mt-2 text-sm">{caption}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
      />
    </div>
  );
}
