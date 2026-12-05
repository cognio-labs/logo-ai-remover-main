"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const CORE_ROUTES = [
  "/",
  "/background-remover",
  "/image",
  "/video",
  "/pdf-watermark-remover",
  "/tools",
  "/contact",
  "/pricing",
  "/ai-watermark-remover",
  "/transparent-background-maker",
] as const;

export function RoutePrefetcher() {
  const router = useRouter();
  const pathname = usePathname() || "/";

  useEffect(() => {
    const run = () => {
      for (const route of CORE_ROUTES) {
        if (route !== pathname) {
          router.prefetch(route);
        }
      }
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }

    const timer = globalThis.setTimeout(run, 300);
    return () => globalThis.clearTimeout(timer);
  }, [router, pathname]);

  return null;
}
