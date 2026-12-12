"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";

export const Route = createFileRoute("/about")({ component: AboutPage });

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-4xl px-5 py-12 sm:py-20 text-[#0b0f0d]">
      <h1 className="text-4xl sm:text-6xl font-black tracking-tight">About Bellix</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed">
        Bellix builds browser-based tools for everyday image, video and document edits. Choose a
        tool, check the supported files and review the result before exporting.
      </p>
      <div className="mt-8 grid gap-4">
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">What you can do</h2>
          <p className="mt-2 leading-relaxed">
            Make transparent product, portrait and pet cutouts, or clean supported visible marks
            from media you own or have permission to edit.
          </p>
        </section>
        <section className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 sm:p-6 shadow-[3px_3px_0_#0b0f0d]">
          <h2 className="text-xl font-black">Get help</h2>
          <p className="mt-2 leading-relaxed">
            Tell us which tool you used, your browser and file format, and the error you saw. Keep
            private source files out of the initial message.
          </p>
        </section>
      </div>
      <nav aria-label="Related pages" className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/tools"
          className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]"
        >
          Browse editing tools
        </Link>
        <Link
          href="/contact"
          className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-2 font-bold hover:bg-[#ffe500]"
        >
          Contact Bellix support
        </Link>
      </nav>
    </article>
  );
}
