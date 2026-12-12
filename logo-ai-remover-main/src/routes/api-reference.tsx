"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";

export const Route = createFileRoute("/api-reference")({ component: ApiReferencePage });

export default function ApiReferencePage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-4xl font-black">Bellix API Information</h1>
      <p className="my-4">
        Contact Bellix to discuss server-side integration and availability. The public editing tools
        are available in the browser.
      </p>
      <Link href="/contact" className="font-bold underline">
        Contact Bellix
      </Link>
    </section>
  );
}
