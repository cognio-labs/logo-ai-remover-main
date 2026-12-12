/** Waving rainbow lettering framed by two spinning, blooming flowers. */
function Flower({ color, delay }: { color: string; delay: string }) {
  return (
    <svg
      viewBox="-12 -12 24 24"
      className="flower-caption-bloom size-5 shrink-0"
      style={{ animationDelay: delay }}
    >
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <ellipse
          key={turn}
          cx="0"
          cy="-6"
          rx="3.4"
          ry="5.4"
          fill={color}
          transform={`rotate(${turn})`}
        />
      ))}
      <circle r="3" fill="#ffe500" stroke="#0b0f0d" strokeWidth="0.8" />
    </svg>
  );
}

const COLORS = ["#e11d74", "#7c3aed", "#2563eb", "#0d9488", "#65a30d", "#ea580c"];

export function FlowerCaption({ text }: { text: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-2 top-2 z-20 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 shadow-[0_4px_14px_rgba(11,15,13,0.12)]"
    >
      <style>{`
        @keyframes flower-caption-spin { 0% { transform: rotate(0) scale(.8) } 50% { transform: rotate(180deg) scale(1.15) } 100% { transform: rotate(360deg) scale(.8) } }
        @keyframes flower-caption-wave { 0%, 60%, 100% { transform: translateY(0) } 30% { transform: translateY(-4px) } }
        .flower-caption-bloom { animation: flower-caption-spin 3.2s linear infinite }
        .flower-caption-letter { display: inline-block; white-space: pre; animation: flower-caption-wave 1.6s ease-in-out infinite }
      `}</style>
      <Flower color="#f472b6" delay="0s" />
      <span key={text} className="truncate text-xs font-black">
        {Array.from(text).map((letter, index) => (
          <span
            key={index}
            className="flower-caption-letter"
            style={{ color: COLORS[index % COLORS.length], animationDelay: `${index * 0.07}s` }}
          >
            {letter}
          </span>
        ))}
      </span>
      <Flower color="#a78bfa" delay="-1.6s" />
    </div>
  );
}
