import { sendDataFastGoal } from "@/lib/attribution";

export type ToolEvent =
  | "tool_opened"
  | "tool_started"
  | "upload_started"
  | "processing_completed"
  | "processing_failed"
  | "download_requested"
  | "sample_tried";

// Forward tool events to GTM dataLayer, custom DOM listeners, and DataFast goals.
export function emitToolEvent(event: ToolEvent, tool: string) {
  if (typeof window === "undefined") return;
  queueMeasurementEvent(event, { tool });
  sendDataFastGoal(event, { tool });
  if (event === "processing_completed") {
    // Owner alert with the tool name only; never the file.
    void fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tool }),
      keepalive: true,
    }).catch(() => {});
  }
  window.dispatchEvent(new CustomEvent("bellix:tool-event", { detail: { event, tool } }));
}

export function queueMeasurementEvent(event: string, fields: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const target = window as Window & { dataLayer?: unknown[] };
  (target.dataLayer ??= []).push({ ...fields, event });
}
