import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function SynthIDLink({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/synthid-verification"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Check SynthID (opens in a new tab)"
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border-2 border-[#0b0f0d] bg-[#a8e6cf] text-[#0b0f0d] font-black hover:bg-[#ffe500] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${compact ? "px-2 py-1 text-[11px]" : "px-3 py-2 text-xs sm:px-4 sm:py-2 sm:text-sm shadow-[3px_3px_0px_#0b0f0d]"}`}
    >
      <ShieldCheck className={compact ? "size-3.5" : "size-4"} aria-hidden="true" />
      Check SynthID
    </Link>
  );
}
