"use client";

import { FinalCta } from "@/components/site/FinalCta";
import { HomeAbout } from "@/components/site/HomeAbout";
import { HomeHero } from "@/components/site/HomeHero";
import { HomeSphere } from "@/components/site/HomeSphere";
import { TrustMarquee } from "@/components/site/TrustMarquee";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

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
      <HomeHero />
      <HomeToolGuides />
      <HomeAbout />
      <HomeSphere />
      <TrustMarquee />
      <FinalCta />
    </div>
  );
}
