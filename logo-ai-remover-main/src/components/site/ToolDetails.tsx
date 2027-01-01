import Link from "next/link";
import {
  BadgeCheck,
  Eye,
  FileCheck2,
  Gift,
  Info,
  Mail,
  MonitorSmartphone,
  Ruler,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { serializeJsonLd } from "@/lib/seo";

const details = {
  "gemini-image-watermark-remover": {
    path: "/image",
    name: "Gemini image watermark cleanup",
    navName: "Image watermark cleaner",
  },
  "gemini-video-watermark-remover": {
    path: "/video",
    name: "Gemini and Veo video cleanup",
    navName: "Video watermark cleaner",
  },
};

type ToolKey = keyof typeof details;
type Card = [LucideIcon, string, string];

const shared: Card[] = [
  [Gift, "Free to use", "No price, no plan and no checkout."],
  [BadgeCheck, "Independent service", "Bellix is not affiliated with or endorsed by Google."],
  [Mail, "Real support", "Ask us anything through the contact form."],
  [Info, "Honest limit", "Visible marks only. Invisible SynthID is not removed."],
];

const trust: Record<ToolKey, Card[]> = {
  "gemini-image-watermark-remover": [
    [MonitorSmartphone, "Browser first", "Gemini (Nano Banana) images are cleaned on your device. A Bellix server is used only if that fails."],
    [Ruler, "Same size out", "Your image keeps its original pixel dimensions."],
    [Eye, "Check before you save", "Compare the result with your original, then download."],
    [FileCheck2, "Common formats", "PNG, JPEG and WebP in. PNG, JPEG, WebP or Compressed PNG out."],
    ...shared,
  ],
  "gemini-video-watermark-remover": [
    [MonitorSmartphone, "Where it runs", "In your browser. Some modes and formats use Bellix's video worker."],
    [ShieldCheck, "Original untouched", "You get a new MP4. Your own file is not changed."],
    [Eye, "Check before you save", "Watch the whole clip, including motion and audio."],
    [FileCheck2, "Common formats", "MP4, MOV, WebM and MKV up to 500 MB."],
    ...shared,
  ],
};

const colors = ["bg-[#d0f471]", "bg-[#ffe500]", "bg-[#a8e6cf]", "bg-[#bae6fd]"];

export function ToolDetails({ tool }: { tool: ToolKey }) {
  const d = details[tool];
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.bellix.us/" },
      { "@type": "ListItem", position: 2, name: d.name, item: `https://www.bellix.us${d.path}` },
    ],
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="tool-trust-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      <div className="text-center">
        <p className="inline-block rounded-full border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#0b0f0d]">
          Why trust Bellix
        </p>
        <h2 id="tool-trust-title" className="mt-4 text-3xl font-black tracking-tight text-[#0b0f0d] sm:text-5xl">
          Clear about your file, and our limits
        </h2>
      </div>

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {trust[tool].map(([Icon, title, text], i) => (
          <li
            key={title}
            className="rounded-2xl border-[2.5px] border-[#0b0f0d] bg-white p-5 shadow-[5px_5px_0px_#0b0f0d]"
          >
            <span
              className={`flex size-12 items-center justify-center rounded-xl border-2 border-[#0b0f0d] ${colors[i % colors.length]}`}
            >
              <Icon className="size-6 text-[#0b0f0d]" />
            </span>
            <p className="mt-4 text-lg font-black leading-tight text-[#0b0f0d]">{title}</p>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-zinc-600">{text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {Object.entries(details)
          .filter(([key]) => key !== tool)
          .map(([key, value]) => (
            <Link
              key={key}
              href={value.path}
              className="rounded-full border-2 border-[#0b0f0d] bg-[#d0f471] px-6 py-3 text-sm font-black text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d]"
            >
              {value.navName} →
            </Link>
          ))}
        <Link
          href="/privacy-policy"
          className="rounded-full border-2 border-[#0b0f0d] bg-white px-6 py-3 text-sm font-black text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d]"
        >
          Read the privacy policy
        </Link>
      </div>
    </section>
  );
}
