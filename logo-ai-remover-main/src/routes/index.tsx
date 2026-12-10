"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, ArrowDownRight, Check, ShieldCheck, Sparkles } from "lucide-react";

// Brand Star Mark
function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 34 34" fill="none">
        <path
          d="M17 2.8 21.25 12.75 31.2 17l-9.95 4.25L17 31.2l-4.25-9.95L2.8 17l9.95-4.25L17 2.8Z"
          fill="currentColor"
        />
        <circle cx="17" cy="17" r="3.1" fill="#10221e" />
      </svg>
    </span>
  );
}

// 1. HERO SECTION
function HeroSection() {
  return (
    <section className="hero" id="top">
      <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
      <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
      <div className="hero-inner">
        <div className="hero-copy">
          <p className="eyebrow eyebrow-light">
            <span className="eyebrow-pip" /> THE CREATIVE FINISHING STUDIO
          </p>
          <h1>
            Remove Backgrounds &amp;{" "}
            <em className="not-italic font-black">
              Clean Watermarks
            </em>
          </h1>
          <p className="hero-description">
            Make a transparent photo cutout or clean a supported visible mark from an image or video you own. Preview the result before exporting.
          </p>
          <div className="hero-actions">
            <Link className="button button-lime cursor-pointer font-bold" href="/#tools">
              Choose a Tool <ArrowRight size={15} />
            </Link>
            <Link className="button button-outline-light cursor-pointer font-medium" href="/tools">
              <span className="text-[#0b0f0d] text-xs font-black">▶</span> All Tools
            </Link>
          </div>
          <div className="hero-assurances" aria-label="Editing workflow">
            <span>
              <Check size={14} /> Start with an original file
            </span>
            <span>
              <ShieldCheck size={14} /> Review results before use
            </span>
            <span>
              <Sparkles size={14} /> Tool-specific formats and limits
            </span>
          </div>
        </div>
        <div className="hero-art-wrap">
          <div className="hero-art">
            <img
              src="/hero-trusted-studio.webp" fetchPriority="high" decoding="async"
              alt="Bellix editor showing a photo with its background removed and a transparent cutout preview"
            />
            <div className="hero-art-topline">
              <span>
                <span className="live-dot" /> BELLIX EDITING TOOLS
              </span>
            </div>
            <div className="hero-art-caption">
              <div>
                <h2>Preview before you export</h2>
              </div>
              <span className="image-arrow" aria-hidden="true">
                <ArrowUpRight size={20} />
              </span>
            </div>
            <div className="hero-image-grain" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="hero-bottomline">
        <span>MAKE EVERY DETAIL FEEL INTENTIONAL</span>
        <Link href="/tools">
          Explore editing tools <ArrowDownRight size={15} />
        </Link>
      </div>
    </section>
  );
}

const toolGuides = [
  {
    id: "background-remover",
    title: "Remove an image background",
    description: "Isolate a product, person or object for listings, graphics and layouts.",
    image: "/tool-guides/background.webp",
    alt: "Amber perfume bottle shown in a forest-green set and isolated on a pale background",
    steps: ["Upload a PNG, JPG or WebP.", "Preview the cutout and refine the edges.", "Download a transparent PNG."],
    action: "Open Background Remover",
  },
  {
    id: "image",
    title: "Clean a visible image mark",
    description: "Clean a supported corner mark from an image you own or have permission to edit.",
    image: "/tool-guides/image.webp",
    alt: "An ivory villa among olive trees in a split-view image",
    steps: ["Upload the original image.", "Run cleanup and inspect the corner.", "Download the processed image."],
    action: "Open Image Cleaner",
  },
  {
    id: "video",
    title: "Clean a visible video mark",
    description: "Remove a supported visible sparkle and compare both videos at the same playback position.",
    image: "/tool-guides/video.webp",
    alt: "Cinematic comparison stills of a blue car driving through a pine forest",
    steps: ["Upload the original video.", "Review the original and processed sides in the player.", "Download the processed MP4."],
    action: "Open Video Cleaner",
  },
];

function HomeToolGuides() {
  return (
    <section className="home-tool-guides" id="tools" aria-labelledby="home-tool-guides-title">
      <div className="home-tool-guides-inner">
        <h2 id="home-tool-guides-title">Choose your editing tool</h2>
        {toolGuides.map(({ id, title, description, image, alt, steps, action }) => (
          <section key={id} aria-labelledby={id + "-guide"} className="home-tool-guide">
            <div className="home-tool-guide-image">
              <img src={image} alt={alt} width={960} height={600} loading="lazy" decoding="async" />
            </div>
            <div className="home-tool-guide-copy">
              <h3 id={id + "-guide"}>{title}</h3>
              <p>{description}</p>
              <ol>
                {steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
              <Link className="home-tool-guide-link" href={`/${id}`}>
                {action} <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

function HomeSeoContent() {
  return (
    <section className="home-seo-content" id="about-bellix" aria-labelledby="home-seo-title">
      <div className="home-seo-inner">
        <h2 id="home-seo-title">Remove Backgrounds &amp; Clean Watermarks Online with Bellix</h2>
        <h3>What is Bellix?</h3>
        <p>
          Bellix is a web-based editing suite with four tools: a background remover that exports transparent PNGs, an image watermark remover for visible corner sparkle marks, a video watermark remover for Gemini and Veo clips, and a PDF watermark layer remover. It runs in the browser with nothing to install. Each tool lists its supported formats and limits, and published plans and credits are on the Pricing page. Bellix removes visible marks only, not invisible watermarks such as SynthID.
        </p>
        <p>
          Bellix is a free online editing studio that helps you remove backgrounds and clean watermarks from photos, videos and PDF files without installing any software. Whether you are preparing product photos for a store, creating a transparent PNG logo, or tidying up an AI-generated image, every tool runs directly in your browser on desktop and mobile.
        </p>
        <h3>Background remover and transparent PNG maker</h3>
        <p>
          Upload a JPG, PNG or WebP photo and the background remover cuts out the subject automatically. You can download a transparent PNG cutout, swap in a clean studio backdrop, and refine hair, fur or fine edges with the Erase and Restore brushes. The same studio also removes unwanted text and objects from a photo, so product shots, portraits and social media graphics look clean and professional.
        </p>
        <h3>AI watermark remover for images and videos</h3>
        <p>
          Bellix cleans the visible corner watermark and sparkle marks left on AI-generated images and on Gemini and Veo videos. The image cleaner works locally in your browser, keeps the original dimensions and supports batch queues. The video watermark remover accepts MP4, MOV, WebM and MKV clips up to 500 MB and gives you Restore and Crop modes, plus a side-by-side player to compare the result before you export.
        </p>
        <h3>PDF watermark remover</h3>
        <p>
          Some PDF files carry a separate watermark layer on top of the page content. Bellix can strip compatible watermark layers from PDF documents up to 50 MB and 25 pages, leaving the text and images of your document untouched. Preview the cleaned file first, then download it when you are happy with the result.
        </p>
        <h3>Why creators choose Bellix</h3>
        <ul>
          <li>No software to install: open a tool, add your file and preview the edit online.</li>
          <li>Fast results: most images are ready in seconds, and cleaning runs privately in your browser where possible.</li>
          <li>Clear limits: every tool shows its supported file types and size limits before you start.</li>
          <li>Honest scope: Bellix removes visible watermarks and marks only. It does not remove invisible provenance data such as SynthID, and you should only edit files you own or have permission to change.</li>
        </ul>
        <p>
          Ready to start? Pick a tool above, upload your photo, video or PDF, and remove the background or clean the watermark in a few clicks. Read the{" "}
          <a href="https://developers.google.com/search/docs/fundamentals/seo-starter-guide" target="_blank" rel="noopener noreferrer">Google SEO starter guide</a>{" "}
          to learn how clean, well-described images help your pages get found.
        </p>
      </div>
    </section>
  );
}

function FinalCTASection() {
  return (
    <section className="final-cta" id="final-cta">
      <div className="cta-orbit cta-orbit-one" aria-hidden="true" />
      <div className="cta-orbit cta-orbit-two" aria-hidden="true" />
      <div className="final-cta-inner section-wrap">
        <div className="cta-side-label">
          <span className="eyebrow eyebrow-light">YOUR NEXT GREAT FRAME STARTS HERE</span>
          <span className="cta-vertical-text">BELLIX CREATIVE STUDIO / 2026</span>
        </div>
        <div className="cta-copy">
          <h2>
            Make something<br />
            <em>worth a second look.</em>
          </h2>
          <p>Choose the tool that fits your file and preview the edit.</p>
          <Link className="button button-lime" href="/#tools">
            Find your tool <ArrowUpRight size={17} />
          </Link>
          <span className="cta-reassurance">
            <Check size={14} /> Choose a tool to see its supported files and requirements.
          </span>
        </div>
        <div className="cta-stamp" aria-hidden="true">
          <BrandMark />
          <span>
            MAKE<br />
            A LITTLE<br />
            <em>MAGIC</em>
          </span>
          <ArrowDownRight size={17} />
        </div>
      </div>
    </section>
  );
}

// ROOT HOME PAGE COMPONENT
export default function HomePage() {
  return (
    <div className="home-page">
      <HeroSection />
      <HomeToolGuides />
      <HomeSeoContent />
      <FinalCTASection />
    </div>
  );
}
