"use client";

import { FinalCta } from "@/components/site/FinalCta";
import { HomeAbout } from "@/components/site/HomeAbout";
import { HomeSphere } from "@/components/site/HomeSphere";
import { TrustMarquee } from "@/components/site/TrustMarquee";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  Film,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

// 1. HERO SECTION
function HeroSection() {
  return (
    <section className="hero" id="top">
      <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
      <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
      <div className="hero-inner">
        <div className="hero-copy">
          <p className="eyebrow eyebrow-light">
            <span className="eyebrow-pip" /> FREE · NO SIGN-UP · IN YOUR BROWSER
          </p>
          <h1>
            Remove the Gemini <em className="not-italic font-black">watermark</em>
            <span className="hero-h1-sub"> from images &amp; videos</span>
          </h1>
          <p className="hero-description">
            Clean the visible Gemini sparkle or Veo mark from a file you own, compare before and
            after, then download at the original size.
          </p>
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
        <div className="hero-art-wrap">
          <div className="hero-art">
            <picture>
              <source media="(max-width: 640px)" srcSet="/hero-bellix-before-after-mobile.webp" />
              <img
                src="/hero-bellix-before-after.webp"
                fetchPriority="high"
                decoding="async"
                alt="Before and after: a Gemini image with the visible sparkle watermark removed by Bellix"
              />
            </picture>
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
        <Link href="/image">
          Open the image cleaner <ArrowDownRight size={15} />
        </Link>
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

// ROOT HOME PAGE COMPONENT
export default function HomePage() {
  return (
    <div className="home-page">
      <HeroSection />
      <HomeToolGuides />
      <HomeAbout />
      <HomeSphere />
      <TrustMarquee />
      <FinalCta />
    </div>
  );
}
