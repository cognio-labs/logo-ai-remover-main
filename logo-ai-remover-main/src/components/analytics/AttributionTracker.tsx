"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  captureAttributionFromLocation,
  readSearchAttribution,
  sendDataFastGoal,
} from "@/lib/attribution";

export function AttributionTracker() {
  const pathname = usePathname();
  const lastTrackedSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const search = window.location.search;
    const currentParams = readSearchAttribution(search);
    const hasCampaignParams = Object.keys(currentParams).length > 0;

    captureAttributionFromLocation();

    if (!hasCampaignParams) return;

    const signature = `${pathname ?? "/"}|${search}`;
    if (lastTrackedSignatureRef.current === signature) return;
    lastTrackedSignatureRef.current = signature;

    sendDataFastGoal("campaign_landing", {
      page: pathname || "/",
      ...currentParams,
    });
  }, [pathname]);

  return null;
}
