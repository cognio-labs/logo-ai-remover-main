import type { Metadata } from "next";

export const siteUrl = "https://www.bellix.us";

/** Raise together with OG_VERSION in scripts/generate_brand_assets.py when the share images change. */
const ogVersion = "v2";

const homeOgAlt =
  "Bellix: remove the visible Gemini sparkle watermark from images and videos, shown with a before and after preview";

/** Each indexable page has its own share image, named after the last part of its URL. */
export function ogImagePath(path: string): string {
  return `/og/${ogVersion}/${path.split("/").filter(Boolean).pop() ?? "home"}.jpg`;
}

/** Open Graph and Twitter image tags, used by every page. */
export function socialImages(path: string, alt = path === "/" ? homeOgAlt : "Bellix preview") {
  const url = `${siteUrl}${ogImagePath(path)}`;
  return {
    openGraph: [{ url, secureUrl: url, type: "image/jpeg", width: 1200, height: 630, alt }],
    twitter: [{ url, alt }],
  };
}

export interface PageMetadataOptions {
  keywords?: string[];
  ogAlt?: string;
  type?: "website" | "article";
}

export function pageMetadata(
  path: string,
  title: string,
  description: string,
  index = true,
  options: PageMetadataOptions = {},
): Metadata {
  const normalizedPath = path ? (path.startsWith("/") ? path : `/${path}`) : "/";
  const url = `${siteUrl}${normalizedPath === "/" ? "/" : normalizedPath}`;
  const brandedTitle = /\bBellix\b/.test(title) ? title : `${title} | Bellix`;
  // Private pages have no image of their own and share the home one.
  const images = socialImages(
    index ? normalizedPath : "/",
    options.ogAlt ?? (index && normalizedPath !== "/" ? `${brandedTitle} preview` : undefined),
  );

  return {
    title: { absolute: brandedTitle },
    description,
    ...(options.keywords && options.keywords.length > 0 ? { keywords: options.keywords } : {}),
    alternates: { canonical: url },
    robots: index
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        }
      : {
          index: false,
          follow: false,
          googleBot: {
            index: false,
            follow: false,
          },
        },
    openGraph: {
      type: options.type ?? "website",
      siteName: "Bellix.us",
      url,
      title: brandedTitle,
      description,
      images: images.openGraph,
    },
    twitter: {
      card: "summary_large_image",
      title: brandedTitle,
      description,
      images: images.twitter,
    },
  };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function absoluteUrl(path: string): string {
  if (!path || path === "/") return `${siteUrl}/`;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildBreadcrumbSchema(items: Array<{ name: string; path: string }>) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildSoftwareAppSchema(opts: {
  path: string;
  name: string;
  description: string;
  applicationCategory?: string;
  featureList?: string[];
  screenshot?: string;
  /** Omit the Offer when the price is not a verified fact (default keeps the previous behaviour). */
  includeOffer?: boolean;
}) {
  const url = absoluteUrl(opts.path);
  return {
    "@type": "SoftwareApplication",
    "@id": `${url}#app`,
    name: opts.name,
    description: opts.description,
    url,
    applicationCategory: opts.applicationCategory ?? "MultimediaApplication",
    operatingSystem: "Any (Web Browser)",
    browserRequirements: "Requires modern HTML5 web browser",
    ...(opts.includeOffer === false
      ? {}
      : {
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
        }),
    ...(opts.featureList && opts.featureList.length > 0 ? { featureList: opts.featureList } : {}),
    ...(opts.screenshot ? { screenshot: absoluteUrl(opts.screenshot) } : {}),
    publisher: { "@id": `${siteUrl}/#organization` },
  };
}

export function buildFaqSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildHowToSchema(opts: {
  name: string;
  description: string;
  steps: Array<{ name: string; text: string }>;
}) {
  return {
    "@type": "HowTo",
    name: opts.name,
    description: opts.description,
    step: opts.steps.map((step, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: step.name,
      text: step.text,
    })),
  };
}

export function buildItemListSchema(opts: {
  name: string;
  items: Array<{ name: string; path: string; description?: string }>;
}) {
  return {
    "@type": "ItemList",
    name: opts.name,
    numberOfItems: opts.items.length,
    itemListElement: opts.items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      url: absoluteUrl(item.path),
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}
