"use client";

import { useState } from "react";

const LABEL =
  "pointer-events-none absolute top-3 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider";

/** One picture before and after cleaning: a drag slider, and the marked corner enlarged. */
export function GalleryCompare({
  before,
  after,
  title,
  width,
  height,
}: {
  before: string;
  after: string;
  title: string;
  width: number;
  height: number;
}) {
  const [position, setPosition] = useState(50);

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl select-none">
        <img
          src={after}
          alt={`${title}, after the Gemini sparkle was removed`}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full"
        />
        <img
          src={before}
          alt={`${title}, original with the visible Gemini sparkle`}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        />
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label={`Compare before and after: ${title}`}
          className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 bx-divider w-0.5 -translate-x-1/2 shadow peer-focus-visible:w-1.5"
          style={{ left: `${position}%` }}
        >
          <span
            className="absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-sm font-black shadow-lg"
            style={{ backgroundColor: "#0f766e", color: "#ffffff" }}
          >
            ↔
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`${LABEL} left-3`}
          style={{ backgroundColor: "rgba(0,0,0,0.75)", color: "#ffffff" }}
        >
          Before
        </span>
        <span
          aria-hidden="true"
          className={`${LABEL} right-3`}
          style={{ backgroundColor: "#0f766e", color: "#ffffff" }}
        >
          After
        </span>
      </div>

      {/* The sparkle is small, so the bottom-right corner is also shown enlarged. */}
      <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-3 sm:gap-3">
        {[
          { src: before, label: "With watermark", dot: "#ff4d6d" },
          { src: after, label: "Removed", dot: "#d0f471" },
        ].map(({ src, label, dot }) => (
          <div key={label}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl" aria-hidden="true">
              <img
                src={src}
                alt=""
                loading="lazy"
                decoding="async"
                // Scaled rather than widened: the site theme caps image widths.
                className="absolute inset-0 size-full object-cover object-right-bottom"
                style={{ transform: "scale(4)", transformOrigin: "100% 100%" }}
              />
            </div>
            <p className="mt-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold">
              <i aria-hidden="true" className="size-2 rounded-full" style={{ background: dot }} />
              {label}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
