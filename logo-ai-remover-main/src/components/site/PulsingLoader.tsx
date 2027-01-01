import React from "react";
import { Sparkles } from "lucide-react";
import { ProcessingDots } from "@/components/ui/ProcessingDots";

export interface PulsingLoaderProps {
  progress?: number;
  indeterminate?: boolean;
  label?: string;
  sublabel?: string;
  compact?: boolean;
  className?: string;
}

/**
 * GPU-composited pulsing radar loader for fast, zero-jank processing states.
 */
export const PulsingLoader: React.FC<PulsingLoaderProps> = ({
  progress = 0,
  indeterminate = false,
  label = "Processing watermark...",
  sublabel = "Restoring clean pixels",
  compact = false,
  className = "",
}) => {
  const safeProgress = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      className={`relative z-10 flex flex-col items-center justify-center text-center select-none ${
        compact
          ? "gap-3 p-4"
          : "w-[min(90%,340px)] gap-5 rounded-2xl border border-lime-400/25 bg-black/88 px-6 py-7 shadow-[0_0_40px_rgba(0,0,0,0.65)] backdrop-blur-md"
      } ${className}`}
    >
      {/* Concentric GPU pulsing radar rings + glowing core */}
      <div className="relative flex items-center justify-center size-20">
        <span aria-hidden="true" className="gemini-pulse-ring gemini-pulse-ring-1" />
        <span aria-hidden="true" className="gemini-pulse-ring gemini-pulse-ring-2" />
        <span aria-hidden="true" className="gemini-pulse-ring gemini-pulse-ring-3" />
        <div
          className="relative z-10 flex size-14 items-center justify-center rounded-full border border-[#d0f471]/60 bg-[#10241e] shadow-[0_0_24px_rgba(208,244,113,0.45)] animate-pulse-soft"
          style={{ backgroundColor: "#10241e" }}
        >
          <Sparkles className="size-6 text-[#d0f471]" style={{ color: "#d0f471" }} />
        </div>
      </div>

      {/* Live status & progress pill */}
      <div className="w-full space-y-2.5">
        <div className="flex items-center justify-center gap-2 text-sm font-bold tracking-tight text-white">
          <span style={{ color: "#FFFFFF" }}>{label}</span>
          <ProcessingDots color="#d0f471" gap="3px" size="4px" />
        </div>
        {sublabel && (
          <div className="flex items-center justify-center gap-2 text-xs font-mono text-zinc-300">
            <span style={{ color: "#d4d4d8" }}>{sublabel}</span>
            {!indeterminate && (
            <span
              className="rounded-full bg-[#d0f471]/15 border border-[#d0f471]/40 px-2 py-0.5 text-[11px] font-extrabold text-[#d0f471]"
              style={{ color: "#d0f471" }}
            >
              {safeProgress}%
            </span>
            )}
          </div>
        )}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
          <div
            className={`h-full rounded-full bg-[#d0f471] shadow-[0_0_12px_rgba(208,244,113,0.75)] ${indeterminate ? "px-indeterminate" : "transition-[width] duration-150 ease-out"}`}
            style={{ width: indeterminate ? "40%" : `${safeProgress}%`, backgroundColor: "#d0f471" }}
          />
        </div>
      </div>
    </div>
  );
};

export default PulsingLoader;
