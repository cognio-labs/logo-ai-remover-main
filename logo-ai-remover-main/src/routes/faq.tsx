"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";

export const Route = createFileRoute("/faq")({ component: FaqPage });

export default function FaqPage() {
  return (
    <article className="mx-auto max-w-4xl px-5 py-12 sm:py-20 text-[#0b0f0d]">
      <h1 className="text-4xl sm:text-6xl font-black tracking-tight">Bellix Editing Questions</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed">Find the right file format, check how exports work and learn where your History is stored.</p>
      <div className="mt-8 grid gap-4">
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">How can I make a transparent PNG?</h2>
          <p className="mt-2 leading-relaxed">Open the background remover, import a PNG, JPEG or WebP up to 35 MB and review the edge of the subject. Choose a transparent background and download the PNG.</p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">What files can I use for image and video cleanup?</h2>
          <p className="mt-2 leading-relaxed">For still photos, start with an original PNG, JPEG or WebP. The video cleaner supports MP4, MOV, WebM and MKV up to 500 MB. Browser playback and processing depend on the codec.</p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">What happens if a mark is unsupported?</h2>
          <p className="mt-2 leading-relaxed">Use the original and check the preview. Resizing, cropping or recompressing a file can make a supported mark harder to detect. The cleanup tools address visible marks. Use them only on media you own or have permission to edit.</p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">Who can see my editing history?</h2>
          <p className="mt-2 leading-relaxed">History shows edits made in the current tab and clears when you reload or close it. Download files you want to keep.</p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">Where can I find prices and credits?</h2>
          <p className="mt-2 leading-relaxed">Check the Plans and Tool Credits page for any currently published paid options. The upload and export controls show what is available in your current workspace.</p>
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
        <Link href="/pricing" className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]">
          Plans and credits
        </Link>
        <Link href="/contact" className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]">
          Contact support
        </Link>
      </nav>
    </article>
  );
}
