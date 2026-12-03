import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./background-processing.css";

export function FlowerLoader() {
  return (
    <span className="bellix-flower" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

export function RgbRingStopLoader({
  onCancel,
  spinning = true,
}: {
  onCancel: () => void;
  spinning?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onCancel}
      aria-label="Cancel"
      title="Cancel background removal"
      className={`bellix-rgb-stop-btn ${spinning ? "is-spinning" : "is-idle"}`}
    >
      <span className="bellix-rgb-glow" aria-hidden="true" />
      <span className="bellix-rgb-ring" aria-hidden="true" />
      <span className="bellix-rgb-core" aria-hidden="true">
        <span className="bellix-rgb-stop-square" />
      </span>
    </button>
  );
}

export function BackgroundProcessing({
  original,
  result,
  width,
  height,
  fileName,
  stage,
  onCancel,
  onComplete,
}: {
  original: string;
  result?: string;
  width: number;
  height: number;
  fileName: string;
  stage: string;
  onCancel: () => void;
  onComplete: () => void;
}) {
  const [boundary, setBoundary] = useState(0);
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startedAt = useRef(performance.now());
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (ready) return;
    const timer = window.setInterval(
      () => setElapsedMs(performance.now() - startedAt.current),
      250,
    );
    return () => window.clearInterval(timer);
  }, [ready]);

  useEffect(() => {
    if (!result || !ready) return;
    let frame = 0;
    let start: number | undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const advance = (now: number) => {
      start ??= now;
      const fraction = reduced ? 1 : Math.min(1, (now - start) / 260);
      setBoundary(fraction * 100);
      if (fraction < 1) frame = requestAnimationFrame(advance);
      else completeRef.current();
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [result, ready]);

  const isScanning = !ready;

  const modal = (
    <div className="bellix-processing-overlay" role="presentation">
      <section
        className="bellix-processing"
        role="dialog"
        aria-modal="true"
        aria-label="Background removal in progress"
        aria-busy={isScanning}
      >
        <header className="bellix-proc-header">
          <h2 className="bellix-proc-title">Remove background</h2>
          <p className="bellix-proc-meta" title={fileName}>
            <span>{fileName}</span>
            <span aria-hidden="true">·</span>
            <small>
              {width} × {height} px
            </small>
          </p>
        </header>

        <div className="bellix-preview-wrap">
          <div
            className={`bellix-preview ${isScanning ? "is-scanning" : "is-complete"}`}
            style={{
              aspectRatio: `${width} / ${height}`,
              width: `min(100%, calc(48vh * ${width / height}))`,
            }}
          >
            <img
              src={original}
              alt="Original upload"
              className="bellix-original-img"
              style={{ clipPath: result && ready ? `inset(0 0 0 ${boundary}%)` : undefined }}
            />
            {isScanning && <div className="bellix-dim-overlay" aria-hidden="true" />}
            {isScanning && <div className="bellix-scan-beam" aria-hidden="true" />}
            {result && (
              <div
                className="bellix-reveal"
                data-testid="actual-result-reveal"
                style={{ clipPath: `inset(0 ${100 - boundary}% 0 0)` }}
              >
                <img
                  src={result}
                  alt="Actual transparent result"
                  onLoad={() => setReady(true)}
                  onError={onCancel}
                />
              </div>
            )}
          </div>
        </div>

        <footer className="bellix-status-footer">
          <div className="bellix-status-center">
            <RgbRingStopLoader onCancel={onCancel} spinning={isScanning} />
            <div className="bellix-status-copy">
              <strong role="status" className="bellix-gradient-status">
                {ready ? "Background removed" : "Removing background..."}
              </strong>
              <small className="bellix-stage-detail">
                {ready
                  ? "Opening transparent editor"
                  : `${stage} · ${(elapsedMs / 1000).toFixed(1)}s`}
              </small>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(modal, document.body);
}
