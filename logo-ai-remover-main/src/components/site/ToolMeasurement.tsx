"use client";
import { useEffect } from "react";
import { emitToolEvent } from "@/lib/tool-events";
export function ToolMeasurement({ tool }: { tool: string }) {
  useEffect(() => {
    emitToolEvent("tool_opened", tool);
    const upload = (event: Event) => {
      if (
        event.target instanceof HTMLInputElement &&
        event.target.type === "file" &&
        event.target.files?.length
      )
        emitToolEvent("upload_started", tool);
    };
    document.addEventListener("change", upload);
    return () => {
      document.removeEventListener("change", upload);
    };
  }, [tool]);
  return null;
}
