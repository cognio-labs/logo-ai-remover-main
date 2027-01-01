"use client";

import { useEffect, useRef } from "react";

/**
 * Short illustrative film beside the home heading. It is an animation, not output from the tool.
 * The file is only fetched and played once it scrolls into view.
 */
export function HomeShowcaseVideo() {
  const ref = useRef<HTMLVideoElement>(null);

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
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <figure className="px-showcase">
      <div className="px-showcase-frame">
        <video
          ref={ref}
          poster="/showcase/clean-corner-poster.webp"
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
