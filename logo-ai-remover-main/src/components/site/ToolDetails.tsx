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

type ToolKey = keyof typeof details;

// Short factual copy for readers and AI answer engines. Every statement mirrors the limits/behaviour above.
const extras: Record<ToolKey, { title: string; whatIs: string; privacy?: string; faqs: Array<{ question: string; answer: string }> }> = {
  "background-remover": {
    title: "Bellix Background Remover",
    whatIs:
      "Bellix Background Remover is a web tool that cuts the subject out of a photo and exports it as a transparent PNG. It runs in the browser with nothing to install, accepts images up to 35 MB, and uploads the image to Bellix's processing service to do the cutout. You can try a cutout in the workspace; published plans and credits are listed on the Pricing page.",
    privacy:
      "Background removal runs on Bellix's processing service, so your image is uploaded for processing. Review the Privacy Policy before using confidential images.",
    faqs: [
      {
        question: "Which image formats and sizes does the background remover accept?",
        answer:
          "The uploader accepts images up to 35 MB. PNG, JPEG, and WebP work in modern browsers. Export PNG to keep transparency; JPEG needs a background color.",
      },
      {
        question: "Can I replace the background after removing it?",
        answer:
          "Yes. After the cutout you can keep it transparent, choose a solid color or backdrop, and refine edges with the Erase and Restore brushes before downloading.",
      },
      {
        question: "Can it remove text or objects from a photo?",
        answer:
          "Yes. The same studio includes Text Removal and Object Removal modes for cleaning captions, labels, or unwanted objects.",
      },
    ],
  },
  "gemini-image-watermark-remover": {
    title: "Bellix Image Watermark Remover",
    whatIs:
      "Bellix Image Watermark Remover cleans the visible Gemini corner sparkle mark from PNG, JPEG, and WebP images. The cleanup engine runs in your browser, keeps the original pixel dimensions, and the image workspace can be used without signing in. It does not remove invisible watermarks such as SynthID.",
    faqs: [
      {
        question: "Which watermarks can the image watermark remover clean?",
        answer:
          "It targets the visible Gemini corner sparkle mark on supported originals. It does not remove invisible watermarks such as SynthID.",
      },
      {
        question: "Which image formats are supported?",
        answer:
          "Use an original PNG, JPEG, or WebP file. You can clean one image or a batch queue and export PNG or JPEG.",
      },
      {
        question: "Does cleaning change the size of my image?",
        answer: "No. The cleanup keeps the original pixel dimensions of your image.",
      },
    ],
  },
  "gemini-video-watermark-remover": {
    title: "Bellix Video Watermark Remover",
    whatIs:
      "Bellix Video Watermark Remover cleans visible Gemini and Veo corner sparkle marks from MP4, MOV, WebM, and MKV videos up to 500 MB, then exports a re-encoded MP4. Processing can run in your browser, and some modes and formats send the file to Bellix's video worker. It does not remove invisible SynthID.",
    faqs: [
      {
        question: "Which video formats and sizes are supported?",
        answer:
          "MP4, MOV, WebM, and MKV up to 500 MB. Codec support depends on your browser or the video worker, and the output is a re-encoded MP4.",
      },
    ],
  },
  "pdf-watermark-remover": {
    title: "Bellix PDF Watermark Remover",
    whatIs:
      "Bellix PDF Watermark Remover removes separate visible watermark layers from PDF documents up to 50 MB and 25 pages. It needs the document service to be available. Marks that are flattened into the page image may not be removable.",
    faqs: [
      {
        question: "What PDF limits apply?",
        answer: "PDFs are limited to 50 MB and 25 pages, and processing requires the document service to be available.",
      },
    ],
  },
};

export function ToolDetails({ tool }: { tool: keyof typeof details }) {
  const d = details[tool];
  const url = `https://www.bellix.us${d.path}`;
  const x = extras[tool];
  const privacyText =
    x.privacy ??
    (tool === "gemini-video-watermark-remover"
      ? "The tool can process video in your browser. Some modes and formats send the file to the video worker. Download your result before leaving the tab."
      : tool === "gemini-image-watermark-remover"
        ? "The image cleanup engine runs in your browser."
        : "Review the selected workflow before using confidential media.");
  const faqs = [
    ...x.faqs,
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

        <div className="space-y-2">
          <h2 className="text-2xl font-black text-[#0b0f0d]">What is {x.title}?</h2>
          <p className="text-sm sm:text-base text-[#26302b] font-medium leading-relaxed">{x.whatIs}</p>
        </div>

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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map((faq) => (
              <div key={faq.question} className="p-4 rounded-lg border-2 border-[#0b0f0d] bg-white">
                <h3 className="text-sm font-black text-[#0b0f0d] mb-1.5">{faq.question}</h3>
                <p className="text-xs text-[#26302b] leading-relaxed font-medium">{faq.answer}</p>
              </div>
            ))}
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
