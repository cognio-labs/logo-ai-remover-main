export interface GuideLink {
  href: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  category: string;
}

/** Every published guide. The guides hub and the home page both read this list. */
export const GUIDES: GuideLink[] = [
  {
    href: "/guides/turn-off-gemini-watermark",
    title: "How to turn off the Gemini watermark",
    description:
      "Google's own Media Watermark setting, where to find it, who gets it and what it does not change.",
    image: "/guides/turn-off.webp",
    imageAlt: "Minimal matte cream and sage toggle switch turned off on a sunlit glass desk",
    category: "Setting",
  },
  {
    href: "/guides/gemini-watermark-size-and-position",
    title: "Gemini watermark size and position",
    description: "Pixel size and margin of the mark for each 1K, 2K and 4K image size.",
    image: "/guides/size-position.webp",
    imageAlt: "Architectural glass photo frame with subtle corner alignment markers in soft daylight",
    category: "Reference",
  },
  {
    href: "/guides/remove-gemini-watermark-from-image",
    title: "Remove the Gemini watermark from an image",
    description: "Steps, supported formats, a real before and after test, and the limits.",
    image: "/guides/image-clean.webp",
    imageAlt: "Sunlit botanical photograph print beside a soft wooden restoration brush on an oak desk",
    category: "Image",
  },
  {
    href: "/guides/remove-gemini-watermark-from-video",
    title: "Remove the Gemini watermark from a video",
    description: "Steps for MP4, MOV, WebM and MKV up to 500 MB, with notes on audio.",
    image: "/guides/video-clean.webp",
    imageAlt: "Translucent glass cinema frames glowing softly over an emerald and cream studio surface",
    category: "Video",
  },
  {
    href: "/guides/remove-veo-watermark-from-video",
    title: "Remove the Veo watermark from a video",
    description: "Tell the Veo text label from the sparkle, then clean it and check the result.",
    image: "/guides/veo-clean.webp",
    imageAlt: "Minimal charcoal cinema lens beside a frosted glass prism casting soft emerald caustics",
    category: "Veo",
  },
  {
    href: "/guides/gemini-watermark-vs-synthid",
    title: "Visible Gemini watermark vs SynthID",
    description: "What each one is, and what Bellix does and does not remove.",
    image: "/guides/synthid.webp",
    imageAlt: "Translucent glass cube showing a surface droplet and delicate internal light ripples",
    category: "Provenance",
  },
  {
    href: "/guides/gemini-watermark-not-removed",
    title: "Gemini watermark still visible?",
    description: "Common causes and what to check before you try again.",
    image: "/guides/troubleshoot.webp",
    imageAlt: "Brushed brass magnifying loupe beside a clear edge-lit glass slide on warm ivory linen",
    category: "Troubleshooting",
  },
];
