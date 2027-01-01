"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const CARDS =
  ".premium-page li[class*='rounded-xl'], [class*='shadow-[6px_6px']:not(a,button), [class*='shadow-[5px_5px']:not(a,button)";
const REVEAL = `main h2, section h2, .premium-page figure, ${CARDS}, .home-page section > div > div`;

/** Background, scroll progress, scroll reveal and card spotlight. Purely visual. */
export function PremiumFX() {
  const path = usePathname();
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    };
    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>(".px-card");
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - box.left}px`);
      card.style.setProperty("--my", `${event.clientY - box.top}px`);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pointermove", onMove, { passive: true });

    // Main call-to-action buttons lean a little toward the pointer.
    let magnet: HTMLElement | null = null;
    const fine = matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches;
    const onMagnet = (event: PointerEvent) => {
      const next = (event.target as Element | null)?.closest<HTMLElement>(
        ".button, #final-cta a, .premium-page aside a",
      );
      if (magnet && magnet !== next) magnet.style.transform = "";
      magnet = next ?? null;
      if (!magnet) return;
      const box = magnet.getBoundingClientRect();
      const x = (event.clientX - box.left - box.width / 2) * 0.18;
      const y = (event.clientY - box.top - box.height / 2) * 0.3;
      magnet.style.transform = `translate(${x}px, ${y}px)`;
    };
    if (fine) addEventListener("pointermove", onMagnet, { passive: true });
    return () => {
      removeEventListener("pointermove", onMagnet);
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onMove);
    };
  }, []);

  useEffect(() => {
    const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const waiting = new Map<Element, Animation>();
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          waiting.get(entry.target)?.play();
          waiting.delete(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    // Wait a moment so the page has hydrated before anything is touched.
    const timer = window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>(CARDS).forEach((el) => {
        // Coloured and dark cards keep their own background.
        if (!/(^| )bg-(black|\[#(?!fff))/.test(el.getAttribute("class") ?? "")) {
          el.classList.add("px-card");
        }
      });
      if (!motion) return;
      document.querySelectorAll<HTMLElement>(REVEAL).forEach((el, index) => {
        // Never hide something the visitor can already see.
        if (seen.has(el) || el.getBoundingClientRect().top < innerHeight) return;
        seen.add(el);
        const animation = el.animate(
          [
            { opacity: 0, translate: "0 36px" },
            { opacity: 1, translate: "0 0" },
          ],
          {
            duration: 750,
            delay: (index % 4) * 70,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "backwards",
          },
        );
        animation.pause();
        waiting.set(el, animation);
        observer.observe(el);
      });
    }, 400);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      waiting.forEach((animation) => animation.cancel());
    };
  }, [path]);

  return (
    <>
      <div className="px-progress" ref={bar} aria-hidden="true" />
      <div className="px-aurora" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </>
  );
}
