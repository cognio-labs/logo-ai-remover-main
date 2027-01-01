"use client";

import { useEffect, useRef } from "react";
import { preload } from "react-dom";

const POSTER = "/showcase/clean-corner-poster.webp";

/**
 * Short illustrative film beside the home heading. It is an animation, not output from the tool.
 * The film is fetched only after the page has loaded, once it is in view. The poster is the
 * largest thing on a phone screen, so it is preloaded.
 */
export function HomeShowcaseVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  preload(POSTER, { as: "image", fetchPriority: "high" });

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.15 },
    );
    const start = () => observer.observe(video);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      observer.disconnect();
    };
  }, []);

  return (
    <figure className="px-showcase">
      <div className="px-showcase-frame">
        <video
          ref={ref}
          poster={POSTER}
          preload="none"
          muted
          loop
          playsInline
          onClick={(event) => {
            const video = event.currentTarget;
            if (video.paused) void video.play().catch(() => {});
            else video.pause();
          }}
          aria-label="Animation of a small clay robot brushing a sparkle off the corner of a photograph. Click to pause or play."
        >
          <source src="/showcase/clean-corner.mp4" type="video/mp4" />
        </video>
      </div>
      <figcaption>An illustration, not a before-and-after from the tool.</figcaption>
    </figure>
  );
}
