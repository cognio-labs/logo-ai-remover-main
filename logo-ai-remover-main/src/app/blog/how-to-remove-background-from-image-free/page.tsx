import { BlogArticle } from "@/components/site/BlogArticle";
import { pageMetadata } from "@/lib/seo";

const path = "/blog/how-to-remove-background-from-image-free";
const title = "How to Remove the Background From an Image Online (Free Options)";
const description =
  "Step-by-step guide to removing an image background online and saving a transparent PNG, with tips for hair, glass and product photos.";

export const metadata = pageMetadata(path, title, description, true, {
  type: "article",
  keywords: ["remove background from image free", "transparent png", "online background remover"],
});

export default function Page() {
  return (
    <BlogArticle
      path={path}
      title={title}
      description={description}
      datePublished="2026-12-10"
      quickAnswer="Open an online background remover, add your photo, wait for the automatic cutout, then download it as a transparent PNG. Many tools let you try a cutout without paying, but limits on size, resolution and sign-up differ, so check each tool's own pricing page."
      sections={[
        {
          heading: "Remove a background in four steps",
          steps: [
            "Open a background remover, such as the Bellix Background Remover.",
            "Add your photo. Bellix accepts images up to 35 MB, and PNG, JPEG and WebP work in modern browsers.",
            "Wait for the automatic cutout, then check the edges around hair, fur and fine details.",
            "Download the result. Export PNG to keep the transparent background, or JPEG if you want a solid background color.",
          ],
        },
        {
          heading: "PNG or JPEG: which should you export?",
          paragraphs: [
            "PNG keeps transparency, so the subject can sit on any new background. JPEG cannot be transparent, so it needs a solid background color.",
          ],
        },
        {
          heading: "What to check before you download",
          bullets: [
            "Hair, fur, glass and low-contrast edges can need manual review.",
            "Shadows may be removed with the background, so add a new shadow if the subject looks like it floats.",
            "Start from the highest-quality original you have. A small or heavily compressed photo gives a rougher edge.",
          ],
        },
        {
          heading: "Fixing a cutout by hand",
          paragraphs: [
            "If the automatic result is close but not perfect, refine it. The Bellix editor has Erase and Restore brushes that let you trim leftover background or bring back parts of the subject before you download.",
          ],
        },
        {
          heading: "Do you need to sign up?",
          paragraphs: [
            "It depends on the tool. Bellix lets you try a cutout in the workspace, and published plans and credits are listed on its Pricing page. Whatever tool you use, read its privacy policy first: Bellix's background remover uploads your image to its processing service, so avoid confidential images unless you are comfortable with that.",
          ],
        },
      ]}
      cta={{ label: "Open the Bellix Background Remover", href: "/background-remover" }}
      related={[
        { label: "How to remove a watermark from an image online", href: "/blog/how-to-remove-watermark-from-image-online" },
        { label: "Best free background remover tools", href: "/blog/best-free-background-remover-tools" },
        { label: "Transparent background maker", href: "/transparent-background-maker" },
      ]}
    />
  );
}
