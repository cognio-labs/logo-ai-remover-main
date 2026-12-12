"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";

export const Route = createFileRoute("/how-it-works")({ component: HowItWorksPage });

export default function HowItWorksPage() {
  return (
    <article className="mx-auto max-w-4xl px-5 py-12 sm:py-20 text-[#0b0f0d]">
      <h1 className="text-4xl sm:text-6xl font-black tracking-tight">
        How to Use Bellix Editing Tools
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed">
        Start with an original file you own or have permission to edit. Keep the original until you
        have checked the export.
      </p>
      <div className="mt-8 grid gap-4">
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">1. Choose the tool and file</h2>
          <p className="mt-2 leading-relaxed">
            Choose the cleaner for a supported visible mark. Check the tool’s listed formats before
            importing your file.
          </p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">2. Process and inspect</h2>
          <p className="mt-2 leading-relaxed">
            Compare the edited area with the source. On a photo cutout, zoom in on hair and fine
            edges. For a video, check the entire clip and listen to the sound.
          </p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">3. Export the version you need</h2>
          <p className="mt-2 leading-relaxed">
            Use PNG when you need transparency. Use the video cleaner’s MP4 export for a cleaned
            clip. Download a copy before closing the tab if you want to keep it.
          </p>
        </section>
      </div>
      <nav aria-label="Related pages" className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/tools"
          className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]"
        >
          Choose an editing tool
        </Link>
        <Link
          href="/faq"
          className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]"
        >
          Read common questions
        </Link>
        <Link
          href="/pricing"
          className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]"
        >
          See plans and credits
        </Link>
      </nav>
    </article>
  );
}
