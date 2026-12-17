import type { Metadata } from "next";
import { SubscriptionAction } from "@/components/marketing/SubscriptionAction";

export const metadata: Metadata = {
  title: "Email preferences",
  robots: { index: false, follow: false },
};

export default function SubscriptionPage() {
  return (
    <main className="min-h-[70vh] bg-[#f7f5ee] px-5 pt-32 pb-16 text-[#111411]">
      <div className="mx-auto max-w-lg">
        <SubscriptionAction />
      </div>
    </main>
  );
}
