/** One small canvas for the paper bomb and the heading sparkles. It only animates while something is alive. */
type Bit = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  angle: number;
  age: number;
  life: number;
  color: string;
  paper: boolean;
};

const PAPER = ["#d0f471", "#a8e6d0", "#ffffff", "#0b0f0d"];
const GLOW = ["#b7e34a", "#7fd3b6", "#d0f471"];

export function createFx(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  let bits: Bit[] = [];
  let frame = 0;
  let last = 0;

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const draw = (now: number) => {
    if (!ctx) return;
    const step = Math.min((now - last) / 16.7, 3);
    last = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter((bit) => (bit.age += step) < bit.life);
    for (const bit of bits) {
      if (bit.age < 0) continue; // still waiting to appear
      const left = 1 - bit.age / bit.life;
      bit.x += bit.vx * step;
      bit.y += bit.vy * step;
      bit.angle += bit.spin * step;
      ctx.save();
      ctx.translate(bit.x, bit.y);
      ctx.fillStyle = bit.color;
      if (bit.paper) {
        bit.vx *= 0.965;
        bit.vy = bit.vy * 0.965 + 0.16 * step;
        ctx.globalAlpha = Math.min(1, left * 2);
        ctx.rotate(bit.angle);
        ctx.fillRect(
          -bit.size / 2,
          -bit.size / 4,
          bit.size,
          (bit.size / 2) * Math.cos(bit.angle * 2),
        );
      } else {
        // A four-point twinkle that fades in and out.
        ctx.globalAlpha = Math.sin(Math.PI * (bit.age / bit.life)) * 0.85;
        const r = bit.size;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.fill();
      }
      ctx.restore();
    }
    frame = bits.length ? requestAnimationFrame(draw) : 0;
  };

  const run = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };

  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

  resize();
  addEventListener("resize", resize, { passive: true });

  return {
    /** Paper pieces from one point. */
    burst(x: number, y: number, count = 28) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 5;
        bits.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3,
          size: 6 + Math.random() * 7,
          spin: (Math.random() - 0.5) * 0.3,
          angle,
          age: 0,
          life: 55 + Math.random() * 35,
          color: pick(PAPER),
          paper: true,
        });
      }
      run();
    },
    /** A few twinkles around a heading, one time. */
    sparkle(box: DOMRect, count = 22) {
      for (let i = 0; i < count; i++) {
        bits.push({
          x: box.left + Math.random() * box.width,
          y: box.top + Math.random() * box.height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -0.15 - Math.random() * 0.25,
          size: 3 + Math.random() * 5,
          spin: 0,
          angle: 0,
          age: -Math.random() * 60,
          life: 60 + Math.random() * 50,
          color: pick(GLOW),
          paper: false,
        });
      }
      run();
    },
    destroy() {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
      bits = [];
    },
  };
}

/** Thin glass panes that slide apart and fade over a picture. Added to <body>, so React's tree is untouched. */
export function shatter(target: Element) {
  const box = target.getBoundingClientRect();
  if (box.width < 120) return;
  const layer = document.createElement("div");
  layer.className = "lux-glass";
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    left: `${box.left + scrollX}px`,
    top: `${box.top + scrollY}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    borderRadius: getComputedStyle(target).borderRadius,
  });
  const panes = [
    "0 0, 42% 0, 30% 46%, 0 38%",
    "42% 0, 100% 0, 100% 30%, 58% 40%, 30% 46%",
    "0 38%, 30% 46%, 44% 100%, 0 100%",
    "30% 46%, 58% 40%, 70% 100%, 44% 100%",
    "58% 40%, 100% 30%, 100% 74%, 70% 100%",
    "100% 74%, 100% 100%, 70% 100%",
  ];
  panes.forEach((points, index) => {
    const pane = document.createElement("i");
    pane.style.clipPath = `polygon(${points})`;
    layer.appendChild(pane);
    const x = (index % 2 ? 1 : -1) * (10 + index * 5);
    pane.animate(
      [
        { opacity: 1, transform: "none" },
        {
          opacity: 0,
          transform: `translate(${x}px, ${index * 6 - 12}px) rotate(${x / 14}deg) scale(1.05)`,
        },
      ],
      { duration: 900, delay: index * 45, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" },
    );
  });
  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 1300);
}
