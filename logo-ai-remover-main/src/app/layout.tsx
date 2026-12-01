import type { Metadata, Viewport } from "next";
import { Inter, DM_Sans, DM_Mono, DM_Serif_Display } from "next/font/google";
import Script from "next/script";
import "@/styles.css";
import { AppShell } from "@/components/layout/AppShell";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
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
    default: "Bellix Editing Tools",
    template: "%s | Bellix",
  },
  description:
    "Explore Bellix tools for image background removal and visible mark cleanup for supported images, videos, and PDFs.",
  authors: [{ name: "Bellix.us" }],
  openGraph: {
    siteName: "Bellix.us",
    type: "website",
    url: "https://www.bellix.us/",
    title: "Bellix Editing Tools",
    description:
      "Explore Bellix tools for image background removal and visible mark cleanup for supported images, videos, and PDFs.",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Bellix editing tools",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bellix Editing Tools",
    description:
      "Explore Bellix tools for image background removal and visible mark cleanup for supported images, videos, and PDFs.",
    images: ["/og-image.jpg"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
  verification: {
    google: "bikuobkAr5CwX5mR65nkqvX7yUyQLeI6j2MBY58NHJ8",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${dmSans.variable} ${dmMono.variable} ${dmSerif.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: "window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'gtm.js', 'gtm.start': Date.now() });" }} />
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
                  url: "https://www.bellix.us/",
                },
                {
                  "@type": "WebSite",
                  "@id": "https://www.bellix.us/#website",
                  name: "Bellix",
                  url: "https://www.bellix.us/",
                  publisher: { "@id": "https://www.bellix.us/#organization" },
                },
              ],
            }),
          }}
        />
        <AppShell>{children}</AppShell>
        <Script src="https://www.googletagmanager.com/gtm.js?id=GTM-PRJFH83L" strategy="lazyOnload" />
        <Script id="bellix-support" strategy="lazyOnload">
          {`(function(){var loaded=false;function loadCrisp(){if(loaded)return;loaded=true;window.$crisp=[];window.CRISP_WEBSITE_ID="39649944-fdcc-4448-816d-815d7d342b41";var s=document.createElement("script");s.src="https://client.crisp.chat/l.js";s.async=true;document.head.appendChild(s);["pointerdown","keydown","scroll","touchstart"].forEach(function(e){window.removeEventListener(e,loadCrisp);});}["pointerdown","keydown","scroll","touchstart"].forEach(function(e){window.addEventListener(e,loadCrisp,{once:true,passive:true});});})();`}
        </Script>
        <Script
          id="datafast-analytics"
          strategy="lazyOnload"
          defer
          data-website-id="dfid_V7j5JzvHOdmUgfGYd8ynv"
          data-domain="www.bellix.us"
          src="https://datafa.st/js/script.js"
        />
      </body>
    </html>
  );
}
