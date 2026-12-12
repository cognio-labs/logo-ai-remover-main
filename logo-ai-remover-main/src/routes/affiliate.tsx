"use client";

import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";

export const Route = createFileRoute("/affiliate")({ component: AffiliatePage });

export default function AffiliatePage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-4xl font-black">Bellix Partnerships</h1>
      <p className="my-4">
        Contact Bellix with your publication, audience and proposed demo or editorial collaboration.
      </p>
      <Link href="/contact" className="font-bold underline">
        Contact Bellix
      </Link>
    </section>
  );
}
