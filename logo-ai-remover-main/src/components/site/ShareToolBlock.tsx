"use client";

import { useState } from "react";
import { siteUrl } from "@/lib/seo";

interface ShareToolBlockProps {
  /** Public path of the tool page, e.g. "/background-remover". Only the tool URL is shared, never user images. */
  path: string;
  /** Short share text, e.g. "Remove image backgrounds in the browser with Bellix". */
  text: string;
}

const btn =
  "px-3 py-1.5 rounded-lg border-2 border-[#0b0f0d] bg-white hover:bg-[#ffe500] text-xs font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] cursor-pointer";

export function ShareToolBlock({ path, text }: ShareToolBlockProps) {
  const [copied, setCopied] = useState(false);
  const url = `${siteUrl}${path}`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto mt-5 flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#0b0f0d] bg-[#f7f5ee] px-4 py-3">
      <span className="text-xs sm:text-sm font-black text-[#0b0f0d] mr-1">Share this tool</span>
      <button type="button" onClick={copyLink} className={btn}>
        {copied ? "Link copied!" : "Copy link"}
      </button>
      <a
        className={btn}
        target="_blank"
        rel="noopener noreferrer"
        href={`https://twitter.com/intent/tweet?url=${u}&text=${t}`}
      >
        X
      </a>
      <a
        className={btn}
        target="_blank"
        rel="noopener noreferrer"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${u}`}
      >
        LinkedIn
      </a>
      <a
        className={btn}
        target="_blank"
        rel="noopener noreferrer"
        href={`https://www.reddit.com/submit?url=${u}&title=${t}`}
      >
        Reddit
      </a>
    </div>
  );
}
