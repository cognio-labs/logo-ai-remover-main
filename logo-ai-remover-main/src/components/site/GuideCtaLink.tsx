"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { sendDataFastGoal } from "@/lib/attribution";

// Counts guide-to-tool clicks. Only the two paths are sent, never file data.
export function GuideCtaLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="underline font-semibold"
      onClick={() =>
        sendDataFastGoal("guide_to_tool_clicked", { tool: href, guide: window.location.pathname })
      }
    >
      {children}
    </Link>
  );
}
