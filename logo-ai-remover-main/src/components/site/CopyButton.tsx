"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
      className="px-3 py-1.5 rounded-lg border-2 border-[#0b0f0d] bg-[#d0f471] hover:bg-[#ffe500] text-xs font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] cursor-pointer"
    >
      {copied ? "Copied!" : label}
    </button>
  );
}
