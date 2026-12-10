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
      "Most edits happen in your browser.",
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
