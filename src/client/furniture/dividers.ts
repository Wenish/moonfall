/**
 * The divider and the gate of every set, in that set's colors and shapes. Each runs along X through the middle of its tile and
 * reaches both edges, so a row of them joins up. Everything sits around z = 0, so it looks the same from both sides.
 * A gate's posts stand outside its hinges at x = ±0.34, and a leaf reaches from its hinge at x = 0 to x = 0.33.
 */
import { PALETTE } from "../style.js";
import { CREAM, FLAT, SIDEWAYS, ball, both, box, cone, gem, glow, grid, pair, ring, strand, tube, type MaterialKind, type Part, type SetModels, type V3 } from "./kit.js";

const SPAN = 0.9, POST = 0.395, LEAF = 0.33;
type XY = [number, number];

/** A box standing on `low`. */
const slab = (color: number, x: number, low: number, w: number, h: number, d: number, kind: MaterialKind = "painted", turn?: V3): Part => box(color, [x, low + h / 2, 0], [w, h, d], kind, turn);
/** A rail across the whole tile. */
const rail = (color: number, y: number, h: number, d: number, kind: MaterialKind = "painted"): Part => box(color, [0, y, 0], [SPAN, h, d], kind);
/** An upright round post from `low` to `high`. */
const post = (color: number, x: number, low: number, high: number, w: number, kind: MaterialKind = "painted"): Part => tube(color, [x, (low + high) / 2, 0], [w, high - low, w], kind);
/** A round bar lying along X. */
const across = (color: number, x: number, y: number, long: number, w: number, kind: MaterialKind = "metal"): Part => tube(color, [x, y, 0], [w, long, w], kind, SIDEWAYS);
/** A disc that faces front and back. */
const disc = (color: number, x: number, y: number, w: number, d: number, kind: MaterialKind = "ceramic", h = w): Part => tube(color, [x, y, 0], [w, Math.max(0.02, d), h], kind, FLAT);
/** A ring that faces front and back, `thick` in section. */
const hoop = (color: number, x: number, y: number, w: number, thick: number, kind: MaterialKind = "ceramic", h = w): Part => ring(color, [x, y, 0], [w, thick / 0.14, h], kind, FLAT);
/** A lozenge. */
const lozenge = (color: number, x: number, y: number, s: number, d: number, kind: MaterialKind = "metal"): Part => box(color, [x, y, 0], [s * 0.71, s * 0.71, d], kind, [0, 0, Math.PI / 4]);
/** A beam from `a` to `b` in the plane of the wall. */
function beam(color: number, a: XY, b: XY, w: number, d: number, kind: MaterialKind = "painted", shape: "box" | "tube" = "box", over = 0.4): Part {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return [shape, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [w, Math.hypot(dx, dy) + w * over, d], [0, 0, -Math.atan2(dx, dy)], undefined, kind];
}
const chain = (color: number, points: XY[], w: number, d: number, kind: MaterialKind = "painted", shape: "box" | "tube" = "box"): Part[] =>
  points.slice(1).map((b, i) => beam(color, points[i], b, w, d, kind, shape));
/** A round arch between the two posts of a gate. */
const arch = (color: number, spring: number, rise: number, w: number, d: number, kind: MaterialKind = "painted", shape: "box" | "tube" = "box", steps = 8): Part[] =>
  chain(color, Array.from({ length: steps + 1 }, (_, i): XY => { const a = Math.PI * (i / steps); return [-Math.cos(a) * POST, spring + Math.sin(a) * rise]; }), w, d, kind, shape);
/** A pointed arch between the two posts of a gate. */
const pointed = (color: number, spring: number, rise: number, w: number, d: number, kind: MaterialKind = "stone"): Part[] =>
  both((s) => chain(color, [[s * POST, spring], [s * POST * 0.62, spring + rise * 0.58], [0, spring + rise]], w, d, kind));
/** A smooth curve through points in the plane of the wall. */
const curve = (color: number, points: XY[], w: number, to = w): Part[] => strand(color, points.map(([x, y]): V3 => [x, y, 0]), w, to, "bone");
/** A crystal growing from a point. */
function shard(color: number, x: number, y: number, tall: number, wide: number, lean = 0, deep = wide, light?: number): Part {
  const long = Math.hypot(lean, 1), dx = lean / long, dy = 1 / long, half = tall * 0.42;
  return ["gem", color, [x + dx * half, y + dy * half, 0], [wide, tall, deep], [0, 0, -Math.asin(dx)], light, light ? undefined : "crystal"];
}

/** The frame of a leaf: two stiles and rails at these heights. */
const frame = (color: number, low: number, high: number, rails: number[], kind: MaterialKind = "painted", w = 0.04, d = 0.05, railColor = color): Part[] => [
  slab(color, w / 2, low, w, high - low, d, kind),
  slab(color, LEAF - w / 2, low, w, high - low, d, kind),
  ...rails.map((y) => box(railColor, [LEAF / 2, y, 0], [LEAF - w, w, d * 0.85], kind)),
];
/** Two hinges on a leaf. */
const hinges = (color: number, low: number, high: number): Part[] => [low, high].map((y) => post(color, 0.012, y - 0.035, y + 0.035, 0.06, "metal"));
/** Where a gate's posts stand. */
const posts = (make: (x: number, side: number) => Part[]): Part[] => both((s) => make(s * POST, s));

// ---- Café

const CAFE_WOOD = 0x8a5478, CAFE_DARK = 0x4e3a68, CAFE_IRON = 0x6a5e8e, CAFE_BRASS = 0xdca45a, ENAMEL = 0x2aa898, CARAMEL = 0xdc8c48, CAFE_VELVET = 0xa03e74, CAFE_MOON = 0xf0dcb0;
const { amber: LAMP } = PALETTE;

const CAFE_DIVIDER: Part[] = [
  rail(CAFE_DARK, 0.04, 0.08, 0.16),
  rail(CAFE_BRASS, 0.09, 0.02, 0.17, "metal"),
  rail(ENAMEL, 0.24, 0.2, 0.06, "ceramic"),
  rail(CAFE_BRASS, 0.35, 0.03, 0.08, "metal"),
  ...grid(6, 0.15).map((x, i) => post(i % 2 ? CAFE_BRASS : CARAMEL, x, 0.35, 0.8, 0.035, i % 2 ? "metal" : "painted")),
  rail(CAFE_BRASS, 0.58, 0.025, 0.05, "metal"),
  rail(CARAMEL, 0.82, 0.07, 0.13),
  rail(CAFE_BRASS, 0.78, 0.015, 0.1, "metal"),
  slab(CAFE_WOOD, 0, 0, 0.1, 0.9, 0.18),
  slab(CAFE_BRASS, 0, 0.9, 0.12, 0.03, 0.2, "metal"),
  ball(CAFE_BRASS, [0, 0.97, 0], [0.09, 0.09, 0.09], "metal"),
  disc(CREAM, 0, 0.24, 0.12, 0.2),
  disc(CAFE_VELVET, 0, 0.24, 0.07, 0.21, "cloth"),
];

const CAFE_GATE: Part[] = [
  ...posts((x) => [
    slab(CAFE_DARK, x, 0, 0.11, 0.12, 0.2),
    slab(CAFE_BRASS, x, 0.12, 0.11, 0.025, 0.2, "metal"),
    slab(CAFE_WOOD, x, 0.14, 0.09, 1.16, 0.14),
    slab(ENAMEL, x, 0.3, 0.05, 0.8, 0.16, "ceramic"),
    slab(CAFE_BRASS, x, 1.28, 0.11, 0.04, 0.18, "metal"),
  ]),
  ...arch(CARAMEL, 1.31, 0.26, 0.07, 0.12),
  ...arch(CAFE_BRASS, 1.31, 0.2, 0.025, 0.14, "metal"),
  // a little sign with a moon
  disc(CAFE_BRASS, 0, 1.39, 0.2, 0.05, "metal"),
  disc(CAFE_DARK, 0, 1.39, 0.16, 0.065, "painted"),
  disc(CAFE_MOON, -0.015, 1.39, 0.1, 0.075),
  disc(CAFE_DARK, 0.018, 1.405, 0.08, 0.085, "painted"),
  post(CAFE_BRASS, 0, 1.48, 1.64, 0.03, "metal"),
  glow("ball", LAMP, [0, 1.68, 0], [0.1, 0.1, 0.1], 1.3),
  cone(ENAMEL, [0, 1.75, 0], [0.16, 0.08, 0.16], "ceramic"),
];

const CAFE_LEAF: Part[] = [
  ...frame(CAFE_WOOD, 0.06, 0.84, [0.1, 0.36, 0.8], "painted", 0.04, 0.05, CAFE_BRASS),
  slab(ENAMEL, LEAF / 2, 0.12, LEAF - 0.06, 0.22, 0.03, "ceramic"),
  ...[0.1, 0.165, 0.23].map((x) => post(CARAMEL, x, 0.36, 0.8, 0.03)),
  box(CAFE_BRASS, [LEAF / 2, 0.58, 0], [LEAF - 0.04, 0.022, 0.04], "metal"),
  box(CARAMEL, [LEAF / 2, 0.84, 0], [LEAF, 0.05, 0.07]),
  disc(CREAM, LEAF / 2, 0.23, 0.1, 0.045),
  disc(CAFE_VELVET, LEAF / 2, 0.23, 0.055, 0.055, "cloth"),
  ...hinges(CAFE_IRON, 0.2, 0.7),
];

// ---- Legends

const INDIGO = 0x5a48c0, NIGHT = 0x3a2c80, LILAC = 0x9a82f0, GOLD = 0xf0b048, BRONZE = 0xc0803e, MOON = 0xffe6b0, ROSE = 0xd0408a;
const { pink: PINK, violet: VIOLET } = PALETTE;

/** The Legends' mark: a crescent in a gold ring, seen from both sides. */
const mark = (x: number, y: number, size: number, d: number): Part[] => [
  disc(GOLD, x, y, size, d, "metal"),
  disc(NIGHT, x, y, size * 0.82, d + 0.01, "painted"),
  disc(MOON, x - size * 0.05, y, size * 0.6, d + 0.02),
  disc(NIGHT, x + size * 0.08, y + size * 0.06, size * 0.5, d + 0.03, "painted"),
];
const star = (color: number, x: number, y: number, size: number, d: number, light?: number): Part[] => [0, 1, 2, 3].map((i): Part => {
  const a = (i * Math.PI) / 2;
  return ["cone", color, [x + Math.sin(a) * size * 0.25, y + Math.cos(a) * size * 0.25, 0], [size * 0.3, size * 0.5, d], [0, 0, -a], light, light ? undefined : "metal"];
});

/** One stanchion in the middle, and the rope sagging to the edges, where the next one's rope meets it. */
const LEGENDS_DIVIDER: Part[] = [
  post(NIGHT, 0, 0, 0.04, 0.24, "stone"),
  post(GOLD, 0, 0.04, 0.065, 0.21, "metal"),
  cone(INDIGO, [0, 0.11, 0], [0.18, 0.1, 0.18], "stone"),
  post(GOLD, 0, 0.1, 0.84, 0.055, "metal"),
  post(INDIGO, 0, 0.3, 0.62, 0.07, "painted"),
  post(GOLD, 0, 0.28, 0.31, 0.09, "metal"),
  post(GOLD, 0, 0.61, 0.64, 0.09, "metal"),
  post(BRONZE, 0, 0.78, 0.82, 0.1, "metal"),
  ball(GOLD, [0, 0.9, 0], [0.13, 0.13, 0.13], "metal"),
  gem(PINK, [0, 1.0, 0], [0.06, 0.1, 0.06], "crystal"),
  ...both((s) => [
    ...curve(ROSE, Array.from({ length: 6 }, (_, i): XY => { const t = i / 5; return [s * (0.05 + t * 0.36), 0.56 + 0.24 * (1 - t) ** 2]; }), 0.055),
    across(GOLD, s * 0.065, 0.795, 0.04, 0.07),
    across(ROSE, s * 0.425, 0.56, 0.05, 0.055, "cloth"),
  ]),
];

const LEGENDS_GATE: Part[] = [
  ...posts((x) => [
    slab(NIGHT, x, 0, 0.11, 0.06, 0.22, "stone"),
    slab(GOLD, x, 0.06, 0.11, 0.025, 0.2, "metal"),
    slab(INDIGO, x, 0.085, 0.1, 0.12, 0.17, "stone"),
    slab(INDIGO, x, 0.2, 0.085, 1.1, 0.12),
    slab(GOLD, x, 0.24, 0.03, 1.02, 0.14, "metal"),
    slab(GOLD, x, 1.28, 0.11, 0.05, 0.18, "metal"),
    ball(GOLD, [x, 1.38, 0], [0.1, 0.1, 0.1], "metal"),
    cone(GOLD, [x, 1.5, 0], [0.06, 0.16, 0.06], "metal"),
  ]),
  ...arch(GOLD, 1.31, 0.32, 0.06, 0.1, "metal", "box", 6),
  ...arch(LILAC, 1.31, 0.25, 0.03, 0.12, "painted", "box", 6),
  ...mark(0, 1.42, 0.22, 0.05),
  post(GOLD, 0, 1.52, 1.68, 0.03, "metal"),
  ...star(MOON, 0, 1.74, 0.16, 0.04, 1.1),
];

const LEGENDS_LEAF: Part[] = [
  ...frame(GOLD, 0.05, 1.0, [0.08, 0.4, 0.96], "metal", 0.035, 0.05),
  slab(INDIGO, LEAF / 2, 0.1, LEAF - 0.06, 0.28, 0.03),
  ...[0.09, 0.165, 0.24].flatMap((x, i) => [
    post(GOLD, x, 0.4, 1.04 + (i === 2 ? 0.08 : i * 0.04), 0.028, "metal"),
    cone(GOLD, [x, 1.08 + (i === 2 ? 0.08 : i * 0.04), 0], [0.045, 0.08, 0.045], "metal"),
  ]),
  hoop(GOLD, LEAF / 2, 0.68, 0.2, 0.025, "metal"),
  ...mark(LEAF / 2, 0.24, 0.16, 0.04),
  gem(VIOLET, [LEAF / 2, 0.68, 0], [0.07, 0.1, 0.05], "crystal"),
  ...hinges(BRONZE, 0.2, 0.85),
];

// ---- Retro Pop

const ORANGE = 0xff8a2c, DEEP = 0xe0602a, CYAN = 0x2ed2e4, TEAL = 0x1a94b4, VANILLA = 0xffe4b8, LEMON = 0xffd04a, BUBBLE = 0xff6aa8, PLUM = 0x3c2650;
const P: MaterialKind = "ceramic";
const target = (x: number, y: number, w: number, d: number, a = VANILLA, b = CYAN, c = ORANGE): Part[] => [
  disc(a, x, y, w, d), disc(b, x, y, w * 0.66, d + 0.01), disc(c, x, y, w * 0.32, d + 0.02),
];

/** Round windows in a panel of bright plastic. */
const POP_DIVIDER: Part[] = [
  rail(TEAL, 0.05, 0.1, 0.2, P),
  rail(VANILLA, 0.12, 0.04, 0.16, P),
  rail(ORANGE, 0.21, 0.14, 0.12, P),
  rail(ORANGE, 0.58, 0.12, 0.12, P),
  rail(ORANGE, 0.94, 0.12, 0.12, P),
  across(VANILLA, 0, 1.0, SPAN, 0.1, P),
  ...grid(3, 0.3).flatMap((x, i) => [
    hoop(i % 2 ? LEMON : CYAN, x, 0.4, 0.21, 0.055),
    hoop(i % 2 ? BUBBLE : VANILLA, x, 0.76, 0.21, 0.055),
    slab(ORANGE, x - 0.125, 0.27, 0.05, 0.62, 0.11, P),
    slab(ORANGE, x + 0.125, 0.27, 0.05, 0.62, 0.11, P),
  ]),
  ...target(0, 0.58, 0.12, 0.13, VANILLA, TEAL, LEMON),
];

const POP_GATE: Part[] = [
  ...posts((x) => [
    post(TEAL, x, 0, 0.08, 0.11, P),
    post(ORANGE, x, 0.08, 1.3, 0.1, P),
    post(VANILLA, x, 0.4, 0.46, 0.11, P),
    post(CYAN, x, 0.9, 0.96, 0.11, P),
    ball(LEMON, [x, 1.3, 0], [0.11, 0.11, 0.11], P),
  ]),
  ...arch(ORANGE, 1.3, 0.3, 0.1, 0.1, P, "tube"),
  // a smiling face over the way
  disc(LEMON, 0, 1.5, 0.3, 0.08),
  hoop(CYAN, 0, 1.5, 0.3, 0.04),
  ...pair((s) => box(PLUM, [s * 0.05, 1.54, 0], [0.03, 0.05, 0.1], P)),
  ...chain(PLUM, [[-0.07, 1.47], [-0.03, 1.435], [0.03, 1.435], [0.07, 1.47]], 0.022, 0.1, P),
  ball(BUBBLE, [0, 1.72, 0], [0.1, 0.1, 0.1], P),
];

const POP_LEAF: Part[] = [
  slab(ORANGE, LEAF / 2, 0.08, LEAF, 0.8, 0.05, P),
  disc(ORANGE, LEAF / 2, 0.88, LEAF, 0.048, P, 0.2),
  across(VANILLA, LEAF / 2, 0.52, LEAF, 0.065, P),
  slab(TEAL, LEAF / 2, 0.06, LEAF, 0.06, 0.06, P),
  disc(CYAN, LEAF / 2, 0.7, 0.2, 0.06),
  disc(VANILLA, LEAF / 2, 0.7, 0.13, 0.07),
  disc(LEMON, LEAF / 2, 0.7, 0.06, 0.08),
  slab(DEEP, LEAF / 2, 0.2, 0.22, 0.3, 0.06, P),
  disc(BUBBLE, LEAF / 2, 0.35, 0.12, 0.07),
  ...hinges(0xd0c8ec, 0.22, 0.8),
];

// ---- Steel Loft

const CHROME = 0xf0f6ff, STEEL = 0x9aa8c0, IRON = 0x5e6680, BLACK = 0x3c4052, CONCRETE = 0xc0b4ac, CONCRETE_LO = 0x9a8e88, LOFT_TEAL = 0x20c0b4, LOFT_TEAL_LO = 0x158a86, GLASS = 0x7cd0e0, GLINT = 0xe4fbff;
const collar = (x: number, y: number, thick: number, turn?: V3): Part => tube(LOFT_TEAL, [x, y, 0], [thick * 1.4, 0.05, thick * 1.4], "ceramic", turn);
const glint = (x: number, y: number, long: number, d: number): Part[] => [
  box(GLINT, [x, y, 0], [0.03, long, d], "crystal", [0, 0, -0.6]),
  box(GLINT, [x + 0.06, y - 0.02, 0], [0.014, long * 0.8, d], "crystal", [0, 0, -0.6]),
];

/** A frame of pipes with glass below and an open view above. */
const LOFT_DIVIDER: Part[] = [
  rail(CONCRETE_LO, 0.04, 0.08, 0.2, "stone"),
  rail(CONCRETE, 0.14, 0.12, 0.16, "stone"),
  ...grid(3, 0.045).map((dy) => box(BLACK, [0.25, 0.14 + dy * 0.7, 0], [0.16, 0.014, 0.17])),
  across(CHROME, 0, 0.22, SPAN, 0.045),
  across(CHROME, 0, 0.62, SPAN, 0.045),
  across(CHROME, 0, 1.0, SPAN, 0.05),
  rail(GLASS, 0.42, 0.38, 0.025, "crystal"),
  rail(LOFT_TEAL_LO, 0.26, 0.04, 0.035, "crystal"),
  ...glint(-0.22, 0.44, 0.2, 0.035),
  ...glint(0.2, 0.44, 0.2, 0.035),
  post(CHROME, 0, 0.2, 1.04, 0.055, "metal"),
  collar(0, 0.22, 0.055), collar(0, 0.62, 0.055), collar(0, 1.0, 0.055),
  ...pair((s) => post(STEEL, s * 0.225, 0.62, 1.0, 0.025, "metal")),
  across(STEEL, 0, 0.81, SPAN, 0.025),
];

const LOFT_GATE: Part[] = [
  ...posts((x) => [
    slab(CONCRETE, x, 0, 0.11, 0.14, 0.2, "stone"),
    post(CHROME, x, 0.14, 1.36, 0.07, "metal"),
    collar(x, 0.2, 0.07), collar(x, 1.3, 0.07),
    ...[0.3, 0.8].map((y) => post(IRON, x, y - 0.04, y + 0.04, 0.1, "metal")),
  ]),
  across(CHROME, 0, 1.36, 0.86, 0.07),
  ...both((s) => [beam(STEEL, [s * POST, 1.3], [s * 0.26, 1.36], 0.03, 0.03, "metal", "tube")]),
  collar(0, 1.36, 0.07, SIDEWAYS),
  slab(CONCRETE, 0, 1.39, 0.3, 0.12, 0.06, "stone"),
  ...grid(3, 0.03).map((dy) => box(LOFT_TEAL_LO, [0, 1.45 + dy, 0], [0.2, 0.014, 0.07], "ceramic")),
];

const LOFT_LEAF: Part[] = [
  post(CHROME, 0.025, 0.06, 0.96, 0.045, "metal"),
  post(CHROME, LEAF - 0.032, 0.06, 0.96, 0.045, "metal"),
  ...[0.1, 0.5, 0.93].map((y) => across(CHROME, LEAF / 2, y, LEAF - 0.04, 0.04)),
  slab(GLASS, LEAF / 2, 0.12, LEAF - 0.08, 0.36, 0.02, "crystal"),
  ...glint(LEAF / 2 - 0.03, 0.3, 0.16, 0.03),
  beam(STEEL, [0.05, 0.52], [LEAF - 0.05, 0.91], 0.028, 0.028, "metal", "tube"),
  collar(0.025, 0.5, 0.045), collar(LEAF - 0.032, 0.5, 0.045),
  ...[0.3, 0.8].map((y) => post(IRON, 0.02, y - 0.05, y + 0.05, 0.07, "metal")),
  slab(LOFT_TEAL, LEAF - 0.07, 0.56, 0.03, 0.14, 0.06, "ceramic"),
];

// ---- Mosshara Cabin

const BARK = 0x9a6048, WOOD = 0xc07a42, PLANK = 0xdc9a56, CUT = 0xf6cc8a, GRAIN = 0xb87848, MOSS = 0x78c84a, MOSS2 = 0x3f8c4c, SPORE = 0xb4ff6a, STEM = 0xe8dcc8, BERRY = 0xd0504a, CABIN_IRON = 0x6a6484;
const moss = (x: number, y: number, w: number, d: number, h = 0.05): Part[] => [
  ball(MOSS2, [x, y, 0], [w, h, d], "cloth"),
  ball(MOSS, [x + w * 0.1, y + h * 0.2, 0], [w * 0.6, h * 0.8, d * 0.7], "cloth"),
];
const shroom = (x: number, y: number, size = 1): Part[] => [
  post(STEM, x, y, y + 0.09 * size, 0.03 * size),
  glow("ball", SPORE, [x, y + 0.09 * size, 0], [0.1 * size, 0.05 * size, 0.1 * size], 1.1),
];
/** An upright log with its cut end on top. */
const log = (x: number, high: number, w: number): Part[] => [
  post(BARK, x, 0, high, w),
  tube(CUT, [x, high + 0.002, 0], [w * 0.8, 0.008, w * 0.8]),
  tube(GRAIN, [x, high + 0.006, 0], [w * 0.4, 0.008, w * 0.4]),
];
/** A log's cut end seen through the wall. */
const knot = (x: number, y: number, w: number, d: number): Part[] => [disc(CUT, x, y, w, d, "painted"), disc(GRAIN, x, y, w * 0.45, d + 0.01, "painted")];

const CABIN_DIVIDER: Part[] = [
  ...log(0, 0.92, 0.16),
  across(WOOD, 0, 0.3, SPAN, 0.1, "painted"),
  across(PLANK, 0, 0.68, SPAN, 0.1, "painted"),
  ...[-0.3, 0.3].flatMap((x, i) => [
    slab(i ? PLANK : WOOD, x, 0, 0.1, 0.84 + i * 0.04, 0.06),
    cone(i ? PLANK : WOOD, [x, 0.89 + i * 0.04, 0], [0.1, 0.1, 0.06]),
  ]),
  ...knot(0, 0.5, 0.09, 0.17),
  ...moss(-0.2, 0.73, 0.22, 0.12),
  ...moss(0.18, 0.35, 0.18, 0.12),
  ...moss(0, 0.03, 0.3, 0.22, 0.06),
  ...shroom(0.14, 0, 1.1), ...shroom(-0.13, 0, 0.8),
  ball(BERRY, [-0.24, 0.77, 0], [0.05, 0.05, 0.05], "ceramic"),
];

const CABIN_GATE: Part[] = [
  ...posts((x) => [
    ...log(x, 1.42, 0.11),
    ...moss(x, 0.03, 0.11, 0.2, 0.06),
    post(CABIN_IRON, x, 0.5, 0.54, 0.11, "metal"),
  ]),
  across(BARK, 0, 1.33, 0.86, 0.1, "painted"),
  ...moss(-0.22, 1.38, 0.2, 0.12),
  ...moss(0.22, 1.38, 0.2, 0.12),
  ...shroom(-0.22, 1.39, 1.2), ...shroom(0.22, 1.39, 0.9),
  slab(PLANK, 0, 1.37, 0.18, 0.12, 0.04),
  disc(MOSS2, 0, 1.43, 0.07, 0.05, "cloth"),
];

const CABIN_LEAF: Part[] = [
  ...[0, 1, 2, 3].flatMap((i) => {
    const x = 0.04 + i * 0.083, top = 0.78 + i * 0.04, color = i % 2 ? PLANK : WOOD;
    return [slab(color, x, 0.06, 0.075, top - 0.06, 0.04), cone(color, [x, top + 0.04, 0], [0.075, 0.09, 0.04])];
  }),
  box(BARK, [LEAF / 2, 0.22, 0], [LEAF, 0.06, 0.065]),
  box(BARK, [LEAF / 2, 0.66, 0], [LEAF, 0.06, 0.065]),
  beam(BARK, [0.05, 0.25], [LEAF - 0.05, 0.63], 0.05, 0.06),
  ...moss(0.12, 0.25, 0.12, 0.075, 0.04),
  ...hinges(CABIN_IRON, 0.22, 0.66),
];

// ---- Vitrix Frost

const SNOW = 0xffffff, RIME = 0xc4ecff, ICE = 0x8ad4ff, GLACIER = 0x58b0f4, FROST_DEEP = 0x3c78c8, FROST_GLASS = 0x2e549c, SILVER = 0xd6e6ff, SHARD = 0x8ef2ff, FROST_LILAC = 0xc4b4ff, FROST_LIGHT = 0x5ff0ff;
const flake = (color: number, x: number, y: number, s: number, d: number): Part[] => [0, 1, 2].map((i) => box(color, [x, y, 0], [s * 0.1, s, d + i * 0.002], "ceramic", [0, 0, (i * Math.PI) / 3]));
const cluster = (x: number, y: number, s = 1, deep = 1): Part[] => [
  shard(SHARD, x, y, 0.2 * s, 0.075 * s, 0.05, 0.075 * s * deep),
  shard(ICE, x + 0.04 * s, y, 0.13 * s, 0.06 * s, 0.45, 0.06 * s * deep),
  shard(FROST_LILAC, x - 0.04 * s, y, 0.1 * s, 0.05 * s, -0.5, 0.05 * s * deep),
];

const FROST_DIVIDER: Part[] = [
  rail(FROST_GLASS, 0.035, 0.07, 0.16, "ceramic"),
  rail(SNOW, 0.13, 0.12, 0.2, "ceramic"),
  rail(GLACIER, 0.2, 0.025, 0.21, "crystal"),
  rail(ICE, 0.52, 0.62, 0.06, "crystal"),
  rail(RIME, 0.52, 0.5, 0.07, "crystal"),
  slab(SNOW, 0, 0.2, 0.08, 0.66, 0.12, "ceramic"),
  rail(GLACIER, 0.84, 0.025, 0.14, "crystal"),
  rail(SNOW, 0.88, 0.06, 0.16, "ceramic"),
  ...both((s) => flake(SNOW, s * 0.24, 0.52, 0.2, 0.08)),
  lozenge(SHARD, 0, 0.52, 0.1, 0.14, "crystal"),
  ...cluster(0, 0.9, 0.9),
  shard(ICE, -0.3, 0.9, 0.1, 0.05, -0.3),
  shard(FROST_LILAC, 0.3, 0.9, 0.1, 0.05, 0.3),
];

const FROST_GATE: Part[] = [
  ...posts((x) => [
    slab(FROST_GLASS, x, 0, 0.11, 0.07, 0.2, "ceramic"),
    slab(SNOW, x, 0.07, 0.1, 1.22, 0.14, "ceramic"),
    slab(GLACIER, x, 0.2, 0.04, 1.0, 0.15, "crystal"),
    slab(ICE, x, 1.28, 0.11, 0.05, 0.18, "crystal"),
    shard(SHARD, x, 1.32, 0.24, 0.09),
  ]),
  ...pointed(SNOW, 1.3, 0.34, 0.07, 0.1, "ceramic"),
  ...pointed(GLACIER, 1.3, 0.27, 0.03, 0.12, "crystal"),
  glow("gem", FROST_LIGHT, [0, 1.45, 0], [0.1, 0.26, 0.08], 1.0),
  ...cluster(0, 1.66, 1.1),
];

const FROST_LEAF: Part[] = [
  ...frame(SNOW, 0.06, 0.92, [0.09, 0.89], "ceramic", 0.04, 0.06),
  slab(ICE, LEAF / 2, 0.1, LEAF - 0.06, 0.78, 0.03, "crystal"),
  slab(RIME, LEAF / 2, 0.16, LEAF - 0.12, 0.66, 0.04, "crystal"),
  ...flake(SNOW, LEAF / 2, 0.5, 0.18, 0.05),
  box(GLACIER, [LEAF / 2, 0.86, 0], [LEAF - 0.04, 0.02, 0.065], "crystal"),
  shard(SHARD, LEAF / 2, 0.91, 0.14, 0.06, 0, 0.05),
  shard(FROST_LILAC, 0.07, 0.91, 0.08, 0.04, -0.2, 0.04),
  ...hinges(SILVER, 0.22, 0.75),
  lozenge(FROST_DEEP, LEAF - 0.06, 0.3, 0.05, 0.06, "crystal"),
];

// ---- Cindra Manor

const MAHOGANY = 0x9a5c3c, MAHOGANY_DEEP = 0x6e4034, MAHOGANY_LIGHT = 0xc07c4c, LEATHER = 0xd02a3c, BRASS = 0xf0b44a, MARBLE = 0x6e4860, EMBER = 0xff8a3c;
const crest = (x: number, y: number, size: number, d: number): Part[] => [lozenge(BRASS, x, y, size, d), lozenge(EMBER, x, y, size * 0.46, d + 0.01, "ceramic")];
const finial = (x: number, y: number, size = 1): Part[] => [
  slab(BRASS, x, y, 0.07 * size, 0.04 * size, 0.07 * size, "metal"),
  gem(BRASS, [x, y + 0.09 * size, 0], [0.08 * size, 0.12 * size, 0.08 * size], "metal"),
];
/** A turned baluster from `low` to `high`. */
const baluster = (x: number, low: number, high: number, w = 0.05, deep = w): Part[] => {
  const h = high - low;
  return [
    tube(MAHOGANY_LIGHT, [x, low + h / 2, 0], [w * 0.6, h, deep * 0.6], "painted"),
    ball(MAHOGANY, [x, low + h * 0.38, 0], [w * 1.4, h * 0.45, deep * 1.4], "painted"),
    tube(BRASS, [x, low + h * 0.78, 0], [w * 0.9, 0.025, deep * 0.9], "metal"),
  ];
};

const MANOR_DIVIDER: Part[] = [
  rail(MARBLE, 0.05, 0.1, 0.2, "stone"),
  rail(MAHOGANY_DEEP, 0.14, 0.08, 0.16),
  rail(BRASS, 0.19, 0.02, 0.17, "metal"),
  ...both((s) => [0.13, 0.26, 0.39].flatMap((x) => baluster(s * x, 0.2, 0.76))),
  rail(BRASS, 0.77, 0.02, 0.14, "metal"),
  rail(MAHOGANY, 0.81, 0.06, 0.16),
  rail(MAHOGANY_LIGHT, 0.855, 0.03, 0.19),
  slab(MAHOGANY_DEEP, 0, 0, 0.1, 0.9, 0.2),
  slab(BRASS, 0, 0.9, 0.12, 0.02, 0.22, "metal"),
  ...crest(0, 0.5, 0.12, 0.21),
  ...finial(0, 0.92),
];

const MANOR_GATE: Part[] = [
  ...posts((x) => [
    slab(MARBLE, x, 0, 0.11, 0.1, 0.22, "stone"),
    slab(BRASS, x, 0.1, 0.11, 0.025, 0.2, "metal"),
    slab(MAHOGANY, x, 0.125, 0.09, 1.16, 0.14),
    slab(MAHOGANY_LIGHT, x, 0.25, 0.05, 0.9, 0.16),
    slab(BRASS, x, 1.28, 0.11, 0.03, 0.18, "metal"),
  ]),
  slab(MAHOGANY_DEEP, 0, 1.31, SPAN, 0.12, 0.14),
  slab(BRASS, 0, 1.43, SPAN, 0.02, 0.16, "metal"),
  slab(MAHOGANY_LIGHT, 0, 1.45, SPAN, 0.05, 0.2),
  slab(MAHOGANY, 0, 1.5, 0.4, 0.08, 0.12),
  ...crest(0, 1.37, 0.13, 0.15),
  ...finial(0, 1.58, 1.3),
  ...both((s) => finial(s * POST, 1.5)),
  ...pair((s) => box(LEATHER, [s * 0.24, 1.37, 0], [0.16, 0.06, 0.15], "cloth")),
];

const MANOR_LEAF: Part[] = [
  ...frame(MAHOGANY_DEEP, 0.05, 0.96, [0.08, 0.42, 0.93], "painted", 0.04, 0.06),
  slab(MAHOGANY, LEAF / 2, 0.1, LEAF - 0.07, 0.3, 0.035),
  slab(LEATHER, LEAF / 2, 0.14, LEAF - 0.13, 0.22, 0.045, "cloth"),
  ...crest(LEAF / 2, 0.25, 0.1, 0.055),
  ...[0.1, 0.165, 0.23].flatMap((x) => baluster(x, 0.44, 0.91, 0.04)),
  box(BRASS, [LEAF / 2, 0.97, 0], [LEAF, 0.025, 0.07], "metal"),
  ...hinges(BRASS, 0.2, 0.8),
];

// ---- Nocthra Castle

const STONE = 0x8a82b0, PALE = 0xb0a8d0, SLATE = 0x5a5080, CASTLE_NIGHT = 0x342a50, CASTLE_IRON = 0x5a4e78, CASTLE_GOLD = 0xe0b060, VELVET = 0xa040e8, MAGIC = 0xff6ae0, FLAME = 0xffa860;
const spire = (x: number, y: number, w = 0.1, h = 0.22): Part[] => [
  slab(PALE, x, y, w, 0.04, w * 1.4, "stone"),
  cone(PALE, [x, y + 0.04 + h / 2, 0], [w * 0.95, h, w * 0.95], "stone"),
];

const CASTLE_DIVIDER: Part[] = [
  rail(SLATE, 0.05, 0.1, 0.24, "stone"),
  rail(STONE, 0.45, 0.7, 0.18, "stone"),
  // stones that stand out of the wall
  ...[[-0.3, 0.2], [0.05, 0.2], [0.32, 0.2], [-0.25, 0.4], [0.25, 0.4], [-0.32, 0.66], [0.0, 0.66], [0.3, 0.66]].map(([x, y], i) =>
    box(i % 3 ? PALE : SLATE, [x, y, 0], [0.2, 0.1, 0.2], "stone")),
  rail(PALE, 0.83, 0.06, 0.23, "stone"),
  ...grid(3, 0.3).map((x) => slab(STONE, x, 0.86, 0.16, 0.14, 0.2, "stone")),
  ...grid(3, 0.3).map((x) => slab(PALE, x, 1.0, 0.18, 0.03, 0.22, "stone")),
  // a narrow window with light in it
  slab(CASTLE_NIGHT, 0, 0.3, 0.08, 0.2, 0.21, "stone"),
  glow("box", FLAME, [0, 0.4, 0], [0.03, 0.14, 0.22], 1.1),
];

const CASTLE_GATE: Part[] = [
  ...posts((x) => [
    slab(SLATE, x, 0, 0.11, 0.1, 0.24, "stone"),
    slab(STONE, x, 0.1, 0.1, 1.2, 0.2, "stone"),
    ...[0.3, 0.7, 1.05].map((y) => slab(PALE, x, y, 0.11, 0.06, 0.22, "stone")),
    ...spire(x, 1.3, 0.1, 0.26),
  ]),
  ...pointed(PALE, 1.3, 0.36, 0.09, 0.18),
  ...pointed(SLATE, 1.3, 0.28, 0.03, 0.2),
  slab(CASTLE_IRON, 0, 1.46, 0.02, 0.14, 0.03, "metal"),
  lozenge(CASTLE_GOLD, 0, 1.42, 0.14, 0.06),
  glow("gem", MAGIC, [0, 1.42, 0], [0.07, 0.1, 0.09], 1.2),
  cone(CASTLE_GOLD, [0, 1.76, 0], [0.06, 0.14, 0.06], "metal"),
];

const CASTLE_LEAF: Part[] = [
  ...frame(CASTLE_IRON, 0.04, 1.08, [0.08, 0.5, 1.04], "metal", 0.04, 0.06),
  ...[0.1, 0.165, 0.23].flatMap((x, i) => [
    post(CASTLE_IRON, x, 0.08, 1.1 + i * 0.03, 0.03, "metal"),
    cone(CASTLE_IRON, [x, 1.14 + i * 0.03, 0], [0.05, 0.09, 0.05], "metal"),
  ]),
  ...both((s) => chain(CASTLE_GOLD, [[LEAF / 2 + s * 0.1, 0.72], [LEAF / 2 + s * 0.06, 0.84], [LEAF / 2, 0.94]], 0.02, 0.05, "metal")),
  slab(VELVET, LEAF / 2, 0.14, LEAF - 0.1, 0.3, 0.035, "cloth"),
  lozenge(CASTLE_GOLD, LEAF / 2, 0.29, 0.1, 0.05),
  ...hinges(CASTLE_GOLD, 0.24, 0.9),
];

const WALLS: Record<string, [divider: Part[], gate: Part[], leaf: Part[]]> = {
  cafe: [CAFE_DIVIDER, CAFE_GATE, CAFE_LEAF],
  legends: [LEGENDS_DIVIDER, LEGENDS_GATE, LEGENDS_LEAF],
  pop: [POP_DIVIDER, POP_GATE, POP_LEAF],
  loft: [LOFT_DIVIDER, LOFT_GATE, LOFT_LEAF],
  cabin: [CABIN_DIVIDER, CABIN_GATE, CABIN_LEAF],
  frost: [FROST_DIVIDER, FROST_GATE, FROST_LEAF],
  manor: [MANOR_DIVIDER, MANOR_GATE, MANOR_LEAF],
  castle: [CASTLE_DIVIDER, CASTLE_GATE, CASTLE_LEAF],
};

/** The divider and the gate of every set. */
export const DIVIDERS: SetModels = {
  models: Object.fromEntries(Object.entries(WALLS).flatMap(([set, [divider, gate]]) => [[`${set}-divider`, divider], [`${set}-gate`, gate]])),
  leaves: Object.fromEntries(Object.entries(WALLS).map(([set, [, , leaf]]) => [`${set}-gate`, leaf])),
};
