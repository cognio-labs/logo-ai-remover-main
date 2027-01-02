"use client";

import { FinalCta } from "@/components/site/FinalCta";
import { HeroTrust } from "@/components/site/HeroTrust";
import { HomeDrop } from "@/components/site/HomeDrop";
import { HomeAbout } from "@/components/site/HomeAbout";
import { HomeShowcaseVideo } from "@/components/site/HomeShowcaseVideo";
import { HomeSphere } from "@/components/site/HomeSphere";
import { TrustMarquee } from "@/components/site/TrustMarquee";
import { GUIDES } from "@/lib/guides";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Film,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

// 1. HERO SECTION
function HeroSection() {
  return (
    <section className="hero px-home-hero" id="top">
      <div className="hero-inner">
        <div className="hero-copy">
          <p className="eyebrow eyebrow-light">
            <span className="eyebrow-pip" /> FREE · NO SIGN-UP · IN YOUR BROWSER
          </p>
          <h1>
            Free Gemini Image &amp; Video{" "}
            <em className="not-italic font-black">Watermark</em> Remover
          </h1>
          <p className="hero-description">
            Clean the visible Gemini sparkle or Veo mark from a file you own, compare before and
            after, then download at the original size. Bellix is independent of Google and does not
            remove invisible SynthID.
          </p>
          <HomeDrop />
          <div className="hero-actions">
            <Link className="button button-lime cursor-pointer font-bold" href="/image">
              <Sparkles size={16} /> Clean an image <ArrowRight size={15} />
            </Link>
            <Link className="button button-dark cursor-pointer font-bold" href="/video">
              <Film size={16} /> Clean a video <ArrowRight size={15} />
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
        <HomeShowcaseVideo />
        <HeroTrust />
      </div>
    </section>
  );
}

const toolGuides = [
  {
    id: "image",
    title: "Clean a visible image mark",
    description: "Clean a supported corner mark from an image you own or have permission to edit.",
    image: "/tool-guides/image.webp",
    alt: "An ivory villa among olive trees in a split-view image",
    steps: [
      "Upload the original image.",
      "Run cleanup and inspect the corner.",
      "Download the processed image.",
    ],
    action: "Open Image Cleaner",
  },
  {
    id: "video",
    title: "Clean a visible video mark",
    description:
      "Remove a supported visible sparkle and compare both videos at the same playback position.",
    image: "/tool-guides/video.webp",
    alt: "Cinematic comparison stills of a blue car driving through a pine forest",
    steps: [
      "Upload the original video.",
      "Review the original and processed sides in the player.",
      "Download the processed MP4.",
    ],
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
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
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

function HomeGuides() {
  const [featured, ...rest] = GUIDES;
  return (
    <section aria-labelledby="home-guides-title" className="px-4 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-[#0b0f0d]/15 bg-white px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#0b0f0d]/70">
            Guides &amp; tips
          </p>
          <h2
            id="home-guides-title"
            className="mt-4 text-3xl font-semibold tracking-tight text-[#0b0f0d] sm:text-4xl"
          >
            Gemini and Veo watermark guides
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-zinc-600">
            Practical walkthroughs on settings, corner sizes, supported formats, and honest limits.
          </p>
        </div>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured && (
            <li className="sm:col-span-2 lg:col-span-3">
              <Link
                href={featured.href}
                className="group grid overflow-hidden rounded-[22px] border border-[#0b0f0d]/10 bg-white shadow-[0_10px_30px_-18px_rgba(11,15,13,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-[#0b0f0d]/25 hover:shadow-[0_20px_44px_-22px_rgba(11,15,13,0.3)] md:grid-cols-[1.15fr_1fr]"
              >
                <div className="relative aspect-[16/9] md:aspect-auto md:min-h-[280px] overflow-hidden bg-[#eef1ea]">
                  <img
                    src={featured.image}
                    alt={featured.imageAlt}
                    width={800}
                    height={450}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-9">
                  <span className="inline-flex w-fit items-center rounded-full bg-[#eef4e3] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#283623]">
                    Featured · {featured.category}
                  </span>
                  <h3 className="mt-4 text-2xl sm:text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[#0b0f0d] transition-colors group-hover:text-[#1f4d36]">
                    {featured.title}
                  </h3>
                  <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-zinc-600">
                    {featured.description}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0b0f0d]">
                    Read guide
                    <ArrowRight
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            </li>
          )}

          {rest.map(({ href, title, description, image, imageAlt, category }) => (
            <li key={href} className="flex">
              <Link
                href={href}
                className="group flex w-full flex-col overflow-hidden rounded-[20px] border border-[#0b0f0d]/10 bg-white shadow-[0_8px_26px_-18px_rgba(11,15,13,0.2)] transition-all duration-300 hover:-translate-y-1 hover:border-[#0b0f0d]/25 hover:shadow-[0_18px_38px_-20px_rgba(11,15,13,0.28)]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#eef1ea]">
                  <img
                    src={image}
                    alt={imageAlt}
                    width={800}
                    height={450}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <span className="inline-flex w-fit items-center rounded-full bg-[#f2f4ee] px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#354433]">
                    {category}
                  </span>
                  <h3 className="mt-3 text-[19px] font-medium leading-[1.3] tracking-[-0.015em] text-[#0b0f0d] transition-colors group-hover:text-[#1f4d36]">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">{description}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-medium text-[#0b0f0d]/80 transition-colors group-hover:text-[#0b0f0d]">
                    Read guide
                    <ArrowRight
                      size={14}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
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
      <HomeAbout />
      <HomeGuides />
      <HomeSphere />
      <TrustMarquee />
      <FinalCta />
    </div>
  );
}
