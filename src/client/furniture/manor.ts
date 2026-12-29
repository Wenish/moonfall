/**
 * Cindra Manor: polished mahogany, red leather and brass. Every piece shares turned legs with brass collars, stepped cornices
 * and a lozenge crest with an ember in its middle.
 */
import { CREAM, FLAT, INK, SIDEWAYS, around, ball, both, box, cone, corners, fringe, gem, glow, grid, mat, pair, plate, ring, strand, tube, type Part, type SetModels, type V3 } from "./kit.js";

const WOOD = 0x7e4a30, DEEP = 0x55302a, LIGHT = 0xa86a40, LEATHER = 0xd02a3c, SHADE = 0x961c34, BRASS = 0xf0b44a;
const MARBLE = 0x5c3a50, VEIN = 0x8a5a70, IRON = 0x4a3a4a, LINEN = 0xf4e2c4, GOLD = 0xe8b060, GLASS = 0xe8c8d8, EMBER = 0xff8a3c, FLAME = 0xffc860, COAL = 0xff5a2c;
const BOOKS = [0xb83a34, 0x4a7a5a, 0xd89040, 0x6a4a8a, 0x8a4a2a, 0x3e6a8a];

const wood = (at: V3, size: V3, color = WOOD, turn?: V3): Part => box(color, at, size, "painted", turn);
const brass = (at: V3, size: V3, turn?: V3): Part => box(BRASS, at, size, "metal", turn);
const leather = (at: V3, size: V3, color = LEATHER, turn?: V3): Part => box(color, at, size, "cloth", turn);
const stone = (at: V3, size: V3, color = MARBLE): Part => box(color, at, size, "stone");
const post = (color: number, x: number, low: number, high: number, z: number, wide: number, kind: "painted" | "metal" = "painted"): Part => tube(color, [x, (low + high) / 2, z], [wide, high - low, wide], kind);

/** A turned leg with a brass foot. */
const leg = (x: number, z: number, high: number, wide = 0.07): Part[] => [
  post(DEEP, x, 0.04, high, z, wide),
  box(BRASS, [x, 0.025, z], [wide * 1.15, 0.05, wide * 1.15], "metal"),
];
const fourLegs = (x: number, z: number, high: number, wide = 0.07, middle = 0): Part[] => corners(x, z, (a, b) => leg(a, b, high, wide), middle);

/** The crest of the house: a brass lozenge with an ember in it, on a front at `z`. */
const crest = (x: number, y: number, z: number, size = 0.1): Part[] => [
  brass([x, y, z + 0.008], [size * 0.7, size * 0.7, 0.016], [0, 0, Math.PI / 4]),
  box(0xff7a3a, [x, y, z + 0.018], [size * 0.32, size * 0.32, 0.012], "ceramic", [0, 0, Math.PI / 4]),
];

/** A raised panel on a front at `z`. */
const panel = (x: number, y: number, z: number, w: number, h: number, color = LIGHT): Part[] => [
  wood([x, y, z + 0.008], [w, h, 0.02], DEEP),
  wood([x, y, z + 0.02], [w - 0.06, h - 0.06, 0.016], color),
];
const pull = (x: number, y: number, z: number, long = 0.12, upright = false): Part => brass([x, y, z + 0.012], upright ? [0.026, long, 0.026] : [long, 0.026, 0.026]);
const stud = (x: number, y: number, z: number, size = 0.036, color = BRASS): Part => box(color, [x, y, z], [size, size, 0.02], "metal", [0, 0, Math.PI / 4]);

/** A stepped cornice whose underside is at `y`. */
const cornice = (w: number, d: number, y: number, z = 0): Part[] => [
  brass([0, y + 0.01, z], [w + 0.01, 0.02, d + 0.01]),
  wood([0, y + 0.045, z], [w + 0.06, 0.05, d + 0.06], LIGHT),
];
/** A brass finial standing on `y`. */
const finial = (x: number, y: number, z: number, size = 1): Part[] => [
  brass([x, y + 0.02 * size, z], [0.07 * size, 0.04 * size, 0.07 * size]),
  gem(BRASS, [x, y + 0.09 * size, z], [0.08 * size, 0.12 * size, 0.08 * size], "metal"),
];

/** A candle in a brass stick. */
const candle = (x: number, y: number, z: number, size = 1): Part[] => [
  brass([x, y + 0.015 * size, z], [0.08 * size, 0.03 * size, 0.08 * size]),
  box(LINEN, [x, y + 0.1 * size, z], [0.035 * size, 0.14 * size, 0.035 * size], "ceramic"),
  glow("gem", FLAME, [x, y + 0.205 * size, z], [0.04 * size, 0.08 * size, 0.04 * size], 1.6),
];
/** A goblet of brass standing on `y`. */
const goblet = (x: number, y: number, z: number, color = BRASS): Part[] => [
  tube(color, [x, y + 0.035, z], [0.03, 0.07, 0.03], "metal"),
  cone(color, [x, y + 0.12, z], [0.11, 0.11, 0.11], "metal", [Math.PI, 0, 0]),
];
/** A book lying down. */
const tome = (x: number, y: number, z: number, color: number, turn = 0, w = 0.22): Part[] => [
  box(color, [x, y + 0.025, z], [w, 0.05, w * 0.75], "painted", [0, turn, 0]),
  box(LINEN, [x, y + 0.025, z], [w + 0.008, 0.028, w * 0.7], "painted", [0, turn, 0]),
];
/** A row of leather-bound books with a brass band. */
const spines = (from: number, y: number, z: number, count: number, tall = 0.24, shift = 0): Part[] => [
  ...Array.from({ length: count }, (_, i): Part => {
    const h = tall * (0.82 + ((i * 7 + shift) % 5) * 0.045);
    return box(BOOKS[(i + shift) % BOOKS.length], [from + i * 0.072, y + h / 2, z], [0.064, h, 0.2], "painted");
  }),
  brass([from + ((count - 1) * 0.072) / 2, y + tall * 0.6, z + 0.102], [count * 0.072 - 0.01, 0.018, 0.008]),
];

// ---- bedroom

const BED: Part[] = [
  ...fourLegs(0.76, 0.76, 0.14, 0.09),
  wood([0, 0.19, 0], [1.66, 0.12, 1.62], DEEP),
  brass([0, 0.25, 0], [1.68, 0.02, 1.64]),
  box(LINEN, [0, 0.31, 0], [1.56, 0.1, 1.5], "cloth"),
  // the blanket and a throw across its foot
  leather([0, 0.33, 0.2], [1.6, 0.14, 1.08], SHADE),
  leather([0, 0.404, 0.6], [1.62, 0.012, 0.2], GOLD),
  leather([0, 0.39, -0.3], [1.62, 0.05, 0.14], LINEN),
  ...pair((s) => box(LINEN, [s * 0.4, 0.42, -0.56], [0.6, 0.13, 0.28], "cloth", [0.25, 0, 0])),
  ...pair((s) => leather([s * 0.4, 0.44, -0.4], [0.3, 0.14, 0.1], LEATHER, [0.3, 0, 0])),
  // the headboard, tufted, with a stepped crown
  wood([0, 0.58, -0.8], [1.66, 0.8, 0.08], WOOD),
  leather([0, 0.64, -0.755], [1.3, 0.44, 0.04], LEATHER),
  ...grid(4, 0.32).map((x) => stud(x, 0.7, -0.73)),
  wood([0, 1.0, -0.8], [1.7, 0.06, 0.11], LIGHT),
  wood([0, 1.08, -0.8], [0.8, 0.1, 0.08], WOOD),
  ...crest(0, 1.08, -0.76, 0.12),
  ...both((s) => [wood([s * 0.79, 0.6, -0.8], [0.11, 1.0, 0.11], DEEP), ...finial(s * 0.79, 1.1, -0.8)]),
  // the footboard
  wood([0, 0.36, 0.8], [1.6, 0.24, 0.07], WOOD),
  wood([0, 0.5, 0.8], [1.66, 0.05, 0.1], LIGHT),
  ...crest(0, 0.37, 0.835, 0.1),
  ...both((s) => [wood([s * 0.79, 0.4, 0.8], [0.11, 0.34, 0.11], DEEP), gem(BRASS, [s * 0.79, 0.62, 0.8], [0.08, 0.1, 0.08], "metal")]),
];

const NIGHTSTAND: Part[] = [
  ...fourLegs(0.24, 0.2, 0.12, 0.06),
  wood([0, 0.27, 0], [0.6, 0.3, 0.5], WOOD),
  ...panel(0, 0.3, 0.25, 0.48, 0.16),
  pull(0, 0.3, 0.278, 0.14),
  brass([0, 0.17, 0.255], [0.6, 0.02, 0.012]),
  ...cornice(0.6, 0.5, 0.42),
  ...tome(-0.12, 0.49, 0.04, BOOKS[1], 0.3, 0.2),
  ...candle(0.15, 0.49, -0.06, 1.1),
];

const WARDROBE: Part[] = [
  wood([0, 0.05, -0.04], [1.6, 0.1, 0.6], DEEP),
  wood([0, 0.68, -0.04], [1.54, 1.16, 0.56], WOOD),
  ...both((s) => [
    wood([s * 0.36, 0.68, 0.25], [0.7, 1.08, 0.03], LIGHT),
    ...panel(s * 0.36, 0.88, 0.265, 0.5, 0.52, WOOD),
    ...panel(s * 0.36, 0.36, 0.265, 0.5, 0.3, WOOD),
    pull(s * 0.06, 0.66, 0.265, 0.2, true),
    post(DEEP, s * 0.76, 0.1, 1.26, 0.25, 0.08),
    brass([s * 0.76, 1.2, 0.25], [0.1, 0.04, 0.1]),
    brass([s * 0.76, 0.16, 0.25], [0.1, 0.04, 0.1]),
  ]),
  ...cornice(1.58, 0.6, 1.26, -0.04),
  // the crown over the middle
  wood([0, 1.38, -0.04], [0.8, 0.1, 0.5], WOOD),
  wood([0, 1.46, -0.04], [0.44, 0.06, 0.4], LIGHT),
  ...crest(0, 1.38, 0.21, 0.11),
  ...both((s) => finial(s * 0.72, 1.33, -0.04)),
  ...pair((s) => wood([s * 0.36, 0.68, -0.325], [0.6, 1.0, 0.012], DEEP)),
];

const DRESSER: Part[] = [
  ...fourLegs(0.7, 0.22, 0.1, 0.08),
  wood([0, 0.36, 0], [1.56, 0.52, 0.56], WOOD),
  ...both((s) => [0.24, 0.48].flatMap((y): Part[] => [...panel(s * 0.38, y, 0.28, 0.7, 0.2), pull(s * 0.38, y, 0.308, 0.16)])),
  ...cornice(1.56, 0.56, 0.62),
  // a mirror in a brass frame
  wood([0, 1.0, -0.2], [0.84, 0.62, 0.06], DEEP),
  brass([0, 1.0, -0.165], [0.7, 0.5, 0.02]),
  box(0xa8b8d8, [0, 1.0, -0.152], [0.62, 0.42, 0.012], "ceramic"),
  box(0xd8e0f0, [-0.14, 1.04, -0.144], [0.05, 0.26, 0.008], "ceramic", [0, 0, -0.5]),
  wood([0, 1.34, -0.2], [0.4, 0.08, 0.07], LIGHT),
  ...crest(0, 1.34, -0.165, 0.09),
  // a jewel box and a vase
  leather([0.6, 0.74, 0.06], [0.2, 0.1, 0.14], LEATHER),
  brass([0.6, 0.79, 0.06], [0.21, 0.02, 0.15]),
  tube(BRASS, [-0.6, 0.78, 0.02], [0.1, 0.18, 0.1], "metal"),
  ...around(3, (a): Part => gem(0xff6a4a, [-0.6 + Math.sin(a) * 0.05, 0.94 + (a % 1) * 0.02, 0.02 + Math.cos(a) * 0.05], [0.09, 0.09, 0.09], "crystal")),
];

const DESK: Part[] = [
  // two pedestals of drawers
  ...both((s) => [
    wood([s * 0.58, 0.21, 0], [0.44, 0.42, 0.62], WOOD),
    wood([s * 0.58, 0.03, 0], [0.48, 0.06, 0.66], DEEP),
    ...[0.14, 0.31].flatMap((y): Part[] => [wood([s * 0.58, y, 0.318], [0.36, 0.13, 0.02], LIGHT), pull(s * 0.58, y, 0.328, 0.12)]),
  ]),
  wood([0, 0.24, -0.28], [0.74, 0.34, 0.04], DEEP),
  wood([0, 0.44, 0], [1.7, 0.05, 0.74], LIGHT),
  brass([0, 0.415, 0], [1.66, 0.015, 0.7]),
  leather([0, 0.468, 0.04], [0.8, 0.01, 0.44], SHADE),
  // a banker's lamp
  brass([-0.58, 0.48, -0.16], [0.16, 0.03, 0.12]),
  post(BRASS, -0.58, 0.49, 0.7, -0.18, 0.03, "metal"),
  tube(0x3e8a5a, [-0.58, 0.72, -0.14], [0.12, 0.3, 0.12], "ceramic", SIDEWAYS),
  glow("box", FLAME, [-0.58, 0.665, -0.13], [0.24, 0.02, 0.06], 1.4),
  // papers, an inkwell and a quill
  box(LINEN, [0.05, 0.477, 0.06], [0.24, 0.008, 0.3], "painted", [0, 0.15, 0]),
  box(INK, [0.05, 0.483, 0.04], [0.14, 0.006, 0.015], "painted", [0, 0.15, 0]),
  box(INK, [0.05, 0.483, 0.1], [0.14, 0.006, 0.015], "painted", [0, 0.15, 0]),
  box(INK, [0.3, 0.5, -0.2], [0.08, 0.07, 0.08], "ceramic"),
  box(CREAM, [0.32, 0.62, -0.2], [0.03, 0.22, 0.012], "painted", [0, 0, -0.35]),
  ...tome(0.6, 0.465, -0.08, BOOKS[0], -0.2),
  ...tome(0.6, 0.515, -0.08, BOOKS[3], 0.1, 0.18),
];

// ---- living room

const SOFA: Part[] = [
  ...fourLegs(0.74, 0.28, 0.1, 0.07),
  leather([0, 0.17, 0.02], [1.64, 0.14, 0.74], SHADE),
  ...pair((s) => leather([s * 0.34, 0.29, 0.1], [0.67, 0.1, 0.56])),
  // the buttoned back with its roll
  leather([0, 0.47, -0.28], [1.6, 0.5, 0.2], SHADE),
  tube(LEATHER, [0, 0.72, -0.28], [0.2, 1.6, 0.2], "cloth", SIDEWAYS),
  ...grid(6, 0.24).flatMap((x, i) => [stud(x, 0.6, -0.175, 0.04), ...(i < 5 ? [stud(x + 0.12, 0.48, -0.175, 0.04)] : [])]),
  // rolled arms
  ...both((s) => [
    leather([s * 0.75, 0.32, 0.02], [0.16, 0.3, 0.72], SHADE),
    tube(LEATHER, [s * 0.75, 0.5, 0.02], [0.2, 0.74, 0.2], "cloth", FLAT),
    stud(s * 0.75, 0.5, 0.395, 0.05),
  ]),
  brass([0, 0.12, 0.395], [1.6, 0.02, 0.012]),
  leather([0, 0.46, -0.1], [0.26, 0.24, 0.1], GOLD, [-0.25, 0, 0.1]),
];

const ARMCHAIR: Part[] = [
  ...fourLegs(0.28, 0.26, 0.12, 0.07),
  leather([0, 0.17, 0.02], [0.7, 0.12, 0.66], SHADE),
  leather([0, 0.275, 0.1], [0.44, 0.09, 0.5]),
  // the tall back and its wings
  leather([0, 0.58, -0.28], [0.68, 0.76, 0.16], SHADE),
  leather([0, 0.62, -0.19], [0.46, 0.5, 0.04], LEATHER),
  tube(LEATHER, [0, 0.96, -0.28], [0.16, 0.7, 0.16], "cloth", SIDEWAYS),
  ...[-0.12, 0.12].flatMap((x) => [stud(x, 0.76, -0.165), stud(x, 0.6, -0.165)]),
  ...both((s) => [
    leather([s * 0.31, 0.7, -0.1], [0.1, 0.46, 0.3], SHADE, [0, -s * 0.2, 0]),
    leather([s * 0.3, 0.32, 0.06], [0.13, 0.22, 0.56], SHADE),
    tube(LEATHER, [s * 0.3, 0.45, 0.06], [0.15, 0.58, 0.15], "cloth", FLAT),
    stud(s * 0.3, 0.45, 0.355, 0.045),
  ]),
  brass([0, 0.13, 0.355], [0.66, 0.02, 0.012]),
];

/** A glowing crack through these points on the coffee table. */
const vein = (points: [number, number][]): Part[] => points.slice(1).map(([x, z], i) => {
  const [a, b] = points[i], long = Math.hypot(x - a, z - b);
  return glow("box", EMBER, [(x + a) / 2, 0.279, (z + b) / 2], [long + 0.015, 0.006, 0.02], 1.0, [0, -Math.atan2(z - b, x - a), 0]);
});
const COFFEE_TABLE: Part[] = [
  ...fourLegs(0.68, 0.26, 0.2, 0.08),
  wood([0, 0.08, 0], [1.36, 0.03, 0.5], DEEP),
  wood([0, 0.2, 0], [1.52, 0.05, 0.64], WOOD),
  brass([0, 0.228, 0], [1.6, 0.015, 0.72]),
  stone([0, 0.255, 0], [1.64, 0.045, 0.76]),
  // veins of ember in the stone
  ...vein([[-0.78, -0.3], [-0.5, -0.18], [-0.25, -0.24], [0, -0.06], [0.2, -0.1], [0.42, 0.02], [0.78, -0.12]]),
  ...vein([[0, -0.06], [0.08, 0.14], [0.24, 0.34]]),
  ...vein([[-0.25, -0.24], [-0.12, -0.36]]),
  // a decanter and two goblets on a tray
  brass([-0.42, 0.285, 0.08], [0.4, 0.015, 0.26]),
  tube(0xb8304a, [-0.5, 0.37, 0.06], [0.11, 0.16, 0.11], "ceramic"),
  post(BRASS, -0.5, 0.45, 0.52, 0.06, 0.04, "metal"),
  ...goblet(-0.34, 0.29, 0.12),
  ...tome(0.5, 0.278, 0.18, BOOKS[4], 0.25),
  ...tome(0.1, 0.095, 0, BOOKS[1], -0.1, 0.26),
];

const SHELF: Part[] = [
  wood([0, 0.66, -0.34], [0.74, 1.24, 0.04], DEEP),
  ...pair((s) => wood([s * 0.36, 0.66, -0.16], [0.06, 1.24, 0.4], WOOD)),
  ...pair((s) => brass([s * 0.36, 0.66, 0.045], [0.03, 1.2, 0.012])),
  wood([0, 0.04, -0.16], [0.8, 0.08, 0.44], DEEP),
  ...[0.42, 0.82].map((y) => wood([0, y, -0.16], [0.68, 0.04, 0.38], LIGHT)),
  ...cornice(0.76, 0.4, 1.28, -0.16),
  wood([0, 1.4, -0.06], [0.36, 0.1, 0.12], WOOD),
  ...crest(0, 1.4, 0.0, 0.1),
  ...spines(-0.27, 0.08, -0.14, 6, 0.26, 0),
  ...spines(-0.05, 0.44, -0.14, 5, 0.28, 2),
  ...tome(-0.2, 0.44, -0.12, BOOKS[0], 0.1, 0.16),
  ...tome(-0.2, 0.49, -0.12, BOOKS[2], -0.1, 0.14),
  ...spines(-0.27, 0.84, -0.14, 5, 0.3, 4),
  // a globe
  brass([0.2, 0.86, -0.12], [0.1, 0.04, 0.1]),
  ball(0xc8583a, [0.2, 1.0, -0.12], [0.18, 0.18, 0.18], "ceramic"),
  ring(BRASS, [0.2, 1.0, -0.12], [0.21, 0.2, 0.21], "metal", [Math.PI / 2, 0, 0.4]),
];

/** The coal of the ember lamp. */
const coal = (light: boolean): Part[] => {
  const k = light ? 1.06 : 1, shine = (v: number) => (light ? v : undefined);
  return [
    ["gem", light ? EMBER : 0x7a3a3a, [0, 1.1, 0], [0.34 * k, 0.38 * k, 0.34 * k], [0.2, 0.4, 0.1], shine(1.3), light ? undefined : "stone"],
    ["gem", light ? COAL : 0x5a2e34, [0.1, 1.0, 0.06], [0.16 * k, 0.16 * k, 0.16 * k], [0.5, 0.2, 0.3], shine(1.2), light ? undefined : "stone"],
    ["gem", light ? FLAME : 0x8a4a3a, [-0.09, 1.02, -0.07], [0.15 * k, 0.17 * k, 0.15 * k], [0.1, 0.8, 0.4], shine(1.5), light ? undefined : "stone"],
  ];
};
const LAMP: Part[] = [
  tube(DEEP, [0, 0.03, 0], [0.46, 0.06, 0.46], "painted"),
  tube(BRASS, [0, 0.075, 0], [0.36, 0.03, 0.36], "metal"),
  cone(WOOD, [0, 0.16, 0], [0.24, 0.16, 0.24], "painted"),
  post(WOOD, 0, 0.2, 0.86, 0, 0.07),
  ...[0.3, 0.56, 0.8].map((y) => tube(BRASS, [0, y, 0], [0.11, 0.04, 0.11], "metal")),
  // the brazier that holds the coal
  cone(BRASS, [0, 0.9, 0], [0.4, 0.14, 0.4], "metal", [Math.PI, 0, 0]),
  tube(BRASS, [0, 0.975, 0], [0.42, 0.03, 0.42], "metal"),
  ...coal(false),
  ...around(4, (a): Part => tube(BRASS, [Math.sin(a + 0.785) * 0.22, 1.12, Math.cos(a + 0.785) * 0.22], [0.025, 0.3, 0.025], "metal")),
  ring(BRASS, [0, 1.27, 0], [0.44, 0.3, 0.44], "metal"),
  // an open crown of brass, so the coal shows from above
  ...[0.785, 2.356, 3.927, 5.498].flatMap((a) => strand(BRASS, [[Math.sin(a) * 0.22, 1.27, Math.cos(a) * 0.22], [0, 1.46, 0]], 0.025, 0.025, "metal")),
  ...finial(0, 1.44, 0, 0.9),
];

const RUG: Part[] = [
  mat(1, SHADE, 2.58, 1.78), mat(2, GOLD, 2.46, 1.66), mat(3, LEATHER, 2.4, 1.6),
  ...fringe(1.32, 10, 0.17, GOLD),
  // the lozenge of the house, and smaller ones around it
  mat(4, SHADE, 0.92, 0.92, 0, 0, Math.PI / 4),
  mat(5, GOLD, 0.6, 0.6, 0, 0, Math.PI / 4),
  ...both((s) => [
    mat(4, SHADE, 0.42, 0.42, s * 0.86, 0, Math.PI / 4),
    mat(5, GOLD, 0.24, 0.24, s * 0.86, 0, Math.PI / 4),
    ...pair((t) => mat(4, SHADE, 0.24, 0.24, s * 0.98, t * 0.56, Math.PI / 4)),
    ...pair((t) => mat(5, GOLD, 0.1, 0.1, s * 0.98, t * 0.56, Math.PI / 4)),
    ...pair((t) => mat(4, GOLD, 0.36, 0.04, s * 0.56, t * 0.66)),
  ]),
];

const HEARTH: Part[] = [
  // the hearthstone and the firebox
  stone([0, 0.04, 0.04], [0.82, 0.08, 0.72], MARBLE),
  stone([0, 0.5, -0.3], [0.78, 0.9, 0.16], VEIN),
  ...pair((s) => stone([s * 0.3, 0.42, -0.1], [0.18, 0.68, 0.4], MARBLE)),
  ...pair((s) => wood([s * 0.3, 0.42, 0.11], [0.14, 0.64, 0.03], WOOD)),
  ...pair((s) => brass([s * 0.3, 0.7, 0.13], [0.16, 0.04, 0.03])),
  stone([0, 0.82, -0.1], [0.78, 0.14, 0.4], MARBLE),
  box(INK, [0, 0.42, -0.215], [0.42, 0.66, 0.02], "painted"),
  ...crest(0, 0.82, 0.1, 0.11),
  // the mantel
  ...cornice(0.76, 0.46, 0.89, -0.1),
  // logs and fire
  tube(0x6a3a2a, [0, 0.13, -0.06], [0.08, 0.34, 0.08], "painted", [0, 0.3, Math.PI / 2]),
  tube(0x7a4a30, [0, 0.19, -0.08], [0.07, 0.3, 0.07], "painted", [0, -0.4, Math.PI / 2]),
  glow("box", COAL, [0, 0.09, -0.04], [0.36, 0.02, 0.2], 1.2),
  glow("cone", EMBER, [0, 0.4, -0.1], [0.22, 0.4, 0.14], 1.5),
  glow("cone", COAL, [-0.11, 0.32, -0.08], [0.13, 0.26, 0.1], 1.3, [0, 0, 0.2]),
  glow("cone", COAL, [0.11, 0.33, -0.08], [0.13, 0.28, 0.1], 1.3, [0, 0, -0.2]),
  glow("cone", FLAME, [0, 0.33, -0.03], [0.11, 0.24, 0.08], 1.8),
  // a brass fender
  brass([0, 0.13, 0.24], [0.5, 0.03, 0.03]),
  ...pair((s) => brass([s * 0.25, 0.12, 0.24], [0.04, 0.08, 0.04])),
  // the chimney breast with a painting of Cindra, and candles on the mantel
  stone([0, 1.22, -0.27], [0.54, 0.52, 0.22], VEIN),
  brass([0, 1.24, -0.155], [0.34, 0.3, 0.015]),
  box(0x3a2440, [0, 1.24, -0.145], [0.28, 0.24, 0.01], "painted"),
  tube(0xff6a3a, [0, 1.24, -0.137], [0.14, 0.008, 0.14], "ceramic", FLAT),
  wood([0, 1.5, -0.27], [0.62, 0.05, 0.26], LIGHT),
  ...both((s) => candle(s * 0.3, 0.96, -0.02)),
];

// ---- kitchen

const TOP = 0.5;
/** The cupboard under a worktop, the same for the stove, the sink and the counter. */
const base = (w: number): Part[] => [
  wood([0, 0.04, -0.04], [w - 0.04, 0.08, 0.64], DEEP),
  wood([0, 0.27, -0.03], [w, 0.38, 0.68], WOOD),
  brass([0, TOP - 0.05, -0.02], [w + 0.02, 0.015, 0.74]),
  stone([0, TOP - 0.022, -0.02], [w + 0.04, 0.044, 0.78]),
];

const FRIDGE: Part[] = [
  wood([0, 0.04, -0.04], [0.72, 0.08, 0.62], DEEP),
  // the vent that gives it away
  box(IRON, [0, 0.045, 0.275], [0.6, 0.06, 0.012], "metal"),
  ...grid(6, 0.09).map((x) => brass([x, 0.045, 0.283], [0.02, 0.05, 0.008])),
  wood([0, 0.66, -0.04], [0.74, 1.16, 0.62], WOOD),
  wood([0, 0.52, 0.285], [0.68, 0.84, 0.03], LIGHT),
  wood([0, 1.08, 0.285], [0.68, 0.26, 0.03], LIGHT),
  ...panel(0, 0.52, 0.3, 0.5, 0.66, WOOD),
  ...panel(0, 1.08, 0.3, 0.5, 0.18, WOOD),
  pull(0.29, 0.7, 0.3, 0.24, true),
  pull(0.29, 1.08, 0.3, 0.12, true),
  ...crest(0, 0.7, 0.328, 0.1),
  ...cornice(0.76, 0.64, 1.24, -0.04),
  wood([0, 1.36, -0.04], [0.44, 0.1, 0.5], WOOD),
  ...finial(0, 1.41, -0.04),
  brass([0, 0.945, 0.305], [0.7, 0.02, 0.015]),
  ...pair((s) => wood([s * 0.375, 0.66, -0.04], [0.012, 0.9, 0.44], DEEP)),
  ...[0.3, 0.75].map((y) => brass([-0.33, y, 0.305], [0.03, 0.08, 0.015])),
];

const STOVE: Part[] = [
  box(IRON, [0, 0.04, -0.04], [0.74, 0.08, 0.64], "metal"),
  box(0x7a2a30, [0, 0.27, -0.03], [0.78, 0.38, 0.68], "ceramic"),
  brass([0, TOP - 0.05, -0.02], [0.8, 0.015, 0.74]),
  box(IRON, [0, TOP - 0.022, -0.02], [0.82, 0.044, 0.78], "metal"),
  // the oven door with a glowing window
  brass([0, 0.23, 0.318], [0.6, 0.24, 0.02]),
  box(INK, [0, 0.23, 0.33], [0.54, 0.19, 0.012], "ceramic"),
  glow("box", EMBER, [0, 0.22, 0.338], [0.36, 0.09, 0.008], 1.0),
  pull(0, 0.37, 0.31, 0.5),
  ...grid(4, 0.16).map((x) => stud(x, 0.415, 0.318, 0.04)),
  // burners and a pot
  ...corners(0.19, 0.15, (x, z) => [tube(BRASS, [x, TOP + 0.008, z - 0.04], [0.2, 0.016, 0.2], "metal"), glow("tube", COAL, [x, TOP + 0.018, z - 0.04], [0.13, 0.008, 0.13], 1.3)]),
  tube(0xd8784a, [-0.19, TOP + 0.1, -0.19], [0.22, 0.16, 0.22], "metal"),
  tube(BRASS, [-0.19, TOP + 0.19, -0.19], [0.23, 0.025, 0.23], "metal"),
  gem(BRASS, [-0.19, TOP + 0.23, -0.19], [0.06, 0.06, 0.06], "metal"),
  // the backsplash
  box(0x7a2a30, [0, TOP + 0.1, -0.38], [0.8, 0.2, 0.04], "ceramic"),
  brass([0, TOP + 0.21, -0.38], [0.82, 0.025, 0.06]),
  ...crest(0, TOP + 0.1, -0.36, 0.11),
];

const SINK: Part[] = [
  ...base(0.78),
  ...both((s) => [...panel(s * 0.19, 0.26, 0.31, 0.34, 0.3), pull(s * 0.06, 0.3, 0.338, 0.1, true)]),
  // the basin
  ...pair((s) => stone([s * 0.27, TOP + 0.03, 0.03], [0.05, 0.06, 0.46], VEIN)),
  ...pair((s) => stone([0, TOP + 0.03, 0.03 + s * 0.205], [0.5, 0.06, 0.05], VEIN)),
  box(0x2a1e30, [0, TOP + 0.005, 0.03], [0.5, 0.01, 0.37], "stone"),
  box(0x7aa0c8, [0, TOP + 0.012, 0.03], [0.46, 0.006, 0.33], "ceramic"),
  // the brass tap
  stone([0, TOP + 0.08, -0.38], [0.8, 0.16, 0.04]),
  post(BRASS, 0, TOP, TOP + 0.34, -0.29, 0.05, "metal"),
  ...strand(BRASS, [[0, TOP + 0.34, -0.29], [0, TOP + 0.4, -0.2], [0, TOP + 0.36, -0.08], [0, TOP + 0.28, -0.05]], 0.045, 0.04, "metal"),
  ...both((s) => [post(BRASS, s * 0.15, TOP, TOP + 0.07, -0.29, 0.045, "metal"), brass([s * 0.15, TOP + 0.08, -0.29], [0.09, 0.025, 0.03])]),
  // a bottle of soap and a cup
  box(0x4a8a5a, [0.32, TOP + 0.07, -0.28], [0.07, 0.14, 0.07], "ceramic"),
  brass([0.32, TOP + 0.16, -0.28], [0.03, 0.04, 0.03]),
  tube(LINEN, [-0.32, TOP + 0.05, -0.28], [0.09, 0.1, 0.09], "ceramic"),
];

const COUNTER: Part[] = [
  ...base(1.66),
  ...grid(3, 0.54).flatMap((x): Part[] => [...panel(x, 0.26, 0.31, 0.48, 0.3), pull(x, 0.36, 0.338, 0.12)]),
  // a shelf for bottles at the back
  wood([0, TOP + 0.3, -0.38], [1.6, 0.6, 0.04], DEEP),
  ...pair((s) => wood([s * 0.78, TOP + 0.3, -0.3], [0.05, 0.6, 0.2], WOOD)),
  wood([0, TOP + 0.3, -0.3], [1.52, 0.03, 0.18], LIGHT),
  wood([0, TOP + 0.62, -0.29], [1.66, 0.05, 0.24], LIGHT),
  brass([0, TOP + 0.59, -0.17], [1.6, 0.015, 0.012]),
  ...[-0.55, -0.4, -0.25, 0.3, 0.45].flatMap((x, i): Part[] => [
    box([0x4a8a5a, 0xa8304a, 0xd89040][i % 3], [x, TOP + 0.4, -0.3], [0.08, 0.17, 0.08], "ceramic"),
    box(BRASS, [x, TOP + 0.51, -0.3], [0.035, 0.06, 0.035], "metal"),
  ]),
  // jars below the bottles
  ...[-0.5, 0.55].map((x, i) => box([GOLD, LEATHER][i], [x, TOP + 0.08, -0.3], [0.14, 0.16, 0.12], "ceramic")),
  // glasses ready for guests
  brass([0.3, TOP + 0.008, 0.1], [0.56, 0.016, 0.3]),
  ...[-0.18, 0, 0.18].flatMap((dx) => goblet(0.3 + dx, TOP + 0.016, 0.1, GLASS)),
  // a cloche over something to eat
  plate(LINEN, -0.45, TOP, 0.08, 0.3),
  ball(BRASS, [-0.45, TOP + 0.06, 0.08], [0.24, 0.18, 0.24], "metal"),
  gem(BRASS, [-0.45, TOP + 0.17, 0.08], [0.05, 0.05, 0.05], "metal"),
];

const TABLE: Part[] = [
  ...fourLegs(0.7, 0.28, 0.4, 0.08),
  ...corners(0.7, 0.28, (x, z) => brass([x, 0.3, z], [0.095, 0.03, 0.095])),
  wood([0, 0.39, 0], [1.5, 0.06, 0.62], DEEP),
  wood([0, 0.43, 0], [1.7, 0.04, 0.8], LIGHT),
  // a runner along the table
  leather([0, 0.454, 0], [1.7, 0.008, 0.26], LEATHER),
  ...pair((s) => leather([s * 0.855, 0.39, 0], [0.012, 0.13, 0.26], LEATHER)),
  // places laid on both sides
  ...both((s) => [
    plate(LINEN, s * 0.45, 0.45, 0.25, 0.2), plate(LINEN, s * 0.45, 0.45, -0.25, 0.2),
    ...pair((t) => box(BRASS, [s * 0.45, 0.47, t * 0.25], [0.08, 0.01, 0.08], "metal", [0, Math.PI / 4, 0])),
    ...goblet(s * 0.66, 0.45, s * 0.22),
  ]),
  // a roast on a platter between two candles
  tube(BRASS, [0, 0.465, 0], [0.36, 0.016, 0.24], "metal"),
  ball(0xc8743a, [0, 0.53, 0], [0.26, 0.13, 0.17], "ceramic"),
  ...both((s) => candle(s * 0.3, 0.458, 0, 1.2)),
];

const CHAIR: Part[] = [
  ...fourLegs(0.19, 0.18, 0.26, 0.055, 0.04),
  wood([0, 0.26, 0.04], [0.46, 0.04, 0.44], WOOD),
  leather([0, 0.3, 0.05], [0.44, 0.04, 0.42]),
  // the tall back
  ...both((s) => [wood([s * 0.19, 0.6, -0.17], [0.05, 0.68, 0.05], DEEP), ...finial(s * 0.19, 0.94, -0.17, 0.7)]),
  leather([0, 0.62, -0.17], [0.3, 0.38, 0.06], LEATHER),
  ...pair((s) => stud(s * 0.07, 0.64, -0.135, 0.035)),
  wood([0, 0.88, -0.17], [0.44, 0.08, 0.06], LIGHT),
  wood([0, 0.95, -0.17], [0.2, 0.06, 0.05], WOOD),
  wood([0, 0.4, -0.17], [0.36, 0.04, 0.04], WOOD),
  ...pair((s) => wood([s * 0.19, 0.1, 0.04], [0.03, 0.03, 0.36], DEEP)),
  ...crest(0, 0.88, -0.14, 0.07),
];

export const MANOR: SetModels = {
  models: {
    "manor-bed": BED, "manor-nightstand": NIGHTSTAND, "manor-wardrobe": WARDROBE, "manor-dresser": DRESSER, "manor-desk": DESK,
    "manor-sofa": SOFA, "manor-armchair": ARMCHAIR, "manor-coffee-table": COFFEE_TABLE, "manor-shelf": SHELF, "manor-lamp": LAMP,
    "manor-rug": RUG, "manor-decor": HEARTH, "manor-fridge": FRIDGE, "manor-stove": STOVE, "manor-sink": SINK,
    "manor-counter": COUNTER, "manor-table": TABLE, "manor-chair": CHAIR,
  },
  lights: { "manor-lamp": [...coal(true), glow("tube", COAL, [0, 0.995, 0], [0.36, 0.012, 0.36], 1.1), glow("gem", FLAME, [0, 1.3, 0], [0.08, 0.14, 0.08], 1.6)] },
  pools: { "manor-lamp": [EMBER, 3, 0.4] },
  rolls: { "manor-rug": [0.32, SHADE, GOLD] },
};
