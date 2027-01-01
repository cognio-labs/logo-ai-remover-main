import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  logging: {
    incomingRequests: {
      // Canva sends the authorization code and state in the callback query.
      ignore: [/^\/api\/canva\/oauth\/callback(?:\?|$)/],
    },
  },
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  turbopack: {
    resolveAlias: {
      "@tanstack/react-router": "./src/lib/router-compat.tsx",
    },
  },
  async rewrites() {
    const backendOrigin =
      process.env.BACKEND_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.VITE_API_URL ||
      "http://127.0.0.1:5000";

    return {
      fallback: [
        {
          source: "/api/:path*",
          destination: `${backendOrigin}/api/:path*`,
        },
      ],
    };
  },
  async redirects() {
    return [
      { source: "/pricing", destination: "/", permanent: true },
      { source: "/checkout", destination: "/", permanent: true },
      { source: "/payment/:path*", destination: "/", permanent: true },
      { source: "/affiliate", destination: "/", permanent: true },
      { source: "/api-reference", destination: "/", permanent: true },
      { source: "/clear-corner", destination: "/image", permanent: true },
      { source: "/refund-policy", destination: "/", permanent: true },
      { source: "/delivery-policy", destination: "/", permanent: true },
      { source: "/gemini-image-watermark-remover", destination: "/image", permanent: true },
      { source: "/gemini-video-watermark-remover", destination: "/video", permanent: true },
      { source: "/ai-watermark-remover", destination: "/", permanent: true },
      { source: "/pdf-watermark-remover", destination: "/", permanent: true },
      { source: "/badge", destination: "/", permanent: true },
      { source: "/faq", destination: "/guides", permanent: true },
      { source: "/features", destination: "/", permanent: true },
      { source: "/how-it-works", destination: "/guides", permanent: true },
      { source: "/tools", destination: "/", permanent: true },
      { source: "/tools/:slug", destination: "/", permanent: true },
      { source: "/blog", destination: "/", permanent: true },
      { source: "/blog/:slug", destination: "/", permanent: true },
      { source: "/watch/:slug", destination: "/", permanent: true },
      { source: "/background-remover", destination: "/", permanent: true },
      { source: "/background-remover/sample-images", destination: "/", permanent: true },
      { source: "/transparent-background-maker", destination: "/", permanent: true },
      { source: "/remove-text-from-image", destination: "/", permanent: true },
      { source: "/watch/product-photo-cutout", destination: "/", permanent: true },
      {
        source: "/blog/how-to-remove-background-from-image-free",
        destination: "/",
        permanent: true,
      },
      { source: "/blog/best-free-background-remover-tools", destination: "/", permanent: true },
      { source: "/tools/bulk-background-remover", destination: "/", permanent: true },
      { source: "/tools/remove-background-from-logo", destination: "/", permanent: true },
      { source: "/tools/photo-background-changer", destination: "/", permanent: true },
      { source: "/tools/blur-backgrounds", destination: "/", permanent: true },
      { source: "/tools/remove-white-background", destination: "/", permanent: true },
      { source: "/tools/change-background-color-of-image", destination: "/", permanent: true },
      { source: "/tools/remove-black-background", destination: "/", permanent: true },
      {
        source: "/:path*",
        has: [{ type: "host", value: "bellix.us" }],
        destination: "https://www.bellix.us/:path*",
        permanent: true,
      },
      {
        source: "/remove/image",
        destination: "/image",
        permanent: true,
      },
      {
        source: "/remove/video",
        destination: "/video",
        permanent: true,
      },
    ];
  },
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' 'unsafe-eval' blob: https://www.googletagmanager.com https://datafa.st https://*.datafa.st https://client.crisp.chat https://checkout.razorpay.com https://cdn.onesignal.com",
      "style-src 'self' 'unsafe-inline' https://client.crisp.chat",
      "img-src 'self' data: blob: https:",
      "media-src 'self' data: blob: https:",
      "font-src 'self' data: https://client.crisp.chat",
      "connect-src 'self' data: blob: http://127.0.0.1:5000 http://localhost:5000 https://staticimgly.com https://*.supabase.co wss://*.supabase.co https://www.googletagmanager.com https://www.google-analytics.com https://datafa.st https://*.datafa.st https://client.crisp.chat wss://client.relay.crisp.chat https://api.razorpay.com https://lumberjack.razorpay.com https://onesignal.com https://*.onesignal.com",
      "worker-src 'self' blob:",
      "frame-src 'self' https://www.googletagmanager.com https://api.razorpay.com https://checkout.razorpay.com",
      "frame-ancestors 'self'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
      {
        // Cross-origin isolation (COOP above + COEP) lets the in-browser ONNX video
        // cleaner use multi-threaded WASM (SharedArrayBuffer). "credentialless" keeps
        // no-cors third-party scripts/images working. Scoped to the video tool pages only
        // so checkout (Razorpay iframe) and the rest of the site are unaffected.
        source: "/:path(video|gemini-video-watermark-remover)",
        headers: [{ key: "Cross-Origin-Embedder-Policy", value: "credentialless" }],
      },
      {
        source: "/:section(checkout|account)/:path*",
        headers: [{ key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }],
      },
      {
        source: "/:asset(guide|gemini-samples|tool-guides)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/background-engine/u2netp-309c8469.onnx",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      ...[
        "/architecture.html",
        "/gwr-engine/video-preview.html",
        "/landing-pages/meng-to-sketchbook.html",
      ].map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
      {
        source: "/:section(history|account|checkout|payment|admin|subscription|my-items|onboarding|profile|blocked|auth|oauth)/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/:section(history|account|checkout|payment|admin|subscription|my-items|onboarding|profile|blocked)",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@tanstack/react-router": path.resolve(__dirname, "src/lib/router-compat.tsx"),
      "onnxruntime-web": "gwr-onnxruntime-web",
    };
    return config;
  },
};

export default nextConfig;
