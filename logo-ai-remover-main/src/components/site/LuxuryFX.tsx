"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const CTA =
  ".button, .home-tool-guide a, #final-cta a, .premium-page aside a, .hero-actions a, main button[type='submit']";
const GLASS_REVEAL = ".home-tool-guide-image, #final-cta figure, .premium-page figure";

/**
 * Visual effects: sunset scroll, flashlight, paper bomb, heading sparkles and glass reveal.
 * Silk page, portal zoom and liquid glass are plain CSS in luxury.css.
 * The canvas code loads after the page is idle and is skipped for reduced motion.
 */
export function LuxuryFX() {
  const path = usePathname();
  const canvas = useRef<HTMLCanvasElement>(null);
  const sunset = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const progress = useRef({ current: -1, target: 0 });
  const fx = useRef<typeof import("@/lib/fx") | null>(null);
  const stage = useRef<ReturnType<typeof import("@/lib/fx").createFx> | null>(null);

  const applyProgress = (p: number) => {
    if (!sunset.current) return;
    const clamped = Math.min(1, Math.max(0, p));
    const golden = Math.max(0, Math.min(1, 1 - Math.abs(clamped - 0.36) / 0.42));
    const sunsetMix = Math.max(0, Math.min(1, (clamped - 0.22) / 0.54));
    const dusk = Math.max(0, Math.min(1, (clamped - 0.6) / 0.4));
    sunset.current.style.setProperty("--p", clamped.toFixed(4));
    sunset.current.style.setProperty("--p-golden", (golden * golden * (3 - 2 * golden)).toFixed(4));
    sunset.current.style.setProperty("--p-sunset", (sunsetMix * sunsetMix * (3 - 2 * sunsetMix)).toFixed(4));
    sunset.current.style.setProperty("--p-dusk", (dusk * dusk * (3 - 2 * dusk)).toFixed(4));
  };

  useEffect(() => {
    const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = matchMedia("(pointer: fine)").matches;
    let scrollFrame = 0;

    const getProgress = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    };

    const paint = () => {
      scrollFrame = 0;
      const state = progress.current;
      if (!motion || state.current < 0) {
        state.current = state.target;
        applyProgress(state.current);
        return;
      }
      const delta = state.target - state.current;
      if (Math.abs(delta) < 0.0008) {
        state.current = state.target;
        applyProgress(state.current);
        return;
      }
      state.current += delta * 0.12;
      applyProgress(state.current);
      scrollFrame = requestAnimationFrame(paint);
    };

    const onScroll = () => {
      progress.current.target = getProgress();
      if (!scrollFrame) scrollFrame = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      if (!light.current) return;
      light.current.style.translate = `${event.clientX}px ${event.clientY}px`;
      light.current.style.opacity = "1";
    };
    const onLeave = () => {
      if (light.current) light.current.style.opacity = "0";
    };
    // Never prevents the click: the button does its own job as usual.
    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element | null)?.closest(CTA);
      if (!target) return;
      const box = target.getBoundingClientRect();
      stage.current?.burst(
        event.clientX || box.left + box.width / 2,
        event.clientY || box.top + box.height / 2,
      );
    };
    const onCelebrate = () => stage.current?.burst(innerWidth / 2, innerHeight * 0.4, 90);

    progress.current.target = getProgress();
    paint();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    if (motion) {
      if (mouse) {
        addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
      }
      document.addEventListener("click", onClick, true);
      addEventListener("bellix:celebrate", onCelebrate);
    }
    return () => {
      cancelAnimationFrame(scrollFrame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("click", onClick, true);
      removeEventListener("bellix:celebrate", onCelebrate);
      stage.current?.destroy();
      stage.current = null;
    };
  }, []);

  // Re-sync sunset progress whenever the route changes (different page heights).
  useEffect(() => {
    const sync = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      progress.current.current = p;
      progress.current.target = p;
      applyProgress(p);
    };
    sync();
    const timer = window.setTimeout(sync, 220);
    return () => window.clearTimeout(timer);
  }, [path]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          if (entry.target.matches("h1, h2")) {
            stage.current?.sparkle(entry.target.getBoundingClientRect(), 12);
          } else {
            fx.current?.shatter(entry.target);
          }
        }
      },
      { threshold: 0.35 },
    );
    const timer = window.setTimeout(async () => {
      fx.current ??= await import("@/lib/fx");
      if (cancelled || !canvas.current) return;
      stage.current ??= fx.current.createFx(canvas.current);
      const title = document.querySelector("h1");
      if (title) stage.current.sparkle(title.getBoundingClientRect(), innerWidth < 640 ? 12 : 30);
      document.querySelectorAll(GLASS_REVEAL).forEach((el) => observer.observe(el));
      // Section titles twinkle once as they scroll into view.
      document.querySelectorAll("main h2, section h2").forEach((el) => {
        if (el.getBoundingClientRect().top > innerHeight) observer.observe(el);
      });
    }, 900);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [path]);

  return (
    <>
      <div className="lux-sunset" ref={sunset} aria-hidden="true">
        <span className="lux-sunset-glow" />
        <span className="lux-sunset-sun" />
        <span className="lux-sunset-horizon" />
      </div>
      <div className="lux-light" ref={light} aria-hidden="true" />
      <canvas className="lux-canvas" ref={canvas} aria-hidden="true" />
    </>
  );
}
