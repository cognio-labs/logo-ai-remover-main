import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "This Bellix page does not exist or was removed.",
  // Replaces the "index, follow" tag that the root layout would otherwise add.
  robots: { index: false, follow: true },
};

const LINKS = [
  {
    href: "/image",
    label: "Gemini image watermark remover",
    text: "Clean the visible sparkle from a PNG, JPEG or WebP image.",
  },
  {
    href: "/video",
    label: "Gemini and Veo video watermark remover",
    text: "Clean the visible mark from a video up to 500 MB.",
  },
  {
    href: "/guides",
    label: "Guides",
    text: "How the mark works, how to turn it off and what SynthID means.",
  },
];

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md text-center">
        <p className="text-7xl font-bold text-foreground">404</p>
        <h1 className="mt-4 text-xl font-semibold text-foreground">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page does not exist, or it belonged to a tool Bellix no longer offers. These are the
          pages you can use today:
        </p>
        <ul className="mt-6 space-y-3 text-left">
          {LINKS.map(({ href, label, text }) => (
            <li key={href} className="rounded-xl border bg-white p-4">
              <Link href={href} className="font-semibold text-foreground underline">
                {label}
              </Link>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground! transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
