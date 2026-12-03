import Link from "next/link";
import { buildFaqSchema, serializeJsonLd } from "@/lib/seo";

const details = {
  "background-remover": {
    path: "/background-remover",
    guidePath: "/transparent-background-maker",
    guideName: "Transparent Background Maker Guide",
    cost: "Use the workspace to try a cutout. See Plans and Tool Credits for published account options.",
    name: "Image background removal",
    navName: "Image background remover",
    limits:
      "The uploader enforces a 35 MB image limit. Use PNG, JPEG, or WebP for broad browser compatibility. Export PNG to retain transparency; JPEG needs a background.",
    use: "Product photos, portraits, text/object cleanup, and design cutouts",
    caution: "Hair, glass, shadows, and low-contrast edges may need manual review.",
  },
  "gemini-image-watermark-remover": {
    path: "/image",
    guidePath: "/gemini-image-watermark-remover",
    guideName: "Gemini Image Watermark Guide",
    cost: "The current image cleanup workspace can be used without signing in.",
    name: "Gemini image watermark cleanup",
    navName: "Image watermark cleaner",
    limits:
      "Use an original PNG, JPEG, or WebP. Other still formats depend on browser decoding and available memory. Export PNG or JPEG.",
    use: "Cleaning a supported visible corner mark from your own original Gemini export or one you have permission to edit",
    caution:
      "Resizing, cropping, or recompressing the source can prevent a reliable match. This does not remove invisible SynthID.",
  },
  "gemini-video-watermark-remover": {
    path: "/video",
    guidePath: "/gemini-video-watermark-remover",
    guideName: "Gemini Video Watermark Guide",
    cost: "Check the workspace for processing availability and the Plans and Tool Credits page for published plans.",
    name: "Gemini and Veo video cleanup",
    navName: "Video watermark cleaner",
    limits:
      "Start with MP4, MOV, WebM or MKV up to 500 MB. Codec support depends on your browser or the video worker. The output is a re-encoded MP4.",
    use: "Cleaning supported visible sparkle marks from original Gemini or Veo exports you own or have permission to edit",
    caution:
      "Review the entire clip, including motion and audio. Re-encoding can change pixels outside the mark. This does not remove invisible SynthID.",
  },
  "pdf-watermark-remover": {
    path: "/pdf-watermark-remover",
    guidePath: "/ai-watermark-remover",
    guideName: "AI Watermark Remover Hub",
    cost: "Check workspace availability before editing and see Plans and Tool Credits for published options.",
    name: "PDF watermark cleanup",
    navName: "PDF watermark cleaner",
    limits:
      "The document studio limits PDFs to 50 MB and 25 pages. PDF processing requires the document service to be available.",
    use: "Removing supported watermark layers from documents you own or are permitted to edit",
    caution:
      "Flattened or scanned marks may be part of the page image. Review text, layout, and every output page.",
  },
};

export function ToolDetails({ tool }: { tool: keyof typeof details }) {
  const d = details[tool];
  const url = `https://www.bellix.us${d.path}`;
  const privacyText =
    tool === "gemini-video-watermark-remover"
      ? "The tool can process video in your browser. Some modes and formats send the file to the video worker. Download your result before leaving the tab."
      : tool === "gemini-image-watermark-remover"
        ? "The image cleanup engine runs in your browser."
        : "Review the selected workflow before using confidential media.";
  const faqs = [
    {
      question: "Will every file produce a usable result?",
      answer:
        "No. Source quality, unsupported marks, browser resources, and service availability can affect processing. Keep your original.",
    },
    {
      question: "What does it cost?",
      answer: `${d.cost} See https://www.bellix.us/pricing for Plans and Tool Credits.`,
    },
    {
      question: "How is my file handled?",
      answer: privacyText,
    },
  ];
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: d.name,
        url,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Any (Web Browser)",
        browserRequirements: "Requires modern HTML5 web browser",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        description: d.limits,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://www.bellix.us/" },
          { "@type": "ListItem", position: 2, name: "Tools", item: "https://www.bellix.us/tools" },
          { "@type": "ListItem", position: 3, name: d.name, item: url },
        ],
      },
      buildFaqSchema(faqs),
    ],
  };
  return (
    <section
      className="mx-auto max-w-5xl px-4 sm:px-6 py-12"
      aria-label={`${d.name} usage guide`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <div className="rounded-xl border-[2.5px] border-[#0b0f0d] bg-white p-6 sm:p-10 shadow-[6px_6px_0px_#0b0f0d] space-y-6 text-[#0b0f0d]">
        <nav aria-label="Breadcrumb" className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] text-xs font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]">
          <Link href="/" className="underline">Home</Link>
          <span>/</span>
          <Link href="/tools" className="underline">Tools</Link>
          <span>/</span>
          <span>{d.name}</span>
        </nav>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-lg border-2 border-[#0b0f0d] bg-[#f7f5ee] space-y-2">
            <h2 className="text-lg font-black text-[#0b0f0d]">Supported files and requirements</h2>
            <p className="text-sm text-[#26302b] font-medium leading-relaxed">{d.limits}</p>
          </div>

          <div className="p-5 rounded-lg border-2 border-[#0b0f0d] bg-[#f7f5ee] space-y-2">
            <h2 className="text-lg font-black text-[#0b0f0d]">How to use this tool</h2>
            <ol className="list-decimal pl-5 space-y-1 text-sm text-[#26302b] font-medium">
              <li>Select an original supported file in the tool above.</li>
              <li>Run processing and wait for the preview or an error message.</li>
              <li>Compare the result with your source, then download when ready.</li>
            </ol>
          </div>

          <div className="p-5 rounded-lg border-2 border-[#0b0f0d] bg-[#a8e6cf] space-y-2">
            <h2 className="text-lg font-black text-[#0b0f0d]">When to use it</h2>
            <p className="text-sm text-[#0b0f0d] font-semibold">{d.use}.</p>
          </div>

          <div className="p-5 rounded-lg border-2 border-[#0b0f0d] bg-[#ffe500] space-y-2">
            <h2 className="text-lg font-black text-[#0b0f0d]">What to check before downloading</h2>
            <p className="text-sm text-[#0b0f0d] font-semibold">{d.caution}</p>
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t-2 border-[#0b0f0d]">
          <h2 className="text-2xl font-black text-[#0b0f0d]">Common questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg border-2 border-[#0b0f0d] bg-white">
              <h3 className="text-sm font-black text-[#0b0f0d] mb-1.5">Will every file produce a usable result?</h3>
              <p className="text-xs text-[#26302b] leading-relaxed font-medium">
                No. Source quality, unsupported marks, browser resources, and service availability can affect processing. Keep your original.
              </p>
            </div>
            <div className="p-4 rounded-lg border-2 border-[#0b0f0d] bg-white">
              <h3 className="text-sm font-black text-[#0b0f0d] mb-1.5">What does it cost?</h3>
              <p className="text-xs text-[#26302b] leading-relaxed font-medium">
                {d.cost} <Link href="/pricing" className="underline">Plans and credits</Link>.
              </p>
            </div>
            <div className="p-4 rounded-lg border-2 border-[#0b0f0d] bg-white">
              <h3 className="text-sm font-black text-[#0b0f0d] mb-1.5">How is my file handled?</h3>
              <p className="text-xs text-[#26302b] leading-relaxed font-medium">
                {tool === "gemini-video-watermark-remover"
                  ? "The tool can process video in your browser. Some modes and formats send the file to the video worker. Download your result before leaving the tab."
                  : tool === "gemini-image-watermark-remover"
                    ? "The image cleanup engine runs in your browser."
                    : "Review the selected workflow before using confidential media."}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t-2 border-[#0b0f0d]">
          <h2 className="text-lg font-black text-[#0b0f0d] mb-3">Related tools &amp; guides</h2>
          <ul className="flex flex-wrap gap-3">
            <li>
              <Link
                href={d.guidePath}
                className="inline-flex items-center px-4 py-2 rounded-md border-2 border-[#0b0f0d] bg-[#ffe500] hover:bg-[#d0f471] text-xs font-black text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] transition-all"
              >
                {d.guideName} →
              </Link>
            </li>
            {Object.entries(details)
              .filter(([key]) => key !== tool)
              .map(([key, value]) => (
                <li key={key}>
                  <Link
                    href={value.path}
                    className="inline-flex items-center px-4 py-2 rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] hover:bg-[#ffe500] text-xs font-black text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d] transition-all"
                  >
                    {value.navName} →
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
