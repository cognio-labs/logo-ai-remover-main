"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  Film,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface VideoPair {
  id: string;
  tag: string;
  specs: string;
  title: string;
  subtitle: string;
  note: string;
  beforeSrc: string;
  afterSrc: string;
  beforePoster: string;
  afterPoster: string;
  beforeAlt: string;
  afterAlt: string;
}

const VIDEO_PAIRS: VideoPair[] = [
  {
    id: "scene-1",
    tag: "Drama Scene",
    specs: "1280×720 · 10s · MP4",
    title: "Clean corner on dark indoor shadows",
    subtitle:
      "The original clip carries a visible Gemini sparkle over the dark teal cushion in warm lamp light. Play both side by side to verify the corner stays crisp while faces, fabric folds, and motion remain untouched.",
    note: "Real unedited pair · Original dimensions & 10s length preserved",
    beforeSrc: "/showcase/before-after/scene-1-before.mp4",
    afterSrc: "/showcase/before-after/scene-1-after.mp4",
    beforePoster: "/showcase/before-after/scene-1-before.webp",
    afterPoster: "/showcase/before-after/scene-1-after.webp",
    beforeAlt: "Original indoor living room video with visible Gemini sparkle watermark in bottom-right corner",
    afterAlt: "Same indoor living room video after visible Gemini sparkle removal with Bellix",
  },
  {
    id: "scene-2",
    tag: "Family Moment",
    specs: "1280×720 · 10s · MP4",
    title: "Crisp restoration over moving floral patterns",
    subtitle:
      "Fast movement and floating feathers make watermark cleanup challenging. Watch the bottom-right floral cushion and sofa edge across all 10 seconds — cleaned smoothly with no blur, smear, or flicker.",
    note: "Real unedited pair · Original dimensions, timing & AAC audio kept",
    beforeSrc: "/showcase/before-after/scene-2-before.mp4",
    afterSrc: "/showcase/before-after/scene-2-after.mp4",
    beforePoster: "/showcase/before-after/scene-2-before.webp",
    afterPoster: "/showcase/before-after/scene-2-after.webp",
    beforeAlt: "Original family pillow fight video with visible Gemini sparkle watermark over floral cushion",
    afterAlt: "Same family pillow fight video after visible Gemini sparkle removal with Bellix",
  },
];

function VideoPairCard({ pair }: { pair: VideoPair }) {
  const beforeRef = useRef<HTMLVideoElement>(null);
  const afterRef = useRef<HTMLVideoElement>(null);
  const syncingRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const togglePlay = () => {
    const b = beforeRef.current;
    const a = afterRef.current;
    if (!b || !a) return;

    if (playing) {
      b.pause();
      a.pause();
      setPlaying(false);
      return;
    }

    const t = Math.min(b.currentTime || 0, a.currentTime || 0);
    b.currentTime = t;
    a.currentTime = t;
    void Promise.allSettled([b.play(), a.play()]).then(() => {
      setPlaying(!b.paused || !a.paused);
    });
  };

  const restart = () => {
    const b = beforeRef.current;
    const a = afterRef.current;
    if (!b || !a) return;
    b.currentTime = 0;
    a.currentTime = 0;
    void Promise.allSettled([b.play(), a.play()]).then(() => {
      setPlaying(!b.paused || !a.paused);
    });
  };

  const syncFrom = (source: "before" | "after", action: "play" | "pause" | "seeked") => {
    if (syncingRef.current) return;
    const src = source === "before" ? beforeRef.current : afterRef.current;
    const dst = source === "before" ? afterRef.current : beforeRef.current;
    if (!src || !dst) return;

    syncingRef.current = true;
    try {
      if (action === "seeked") {
        if (Math.abs(dst.currentTime - src.currentTime) > 0.12) {
          dst.currentTime = src.currentTime;
        }
      } else if (action === "play") {
        if (Math.abs(dst.currentTime - src.currentTime) > 0.12) {
          dst.currentTime = src.currentTime;
        }
        if (dst.paused) void dst.play().catch(() => {});
        setPlaying(true);
      } else if (action === "pause") {
        if (!dst.paused) dst.pause();
        setPlaying(false);
      }
    } finally {
      window.setTimeout(() => {
        syncingRef.current = false;
      }, 60);
    }
  };

  return (
    <article className="vba-card">
      {/* Top Meta & Synced Playback Toolbar */}
      <div className="vba-card-head">
        <div className="vba-meta">
          <span className="vba-tag">
            <Film className="size-3.5" aria-hidden="true" />
            {pair.tag}
          </span>
          <span className="vba-specs">{pair.specs}</span>
        </div>

        <div className="vba-controls" role="group" aria-label={`Playback controls for ${pair.title}`}>
          <button type="button" onClick={togglePlay} className="vba-btn vba-btn-primary">
            {playing ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
            <span>{playing ? "Pause both" : "Play both"}</span>
          </button>
          <button type="button" onClick={restart} className="vba-btn" aria-label={`Restart ${pair.title}`}>
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Restart</span>
          </button>
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-pressed={zoomed}
            className={`vba-btn ${zoomed ? "vba-btn-active" : ""}`}
          >
            {zoomed ? <ZoomOut className="size-3.5" aria-hidden="true" /> : <ZoomIn className="size-3.5" aria-hidden="true" />}
            <span>{zoomed ? "Full frame" : "Zoom corner"}</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Before & After Videos */}
      <div className="vba-pair-grid">
        {/* BEFORE */}
        <div className="vba-frame-wrap">
          <div className="vba-frame">
            <span className="vba-badge vba-badge-before">
              <span className="vba-dot" aria-hidden="true" />
              Before · Watermark
            </span>
            <video
              ref={beforeRef}
              src={pair.beforeSrc}
              poster={pair.beforePoster}
              aria-label={pair.beforeAlt}
              controls={!zoomed}
              muted
              loop
              playsInline
              preload="metadata"
              onClick={() => { if (zoomed) togglePlay(); }}
              onPlay={() => syncFrom("before", "play")}
              onPause={() => syncFrom("before", "pause")}
              onSeeked={() => syncFrom("before", "seeked")}
              className={`vba-video ${zoomed ? "is-zoomed cursor-pointer" : ""}`}
            />
          </div>
          <p className="vba-caption">Original Gemini clip (sparkle visible in bottom-right corner)</p>
        </div>

        {/* AFTER */}
        <div className="vba-frame-wrap">
          <div className="vba-frame vba-frame-after">
            <span className="vba-badge vba-badge-after">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              After · Cleaned
            </span>
            <video
              ref={afterRef}
              src={pair.afterSrc}
              poster={pair.afterPoster}
              aria-label={pair.afterAlt}
              controls={!zoomed}
              muted
              loop
              playsInline
              preload="metadata"
              onClick={() => { if (zoomed) togglePlay(); }}
              onPlay={() => syncFrom("after", "play")}
              onPause={() => syncFrom("after", "pause")}
              onSeeked={() => syncFrom("after", "seeked")}
              className={`vba-video ${zoomed ? "is-zoomed cursor-pointer" : ""}`}
            />
          </div>
          <p className="vba-caption vba-caption-after">
            <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
            Same clip cleaned with Bellix — visible corner mark removed
          </p>
        </div>
      </div>

      {/* Trust Heading, Subheading & Spec Footer */}
      <div className="vba-copy">
        <div className="vba-copy-main">
          <h3 className="vba-title">{pair.title}</h3>
          <p className="vba-subtitle">{pair.subtitle}</p>
        </div>
        <div className="vba-trust-row">
          <span className="vba-trust-pill">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
            {pair.note}
          </span>
          <span className="vba-honest">Visible mark only · SynthID unchanged</span>
        </div>
      </div>
    </article>
  );
}

export function VideoBeforeAfterGallery() {
  return (
    <div id="video-before-after" className="vba-section">
      <div className="vba-head">
        <span className="vba-eyebrow">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          Real Before &amp; After Videos (4 Clips)
        </span>
        <h3 className="vba-heading">Compare real video results side by side</h3>
        <p className="vba-subhead">
          Two matching pairs straight from the cleaner — original watermarked clip on the left,
          Bellix cleaned result on the right. Press <strong>Play both</strong> or{" "}
          <strong>Zoom corner</strong> to inspect every frame.
        </p>
      </div>

      <div className="vba-list">
        {VIDEO_PAIRS.map((pair) => (
          <VideoPairCard key={pair.id} pair={pair} />
        ))}
      </div>
    </div>
  );
}
