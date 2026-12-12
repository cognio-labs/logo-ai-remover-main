/** Soft 3D particle figurines the video loader morphs through. */
export const PARTICLE_COUNT = 14000;

type Point = [number, number];
type Vec3 = [number, number, number];
type Random = () => number;
type Sample = { p: Vec3; n: Vec3 };
/** A solid part has volume of its own; a decal (eyes, stripes) sits on the surface below it. */
type Part = {
  weight: number;
  color?: string;
  sample: (random: Random, index: number, total: number) => Sample;
  height?: (x: number, y: number) => number | null;
  decal?: (random: Random, index: number, total: number) => Point;
};
export type ShapeTarget = {
  caption: string;
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  /** Particle size multiplier; lettering needs finer dots. */
  dot: number;
};

const TAU = Math.PI * 2;
const INK = "#2a1f3d";
const SKIN = "#ffd3b0";

function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const normalize = (x: number, y: number, z: number): Vec3 => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

/** Mostly the front surface, some of the back, some through the middle so it reads as filled. */
const side = (random: Random) => {
  const pick = random();
  return pick < 0.66 ? 1 : pick < 0.86 ? -1 : random() * 2 - 1;
};

/* ---------------------------------- solids --------------------------------- */

/** Ellipsoid. `z` moves it forward or back, `depth` is its half thickness. */
function blob(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  weight: number,
  color?: string,
  { turn = 0, z = 0, depth = Math.min(rx, ry) * 0.85 } = {},
): Part {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return {
    weight,
    color,
    sample: (random) => {
      const angle = random() * TAU;
      const reach = Math.sqrt(random());
      const u = Math.cos(angle) * reach;
      const v = Math.sin(angle) * reach;
      const face = side(random);
      const bulge = Math.sqrt(Math.max(0, 1 - reach * reach));
      const nx = u / rx;
      const ny = v / ry;
      return {
        p: [
          cx + u * rx * cos - v * ry * sin,
          cy + u * rx * sin + v * ry * cos,
          z + face * bulge * depth,
        ],
        n: normalize(
          nx * cos - ny * sin,
          nx * sin + ny * cos,
          ((face < 0 ? -1 : 1) * bulge) / depth,
        ),
      };
    },
    height: (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const d = ((dx * cos + dy * sin) / rx) ** 2 + ((dy * cos - dx * sin) / ry) ** 2;
      return d <= 1 ? z + Math.sqrt(1 - d) * depth : null;
    },
  };
}

/** Rounded tube between two points: arms, legs, stems. */
function capsule(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
  weight: number,
  color?: string,
  z = 0,
): Part {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ax = -(y2 - y1) / length;
  const ay = (x2 - x1) / length;
  return {
    weight,
    color,
    sample: (random) => {
      const t = random();
      const angle = random() * TAU;
      const across = Math.cos(angle);
      const front = Math.sin(angle);
      return {
        p: [
          x1 + (x2 - x1) * t + ax * across * radius,
          y1 + (y2 - y1) * t + ay * across * radius,
          z + front * radius,
        ],
        n: normalize(ax * across, ay * across, front),
      };
    },
    height: (x, y) => {
      const t = Math.max(
        0,
        Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / (length * length)),
      );
      const d = Math.hypot(x - x1 - (x2 - x1) * t, y - y1 - (y2 - y1) * t) / radius;
      return d <= 1 ? z + Math.sqrt(1 - d * d) * radius : null;
    },
  };
}

/** A triangle extruded into a pillow: thickest in the middle, closing at the edges. */
function wedge(
  a: Point,
  b: Point,
  c: Point,
  weight: number,
  color?: string,
  { z = 0, depth = 0.12 } = {},
): Part {
  const centre: Point = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
  return {
    weight,
    color,
    sample: (random) => {
      let u = random();
      let v = random();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const x = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v;
      const y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v;
      const profile = Math.pow(Math.max(0, 3 * Math.min(u, v, 1 - u - v)), 0.4);
      const face = side(random);
      return {
        p: [x, y, z + face * profile * depth],
        n: normalize((x - centre[0]) * 1.4, (y - centre[1]) * 1.4, face < 0 ? -0.7 : 0.7),
      };
    },
    height: (x, y) => {
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      return u >= 0 && v >= 0 && u + v <= 1
        ? z + Math.pow(3 * Math.min(u, v, 1 - u - v), 0.4) * depth
        : null;
    },
  };
}

/** Trapezoid for dresses, skirts and shirts. */
const panel = (
  top: number,
  bottom: number,
  halfTop: number,
  halfBottom: number,
  weight: number,
  color: string,
): Part[] => [
  wedge([-halfTop, top], [halfTop, top], [-halfBottom, bottom], weight / 2, color, { depth: 0.16 }),
  wedge([halfTop, top], [halfBottom, bottom], [-halfBottom, bottom], weight / 2, color, {
    depth: 0.16,
  }),
];

/** A cupped, pointed petal or leaf growing from `base`. */
function petal(
  base: Point,
  angle: number,
  length: number,
  width: number,
  color: string,
  rim: string,
  z = 0,
): Part[] {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const at = (t: number, across: number): Vec3 => {
    const half = width * Math.sin(Math.PI * Math.pow(t, 0.8)) * across;
    // The tip and edges curl toward the viewer
    return [
      base[0] + dx * length * t - dy * half,
      base[1] + dy * length * t + dx * half,
      z + 0.14 * across * across + 0.1 * t * t,
    ];
  };
  const area = length * width;
  return [
    {
      weight: area * 100,
      color,
      sample: (random) => {
        const across = random() * 2 - 1;
        const t = random();
        const p = at(t, across);
        p[2] += (random() - 0.5) * 0.05;
        return { p, n: normalize(dy * across * 0.8, -dx * across * 0.8, 0.8) };
      },
    },
    {
      weight: length * 12,
      color: rim,
      sample: (random) => {
        const p = at(random(), random() < 0.5 ? 1 : -1);
        p[2] += 0.02;
        return { p, n: [0, 0, 1] };
      },
    },
  ];
}

/** A round bloom layer whose outline follows `radius(angle)`, domed or cupped in z. */
function rosette(
  cx: number,
  cy: number,
  radius: (angle: number) => number,
  lift: (reach: number) => number,
  weight: number,
  color?: string,
): Part {
  return {
    weight,
    color,
    sample: (random) => {
      const angle = random() * TAU;
      const reach = Math.sqrt(random());
      const r = reach * radius(angle);
      const slope = (lift(Math.min(1, reach + 0.05)) - lift(Math.max(0, reach - 0.05))) * 5;
      return {
        p: [
          cx + Math.cos(angle) * r,
          cy + Math.sin(angle) * r,
          lift(reach) + (random() - 0.5) * 0.04,
        ],
        n: normalize(-Math.cos(angle) * slope, -Math.sin(angle) * slope, 1),
      };
    },
    height: (x, y) => {
      const angle = Math.atan2(y - cy, x - cx);
      const reach = Math.hypot(x - cx, y - cy) / (radius(angle) || 1);
      return reach <= 1 ? lift(reach) : null;
    },
  };
}

/* ---------------------------------- decals --------------------------------- */

const decal = (
  weight: number,
  color: string,
  point: (random: Random, index: number, total: number) => Point,
): Part => ({
  weight,
  color,
  decal: point,
  sample: () => ({ p: [0, 0, 0], n: [0, 0, 1] }),
});

const dot = (cx: number, cy: number, rx: number, ry: number, weight: number, color: string): Part =>
  decal(weight, color, (random) => {
    const angle = random() * TAU;
    const reach = Math.sqrt(random());
    return [cx + Math.cos(angle) * reach * rx, cy + Math.sin(angle) * reach * ry];
  });

const stroke = (
  path: (t: number) => Point,
  thickness: number,
  weight: number,
  color: string,
): Part =>
  decal(weight, color, (random) => {
    const [x, y] = path(random());
    return [x + (random() - 0.5) * thickness, y + (random() - 0.5) * thickness];
  });

const line = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  weight: number,
  color: string,
  thickness = 0.03,
) => stroke((t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t], thickness, weight, color);

const eyes = (x: number, y: number, radius: number, color = INK): Part[] =>
  [-x, x].flatMap((cx) => [
    dot(cx, y, radius, radius, 2.2, color),
    dot(cx + radius * 0.3, y + radius * 0.35, radius * 0.32, radius * 0.32, 0.4, "#ffffff"),
  ]);

const blush = (x: number, y: number, size = 0.09): Part[] =>
  [-x, x].map((cx) => dot(cx, y, size, size * 0.6, 1.4, "#ff8fab"));

const smile = (y: number, half = 0.11): Part =>
  stroke((t) => [-half + t * half * 2, y - Math.abs(Math.sin(t * TAU)) * 0.045], 0.022, 1.2, INK);

const grin = (y: number, half: number, color = INK): Part =>
  stroke((t) => [-half + t * half * 2, y - Math.sin(t * Math.PI) * half * 0.6], 0.025, 1.5, color);

/* --------------------------------- shapes ---------------------------------- */

/** Arms and legs shared by the family figurines. */
const limbs = (
  shoulder: number,
  hand: number,
  reach: number,
  hip: number,
  sleeve: string,
  trousers: string,
  leg = 0.11,
): Part[] =>
  [-1, 1].flatMap((s) => [
    capsule(s * reach * 0.55, shoulder, s * reach, hand, 0.075, 6, sleeve),
    blob(s * reach * 1.03, hand - 0.06, 0.07, 0.075, 2, SKIN),
    capsule(s * leg, hip, s * leg * 1.15, -0.9, 0.08, 6, trousers),
    blob(s * leg * 1.35, -0.94, 0.12, 0.065, 2.5, "#5c5480"),
  ]);

type Definition = { caption: string; palette: string[]; parts: () => Part[] };

const DEFINITIONS: Definition[] = [
  /* Animals */
  {
    caption: "Purring through frames",
    palette: ["#FF9DB0", "#F4658C"],
    parts: () => [
      wedge([-0.76, 0.14], [-0.7, 0.96], [-0.16, 0.54], 10),
      wedge([0.76, 0.14], [0.7, 0.96], [0.16, 0.54], 10),
      blob(0, -0.06, 0.76, 0.66, 66, undefined, { depth: 0.46 }),
      wedge([-0.63, 0.45], [-0.62, 0.76], [-0.36, 0.57], 2, "#ff5d8f", { z: 0.13, depth: 0.03 }),
      wedge([0.63, 0.45], [0.62, 0.76], [0.36, 0.57], 2, "#ff5d8f", { z: 0.13, depth: 0.03 }),
      ...eyes(0.3, 0.06, 0.11),
      dot(0, -0.16, 0.06, 0.04, 1, "#e8457a"),
      smile(-0.27),
      ...[-1, 1].flatMap((s) =>
        [-0.09, 0.02, 0.13].map((tilt) =>
          line(s * 0.36, -0.2 + tilt * 0.4, s * 0.98, -0.2 + tilt, 1.1, "#b04a6c", 0.018),
        ),
      ),
    ],
  },
  {
    caption: "Hopping along",
    palette: ["#FFC2D5", "#F78DAC"],
    parts: () => [
      blob(-0.3, 0.55, 0.17, 0.46, 12, undefined, { turn: 0.12 }),
      blob(0.3, 0.55, 0.17, 0.46, 12, undefined, { turn: -0.12 }),
      blob(0, -0.32, 0.66, 0.56, 60, undefined, { depth: 0.44 }),
      dot(-0.31, 0.62, 0.07, 0.3, 3, "#ff7fa5"),
      dot(0.31, 0.62, 0.07, 0.3, 3, "#ff7fa5"),
      ...eyes(0.25, -0.24, 0.095),
      ...blush(0.42, -0.45, 0.11),
      dot(0, -0.4, 0.065, 0.045, 1, "#ff5d8f"),
      smile(-0.52),
    ],
  },
  {
    caption: "Panda is on it",
    palette: ["#E4E8F2", "#A3AEC6"],
    parts: () => [
      blob(-0.58, 0.54, 0.28, 0.28, 10, "#4b5170"),
      blob(0.58, 0.54, 0.28, 0.28, 10, "#4b5170"),
      blob(0, -0.08, 0.8, 0.72, 68, undefined, { depth: 0.48 }),
      stroke(
        (t) => [-0.31 + Math.cos(t * TAU) * 0.16, 0.02 + Math.sin(t * TAU) * 0.2],
        0.09,
        6,
        "#3b405c",
      ),
      stroke(
        (t) => [0.31 + Math.cos(t * TAU) * 0.16, 0.02 + Math.sin(t * TAU) * 0.2],
        0.09,
        6,
        "#3b405c",
      ),
      ...eyes(0.3, 0.04, 0.095, "#0d0b16"),
      dot(0, -0.26, 0.11, 0.075, 2, INK),
      smile(-0.42),
    ],
  },
  {
    caption: "Chirp chirp, cleaning",
    palette: ["#FFD93D", "#F99B1C"],
    parts: () => [
      blob(0, -0.05, 0.72, 0.72, 68, undefined, { depth: 0.55 }),
      capsule(0, 0.62, -0.11, 0.9, 0.035, 1.5, "#ffe66d"),
      capsule(0, 0.62, 0.09, 0.93, 0.035, 1.5, "#ffe66d"),
      blob(-0.66, -0.2, 0.2, 0.3, 7, "#ffb72e", { turn: -0.5, z: 0.16 }),
      blob(0.66, -0.2, 0.2, 0.3, 7, "#ffb72e", { turn: 0.5, z: 0.16 }),
      ...eyes(0.27, 0.16, 0.095),
      wedge([-0.17, 0], [0.17, 0], [0, -0.22], 5, "#ff7a1a", { z: 0.6, depth: 0.09 }),
      capsule(-0.22, -0.72, -0.26, -0.95, 0.045, 1.5, "#ff9a2e"),
      capsule(0.22, -0.72, 0.26, -0.95, 0.045, 1.5, "#ff9a2e"),
    ],
  },
  {
    caption: "Swimming through pixels",
    palette: ["#7DE2FC", "#4D9DE0"],
    parts: () => [
      wedge([0.42, 0], [1, 0.48], [0.82, 0], 9),
      wedge([0.42, 0], [0.82, 0], [1, -0.48], 9),
      wedge([-0.35, 0.4], [0.2, 0.74], [0.24, 0.36], 7),
      blob(-0.18, 0, 0.74, 0.47, 70, undefined, { depth: 0.34 }),
      blob(-0.12, -0.18, 0.24, 0.12, 4, "#3f8fd8", { turn: -0.5, z: 0.32, depth: 0.05 }),
      dot(-0.55, 0.1, 0.11, 0.11, 3, INK),
      dot(-0.52, 0.14, 0.035, 0.035, 0.5, "#ffffff"),
      stroke((t) => [-0.28 + Math.sin(t * Math.PI) * 0.1, -0.3 + t * 0.6], 0.028, 2, "#2f7fc4"),
      stroke((t) => [-0.9 + t * 0.14, -0.1 - Math.sin(t * Math.PI) * 0.04], 0.022, 1, INK),
    ],
  },

  /* Family */
  {
    caption: "Papa is checking",
    palette: ["#6FA8FF", "#4D7CE0"],
    parts: () => [
      ...limbs(0.02, -0.38, 0.52, -0.42, "#4D96FF", "#6d6aa8", 0.14),
      ...panel(0.1, -0.46, 0.34, 0.27, 24, "#4D96FF"),
      blob(0, 0.52, 0.34, 0.36, 26, SKIN),
      blob(0, 0.8, 0.36, 0.17, 9, "#8a5a3b", { z: 0.04, depth: 0.32 }),
      wedge([0, 0.08], [-0.07, -0.26], [0.07, -0.26], 4, "#ff4d6d", { z: 0.2, depth: 0.03 }),
      wedge([-0.16, 0.16], [0, 0.06], [-0.03, 0.18], 1.2, "#ffffff", { z: 0.2, depth: 0.03 }),
      wedge([0.16, 0.16], [0, 0.06], [0.03, 0.18], 1.2, "#ffffff", { z: 0.2, depth: 0.03 }),
      ...eyes(0.13, 0.55, 0.048),
      stroke((t) => [-0.14 + t * 0.28, 0.4 + Math.sin(t * TAU) ** 2 * 0.03], 0.042, 2.5, "#6b4226"),
      grin(0.33, 0.07),
    ],
  },
  {
    caption: "Mummy is caring",
    palette: ["#FF7FAB", "#E8457A"],
    parts: () => [
      blob(0, 0.35, 0.44, 0.55, 18, "#8b5070", { z: -0.16, depth: 0.2 }),
      ...limbs(0, -0.36, 0.48, -0.6, "#ff5d8f", SKIN),
      ...panel(0.1, -0.68, 0.22, 0.52, 34, "#ff5d8f"),
      blob(0, 0.48, 0.31, 0.34, 24, SKIN),
      blob(0, 0.76, 0.32, 0.15, 7, "#8b5070", { z: 0.05, depth: 0.28 }),
      stroke((t) => [-0.17 + t * 0.34, 0.1 - Math.sin(t * Math.PI) * 0.12], 0.035, 3, "#ffd93d"),
      stroke((t) => [-0.44 + t * 0.88, -0.6], 0.05, 3, "#ffd93d"),
      ...eyes(0.12, 0.5, 0.046),
      ...blush(0.2, 0.4, 0.06),
      dot(0, 0.65, 0.028, 0.028, 0.6, "#e8235f"),
      grin(0.35, 0.08, "#c9184a"),
    ],
  },
  {
    caption: "Little girl, big smile",
    palette: ["#C9A7FF", "#A77BFF"],
    parts: () => [
      blob(-0.5, 0.36, 0.15, 0.27, 7, "#a8673f", { turn: -0.55 }),
      blob(0.5, 0.36, 0.15, 0.27, 7, "#a8673f", { turn: 0.55 }),
      ...limbs(-0.1, -0.4, 0.42, -0.55, "#c9a7ff", SKIN),
      ...panel(-0.02, -0.34, 0.2, 0.26, 12, "#c9a7ff"),
      ...panel(-0.34, -0.62, 0.26, 0.48, 16, "#ff9edb"),
      blob(0, 0.33, 0.36, 0.36, 30, SKIN),
      blob(0, 0.62, 0.36, 0.16, 8, "#a8673f", { z: 0.07, depth: 0.3 }),
      blob(-0.36, 0.52, 0.07, 0.07, 1.5, "#ff5d8f", { z: 0.14 }),
      blob(0.36, 0.52, 0.07, 0.07, 1.5, "#ff5d8f", { z: 0.14 }),
      ...eyes(0.13, 0.34, 0.058),
      ...blush(0.22, 0.22, 0.065),
      grin(0.19, 0.08),
    ],
  },
  {
    caption: "Little champ",
    palette: ["#7EDC8A", "#4FBF7A"],
    parts: () => [
      ...limbs(-0.12, -0.44, 0.43, -0.52, "#6BCB77", "#5b8bd9"),
      ...panel(-0.02, -0.55, 0.27, 0.25, 20, "#6BCB77"),
      stroke((t) => [-0.24 + t * 0.48, -0.26], 0.07, 3, "#ffffff"),
      blob(0, 0.32, 0.36, 0.36, 30, SKIN),
      blob(0, 0.6, 0.37, 0.17, 10, "#ff6b6b", { z: 0.05, depth: 0.32 }),
      capsule(0.12, 0.55, 0.52, 0.55, 0.045, 3, "#e8465a", 0.2),
      blob(0, 0.78, 0.05, 0.045, 0.8, "#ffd93d"),
      ...eyes(0.13, 0.33, 0.058),
      ...blush(0.22, 0.21, 0.065),
      grin(0.18, 0.09),
    ],
  },
  {
    caption: "Baby is giggling",
    palette: ["#A9D6FF", "#7FBBF5"],
    parts: () => [
      blob(0, -0.48, 0.27, 0.27, 18),
      ...[-1, 1].flatMap((s) => [
        capsule(s * 0.2, -0.4, s * 0.46, -0.52, 0.075, 4),
        blob(s * 0.51, -0.54, 0.07, 0.07, 1.5, SKIN),
        capsule(s * 0.12, -0.66, s * 0.34, -0.83, 0.09, 4),
        blob(s * 0.4, -0.86, 0.09, 0.075, 2, SKIN),
      ]),
      blob(-0.56, 0.22, 0.1, 0.13, 2.5, SKIN),
      blob(0.56, 0.22, 0.1, 0.13, 2.5, SKIN),
      blob(0, 0.26, 0.56, 0.52, 56, SKIN, { depth: 0.44 }),
      capsule(0, 0.76, 0.08, 0.93, 0.04, 2, "#a8673f"),
      capsule(0.08, 0.93, 0.18, 0.86, 0.035, 1.2, "#a8673f"),
      ...eyes(0.21, 0.29, 0.088),
      ...blush(0.36, 0.11, 0.1),
      dot(0, 0.02, 0.14, 0.09, 3.5, "#8EC5FC"),
      stroke(
        (t) => [Math.cos(t * TAU) * 0.055, -0.05 + Math.sin(t * TAU) * 0.055],
        0.025,
        2,
        "#ffd93d",
      ),
    ],
  },

  /* Flowers */
  {
    caption: "A rose for you",
    palette: ["#FF4D6D", "#C9184A"],
    parts: () => {
      // Stacked rose curves r = cos(kθ): each layer is smaller, higher and turned
      const layers: [number, number, string][] = [
        [0.64, 0, "#d11a4b"],
        [0.5, 0.7, "#ff4d6d"],
        [0.37, 1.4, "#e0305c"],
        [0.24, 2.1, "#ff6b85"],
      ];
      const outline = (size: number, turn: number) => (angle: number) =>
        size * (0.74 + 0.26 * Math.abs(Math.cos(2.5 * (angle + turn))));
      return [
        capsule(0, -0.1, -0.04, -0.98, 0.035, 5, "#4caf6a", -0.08),
        ...petal([-0.03, -0.66], 2.7, 0.55, 0.17, "#6BCB77", "#2f8f4e"),
        ...petal([-0.02, -0.5], 0.45, 0.55, 0.17, "#6BCB77", "#2f8f4e"),
        ...layers.flatMap(([size, turn, color], i) => {
          const radius = outline(size, turn);
          const lift = (reach: number) => i * 0.11 + reach * reach * 0.15;
          return [
            rosette(0, 0.33, radius, lift, size * 40, color),
            {
              weight: size * 9,
              color: "#ffb3c1",
              sample: (random: Random): Sample => {
                const angle = random() * TAU;
                const r = radius(angle);
                return {
                  p: [Math.cos(angle) * r, 0.33 + Math.sin(angle) * r, lift(1) + 0.02],
                  n: [0, 0, 1],
                };
              },
            },
          ];
        }),
        stroke(
          (t) => [Math.cos(t * 13) * t * 0.14, 0.33 + Math.sin(t * 13) * t * 0.14],
          0.024,
          6,
          "#ffd0da",
        ),
      ];
    },
  },
  {
    caption: "Soaking up the sun",
    palette: ["#FFE066", "#FF9F1C"],
    parts: () => [
      // Two rings of petals, rooted at the rim of the seed head
      ...Array.from({ length: 16 }, (_, k) => {
        const angle = (k / 16) * TAU;
        return petal(
          [Math.cos(angle) * 0.4, Math.sin(angle) * 0.4],
          angle,
          0.58,
          0.11,
          "#ffa51f",
          "#d97706",
          -0.2,
        );
      }).flat(),
      ...Array.from({ length: 16 }, (_, k) => {
        const angle = ((k + 0.5) / 16) * TAU;
        return petal(
          [Math.cos(angle) * 0.38, Math.sin(angle) * 0.38],
          angle,
          0.42,
          0.09,
          "#ffe066",
          "#e8940c",
          -0.12,
        );
      }).flat(),
      blob(0, 0, 0.44, 0.44, 34, "#7a3f10", { z: 0.08, depth: 0.2 }),
      // Fermat spiral of seeds, one golden angle apart
      decal(20, "#f0a02c", (random, index, total) => {
        const seed = Math.floor((index / total) * 150) + 0.5;
        const r = Math.sqrt(seed / 150) * 0.42;
        const angle = seed * ((137.5 * Math.PI) / 180);
        return [
          Math.cos(angle) * r + (random() - 0.5) * 0.022,
          Math.sin(angle) * r + (random() - 0.5) * 0.022,
        ];
      }),
    ],
  },
  {
    caption: "Tulips in bloom",
    palette: ["#FF8FAB", "#FF4D6D"],
    parts: () => [
      capsule(0, -0.1, 0, -0.98, 0.038, 6, "#4caf6a", -0.08),
      ...petal([0, -0.95], 2.0, 0.85, 0.15, "#6BCB77", "#2f8f4e", -0.06),
      ...petal([0, -0.95], 1.14, 0.85, 0.15, "#6BCB77", "#2f8f4e", 0),
      ...petal([0, -0.17], 1.57, 1.08, 0.3, "#e8456f", "#a81f4b", -0.14),
      ...petal([0, -0.14], 2.0, 0.92, 0.25, "#ff6f95", "#c92a5c", 0.02),
      ...petal([0, -0.14], 1.14, 0.92, 0.25, "#ff85a8", "#c92a5c", 0.08),
    ],
  },
  {
    caption: "Lotus calm",
    palette: ["#FF9FDB", "#E8489A"],
    parts: () => [
      ...[0.1, 0.62, 2.52, 3.04].flatMap((angle) =>
        petal([0, -0.4], angle, 1.0, 0.2, "#e75fa3", "#a82a72", -0.18),
      ),
      ...[0.95, 1.57, 2.19].flatMap((angle) =>
        petal([0, -0.4], angle, 1.16, 0.25, "#ff8fc8", "#c23885", -0.05),
      ),
      ...[0.36, 1.22, 1.92, 2.78].flatMap((angle) =>
        petal([0, -0.44], angle, 0.72, 0.19, "#ffc2e2", "#d4509a", 0.1),
      ),
      blob(0, -0.4, 0.2, 0.09, 4, "#ffd93d", { z: 0.3 }),
      ...[-0.6, -0.76].map((y, i) =>
        stroke(
          (t) => [(t * 2 - 1) * (0.9 - i * 0.3), y + Math.sin(t * 14) * 0.03],
          0.03,
          5,
          "#4fc3c9",
        ),
      ),
    ],
  },
  {
    caption: "Cherry blossom magic",
    palette: ["#FFB7CE", "#F06A98"],
    parts: () => {
      // Five rounded petals, each with a notch at its tip
      const radius = (angle: number) => {
        const local = ((((angle - Math.PI / 2) % (TAU / 5)) + TAU / 5) % (TAU / 5)) - TAU / 10;
        const fromTip = TAU / 10 - Math.abs(local);
        const body =
          0.95 * Math.pow(Math.max(0, Math.cos(((fromTip / (TAU / 10)) * Math.PI) / 2.15)), 0.45);
        return body - 0.17 * Math.exp(-((fromTip / 0.1) ** 2));
      };
      return [
        rosette(0, 0, radius, (reach) => reach * reach * 0.2 - 0.05, 80),
        ...[0, 1, 2, 3, 4].flatMap((k) => {
          const angle = Math.PI / 2 + ((k + 0.5) * TAU) / 5;
          return [line(0, 0, Math.cos(angle) * 0.7, Math.sin(angle) * 0.7, 1.6, "#f08bab", 0.012)];
        }),
        dot(0, 0, 0.15, 0.15, 5, "#ff5d8f"),
        ...Array.from({ length: 14 }, (_, k) => {
          const angle = (k / 14) * TAU;
          const r = k % 2 ? 0.34 : 0.25;
          return [
            line(0, 0, Math.cos(angle) * r, Math.sin(angle) * r, 0.5, "#e0487a", 0.012),
            dot(Math.cos(angle) * r, Math.sin(angle) * r, 0.036, 0.036, 0.7, "#ffd93d"),
          ];
        }).flat(),
      ];
    },
  },
];

/* --------------------------------- building -------------------------------- */

const rgb = (hex: string): Vec3 => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

/** Palette colour at `t`: 0 is the first stop, 1 the last. */
function gradient(palette: string[], t: number): Vec3 {
  const scaled = Math.max(0, Math.min(0.9999, t)) * (palette.length - 1);
  const index = Math.floor(scaled);
  const from = rgb(palette[index]);
  const to = rgb(palette[index + 1] ?? palette[index]);
  const mix = scaled - index;
  return [0, 1, 2].map((c) => from[c] + (to[c] - from[c]) * mix) as Vec3;
}

const emptyTarget = (caption: string, dotSize = 1): ShapeTarget => ({
  caption,
  positions: new Float32Array(PARTICLE_COUNT * 3),
  normals: new Float32Array(PARTICLE_COUNT * 3),
  colors: new Float32Array(PARTICLE_COUNT * 3),
  dot: dotSize,
});

/** Writes one particle, with ±8% colour jitter so surfaces don't look flat. */
function put(target: ShapeTarget, i: number, p: Vec3, n: Vec3, color: Vec3, random: Random): void {
  const jitter = 0.95 + random() * 0.1;
  target.positions.set(p, i * 3);
  target.normals.set(n, i * 3);
  target.colors.set([color[0] * jitter, color[1] * jitter, color[2] * jitter], i * 3);
}

function build({ caption, palette, parts }: Definition, seed: number): ShapeTarget {
  const random = seeded(seed);
  const list = parts();
  const solids = list.filter((part) => part.height);
  const totalWeight = list.reduce((sum, part) => sum + part.weight, 0);
  const target = emptyTarget(caption);
  let written = 0;
  let weightSoFar = 0;
  for (const part of list) {
    weightSoFar += part.weight;
    const end = Math.round((weightSoFar / totalWeight) * PARTICLE_COUNT);
    const size = end - written;
    for (let i = 0; i < size; i++, written++) {
      let { p, n } = part.sample(random, i, size);
      if (part.decal) {
        const [x, y] = part.decal(random, i, size);
        let z = 0;
        for (const solid of solids) z = Math.max(z, solid.height?.(x, y) ?? 0);
        p = [x, y, z + 0.04];
        n = [0, 0, 1];
      }
      put(
        target,
        written,
        p,
        n,
        part.color ? rgb(part.color) : gradient(palette, (0.8 - p[1]) / 1.6),
        random,
      );
    }
  }
  return target;
}

export function buildShapeTargets(): ShapeTarget[] {
  return DEFINITIONS.map((definition, index) => build(definition, 97 + index * 131));
}

/** A perfectly round Fibonacci sphere: the opening shape and the reset between figurines. */
export function buildSphereTarget(radius = 0.82, caption = "Warming up the magic"): ShapeTarget {
  const random = seeded(7);
  const target = emptyTarget(caption);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const y = 1 - ((i + 0.5) / PARTICLE_COUNT) * 2;
    const ring = Math.sqrt(1 - y * y);
    const angle = i * 2.39996323;
    const n: Vec3 = [Math.cos(angle) * ring, y, Math.sin(angle) * ring];
    const color = gradient(["#9B6BFF", "#4FA3F7", "#F472C8"], (1 - y) / 2);
    put(target, i, [n[0] * radius, n[1] * radius, n[2] * radius], n, color, random);
  }
  return target;
}

/** The small four-point sparkle everything collapses into when the video is ready. */
export function buildSparkleTarget(): ShapeTarget {
  const random = seeded(11);
  const target = emptyTarget("Done!", 0.9);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const angle = random() * TAU;
    const reach = Math.sqrt(random()) * 0.24;
    const p: Vec3 = [
      Math.cos(angle) ** 3 * reach,
      Math.sin(angle) ** 3 * reach,
      (random() - 0.5) * 0.05,
    ];
    put(target, i, p, [0, 0, 1], gradient(["#FFC21A", "#FF8A00"], reach / 0.24), random);
  }
  return target;
}

/** "Your video is ready" lettering, sampled from an offscreen canvas. */
export function buildMessageTarget(): ShapeTarget {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 220;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const points: Point[] = [];
  if (ctx) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 58px system-ui, sans-serif";
    ctx.fillText("Your video is ready ✨", 320, 70, 630);
    ctx.font = "700 42px system-ui, sans-serif";
    ctx.fillText("Thanks for waiting 💛", 320, 160, 630);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        if (data[(y * canvas.width + x) * 4 + 3] > 128)
          points.push([(x - 320) / 320, (110 - y) / 320]);
      }
    }
  }
  const random = seeded(13);
  const target = emptyTarget("All done!", 0.34);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const [x, y] = points.length
      ? points[Math.floor((i * points.length) / PARTICLE_COUNT)]
      : [0, 0];
    const p: Vec3 = [
      x + (random() - 0.5) * 0.004,
      y + (random() - 0.5) * 0.004,
      (random() - 0.5) * 0.04,
    ];
    put(target, i, p, [0, 0, 1], gradient(["#4D8C00", "#00876A"], (x + 1) / 2), random);
  }
  return target;
}
