export type ToolEvent =
  | "tool_opened"
  | "tool_started"
  | "upload_started"
  | "processing_completed"
  | "processing_failed"
  | "download_requested";
// Send only the event and tool identifier. GTM owns tag delivery and consent.
export function emitToolEvent(event: ToolEvent, tool: string) {
  if (typeof window === "undefined") return;
  queueMeasurementEvent(event, { tool });
  window.dispatchEvent(new CustomEvent("bellix:tool-event", { detail: { event, tool } }));
}

export function queueMeasurementEvent(event: string, fields: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const target = window as Window & { dataLayer?: unknown[] };
  (target.dataLayer ??= []).push({ ...fields, event });
}
