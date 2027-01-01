"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Film, Sparkles } from "lucide-react";

const POINTS = ["Free to use", "No sign-up", "Preview before you download"];

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border-[2.5px] border-[#0b0f0d] px-6 py-4 text-base font-black text-[#0b0f0d] shadow-[5px_5px_0px_#0b0f0d] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0px_#0b0f0d]";

export function FinalCta() {
  // Share of the picture, from the left, that shows the cleaned version.
  const [split, setSplit] = useState(55);

  return (
    <section id="final-cta" aria-labelledby="final-cta-title" className="px-4 py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-10 rounded-[28px] border-[3px] border-[#0b0f0d] bg-[#ffe500] p-6 shadow-[10px_10px_0px_#0b0f0d] sm:p-10 lg:grid-cols-[1.1fr_0.9fr] lg:p-14">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border-2 border-[#0b0f0d] bg-white px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#0b0f0d]">
            <Sparkles className="size-4" /> Your turn
          </p>
          <h2
            id="final-cta-title"
            className="mt-5 text-4xl sm:text-6xl font-black leading-[1.05] tracking-tight text-[#0b0f0d]"
          >
            Lose the sparkle.
            <br />
            <span className="inline-block rounded-lg bg-[#0b0f0d] px-3 text-[#d0f471]">
              Keep the shot.
            </span>
          </h2>
          <p className="mt-5 max-w-md text-base sm:text-lg font-semibold text-[#0b0f0d]">
            Clean the visible Gemini mark from a picture, or the Gemini and Veo mark from a video.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/image" className={`${button} bg-[#d0f471]`}>
              <Sparkles className="size-5" /> Clean an image <ArrowRight className="size-5" />
            </Link>
            <Link href="/video" className={`${button} bg-white`}>
              <Film className="size-5" /> Clean a video
            </Link>
          </div>

          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-[#0b0f0d]">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-1.5">
                <Check className="size-4 stroke-[3]" /> {point}
              </li>
            ))}
          </ul>
        </div>

        <figure className="mx-auto w-full max-w-md rotate-1">
          <div className="relative aspect-square overflow-hidden rounded-2xl border-[3px] border-[#0b0f0d] bg-white shadow-[6px_6px_0px_#0b0f0d]">
            <img
              src="/gemini-samples/cta_showcase_before.webp"
              alt="Alpine lake and mountain peak at golden hour with a visible Gemini sparkle watermark in the bottom-right corner"
              width={1024}
              height={1024}
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
            <img
              src="/gemini-samples/cta_showcase_after.webp"
              alt="The same alpine lake and mountain peak after the visible corner sparkle mark is cleanly removed"
              width={1024}
              height={1024}
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
              style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white"
              style={{ left: `${split}%` }}
            />
            <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-[#d0f471] px-2 py-1 text-xs font-black text-[#0b0f0d]">
              After
            </span>
            <span className="pointer-events-none absolute right-3 top-3 rounded-md bg-white px-2 py-1 text-xs font-black text-[#0b0f0d]">
              Before
            </span>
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
          <figcaption className="mt-4 text-center text-sm font-bold text-[#0b0f0d]">
            Slide across the picture to compare.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
