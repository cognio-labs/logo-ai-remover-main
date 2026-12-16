"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import SphereImageGrid, { type ImageData } from "@/components/ui/img-sphere";

const FRUITS = [
  ["apple", "Apple"],
  ["banana", "Banana"],
  ["mango", "Mango"],
  ["strawberry", "Strawberry"],
  ["orange", "Orange"],
  ["watermelon", "Watermelon"],
  ["grapes", "Grapes"],
  ["cashew", "Cashew"],
  ["almond", "Almond"],
  ["pistachio", "Pistachio"],
];

const PICTURES = [
  "Kitten in sunglasses",
  "Corgi in a yellow coat",
  "Panda with a sunflower",
  "Cloud island",
  "Peonies and tulips",
  "Hot air balloon",
  "Painting robot",
  "Cupcakes",
  "Bunny in a teacup",
  "Duckling",
];

// Cut-out pictures with transparent backgrounds.
const IMAGES: ImageData[] = [
  ...FRUITS.map(([file, name]) => ({
    id: file,
    src: `/sphere/fruit/${file}.webp`,
    alt: name,
    title: name,
  })),
  ...PICTURES.map((name, i) => ({
    id: `picture-${i}`,
    src: `/sphere/cut/p${i + 1}.webp`,
    alt: name,
    title: name,
  })),
];

// Friends who float in the empty space on wide screens: picture number, position, size.
const DECOR = [
  { n: 9, place: "left-[4%] top-[8%]", size: "w-36 xl:w-44", tint: "bg-[#ffd9e3]" },
  { n: 2, place: "left-[13%] top-[40%]", size: "w-32 xl:w-40", tint: "bg-[#d9f7c8]" },
  { n: 6, place: "left-[3%] top-[68%]", size: "w-28 xl:w-36", tint: "bg-[#cfe9ff]" },
  { n: 10, place: "right-[4%] top-[9%]", size: "w-32 xl:w-40", tint: "bg-[#fff1a8]" },
  { n: 3, place: "right-[13%] top-[40%]", size: "w-36 xl:w-44", tint: "bg-[#c9f3ee]" },
  { n: 1, place: "right-[3%] top-[68%]", size: "w-28 xl:w-36", tint: "bg-[#e6dcff]" },
];

const PER_CLICK = 6;
const MAX_ON_SCREEN = 48;

type Piece = { id: number; src: string; style: CSSProperties };

const CSS = `
.decor-float{animation:decor-float 6s ease-in-out infinite}
@keyframes decor-float{50%{transform:translateY(-16px) rotate(4deg)}}
@media (prefers-reduced-motion: reduce){.decor-float{animation:none}}
.fruit-piece{position:absolute;object-fit:contain;filter:drop-shadow(0 12px 10px rgba(11,15,13,.28));
animation:fruit-fall var(--time) linear var(--delay) both}
@keyframes fruit-fall{
0%{transform:translate(-50%,-50%) scale(.3);animation-timing-function:ease-out}
30%{transform:translate(calc(-50% + var(--dx) * .5),calc(-50% + var(--up))) scale(1) rotate(calc(var(--turn) * .5));animation-timing-function:ease-in}
78%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) rotate(var(--turn));animation-timing-function:ease-out}
89%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy) - 34px)) rotate(var(--turn));animation-timing-function:ease-in}
100%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) rotate(var(--turn))}}
@media (prefers-reduced-motion: reduce){.fruit-piece{animation-duration:.01s;animation-delay:0s}}
`;

export function HomeSphere() {
  const section = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const [size, setSize] = useState(0);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize(Math.floor(Math.min(600, el.clientWidth, el.clientHeight))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Every click drops more of the clicked picture; they pile up at the bottom of this section.
  const burst = useCallback((image: ImageData, clientX: number, clientY: number) => {
    const rect = section.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const base = Math.min(rect.width < 640 ? 80 : 130, rect.height * 0.16);
    const fresh = Array.from({ length: PER_CLICK }, (_, i) => {
      const width = base * (0.85 + Math.random() * 0.45);
      const landX = width / 2 + Math.random() * Math.max(0, rect.width - width);
      const landY = rect.height - width / 2 - Math.random() * base * 0.5;
      return {
        id: nextId.current++,
        src: image.src,
        style: {
          left: x,
          top: y,
          width,
          height: width,
          "--dx": `${landX - x}px`,
          "--dy": `${landY - y}px`,
          "--up": `${-60 - Math.random() * 160}px`,
          "--turn": `${(Math.random() - 0.5) * 50}deg`,
          "--time": `${1.3 + Math.random() * 0.5}s`,
          "--delay": `${i * 0.08}s`,
        } as CSSProperties,
      };
    });
    setPieces((current) => [...current, ...fresh].slice(-MAX_ON_SCREEN));
    setCounts((current) => ({ ...current, [image.alt]: (current[image.alt] ?? 0) + PER_CLICK }));
    setLast(image.alt);
  }, []);

  return (
    <section ref={section} aria-labelledby="home-sphere-title" className="relative flex h-[calc(100svh-84px)] min-h-[560px] flex-col overflow-hidden px-4 pb-10 pt-5 text-center">
      <style>{CSS}</style>
      {DECOR.map((friend, i) => {
        const image = IMAGES[FRUITS.length + friend.n - 1];
        return (
          <button
            key={friend.n}
            type="button"
            aria-label={`Drop more: ${image.alt}`}
            onClick={(e) => burst(image, e.clientX, e.clientY)}
            className={`absolute hidden aspect-square cursor-pointer lg:block ${friend.place} ${friend.size}`}
          >
            <span aria-hidden="true" className={`absolute inset-3 rounded-full blur-2xl ${friend.tint}`} />
            <img
              src={image.src}
              alt=""
              loading="lazy"
              className="decor-float relative size-full object-contain drop-shadow-xl"
              style={{ animationDelay: `${-i}s` }}
            />
          </button>
        );
      })}
      <h2 id="home-sphere-title" className="text-3xl sm:text-5xl font-black tracking-tight text-[#0b0f0d]">
        A little world of fruity fun
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-base font-medium text-zinc-600">
        Drag to spin it. Tap a fruit, a nut or a friend and watch them rain down. AI-generated pictures.
      </p>
      <p aria-live="polite" className="mt-2 flex min-h-9 items-center justify-center gap-3 text-lg font-black text-[#0b0f0d]">
        {last && (
          <span className="rounded-full border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-1">
            {last} × {counts[last]}
          </span>
        )}
        {pieces.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setPieces([]);
              setCounts({});
              setLast(null);
            }}
            className="relative z-20 rounded-full border-2 border-[#0b0f0d] bg-white px-4 py-1 text-sm font-black"
          >
            Clear
          </button>
        )}
      </p>
      <div ref={box} className="mx-auto mt-1 flex min-h-0 w-full max-w-[600px] flex-1 items-center justify-center">
        {size > 0 && (
          <SphereImageGrid
            images={IMAGES}
            containerSize={size}
            sphereRadius={size * 0.4}
            baseImageScale={0.3}
            dragSensitivity={0.8}
            momentumDecay={0.96}
            maxRotationSpeed={6}
            autoRotate
            autoRotateSpeed={0.2}
            onImageClick={burst}
            bare
          />
        )}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
        {pieces.map((piece) => (
          <img key={piece.id} src={piece.src} alt="" className="fruit-piece" style={piece.style} />
        ))}
      </div>
    </section>
  );
}
