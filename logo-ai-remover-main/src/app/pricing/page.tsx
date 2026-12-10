import { PricingPanel } from "@/components/account/PricingPanel";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata(
  "/pricing",
  "Tool Plans & Credits — Image & Video",
  "Compare published plans, separate image and video tool allowances, limits, and manual renewal terms on Bellix.",
  true,
  {
    keywords: [
      "watermark remover plans",
      "image video watermark remover pricing",
    ],
  },
);

export default function PricingPage() {
  return <PricingPanel />;
}
