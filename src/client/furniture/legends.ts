/**
 * The Legends: showpieces in royal indigo lacquer and gold, each on a stepped plinth and marked with a crescent.
 */
import { PALETTE } from "../style.js";
import { CREAM, FLAT, INK, SIDEWAYS, around, ball, both, box, cone, corners, cushion, gem, glow, grid, pair, ring, strand, tube, type MaterialKind, type Part, type SetModels, type V3 } from "./kit.js";

const { amber: AMBER, pink: PINK, cyan: CYAN, violet: VIOLET } = PALETTE;
const INDIGO = 0x4a3aa8, NIGHT = 0x2c2266, LILAC = 0x8a72e0, GOLD = 0xf0b048, BRONZE = 0xb8783a, MOON = 0xffe6b0, ROSE = 0xd0408a, TEAL = 0x2aa8a0, GLASS = 0x5a4c78;

/** The turn that points a part's up along `d`. */
const aim = ([x, y, z]: V3): V3 => { const long = Math.hypot(x, y, z); return [Math.atan2(z, y), 0, -Math.asin(Math.max(-1, Math.min(1, x / long)))]; };
const middle = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const from = (a: V3, b: V3): V3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
/** A beam from `a` to `b`. */
const beam = (color: number, a: V3, b: V3, w: number, d = w, kind: MaterialKind = "painted"): Part => box(color, middle(a, b), [w, Math.hypot(...from(a, b)) + w * 0.4, d], kind, aim(from(a, b)));
/** A spike from its root to its tip. */
const spike = (color: number, a: V3, b: V3, w: number, kind: MaterialKind = "metal", d = w): Part => cone(color, middle(a, b), [w, Math.hypot(...from(a, b)), d], kind, aim(from(a, b)));
/** A smooth curve through these points. */
const curve = (color: number, points: V3[], a: number, b = a): Part[] => strand(color, points, a, b, "bone");
/** A disc on a front at `z`. */
const disc = (color: number, x: number, y: number, z: number, w: number, kind: MaterialKind = "painted", h = w): Part => tube(color, [x, y, z], [w, 0.008, h], kind, FLAT);
/** The set's mark: a crescent in a gold ring on a front at `z`. */
const mark = (x: number, y: number, z: number, size: number, ground = NIGHT): Part[] => [
  disc(GOLD, x, y, z + 0.002, size, "metal"), disc(ground, x, y, z + 0.006, size * 0.82),
  disc(MOON, x - size * 0.04, y, z + 0.01, size * 0.6, "ceramic"), disc(ground, x + size * 0.07, y + size * 0.06, z + 0.014, size * 0.5),
];
/** A four-pointed star on a front. */
const spark = (color: number, x: number, y: number, z: number, size: number, light?: number): Part[] => around(4, (a): Part => ["cone", color, [x + Math.sin(a) * size * 0.25, y + Math.cos(a) * size * 0.25, z], [size * 0.3, size * 0.5, 0.01], [0, 0, -a], light, light ? undefined : "metal"]);
/** A stepped plinth with a gold band, up to `high`. */
const plinth = (w: number, d: number, high: number, color = INDIGO): Part[] => [
  box(NIGHT, [0, high * 0.2, 0], [w, high * 0.4, d], "stone"),
  box(GOLD, [0, high * 0.45, 0], [w - 0.03, high * 0.12, d - 0.03], "metal"),
  box(color, [0, high * 0.75, 0], [w - 0.08, high * 0.5, d - 0.08], "stone"),
];
const roundPlinth = (w: number, high: number, color = INDIGO): Part[] => [
  tube(NIGHT, [0, high * 0.2, 0], [w, high * 0.4, w], "stone"),
  tube(GOLD, [0, high * 0.45, 0], [w - 0.04, high * 0.12, w - 0.04], "metal"),
  tube(color, [0, high * 0.75, 0], [w - 0.1, high * 0.5, w - 0.1], "stone"),
];

/** A lamp's lights: dim glass in the model, and light a little larger on top. */
const lit = (parts: Part[], dim = GLASS): { off: Part[]; on: Part[] } => ({
  off: parts.map(([shape, , at, size, turn]): Part => [shape, dim, at, size, turn, undefined, "ceramic"]),
  on: parts.map(([shape, color, at, [w, h, d], turn, strength]): Part => [shape, color, at, [w + 0.012, h + 0.012, d + 0.012], turn, strength]),
});

// ---- Moon throne

const THRONE: Part[] = [
  ...plinth(0.82, 0.8, 0.1),
  box(INDIGO, [0, 0.18, 0.02], [0.62, 0.16, 0.6], "painted"),
  box(GOLD, [0, 0.255, 0.02], [0.66, 0.03, 0.64], "metal"),
  cushion(ROSE, 0, 0.36, 0.08, 0.5, 0.1, 0.5),
  // the tall back with a pointed top
  box(INDIGO, [0, 0.66, -0.28], [0.64, 0.86, 0.12], "painted"),
  box(ROSE, [0, 0.68, -0.21], [0.44, 0.62, 0.04], "cloth"),
  ...[[-0.1, 0.6], [0.1, 0.6], [0, 0.74], [-0.1, 0.88], [0.1, 0.88]].map(([x, y]) => box(GOLD, [x, y, -0.188], [0.035, 0.035, 0.02], "metal", [0, 0, Math.PI / 4])),
  box(GOLD, [0, 1.1, -0.28], [0.7, 0.05, 0.15], "metal"),
  box(INDIGO, [0, 1.16, -0.28], [0.5, 0.1, 0.1], "painted"),
  ...both((s) => [
    box(GOLD, [s * 0.33, 0.7, -0.28], [0.07, 1.0, 0.07], "metal"),
    spike(GOLD, [s * 0.33, 1.2, -0.28], [s * 0.33, 1.36, -0.28], 0.08),
    gem(CYAN, [s * 0.33, 1.17, -0.24], [0.07, 0.09, 0.05], "crystal", undefined, 1.4),
    // arms with gold scrolls
    box(INDIGO, [s * 0.31, 0.38, 0.04], [0.1, 0.24, 0.54], "painted"),
    box(GOLD, [s * 0.31, 0.52, 0.04], [0.12, 0.1, 0.56], "metal"),
    disc(ROSE, s * 0.31, 0.52, 0.322, 0.07),
    box(GOLD, [s * 0.362, 0.38, 0.04], [0.012, 0.12, 0.36], "metal"),
  ]),
  // the great crescent that crowns it, and a small moon in it
  tube(GOLD, [0, 1.44, -0.28], [0.56, 0.05, 0.56], "metal", FLAT),
  disc(NIGHT, 0, 1.44, -0.252, 0.5),
  tube(MOON, [-0.03, 1.44, -0.248], [0.38, 0.008, 0.38], undefined, FLAT, 0.9),
  disc(NIGHT, 0.05, 1.48, -0.244, 0.32),
  tube(MOON, [0.08, 1.42, -0.24], [0.08, 0.008, 0.08], undefined, FLAT, 0.9),
  tube(NIGHT, [0, 1.44, -0.308], [0.5, 0.008, 0.5], "painted", [-Math.PI / 2, 0, 0]),
  tube(MOON, [0.03, 1.44, -0.312], [0.38, 0.008, 0.38], undefined, [-Math.PI / 2, 0, 0], 0.9),
  tube(NIGHT, [-0.05, 1.48, -0.316], [0.32, 0.008, 0.32], "painted", [-Math.PI / 2, 0, 0]),
  box(GOLD, [0, 0.66, -0.345], [0.4, 0.6, 0.015], "metal"),
  box(NIGHT, [0, 0.66, -0.355], [0.34, 0.54, 0.015], "painted"),
  ...mark(0, 0.18, 0.32, 0.13),
];

// ---- Dragon lamp

const SCALE = 0x3aa86a, BELLY = 0xf0c070, WING = 0x8a3ab8;
// The dragon faces the front and breathes its light up and to the right.
const DRAGON_FIRE = lit([
  glow("cone", AMBER, [0.08, 0.93, 0.25], [0.1, 0.2, 0.1], 1.8, aim([-0.6, -0.7, -0.3])),
  glow("ball", 0xffd890, [0.15, 1.02, 0.28], [0.14, 0.14, 0.14], 1.7),
  glow("cone", 0xff8a3c, [0.18, 1.15, 0.28], [0.12, 0.22, 0.12], 1.5, aim([0.2, 1, 0])),
], 0xa87860);
const DRAGON: Part[] = [
  ...plinth(0.8, 0.76, 0.12),
  // a hoard of coins
  ...[[0.24, 0.22], [0.26, -0.2]].map(([x, z]) => tube(GOLD, [x, 0.125, z], [0.1, 0.015, 0.1], "metal")),
  gem(CYAN, [0.26, 0.17, 0.08], [0.08, 0.1, 0.08], "crystal", undefined, 1.2),
  // body sitting up
  ball(SCALE, [0, 0.36, -0.08], [0.32, 0.42, 0.32], "skin"),
  ball(BELLY, [0, 0.35, 0.07], [0.18, 0.3, 0.05], "skin"),
  ...both((s) => [
    box(SCALE, [s * 0.14, 0.2, 0.0], [0.11, 0.14, 0.18], "skin"),
    box(MOON, [s * 0.14, 0.145, 0.1], [0.08, 0.04, 0.05], "bone"),
    box(SCALE, [s * 0.13, 0.44, 0.06], [0.06, 0.06, 0.14], "skin", [0.5, 0, 0]),
    // wings spread to the sides
    beam(WING, [s * 0.1, 0.5, -0.18], [s * 0.34, 0.86, -0.24], 0.04),
    box(WING, [s * 0.24, 0.62, -0.22], [0.2, 0.3, 0.03], "cloth", [0, 0, -s * 0.55]),
    box(LILAC, [s * 0.25, 0.6, -0.215], [0.1, 0.2, 0.035], "cloth", [0, 0, -s * 0.55]),
    spike(MOON, [s * 0.07, 0.88, -0.02], [s * 0.14, 1.04, -0.12], 0.06, "bone"),
    glow("box", AMBER, [s * 0.07, 0.87, 0.12], [0.04, 0.05, 0.03], 1.4, [0, s * 0.4, 0]),
  ]),
  // neck and head, looking up
  ball(SCALE, [0, 0.64, -0.04], [0.17, 0.26, 0.17], "skin"),
  ball(SCALE, [0, 0.82, 0.02], [0.24, 0.2, 0.24], "skin"),
  box(SCALE, [0.01, 0.82, 0.17], [0.12, 0.06, 0.13], "skin", [-0.3, 0, 0]),
  box(BELLY, [0.01, 0.75, 0.15], [0.1, 0.035, 0.11], "skin", [0.25, 0, 0]),
  // tail curling round the front
  ...curve(SCALE, [[-0.05, 0.22, -0.22], [-0.22, 0.17, -0.18], [-0.3, 0.16, 0.0], [-0.22, 0.16, 0.18], [-0.04, 0.16, 0.26], [0.1, 0.16, 0.25]], 0.12, 0.05),
  spike(GOLD, [0.1, 0.16, 0.25], [0.19, 0.17, 0.23], 0.07),
  ...DRAGON_FIRE.off,
];

// ---- Dragon egg

const EGG = 0x7a3ab0, EGG_Y = 0.56;
const onEgg = (a: number, up: number, out = 1): V3 => {
  const r = 0.24 * Math.cos(up) * out;
  return [Math.sin(a) * r, EGG_Y + Math.sin(up) * 0.33 * out, Math.cos(a) * r];
};
const crack = (points: [number, number][]): Part[] => points.slice(1).map(([a, up], i) => {
  const p = onEgg(...points[i]), q = onEgg(a, up), m = middle(p, q), d = from(p, q), n: V3 = [m[0], (m[1] - EGG_Y) * 0.5, m[2]];
  const side: V3 = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]];
  return glow("box", 0xff8a3c, m, [0.022, Math.hypot(...d) + 0.02, 0.03], 1.8, orient(d, side));
});
const EGG_LIGHT = lit([
  ...crack([[-0.7, 0.05], [-0.45, 0.2], [-0.2, 0.02], [0.05, 0.22], [0.3, 0.05], [0.55, 0.2], [0.75, 0.05]]),
  ...crack([[0.05, 0.22], [0.15, 0.42]]),
  ...crack([[2.0, 0.0], [2.25, 0.18], [2.5, 0.0]]),
  ...crack([[3.9, 0.0], [4.15, 0.18], [4.4, 0.0]]),
], 0x4a2a50);
const DRAGON_EGG: Part[] = [
  ...plinth(0.78, 0.78, 0.1),
  // a nest of twigs
  tube(0x8a5a3c, [0, 0.16, 0], [0.5, 0.12, 0.5], "painted"),
  ...around(10, (a, i) => box(i % 2 ? 0xc08858 : 0x9a6440, [Math.sin(a) * 0.25, 0.2 + (i % 2) * 0.05, Math.cos(a) * 0.25], [0.28, 0.05, 0.06], "painted", [0, a, 0.25 * (i % 2 ? 1 : -1)])),
  // the egg
  ball(EGG, [0, EGG_Y, 0], [0.48, 0.66, 0.48], "ceramic"),
  ...around(6, (a) => box(GOLD, onEgg(a + 0.3, -0.4, 0.98), [0.06, 0.06, 0.03], "metal", [0, a + 0.3, Math.PI / 4])),
  ...around(5, (a) => box(LILAC, onEgg(a + 0.8, 0.5, 0.98), [0.05, 0.05, 0.03], "ceramic", [0, a + 0.8, Math.PI / 4])),
  // gold claws that hold it
  ...around(3, (a) => spike(GOLD, [Math.sin(a + 1) * 0.26, 0.2, Math.cos(a + 1) * 0.26], [Math.sin(a + 1) * 0.22, 0.42, Math.cos(a + 1) * 0.22], 0.06)),
  ...EGG_LIGHT.off,
];

// ---- Ice cream machine

const FLAVORS = [0xff8ac0, 0x6ae0c8, 0xb08aff];
const ICE_CREAM: Part[] = [
  ...plinth(0.8, 0.74, 0.08),
  box(INDIGO, [0, 0.36, -0.04], [0.7, 0.56, 0.56], "painted"),
  box(GOLD, [0, 0.65, -0.04], [0.74, 0.04, 0.6], "metal"),
  ...mark(0, 0.34, 0.24, 0.26),
  // the head with three flavors
  box(NIGHT, [0, 0.88, -0.18], [0.68, 0.44, 0.26], "painted"),
  box(INDIGO, [0, 1.12, -0.06], [0.72, 0.16, 0.52], "painted"),
  box(GOLD, [0, 1.21, -0.06], [0.76, 0.03, 0.56], "metal"),
  ...grid(3, 0.22).flatMap((x, i): Part[] => [
    box(FLAVORS[i], [x, 1.12, 0.205], [0.16, 0.1, 0.02], "ceramic"),
    cone(GOLD, [x, 1.0, 0.08], [0.1, 0.1, 0.1], "metal", [Math.PI, 0, 0]),
    box(FLAVORS[i], [x, 1.05, 0.24], [0.04, 0.12, 0.04], "ceramic", [0.3, 0, 0]),
    // a cone waiting below
    cone(0xd8a060, [x, 0.75, 0.1], [0.1, 0.16, 0.1], "painted", [Math.PI, 0, 0]),
    ball(FLAVORS[i], [x, 0.86, 0.1], [0.12, 0.1, 0.12], "ceramic"),
  ]),
  box(NIGHT, [0, 0.68, 0.1], [0.66, 0.03, 0.2], "metal"),
  // a giant cone on top
  cone(0xd8a060, [0, 1.38, -0.06], [0.32, 0.32, 0.32], "painted", [Math.PI, 0, 0]),
  ball(FLAVORS[0], [0, 1.58, -0.06], [0.36, 0.2, 0.36], "ceramic"),
  ball(FLAVORS[1], [0, 1.71, -0.06], [0.26, 0.16, 0.26], "ceramic"),
  cone(FLAVORS[2], [0, 1.84, -0.06], [0.18, 0.18, 0.18], "ceramic"),
  ...both((s) => [box(GOLD, [s * 0.28, 1.27, 0.12], [0.02, 0.1, 0.02], "metal"), ...spark(MOON, s * 0.28, 1.38, 0.13, 0.14, 1.0)]),
  ...pair((s) => box(ROSE, [s * 0.355, 0.36, -0.04], [0.015, 0.4, 0.4], "painted")),
];

// ---- Soda machine

const SODA: Part[] = [
  ...plinth(0.8, 0.7, 0.08),
  box(INDIGO, [0, 0.66, -0.04], [0.7, 1.16, 0.56], "painted"),
  tube(INDIGO, [0, 1.24, -0.04], [0.7, 0.56, 0.3], "painted", FLAT),
  box(GOLD, [0, 1.24, -0.04], [0.74, 0.04, 0.6], "metal"),
  ...pair((s) => box(GOLD, [s * 0.35, 0.66, 0.24], [0.04, 1.14, 0.04], "metal")),
  // the lit sign
  box(NIGHT, [0, 1.12, 0.245], [0.6, 0.16, 0.02], "ceramic"),
  box(CYAN, [0, 1.12, 0.258], [0.52, 0.08, 0.012], undefined, undefined, 1.1),
  ...spark(CREAM, -0.14, 1.12, 0.27, 0.07, 1.6), ...spark(CREAM, 0.14, 1.12, 0.27, 0.07, 1.6),
  // window with cans
  box(NIGHT, [-0.08, 0.74, 0.245], [0.4, 0.52, 0.02], "ceramic"),
  ...[0.6, 0.76, 0.92].flatMap((y, r) => grid(3, 0.12).map((x, i) => box([TEAL, ROSE, GOLD][(i + r) % 3], [-0.08 + x, y, 0.265], [0.07, 0.12, 0.03], "ceramic"))),
  ...[0.535, 0.695, 0.855].map((y) => box(LILAC, [-0.08, y, 0.265], [0.4, 0.015, 0.04], "metal")),
  // buttons and coin slot
  ...[0.92, 0.82, 0.72].map((y, i) => box([CYAN, PINK, AMBER][i], [0.22, y, 0.255], [0.07, 0.06, 0.03], undefined, undefined, 1.2)),
  box(GOLD, [0.22, 0.58, 0.25], [0.08, 0.12, 0.03], "metal"),
  box(INK, [0.22, 0.58, 0.268], [0.015, 0.06, 0.01]),
  // the flap
  box(INK, [-0.04, 0.3, 0.245], [0.44, 0.14, 0.02]),
  box(GOLD, [-0.04, 0.38, 0.25], [0.48, 0.025, 0.03], "metal"),
  box(TEAL, [-0.1, 0.28, 0.27], [0.12, 0.07, 0.07], "ceramic", [0, 0.3, 0]),
  box(NIGHT, [0, 1.33, 0.25], [0.2, 0.16, 0.03], "painted"),
  ...mark(0, 1.33, 0.265, 0.13),
  ...pair((s) => box(TEAL, [s * 0.355, 0.66, -0.04], [0.015, 0.9, 0.36], "painted")),
  box(NIGHT, [0, 0.66, -0.325], [0.5, 0.9, 0.015], "painted"),
];

// ---- Parasol bench

/** The turn that lays a part's y along `up` and its x along `side`. */
function orient(up: V3, side: V3): V3 {
  const unit = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const y = unit(up), z = unit(cross(side, y)), x = cross(y, z);
  // columns x, y, z of M = Rx * Ry * Rz
  const ry = Math.asin(Math.max(-1, Math.min(1, z[0])));
  return Math.abs(z[0]) < 0.9999 ? [Math.atan2(-z[1], z[2]), ry, Math.atan2(-y[0], x[0])] : [Math.atan2(y[2], y[1]), ry, 0];
}
/** One stripe of the parasol's canopy, lying on its cone. */
const gore = (color: number, a: number): Part[] => {
  const at = (r: number, y: number): V3 => [Math.sin(a) * r * 1.62, 1.52 + y * 0.32 + 0.012, Math.cos(a) * r * 0.76], side: V3 = [Math.cos(a) * 1.62, 0, -Math.sin(a) * 0.76];
  const path = [at(0.14, 0.3), at(0.31, 0), at(0.49, -0.46)];
  return path.slice(1).map((q, i) => box(color, middle(path[i], q), [0.07 + i * 0.05, Math.hypot(...from(path[i], q)) + 0.01, 0.02], "cloth", orient(from(q, path[i]), side)));
};
const PARASOL: Part[] = [
  // the bench
  box(INDIGO, [0, 0.17, 0.06], [1.6, 0.08, 0.6], "painted"),
  box(GOLD, [0, 0.13, 0.06], [1.64, 0.025, 0.64], "metal"),
  ...corners(0.7, 0.24, (x, z) => box(NIGHT, [x, 0.065, z], [0.1, 0.13, 0.1], "painted"), 0.06),
  ...pair((s) => cushion(ROSE, s * 0.4, 0.3, 0.1, 0.7, 0.1, 0.5)),
  box(INDIGO, [0, 0.42, -0.22], [1.56, 0.36, 0.08], "painted"),
  ...pair((s) => box(ROSE, [s * 0.4, 0.44, -0.17], [0.66, 0.24, 0.04], "cloth")),
  box(GOLD, [0, 0.61, -0.22], [1.6, 0.035, 0.1], "metal"),
  ...both((s) => [
    box(INDIGO, [s * 0.8, 0.3, 0.06], [0.08, 0.22, 0.56], "painted"),
    box(GOLD, [s * 0.8, 0.43, 0.06], [0.1, 0.06, 0.58], "metal"),
  ]),
  // a small table between the seats with a drink
  box(NIGHT, [0, 0.3, 0.08], [0.14, 0.2, 0.3], "painted"),
  box(GOLD, [0, 0.41, 0.08], [0.18, 0.03, 0.34], "metal"),
  box(CYAN, [0, 0.48, 0.14], [0.06, 0.11, 0.06], "crystal", [0, Math.PI / 4, 0]),
  // the pole behind
  box(GOLD, [0, 0.85, -0.3], [0.05, 1.5, 0.05], "metal"),
  box(NIGHT, [0, 0.05, -0.3], [0.2, 0.1, 0.2], "stone"),
  beam(GOLD, [0, 1.5, -0.3], [0, 1.62, 0], 0.05, 0.05, "metal"),
  // the canopy, above the seats
  cone(ROSE, [0, 1.52, 0], [1.62, 0.32, 0.76], "cloth"),
  tube(GOLD, [0, 1.35, 0], [1.64, 0.03, 0.78], "metal"),
  ...Array.from({ length: 6 }, (_, i) => gore(MOON, (i / 6) * Math.PI * 2)).flat(),
  ...grid(4, 0.32).map((x) => box(INDIGO, [x, 1.3, 0.36 * Math.sqrt(1 - (x / 0.82) ** 2)], [0.18, 0.08, 0.03], "cloth")),
  box(GOLD, [0, 1.7, 0], [0.07, 0.07, 0.07], "metal", [0, Math.PI / 4, 0]),
  spike(GOLD, [0, 1.72, 0], [0, 1.84, 0], 0.05),
];

// ---- Crystal fountain

const WATER = 0x5ff0ff;
/** An eight-sided slab, `w` across its flats. */
const eight = (color: number, y: number, w: number, h: number, kind: MaterialKind = "stone", light?: number): Part[] =>
  [0, 1, 2, 3].map((i) => box(color, [0, y, 0], [w, h, w * 0.414], kind, [0, (i * Math.PI) / 4, 0], light));
const FOUNTAIN: Part[] = [
  ...eight(INDIGO, 0.135, 1.62, 0.27),
  ...around(8, (a) => box(GOLD, [Math.sin(a) * 0.76, 0.3, Math.cos(a) * 0.76], [0.68, 0.08, 0.1], "metal", [0, a, 0])),
  ...eight(0x2a6ab8, 0.28, 1.46, 0.02, "ceramic", 0.5),
  // the column and the upper bowl
  box(INDIGO, [0, 0.5, 0], [0.28, 0.44, 0.28], "stone", [0, Math.PI / 4, 0]),
  box(GOLD, [0, 0.36, 0], [0.34, 0.05, 0.34], "metal", [0, Math.PI / 4, 0]),
  box(INDIGO, [0, 0.76, 0], [0.56, 0.1, 0.56], "stone", [0, Math.PI / 4, 0]),
  box(GOLD, [0, 0.83, 0], [0.66, 0.05, 0.66], "metal", [0, Math.PI / 4, 0]),
  box(0x2a6ab8, [0, 0.86, 0], [0.58, 0.015, 0.58], "ceramic", [0, Math.PI / 4, 0], 0.6),
  box(INDIGO, [0, 0.98, 0], [0.16, 0.24, 0.16], "stone", [0, Math.PI / 4, 0]),
  // the crystal on top
  gem(WATER, [0, 1.32, 0], [0.26, 0.5, 0.26], "crystal", undefined, 1.3),
  ...around(3, (a) => glow("cone", VIOLET, [Math.sin(a + 0.4) * 0.15, 1.18, Math.cos(a + 0.4) * 0.15], [0.09, 0.26, 0.09], 1.0, aim([Math.sin(a + 0.4) * 0.5, 1, Math.cos(a + 0.4) * 0.5]))),
  // falling water
  ...[0, 1, 2, 3].flatMap((i) => {
    const a = Math.PI / 4 + (i * Math.PI) / 2, at = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r], side: V3 = [Math.cos(a), 0, -Math.sin(a)];
    const path = [at(0.3, 0.86), at(0.42, 0.8), at(0.5, 0.6), at(0.53, 0.29)];
    return [
      ...path.slice(1).map((b, k): Part => ["box", WATER, middle(path[k], b), [0.07, Math.hypot(...from(path[k], b)) + 0.02, 0.025], orient(from(path[k], b), side), 1.1]),
      box(WATER, at(0.53, 0.295), [0.16, 0.01, 0.16], undefined, [0, a, 0], 0.9),
    ];
  }),
  // crystals around the rim
  ...around(4, (a) => glow("cone", VIOLET, [Math.sin(a) * 0.76, 0.44, Math.cos(a) * 0.76], [0.07, 0.22, 0.07], 1.0)),
];

// ---- Golden elephant

// Seen from the side, so its raised trunk reads from the front.
const ELEPHANT: Part[] = [
  ...plinth(0.82, 0.7, 0.16),
  box(ROSE, [0, 0.17, 0], [0.66, 0.02, 0.52], "cloth"),
  ...corners(0.15, 0.11, (x, z) => [tube(GOLD, [x - 0.1, 0.3, z], [0.12, 0.26, 0.12], "metal"), box(BRONZE, [x - 0.1, 0.2, z], [0.14, 0.04, 0.14], "metal")]),
  ball(GOLD, [-0.1, 0.54, 0], [0.5, 0.36, 0.36], "metal"),
  // a blanket on its back
  box(ROSE, [-0.12, 0.715, 0], [0.24, 0.04, 0.26], "cloth"),
  ...pair((s) => box(ROSE, [-0.12, 0.58, s * 0.175], [0.22, 0.2, 0.03], "cloth", [s * -0.12, 0, 0])),
  box(MOON, [-0.12, 0.5, 0.19], [0.22, 0.025, 0.02], "cloth"),
  gem(CYAN, [-0.12, 0.77, 0], [0.08, 0.09, 0.08], "crystal", undefined, 1.3),
  // head, ears, tusks and a raised trunk
  ball(GOLD, [0.15, 0.66, 0], [0.26, 0.28, 0.26], "metal"),
  ...both((s) => [
    ball(GOLD, [0.06, 0.68, s * 0.15], [0.2, 0.28, 0.04], "metal", [0, s * 0.35, 0]),
    ball(BRONZE, [0.07, 0.68, s * 0.17], [0.12, 0.18, 0.02], "metal", [0, s * 0.35, 0]),
    spike(MOON, [0.22, 0.58, s * 0.07], [0.34, 0.62, s * 0.09], 0.04, "bone"),
  ]),
  box(INK, [0.2, 0.71, 0.12], [0.035, 0.045, 0.03], "ceramic"),
  ...curve(GOLD, [[0.24, 0.64, 0], [0.3, 0.52, 0], [0.34, 0.46, 0], [0.37, 0.56, 0], [0.36, 0.7, 0], [0.32, 0.8, 0]], 0.1, 0.05),
  ...curve(GOLD, [[-0.33, 0.58, 0], [-0.38, 0.46, 0], [-0.37, 0.36, 0]], 0.04, 0.03),
  ...mark(0, 0.12, 0.31, 0.075),
];

// ---- Champion's trophy

const TROPHY: Part[] = [
  ...plinth(0.7, 0.7, 0.14),
  box(INDIGO, [0, 0.3, 0], [0.4, 0.32, 0.4], "painted"),
  box(GOLD, [0, 0.47, 0], [0.46, 0.04, 0.46], "metal"),
  ...mark(0, 0.3, 0.2, 0.2),
  tube(GOLD, [0, 0.52, 0], [0.3, 0.06, 0.3], "metal"),
  tube(GOLD, [0, 0.64, 0], [0.08, 0.2, 0.08], "metal"),
  ball(GOLD, [0, 0.64, 0], [0.14, 0.08, 0.14], "metal"),
  cone(GOLD, [0, 0.86, 0], [0.46, 0.3, 0.46], "metal", [Math.PI, 0, 0]),
  tube(GOLD, [0, 1.05, 0], [0.46, 0.1, 0.46], "metal"),
  tube(BRONZE, [0, 1.105, 0], [0.4, 0.01, 0.4], "metal"),
  ...pair((s) => ring(GOLD, [s * 0.27, 0.98, 0], [0.18, 0.3, 0.22], "metal", FLAT)),
  // a star above it
  tube(GOLD, [0, 1.16, 0], [0.03, 0.12, 0.03], "metal"),
  ...around(5, (a) => cone(MOON, [Math.sin(a) * 0.07, 1.32 + Math.cos(a) * 0.07, 0], [0.1, 0.14, 0.04], undefined, [0, 0, -a], 0.8)),
  ball(MOON, [0, 1.32, 0], [0.1, 0.1, 0.05], undefined, undefined, 0.8),
  ...pair((s) => box(ROSE, [s * 0.205, 0.3, 0], [0.015, 0.24, 0.3], "cloth")),
  gem(ROSE, [0, 1.05, 0.23], [0.07, 0.07, 0.04], "crystal", undefined, 1.2),
];

// ---- Amber lamp

const AMBER_LIGHT = lit([
  glow("gem", AMBER, [0, 0.78, 0], [0.36, 0.56, 0.36], 1.3),
  glow("gem", 0xffd890, [0, 0.78, 0.1], [0.14, 0.26, 0.14], 1.8),
], 0xc8803a);
const AMBER_LAMP: Part[] = [
  ...roundPlinth(0.6, 0.1),
  tube(INDIGO, [0, 0.28, 0], [0.12, 0.36, 0.12], "painted"),
  tube(GOLD, [0, 0.47, 0], [0.46, 0.05, 0.46], "metal"),
  ...AMBER_LIGHT.off,
  // a cage of gold
  ...around(4, (a) => tube(GOLD, [Math.sin(a + 0.8) * 0.21, 0.78, Math.cos(a + 0.8) * 0.21], [0.03, 0.6, 0.03], "metal")),
  tube(GOLD, [0, 1.08, 0], [0.46, 0.04, 0.46], "metal"),
  cone(INDIGO, [0, 1.18, 0], [0.44, 0.16, 0.44], "painted"),
  spike(GOLD, [0, 1.24, 0], [0, 1.38, 0], 0.06),
  box(INDIGO, [0, 0.3, 0], [0.18, 0.16, 0.18], "painted"),
  ...mark(0, 0.3, 0.09, 0.12),
  ...around(4, (a) => spike(GOLD, [Math.sin(a + 0.8) * 0.21, 1.1, Math.cos(a + 0.8) * 0.21], [Math.sin(a + 0.8) * 0.23, 1.2, Math.cos(a + 0.8) * 0.23], 0.04)),
];

// ---- DJ desk

const DJ_LIGHT = lit([
  ...grid(7, 0.2).map((x, i) => glow("box", [PINK, VIOLET, CYAN, AMBER][i % 4], [x, 0.24 + (i % 3) * 0.03, 0.33], [0.12, 0.1 + ((i * 5) % 3) * 0.06, 0.02], 1.5)),
  glow("box", CYAN, [0, 0.5, 0.34], [1.6, 0.025, 0.025], 1.6),
  ...pair((s) => glow("tube", s > 0 ? PINK : CYAN, [s * 0.5, 0.6, 0], [0.12, 0.02, 0.12], 1.5)),
  ...pair((s) => glow("ball", s > 0 ? VIOLET : AMBER, [s * 0.76, 1.02, -0.26], [0.1, 0.1, 0.1], 1.6)),
]);
const DJ_DESK: Part[] = [
  box(NIGHT, [0, 0.04, 0], [1.66, 0.08, 0.7], "stone"),
  box(INDIGO, [0, 0.28, 0], [1.6, 0.42, 0.64], "painted"),
  box(NIGHT, [0, 0.28, 0.322], [1.46, 0.3, 0.01], "ceramic"),
  box(GOLD, [0, 0.52, 0], [1.7, 0.05, 0.72], "metal"),
  box(NIGHT, [0, 0.555, 0], [1.6, 0.03, 0.64], "ceramic"),
  // two decks
  ...both((s) => [
    tube(LILAC, [s * 0.5, 0.575, 0], [0.44, 0.015, 0.44], "metal"),
    tube(INK, [s * 0.5, 0.588, 0], [0.38, 0.01, 0.38]),
    box(GOLD, [s * 0.5 + 0.16, 0.62, -0.08], [0.02, 0.02, 0.24], "metal", [0, 0.4, 0]),
    // light posts
    box(GOLD, [s * 0.76, 0.78, -0.26], [0.04, 0.44, 0.04], "metal"),
    cone(INDIGO, [s * 0.76, 0.96, -0.26], [0.14, 0.08, 0.14], "painted", [Math.PI, 0, 0]),
  ]),
  // the mixer
  box(LILAC, [0, 0.59, 0], [0.36, 0.05, 0.46], "metal"),
  ...grid(3, 0.1).flatMap((x, i) => [box(INK, [x, 0.62, 0.08], [0.02, 0.01, 0.18]), box(MOON, [x, 0.63, 0.04 + (i % 2) * 0.08], [0.05, 0.03, 0.03], "ceramic"), box(GOLD, [x, 0.63, -0.14], [0.04, 0.04, 0.04], "metal")]),
  // headphones
  ...curve(ROSE, [[-0.1, 0.62, -0.26], [-0.06, 0.7, -0.28], [0.06, 0.7, -0.28], [0.1, 0.62, -0.26]], 0.03),
  ...pair((s) => box(NIGHT, [s * 0.1, 0.62, -0.26], [0.04, 0.08, 0.08], "ceramic")),
  ...DJ_LIGHT.off,
];

// ---- Typewriter

const TYPEWRITER: Part[] = [
  // its little desk
  box(NIGHT, [0, 0.03, 0], [0.6, 0.06, 0.5], "stone"),
  box(INDIGO, [0, 0.22, 0], [0.22, 0.34, 0.22], "painted"),
  ...mark(0, 0.22, 0.11, 0.14),
  box(GOLD, [0, 0.41, 0], [0.78, 0.04, 0.66], "metal"),
  box(INDIGO, [0, 0.44, 0], [0.74, 0.03, 0.62], "painted"),
  // the machine
  box(TEAL, [0, 0.5, 0.04], [0.56, 0.1, 0.44], "ceramic"),
  box(TEAL, [0, 0.6, -0.08], [0.56, 0.16, 0.2], "ceramic"),
  box(GOLD, [0, 0.69, -0.08], [0.58, 0.02, 0.22], "metal"),
  ...[0, 1, 2].flatMap((r) => grid(6, 0.075).map((x) => box(MOON, [x + (r % 2) * 0.03 - 0.015, 0.565 + r * 0.03, 0.2 - r * 0.06], [0.05, 0.03, 0.045], "ceramic"))),
  box(MOON, [0, 0.56, 0.25], [0.24, 0.025, 0.03], "ceramic"),
  tube(INK, [0, 0.76, -0.1], [0.1, 0.66, 0.1], "ceramic", SIDEWAYS),
  ...pair((s) => tube(GOLD, [s * 0.35, 0.76, -0.1], [0.08, 0.05, 0.08], "metal", SIDEWAYS)),
  beam(GOLD, [-0.34, 0.8, -0.1], [-0.3, 0.86, 0.04], 0.025, 0.025, "metal"),
  // the paper with lines on it
  box(CREAM, [0, 0.92, -0.14], [0.36, 0.3, 0.015], "painted", [-0.15, 0, 0]),
  ...[0, 1, 2, 3].map((i) => box(INDIGO, [-0.02 + (i % 2) * 0.02, 1.0 - i * 0.045, -0.14 + 0.01 - (0.08 - i * 0.045) * 0.15], [0.26 - (i % 3) * 0.04, 0.015, 0.01], "painted", [-0.15, 0, 0])),
  // a mug beside it
  box(CREAM, [-0.33, 0.47, 0.18], [0.08, 0.03, 0.14], "painted", [0, 0.2, 0]),
  box(GOLD, [0, 0.5, 0.265], [0.3, 0.02, 0.015], "metal"),
];

// ---- Star hammock

const palm = (s: number): Part[] => [
  box(NIGHT, [s * 0.7, 0.06, 0], [0.3, 0.12, 0.3], "stone"),
  box(GOLD, [s * 0.7, 0.13, 0], [0.26, 0.03, 0.26], "metal"),
  ...curve(0xa87a50, [[s * 0.7, 0.14, 0], [s * 0.74, 0.6, 0.01], [s * 0.68, 1.05, 0], [s * 0.56, 1.42, 0]], 0.12, 0.08),
  ...[0, 1, 2, 3, 4].flatMap((i) => {
    const b = (i / 5) * Math.PI * 2 + (s > 0 ? 0.3 : 0), side: V3 = [Math.cos(b), 0, -Math.sin(b)], at = (t: number, y: number): V3 => [s * 0.56 + Math.sin(b) * 0.27 * t, y, Math.cos(b) * 0.36 * t];
    const [p, q, r] = [at(0, 1.44), at(0.55, 1.47), at(1, 1.32)], color = i % 2 ? 0x3aa86a : 0x5fc070;
    return [box(color, middle(p, q), [0.13, Math.hypot(...from(p, q)) + 0.03, 0.025], "cloth", orient(from(p, q), side)), cone(color, middle(q, r), [0.13, Math.hypot(...from(q, r)) + 0.02, 0.015], "cloth", orient(from(q, r), [-side[0], 0, -side[2]]))];
  }),
  box(GOLD, [s * 0.56, 1.37, 0.06], [0.06, 0.06, 0.06], "ceramic", [0.5, 0.5, 0]),
];
const HAMMOCK: Part[] = [
  ...palm(-1), ...palm(1),
  // the cloth, sagging in the middle
  cushion(INDIGO, 0, 0.36, 0.05, 0.44, 0.06, 0.5),
  ...both((s) => [
    box(INDIGO, [s * 0.36, 0.4, 0.05], [0.32, 0.05, 0.44], "cloth", [0, 0, s * 0.45]),
    box(ROSE, [s * 0.36, 0.43, 0.05], [0.32, 0.01, 0.12], "cloth", [0, 0, s * 0.45]),
    box(GOLD, [s * 0.5, 0.48, 0.05], [0.04, 0.04, 0.46], "metal"),
    beam(MOON, [s * 0.5, 0.48, 0.2], [s * 0.72, 0.7, 0.01], 0.025, 0.025, "cloth"),
    beam(MOON, [s * 0.5, 0.48, -0.1], [s * 0.72, 0.7, 0.01], 0.025, 0.025, "cloth"),
    box(MOON, [s * 0.72, 0.7, 0.01], [0.13, 0.04, 0.13], "cloth"),
  ]),
  box(ROSE, [0, 0.362, 0.05], [0.44, 0.006, 0.12], "cloth"),
  box(GOLD, [0, 0.33, 0.305], [0.44, 0.04, 0.015], "cloth"),
  box(MOON, [-0.3, 0.46, -0.06], [0.14, 0.08, 0.2], "cloth", [0, 0, -0.45]),
];

// ---- Laser gate

const ARCH_Y = 1.1, ARCH_R = 0.55, BEAMS = [0.25, 0.45, 0.65, 0.85, 1.05];
const KEYSTONE = lit([glow("gem", AMBER, [0, ARCH_Y + ARCH_R + 0.02, 0.18], [0.12, 0.14, 0.06], 1.6)]);
/** Only there while the gate is closed. */
const LASER: Part[] = [
  ...BEAMS.map((y, i) => glow("box", i % 2 ? PINK : CYAN, [0, y, 0], [1.12, 0.03, 0.03], 1.8)),
  glow("box", PINK, [0, 0.65, 0], [1.3, 0.025, 0.025], 1.6, [0, 0, 0.62]),
  glow("box", CYAN, [0, 0.65, 0], [1.3, 0.025, 0.025], 1.6, [0, 0, -0.62]),
  ...KEYSTONE.on,
];
const LASER_GATE: Part[] = [
  // a flat threshold to walk over
  box(NIGHT, [0, 0.008, 0], [1.7, 0.016, 0.6], "stone"),
  box(INDIGO, [0, 0.018, 0], [1.6, 0.006, 0.5], "stone"),
  ...pair((s) => box(GOLD, [0, 0.02, s * 0.25], [1.6, 0.01, 0.03], "metal")),
  ...both((s) => [
    box(INDIGO, [s * 0.68, ARCH_Y / 2, 0], [0.22, ARCH_Y, 0.3], "stone"),
    box(GOLD, [s * 0.68, 0.06, 0], [0.26, 0.1, 0.34], "metal"),
    box(GOLD, [s * 0.68, ARCH_Y, 0], [0.26, 0.06, 0.34], "metal"),
    box(NIGHT, [s * 0.565, 0.65, 0], [0.02, 0.92, 0.1], "ceramic"),
    // where the beams come from
    ...BEAMS.map((y, i) => glow("box", i % 2 ? PINK : CYAN, [s * 0.552, y, 0], [0.012, 0.05, 0.05], 0.9)),
    ...mark(s * 0.68, 0.55, 0.15, 0.14),
  ]),
  // the arch
  ...Array.from({ length: 9 }, (_, i) => {
    const a = ((i + 0.5) / 9) * Math.PI, r = ARCH_R + 0.06;
    return box(i % 2 ? INDIGO : 0x5a48c0, [Math.cos(a) * r, ARCH_Y + Math.sin(a) * ARCH_R, 0], [0.28, 0.22, 0.3], "stone", [0, 0, a - Math.PI / 2]);
  }),
  box(GOLD, [0, ARCH_Y + ARCH_R + 0.02, 0], [0.2, 0.28, 0.34], "metal"),
  // a ticket box on the side
  box(GOLD, [0.68, 0.8, 0.17], [0.1, 0.12, 0.04], "metal"),
  box(INK, [0.68, 0.8, 0.192], [0.06, 0.015, 0.01]),
  ...KEYSTONE.off,
];

// ---- Breeze fan

const FAN_Y = 1.0;
const FAN_LIGHT = lit(around(4, (a) => glow("ball", CYAN, [Math.sin(a + 0.4) * 0.15, FAN_Y + Math.cos(a + 0.4) * 0.15, 0.08], [0.12, 0.22, 0.025], 1.3, [0, 0, -(a + 0.4)])), LILAC);
const FAN: Part[] = [
  ...roundPlinth(0.56, 0.1),
  tube(GOLD, [0, 0.5, -0.06], [0.06, 0.8, 0.06], "metal"),
  tube(INDIGO, [0, FAN_Y, -0.1], [0.18, 0.22, 0.18], "painted", FLAT),
  // the cage
  ring(GOLD, [0, FAN_Y, 0.06], [0.62, 0.3, 0.62], "metal", FLAT),
  ring(INDIGO, [0, FAN_Y, 0.0], [0.6, 0.2, 0.6], "painted", FLAT),
  ...around(6, (a) => box(GOLD, [Math.sin(a) * 0.15, FAN_Y + Math.cos(a) * 0.15, 0.14], [0.012, 0.3, 0.012], "metal", [0, 0, -a])),
  ...around(6, (a) => box(GOLD, [Math.sin(a) * 0.3, FAN_Y + Math.cos(a) * 0.3, 0.1], [0.015, 0.015, 0.1], "metal")),
  tube(GOLD, [0, FAN_Y, 0.1], [0.1, 0.1, 0.1], "metal", FLAT),
  ...mark(0, FAN_Y, 0.15, 0.08),
  ...FAN_LIGHT.off,
  box(INDIGO, [0, 0.13, 0.14], [0.16, 0.06, 0.1], "painted"),
  ...grid(3, 0.045).map((x, i) => box([ROSE, TEAL, MOON][i], [x, 0.17, 0.14], [0.03, 0.02, 0.04], "ceramic")),
];

export const LEGENDS: SetModels = {
  models: {
    "moon-throne": THRONE, "dragon-lamp": DRAGON, "dragon-egg": DRAGON_EGG, "ice-cream": ICE_CREAM, "soda-machine": SODA,
    parasol: PARASOL, fountain: FOUNTAIN, elephant: ELEPHANT, trophy: TROPHY, "amber-lamp": AMBER_LAMP,
    "dj-desk": DJ_DESK, typewriter: TYPEWRITER, hammock: HAMMOCK, "laser-gate": LASER_GATE, fan: FAN,
  },
  lights: {
    "dragon-lamp": DRAGON_FIRE.on, "dragon-egg": EGG_LIGHT.on, "amber-lamp": AMBER_LIGHT.on,
    "dj-desk": DJ_LIGHT.on, "laser-gate": LASER, fan: FAN_LIGHT.on,
  },
  pools: {
    "dragon-lamp": [AMBER, 3, 0.4], "dragon-egg": [0xff8a3c, 2.6, 0.32], "amber-lamp": [AMBER, 3, 0.42],
    "dj-desk": [VIOLET, 3.2, 0.32], "laser-gate": [PINK, 3, 0.3], fan: [CYAN, 2.6, 0.28],
  },
};
