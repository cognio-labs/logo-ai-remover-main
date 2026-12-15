import Link from "next/link";
import { buildFaqSchema, serializeJsonLd } from "@/lib/seo";

const details = {
  "gemini-image-watermark-remover": {
    path: "/image",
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
    cost: "Check the workspace for processing availability and the Plans and Tool Credits page for published plans.",
    name: "Gemini and Veo video cleanup",
    navName: "Video watermark cleaner",
    limits:
      "Start with MP4, MOV, WebM or MKV up to 500 MB. Codec support depends on your browser or the video worker. The output is a re-encoded MP4.",
    use: "Cleaning supported visible sparkle marks from original Gemini or Veo exports you own or have permission to edit",
    caution:
      "Review the entire clip, including motion and audio. Re-encoding can change pixels outside the mark. This does not remove invisible SynthID.",
  },
};

type ToolKey = keyof typeof details;

// Short factual copy for readers and AI answer engines. Every statement mirrors the limits/behaviour above.
const extras: Record<
  ToolKey,
  {
    title: string;
    whatIs: string;
    privacy?: string;
    faqs: Array<{ question: string; answer: string }>;
  }
> = {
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
      {
        question: "How do I remove the Gemini watermark from an image?",
        answer:
          "Open the Bellix image tool, add a PNG, JPEG or WebP you created or have permission to edit, check that the box sits on the sparkle in the corner, run the cleanup, compare the preview with your original, then export PNG or JPEG.",
      },
      {
        question: "What is the Gemini sparkle watermark?",
        answer:
          "It is the small four-point star that Gemini places in a corner of images it generates. Bellix cleans that visible mark only.",
      },
      {
        question: "Can I remove the Gemini logo from a photo?",
        answer:
          "Bellix is built for the visible Gemini sparkle in the corner of a supported image. It is not a general tool for removing other logos, text or stock-photo watermarks.",
      },
      {
        question: "Can I remove the Gemini sparkle watermark without cropping?",
        answer:
          "Yes. The cleanup repaints the marked patch from the surrounding pixels and keeps the original pixel dimensions, so nothing is cropped.",
      },
      {
        question: "Does removing the watermark affect image quality?",
        answer:
          "The cleanup changes the pixels around the mark and leaves the rest of the picture as it was. In one test on a 1024 by 1024 PNG, 1,818 pixels changed, all inside a 50 by 50 box. Textured or busy corners can show a visible patch, so compare the result before you download. A JPEG export is re-compressed; PNG is not.",
      },
      {
        question: "Does Bellix support PNG, JPG and JPEG images?",
        answer:
          "Yes. PNG, JPEG (JPG) and WebP images are supported, and you can export PNG or JPEG.",
      },
      {
        question: "Do I need to install software to clean a Gemini image?",
        answer: "No. The image tool runs in your web browser.",
      },
      {
        question: "Can I use Bellix on my phone?",
        answer:
          "You can open the tool in a mobile browser. How fast it runs depends on your phone, browser and image size.",
      },
      {
        question: "Can I preview the image before downloading?",
        answer:
          "Yes. The tool shows the cleaned result next to the original so you can check the corner before you export.",
      },
      {
        question: "Is it safe to upload images to Bellix?",
        answer:
          "The image cleanup engine runs in your browser, and in our check of the image tool the file was not sent to a server for cleanup. Read the privacy policy for how the rest of the site handles data.",
      },
      {
        question: "What is the best Gemini watermark remover?",
        answer:
          "No tool is best for every image. Bellix cleans the visible Gemini sparkle and tells you when it finds nothing to clean. Try your own file and compare the result with the original.",
      },
      {
        question: "Is Bellix affiliated with Google or Gemini?",
        answer:
          "No. Bellix is an independent service and is not affiliated with or endorsed by Google.",
      },
      {
        question: "Can Bellix remove invisible SynthID marks?",
        answer:
          "No. Bellix cleans the visible sparkle overlay only. Invisible provenance marks such as SynthID are not removed or altered.",
      },
      {
        question: "Can I remove the Gemini sparkle watermark online?",
        answer:
          "Yes. The Bellix image tool runs online in your web browser, so there is nothing to install. It cleans the visible Gemini sparkle in the corner of a supported PNG, JPEG or WebP image.",
      },
      {
        question: "Is there a free Gemini image watermark remover?",
        answer:
          "The Bellix image workspace can be used without signing in. For plans and tool credits, see the pricing page.",
      },
      {
        question: "How do I clean a Gemini-generated image?",
        answer:
          "Add the original image you downloaded from Gemini, check that the box sits on the sparkle in the corner, run the cleanup, compare the preview with your original and export PNG or JPEG. Use the original file: resizing, cropping or recompressing it first can stop the mark from matching.",
      },
      {
        question: "How can I remove a visible Gemini logo from a downloaded image?",
        answer:
          "Use the file exactly as you downloaded it, add it to the image tool, clean the corner and compare the result. A screenshot or a resized copy of the image may not match the sparkle pattern, so results can be worse.",
      },
      {
        question: "Can I remove the Gemini sparkle icon from a picture?",
        answer:
          "Yes, if it is the visible Gemini sparkle in the corner of a supported image. Bellix is not a general tool for removing other icons, logos or text.",
      },
      {
        question: "How does a Gemini image watermark remover work?",
        answer:
          "Bellix finds the visible sparkle in the corner and rebuilds the covered pixels from the area around it, leaving the rest of the picture as it was. You can adjust the box size and its distance from the corner, then compare the result with your original before you export.",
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
      {
        question: "How can I remove a Gemini watermark from a video?",
        answer:
          "Open the Bellix video tool, add a supported video you own or have permission to edit, process it, review the result and download the cleaned MP4 if you are happy with it.",
      },
      {
        question: "How do I remove the Veo watermark online?",
        answer:
          "Use the same video tool. It targets the visible Gemini and Veo sparkle mark on supported clips. Results depend on the source video and the mark pattern.",
      },
      {
        question: "Can Bellix clean Veo-generated videos?",
        answer:
          "Bellix supports cleanup of certain visible Gemini and Veo sparkle marks. We tested a Veo clip: 8 seconds, 720 by 1280, 192 frames. Other clips can behave differently.",
      },
      {
        question: "Does Bellix support MP4 videos?",
        answer:
          "Yes. MP4 is a supported format, along with MOV, WebM and MKV, up to 500 MB per file.",
      },
      {
        question: "Can I remove the watermark without cropping my video?",
        answer:
          "The cleanup repaints the marked area and keeps the full frame, so the picture is not cropped. In our test the output had the same size and frame count as the input. Inspect the result before downloading.",
      },
      {
        question: "Will my original audio be preserved?",
        answer:
          "In our test on one 8-second clip, the AAC audio track was kept at the same length. Results can depend on the source file and processing path, so play the exported video and check the audio and sync.",
      },
      {
        question: "Does the original video stay unchanged?",
        answer:
          "Bellix exports a new MP4 and does not modify your original file. Keep your original anyway.",
      },
      {
        question: "How long does video watermark removal take?",
        answer:
          "It depends on the clip length, resolution and your device. Short clips are quicker than long ones, and a phone is usually slower than a desktop.",
      },
      {
        question: "Can I use Bellix on my phone?",
        answer:
          "You can open the tool in a mobile browser. Processing speed depends on your device, browser and the video size.",
      },
      {
        question: "Can I preview the video before downloading?",
        answer:
          "Yes. The tool shows the result next to the original so you can check the corner before you download.",
      },
      {
        question: "Is every video cleaned perfectly?",
        answer:
          "No. Results vary with video quality, how the watermark looks, motion and processing conditions. Always compare the original and the cleaned video.",
      },
      {
        question: "Can Bellix remove invisible SynthID?",
        answer:
          "No. Bellix targets the supported visible watermark overlay only and does not remove invisible SynthID provenance marks.",
      },
      {
        question: "Is Bellix affiliated with Google?",
        answer:
          "No. Bellix is an independent service and is not affiliated with or endorsed by Google.",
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
          { "@type": "ListItem", position: 2, name: d.name, item: url },
        ],
      },
      buildFaqSchema(faqs),
    ],
  };
  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 py-12" aria-label={`${d.name} usage guide`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <div className="rounded-xl border-[2.5px] border-[#0b0f0d] bg-white p-6 sm:p-10 shadow-[6px_6px_0px_#0b0f0d] space-y-6 text-[#0b0f0d]">
        <nav
          aria-label="Breadcrumb"
          className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#ffe500] border-2 border-[#0b0f0d] text-xs font-black text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d]"
        >
          <Link href="/" className="underline">
            Home
          </Link>
          <span>/</span>
          <span>{d.name}</span>
        </nav>

        <div className="space-y-2">
          <h2 className="text-2xl font-black text-[#0b0f0d]">What is {x.title}?</h2>
          <p className="text-sm sm:text-base text-[#26302b] font-medium leading-relaxed">
            {x.whatIs}
          </p>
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
          <h2 className="text-lg font-black text-[#0b0f0d] mb-3">Related tool</h2>
          <ul className="flex flex-wrap gap-3">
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
