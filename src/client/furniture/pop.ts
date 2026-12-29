/** Retro Pop: round 70s plastic in orange and cyan with cream, on tulip feet, with targets of rings. */
import { FLAT, INK, SIDEWAYS, around, ball, books, both, box, cone, corners, glow, grid, mug, pair, patch, plate, potted, ring, strand, tube, type MaterialKind, type Part, type SetModels, type V3 } from "./kit.js";

const ORANGE = 0xff8a2c, DEEP = 0xe0602a, CYAN = 0x2ed2e4, TEAL = 0x1a94b4, CREAM = 0xffe4b8, LEMON = 0xffd04a, PINK = 0xff6aa8, PLUM = 0x3c2650, CHROME = 0xd0c8ec, LEAF = 0x5cc86a, COFFEE = 0x3a1a14;
const FLIP: V3 = [Math.PI, 0, 0];
const P: MaterialKind = "ceramic";
const BOOKS = [ORANGE, CYAN, LEMON, PINK, CREAM, TEAL];

const plastic = (color: number, at: V3, size: V3, turn?: V3) => box(color, at, size, P, turn);
const round = (color: number, at: V3, size: V3, turn?: V3) => tube(color, at, size, P, turn);
const bubble = (color: number, at: V3, size: V3, turn?: V3) => ball(color, at, size, P, turn);
const soft = (color: number, at: V3, size: V3, turn?: V3) => ball(color, at, size, "cloth", turn);
/** A flat disc on a front at `z`. */
const dot = (color: number, x: number, y: number, z: number, w: number, h = w, kind: MaterialKind = P) => tube(color, [x, y, z], [w, 0.01, h], kind, FLAT);
/** A flat disc lying on `y`. */
const spot = (color: number, x: number, y: number, z: number, w: number, d = w, kind: MaterialKind = P) => tube(color, [x, y, z], [w, 0.01, d], kind);
/** The set's motif: a target of rings on a front. */
const target = (x: number, y: number, z: number, w: number, a = CREAM, b = CYAN, c = ORANGE): Part[] => [dot(a, x, y, z, w), dot(b, x, y, z + 0.004, w * 0.66), dot(c, x, y, z + 0.008, w * 0.32)];
const knob = (color: number, x: number, y: number, z: number, w = 0.05) => bubble(color, [x, y, z + 0.012], [w, w, 0.04]);

/** A tulip foot from the floor up to `high`. */
const tulip = (x: number, z: number, high: number, wide = 0.42, color = CREAM): Part[] => [
  cone(color, [x, high * 0.2, z], [wide, high * 0.4, wide], P),
  round(color, [x, high / 2, z], [wide * 0.2, high, wide * 0.2]),
  cone(color, [x, high * 0.84, z], [wide * 0.75, high * 0.32, wide * 0.75], P, FLIP),
];
/** A slab with round ends, like a pill seen from above. */
const pill = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, kind: MaterialKind = P): Part[] => [
  box(color, [x, y, z], [w - d, h, d], kind),
  ...pair((s) => tube(color, [x + (s * (w - d)) / 2, y, z], [d, h, d], kind)),
];
/** A block whose upright edges are round. */
const capsule = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 0.12): Part[] => [
  plastic(color, [x, y, z], [w - 2 * r, h, d]),
  plastic(color, [x, y, z], [w, h - 0.002, d - 2 * r]),
  ...corners(w / 2 - r, d / 2 - r, (a, b) => round(color, [x + a, y, b], [2 * r, h - 0.001, 2 * r]), z),
];
/** A flat pill on a front, for doors and drawers. */
const lozenge = (color: number, x: number, y: number, z: number, w: number, h: number, kind: MaterialKind = P): Part[] => Math.abs(w - h) < 0.02 ? [dot(color, x, y, z + 0.001, w, h, kind)] : w > h
  ? [box(color, [x, y, z], [w - h, h, 0.012], kind), ...pair((s) => dot(color, x + (s * (w - h)) / 2, y, z + 0.001, h, h, kind))]
  : [box(color, [x, y, z], [w, h - w, 0.012], kind), ...pair((s) => dot(color, x, y + (s * (h - w)) / 2, z + 0.001, w, w, kind))];
const cup = (color: number, x: number, y: number, z: number, w = 0.09): Part[] => [mug(color, x, y, z, w), spot(COFFEE, x, y + w * 1.1 + 0.002, z, w * 0.78)];
const pipe = (color: number, points: V3[], from: number, to = from, kind: MaterialKind = P): Part[] => strand(color, points, from, to, "metal").map(([s, c, at, size, turn]): Part => [s, c, at, size, turn, undefined, kind]);
const flower = (x: number, y: number, z: number, petal: number, heart: number, w = 0.16): Part[] => [
  ...around(5, (a) => dot(petal, x + Math.sin(a) * w * 0.3, y + Math.cos(a) * w * 0.3, z, w * 0.42)),
  dot(heart, x, y, z + 0.005, w * 0.36),
];

// ---- bedroom

const BED: Part[] = [
  // a round orange base on a cyan plinth
  round(ORANGE, [0, 0.12, 0.02], [1.66, 0.24, 1.62]),
  tube(CREAM, [0, 0.3, 0.02], [1.56, 0.16, 1.52], "cloth"),
  // the blanket, its top at the seats' height
  tube(CYAN, [0, 0.31, 0.2], [1.6, 0.18, 1.22], "cloth"),
  ...[[-0.42, 0.32, 0.42], [0.36, 0.42, 0.34], [0.05, 0.05, 0.24]].flatMap(([x, z, w], i): Part[] => [spot(i % 2 ? LEMON : CREAM, x, 0.403, z, w, w, "cloth"), spot(i % 2 ? ORANGE : TEAL, x, 0.407, z, w * 0.5, w * 0.5, "cloth")]),
  spot(LEMON, 0.52, 0.403, 0.0, 0.16, 0.16, "cloth"),
  // a headboard of bubbles
  plastic(ORANGE, [0, 0.4, -0.68], [1.0, 0.44, 0.14]),
  soft(ORANGE, [0, 0.68, -0.7], [0.78, 0.78, 0.26]),
  ...pair((s) => soft(CYAN, [s * 0.52, 0.56, -0.68], [0.5, 0.5, 0.24])),
  ...target(0, 0.8, -0.57, 0.3, CREAM, CYAN, ORANGE),
  ...pair((s) => dot(CREAM, s * 0.56, 0.62, -0.565, 0.14)),
  // pillows
  ...pair((s) => soft(CREAM, [s * 0.36, 0.46, -0.42], [0.56, 0.18, 0.32], [0.2, 0, 0])),
  soft(LEMON, [0, 0.5, -0.3], [0.24, 0.22, 0.14], [0.2, 0, 0]),
];

const NIGHTSTAND: Part[] = [
  round(CREAM, [0, 0.03, 0], [0.36, 0.06, 0.36]),
  round(CREAM, [0, 0.08, 0], [0.14, 0.08, 0.14]),
  bubble(ORANGE, [0, 0.27, 0], [0.66, 0.42, 0.66]),
  round(CREAM, [0, 0.42, 0], [0.52, 0.04, 0.52]),
  bubble(CYAN, [0, 0.27, 0.27], [0.3, 0.2, 0.14]),
  knob(CREAM, 0, 0.27, 0.335, 0.06),
  // a little round clock and a book
  box(TEAL, [-0.08, 0.455, 0.04], [0.2, 0.03, 0.15], "painted", [0, 0.3, 0]),
  bubble(LEMON, [0.1, 0.52, -0.04], [0.16, 0.16, 0.12]),
  dot(CREAM, 0.1, 0.52, 0.022, 0.11),
  box(INK, [0.1, 0.535, 0.03], [0.012, 0.04, 0.008]),
  box(INK, [0.115, 0.52, 0.03], [0.035, 0.012, 0.008]),
  ...pair((s) => bubble(ORANGE, [0.1 + s * 0.06, 0.6, -0.04], [0.05, 0.05, 0.05])),
];

const WARDROBE: Part[] = [
  plastic(TEAL, [0, 0.04, -0.04], [1.2, 0.08, 0.4]),
  ...pill(ORANGE, 0, 0.7, -0.04, 1.66, 1.24, 0.62),
  ...pill(CREAM, 0, 1.34, -0.04, 1.68, 0.06, 0.64),
  // two tall capsule doors
  ...both((s) => [
    ...lozenge(s < 0 ? CYAN : CREAM, s * 0.28, 0.7, 0.276, 0.5, 1.04),
    knob(ORANGE, s * 0.1, 0.66, 0.284, 0.07),
  ]),
  ...target(-0.28, 0.95, 0.286, 0.3, CREAM, ORANGE, LEMON),
  ...flower(0.28, 0.95, 0.286, ORANGE, LEMON, 0.3),
  ...pair((s) => tube(s < 0 ? CYAN : CREAM, [s * 0.26, 0.8, -0.355], [0.34, 0.01, 0.34], P, [-Math.PI / 2, 0, 0])),
  // a hat box on top
  round(CYAN, [0.42, 1.44, -0.04], [0.34, 0.14, 0.34]),
  spot(CREAM, 0.42, 1.513, -0.04, 0.3),
];

const DRESSER: Part[] = [
  plastic(TEAL, [0, 0.05, 0], [1.1, 0.1, 0.4]),
  ...pill(CREAM, 0, 0.36, 0, 1.7, 0.54, 0.62),
  box(ORANGE, [0, 0.632, 0], [1.08, 0.008, 0.58], P),
  ...pair((s) => spot(ORANGE, s * 0.54, 0.636, 0, 0.58)),
  // jellybean drawers in three flavors
  ...[CYAN, ORANGE, LEMON].flatMap((color, i) => {
    const x = (i - 1) * 0.36;
    return [...lozenge(color, x, 0.36, 0.315, 0.3, 0.42), knob(CREAM, x, 0.36, 0.32, 0.07)];
  }),
  // a round mirror on a stand
  round(TEAL, [-0.35, 0.68, -0.16], [0.06, 0.1, 0.06]),
  round(ORANGE, [-0.35, 0.98, -0.16], [0.5, 0.05, 0.5], FLAT),
  dot(0xbfe8f4, -0.35, 0.98, -0.132, 0.4, 0.4, "metal"),
  box(CREAM, [-0.43, 1.04, -0.124], [0.03, 0.14, 0.006], P, [0, 0, -0.6]),
  // perfume and a plant
  bubble(PINK, [0.2, 0.7, 0.02], [0.12, 0.13, 0.12]),
  round(LEMON, [0.2, 0.78, 0.02], [0.04, 0.05, 0.04]),
  ...potted(CYAN, LEAF, 0.55, 0.64, -0.06, 0.9),
];

const DESK: Part[] = [
  ...both((s) => tulip(s * 0.52, 0, 0.42, 0.4)),
  ...pill(ORANGE, 0, 0.43, 0, 1.7, 0.05, 0.72),
  box(CREAM, [0, 0.458, 0], [0.98, 0.008, 0.62], P),
  ...pair((s) => spot(CREAM, s * 0.49, 0.462, 0, 0.62)),
  // a drawer hanging under the top
  plastic(CYAN, [0, 0.36, 0.02], [0.5, 0.1, 0.5]),
  knob(CREAM, 0, 0.36, 0.27),
  // a round little screen
  round(CREAM, [-0.3, 0.49, -0.1], [0.16, 0.04, 0.16]),
  bubble(CYAN, [-0.3, 0.64, -0.12], [0.36, 0.32, 0.28]),
  dot(PLUM, -0.3, 0.64, 0.022, 0.24, 0.2),
  glow("box", 0x40e5d0, [-0.3, 0.64, 0.03], [0.14, 0.1, 0.01], 0.9),
  box(CREAM, [0.12, 0.474, 0.1], [0.26, 0.012, 0.2], "painted", [0, -0.2, 0]),
  box(ORANGE, [0.14, 0.484, 0.1], [0.16, 0.012, 0.02], P, [0, 0.5, 0]),
  ...books(BOOKS, 0.42, 0.468, -0.14, 4, 0.2, 0.16),
  ...cup(LEMON, 0.5, 0.468, 0.14),
];

// ---- living room

const SOFA: Part[] = [
  ...pill(CREAM, 0, 0.03, 0, 1.4, 0.06, 0.5),
  ...pill(ORANGE, 0, 0.14, 0, 1.7, 0.16, 0.8),
  // seat cushions
  ...pair((s) => box(CYAN, [s * 0.34, 0.28, 0.07], [0.66, 0.12, 0.58], "cloth")),
  // the back: a long roll of orange with cyan pads
  round(ORANGE, [0, 0.5, -0.28], [0.24, 1.4, 0.24], SIDEWAYS),
  plastic(ORANGE, [0, 0.36, -0.3], [1.4, 0.3, 0.2]),
  ...pair((s) => soft(TEAL, [s * 0.36, 0.5, -0.19], [0.62, 0.34, 0.14], [-0.1, 0, 0])),
  ...pair((s) => dot(CREAM, s * 0.36, 0.52, -0.118, 0.08, 0.08, "cloth")),
  // round arms
  ...both((s) => [
    round(ORANGE, [s * 0.72, 0.36, 0.02], [0.26, 0.66, 0.26], FLAT),
    plastic(ORANGE, [s * 0.72, 0.27, 0.02], [0.24, 0.18, 0.62]),
    ...target(s * 0.72, 0.36, 0.355, 0.18),
  ]),
  soft(LEMON, [0, 0.46, -0.1], [0.26, 0.26, 0.12], [-0.2, 0, 0.3]),
  dot(ORANGE, 0, 0.47, -0.04, 0.1, 0.1, "cloth"),
];

/** The pod chair: a ball of plastic cut open to the front, with orange inside. */
const POD: Part[] = [
  cone(CREAM, [0, 0.05, 0.02], [0.42, 0.1, 0.42], P),
  round(CREAM, [0, 0.1, 0.02], [0.1, 0.16, 0.1]),
  bubble(ORANGE, [0, 0.22, 0.0], [0.72, 0.18, 0.7]),
  // the back and the sides of the ball
  bubble(ORANGE, [0, 0.56, -0.26], [0.8, 0.8, 0.3]),
  soft(CREAM, [0, 0.56, -0.2], [0.66, 0.66, 0.2]),
  ...both((s) => [
    bubble(ORANGE, [s * 0.29, 0.5, -0.12], [0.2, 0.66, 0.46], [0, s * 0.35, 0]),
    soft(CREAM, [s * 0.25, 0.5, -0.08], [0.1, 0.5, 0.32], [0, s * 0.35, 0]),
  ]),
  tube(CYAN, [0, 0.28, 0.08], [0.5, 0.08, 0.5], "cloth"),
  dot(CYAN, 0, 0.62, -0.1, 0.16, 0.16, "cloth"),
];

const COFFEE_TABLE: Part[] = [
  ...both((s) => tulip(s * 0.4, 0, 0.18, 0.3)),
  bubble(CYAN, [0, 0.2, 0], [1.66, 0.1, 0.8]),
  round(CYAN, [0, 0.225, 0], [1.4, 0.05, 0.66]),
  spot(CREAM, 0, 0.252, 0, 1.2, 0.52),
  // a bowl of fruit and a magazine
  bubble(ORANGE, [-0.25, 0.29, 0], [0.26, 0.1, 0.26]),
  bubble(LEMON, [-0.29, 0.35, 0.02], [0.09, 0.09, 0.09]),
  bubble(PINK, [-0.2, 0.35, -0.02], [0.09, 0.09, 0.09]),
  box(ORANGE, [0.2, 0.262, 0.04], [0.24, 0.014, 0.18], "painted", [0, 0.3, 0]),
  spot(CREAM, 0.2, 0.272, 0.04, 0.1),
  ...cup(TEAL, 0.42, 0.25, -0.06),
];

/** A round cubby of the hoop shelf. */
const cubby = (color: number, x: number, y: number, w: number): Part[] => [
  ring(color, [x, y, 0.08], [w, 0.42, w], P, FLAT),
  ...around(10, (a) => plastic(color, [x + Math.sin(a) * w * 0.49, y + Math.cos(a) * w * 0.49, -0.06], [w * 0.33, 0.03, 0.28], [0, 0, -a])),
  dot(PLUM, x, y, -0.19, w, w, "painted"),
  tube(color, [x, y, -0.2], [w * 1.02, 0.01, w * 1.02], P, [-Math.PI / 2, 0, 0]),
];
const SHELF: Part[] = [
  plastic(CREAM, [0, 0.03, -0.06], [0.6, 0.06, 0.36]),
  ...cubby(ORANGE, -0.06, 0.38, 0.62),
  ...cubby(CYAN, 0.1, 0.93, 0.48),
  // what stands in them
  plastic(CREAM, [-0.06, 0.24, -0.06], [0.5, 0.025, 0.24]),
  ...books(BOOKS, -0.24, 0.25, -0.04, 4, 0.24, 0.18),
  bubble(LEMON, [0.1, 0.32, -0.03], [0.13, 0.13, 0.13]),
  plastic(CREAM, [0.1, 0.82, -0.06], [0.38, 0.025, 0.24]),
  bubble(PINK, [0.04, 0.92, -0.04], [0.15, 0.18, 0.15]),
  round(PINK, [0.04, 1.03, -0.04], [0.06, 0.06, 0.06]),
  bubble(ORANGE, [0.2, 0.88, -0.02], [0.1, 0.1, 0.1]),
  // a ball on top
  bubble(ORANGE, [0.1, 1.24, -0.06], [0.14, 0.14, 0.14]),
];

/** Blobs on the glass of the lava lamp, by their angle around it. */
const BLOBS: [number, number, number][] = [[0.2, 0.64, 0.13], [-0.7, 0.8, 0.1], [0.6, 0.92, 0.09], [-0.1, 1.04, 0.07], [2.4, 0.7, 0.12], [3.4, 0.86, 0.1], [4.3, 0.98, 0.08], [1.6, 0.74, 0.1]];
const blob = ([a, y, w]: [number, number, number], color: number, more = 0, light?: number): Part => {
  const r = 0.17 * Math.sqrt(1 - ((y - 0.84) / 0.4) ** 2) - 0.012 + more;
  return ["ball", color, [Math.sin(a) * r, y, Math.cos(a) * r], [w + more, w * 1.3 + more, 0.05], [0, a, 0], light, light ? undefined : "jelly"];
};
const LAMP: Part[] = [
  round(CREAM, [0, 0.02, 0], [0.52, 0.04, 0.52]),
  cone(CYAN, [0, 0.26, 0], [0.48, 0.46, 0.48], P),
  round(CREAM, [0, 0.46, 0], [0.22, 0.06, 0.22]),
  ball(0x7a3a5a, [0, 0.84, 0], [0.34, 0.8, 0.34], "jelly"),
  ...BLOBS.map((b) => blob(b, DEEP)),
  round(CREAM, [0, 1.2, 0], [0.18, 0.05, 0.18]),
  cone(CYAN, [0, 1.31, 0], [0.18, 0.18, 0.18], P),
];
const LAMP_ON: Part[] = [
  glow("ball", 0xff4f8a, [0, 0.84, 0], [0.35, 0.81, 0.35], 0.7),
  ...BLOBS.map((b) => blob(b, 0xffc040, 0.01, 1.6)),
];

/** A swirl: arms that wind out from the middle. */
const swirl = (r: number, colors: number[], steps: number): Part[] => colors.flatMap((color, k) => {
  const at = (i: number): [number, number] => { const t = i / steps, a = (k / colors.length) * Math.PI * 2 + t * 2.8, out = r * (0.12 + 0.88 * t); return [Math.cos(a) * out, Math.sin(a) * out]; };
  return Array.from({ length: steps }, (_, i): Part => {
    const [x0, z0] = at(i), [x1, z1] = at(i + 1), long = Math.hypot(x1 - x0, z1 - z0), wide = r * (0.1 + (0.16 * i) / steps);
    return tube(color, [(x0 + x1) / 2, 0.014, (z0 + z1) / 2], [long + wide * 0.8, 0.004, wide], "cloth", [0, -Math.atan2(z1 - z0, x1 - x0), 0]);
  });
});
const RUG: Part[] = [
  patch(1, ORANGE, 0, 0, 2.68, 1.78),
  patch(2, CREAM, 0, 0, 2.5, 1.6),
  patch(3, TEAL, 0, 0, 2.4, 1.5),
  ...swirl(0.62, [CYAN, CREAM, CYAN, ORANGE], 7),
  patch(5, LEMON, 0, 0, 0.22),
  ...both((s) => [patch(4, ORANGE, s * 0.88, 0, 0.34), patch(5, CREAM, s * 0.88, 0, 0.16), patch(4, LEMON, s * 0.72, s * 0.36, 0.12), patch(4, PINK, s * 0.72, -s * 0.36, 0.1)]),
];

const BALLOONS: [number, number, number, number, number][] = [[0, 1.0, -0.04, 0.3, ORANGE], [-0.22, 0.8, 0.06, 0.24, CYAN], [0.22, 0.74, 0.04, 0.24, LEMON], [0.12, 0.86, -0.2, 0.2, PINK], [-0.06, 0.62, 0.18, 0.18, CYAN]];
const DECOR: Part[] = [
  round(CREAM, [0, 0.02, 0], [0.3, 0.04, 0.3]),
  bubble(ORANGE, [0, 0.17, 0], [0.46, 0.3, 0.46]),
  round(CREAM, [0, 0.3, 0], [0.34, 0.04, 0.34]),
  spot(PLUM, 0, 0.322, 0, 0.28, 0.28, "painted"),
  ...BALLOONS.flatMap(([x, y, z, w, color]): Part[] => [
    ...pipe(LEAF, [[x * 0.2, 0.3, z * 0.2], [x * 0.7, (0.3 + y) / 2, z * 0.7], [x, y - w * 0.5, z]], 0.025, 0.02, "painted"),
    bubble(color, [x, y, z], [w, w * 1.15, w]),
    cone(color, [x, y - w * 0.6, z], [w * 0.25, w * 0.15, w * 0.25], P),
  ]),
  ...pair((s) => soft(LEAF, [s * 0.12, 0.42, 0.04], [0.2, 0.05, 0.1], [0, 0, s * 0.5])),
];

// ---- kitchen

const TOP = 0.5;
/** The body every kitchen piece shares, so they line up. */
const kitchen = (w: number, color: number): Part[] => [
  box(PLUM, [0, 0.03, -0.04], [w - 0.08, 0.06, 0.62]),
  plastic(color, [0, 0.25, -0.03], [w - 0.02, 0.4, 0.7]),
  plastic(CREAM, [0, TOP - 0.03, -0.02], [w, 0.06, 0.76]),
  plastic(color === ORANGE ? CYAN : ORANGE, [0, TOP - 0.075, 0.325], [w - 0.02, 0.03, 0.02]),
  plastic(color === ORANGE ? CYAN : ORANGE, [0, TOP - 0.075, -0.385], [w - 0.02, 0.03, 0.02]),
];

const FRIDGE: Part[] = [
  ...corners(0.26, 0.22, (x, z) => round(CHROME, [x, 0.03, z], [0.06, 0.06, 0.06])),
  ...capsule(ORANGE, 0, 0.62, -0.03, 0.74, 1.12, 0.66, 0.12),
  bubble(ORANGE, [0, 1.18, -0.03], [0.74, 0.26, 0.66]),
  // two doors
  plastic(DEEP, [0, 0.86, 0.302], [0.52, 0.015, 0.01]),
  ...lozenge(CREAM, 0, 1.0, 0.305, 0.4, 0.16),
  box(CHROME, [0.2, 0.62, 0.32], [0.04, 0.22, 0.04], "metal"),
  box(CHROME, [0.2, 1.0, 0.32], [0.04, 0.1, 0.04], "metal"),
  ...target(-0.06, 0.5, 0.305, 0.3),
  ...flower(-0.12, 0.24, 0.305, CYAN, LEMON, 0.14),
  // a soda can on top
  round(CYAN, [0.1, 1.36, 0], [0.09, 0.14, 0.09]),
  spot(CHROME, 0.1, 1.432, 0, 0.07, 0.07, "metal"),
];

const STOVE: Part[] = [
  ...kitchen(0.82, CYAN),
  // oven door with a round window
  plastic(CREAM, [0, 0.22, 0.325], [0.62, 0.28, 0.02]),
  dot(PLUM, -0.08, 0.22, 0.338, 0.2),
  glow("tube", 0xff8a3c, [-0.08, 0.22, 0.344], [0.12, 0.01, 0.12], 0.8, FLAT),
  // the one big button
  round(ORANGE, [0.18, 0.22, 0.35], [0.13, 0.04, 0.13], FLAT),
  box(CREAM, [0.18, 0.25, 0.372], [0.02, 0.05, 0.01]),
  // four rings
  ...corners(0.18, 0.17, (x, z) => [spot(PLUM, x, TOP + 0.004, z - 0.02, 0.24, 0.24, "painted"), spot(DEEP, x, TOP + 0.008, z - 0.02, 0.14)]),
  // a pot
  round(ORANGE, [-0.18, TOP + 0.08, -0.19], [0.22, 0.14, 0.22]),
  round(CREAM, [-0.18, TOP + 0.16, -0.19], [0.23, 0.02, 0.23]),
  knob(ORANGE, -0.18, TOP + 0.18, -0.2, 0.05),
  ...pair((s) => box(ORANGE, [-0.18 + s * 0.13, TOP + 0.12, -0.19], [0.05, 0.03, 0.04], P)),
];

const SINK: Part[] = [
  ...kitchen(0.82, ORANGE),
  ...both((s) => [...lozenge(CREAM, s * 0.17, 0.24, 0.325, 0.3, 0.3), knob(CYAN, s * 0.08, 0.26, 0.33)]),
  round(CHROME, [0, TOP + 0.01, 0.02], [0.56, 0.02, 0.44]),
  spot(0x6a78a8, 0, TOP + 0.022, 0.02, 0.48, 0.36, "metal"),
  spot(CYAN, 0, TOP + 0.026, 0.02, 0.3, 0.2),
  // the tap
  ...pipe(CHROME, [[0, TOP, -0.27], [0, TOP + 0.24, -0.27], [0, TOP + 0.3, -0.2], [0, TOP + 0.26, -0.12]], 0.04, 0.035, "metal"),
  ...pair((s) => bubble(s < 0 ? CYAN : ORANGE, [s * 0.1, TOP + 0.03, -0.27], [0.06, 0.06, 0.06])),
  // soap and a plate
  round(LEMON, [0.32, TOP + 0.07, -0.26], [0.07, 0.14, 0.07]),
  round(CYAN, [0.32, TOP + 0.16, -0.26], [0.03, 0.04, 0.03]),
  ...cup(ORANGE, -0.08, TOP + 0.03, 0.04, 0.1),
];

const COUNTER: Part[] = [
  ...kitchen(1.72, ORANGE),
  ...grid(3, 0.54).flatMap((x, i) => [...lozenge(i === 1 ? CYAN : CREAM, x, 0.24, 0.325, 0.46, 0.3), knob(i === 1 ? CREAM : ORANGE, x, 0.24, 0.33, 0.06)]),
  // snacks: a bowl of chips, a soda bottle, cookies on a plate
  bubble(CYAN, [-0.5, TOP + 0.06, 0.02], [0.3, 0.14, 0.3]),
  ...[[-0.55, 0.0], [-0.45, 0.05], [-0.5, -0.04]].map(([x, z]) => bubble(LEMON, [x, TOP + 0.13, z], [0.1, 0.05, 0.1])),
  round(TEAL, [-0.12, TOP + 0.1, -0.18], [0.1, 0.2, 0.1]),
  cone(TEAL, [-0.12, TOP + 0.25, -0.18], [0.1, 0.12, 0.1], P),
  round(CREAM, [-0.12, TOP + 0.1, -0.18], [0.105, 0.06, 0.105]),
  plate(ORANGE, 0.25, TOP, 0.08, 0.3),
  ...[[0.2, 0.06], [0.3, 0.1], [0.26, 0.02]].map(([x, z]) => tube(0xc88a48, [x, TOP + 0.025, z], [0.09, 0.02, 0.09], "painted")),
  // a jar of sweets
  round(PINK, [0.6, TOP + 0.1, -0.16], [0.16, 0.2, 0.16]),
  round(CREAM, [0.6, TOP + 0.215, -0.16], [0.17, 0.03, 0.17]),
  bubble(CREAM, [0.6, TOP + 0.25, -0.16], [0.05, 0.05, 0.05]),
];

const TABLE: Part[] = [
  ...tulip(0, 0, 0.4, 0.5),
  bubble(ORANGE, [0, 0.41, 0], [1.7, 0.1, 0.82]),
  round(CREAM, [0, 0.44, 0], [1.4, 0.04, 0.66]),
  // portholes around the saucer's rim
  ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => bubble(CYAN, [x, 0.41, 0.41 * Math.sqrt(1 - (x / 0.85) ** 2) - 0.015], [0.06, 0.05, 0.04])),
  ...both((s) => [
    plate(CYAN, s * 0.4, 0.46, 0.04, 0.26),
    bubble(s < 0 ? LEMON : PINK, [s * 0.4, 0.5, 0.04], [0.12, 0.06, 0.12]),
    ...cup(s < 0 ? ORANGE : TEAL, s * 0.18, 0.46, -0.12),
  ]),
  bubble(ORANGE, [0, 0.52, 0.08], [0.1, 0.12, 0.1]),
  ...pipe(LEAF, [[0, 0.56, 0.08], [0, 0.7, 0.08]], 0.02, 0.02, "painted"),
  ...flower(0, 0.74, 0.08, LEMON, ORANGE, 0.14),
];

const CHAIR: Part[] = [
  ...tulip(0, 0.04, 0.25, 0.4),
  bubble(CREAM, [0, 0.27, 0.04], [0.52, 0.1, 0.5]),
  tube(ORANGE, [0, 0.3, 0.06], [0.44, 0.04, 0.42], "cloth"),
  // the back, one curved shell
  bubble(CREAM, [0, 0.52, -0.22], [0.5, 0.5, 0.12], [-0.15, 0, 0]),
  soft(ORANGE, [0, 0.53, -0.17], [0.38, 0.36, 0.08], [-0.15, 0, 0]),
  bubble(CREAM, [0, 0.33, -0.18], [0.34, 0.16, 0.12], [-0.3, 0, 0]),
];

export const POP: SetModels = {
  models: {
    "pop-bed": BED, "pop-nightstand": NIGHTSTAND, "pop-wardrobe": WARDROBE, "pop-dresser": DRESSER, "pop-desk": DESK,
    "pop-sofa": SOFA, "pop-armchair": POD, "pop-coffee-table": COFFEE_TABLE, "pop-shelf": SHELF, "pop-lamp": LAMP, "pop-rug": RUG, "pop-decor": DECOR,
    "pop-fridge": FRIDGE, "pop-stove": STOVE, "pop-sink": SINK, "pop-counter": COUNTER, "pop-table": TABLE, "pop-chair": CHAIR,
  },
  lights: { "pop-lamp": LAMP_ON },
  pools: { "pop-lamp": [0xff7a6a, 3, 0.38] },
  rolls: { "pop-rug": [0.3, ORANGE, CREAM] },
};
