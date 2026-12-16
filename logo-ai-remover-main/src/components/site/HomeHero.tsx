"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Film, Sparkles } from "lucide-react";

const POINTS = ["Free to use", "No sign-up", "Preview before you export"];

const CSS = `
.hh-float{animation:hh-float 7s ease-in-out infinite}
@keyframes hh-float{50%{transform:translateY(-16px) rotate(4deg)}}
.hh-shine{background:linear-gradient(100deg,#d0f471 20%,#fff 45%,#ffe500 70%,#d0f471 90%);background-size:250% 100%;
-webkit-background-clip:text;background-clip:text;color:transparent;animation:hh-shine 6s linear infinite}
@keyframes hh-shine{to{background-position:-250% 0}}
@media (prefers-reduced-motion: reduce){.hh-float,.hh-shine{animation:none}}
`;

export function HomeHero() {
  // Share of the picture, from the left, that shows the cleaned version.
  const [split, setSplit] = useState(50);

  return (
    <section id="top" className="relative overflow-hidden bg-[#0b0f0d] px-4 py-16 text-center text-white sm:py-24">
      <style>{CSS}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_0%,rgba(208,244,113,0.22),transparent),radial-gradient(35%_35%_at_8%_70%,rgba(255,229,0,0.12),transparent),radial-gradient(35%_35%_at_92%_60%,rgba(94,234,212,0.14),transparent)]"
      />
      <img src="/sphere/fruit/strawberry.webp" alt="" className="hh-float pointer-events-none absolute left-[4%] top-20 hidden w-32 drop-shadow-2xl lg:block" />
      <img src="/sphere/fruit/mango.webp" alt="" className="hh-float pointer-events-none absolute right-[5%] top-28 hidden w-36 drop-shadow-2xl [animation-delay:-2s] lg:block" />

      <div className="relative mx-auto max-w-5xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-xs font-bold uppercase tracking-[0.18em] backdrop-blur">
          <Sparkles className="size-4 text-[#d0f471]" /> The creative finishing studio
        </p>
        <h1 className="mt-7 !text-5xl !leading-[1.02] !text-white font-black tracking-tight sm:!text-7xl lg:!text-[88px]">
          Clean Visible <span className="hh-shine">Watermarks</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base font-medium text-white/70 sm:text-xl">
          Clean a supported visible mark from an image or video you own. Preview the result before
          exporting.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <Link
            href="/image"
            className="inline-flex items-center gap-2 rounded-full bg-[#d0f471] px-8 py-4 text-base font-black text-[#0b0f0d] shadow-[0_10px_40px_rgba(208,244,113,0.35)] transition-transform hover:-translate-y-1"
          >
            <Sparkles className="size-5" /> Clean an image <ArrowRight className="size-5" />
          </Link>
          <Link
            href="/video"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-8 py-4 text-base font-black text-white backdrop-blur transition-transform hover:-translate-y-1"
          >
            <Film className="size-5" /> Clean a video
          </Link>
        </div>

        <ul className="mt-7 flex flex-wrap justify-center gap-x-7 gap-y-2 text-sm font-semibold text-white/80">
          {POINTS.map((point) => (
            <li key={point} className="flex items-center gap-1.5">
              <Check className="size-4 stroke-[3] text-[#d0f471]" /> {point}
            </li>
          ))}
        </ul>

        <figure className="mx-auto mt-14 max-w-3xl rounded-[28px] border border-white/15 bg-white/5 p-3 shadow-[0_30px_90px_rgba(0,0,0,0.6)] backdrop-blur">
          <div className="relative aspect-square overflow-hidden rounded-[20px] sm:aspect-[16/10]">
            <img
              src="/gemini-samples/sample_5_before.webp"
              alt="Sample picture with the visible Gemini sparkle watermark"
              fetchPriority="high"
              className="absolute inset-0 size-full object-cover object-bottom"
            />
            <img
              src="/gemini-samples/sample_5_after.webp"
              alt="The same sample picture after Bellix removed the sparkle"
              className="absolute inset-0 size-full object-cover object-bottom"
              style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
            />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white" style={{ left: `${split}%` }}>
              <span className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lg font-black text-[#0b0f0d] shadow-xl">
                ↔
              </span>
            </span>
            <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-[#d0f471] px-4 py-1.5 text-xs font-black text-[#0b0f0d]">After</span>
            <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-black/60 px-4 py-1.5 text-xs font-black">Before</span>
            <input
              type="range"
              min={0}
              max={100}
              value={split}
              onChange={(e) => setSplit(Number(e.target.value))}
              aria-label="Compare before and after"
              className="absolute inset-0 size-full cursor-ew-resize opacity-0"
            />
          </div>
          <figcaption className="pb-1 pt-4 text-sm font-semibold text-white/70">
            Drag across the picture to see the sparkle disappear.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
