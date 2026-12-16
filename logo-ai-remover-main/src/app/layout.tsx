import type { Metadata, Viewport } from "next";
import { Inter, DM_Sans, DM_Mono, DM_Serif_Display } from "next/font/google";
import Script from "next/script";
import "@/styles.css";
import { AppShell } from "@/components/layout/AppShell";
import { SpeedInsights } from "@vercel/speed-insights/next";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-sans",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-dm-mono",
});

const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  variable: "--font-dm-serif",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.bellix.us"),
  title: {
    default: "AI Watermark Remover – Gemini Image & Video Cleaner | Bellix",
    template: "%s | Bellix",
  },
  description:
    "Remove the visible Gemini sparkle and Veo watermark from images and videos online. Preview the result before you download. Nothing to install.",
  keywords: [
    "ai watermark remover",
    "remove watermark from image",
    "gemini watermark remover",
    "video watermark remover",
  ],
  authors: [{ name: "Bellix" }],
  creator: "Bellix",
  publisher: "Bellix",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    siteName: "Bellix",
    type: "website",
    url: "https://www.bellix.us/",
    title: "AI Watermark Remover – Gemini Image & Video Cleaner | Bellix",
    description:
      "Remove the visible Gemini sparkle and Veo watermark from images and videos online. Preview the result before you download. Nothing to install.",
    images: [
      {
        url: "/og/home.jpg",
        width: 1200,
        height: 630,
        alt: "Bellix: remove the visible Gemini sparkle watermark from images and videos, shown with a before and after preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Watermark Remover – Gemini Image & Video Cleaner | Bellix",
    description:
      "Remove the visible Gemini sparkle and Veo watermark from images and videos online. Preview the result before you download. Nothing to install.",
    images: ["/og/home.jpg"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
  verification: {
    google: "KSXj3dzW7av4X81_tDYQxtjOXmEmJM0XVLYXpqdAGAE",
    other: {
      "msvalidate.01": "A707408E2E77533BEA6A299CBA2D3EA2",
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${dmSans.variable} ${dmMono.variable} ${dmSerif.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'gtm.js', 'gtm.start': Date.now() });",
          }}
        />
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-5B49TTKK" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());",
          }}
        />
        <script
          id="datafast-queue"
          dangerouslySetInnerHTML={{
            __html:
              "window.datafast = window.datafast || function() { window.datafast.q = window.datafast.q || []; window.datafast.q.push(arguments); };",
          }}
        />
        <script
          defer
          data-website-id="dfid_V7j5JzvHOdmUgfGYd8ynv"
          data-domain="www.bellix.us"
          src="https://datafa.st/js/script.cookieless.js"
        />
      </head>
      <body className="antialiased min-h-screen bg-[#f3f4ee] text-[#10241e]">
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-PRJFH83L"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": "https://www.bellix.us/#organization",
                  name: "Bellix",
                  alternateName: "Bellix.us",
                  url: "https://www.bellix.us/",
                  logo: "https://www.bellix.us/android-chrome-512x512.png",
                  email: "bellixus062@gmail.com",
                  contactPoint: {
                    "@type": "ContactPoint",
                    contactType: "customer support",
                    email: "bellixus062@gmail.com",
                    url: "https://www.bellix.us/contact",
                  },
                },
                {
                  "@type": "WebSite",
                  "@id": "https://www.bellix.us/#website",
                  name: "Bellix",
                  url: "https://www.bellix.us/",
                  publisher: { "@id": "https://www.bellix.us/#organization" },
                  potentialAction: {
                    "@type": "SearchAction",
                    target: "https://www.bellix.us/tools?q={search_term_string}",
                    "query-input": "required name=search_term_string",
                  },
                },
              ],
            }),
          }}
        />
        <AppShell>{children}</AppShell>
        <SpeedInsights />
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-PRJFH83L"
          strategy="lazyOnload"
        />
        <Script id="bellix-support" strategy="lazyOnload">
          {`(function(){var loaded=false;function loadCrisp(){if(loaded)return;loaded=true;window.$crisp=[];window.CRISP_WEBSITE_ID="39649944-fdcc-4448-816d-815d7d342b41";var s=document.createElement("script");s.src="https://client.crisp.chat/l.js";s.async=true;document.head.appendChild(s);["pointerdown","keydown","scroll","touchstart"].forEach(function(e){window.removeEventListener(e,loadCrisp);});}["pointerdown","keydown","scroll","touchstart"].forEach(function(e){window.addEventListener(e,loadCrisp,{once:true,passive:true});});})();`}
        </Script>
      </body>
    </html>
  );
}
