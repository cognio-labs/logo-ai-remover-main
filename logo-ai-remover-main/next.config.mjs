import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
      {
        source: "/:path*",
        has: [{ type: "host", value: "bellix.us" }],
        destination: "https://www.bellix.us/:path*",
        permanent: true,
      },
      {
        source: "/gemini-image-watermark-remover",
        destination: "/image",
        permanent: true,
      },
      {
        source: "/remove/image",
        destination: "/image",
        permanent: true,
      },
      {
        source: "/gemini-video-watermark-remover",
        destination: "/video",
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
    return [
      ...["/architecture.html", "/gwr-engine/video-preview.html", "/landing-pages/meng-to-sketchbook.html"].map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
      {
        source: "/:section(history|account|checkout|payment)/:path*",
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
    };
    return config;
  },
};

export default nextConfig;
