import { PricingPanel } from "@/components/account/PricingPanel";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata(
  "/pricing",
  "Tool Plans & Credits — Image, Video, Background & PDF",
  "Compare published plans, separate image/video/background/PDF tool allowances, limits, and manual renewal terms on Bellix.",
  true,
  {
    keywords: [
      "watermark remover plans",
      "background remover credits",
      "image video pdf tool pricing",
    ],
  },
);

export default function PricingPage() {
  return <PricingPanel />;
}
