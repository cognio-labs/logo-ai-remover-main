"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";

export const Route = createFileRoute("/features")({ component: FeaturesPage });

export default function FeaturesPage() {
  return (
    <article className="mx-auto max-w-4xl px-5 py-12 sm:py-20 text-[#0b0f0d]">
      <h1 className="text-4xl sm:text-6xl font-black tracking-tight">Compare Bellix Editing Tools</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed">Choose by the file you have and the result you need.</p>
      <div className="mt-8 grid gap-4">
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">Image background removal</h2>
          <p className="mt-2 leading-relaxed">Isolate a subject, review hair and other fine edges, and export a transparent PNG. Choose a solid background if you need a JPEG.</p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">Image watermark cleanup</h2>
          <p className="mt-2 leading-relaxed">Preview the original and edited corner before exporting. Browser decoding and the mark in the source image affect the result.</p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">Video watermark cleanup</h2>
          <p className="mt-2 leading-relaxed">Compare the original and processed videos side by side, inspect the marked area with the lens, and export an MP4. Crop mode changes the framing.</p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">PDF watermark cleanup</h2>
          <p className="mt-2 leading-relaxed">Inspect the PDF first. A separate watermark layer is handled differently from a mark flattened into a scanned or raster page.</p>
        </section>
      </div>
      <nav aria-label="Related pages" className="mt-8 flex flex-wrap gap-3">
        <Link href="/background-remover" className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]">
          Background remover
        </Link>
        <Link href="/image" className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]">
          Image cleaner
        </Link>
        <Link href="/video" className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]">
          Video cleaner
        </Link>
        <Link href="/pdf-watermark-remover" className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]">
          PDF cleaner
        </Link>
      </nav>
    </article>
  );
}
