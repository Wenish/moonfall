/**
 * Mosshara Cabin: rough logs with pale cut ends, uneven planks, barrels with iron hoops, moss and small glowing mushrooms.
 */
import { CREAM, FLAT, LAYER, SIDEWAYS, around, ball, books, both, box, cone, corners, cushion, gem, glow, grid, mat, mug, pair, patch, plate, tube, type MaterialKind, type Part, type SetModels, type V3 } from "./kit.js";

const BARK = 0x8a5440, WOOD = 0xc07a42, PLANK = 0xdc9a56, CUT = 0xf6cc8a, GRAIN = 0xb87848, DARK = 0x5a3a3c;
const MOSS = 0x78c84a, MOSS2 = 0x3f8c4c, FERN = 0x4fa85a, LEAF = 0x8ad060;
const BERRY = 0xd0504a, OCHRE = 0xf0b84a, PLUM = 0x8a4a8a, IRON = 0x5e5878, STONE = 0x9a90aa, LINEN = 0xf0dcb8, WATER = 0x5ac8e0;
const SPORE = 0xb4ff6a, FIRE = 0xffa040, STEM = 0xe8dcc8;
const BOOKS = [BERRY, FERN, OCHRE, PLUM, 0x4a8ab0, 0xd87a3a];
const JAMS = [BERRY, PLUM, OCHRE, 0x6a5ac8, 0xe07a3a];
const HALF = Math.PI / 2;

const wood = (color: number, at: V3, size: V3, turn?: V3) => box(color, at, size, "painted", turn);
const iron = (at: V3, size: V3, turn?: V3) => box(IRON, at, size, "metal", turn);
const cloth = (color: number, at: V3, size: V3, turn?: V3) => box(color, at, size, "cloth", turn);
const round = (color: number, at: V3, w: number, h: number, kind: MaterialKind = "painted", turn?: V3) => tube(color, at, [w, h, w], kind, turn);

/** A straight beam from `a` to `b`. */
function beam(color: number, a: V3, b: V3, w: number, d = w, kind: MaterialKind = "painted", shape: "box" | "tube" = "box"): Part {
  const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(v[0], v[1], v[2]);
  const turn: V3 = [Math.atan2(v[2], v[1]), 0, -Math.asin(Math.max(-1, Math.min(1, v[0] / long)))];
  return [shape, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [w, long, d], turn, undefined, kind];
}

/** A flat disc that looks along an axis. */
function disc(color: number, at: V3, w: number, axis: "x" | "y" | "z", side = 1, kind: MaterialKind = "painted"): Part {
  const turn: V3 | undefined = axis === "y" ? (side > 0 ? undefined : [Math.PI, 0, 0]) : axis === "z" ? [side * HALF, 0, 0] : [0, 0, -side * HALF];
  return tube(color, at, [w, 0.008, w], kind, turn);
}

/** The cut end of a log, with a ring in it. */
function cutEnd(at: V3, w: number, axis: "x" | "y" | "z", side = 1, rings = 1): Part[] {
  const k = axis === "x" ? 0 : axis === "y" ? 1 : 2, out = (n: number): V3 => at.map((c, i) => (i === k ? c + side * n : c)) as V3;
  const parts = [disc(CUT, out(0.002), w * 0.8, axis, side)];
  if (rings > 0) { parts.push(disc(GRAIN, out(0.006), w * 0.46, axis, side), disc(CUT, out(0.01), w * 0.32, axis, side)); }
  if (rings > 1) { parts.push(disc(GRAIN, out(0.014), w * 0.14, axis, side)); }
  return parts;
}

/** A log lying along an axis, its cut ends showing. */
function log(axis: "x" | "y" | "z", at: V3, long: number, w: number, ends: number[] = [-1, 1], color = BARK): Part[] {
  const k = axis === "x" ? 0 : axis === "y" ? 1 : 2, turn = axis === "x" ? SIDEWAYS : axis === "z" ? FLAT : undefined;
  return [round(color, at, w, long, "painted", turn), ...ends.flatMap((s) => cutEnd(at.map((c, i) => (i === k ? c + (s * long) / 2 : c)) as V3, w, axis, s, w > 0.14 ? 1 : 0))];
}

/** Planks side by side along z, a little uneven, whose top is at `top`. */
function planks(w: number, d: number, top: number, count: number, thick = 0.06, x = 0, z = 0): Part[] {
  const each = d / count;
  return grid(count, each).map((o, i) => wood(i % 2 ? PLANK : WOOD, [x + (i % 2 ? 0.008 : -0.008), top - thick / 2 - (i % 2) * 0.003, z + o], [w - 0.016 - (i % 3) * 0.012, thick, each + 0.004]));
}

/** Upright boards on a front at `z`. */
function boards(w: number, low: number, high: number, z: number, count: number, x = 0, a = WOOD, b = PLANK): Part[] {
  const each = w / count;
  return grid(count, each).map((o, i) => wood(i % 2 ? a : b, [x + o, (low + high) / 2, z + (i % 2) * 0.004], [each - 0.006, high - low, 0.02]));
}

/** A barrel standing on `y`. */
function barrel(x: number, y: number, z: number, w: number, h: number, hoops = 2): Part[] {
  return [
    round(WOOD, [x, y + h / 2, z], w * 0.9, h),
    round(PLANK, [x, y + h / 2, z], w, h * 0.46),
    ...(hoops > 1 ? [0.2, 0.8] : [0.5]).map((t) => round(IRON, [x, y + h * t, z], hoops > 1 ? w * 0.96 : w * 1.04, Math.max(0.025, h * 0.08), "metal")),
  ];
}

/** A patch of moss. */
const moss = (x: number, y: number, z: number, w: number, d = w, h = 0.05): Part[] => [
  ball(MOSS2, [x, y, z], [w, h, d], "cloth"),
  ball(MOSS, [x + w * 0.12, y + h * 0.18, z + d * 0.1], [w * 0.62, h * 0.8, d * 0.62], "cloth"),
];

/** A small mushroom with a glowing cap, standing on `y`. */
function shroom(x: number, y: number, z: number, size = 1, lean = 0, color = SPORE): Part[] {
  const h = 0.09 * size, w = 0.1 * size, top: V3 = [x + lean * h, y + h, z];
  return [
    beam(STEM, [x, y - 0.005, z], top, Math.min(0.055, 0.03 * size), Math.min(0.055, 0.03 * size), "painted", "tube"),
    glow("ball", color, top, [w, w * 0.5, w], 1.1, [0, 0, -lean]),
  ];
}
/** Two mushrooms in a tuft of moss: the sign of the cabin. */
const tuft = (x: number, y: number, z: number, size = 1): Part[] => [
  ...moss(x, y, z, 0.2 * size, 0.16 * size, 0.04 * size),
  ...shroom(x - 0.03 * size, y, z, size, -0.15),
  ...shroom(x + 0.055 * size, y, z + 0.03 * size, size * 0.65, 0.25),
];

/** A jar of jam with a cloth lid. */
const jar = (color: number, x: number, y: number, z: number, size = 1): Part[] => [
  round(color, [x, y + 0.06 * size, z], 0.1 * size, 0.12 * size, "ceramic"),
  cloth(LINEN, [x, y + 0.13 * size, z], [0.1 * size, 0.03 * size, 0.1 * size], [0, 0.4, 0]),
];

/** A wooden peg to pull at. */
const peg = (x: number, y: number, z: number): Part => box(DARK, [x, y, z + 0.015], [0.05, 0.04, 0.04], "painted");

/** A barn door with its Z brace on a front at `z`. */
function barnDoor(x: number, y: number, z: number, w: number, h: number, flip = 1): Part[] {
  const rail = 0.06;
  return [
    ...boards(w, y - h / 2, y + h / 2, z, 3, x),
    wood(CUT, [x, y + h / 2 - rail, z + 0.02], [w, rail, 0.02]),
    wood(CUT, [x, y - h / 2 + rail, z + 0.02], [w, rail, 0.02]),
    beam(CUT, [x - flip * (w / 2 - 0.04), y - h / 2 + rail, z + 0.018], [x + flip * (w / 2 - 0.04), y + h / 2 - rail, z + 0.018], rail, 0.02),
  ];
}

/** A stump with roots. */
function stump(x: number, z: number, w: number, h: number, roots = 4): Part[] {
  return [
    round(BARK, [x, h / 2, z], w, h),
    ...cutEnd([x, h, z], w, "y", 1, 2),
    ...around(roots, (a, i) => beam(BARK, [x + Math.sin(a + 0.6) * w * 0.38, h * 0.3, z + Math.cos(a + 0.6) * w * 0.38], [x + Math.sin(a + 0.6) * (w * 0.5 + 0.06 + (i % 2) * 0.02), 0.03, z + Math.cos(a + 0.6) * (w * 0.5 + 0.06 + (i % 2) * 0.02)], 0.1, 0.1, "painted", "tube")),
  ];
}

/** The base all three kitchen pieces share, so they line up. Its worktop ends at 0.5. */
function kitchen(w: number): Part[] {
  return [
    wood(DARK, [0, 0.03, -0.04], [w - 0.08, 0.06, 0.62]),
    wood(BARK, [0, 0.25, -0.04], [w - 0.04, 0.4, 0.66]),
    ...planks(w, 0.76, 0.5, 3, 0.06, 0, -0.02),
  ];
}

// ---- bedroom

const BED: Part[] = [
  // posts and rails of logs
  ...both((s) => [...log("y", [s * 0.76, 0.5, -0.76], 1.0, 0.14, []), ...log("y", [s * 0.76, 0.26, 0.76], 0.52, 0.14, [1]), ...log("z", [s * 0.76, 0.16, 0], 1.44, 0.14, [])]),
  ...log("x", [0, 0.2, 0.76], 1.44, 0.14, []),
  ...log("x", [0, 0.34, 0.76], 1.44, 0.12, [], WOOD),
  // the headboard of stacked logs
  wood(BARK, [0, 0.3, -0.76], [1.44, 0.3, 0.1]),
  ...[0.52, 0.67, 0.82].flatMap((y, i) => log("x", [0, y, -0.76], 1.44, 0.15, [], i % 2 ? BARK : WOOD)),
  ...log("x", [0, 0.96, -0.76], 1.7, 0.14, [-1, 1]),
  // mattress, blanket and pillows
  cloth(LINEN, [0, 0.27, -0.02], [1.42, 0.2, 1.42]),
  cloth(FERN, [0, 0.3, 0.2], [1.46, 0.2, 1.0]),
  cloth(LEAF, [0, 0.385, -0.27], [1.47, 0.05, 0.16]),
  // a plaid blanket folded over the foot
  cloth(BERRY, [0, 0.305, 0.56], [1.47, 0.2, 0.22]),
  ...grid(6, 0.24).map((x) => cloth(0x8a2e3a, [x, 0.406, 0.56], [0.07, 0.008, 0.22])),
  ...pair((s) => cloth(OCHRE, [0, 0.41, 0.56 + s * 0.06], [1.47, 0.006, 0.025])),
  ...pair((s) => cloth(CREAM, [s * 0.36, 0.42, -0.5], [0.58, 0.13, 0.28], [0.25, 0, 0])),
  // moss and mushrooms on the headboard
  ...tuft(-0.42, 1.02, -0.76, 1.1),
  ball(MOSS2, [0.45, 1.02, -0.76], [0.3, 0.05, 0.14], "cloth"),
];

const NIGHTSTAND: Part[] = [
  ...stump(0, 0, 0.56, 0.46),
  // a drawer cut into the stump
  wood(DARK, [0, 0.27, 0.255], [0.3, 0.17, 0.06]),
  wood(PLANK, [0, 0.27, 0.275], [0.26, 0.13, 0.03]),
  peg(0, 0.27, 0.285),
  // grooves in the bark
  ...[1.3, 2.2, 3.4, 4.6].map((a) => wood(DARK, [Math.sin(a) * 0.275, 0.24, Math.cos(a) * 0.275], [0.025, 0.34, 0.02], [0, a, 0])),
  // a book and a cup
  box(BERRY, [-0.1, 0.495, 0.06], [0.2, 0.04, 0.15], "painted", [0, 0.3, 0]),
  box(LINEN, [-0.1, 0.495, 0.06], [0.19, 0.025, 0.155], "painted", [0, 0.3, 0]),
  mug(OCHRE, 0.13, 0.47, 0.08, 0.09),
  ...tuft(0.02, 0.47, -0.16, 0.9),
];

const WARDROBE: Part[] = [
  wood(DARK, [0, 0.04, -0.04], [1.5, 0.08, 0.6]),
  wood(BARK, [0, 0.64, -0.04], [1.52, 1.16, 0.62]),
  ...both((s) => [...log("y", [s * 0.76, 0.62, 0.26], 1.24, 0.13, []), ...log("y", [s * 0.76, 0.62, -0.33], 1.24, 0.13, [])]),
  ...both((s) => barnDoor(s * 0.34, 0.62, 0.28, 0.64, 1.04, s)),
  ...pair((s) => iron([s * 0.06, 0.62, 0.32], [0.03, 0.16, 0.03])),
  ...both((s) => [0.3, 0.94].map((y) => iron([s * 0.6, y, 0.315], [0.14, 0.04, 0.02]))),
  // the barn's roof
  ...pair((s) => wood(BERRY, [s * 0.41, 1.34, -0.03], [0.9, 0.07, 0.76], [0, 0, -s * 0.3])),
  ...both((s) => [0.25, 0.55].map((x) => wood(0xa83a40, [s * x, 1.34 + (0.41 - x) * 0.31 + 0.035, -0.03], [0.03, 0.02, 0.77], [0, 0, -s * 0.3]))),
  cone(WOOD, [0, 1.335, 0.26], [1.5, 0.23, 0.015], "painted"),
  cone(WOOD, [0, 1.335, -0.34], [1.5, 0.23, 0.015], "painted", [0, Math.PI, 0]),
  ...log("z", [0, 1.48, -0.02], 0.74, 0.1, [-1, 1]),
  // a round window in the gable
  disc(CUT, [0, 1.3, 0.272], 0.12, "z"),
  disc(DARK, [0, 1.3, 0.276], 0.08, "z"),
  ...tuft(-0.55, 1.33, 0.1, 1),
  ball(MOSS2, [0.5, 1.35, -0.1], [0.3, 0.05, 0.24], "cloth", [0, 0, -0.3]),
  // boards on the back
  ...grid(4, 0.36).map((x, i) => wood(i % 2 ? WOOD : PLANK, [x, 0.64, -0.36], [0.33, 1.08, 0.02])),
];

const DRESSER: Part[] = [
  ...corners(0.7, 0.26, (x, z) => wood(BARK, [x, 0.05, z], [0.11, 0.1, 0.11]), -0.04),
  wood(BARK, [0, 0.38, -0.04], [1.56, 0.58, 0.62]),
  ...both((s) => [0.2, 0.38, 0.56].flatMap((y, r): Part[] => [wood(r % 2 ? WOOD : PLANK, [s * 0.38, y, 0.28], [0.7, 0.15, 0.03]), wood(GRAIN, [s * 0.38, y, 0.297], [0.6, 0.015, 0.01]), peg(s * 0.38, y, 0.295)])),
  ...planks(1.68, 0.72, 0.73, 3, 0.07, 0, -0.03),
  // moss creeping over the edge
  ...moss(-0.55, 0.73, 0.18, 0.4, 0.24, 0.06),
  ball(MOSS2, [-0.6, 0.66, 0.33], [0.18, 0.14, 0.04], "cloth"),
  ...shroom(-0.62, 0.74, 0.16, 1.1, -0.1),
  ...shroom(-0.5, 0.74, 0.22, 0.7, 0.2),
  // folded blankets and a jar
  cloth(BERRY, [0.45, 0.76, -0.05], [0.36, 0.06, 0.28], [0, 0.15, 0]),
  cloth(OCHRE, [0.45, 0.815, -0.05], [0.32, 0.05, 0.25], [0, -0.1, 0]),
  ...jar(PLUM, 0.02, 0.73, -0.1, 1.2),
  // a small mirror in a log frame
  ...cutEnd([-0.3, 0.92, -0.25], 0.36, "z", 1, 0),
  round(BARK, [-0.3, 0.92, -0.27], 0.36, 0.05, "painted", FLAT),
  disc(0xa8d8e8, [-0.3, 0.92, -0.235], 0.24, "z", 1, "ceramic"),
  wood(BARK, [-0.3, 0.76, -0.28], [0.12, 0.08, 0.08]),
  ...pair((s) => wood(WOOD, [s * 0.38, 0.38, -0.36], [0.7, 0.5, 0.02])),
];

const DESK: Part[] = [
  ...planks(1.68, 0.74, 0.48, 4, 0.06),
  ...corners(0.72, 0.27, (x, z) => round(BARK, [x, 0.21, z], 0.11, 0.42)),
  ...pair((s) => wood(BARK, [s * 0.72, 0.12, 0], [0.06, 0.06, 0.54])),
  wood(BARK, [0, 0.14, -0.27], [1.44, 0.06, 0.06]),
  // a drawer under the top
  wood(WOOD, [0.42, 0.36, 0], [0.5, 0.12, 0.6]),
  wood(PLANK, [0.42, 0.36, 0.305], [0.44, 0.09, 0.02]),
  peg(0.42, 0.36, 0.31),
  // the map of the deep woods
  box(LINEN, [-0.12, 0.486, 0.04], [0.62, 0.012, 0.42], "cloth", [0, 0.08, 0]),
  ...[[-0.28, -0.04, 0.14], [-0.02, 0.1, 0.12], [-0.2, 0.14, 0.08]].map(([x, z, w]) => disc(FERN, [x, 0.493, z], w, "y", 1, "cloth")),
  box(WATER, [-0.12, 0.494, 0.04], [0.5, 0.006, 0.025], "cloth", [0, 0.5, 0]),
  disc(BERRY, [0.06, 0.496, -0.06], 0.05, "y", 1, "cloth"),
  // rolled maps
  round(LINEN, [0.5, 0.52, -0.12], 0.08, 0.4, "cloth", SIDEWAYS),
  round(0xe0c090, [0.48, 0.52, -0.02], 0.08, 0.36, "cloth", [0, 0.2, HALF]),
  // a compass and a mug
  round(OCHRE, [0.36, 0.495, 0.18], 0.11, 0.03, "metal"),
  disc(CREAM, [0.36, 0.512, 0.18], 0.08, "y"),
  box(BERRY, [0.36, 0.518, 0.18], [0.015, 0.006, 0.07], "painted", [0, 0.6, 0]),
  mug(FERN, -0.62, 0.48, 0.16, 0.1),
  // a little shelf at the back with books
  ...pair((s) => wood(BARK, [s * 0.74, 0.6, -0.3], [0.06, 0.26, 0.06])),
  wood(WOOD, [0, 0.73, -0.28], [1.6, 0.04, 0.18]),
  ...books(BOOKS, -0.66, 0.75, -0.28, 5, 0.2, 0.14),
  ...tuft(0.55, 0.75, -0.28, 0.9),
  ...jar(OCHRE, 0.1, 0.75, -0.28, 0.9),
];

// ---- living room

const SOFA: Part[] = [
  ...pair((s) => wood(BARK, [s * 0.78, 0.04, 0], [0.12, 0.08, 0.7])),
  wood(BARK, [0, 0.17, 0.02], [1.5, 0.12, 0.66]),
  ...log("x", [0, 0.17, 0.35], 1.5, 0.11, [], WOOD),
  ...pair((s) => cushion(FERN, s * 0.35, 0.34, 0.08, 0.68, 0.12, 0.56)),
  // the back of logs
  ...[0.32, 0.48, 0.64].flatMap((y, i) => log("x", [0, y, -0.33], 1.5, 0.15, [], i % 2 ? BARK : WOOD)),
  ...pair((s) => cloth(MOSS2, [s * 0.35, 0.52, -0.21], [0.64, 0.34, 0.12], [-0.12, 0, 0])),
  // arms of logs
  ...both((s) => [...log("z", [s * 0.78, 0.44, 0.02], 0.74, 0.14, [1]), wood(BARK, [s * 0.78, 0.22, 0.02], [0.1, 0.4, 0.6]), wood(WOOD, [s * 0.835, 0.24, 0.04], [0.02, 0.08, 0.5]), ...log("y", [s * 0.78, 0.36, -0.33], 0.72, 0.14, [1])]),
  // the plaid blanket over the back
  cloth(BERRY, [0.38, 0.72, -0.3], [0.42, 0.04, 0.22]),
  cloth(BERRY, [0.38, 0.58, -0.13], [0.42, 0.3, 0.03], [-0.12, 0, 0]),
  cloth(BERRY, [0.38, 0.6, -0.405], [0.42, 0.26, 0.02]),
  ...[-0.12, 0, 0.12].map((o) => cloth(OCHRE, [0.38 + o, 0.58, -0.113], [0.025, 0.3, 0.01], [-0.12, 0, 0])),
  ...[0.5, 0.64].map((y) => cloth(OCHRE, [0.38, y, -0.113 - (y - 0.58) * 0.12], [0.42, 0.025, 0.01], [-0.12, 0, 0])),
  ...[-0.12, 0, 0.12].map((o) => cloth(OCHRE, [0.38 + o, 0.742, -0.3], [0.025, 0.008, 0.22])),
  // a pillow in the middle
  cloth(OCHRE, [0, 0.46, -0.14], [0.24, 0.22, 0.09], [-0.25, 0, 0.15]),
  ...tuft(-0.78, 0.72, -0.33, 0.8),
];

/** One rocker of the rocking chair: an arc of short pieces. */
const rocker = (x: number): Part[] => Array.from({ length: 5 }, (_, i) => {
  const z = (i - 2) * 0.15, y = 0.03 + z * z * 1.4;
  return wood(BARK, [x, y, z + 0.02], [0.06, 0.05, 0.18], [-z * 2.8, 0, 0]);
});
const ARMCHAIR: Part[] = [
  ...both((s) => [
    ...rocker(s * 0.27),
    beam(WOOD, [s * 0.27, 0.05, 0.22], [s * 0.25, 0.46, 0.22], 0.06),
    beam(WOOD, [s * 0.27, 0.05, -0.16], [s * 0.25, 0.86, -0.3], 0.06),
    ...log("z", [s * 0.27, 0.48, 0.0], 0.56, 0.08, [1], PLANK),
  ]),
  wood(WOOD, [0, 0.22, 0.04], [0.54, 0.06, 0.5]),
  cushion(FERN, 0, 0.32, 0.06, 0.46, 0.08, 0.46),
  // slats of the back
  ...grid(4, 0.11).map((x, i) => wood(i % 2 ? PLANK : WOOD, [x, 0.56, -0.25], [0.09, 0.56, 0.03], [-0.17, 0, 0])),
  ...log("x", [0, 0.86, -0.3], 0.62, 0.09, [-1, 1]),
  cloth(BERRY, [0, 0.52, -0.2], [0.34, 0.26, 0.06], [-0.17, 0, 0]),
  cloth(OCHRE, [0, 0.52, -0.168], [0.34, 0.03, 0.01], [-0.17, 0, 0]),
  ...moss(0.2, 0.9, -0.3, 0.16, 0.1, 0.04),
  ...shroom(0.2, 0.9, -0.3, 0.8, 0.15),
];

const COFFEE_TABLE: Part[] = [
  // half a tree lying down
  tube(BARK, [0, 0.13, 0], [0.22, 1.6, 0.76], "painted", SIDEWAYS),
  ...pair((s) => tube(CUT, [s * 0.802, 0.13, 0], [0.18, 0.008, 0.66], "painted", [0, 0, -s * HALF])),
  ...pair((s) => tube(GRAIN, [s * 0.806, 0.13, 0], [0.12, 0.008, 0.4], "painted", [0, 0, -s * HALF])),
  ...pair((s) => tube(CUT, [s * 0.81, 0.13, 0], [0.08, 0.008, 0.28], "painted", [0, 0, -s * HALF])),
  wood(PLANK, [0, 0.23, 0], [1.6, 0.04, 0.56]),
  // the bark along both long sides, and the stub of a branch
  ...pair((s) => round(BARK, [0, 0.2, s * 0.3], 0.12, 1.62, "painted", SIDEWAYS)),
  beam(BARK, [-0.3, 0.16, 0.3], [-0.36, 0.2, 0.4], 0.08, 0.08, "painted", "tube"),
  ...[-0.16, 0.04, 0.18].map((z, i) => wood(GRAIN, [i * 0.1 - 0.1, 0.251, z], [1.2 - i * 0.2, 0.004, 0.012])),
  ...pair((s) => round(BARK, [s * 0.55, 0.06, 0], 0.12, 0.64, "painted", FLAT)),
  ...both((s) => cutEnd([s * 0.55, 0.06, 0.32], 0.12, "z", 1, 0)),
  // a mug, a book and berries
  mug(BERRY, -0.45, 0.25, 0.12, 0.1),
  box(0x4a8ab0, [-0.1, 0.27, -0.08], [0.26, 0.04, 0.19], "painted", [0, -0.25, 0]),
  box(LINEN, [-0.1, 0.27, -0.08], [0.25, 0.025, 0.195], "painted", [0, -0.25, 0]),
  round(WOOD, [0.4, 0.28, 0.08], 0.22, 0.06),
  ...[[0.36, 0.06], [0.44, 0.1], [0.41, 0.03]].map(([x, z]) => ball(BERRY, [x, 0.32, z], [0.06, 0.06, 0.06], "ceramic")),
  ...tuft(0.62, 0.25, -0.16, 0.8),
];

/** Where the ladder's rails are at a height. */
const lean = (y: number) => 0.3 - y * 0.42;
const SHELF: Part[] = [
  ...both((s) => [beam(BARK, [s * 0.36, 0.0, lean(0)], [s * 0.36, 1.4, lean(1.4)], 0.07, 0.07), beam(BARK, [s * 0.36, 0, -0.36], [s * 0.36, 1.4, -0.36], 0.06, 0.06)]),
  ...[0.1, 0.5, 0.9, 1.26].map((y) => { const front = lean(y) + 0.02, back = -0.38; return wood(PLANK, [0, y, (front + back) / 2], [0.8, 0.04, front - back]); }),
  // a barrel of firewood below
  ...barrel(-0.14, 0.12, -0.06, 0.3, 0.28, 1),
  ...books(BOOKS, 0.08, 0.12, -0.1, 3, 0.24, 0.2),
  // jars and books
  ...books(BOOKS.slice(2), -0.28, 0.52, -0.16, 4, 0.24, 0.2),
  ...jar(BERRY, 0.08, 0.52, -0.12, 1.2),
  ...jar(OCHRE, 0.22, 0.52, -0.18, 1.0),
  ...jar(PLUM, -0.2, 0.92, -0.22, 1.1),
  ...jar(0x6a5ac8, -0.05, 0.92, -0.24, 0.9),
  ...books(BOOKS.slice(1), 0.1, 0.92, -0.24, 3, 0.2, 0.16),
  ...tuft(-0.1, 1.28, -0.28, 1),
  ball(MOSS, [0.22, 1.28, -0.3], [0.2, 0.04, 0.12], "cloth"),
  ball(MOSS2, [0.25, 1.22, lean(1.26) + 0.02], [0.12, 0.1, 0.03], "cloth"),
];

const LANTERN: V3 = [0.17, 1.0, 0.04];
const LAMP_CAPS: [x: number, y: number, z: number, w: number, foot: number][] = [[-0.06, 0.27, 0.08, 0.12, 0.16], [0.04, 0.12, 0.16, 0.09, 0.02], [-0.3, 0.22, 0.06, 0.08, 0.15]];
const LAMP: Part[] = [
  ...stump(-0.18, -0.04, 0.32, 0.16, 3),
  round(BARK, [-0.18, 0.74, -0.04], 0.12, 1.24),
  ...cutEnd([-0.18, 1.36, -0.04], 0.12, "y", 1, 0),
  beam(WOOD, [-0.22, 1.28, -0.05], [0.3, 1.32, 0.07], 0.08),
  beam(WOOD, [-0.18, 1.04, -0.04], [0.02, 1.29, 0.0], 0.05),
  round(IRON, [LANTERN[0], 1.25, LANTERN[2]], 0.02, 0.1, "metal"),
  // the lantern
  cone(IRON, [LANTERN[0], LANTERN[1] + 0.19, LANTERN[2]], [0.32, 0.12, 0.32], "metal"),
  round(IRON, [LANTERN[0], LANTERN[1] - 0.15, LANTERN[2]], 0.27, 0.05, "metal"),
  round(0x6a7a50, LANTERN, 0.2, 0.26, "ceramic"),
  ...around(4, (a) => iron([LANTERN[0] + Math.sin(a + 0.78) * 0.125, LANTERN[1], LANTERN[2] + Math.cos(a + 0.78) * 0.125], [0.025, 0.28, 0.025])),
  // moss climbing the post, and mushrooms at its foot
  ball(MOSS2, [-0.18, 0.4, 0.02], [0.1, 0.3, 0.04], "cloth"),
  ...moss(-0.12, 0.16, 0.04, 0.22, 0.16, 0.04),
  ball(MOSS2, [0.04, 0.03, 0.16], [0.2, 0.06, 0.16], "cloth"),
  ...LAMP_CAPS.flatMap(([x, y, z, w, foot]) => [beam(STEM, [x, foot, z], [x, y, z], 0.03, 0.03, "painted", "tube"), ball(0x6a7a50, [x, y, z], [w, w / 2, w], "ceramic")]),
];
const LAMP_LIGHT: Part[] = [
  glow("tube", 0xd8ff8a, LANTERN, [0.212, 0.25, 0.212], 1.3),
  ...LAMP_CAPS.map(([x, y, z, w]) => glow("ball", SPORE, [x, y, z], [w + 0.008, w / 2 + 0.006, w + 0.008], 1.1)),
];

const RUG: Part[] = [
  mat(1, BARK, 2.6, 1.72),
  mat(2, CUT, 2.5, 1.62),
  mat(3, MOSS2, 2.44, 1.56),
  // a winding path through the moss
  ...Array.from({ length: 8 }, (_, i) => { const x = (i - 3.5) * 0.3; return mat(4, GRAIN, 0.34, 0.3, x, Math.sin(x * 3) * 0.16, -Math.atan(Math.cos(x * 3) * 0.48)); }),
  ...Array.from({ length: 5 }, (_, i) => { const x = (i - 2) * 0.46; return patch(5, STONE, x, Math.sin(x * 3) * 0.16, 0.22, 0.16); }),
  // clumps of moss on both sides
  ...[[-0.8, -0.52, 0.5], [0.05, 0.54, 0.56], [0.85, -0.52, 0.44], [0.8, 0.52, 0.5]].map(([x, z, w]) => patch(4, FERN, x, z, w, 0.32)),
  // mushrooms in the weave
  ...[[-0.85, -0.54], [0.0, 0.52], [0.8, -0.54]].flatMap(([x, z]) => [patch(5, SPORE, x, z, 0.13), patch(5, BERRY, x + 0.11, z + 0.05, 0.08)]),
  ...both((s) => grid(9, 0.19).map((z) => box(CUT, [s * 1.32, LAYER / 2, z], [0.05, LAYER, 0.06], "cloth"))),
];

/** A larger mushroom for the stump. */
function toadstool(x: number, y: number, z: number, tall: number, w: number, lean = 0, cap = 0x5aa84a): Part[] {
  const top: V3 = [x + lean * tall, y + tall, z], turn: V3 = [0, 0, -lean];
  return [
    beam(STEM, [x, y - 0.01, z], top, w * 0.24, w * 0.24, "painted", "tube"),
    ball(cap, top, [w, w * 0.5, w], "ceramic", turn),
    glow("tube", SPORE, [top[0] - lean * w * 0.08, top[1] - w * 0.08, z], [w * 0.9, 0.03, w * 0.9], 1.3, turn),
    ...around(3, (a) => glow("ball", SPORE, [top[0] + Math.sin(a + 0.5) * w * 0.24, top[1] + w * 0.19, z + Math.cos(a + 0.5) * w * 0.24], [w * 0.16, w * 0.08, w * 0.16], 1.1)),
  ];
}
const DECOR: Part[] = [
  ...stump(0, 0, 0.5, 0.4, 4),
  ...moss(-0.05, 0.41, -0.04, 0.4, 0.34, 0.06),
  ...toadstool(-0.06, 0.42, -0.06, 0.36, 0.34, -0.1),
  ...toadstool(0.13, 0.42, 0.08, 0.2, 0.22, 0.25, 0xd08a3a),
  ...shroom(-0.14, 0.42, 0.12, 1.1, -0.3),
  ball(MOSS2, [0.26, 0.03, 0.2], [0.2, 0.06, 0.16], "cloth"),
  ...shroom(0.27, 0.04, 0.2, 1.3, 0.2),
  ...shroom(-0.27, 0.0, 0.18, 1.0, -0.2),
  // shelf fungi on the bark
  ball(OCHRE, [0.0, 0.22, 0.25], [0.18, 0.04, 0.1], "ceramic"),
  ball(0xd08a3a, [0.08, 0.14, 0.24], [0.13, 0.035, 0.08], "ceramic"),
];

// ---- kitchen

const FRIDGE: Part[] = [
  ...corners(0.28, 0.26, (x, z) => round(BARK, [x, 0.05, z], 0.11, 0.1), -0.03),
  wood(WOOD, [0, 0.66, -0.03], [0.72, 1.14, 0.64]),
  ...planks(0.8, 0.72, 1.28, 3, 0.06, 0, -0.03),
  // two doors with brass straps and frosted panels
  wood(PLANK, [0, 0.98, 0.3], [0.6, 0.36, 0.03]),
  wood(PLANK, [0, 0.46, 0.3], [0.6, 0.6, 0.03]),
  box(0x9ad8ec, [0, 0.98, 0.318], [0.36, 0.2, 0.01], "ceramic"),
  box(0x9ad8ec, [0, 0.46, 0.318], [0.36, 0.4, 0.01], "ceramic"),
  ...[0.84, 1.12, 0.22, 0.7].map((y) => box(OCHRE, [-0.2, y, 0.325], [0.24, 0.04, 0.02], "metal")),
  ...[0.98, 0.5].map((y) => box(OCHRE, [0.24, y, 0.335], [0.04, 0.12, 0.04], "metal")),
  // berries behind the frost
  ...[[-0.08, 0.36], [0.02, 0.34], [0.1, 0.38], [-0.03, 0.44], [0.07, 0.46]].map(([x, y]) => disc(BERRY, [x, y, 0.326], 0.08, "z", 1, "ceramic")),
  ...[0, 1, 2].map((i) => box(CREAM, [0, 0.98, 0.326], [0.14, 0.02, 0.006], "ceramic", [0, 0, (i * Math.PI) / 3])),
  ...pair((s) => wood(PLANK, [s * 0.365, 0.66, -0.03], [0.02, 0.9, 0.44])),
  ...pair((s) => box(OCHRE, [s * 0.378, 0.78, -0.03], [0.01, 0.04, 0.5], "metal")),
  // a block of ice on top
  box(0xbfe8f4, [0.12, 1.36, -0.02], [0.24, 0.16, 0.2], "crystal", [0, 0.4, 0]),
  ...tuft(-0.22, 1.28, -0.12, 0.8),
  ...grid(3, 0.22).map((x, i) => wood(i % 2 ? PLANK : GRAIN, [x, 0.66, -0.36], [0.2, 1.04, 0.02])),
];

const STOVE: Part[] = [
  box(STONE, [0, 0.03, -0.02], [0.82, 0.06, 0.76], "stone"),
  ...corners(0.28, 0.24, (x, z) => iron([x, 0.1, z], [0.06, 0.1, 0.06]), -0.04),
  box(0x6a4a58, [0, 0.3, -0.04], [0.72, 0.32, 0.62], "painted"),
  iron([0, 0.48, -0.02], [0.82, 0.04, 0.76]),
  box(OCHRE, [0, 0.445, 0.28], [0.74, 0.025, 0.02], "metal"),
  box(OCHRE, [0, 0.155, 0.28], [0.74, 0.025, 0.02], "metal"),
  // the fire behind its door
  iron([-0.06, 0.3, 0.28], [0.4, 0.24, 0.03]),
  glow("box", FIRE, [-0.06, 0.3, 0.296], [0.3, 0.15, 0.01], 1.4),
  ...grid(3, 0.085).map((x) => iron([x - 0.06, 0.3, 0.305], [0.025, 0.16, 0.015])),
  iron([0.24, 0.3, 0.28], [0.14, 0.2, 0.03]),
  box(OCHRE, [0.24, 0.3, 0.305], [0.04, 0.06, 0.03], "metal"),
  ...pair((s) => iron([s * 0.365, 0.3, -0.04], [0.02, 0.2, 0.4])),
  // the pipe
  round(IRON, [0.22, 0.9, -0.26], 0.12, 0.8, "metal"),
  round(IRON, [0.22, 1.3, -0.26], 0.16, 0.04, "metal"),
  round(IRON, [0.22, 0.8, -0.26], 0.14, 0.04, "metal"),
  // a kettle
  ball(BERRY, [-0.12, 0.59, 0.06], [0.26, 0.18, 0.26], "ceramic"),
  round(IRON, [-0.12, 0.69, 0.06], 0.08, 0.03, "metal"),
  beam(BERRY, [-0.02, 0.58, 0.06], [0.06, 0.66, 0.06], 0.04, 0.04, "ceramic", "tube"),
  iron([-0.12, 0.75, 0.06], [0.16, 0.02, 0.02]),
  ...pair((s) => iron([-0.12 + s * 0.08, 0.71, 0.06], [0.02, 0.08, 0.02])),
  // a pan, and a shelf for spices behind
  round(IRON, [0.2, 0.52, 0.14], 0.2, 0.04, "metal"),
  wood(WOOD, [0.2, 0.53, 0.3], [0.03, 0.025, 0.14]),
  ...pair((s) => wood(BARK, [s * 0.36 - (s > 0 ? 0.3 : 0), 0.68, -0.34], [0.05, 0.36, 0.05])),
  wood(PLANK, [-0.15, 0.87, -0.32], [0.5, 0.04, 0.14]),
  ...jar(OCHRE, -0.28, 0.89, -0.32, 0.8),
  ...jar(FERN, -0.12, 0.89, -0.32, 0.8),
];

const SINK: Part[] = [
  ...kitchen(0.82),
  ...barnDoor(0, 0.25, 0.3, 0.62, 0.32),
  peg(0.22, 0.25, 0.33),
  // the basin
  box(STONE, [0, 0.51, 0.06], [0.6, 0.03, 0.44], "stone"),
  box(WATER, [0, 0.53, 0.06], [0.48, 0.01, 0.32], "ceramic"),
  ...pair((s) => box(STONE, [s * 0.27, 0.55, 0.06], [0.06, 0.1, 0.44], "stone")),
  ...pair((s) => box(STONE, [0, 0.55, 0.06 + s * 0.19], [0.6, 0.1, 0.06], "stone")),
  // the pump
  round(0x3f7a6a, [0, 0.72, -0.27], 0.14, 0.44, "painted"),
  round(0x3f7a6a, [0, 0.53, -0.27], 0.2, 0.06, "painted"),
  round(0x3f7a6a, [0, 0.96, -0.27], 0.17, 0.05, "painted"),
  beam(0x3f7a6a, [0, 0.82, -0.22], [0, 0.78, -0.02], 0.07, 0.07, "painted", "tube"),
  round(WATER, [0, 0.65, -0.02], 0.035, 0.24, "ceramic"),
  beam(IRON, [-0.04, 0.99, -0.27], [0.28, 1.1, -0.27], 0.04, 0.04, "metal"),
  round(WOOD, [0.31, 1.11, -0.27], 0.055, 0.1, "painted", [0, 0, HALF - 0.33]),
  ...tuft(-0.3, 0.5, -0.28, 0.7),
  mug(OCHRE, 0.32, 0.5, 0.24, 0.08),
];

const COUNTER: Part[] = [
  wood(DARK, [0, 0.03, -0.04], [1.64, 0.06, 0.62]),
  wood(BARK, [0, 0.25, -0.35], [1.68, 0.4, 0.04]),
  ...pair((s) => wood(BARK, [s * 0.82, 0.25, -0.04], [0.05, 0.4, 0.66])),
  wood(BARK, [0, 0.25, -0.04], [0.04, 0.4, 0.66]),
  wood(WOOD, [0, 0.25, -0.04], [1.62, 0.03, 0.64]),
  ...planks(1.72, 0.76, 0.5, 3, 0.06, 0, -0.02),
  // jars of jam on every board
  ...[-0.55, -0.28, 0.28, 0.55].flatMap((x, i): Part[] => [box(JAMS[i % 5], [x, 0.33, 0.2], [0.11, 0.13, 0.11], "ceramic", [0, 0.5, 0]), cloth(LINEN, [x, 0.405, 0.2], [0.12, 0.03, 0.12], [0, 0.5, 0])]),
  ...pair((s) => wood(CUT, [s * 0.42, 0.14, 0.12], [0.56, 0.16, 0.3])),
  // the pantry boards above
  wood(BARK, [0, 0.82, -0.37], [1.6, 0.64, 0.03]),
  ...pair((s) => wood(BARK, [s * 0.8, 0.82, -0.29], [0.05, 0.64, 0.2])),
  ...[0.8, 1.14].map((y) => wood(PLANK, [0, y, -0.29], [1.68, 0.04, 0.22])),
  ...[-0.54, -0.18, 0.18, 0.54].flatMap((x, i) => jar(JAMS[(i + 1) % 5], x, 0.82, -0.28, 1.3)),
  ...jar(JAMS[3], 0.45, 0.5, -0.24, 1.3),
  // a cutting board with bread
  wood(CUT, [-0.3, 0.515, 0.1], [0.42, 0.03, 0.28], [0, 0.1, 0]),
  ball(0xd89a50, [-0.33, 0.57, 0.1], [0.24, 0.1, 0.13], "painted", [0, 0.2, 0]),
  ...tuft(0.55, 1.16, -0.29, 0.8),
  ...pair((s) => wood(WOOD, [s * 0.4, 0.82, -0.39], [0.7, 0.5, 0.01])),
];

const TABLE: Part[] = [
  ...planks(1.7, 0.8, 0.45, 4, 0.06),
  ...both((s) => [wood(BARK, [s * 0.62, 0.2, 0], [0.1, 0.4, 0.12]), wood(BARK, [s * 0.62, 0.03, 0], [0.12, 0.06, 0.62]), wood(BARK, [s * 0.62, 0.36, 0], [0.1, 0.06, 0.66])]),
  wood(BARK, [0, 0.14, 0], [1.24, 0.07, 0.07]),
  // a runner
  cloth(FERN, [0, 0.456, 0], [1.72, 0.012, 0.24]),
  ...pair((s) => cloth(FERN, [s * 0.858, 0.39, 0], [0.012, 0.14, 0.24])),
  ...pair((s) => cloth(OCHRE, [0, 0.463, s * 0.08], [1.72, 0.004, 0.02])),
  // bread, plates and mugs
  ...both((s) => [plate(LINEN, s * 0.52, 0.45, s * 0.2, 0.24), ball(BERRY, [s * 0.52, 0.49, s * 0.2], [0.07, 0.06, 0.07], "ceramic"), mug(s > 0 ? OCHRE : 0x4a8ab0, s * 0.6, 0.45, -s * 0.22, 0.1)]),
  ball(0xd89a50, [-0.12, 0.51, 0], [0.28, 0.11, 0.14], "painted", [0, 0.3, 0]),
  round(WOOD, [0.2, 0.5, 0], 0.14, 0.08),
  ...tuft(0.2, 0.54, 0, 0.8),
];

const CHAIR: Part[] = [
  ...barrel(0, 0, 0.06, 0.5, 0.26),
  // the staves
  ...around(8, (a) => wood(GRAIN, [Math.sin(a) * 0.25, 0.13, 0.06 + Math.cos(a) * 0.25], [0.02, 0.1, 0.012], [0, a, 0])),
  round(FERN, [0, 0.29, 0.06], 0.48, 0.06, "cloth"),
  disc(OCHRE, [0, 0.322, 0.06], 0.12, "y", 1, "cloth"),
  ball(MOSS2, [0.2, 0.03, 0.24], [0.16, 0.06, 0.14], "cloth"),
  ...shroom(0.24, 0.04, 0.28, 0.8, 0.2),
];

export const CABIN: SetModels = {
  models: {
    "cabin-bed": BED, "cabin-nightstand": NIGHTSTAND, "cabin-wardrobe": WARDROBE, "cabin-dresser": DRESSER, "cabin-desk": DESK,
    "cabin-sofa": SOFA, "cabin-armchair": ARMCHAIR, "cabin-coffee-table": COFFEE_TABLE, "cabin-shelf": SHELF, "cabin-lamp": LAMP,
    "cabin-rug": RUG, "cabin-decor": DECOR, "cabin-fridge": FRIDGE, "cabin-stove": STOVE, "cabin-sink": SINK,
    "cabin-counter": COUNTER, "cabin-table": TABLE, "cabin-chair": CHAIR,
  },
  lights: { "cabin-lamp": LAMP_LIGHT },
  pools: { "cabin-lamp": [0xc8ff7a, 3, 0.36] },
  rolls: { "cabin-rug": [0.32, MOSS2, CUT] },
};
