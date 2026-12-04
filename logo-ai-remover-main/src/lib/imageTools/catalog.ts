export type ImageTool = {
  slug: string;
  title: string;
  description: string;
  mode:
    | "bulk"
    | "remove"
    | "change-bg"
    | "blur-bg"
    | "key-white"
    | "key-black"
    | "blur"
    | "pixelate"
    | "screenshot";
  image: string;
  intro: string;
  useCases: string[];
  benefits: string[];
  faqs: Array<{ question: string; answer: string }>;
};

const sharedFaq = (name: string) => [
  {
    question: `How do I use the ${name.toLowerCase().replace(/\s+tool$/u, "")} tool?`,
    answer:
      "Choose an image from your device, adjust the available controls, review the result, then download it. The editor shows an error and retry option if processing cannot finish.",
  },
  {
    question: "Which file types can I upload?",
    answer:
      "JPG, PNG, and WebP images up to 35 MB are supported. Animated GIF is not supported by these image tools.",
  },
  {
    question: "Are my images uploaded to Bellix?",
    answer:
      "Most edits happen in your browser. Background cutout tools send the selected image to Bellix's configured background-removal service to create the subject mask.",
  },
  {
    question: "Can I preview before downloading?",
    answer:
      "Yes. The original and edited image are shown together so you can inspect the result before saving it.",
  },
  {
    question: "Will image quality change?",
    answer:
      "The export keeps the source dimensions when the browser can decode them. Results depend on the source image and the selected effect.",
  },
  {
    question: "Can I use the result commercially?",
    answer: "You are responsible for having the rights to edit and use your uploaded image.",
  },
];

const entries: Array<Omit<ImageTool, "faqs"> & { faq?: ImageTool["faqs"] }> = [
  {
    slug: "bulk-background-remover",
    title: "Bulk Background Remover",
    description:
      "Remove backgrounds from a batch of product photos and download transparent cutouts together.",
    mode: "bulk",
    image: "/creative-suite/workflow_banner_master.webp",
    intro:
      "Prepare a consistent batch of clean cutouts with a single queue. Add images, track each result, and collect the finished PNGs in one download.",
    useCases: ["Product catalogues", "Marketplace listings", "Creator asset libraries"],
    benefits: [
      "Batch queue with individual progress",
      "Transparent PNG output",
      "Retry failed images",
      "ZIP download for completed cutouts",
    ],
  },
  {
    slug: "remove-background-from-logo",
    title: "Logo Background Remover",
    description: "Create a transparent PNG logo for presentations, storefronts, and brand kits.",
    mode: "remove",
    image: "/creative-suite/logo_icon.webp",
    intro:
      "Turn a logo image into a reusable transparent asset. Preview the cutout on a checkerboard before exporting it as a PNG.",
    useCases: ["Brand kits", "Slide decks", "Storefronts and packaging"],
    benefits: [
      "Transparent PNG export",
      "Preview edges on a checkerboard",
      "Works with JPG and PNG logos",
      "No design software required",
    ],
  },
  {
    slug: "photo-background-changer",
    title: "Photo Background Changer",
    description: "Cut out a subject and place it on a background color or image.",
    mode: "change-bg",
    image: "/creative-suite/fashion_ecommerce_model.webp",
    intro:
      "Separate the main subject, then set a fresh solid backdrop or upload a background image. Review the composite before you save it.",
    useCases: ["Profile portraits", "Product scenes", "Campaign creative"],
    benefits: [
      "Automatic subject cutout",
      "Solid color presets and picker",
      "Choose a background photo",
      "PNG or JPG download",
    ],
  },
  {
    slug: "blur-backgrounds",
    title: "Background Blur Tool",
    description: "Keep the subject crisp while softening the scene behind it.",
    mode: "blur-bg",
    image: "/creative-suite/hero_portrait_luxury.webp",
    intro:
      "Bring attention to your subject with an adjustable background blur. Bellix creates a subject cutout and composites it over the softened original.",
    useCases: ["Portraits", "Product photography", "Social posts"],
    benefits: [
      "Adjustable blur strength",
      "Subject stays in the foreground",
      "Before and after preview",
      "Export PNG or JPG",
    ],
  },
  {
    slug: "remove-white-background",
    title: "Remove White Background",
    description: "Make a white backdrop transparent with adjustable color tolerance.",
    mode: "key-white",
    image: "/creative-suite/gallery_product_emerald.webp",
    intro:
      "Remove a white or near-white backdrop using a color key. Tune the tolerance and softness to protect light details around your subject.",
    useCases: ["White-background products", "Scanned graphics", "Simple icons"],
    benefits: [
      "Adjustable tolerance",
      "Soft edge control",
      "Transparent PNG output",
      "Instant browser preview",
    ],
  },
  {
    slug: "change-background-color-of-image",
    title: "Change Image Background Color",
    description: "Replace the scene behind a subject with a solid color or your own image.",
    mode: "change-bg",
    image: "/creative-suite/gallery_portrait_luxury.webp",
    intro:
      "Pick a clean color, choose a preset, or bring your own background image. Bellix separates the subject and builds a new composite for export.",
    useCases: ["Product listings", "Portraits", "Promotional graphics"],
    benefits: [
      "Color picker and presets",
      "Upload a background image",
      "Transparent or solid export",
      "Compare the source and result",
    ],
  },
  {
    slug: "remove-black-background",
    title: "Remove Black Background",
    description: "Key out dark backgrounds and export a transparent image.",
    mode: "key-black",
    image: "/creative-suite/hero_ai_cyber_city.webp",
    intro:
      "Create transparency from a black or dark backdrop with controls for tolerance and soft edges. Check the preview closely around shadows and dark objects.",
    useCases: ["Dark product backdrops", "Simple logos", "Overlays and graphics"],
    benefits: [
      "Dark color keying",
      "Adjustable tolerance",
      "Soft edge control",
      "Transparent PNG export",
    ],
  },
  {
    slug: "photo-blur",
    title: "Photo Blur Tool",
    description: "Apply a smooth blur effect to an entire photo and control its intensity.",
    mode: "blur",
    image: "/creative-suite/color_grade_hdr.webp",
    intro:
      "Soften an image for a calm backdrop, privacy treatment, or creative effect. Adjust the blur live and save the finished image.",
    useCases: ["Background artwork", "Privacy edits", "Soft-focus creative"],
    benefits: [
      "Live blur strength control",
      "Whole-image effect",
      "Source dimensions retained",
      "PNG or JPG export",
    ],
  },
  {
    slug: "pixelate-image",
    title: "Pixelate Image",
    description: "Add a controllable mosaic effect to an image in your browser.",
    mode: "pixelate",
    image: "/creative-suite/upscaler_macro_8k.webp",
    intro:
      "Choose how large the mosaic blocks should be, inspect the effect, and export a pixelated copy of your image.",
    useCases: ["Privacy masking", "Retro artwork", "Social graphics"],
    benefits: [
      "Adjustable pixel size",
      "Preview before export",
      "Local canvas processing",
      "PNG or JPG download",
    ],
  },
  {
    slug: "screenshot-editor",
    title: "Screenshot Editor",
    description: "Style a screenshot with a backdrop, padding, rounded corners, and a frame.",
    mode: "screenshot",
    image: "/creative-suite/document_schema_clean.webp",
    intro:
      "Turn a raw screenshot into a polished visual. Add breathing room, set a background, round the corners, and export a share-ready image.",
    useCases: ["Product documentation", "Feature announcements", "Support guides"],
    benefits: [
      "Custom background and padding",
      "Rounded screenshot corners",
      "Frame and shadow options",
      "PNG or JPG export",
    ],
  },
];

export const IMAGE_TOOLS: ImageTool[] = entries.map(({ faq, ...tool }) => ({
  ...tool,
  faqs: faq ?? sharedFaq(tool.title),
}));
export const getImageTool = (slug: string) => IMAGE_TOOLS.find((tool) => tool.slug === slug);
