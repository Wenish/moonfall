/** Vitrix Frost: clean white slabs on a dark glass plinth, a band of ice under every top, and crystals in threes. */
import { LAYER, around, ball, books, both, box, cone, corners, cushion, gem, glow, grid, mat, mug, pair, plate, strand, tube, type MaterialKind, type Part, type SetModels, type V3 } from "./kit.js";

const SNOW = 0xffffff, RIME = 0xc4ecff, ICE = 0x8ad4ff, GLACIER = 0x58b0f4, DEEP = 0x3670c0, GLASS = 0x2a4c90, SILVER = 0xd6e6ff;
const SHARD = 0x8ef2ff, LILAC = 0xc4b4ff, LIGHT = 0x5ff0ff, LEAF = 0x5cc8b0, BERRY = 0xff7ab0, TEA = 0x8a5a3a;
const SPINES = [GLACIER, SNOW, LILAC, DEEP, ICE, 0x7ae0d8];

/** A box that stands on `y`. */
const slab = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, kind: MaterialKind = "ceramic", turn?: V3): Part => box(color, [x, y + h / 2, z], [w, h, d], kind, turn);

/** A crystal growing from a point towards another. */
function shard(color: number, [x, y, z]: V3, tall: number, wide: number, leanX = 0, leanZ = 0, light?: number): Part {
  const long = Math.hypot(leanX, 1, leanZ), dx = leanX / long, dy = 1 / long, dz = leanZ / long, half = tall * 0.42;
  return ["gem", color, [x + dx * half, y + dy * half, z + dz * half], [wide, tall, wide], [Math.atan2(dz, dy), 0, -Math.asin(dx)], light, light ? undefined : "crystal"];
}
/** A tall cut crystal: a prism with a pointed tip. */
function prism(color: number, [x, y, z]: V3, tall: number, wide: number, leanX = 0, leanZ = 0): Part[] {
  const long = Math.hypot(leanX, 1, leanZ), d = [leanX / long, 1 / long, leanZ / long], turn: V3 = [Math.atan2(d[2], d[1]), 0, -Math.asin(d[0])];
  const at = (t: number): V3 => [x + d[0] * t, y + d[1] * t, z + d[2] * t], body = tall * 0.66, tip = tall * 0.4;
  return [box(color, at(body / 2), [wide * 0.72, body, wide * 0.72], "crystal", turn), cone(color, at(body + tip / 2 - 0.04), [wide * 0.98, tip, wide * 0.98], "crystal", turn)];
}
/** Three crystals of different heights. */
const cluster = (x: number, y: number, z: number, s = 1): Part[] => [
  shard(SHARD, [x, y, z], 0.2 * s, 0.075 * s, 0.05, 0),
  shard(ICE, [x + 0.04 * s, y, z + 0.02 * s], 0.13 * s, 0.06 * s, 0.45, 0.15),
  shard(LILAC, [x - 0.04 * s, y, z + 0.015 * s], 0.1 * s, 0.05 * s, -0.5, 0.2),
];
/** A crystal to pull at, on a front at `z`. */
const pull = (x: number, y: number, z: number): Part => gem(SHARD, [x, y, z + 0.012], [0.05, 0.05, 0.04]);
/** A slim bar of silver on a front at `z`. */
const handle = (x: number, y: number, z: number, long = 0.18, upright = false): Part => box(SILVER, [x, y, z + 0.014], upright ? [0.024, long, 0.028] : [long, 0.024, 0.028], "metal");
/** A diamond inlaid on a front at `z`. */
const diamond = (color: number, x: number, y: number, z: number, s: number): Part => box(color, [x, y, z], [s, s, 0.012], "crystal", [0, 0, Math.PI / 4]);
/** A snowflake inlaid on a front at `z`. */
const flake = (color: number, x: number, y: number, z: number, s: number): Part[] => [0, 1, 2].map((i) => box(color, [x, y, z + i * 0.002], [s * 0.1, s, 0.01], "ceramic", [0, 0, (i * Math.PI) / 3]));

/** The family's cabinet: a recessed plinth of dark glass, a white body, a band of ice and a top. Returns the front's `z`. */
function cabinet(w: number, top: number, d: number, z = 0, body = SNOW, lid = ICE): Part[] {
  return [
    slab(GLASS, 0, 0, z, w - 0.08, 0.07, d - 0.08),
    slab(body, 0, 0.06, z, w, top - 0.1, d),
    slab(GLACIER, 0, top - 0.065, z, w + 0.012, 0.025, d + 0.012, "crystal"),
    slab(lid, 0, top - 0.04, z, w + 0.02, 0.04, d + 0.02, "crystal"),
  ];
}
/** A front panel on a cabinet face at `z`. */
const panel = (x: number, y: number, z: number, w: number, h: number, color = RIME): Part => box(color, [x, y, z + 0.006], [w, h, 0.02], "ceramic");

const cup = (x: number, y: number, z: number, color = SNOW, s = 1): Part[] => [
  mug(color, x, y, z, 0.09 * s),
  tube(TEA, [x, y + 0.099 * s, z], [0.07 * s, 0.008, 0.07 * s], "ceramic"),
  box(color, [x + 0.055 * s, y + 0.05 * s, z], [0.03 * s, 0.045 * s, 0.02 * s], "ceramic"),
];
/** A frosted succulent in a white pot. */
const succulent = (x: number, y: number, z: number, s = 1): Part[] => [
  tube(SNOW, [x, y + 0.05 * s, z], [0.13 * s, 0.1 * s, 0.13 * s], "ceramic"),
  ...around(5, (a, i): Part => cone(i % 2 ? LEAF : 0x8ae0d0, [x + Math.sin(a) * 0.03 * s, y + 0.15 * s, z + Math.cos(a) * 0.03 * s], [0.05 * s, 0.13 * s, 0.05 * s], "cloth", [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6])),
];

// ---- bedroom

const BED: Part[] = [
  slab(GLASS, 0, 0, 0, 1.5, 0.08, 1.5),
  slab(SNOW, 0, 0.07, 0.02, 1.66, 0.12, 1.62),
  slab(GLACIER, 0, 0.17, 0.02, 1.68, 0.03, 1.64, "crystal"),
  // mattress and blanket
  cushion(SNOW, 0, 0.36, 0.02, 1.54, 0.17, 1.5),
  cushion(ICE, 0, 0.4, 0.24, 1.6, 0.2, 1.12),
  cushion(SNOW, 0, 0.415, -0.26, 1.61, 0.06, 0.18),
  cushion(GLACIER, 0, 0.412, 0.62, 1.62, 0.2, 0.2),
  // the headboard: a glacier with peaks of ice
  slab(SNOW, 0, 0.06, -0.8, 1.7, 0.6, 0.1),
  slab(GLACIER, 0, 0.64, -0.8, 1.72, 0.03, 0.12, "crystal"),
  ...grid(5, 0.32).map((x) => box(RIME, [x, 0.4, -0.745], [0.28, 0.4, 0.03], "cloth")),
  box(RIME, [0, 0.36, -0.855], [1.5, 0.44, 0.015], "ceramic"),
  ...([[-0.62, 0.2], [-0.32, 0.32], [0, 0.46], [0.32, 0.3], [0.62, 0.18]] as const).map(([x, h], i) => cone(i % 2 ? ICE : RIME, [x, 0.66 + h / 2, -0.8], [0.36, h, 0.1], "crystal")),
  ...both((s) => [shard(SHARD, [s * 0.8, 0.66, -0.8], 0.2, 0.08, s * 0.15, 0)]),
  // pillows
  ...pair((s) => box(SNOW, [s * 0.38, 0.44, -0.56], [0.6, 0.14, 0.3], "cloth", [0.22, 0, 0])),
  box(LILAC, [0, 0.47, -0.42], [0.26, 0.2, 0.1], "cloth", [-0.3, 0, 0.12]),
  // a snowflake woven into the blanket
  ...[0, 1, 2].map((i) => box(SNOW, [0, 0.402 + i * 0.001, 0.18], [0.03, 0.008, 0.32], "cloth", [0, (i * Math.PI) / 3, 0])),
];

const NIGHTSTAND: Part[] = [
  slab(GLASS, 0, 0, 0, 0.44, 0.05, 0.44),
  slab(ICE, 0, 0.04, 0, 0.52, 0.4, 0.52, "crystal"),
  slab(RIME, 0, 0.43, 0, 0.54, 0.03, 0.54, "crystal"),
  // highlights that make it ice
  box(SNOW, [-0.17, 0.3, 0.262], [0.03, 0.16, 0.01], "crystal"),
  box(SNOW, [-0.12, 0.36, 0.262], [0.03, 0.05, 0.01], "crystal"),
  box(SNOW, [0.262, 0.28, -0.12], [0.01, 0.18, 0.03], "crystal"),
  box(SNOW, [-0.262, 0.28, 0.12], [0.01, 0.18, 0.03], "crystal"),
  box(RIME, [0, 0.24, -0.262], [0.36, 0.26, 0.01], "crystal"),
  panel(0.04, 0.24, 0.26, 0.3, 0.18),
  pull(0.04, 0.24, 0.276),
  // a book and a small crystal
  slab(LILAC, -0.1, 0.46, 0.06, 0.2, 0.035, 0.15, "painted", [0, 0.3, 0]),
  slab(SNOW, -0.1, 0.465, 0.06, 0.204, 0.022, 0.13, "painted", [0, 0.3, 0]),
  ...cluster(0.12, 0.46, -0.1, 0.9),
];

const WARDROBE: Part[] = [
  ...cabinet(1.6, 1.4, 0.6, -0.04),
  ...pair((s) => panel(s * 0.4, 0.7, 0.26, 0.74, 1.18)),
  ...pair((s) => box(ICE, [s * 0.4, 0.7, 0.278], [0.56, 0.98, 0.01], "crystal")),
  // the line of light between the doors
  box(GLASS, [0, 0.7, 0.265], [0.06, 1.2, 0.02], "ceramic"),
  glow("box", LIGHT, [0, 0.7, 0.278], [0.022, 1.14, 0.012], 1.3),
  ...pair((s) => handle(s * 0.1, 0.72, 0.28, 0.3, true)),
  ...both((s) => flake(SNOW, s * 0.42, 0.98, 0.288, 0.26)),
  ...pair((s) => diamond(SHARD, s * 0.42, 0.4, 0.288, 0.1)),
  // its back and sides
  ...pair((s) => box(RIME, [s * 0.4, 0.7, -0.345], [0.7, 1.1, 0.02], "ceramic")),
  ...pair((s) => box(RIME, [s * 0.805, 0.7, -0.04], [0.02, 1.1, 0.44], "ceramic")),
  ...cluster(0.55, 1.4, -0.06, 1.1),
  slab(LILAC, -0.45, 1.4, -0.04, 0.4, 0.12, 0.32, "painted"),
  slab(SNOW, -0.45, 1.52, -0.04, 0.42, 0.03, 0.34, "painted"),
];

const DRESSER: Part[] = [
  ...cabinet(1.6, 0.62, 0.58, -0.04, SNOW, RIME),
  ...grid(2, 0.76).flatMap((x) => [0.2, 0.42].flatMap((y): Part[] => [panel(x, y, 0.25, 0.72, 0.19, SNOW), box(ICE, [x, y + 0.07, 0.268], [0.66, 0.02, 0.01], "crystal"), handle(x, y - 0.01, 0.266, 0.2)])),
  ...pair((s) => box(RIME, [s * 0.805, 0.31, -0.04], [0.02, 0.4, 0.42], "ceramic")),
  box(RIME, [0, 0.31, -0.335], [1.4, 0.4, 0.02], "ceramic"),
  // a mirror of ice, a vase and a box of rings
  slab(SILVER, -0.3, 0.62, -0.24, 0.62, 0.5, 0.04, "metal"),
  slab(GLACIER, -0.3, 0.66, -0.218, 0.54, 0.42, 0.01, "crystal"),
  box(RIME, [-0.42, 0.9, -0.21], [0.04, 0.24, 0.006], "crystal", [0, 0, -0.5]),
  tube(LILAC, [0.5, 0.72, -0.1], [0.1, 0.2, 0.1], "ceramic"),
  ...[-1, 0, 1].map((i) => shard(i ? SHARD : SNOW, [0.5, 0.8, -0.1], 0.18 + (i ? 0 : 0.06), 0.05, i * 0.4, 0.1)),
  slab(ICE, 0.22, 0.62, 0.08, 0.18, 0.07, 0.13, "crystal"),
  pull(0.22, 0.7, 0.07),
];

const DESK: Part[] = [
  slab(ICE, 0, 0.41, 0, 1.64, 0.04, 0.72, "crystal"),
  slab(GLACIER, 0, 0.39, 0, 1.6, 0.025, 0.68, "crystal"),
  // a drawer block on one side, a slab leg on the other
  slab(GLASS, 0.56, 0, 0, 0.36, 0.05, 0.56),
  slab(SNOW, 0.56, 0.04, 0, 0.42, 0.36, 0.62),
  ...[0.14, 0.3].flatMap((y): Part[] => [panel(0.56, y, 0.31, 0.36, 0.13), pull(0.56, y, 0.326)]),
  slab(SNOW, -0.74, 0, 0, 0.06, 0.4, 0.62),
  slab(RIME, -0.17, 0.14, -0.28, 1.1, 0.25, 0.03),
  // an open notebook, a pen, a crystal and a cup
  slab(DEEP, -0.2, 0.45, 0.08, 0.4, 0.012, 0.28, "painted"),
  ...pair((s) => box(SNOW, [-0.2 + s * 0.095, 0.47, 0.08], [0.18, 0.012, 0.25], "painted", [0, 0, s * 0.06])),
  box(LILAC, [0.08, 0.46, 0.12], [0.02, 0.02, 0.16], "ceramic", [0, 0.5, 0]),
  ...cluster(0.58, 0.45, -0.16, 1.3),
  ...cup(0.32, 0.45, 0.14, RIME),
  ...books(SPINES, -0.7, 0.45, -0.2, 4, 0.22, 0.16),
];

// ---- living room

const SOFA: Part[] = [
  slab(GLASS, 0, 0, 0.02, 1.5, 0.06, 0.62),
  slab(SNOW, 0, 0.05, 0.02, 1.66, 0.14, 0.74),
  slab(GLACIER, 0, 0.17, 0.02, 1.68, 0.025, 0.76, "crystal"),
  ...pair((s) => cushion(ICE, s * 0.35, 0.34, 0.1, 0.69, 0.15, 0.56)),
  slab(SNOW, 0, 0.18, -0.33, 1.66, 0.48, 0.12),
  ...pair((s) => box(RIME, [s * 0.35, 0.5, -0.22], [0.68, 0.32, 0.14], "cloth", [-0.12, 0, 0])),
  ...pair((s) => box(GLACIER, [s * 0.35, 0.5, -0.145], [0.04, 0.04, 0.02], "cloth", [-0.12, 0, Math.PI / 4])),
  ...pair((s) => slab(SNOW, s * 0.77, 0.18, 0.03, 0.12, 0.3, 0.72)),
  ...pair((s) => slab(ICE, s * 0.77, 0.48, 0.03, 0.13, 0.025, 0.73, "crystal")),
  slab(ICE, 0, 0.66, -0.33, 1.68, 0.025, 0.13, "crystal"),
  // a throw pillow in the middle, and crystals on the back corners
  box(LILAC, [0, 0.46, -0.15], [0.24, 0.24, 0.1], "cloth", [-0.25, 0, Math.PI / 4]),
  ...pair((s) => shard(SHARD, [s * 0.76, 0.68, -0.33], 0.14, 0.06, s * 0.15, 0)),
  box(RIME, [0, 0.42, -0.395], [1.4, 0.36, 0.015], "ceramic"),
];

/** A curved shell around `z`, open to the front. `radius(y)` is its profile, and its rim falls from `high` at the back to `edge` at the sides. */
function shell(color: number, count: number, spread: number, z: number, low: number, high: number, edge: number, radius: (y: number) => number, rows: number, thick = 0.05): Part[] {
  const step = (2 * spread) / count, topAt = (t: number) => high + (edge - high) * Math.pow(Math.abs(t), 1.6);
  const walls = Array.from({ length: count }, (_, i) => {
    const t = ((i + 0.5) / count) * 2 - 1, a = Math.PI + t * spread, top = topAt(t + Math.sign(t) / count) - 0.01;
    return Array.from({ length: rows }, (_, k): Part => {
      const y0 = low + ((top - low) * k) / rows, y1 = low + ((top - low) * (k + 1)) / rows, r0 = radius(y0), r1 = radius(y1), r = (r0 + r1) / 2;
      const lean = Math.atan2(r0 - r1, y1 - y0), long = Math.hypot(y1 - y0, r0 - r1);
      return box(color, [Math.sin(a) * r, (y0 + y1) / 2, z + Math.cos(a) * r], [thick, long + 0.03, Math.max(r0, r1) * step * 1.3], "cloth", [0, a - Math.PI / 2, lean]);
    });
  }).flat();
  // a smooth rim over the steps
  const rim = Array.from({ length: 9 }, (_, i): V3 => { const t = (i / 8) * 2 - 1, a = Math.PI + t * spread, y = topAt(t) - thick * 0.6, r = radius(y); return [Math.sin(a) * r, y, z + Math.cos(a) * r]; });
  return [...walls, ...strand(color, rim, thick * 1.4, thick * 1.4, "metal").map((p): Part => ["box", p[1], p[2], p[3], p[4], undefined, "cloth"])];
}

/** An egg, open to the front. */
const eggRadius = (y: number) => 0.36 * Math.sqrt(Math.max(0.2, 1 - ((y - 0.5) / 0.62) ** 2));
const ARMCHAIR: Part[] = [
  tube(GLASS, [0, 0.02, 0.02], [0.42, 0.04, 0.42], "ceramic"),
  tube(SILVER, [0, 0.08, 0.02], [0.08, 0.1, 0.08], "metal"),
  ball(SNOW, [0, 0.2, 0.02], [0.7, 0.26, 0.7], "cloth"),
  tube(ICE, [0, 0.28, 0.1], [0.5, 0.08, 0.48], "cloth"),
  ...shell(SNOW, 11, 2.0, 0.02, 0.2, 1.0, 0.46, eggRadius, 2),
  ball(SNOW, [0, 0.95, -0.2], [0.26, 0.1, 0.12], "cloth"),
  ball(RIME, [0, 0.52, -0.23], [0.4, 0.44, 0.08], "cloth"),
  box(LILAC, [0, 0.41, -0.16], [0.16, 0.16, 0.06], "cloth", [-0.2, 0, Math.PI / 4]),
  shard(SHARD, [0, 1.0, -0.2], 0.12, 0.05),
];

const COFFEE: Part[] = [
  // a slab of ice on two blocks
  ...pair((s) => slab(RIME, s * 0.5, 0, 0, 0.22, 0.18, 0.5, "crystal")),
  ...pair((s) => slab(GLASS, s * 0.5, 0, 0, 0.24, 0.03, 0.52)),
  slab(GLACIER, 0, 0.17, 0, 1.5, 0.03, 0.66, "crystal"),
  slab(ICE, 0, 0.2, 0, 1.56, 0.05, 0.72, "crystal"),
  slab(RIME, 0, 0.25, 0, 1.48, 0.006, 0.64, "crystal"),
  // cracks in the floe
  box(GLACIER, [-0.3, 0.258, 0.14], [0.4, 0.006, 0.015], "crystal", [0, 0.4, 0]),
  box(GLACIER, [-0.08, 0.258, 0.02], [0.2, 0.006, 0.015], "crystal", [0, -0.5, 0]),
  // a tray with tea, and a stack of books
  slab(SNOW, 0.35, 0.25, 0.02, 0.42, 0.02, 0.3),
  ...cup(0.26, 0.27, 0.06, LILAC), ...cup(0.44, 0.27, -0.02, RIME),
  slab(DEEP, -0.42, 0.25, -0.08, 0.26, 0.04, 0.2, "painted", [0, 0.2, 0]),
  slab(SNOW, -0.42, 0.29, -0.08, 0.22, 0.035, 0.17, "painted", [0, -0.1, 0]),
  ...cluster(0.02, 0.25, -0.18, 0.8),
];

const SHELF_Z = -0.12;
const SHELF: Part[] = [
  slab(GLASS, 0, 0, SHELF_Z, 0.7, 0.05, 0.34),
  slab(ICE, 0, 0.05, SHELF_Z - 0.19, 0.8, 1.2, 0.04),
  ...pair((s) => slab(SNOW, s * 0.38, 0.05, SHELF_Z + 0.01, 0.04, 1.2, 0.38)),
  slab(SNOW, 0, 0.05, SHELF_Z + 0.01, 0.04, 1.2, 0.38),
  ...[0.05, 0.45, 0.85].map((y) => slab(SNOW, 0, y, SHELF_Z + 0.01, 0.78, 0.04, 0.38)),
  slab(GLACIER, 0, 1.25, SHELF_Z, 0.82, 0.02, 0.42, "crystal"),
  slab(ICE, 0, 1.27, SHELF_Z, 0.82, 0.03, 0.42, "crystal"),
  // one thing in each cube
  ...books(SPINES, -0.32, 0.09, SHELF_Z, 4, 0.28, 0.24),
  slab(LILAC, 0.19, 0.09, SHELF_Z, 0.26, 0.2, 0.28, "cloth"),
  box(SNOW, [0.19, 0.2, SHELF_Z + 0.145], [0.1, 0.03, 0.01], "ceramic"),
  ...cluster(-0.19, 0.49, SHELF_Z, 1.3),
  tube(GLACIER, [0.19, 0.6, SHELF_Z], [0.14, 0.22, 0.14], "ceramic"),
  tube(SNOW, [0.19, 0.72, SHELF_Z], [0.08, 0.04, 0.08], "ceramic"),
  ...succulent(-0.19, 0.89, SHELF_Z, 1.3),
  ...[0, 1, 2].map((i) => slab(SPINES[i * 2], 0.19, 0.89 + i * 0.05, SHELF_Z, 0.26 - i * 0.03, 0.05, 0.2, "painted", [0, i * 0.15 - 0.15, 0])),
  // a moon on top
  tube(SILVER, [0.2, 1.32, SHELF_Z], [0.1, 0.04, 0.1], "metal"),
  ball(SNOW, [0.2, 1.42, SHELF_Z], [0.16, 0.16, 0.16], "stone"),
];

/** The lamp's shard, dark when off and lit when on. */
const lampShard = (on: boolean): Part[] => {
  const k = on ? 1.07 : 1;
  const one = (color: number, at: V3, size: V3, turn: V3, strength: number): Part => ["gem", color, at, [size[0] * k, size[1] * k, size[2] * k], turn, on ? strength : undefined, on ? undefined : "crystal"];
  return [
    one(on ? LIGHT : ICE, [0, 1.04, 0], [0.24, 0.66, 0.24], [0, 0, 0], 1.3),
    one(on ? 0xa8f8ff : LILAC, [0.13, 0.88, 0.04], [0.11, 0.3, 0.11], [0.1, 0, -0.45], 1.1),
    one(on ? 0xc4b4ff : RIME, [-0.12, 0.85, -0.03], [0.1, 0.24, 0.1], [-0.1, 0, 0.5], 1.1),
  ];
};
const LAMP: Part[] = [
  tube(GLASS, [0, 0.02, 0], [0.4, 0.04, 0.4], "ceramic"),
  tube(SNOW, [0, 0.055, 0], [0.34, 0.03, 0.34], "ceramic"),
  tube(SILVER, [0, 0.38, 0], [0.04, 0.64, 0.04], "metal"),
  cone(SNOW, [0, 0.7, 0], [0.28, 0.1, 0.28], "ceramic", [Math.PI, 0, 0]),
  tube(GLACIER, [0, 0.75, 0], [0.29, 0.025, 0.29], "crystal"),
  ...lampShard(false),
];

/** A snowflake in the weave. */
const weave = (color: number, x: number, z: number, w: number, l: number, b: number): Part => box(color, [x, 3.5 * LAYER, z], [w, LAYER, l], "cloth", [0, b, 0]);
/** A flat spike in the weave, from a point outwards along `b`. */
const spike = (color: number, x: number, z: number, w: number, l: number, b: number): Part => cone(color, [x + Math.sin(b) * l / 2, 3.6 * LAYER, z - Math.cos(b) * l / 2], [w, l, LAYER], "cloth", [-Math.PI / 2, 0, -b]);
const wovenFlake = (x: number, z: number, s: number, color: number, turn: number, twigs: number): Part[] => [
  ...around(6, (a) => spike(color, x, z, s * 0.12, s / 2, a + turn)),
  ...[0, 1, 2, 3, 4, 5].flatMap((i) => Array.from({ length: twigs }, (_, k) => k).flatMap((k) => [-1, 1].map((side) => {
    const b = turn + (i * Math.PI) / 3, r = s * (0.16 + k * 0.12);
    return spike(color, x + Math.sin(b) * r, z - Math.cos(b) * r, s * 0.06, s * (0.17 - k * 0.04), b + side * 0.85);
  }))),
  box(color, [x, 4.5 * LAYER, z], [s * 0.14, LAYER, s * 0.14], "cloth", [0, turn + Math.PI / 4, 0]),
];
const RUG: Part[] = [
  mat(1, DEEP, 2.56, 1.76), mat(2, SNOW, 2.44, 1.64), mat(3, 0x4a9ae8, 2.36, 1.56),
  ...wovenFlake(0, 0, 1.24, SNOW, 0, 2),
  ...wovenFlake(-0.84, -0.4, 0.44, RIME, 0.3, 1),
  ...wovenFlake(0.84, 0.38, 0.48, RIME, 0.15, 1),
  ...wovenFlake(-0.86, 0.42, 0.3, ICE, 0.5, 0),
  ...wovenFlake(0.84, -0.44, 0.34, ICE, 0.4, 0),
  ...[[-0.5, 0.62], [0.52, -0.62], [-1.04, 0.02], [1.04, -0.04]].map(([x, z]) => weave(RIME, x, z, 0.06, 0.06, Math.PI / 4)),
];

const DECOR: Part[] = [
  slab(GLASS, 0, 0, 0, 0.6, 0.06, 0.6),
  slab(SNOW, 0, 0.05, 0, 0.68, 0.1, 0.68),
  slab(ICE, 0, 0.15, 0, 0.7, 0.03, 0.7, "crystal"),
  ball(DEEP, [0, 0.2, 0], [0.56, 0.12, 0.56], "stone"),
  ...prism(SHARD, [0, 0.16, -0.04], 0.9, 0.17, 0.05, -0.05),
  ...prism(ICE, [0.12, 0.16, 0.04], 0.62, 0.13, 0.35, 0.1),
  ...prism(LILAC, [-0.12, 0.16, 0.02], 0.52, 0.12, -0.38, 0.05),
  ...prism(GLACIER, [-0.04, 0.16, -0.14], 0.46, 0.11, -0.1, -0.35),
  ...prism(RIME, [0.04, 0.16, 0.14], 0.34, 0.1, 0.1, 0.4),
  shard(SHARD, [-0.16, 0.2, 0.14], 0.22, 0.08, -0.4, 0.4),
  shard(LILAC, [0.16, 0.2, -0.14], 0.26, 0.08, 0.4, -0.4),
  // a small heart of light in the cluster
  shard(LIGHT, [-0.06, 0.2, 0.1], 0.3, 0.07, -0.15, 0.3, 1.1),
];

// ---- kitchen

const FRIDGE: Part[] = [
  ...cabinet(0.72, 1.36, 0.64, -0.04, SNOW, ICE),
  panel(0, 0.48, 0.28, 0.66, 0.74, RIME),
  panel(0, 1.08, 0.28, 0.66, 0.38, RIME),
  handle(-0.24, 0.62, 0.296, 0.3, true),
  handle(-0.24, 1.04, 0.296, 0.18, true),
  ...flake(SNOW, 0.08, 0.62, 0.3, 0.24),
  box(LILAC, [0.14, 0.32, 0.3], [0.1, 0.12, 0.01], "painted", [0, 0, 0.12]),
  diamond(SHARD, 0.14, 0.38, 0.308, 0.03),
  box(GLASS, [0.12, 1.12, 0.3], [0.16, 0.06, 0.012], "ceramic"),
  glow("box", LIGHT, [0.12, 1.12, 0.308], [0.1, 0.02, 0.008], 1.2),
  ...pair((s) => box(RIME, [s * 0.365, 0.68, -0.04], [0.02, 1.1, 0.48], "ceramic")),
  box(RIME, [0, 0.68, -0.365], [0.56, 1.1, 0.02], "ceramic"),
  ...cluster(0.16, 1.36, -0.12, 0.8),
];

const TOP = 0.5, DEPTH = 0.7, FRONT = 0.31;
const counterBase = (w: number): Part[] => [
  ...cabinet(w, TOP, DEPTH, -0.04, SNOW, ICE),
  box(RIME, [0, 0.26, -0.395], [w - 0.12, 0.3, 0.015], "ceramic"),
  ...pair((s) => box(RIME, [s * (w / 2 + 0.005), 0.26, -0.04], [0.015, 0.3, 0.54], "ceramic")),
  // a backsplash
  slab(RIME, 0, TOP, -0.37, w + 0.02, 0.14, 0.04),
];

const STOVE: Part[] = [
  ...counterBase(0.8),
  panel(0, 0.24, FRONT, 0.72, 0.3, RIME),
  box(GLASS, [0, 0.22, FRONT + 0.018], [0.5, 0.16, 0.01], "crystal"),
  handle(0, 0.35, FRONT + 0.016, 0.5),
  ...grid(4, 0.16).map((x) => box(SILVER, [x, 0.42, FRONT + 0.012], [0.04, 0.03, 0.024], "metal")),
  slab(GLASS, 0, TOP, -0.02, 0.68, 0.012, 0.56),
  ...corners(0.16, 0.13, (x, z) => tube(GLACIER, [x, TOP + 0.016, z], [0.2, 0.008, 0.2], "ceramic"), -0.02),
  glow("tube", LIGHT, [-0.16, TOP + 0.022, 0.11], [0.14, 0.008, 0.14], 1.2),
  // a pot on the back burner
  tube(SILVER, [0.16, TOP + 0.09, -0.15], [0.22, 0.14, 0.22], "metal"),
  tube(SNOW, [0.16, TOP + 0.17, -0.15], [0.23, 0.025, 0.23], "ceramic"),
  gem(SHARD, [0.16, TOP + 0.2, -0.15], [0.05, 0.05, 0.05]),
];

const SINK: Part[] = [
  ...counterBase(0.8),
  ...pair((s) => panel(s * 0.18, 0.25, FRONT, 0.34, 0.3)),
  ...pair((s) => handle(s * 0.06, 0.3, FRONT + 0.016, 0.12, true)),
  // the basin
  slab(DEEP, 0, TOP, 0.02, 0.5, 0.006, 0.34, "crystal"),
  slab(GLACIER, 0, TOP + 0.004, 0.02, 0.44, 0.006, 0.28, "crystal"),
  ...pair((s) => slab(SNOW, 0, TOP, 0.02 + s * 0.18, 0.56, 0.03, 0.04)),
  ...pair((s) => slab(SNOW, s * 0.26, TOP, 0.02, 0.04, 0.03, 0.34)),
  tube(SILVER, [0.1, TOP + 0.012, 0.02], [0.05, 0.006, 0.05], "metal"),
  // the tap
  tube(SILVER, [0, TOP + 0.12, -0.25], [0.04, 0.24, 0.04], "metal"),
  box(SILVER, [0, TOP + 0.24, -0.17], [0.035, 0.035, 0.2], "metal"),
  tube(SILVER, [0, TOP + 0.21, -0.08], [0.03, 0.05, 0.03], "metal"),
  ...pair((s) => gem(s > 0 ? BERRY : SHARD, [s * 0.1, TOP + 0.03, -0.25], [0.05, 0.05, 0.05])),
  tube(LILAC, [0.32, TOP + 0.06, -0.22], [0.06, 0.12, 0.06], "ceramic"),
];

const COUNTER: Part[] = [
  ...counterBase(1.7),
  ...grid(3, 0.55).flatMap((x): Part[] => [panel(x, 0.36, FRONT, 0.52, 0.1), handle(x, 0.36, FRONT + 0.016, 0.16), panel(x, 0.19, FRONT, 0.52, 0.2), handle(x, 0.25, FRONT + 0.016, 0.16)]),
  // a cutting board with berries, a bowl and a plant
  slab(RIME, -0.4, TOP, 0.04, 0.4, 0.02, 0.28, "painted"),
  ...[[-0.46, 0.02], [-0.38, 0.08], [-0.4, -0.02]].map(([x, z]) => ball(BERRY, [x, TOP + 0.05, z], [0.06, 0.06, 0.06], "ceramic")),
  tube(SNOW, [0.1, TOP + 0.04, 0.02], [0.24, 0.08, 0.24], "ceramic"),
  tube(ICE, [0.1, TOP + 0.08, 0.02], [0.2, 0.008, 0.2], "ceramic"),
  ...succulent(0.6, TOP, -0.14, 1.3),
  ...[0, 1].map((i) => tube(i ? LILAC : GLACIER, [0.36 + i * 0.1, TOP + 0.08, -0.24], [0.08, 0.16, 0.08], "ceramic")),
];

const TABLE: Part[] = [
  slab(RIME, 0, 0.41, 0, 1.66, 0.04, 0.78, "crystal"),
  slab(GLACIER, 0, 0.39, 0, 1.6, 0.025, 0.72, "crystal"),
  ...corners(0.7, 0.28, (x, z) => [cone(SNOW, [x, 0.2, z], [0.1, 0.4, 0.1], "ceramic", [Math.PI, 0, 0]), slab(GLASS, x, 0, z, 0.07, 0.03, 0.07)]),
  // icicles hanging from the edge
  ...both((s) => grid(4, 0.28).map((x, i) => cone(SHARD, [x, 0.39 - (0.05 + (i % 3) * 0.025), s * 0.35], [0.045, 0.1 + (i % 3) * 0.05, 0.045], "crystal", [Math.PI, 0, 0]))),
  // two places and a crystal between them
  ...both((s): Part[] => [plate(SNOW, s * 0.48, 0.45, s * 0.08, 0.26), plate(ICE, s * 0.48, 0.466, s * 0.08, 0.18), ...cup(s * 0.5, 0.45, -s * 0.22, LILAC)]),
  tube(SNOW, [0, 0.47, 0], [0.16, 0.04, 0.16], "ceramic"),
  ...cluster(0, 0.49, 0, 1.1),
];

const CHAIR: Part[] = [
  tube(GLASS, [0, 0.015, 0.04], [0.36, 0.03, 0.36], "ceramic"),
  tube(SILVER, [0, 0.13, 0.04], [0.05, 0.22, 0.05], "metal"),
  ball(SNOW, [0, 0.25, 0.06], [0.54, 0.1, 0.54], "cloth"),
  tube(ICE, [0, 0.29, 0.08], [0.4, 0.06, 0.4], "cloth"),
  // the shell curves up behind and around the sides
  ...shell(SNOW, 11, 1.75, 0.06, 0.24, 0.68, 0.34, (y) => 0.24 + (y - 0.24) * 0.16, 2, 0.045),
  ball(RIME, [0, 0.46, -0.19], [0.32, 0.26, 0.05], "cloth", [-0.16, 0, 0]),
  shard(SHARD, [0, 0.67, -0.25], 0.08, 0.04),
];

export const FROST: SetModels = {
  models: {
    "frost-bed": BED, "frost-nightstand": NIGHTSTAND, "frost-wardrobe": WARDROBE, "frost-dresser": DRESSER, "frost-desk": DESK,
    "frost-sofa": SOFA, "frost-armchair": ARMCHAIR, "frost-coffee-table": COFFEE, "frost-shelf": SHELF, "frost-lamp": LAMP, "frost-rug": RUG, "frost-decor": DECOR,
    "frost-fridge": FRIDGE, "frost-stove": STOVE, "frost-sink": SINK, "frost-counter": COUNTER, "frost-table": TABLE, "frost-chair": CHAIR,
  },
  lights: { "frost-lamp": [...lampShard(true), glow("tube", LIGHT, [0, 0.765, 0], [0.26, 0.01, 0.26], 1.2)] },
  pools: { "frost-lamp": [LIGHT, 3, 0.36] },
  rolls: { "frost-rug": [0.32, DEEP, SNOW] },
};
