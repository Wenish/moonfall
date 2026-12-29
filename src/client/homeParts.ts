/**
 * What stands in rooms, as lists of simple parts like the café's in `cafeParts.ts`: a model for each piece in
 * `src/shared/furniture.ts`, the lift and the store's counter. `scripts/art/sculpt.ts` makes one mesh out of each list.
 * They face +Z and stand on y = 0 around their middle. There can be many in a room, so each stays below 1300 points.
 * Here a `ring` is as thick as it's high, unlike in the café.
 */
import { CABIN } from "./furniture/cabin.js";
import { CASTLE } from "./furniture/castle.js";
import { BARRIERS } from "./furniture/barriers.js";
import { DIVIDERS } from "./furniture/dividers.js";
import { FROST } from "./furniture/frost.js";
import type { SetModels } from "./furniture/kit.js";
import { LEGENDS } from "./furniture/legends.js";
import { LOFT } from "./furniture/loft.js";
import { MANOR } from "./furniture/manor.js";
import { POP } from "./furniture/pop.js";
import { CREAM, INK, around, pair, strand, type Part } from "./parts.js";
import { PALETTE } from "./style.js";

const { amber: LAMP, pink: PINK, cyan: TEAL } = PALETTE;
const WOOD = 0x5a3352, DARK = 0x2a1f3d, IRON = 0x4a3f66, BRASS = 0xc08a4a, STONE = 0x3a2a52, VELVET = 0x7a2f5a, ENAMEL = 0x1f8a80, CARAMEL = 0xc8783c, COFFEE = 0x2a120e, MOON = 0xe8d4a8, CHROME = 0xa8a0d0;
const FLAT: [number, number, number] = [Math.PI / 2, 0, 0];

const both = (make: (side: number) => Part[]): Part[] => [...make(-1), ...make(1)];
const grid = (count: number, apart: number) => Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * apart);

/** A cup with coffee in it. Its handle points to `side`. */
const cup = (x: number, y: number, z: number, color: number, side = 1, size = 1): Part[] => [
  ["tube", color, [x, y + 0.055 * size, z], [0.1 * size, 0.11 * size, 0.1 * size], undefined, undefined, "ceramic"],
  ["tube", COFFEE, [x, y + 0.108 * size, z], [0.08 * size, 0.012, 0.08 * size], undefined, undefined, "ceramic"],
  ["ring", color, [x + side * 0.055 * size, y + 0.055 * size, z], [0.055 * size, 0.2 * size, 0.055 * size], FLAT, undefined, "ceramic"],
];
/** A crescent in the plane of x and y, open to the right: long links that swell towards its middle and lie over each other. */
export const crescent = (color: number, x: number, y: number, z: number, size: number, count: number, thick = 0.05, glow?: number): Part[] => Array.from({ length: count }, (_, i): Part => {
  const t = i / (count - 1), a = 0.85 + t * 4.6, wide = size * (0.07 + 0.25 * Math.sin(t * Math.PI)), out = size * (0.47 - 0.4 * wide / size);
  return ["ball", color, [x + Math.cos(a) * out, y + Math.sin(a) * out, z], [wide, size * 0.46, thick], [0, 0, a], glow];
});
/** A star with five points, lying on the floor (`flat`) or facing the front. */
const star = (color: number, x: number, y: number, z: number, size: number, flat: boolean, thick = 0.018, glow?: number, points = 5, turn = 0): Part[] => around(points, (a): Part => {
  const b = a + turn, out = size * 0.25, wide = size * (points > 5 ? 0.24 : 0.37);
  return flat ? ["cone", color, [x + Math.sin(b) * out, y, z - Math.cos(b) * out], [wide, size * 0.5, thick], [-Math.PI / 2, 0, -b], glow] : ["cone", color, [x + Math.sin(b) * out, y + Math.cos(b) * out, z], [wide, size * 0.5, thick], [0, 0, -b], glow];
});

// ---- seats

const STOOL: Part[] = [
  ["ball", VELVET, [0, 0.22, 0], [0.6, 0.16, 0.6], undefined, undefined, "cloth"],
  ["ring", BRASS, [0, 0.185, 0], [0.57, 0.36, 0.57], undefined, undefined, "metal"],
  ["ball", BRASS, [0, 0.298, 0], [0.07, 0.03, 0.07], undefined, undefined, "metal"],
  ["tube", IRON, [0, 0.1, 0], [0.09, 0.2, 0.09], undefined, undefined, "metal"],
  ["cone", IRON, [0, 0.045, 0], [0.4, 0.09, 0.4], undefined, undefined, "metal"],
  ["tube", BRASS, [0, 0.012, 0], [0.42, 0.024, 0.42], undefined, undefined, "metal"],
];

const CHAIR: Part[] = [
  ["ball", ENAMEL, [0, 0.275, 0.04], [0.5, 0.11, 0.5], undefined, undefined, "cloth"],
  ["tube", IRON, [0, 0.235, 0.04], [0.5, 0.035, 0.5], undefined, undefined, "metal"],
  // the legs, and one bent tube for the back
  ...both((s) => [
    ...strand(BRASS, [[s * 0.18, 0.23, 0.2], [s * 0.24, 0.0, 0.29]], 0.045, 0.035, "metal"),
    ...strand(BRASS, [[s * 0.17, 0.23, -0.12], [s * 0.23, 0.0, -0.27]], 0.045, 0.035, "metal"),
    ...strand(BRASS, [[s * 0.22, 0.22, -0.1], [s * 0.25, 0.44, -0.22], [s * 0.2, 0.62, -0.28], [s * 0.1, 0.71, -0.305], [0, 0.735, -0.31]], 0.042, 0.042, "metal"),
  ]),
  // a round pad in it
  ["ball", ENAMEL, [0, 0.52, -0.255], [0.34, 0.3, 0.08], [-0.25, 0, 0], undefined, "cloth"],
  ...pair((s) => ["tube", BRASS, [s * 0.2, 0.52, -0.255], [0.03, 0.1, 0.03], [0, 0, Math.PI / 2], undefined, "metal"]),
];

const DONUT: Part[] = [
  ["ring", 0xc88848, [0, 0.14, 0], [0.52, 2, 0.52]],
  ["ring", 0xff6fae, [0, 0.172, 0], [0.52, 1.83, 0.52], undefined, undefined, "ceramic"],
  // where the icing runs down
  ...[0.3, 1.25, 2.0, 3.1, 4.2, 5.2].map((a, i): Part => ["ball", 0xff6fae, [Math.sin(a) * 0.345, 0.135 - (i % 3) * 0.012, Math.cos(a) * 0.345], [0.15, 0.16, 0.12], [0, a, 0], undefined, "ceramic"]),
  ...Array.from({ length: 16 }, (_, i): Part => {
    const a = i * 2.4, out = 0.26 + ((i * 5) % 7 - 3) * 0.024, up = Math.sqrt(1 - ((out - 0.26) / 0.13) ** 2) * 0.128;
    return ["box", [CREAM, 0x40e5d0, 0xffd166, 0x9b6bff][i % 4], [Math.sin(a) * out, 0.174 + up, Math.cos(a) * out], [0.075, 0.02, 0.022], [0, i * 1.7, 0], undefined, "ceramic"];
  }),
];

/** The mug's middle: it leaves room for the handle beside it. */
const MUG_X = -0.06;
const ARMCHAIR: Part[] = [
  // the saucer
  ["tube", CREAM, [0, 0.025, 0], [0.8, 0.035, 0.8], undefined, undefined, "ceramic"],
  ["tube", 0x166a64, [MUG_X, 0.07, 0], [0.42, 0.08, 0.42], undefined, undefined, "ceramic"],
  ["tube", ENAMEL, [MUG_X, 0.17, 0], [0.6, 0.18, 0.6], undefined, undefined, "ceramic"],
  // the mug's wall, open to the front, with a rolled rim
  ...Array.from({ length: 9 }, (_, i): Part => { const a = Math.PI + (i - 4) * 0.4; return ["box", ENAMEL, [MUG_X + Math.sin(a) * 0.28, 0.43, Math.cos(a) * 0.28], [0.128, 0.42, 0.04], [0, a, 0], undefined, "ceramic"]; }),
  ...strand(CREAM, Array.from({ length: 10 }, (_, i): [number, number, number] => { const a = Math.PI + (i - 4.5) * 0.4; return [MUG_X + Math.sin(a) * 0.28, 0.645, Math.cos(a) * 0.28]; }), 0.055, 0.055, "metal").map((p): Part => [p[0], p[1], p[2], p[3], p[4], undefined, "ceramic"]),
  ...pair((s) => ["tube", CREAM, [MUG_X + s * 0.271, 0.44, 0.07], [0.055, 0.44, 0.055], undefined, undefined, "ceramic"]),
  // its handle
  ["ring", ENAMEL, [0.3, 0.42, 0], [0.16, 0.42, 0.26], FLAT, undefined, "ceramic"],
  // coffee to sit on, and foam to lean on
  ["tube", CARAMEL, [MUG_X, 0.27, 0.02], [0.54, 0.1, 0.54], undefined, undefined, "cloth"],
  ["ball", CREAM, [MUG_X, 0.48, -0.19], [0.36, 0.28, 0.12], [-0.12, 0, 0], undefined, "cloth"],
];

const BENCH: Part[] = [
  // the moon, half risen behind the back
  ["tube", 0xffc47a, [0, 0.62, -0.345], [0.74, 0.06, 0.74], FLAT, 0.3],
  ...[[-0.17, 0.83, 0.15], [-0.07, 0.77, 0.1], [0.09, 0.9, 0.08], [0.19, 0.76, 0.12]].map(([x, y, w]): Part => ["tube", 0xd88a50, [x, y, -0.345], [w, 0.066, w], FLAT, 0.24]),
  ["box", 0x5a2a6a, [0, 0.415, -0.32], [2.46, 0.31, 0.12], undefined, undefined, "cloth"],
  ["box", BRASS, [0, 0.575, -0.32], [2.5, 0.025, 0.14], undefined, undefined, "metal"],
  ...grid(7, 0.38).map((x): Part => ["ball", BRASS, [x, 0.46, -0.255], [0.045, 0.045, 0.03], undefined, undefined, "metal"]),
  ...grid(3, 0.82).map((x): Part => ["box", 0x6e3580, [x, 0.265, 0.04], [0.8, 0.11, 0.6], undefined, undefined, "cloth"]),
  ["box", IRON, [0, 0.18, 0.03], [2.44, 0.07, 0.56], undefined, undefined, "metal"],
  // round ends
  ...pair((s) => ["tube", BRASS, [s * 1.245, 0.43, 0.02], [0.13, 0.62, 0.13], FLAT, undefined, "metal"]),
  ...pair((s) => ["box", IRON, [s * 1.245, 0.25, 0.02], [0.05, 0.34, 0.5], undefined, undefined, "metal"]),
  ...both((s) => [["box", BRASS, [s * 1.1, 0.08, 0.03], [0.07, 0.16, 0.5], undefined, undefined, "metal"]]),
  ["box", BRASS, [0, 0.08, 0.03], [0.07, 0.16, 0.5], undefined, undefined, "metal"],
];

const SOFA: Part[] = [
  ["box", 0x33246a, [0, 0.16, 0.02], [1.62, 0.18, 0.74], undefined, undefined, "cloth"],
  ...pair((s) => ["box", 0x5b44b8, [s * 0.345, 0.275, 0.08], [0.68, 0.13, 0.6], undefined, undefined, "cloth"]),
  ...pair((s) => ["box", 0x4a359c, [s * 0.37, 0.5, -0.29], [0.76, 0.46, 0.2], undefined, undefined, "cloth"]),
  ...pair((s) => ["box", 0x4a359c, [s * 0.775, 0.32, 0.03], [0.17, 0.4, 0.74], undefined, undefined, "cloth"]),
  // the line of light around it
  ["box", PINK, [0, 0.13, 0.398], [1.62, 0.025, 0.02], undefined, 1.6], ["box", PINK, [0, 0.13, -0.392], [1.66, 0.025, 0.02], undefined, 1.6],
  ...pair((s) => ["box", PINK, [s * 0.852, 0.13, 0.002], [0.02, 0.025, 0.8], undefined, 1.6]),
  ...both((s) => pair((t) => ["tube", BRASS, [s * 0.7, 0.04, t * 0.28 + 0.01], [0.08, 0.08, 0.08], undefined, undefined, "metal"])),
  // stars in the cloth, and a pillow that shines like a moon
  ...star(MOON, 0.42, 0.56, -0.187, 0.17, false), ["ball", MOON, [-0.52, 0.6, -0.19], [0.05, 0.05, 0.02]], ["ball", MOON, [-0.3, 0.52, -0.19], [0.035, 0.035, 0.02]],
  ["ball", 0xe8a04c, [0, 0.45, -0.12], [0.28, 0.28, 0.13], [-0.3, 0, 0.2], undefined, "cloth"],
];

const BED: Part[] = [
  // the cloud it rests on, and the larger one at its head
  ...grid(3, 0.54).map((x, i): Part => ["ball", 0xcfc4ee, [x, 0.13, 0.66], [0.62, i % 2 ? 0.28 : 0.24, 0.36], undefined, undefined, "cloth"]),
  ...both((s) => [-0.36, 0.24].map((z, i): Part => ["ball", 0xcfc4ee, [s * 0.68, 0.13, z], [0.34, i % 2 ? 0.24 : 0.28, 0.66], undefined, undefined, "cloth"])),
  ...([[0, 0.72, 0.62], [-0.38, 0.6, 0.5], [0.4, 0.62, 0.52], [-0.66, 0.42, 0.36], [0.66, 0.42, 0.36]] as const).map(([x, y, w]): Part => ["ball", 0xe2d8f8, [x, y, -0.72], [w, w, 0.22], undefined, undefined, "cloth"]),
  ["box", 0xcfc4ee, [0, 0.35, -0.73], [1.5, 0.4, 0.18], undefined, undefined, "cloth"],
  // mattress and blanket
  ["box", CREAM, [0, 0.26, -0.02], [1.5, 0.2, 1.42], undefined, undefined, "cloth"],
  ["box", 0x3f3190, [0, 0.29, 0.17], [1.56, 0.22, 1.1], undefined, undefined, "cloth"],
  ["box", 0x7a66d8, [0, 0.385, -0.33], [1.57, 0.06, 0.2], undefined, undefined, "cloth"],
  ...pair((s) => ["box", CREAM, [s * 0.38, 0.41, -0.52], [0.6, 0.14, 0.3], [0.25, 0, 0], undefined, "cloth"]),
  // a moon and stars on the blanket
  ["tube", MOON, [0, 0.4, 0.3], [0.34, 0.012, 0.34]], ["tube", 0x3f3190, [0.07, 0.405, 0.27], [0.28, 0.014, 0.28], undefined, undefined, "cloth"],
  ...star(MOON, -0.45, 0.402, 0.42, 0.18, true), ...star(MOON, 0.48, 0.402, 0.1, 0.15, true),
];

// ---- tables

const SIDE_TABLE: Part[] = [
  ["tube", STONE, [0, 0.42, 0], [0.56, 0.045, 0.56], undefined, undefined, "ceramic"],
  ["ring", BRASS, [0, 0.42, 0], [0.56, 0.34, 0.56], undefined, undefined, "metal"],
  ...around(3, (a) => strand(BRASS, [[Math.sin(a) * 0.13, 0.4, Math.cos(a) * 0.13], [Math.sin(a) * 0.27, 0, Math.cos(a) * 0.27]], 0.05, 0.035, "metal")[0]),
  ["ring", BRASS, [0, 0.17, 0], [0.38, 0.26, 0.38], undefined, undefined, "metal"],
  ["tube", CREAM, [0, 0.448, 0], [0.26, 0.014, 0.26], undefined, undefined, "ceramic"],
  ...cup(0, 0.455, 0, 0xc83a7c, 1, 1.6),
];

const CAFE_TABLE: Part[] = [
  ["tube", STONE, [0, 0.45, 0], [0.78, 0.05, 0.78], undefined, undefined, "ceramic"],
  ["ring", LAMP, [0, 0.45, 0], [0.79, 0.16, 0.79], undefined, 1.6],
  ["cone", IRON, [0, 0.36, 0], [0.3, 0.16, 0.3], [Math.PI, 0, 0], undefined, "metal"],
  ["tube", IRON, [0, 0.22, 0], [0.09, 0.4, 0.09], undefined, undefined, "metal"],
  ["ring", BRASS, [0, 0.2, 0], [0.11, 0.3, 0.11], undefined, undefined, "metal"],
  ["cone", IRON, [0, 0.06, 0], [0.5, 0.13, 0.5], undefined, undefined, "metal"],
  ...both((s): Part[] => [["tube", s > 0 ? 0x166a64 : 0x8a2560, [s * 0.18, 0.481, s * 0.1], [0.2, 0.014, 0.2], undefined, undefined, "ceramic"], ...cup(s * 0.18, 0.488, s * 0.1, s > 0 ? 0x2aa99c : 0xd8468c, s, 1.15)]),
  // a flower between them
  ["ball", CREAM, [0.05, 0.53, -0.2], [0.1, 0.12, 0.1], undefined, undefined, "ceramic"],
  ["tube", 0x2f8a5a, [0.05, 0.63, -0.2], [0.025, 0.14, 0.025]],
  ...around(5, (a) => ["ball", 0xff9ac0, [0.05 + Math.sin(a) * 0.045, 0.72 + Math.cos(a) * 0.045, -0.195], [0.06, 0.06, 0.03]]), ["ball", 0xffd166, [0.05, 0.72, -0.18], [0.045, 0.045, 0.035]],
];

const LONG_TABLE: Part[] = [
  ["box", WOOD, [0, 0.44, 0], [1.7, 0.07, 0.8], undefined, undefined, "ceramic"],
  ["box", BRASS, [0, 0.41, 0], [1.66, 0.03, 0.76], undefined, undefined, "metal"],
  ["box", 0xb8347a, [0, 0.478, 0], [0.5, 0.012, 0.815], undefined, undefined, "cloth"],
  ...pair((s) => ["box", 0xb8347a, [0, 0.4, s * 0.403], [0.5, 0.16, 0.012], undefined, undefined, "cloth"]),
  ...pair((s) => ["box", 0xffd166, [0, 0.345, s * 0.405], [0.5, 0.02, 0.014], undefined, undefined, "cloth"]),
  ...both((s) => [["box", IRON, [s * 0.62, 0.21, 0], [0.1, 0.38, 0.12], undefined, undefined, "metal"], ["box", IRON, [s * 0.62, 0.035, 0], [0.12, 0.07, 0.66], undefined, undefined, "metal"]]),
  // the cake on its stand
  ["tube", CREAM, [0, 0.52, 0], [0.14, 0.09, 0.14], undefined, undefined, "ceramic"], ["tube", CREAM, [0, 0.575, 0], [0.48, 0.03, 0.48], undefined, undefined, "ceramic"],
  ["tube", 0x6e3a2c, [0, 0.66, 0], [0.36, 0.15, 0.36]], ["tube", 0xff9ac0, [0, 0.745, 0], [0.385, 0.05, 0.385], undefined, undefined, "ceramic"], ["tube", CREAM, [0, 0.66, 0], [0.37, 0.025, 0.37]],
  ...around(4, (a) => ["ball", CREAM, [Math.sin(a) * 0.13, 0.785, Math.cos(a) * 0.13], [0.07, 0.06, 0.07]]), ["ball", 0xe8402c, [0, 0.8, 0], [0.09, 0.09, 0.09], undefined, undefined, "ceramic"],
  // a plate and a cup at each end
  ...both((s): Part[] => [["tube", CREAM, [s * 0.55, 0.482, s * 0.14], [0.3, 0.016, 0.3], undefined, undefined, "ceramic"], ["box", 0x6e3a2c, [s * 0.55, 0.53, s * 0.14], [0.15, 0.08, 0.11], [0, s * 0.5, 0]], ["box", 0xff9ac0, [s * 0.55, 0.578, s * 0.14], [0.155, 0.02, 0.115], [0, s * 0.5, 0], undefined, "ceramic"], ...cup(s * 0.58, 0.474, -s * 0.2, s > 0 ? 0x2aa99c : 0xe0903c, s, 1.2)]),
];

// ---- shelves

const BOOKS = [0xb8347a, 0x2a8a80, 0xd8903c, 0x5a48b8, 0xc84a3a, 0x8a6ad8, 0x3a6ab8];
const BOOKSHELF: Part[] = [
  ["box", 0x33233f, [0, 0.66, -0.36], [0.74, 1.24, 0.04]],
  ...pair((s) => ["box", WOOD, [s * 0.364, 0.66, -0.2], [0.065, 1.3, 0.38], undefined, undefined, "painted"]),
  ...[0.06, 0.46, 0.87, 1.29].map((y, i): Part => ["box", i % 3 ? 0x6a4068 : WOOD, [0, y, -0.2], [i === 3 ? 0.81 : 0.68, i % 3 ? 0.045 : 0.08, i === 3 ? 0.42 : 0.36], undefined, undefined, i % 3 ? undefined : "painted"]),
  ...both((s) => [["box", 0x6a4068, [s * 0.396, 0.67, -0.2], [0.008, 1.06, 0.26]], ["tube", 0xe0a860, [s * 0.4, 0.78, -0.2], [0.2, 0.01, 0.2], [0, 0, -s * Math.PI / 2]], ["tube", 0x6a4068, [s * 0.403, 0.8, -0.17], [0.17, 0.01, 0.17], [0, 0, -s * Math.PI / 2]]]),
  // books, some of them leaning
  ...[[0, -0.29, 6], [1, -0.04, 5], [2, -0.29, 4]].flatMap(([row, from, count]): Part[] => Array.from({ length: count }, (_, i): Part => {
    const n = row * 3 + i, tall = 0.25 + ((n * 5) % 4) * 0.022, lean = i === count - 1 && row !== 1 ? 0.22 : 0;
    return ["box", BOOKS[(n * 3 + row) % 7], [from + i * 0.074 + lean * 0.12, [0.1, 0.483, 0.893][row] + tall / 2, -0.17], [0.064, tall, 0.24], [0, 0, lean]];
  })),
  // rolled star charts, a moon, and a small planet on top
  ...[[-0.24, 0.525], [-0.15, 0.525], [-0.195, 0.6]].map(([x, y]): Part => ["tube", MOON, [x, y, -0.16], [0.085, 0.3, 0.085], FLAT]),
  ...[[-0.24, 0.525], [-0.15, 0.525], [-0.195, 0.6]].map(([x, y]): Part => ["tube", 0x8a5a3a, [x, y, -0.008], [0.045, 0.012, 0.045], FLAT]),
  ["ball", 0xd8d0f0, [0.2, 0.985, -0.16], [0.18, 0.18, 0.18], undefined, undefined, "stone"],
  ["cone", BRASS, [0.02, 1.36, -0.2], [0.2, 0.08, 0.2], undefined, undefined, "metal"], ["ball", 0x6a48d8, [0.02, 1.45, -0.2], [0.17, 0.17, 0.17], undefined, undefined, "ceramic"], ["ring", 0xffc25e, [0.02, 1.45, -0.2], [0.27, 0.16, 0.27], [0.35, 0, 0.3], undefined, "metal"],
];

/** A card on show: cream, with a picture in a planet's color. */
const card = (x: number, y: number, z: number, color: number): Part[] => [["box", CREAM, [x, y, z], [0.21, 0.29, 0.018], [-0.12, 0, 0]], ["box", color, [x, y + 0.035, z + 0.009], [0.165, 0.15, 0.012], [-0.12, 0, 0], undefined, "ceramic"], ["box", 0x8a7aa8, [x, y - 0.09, z + 0.022], [0.14, 0.035, 0.01], [-0.12, 0, 0]]];
const CABINET: Part[] = [
  // the drawers
  ["box", WOOD, [0, 0.2, -0.05], [1.66, 0.32, 0.66], undefined, undefined, "painted"], ["box", INK, [0, 0.03, -0.05], [1.56, 0.06, 0.58]],
  ...grid(3, 0.53).flatMap((x): Part[] => [["box", 0x7a4468, [x, 0.2, 0.285], [0.47, 0.23, 0.024]], ["ball", BRASS, [x, 0.21, 0.31], [0.055, 0.055, 0.05], undefined, undefined, "metal"]]),
  ["box", 0x4a3560, [0, 0.385, -0.05], [1.71, 0.05, 0.71], undefined, undefined, "ceramic"],
  ...pair((s) => ["box", 0x4a2c4c, [s * 0.4, 0.8, -0.368], [0.68, 0.64, 0.02]]),
  // the case above, with two rows of cards
  ["box", 0x241a38, [0, 0.8, -0.34], [1.6, 0.8, 0.05]],
  ...pair((s) => ["box", WOOD, [s * 0.8, 0.8, -0.19], [0.06, 0.8, 0.34]]), ...pair((s) => ["box", BRASS, [s * 0.8, 0.8, -0.01], [0.066, 0.78, 0.025], undefined, undefined, "metal"]),
  ["box", 0x5a4068, [0, 0.79, -0.2], [1.56, 0.035, 0.3]],
  ["box", 0x4a3560, [0, 1.21, -0.18], [1.71, 0.07, 0.43], undefined, undefined, "ceramic"],
  ["box", TEAL, [0, 0.79, -0.04], [1.55, 0.02, 0.02], undefined, 1.4], ["box", TEAL, [0, 1.165, 0.02], [1.6, 0.022, 0.022], undefined, 1.6],
  ...grid(5, 0.29).flatMap((x, i) => card(x, 0.965, -0.2, [0xe8502c, 0x3a8ae8, 0x4ab85c, 0x8a5af0, 0xffc040][i])),
  ...grid(5, 0.29).flatMap((x, i) => card(x, 0.565, -0.16, [0x8a5af0, 0xffc040, 0xe8502c, 0x3a8ae8, 0x4ab85c][i])),
];

const COFFEE_BAR: Part[] = [
  ["box", WOOD, [0, 0.28, -0.03], [1.6, 0.56, 0.62], undefined, undefined, "painted"],
  ...grid(4, 0.39).map((x): Part => ["box", 0x7a4468, [x, 0.28, 0.285], [0.32, 0.4, 0.024]]),
  ...pair((s) => ["box", 0x7a4468, [s * 0.39, 0.28, -0.343], [0.7, 0.4, 0.02]]),
  ["box", 0x4a3560, [0, 0.59, -0.02], [1.71, 0.07, 0.76], undefined, undefined, "ceramic"],
  ["box", LAMP, [0, 0.535, 0.335], [1.64, 0.024, 0.024], undefined, 1.6],
  // the machine: a red body, its head over the tray, and a spout with a cup below
  ["box", 0xb8283a, [-0.26, 0.655, -0.02], [0.72, 0.07, 0.5], undefined, undefined, "ceramic"],
  ["box", INK, [-0.26, 0.695, 0.11], [0.6, 0.014, 0.2]],
  ["box", CHROME, [-0.26, 0.84, -0.15], [0.62, 0.32, 0.22], undefined, undefined, "metal"],
  ["box", 0xb8283a, [-0.26, 1.04, -0.06], [0.72, 0.2, 0.42], undefined, undefined, "ceramic"],
  ...pair((s) => ["ball", s > 0 ? TEAL : PINK, [-0.26 + s * 0.22, 1.05, 0.152], [0.07, 0.07, 0.03], undefined, 1.2]),
  ["tube", CREAM, [-0.26, 1.05, 0.152], [0.14, 0.024, 0.14], FLAT], ["ring", BRASS, [-0.26, 1.05, 0.165], [0.14, 0.18, 0.14], FLAT, undefined, "metal"],
  ...pair((s) => ["tube", 0x7a6fa0, [-0.26 + s * 0.15, 0.91, 0.08], [0.12, 0.07, 0.12], undefined, undefined, "metal"]), ...pair((s) => ["tube", INK, [-0.26 + s * 0.15, 0.9, 0.17], [0.04, 0.14, 0.04], FLAT]),
  ...cup(-0.41, 0.7, 0.1, CREAM, -1, 0.95),
  ...grid(3, 0.18).flatMap((x, i): Part[] => [["tube", i % 2 ? 0xff9ac0 : CREAM, [-0.26 + x, 1.18, -0.06], [0.12, 0.09, 0.12], undefined, undefined, "ceramic"]]),
  // a jar of beans, and two cups that wait
  ["tube", 0x6b3a1c, [0.3, 0.74, -0.14], [0.2, 0.22, 0.2]], ["tube", BRASS, [0.3, 0.87, -0.14], [0.21, 0.04, 0.21], undefined, undefined, "metal"], ["ball", BRASS, [0.3, 0.905, -0.14], [0.05, 0.05, 0.05], undefined, undefined, "metal"],
  ...cup(0.42, 0.625, 0.16, 0x2aa99c, 1, 1.15), ...cup(0.66, 0.625, 0.02, 0xd8468c, 1, 1.15),
];

// ---- plants

const FERN: Part[] = [
  ...[[0.36, 0.1, 0.2], [0.48, 0.3, 0.22]].map(([w, y, h]): Part => ["tube", VELVET, [0, y, 0], [w, h, w], undefined, undefined, "ceramic"]), ["ring", BRASS, [0, 0.195, 0], [0.42, 0.34, 0.42], undefined, undefined, "metal"],
  ["tube", 0x2a1a24, [0, 0.41, 0], [0.4, 0.01, 0.4]],
  ...Array.from({ length: 9 }, (_, i) => i).flatMap((i): Part[] => {
    const a = i * 2.4, tall = 0.5 + ((i * 7) % 5) * 0.08, out = 0.1 + ((i * 5) % 4) * 0.045, fall = 0.14 + out * 1.7, at = (t: number): [number, number, number] => [Math.sin(a) * out * (t * 1.7 - 0.12 * t * t), 0.36 + tall * (t * 1.15 - fall * t * t), Math.cos(a) * out * (t * 1.7 - 0.12 * t * t)];
    return [...strand(i % 3 ? 0x2f8a5a : 0x5fb84a, [at(0), at(0.35), at(0.7), at(1)], 0.13, 0.055, "cloth").map(([shape, color, place, [w, h], ...more]): Part => [shape, color, place, [w, h, 0.04], ...more]), ...(i % 2 ? [["ball", i % 4 === 1 ? 0xff7ad8 : 0xb4ff6a, at(1.02), [0.055, 0.055, 0.055], undefined, 1.6] as Part] : [])];
  }),
];

/** A mushroom whose cap lights up from below, with spots. */
const mushroom = (x: number, z: number, tall: number, wide: number, color: number, light: number, lean: number, spots: number): Part[] => {
  const top: [number, number, number] = [x + lean * tall, tall, z];
  return [
    ...strand(0xd8c8e8, [[x, 0.14, z], [x + lean * tall * 0.3, tall * 0.55, z], top], wide * 0.26, wide * 0.18, "metal").map((p): Part => [p[0], p[1], p[2], p[3], p[4]]),
    ["ball", color, [top[0], tall, z], [wide, wide * 0.62, wide], [0, 0, -lean], undefined, "ceramic"],
    ["ring", light, [top[0], tall - wide * 0.05, z], [wide * 0.99, 0.28, wide * 0.99], [0, 0, -lean], 1.6],
    ...around(spots, (a, i): Part => { const up = i % 2 ? 0.62 : 1.0, s = Math.sin(up), c = Math.cos(up); return ["ball", light, [top[0] + Math.sin(a + 0.4) * s * wide * 0.49, tall + c * wide * 0.3, z + Math.cos(a + 0.4) * s * wide * 0.49], [wide * 0.17, wide * 0.09, wide * 0.17], [Math.cos(a + 0.4) * up * 0.7, 0, -Math.sin(a + 0.4) * up * 0.7], 1.2]; }),
  ];
};
const MUSHROOMS: Part[] = [
  ["tube", 0x33243f, [0, 0.07, 0], [0.76, 0.14, 0.76], undefined, undefined, "stone"], ["ball", 0x2c6a4a, [0, 0.13, 0], [0.7, 0.12, 0.7], undefined, undefined, "cloth"],
  ...mushroom(-0.08, -0.12, 0.72, 0.44, 0x7a3ac0, 0xd49aff, 0.03, 5), ...mushroom(0.185, 0.08, 0.44, 0.32, 0xb8347a, 0xff8ad0, 0.1, 3), ...mushroom(-0.19, 0.18, 0.3, 0.24, 0x2a7a9a, 0x6af0ff, -0.12, 3),
];

const LEAVES = 0x8a4ad8;
const MOON_TREE: Part[] = [
  // a low bowl on feet
  ["box", 0x2a5a78, [0, 0.12, 0], [0.7, 0.15, 0.5], undefined, undefined, "ceramic"], ["box", BRASS, [0, 0.09, 0], [0.73, 0.03, 0.53], undefined, undefined, "metal"], ["box", 0x2a1a24, [0, 0.19, 0], [0.62, 0.02, 0.42]],
  ...pair((s) => ["box", BRASS, [s * 0.24, 0.025, 0], [0.1, 0.05, 0.4], undefined, undefined, "metal"]), ["ball", 0x2c6a4a, [0, 0.2, 0], [0.6, 0.1, 0.4], undefined, undefined, "cloth"],
  // an old trunk that turned towards the light
  ...strand(0xb8a4c8, [[0.1, 0.2, 0], [0.13, 0.38, 0.01], [0, 0.54, 0], [-0.06, 0.7, -0.02], [0.03, 0.88, -0.02]], 0.15, 0.07, "metal").map((p): Part => [p[0], p[1], p[2], p[3], p[4]]),
  ...strand(0xb8a4c8, [[0.02, 0.52, 0], [0.24, 0.62, 0.04]], 0.07, 0.05, "metal").map((p): Part => [p[0], p[1], p[2], p[3], p[4]]),
  ...strand(0xb8a4c8, [[-0.04, 0.64, 0], [-0.24, 0.74, 0.04]], 0.06, 0.05, "metal").map((p): Part => [p[0], p[1], p[2], p[3], p[4]]),
  ...([[0.02, 1.0, -0.03, 0.46, 0], [0.24, 0.7, 0.05, 0.33, 1], [-0.23, 0.82, 0.04, 0.35, 1], [0.14, 0.86, -0.16, 0.32, 2], [-0.1, 0.9, 0.14, 0.3, 2]] as const).map(([x, y, z, w, i]): Part => ["ball", [LEAVES, 0x6e3ab8, 0xa85ae0][i], [x, y, z], [w, w * 0.56, w], undefined, undefined, "cloth"]),
  // the moon it's named after
  ...crescent(0xffe0b0, 0.02, 1.25, -0.03, 0.27, 8, 0.05, 1.4),
];

// ---- rugs: at most 5 layers, each 0.004 above the one below

const LAYER = 0.004;
const mat = (layer: number, color: number, wide: number, deep: number): Part => ["box", color, [0, (layer * LAYER) / 2, 0], [wide, layer * LAYER, deep], undefined, undefined, "cloth"];
const patch = (layer: number, color: number, x: number, z: number, wide: number): Part => ["tube", color, [x, (layer - 0.5) * LAYER, z], [wide, LAYER, wide], undefined, undefined, "cloth"];
const fringe = (x: number, count: number, apart: number, color: number): Part[] => both((s) => grid(count, apart).map((z): Part => ["box", color, [s * x, LAYER / 2, z], [0.06, LAYER, 0.03]]));
/** A crescent in the weave: a moon, and on it a patch in the color of the ground, moved to the side by `phase` halves of the moon. */
const woven = (x: number, z: number, size: number, moon: number, ground: number, phase: number): Part[] => [patch(4, moon, x, z, size), patch(5, ground, x + (phase * size) / 2, z, size * 0.84)];
const RUNNER: Part[] = [
  mat(1, 0x8a2f6a, 2.58, 0.84), mat(2, 0xc88a50, 2.48, 0.74), mat(3, 0x6a2058, 2.42, 0.68), ...fringe(1.32, 10, 0.086, 0xc88a50), patch(4, 0xf0b868, 0, 0, 0.4),
  ...both((s) => [...woven(s * 0.5, 0, 0.34, 0xe8a860, 0x6a2058, -s * 0.9), ...woven(s * 0.98, 0, 0.34, 0xe8a860, 0x6a2058, -s * 0.5)]),
];
const ROUND_RUG: Part[] = [
  patch(1, 0x2a8a88, 0, 0, 1.8), patch(2, 0xc88a50, 0, 0, 1.62), patch(3, 0x1c4a68, 0, 0, 1.56),
  ...woven(-0.34, 0.1, 0.62, 0xe8b070, 0x1c4a68, 0.4), patch(4, 0xb8a4e0, 0.38, -0.12, 0.5),
  ...[[0.5, -0.2, 0.1], [0.3, -0.02, 0.13], [0.44, 0.02, 0.07]].map(([x, z, w]) => patch(5, 0x8a78c0, x, z, w)),
  ...[[0.1, 0.5], [-0.05, -0.55], [0.5, 0.4], [-0.55, -0.4]].map(([x, z], i) => patch(4, 0xe8b070, x, z, 0.07 - (i % 2) * 0.02)),
];
const STAR_RUG: Part[] = [
  mat(1, 0x3a2c88, 2.6, 1.8), mat(2, 0xc88a50, 2.46, 1.66), mat(3, 0x2a2064, 2.4, 1.6), ...fringe(1.32, 16, 0.112, 0xc88a50), patch(4, 0x4a38a8, 0, 0, 1.44),
  ...star(0xe8a860, 0, 4.5 * LAYER, 0, 1.4, true, LAYER), ...both((s) => [-1, 1].flatMap((t) => woven(s * 0.98, t * 0.56, 0.22, 0xb8a4e0, 0x2a2064, -s * 0.5))),
];

// ---- lamps

const FLOOR_LAMP: Part[] = [
  ["tube", IRON, [0, 0.02, 0], [0.42, 0.04, 0.42], undefined, undefined, "metal"], ["cone", BRASS, [0, 0.07, 0], [0.24, 0.08, 0.24], undefined, undefined, "metal"],
  ["tube", BRASS, [0, 0.52, 0], [0.045, 0.94, 0.045], undefined, undefined, "metal"], ["ball", BRASS, [0, 0.5, 0], [0.09, 0.09, 0.09], undefined, undefined, "metal"],
  ["tube", 0x9a7058, [0, 1.09, 0], [0.5, 0.3, 0.5], undefined, undefined, "cloth"], ...pair((s) => ["ring", BRASS, [0, 1.09 + s * 0.15, 0], [0.5, 0.3, 0.5], undefined, undefined, "metal"]),
  ["tube", 0x5a4038, [0, 1.243, 0], [0.46, 0.01, 0.46]], ["ball", BRASS, [0, 1.27, 0], [0.08, 0.07, 0.08], undefined, undefined, "metal"],
  // its string, with a small moon
  ["tube", BRASS, [0.17, 0.85, 0.12], [0.016, 0.2, 0.016], undefined, undefined, "metal"], ["ball", MOON, [0.17, 0.74, 0.12], [0.07, 0.07, 0.07], undefined, undefined, "ceramic"],
];

/** Where the moon's dark spots are, and how wide. */
const SPOTS: [direction: [number, number, number], wide: number][] = [
  // dark seas that run into each other, and single craters
  [[-0.35, 0.55, 0.76], 0.22], [[-0.05, 0.42, 0.9], 0.17], [[-0.55, 0.25, 0.8], 0.14], [[0.55, 0.1, 0.8], 0.09], [[0.35, 0.8, 0.5], 0.1], [[0.88, 0.45, 0.15], 0.2], [[0.9, 0.2, -0.2], 0.14],
  [[0.25, 0.55, -0.8], 0.22], [[-0.05, 0.4, -0.9], 0.16], [[-0.5, 0.75, -0.4], 0.1], [[-0.9, 0.3, 0.05], 0.17], [[-0.55, 0.1, -0.8], 0.09],
];
const moonBall = (y: number, size: number, light?: [moon: number, spot: number]): Part[] => [
  ["ball", light ? 0xffe2ac : 0xb8a8c4, [0, y, 0], [size, size, size], undefined, light?.[0], light ? undefined : "stone"],
  ...SPOTS.map(([[a, b, c], wide]): Part => { const long = Math.hypot(a, b, c), out = (size * 0.488) / long; return ["ball", light ? 0xffc886 : 0x9586b0, [a * out, y + b * out, c * out], [wide, wide, 0.025], [Math.atan2(-b, c), Math.asin(a / long), 0], light?.[1], light ? undefined : "stone"]; }),
];
const MOON_LAMP: Part[] = [
  ["tube", IRON, [0, 0.03, 0], [0.5, 0.06, 0.5], undefined, undefined, "metal"], ["ring", BRASS, [0, 0.06, 0], [0.46, 0.3, 0.46], undefined, undefined, "metal"],
  ["cone", IRON, [0, 0.12, 0], [0.26, 0.14, 0.26], undefined, undefined, "metal"], ["ring", BRASS, [0, 0.2, 0], [0.24, 0.5, 0.24], undefined, undefined, "metal"],
  ...moonBall(0.49, 0.6),
];

/** The neon mug's tubes: dark glass on the sign, and light in `LAMP_LIGHTS`. */
const TUBES: [color: number, x: number, y: number, w: number, h: number, turn: number][] = [
  [LAMP, -0.27, 0.68, 0, 0.42, 0.1], [LAMP, 0.17, 0.68, 0, 0.42, -0.1], [LAMP, -0.05, 0.47, 0, 0.4, Math.PI / 2], [LAMP, -0.05, 0.89, 0, 0.52, Math.PI / 2],
  [LAMP, 0.26, 0.79, 0, 0.18, Math.PI / 2 - 0.15], [LAMP, 0.345, 0.69, 0, 0.18, 0], [LAMP, 0.25, 0.58, 0, 0.19, Math.PI / 2 + 0.25],
  [PINK, -0.19, 1.01, 0, 0.12, 0.45], [PINK, -0.19, 1.1, 0, 0.12, -0.45], [PINK, 0.09, 1.01, 0, 0.12, 0.45], [PINK, 0.09, 1.1, 0, 0.12, -0.45],
];
const neon = (light: boolean): Part[] => TUBES.map(([color, x, y, , h, turn]): Part => ["tube", light ? color : 0x5a4c78, [x, y, 0.065], [light ? 0.042 : 0.034, h, light ? 0.042 : 0.034], [0, 0, turn], light ? 1.8 : undefined, light ? undefined : "ceramic"]);
const NEON_SIGN: Part[] = [
  ["box", 0x241a38, [0, 0.76, 0], [1.5, 0.94, 0.07], undefined, undefined, "ceramic"],
  ...pair((s) => ["box", BRASS, [s * 0.76, 0.76, 0], [0.05, 1.0, 0.1], undefined, undefined, "metal"]), ...pair((s) => ["box", BRASS, [0, 0.76 + s * 0.485, 0], [1.57, 0.05, 0.1], undefined, undefined, "metal"]),
  ...both((s) => [["box", IRON, [s * 0.55, 0.16, 0], [0.08, 0.28, 0.08], undefined, undefined, "metal"], ["box", IRON, [s * 0.55, 0.03, 0], [0.12, 0.06, 0.6], undefined, undefined, "metal"]]),
  // its cable and box at the back
  ["box", IRON, [0, 0.62, -0.07], [0.34, 0.2, 0.08], undefined, undefined, "metal"], ...pair((s) => ["tube", INK, [s * 0.3, 0.62, -0.05], [0.03, 0.3, 0.03], [0, 0, Math.PI / 2]]),
  ...neon(false),
];

/** A small jelly from Vitrix: a bell and three arms. */
const jelly = (x: number, y: number, z: number, size: number, color: number, light?: number): Part[] => [
  ["ball", color, [x, y, z], [0.2 * size, 0.2 * size, 0.2 * size], undefined, light, light ? undefined : "jelly"],
  // as deep as this, so they show on both sides of the water
  ...grid(3, 0.055 * size).map((dx, i): Part => ["box", color, [x + dx, y - (0.16 + (i % 2) * 0.03) * size, z], [0.022, 0.22 * size, 0.075], [0, 0, [-0.12, 0.1, 0.24][i]], light && light * 0.7, light ? undefined : "jelly"]),
];
const JELLIES: [x: number, y: number, z: number, size: number, color: number][] = [[-0.4, 0.84, 0, 1.2, 0x5ff0ff], [0.07, 0.76, 0, 0.9, 0xff7ad8], [0.46, 0.86, 0, 1.05, 0xa88aff]];
const AQUARIUM: Part[] = [
  ["box", WOOD, [0, 0.2, 0], [1.6, 0.34, 0.6], undefined, undefined, "painted"], ["box", INK, [0, 0.025, 0], [1.5, 0.05, 0.52]],
  ...both((t) => grid(3, 0.51).map((x): Part => ["box", 0x7a4468, [x, 0.21, t * 0.305], [0.44, 0.22, 0.02]])),
  ["box", BRASS, [0, 0.4, 0], [1.7, 0.06, 0.7], undefined, undefined, "metal"], ...pair((s) => ["box", BRASS, [0, 1.21, s * 0.32], [1.7, 0.06, 0.06], undefined, undefined, "metal"]), ...pair((s) => ["box", BRASS, [s * 0.82, 1.21, 0], [0.06, 0.06, 0.6], undefined, undefined, "metal"]),
  ["box", 0x2a6a94, [0, 1.19, 0], [1.6, 0.03, 0.6], undefined, undefined, "ceramic"],
  ...both((s) => pair((t) => ["tube", BRASS, [s * 0.81, 0.8, t * 0.31], [0.05, 0.78, 0.05], undefined, undefined, "metal"])),
  // sand, stones and weed on both sides of the water, which is a pane through the middle, so it's an aquarium from behind too
  ["box", 0x1f5a8c, [0, 0.81, 0], [1.58, 0.76, 0.03], undefined, undefined, "ceramic"],
  ["box", 0xb89a88, [0, 0.45, 0], [1.6, 0.06, 0.6]], ["ball", 0x6a5a88, [0.28, 0.49, 0.12], [0.24, 0.16, 0.2], undefined, undefined, "stone"], ["ball", 0x584a78, [0.42, 0.48, 0.17], [0.14, 0.1, 0.12], undefined, undefined, "stone"],
  ...[[-0.68, 0.36], [-0.58, 0.24], [0.7, 0.32], [-0.14, 0.2], [0.6, 0.34], [-0.5, 0.26]].map(([x, tall], i): Part => ["ball", i % 2 ? 0x3aa86a : 0x2a8a6a, [x, 0.46 + tall / 2, i > 3 ? -0.12 : 0.08 + (i % 2) * 0.1], [0.08, tall, 0.04], [0, 0, i % 2 ? 0.15 : -0.1], undefined, "cloth"]),
  ...JELLIES.flatMap(([x, y, z, size, color]) => jelly(x, y, z, size, color)),
];

// ---- what belongs to the house

/** The lift: a tube of dark glass with a doorway to the front, and a moon with an arrow up and one down above it. */
const LIFT: Part[] = [
  ["tube", IRON, [0, 0.03, 0], [1.3, 0.06, 0.9], undefined, undefined, "metal"],
  ["tube", 0x2c2358, [0, 0.85, -0.03], [1.16, 1.6, 0.78], undefined, undefined, "ceramic"],
  ...[0.1, 1.62].map((y): Part => ["tube", BRASS, [0, y, -0.03], [1.22, 0.08, 0.84], undefined, undefined, "metal"]),
  ["ball", 0x3a2c6a, [0, 1.64, -0.03], [1.1, 0.4, 0.74], undefined, undefined, "ceramic"],
  // ribs of brass down the back
  ...[1.9, 2.5, Math.PI, 3.78, 4.38].map((a): Part => ["tube", BRASS, [Math.sin(a) * 0.58, 0.85, Math.cos(a) * 0.39 - 0.03], [0.04, 1.5, 0.04], undefined, undefined, "metal"]),
  // the doorway: brass around two doors that slide apart, a half moon on each, and arrows above them
  ["box", BRASS, [0, 0.8, 0.31], [1.0, 1.5, 0.12], undefined, undefined, "metal"],
  ...pair((s) => ["box", 0x1d1636, [s * 0.202, 0.69, 0.36], [0.39, 1.22, 0.06], undefined, undefined, "ceramic"]),
  ...pair((s) => ["box", 0x3d2f6e, [s * 0.202, 0.33, 0.394], [0.27, 0.36, 0.014], undefined, undefined, "ceramic"]),
  ["tube", 0xb49ae8, [0, 0.9, 0.391], [0.46, 0.01, 0.46], FLAT], ...[[-0.1, 0.98, 0.1], [0.09, 0.86, 0.13], [-0.06, 0.8, 0.07]].map(([x, y, w]): Part => ["tube", 0x8a72c4, [x, y, 0.396], [w, 0.01, w], FLAT]), ["box", INK, [0, 0.69, 0.4], [0.02, 1.22, 0.014]],
  ...pair((s) => ["box", TEAL, [s * 0.47, 0.72, 0.385], [0.035, 1.32, 0.035], undefined, 1.7]), ["box", TEAL, [0, 1.36, 0.385], [0.97, 0.035, 0.035], undefined, 1.7],
  ["box", 0x1d1636, [0, 1.465, 0.36], [0.86, 0.13, 0.04], undefined, undefined, "ceramic"], ...pair((s) => ["cone", LAMP, [s * 0.31, 1.465, 0.385], [0.13, 0.085, 0.024], [0, 0, s > 0 ? Math.PI : 0], 1.7]),
  // the sign
  ["tube", DARK, [0, 1.81, 0.37], [0.5, 0.06, 0.5], FLAT, undefined, "ceramic"], ["ring", LAMP, [0, 1.81, 0.4], [0.5, 0.36, 0.5], FLAT, 1.8],
  ...crescent(0xffe0b0, 0.015, 1.81, 0.405, 0.36, 8, 0.04, 1.4),
  // the button beside the door
  ["tube", BRASS, [0.56, 0.72, 0.2], [0.09, 0.05, 0.09], [Math.PI / 2, 0, -0.6], undefined, "metal"], ["ball", PINK, [0.575, 0.72, 0.222], [0.06, 0.06, 0.04], undefined, 1.6],
];

/** The store's counter: the café's register, and a small sofa under its own light that says what's sold here. */
const COUNTER: Part[] = [
  ["box", WOOD, [0, 0.33, 0], [2.4, 0.66, 0.56], undefined, undefined, "painted"], ["box", INK, [0, 0.03, 0], [2.44, 0.06, 0.6]], ...grid(5, 0.47).map((x): Part => ["box", 0x4a3a78, [x, 0.35, -0.283], [0.38, 0.46, 0.02]]),
  ...grid(5, 0.47).map((x): Part => ["box", 0x4a3a78, [x, 0.35, 0.285], [0.38, 0.46, 0.024]]), ...grid(5, 0.47).map((x): Part => ["ball", BRASS, [x, 0.35, 0.3], [0.06, 0.06, 0.03], undefined, undefined, "metal"]),
  ["box", 0x4a3560, [0, 0.69, 0], [2.6, 0.08, 0.7], undefined, undefined, "ceramic"], ["box", PINK, [0, 0.62, 0.32], [2.52, 0.03, 0.03], undefined, 1.6],
  // the register
  ["box", ENAMEL, [0.78, 0.84, 0.04], [0.42, 0.2, 0.34], undefined, undefined, "ceramic"], ["box", INK, [0.78, 1.03, -0.04], [0.36, 0.22, 0.07], [-0.3, 0, 0]], ["box", LAMP, [0.78, 1.035, 0.0], [0.28, 0.13, 0.02], [-0.3, 0, 0], 1.2],
  ...Array.from({ length: 6 }, (_, i): Part => ["ball", i ? 0xe8d8f0 : PINK, [0.66 + (i % 3) * 0.12, 0.943, 0.1 + (i > 2 ? 0.065 : 0)], [0.07, 0.03, 0.05], undefined, undefined, "ceramic"]),
  // the sofa on its stand
  ["tube", BRASS, [-0.62, 0.75, 0], [0.74, 0.04, 0.56], undefined, undefined, "metal"], ["ring", LAMP, [-0.62, 0.775, 0], [0.7, 0.16, 0.52], undefined, 1.6],
  ["box", 0x8a2f6a, [-0.62, 0.85, 0.02], [0.5, 0.1, 0.28], undefined, undefined, "cloth"], ...pair((s) => ["box", 0xc84a90, [-0.62 + s * 0.1, 0.91, 0.04], [0.2, 0.07, 0.24], undefined, undefined, "cloth"]),
  ["box", 0xa83a7c, [-0.62, 0.98, -0.11], [0.5, 0.26, 0.1], undefined, undefined, "cloth"], ...pair((s) => ["box", 0xa83a7c, [-0.62 + s * 0.26, 0.92, 0.02], [0.09, 0.16, 0.28], undefined, undefined, "cloth"]),
  // rolls of cloth to choose from
  ...[[0.1, 0x2aa99c], [0.22, 0xe0903c], [0.16, 0x7a5ae0]].map(([x, color], i): Part => ["tube", color, [x + 0.02, i === 2 ? 0.88 : 0.785, 0], [0.11, 0.46, 0.11], FLAT, undefined, "cloth"]),
];

const SET_MODELS: SetModels[] = [LEGENDS, POP, LOFT, CABIN, FROST, MANOR, CASTLE, DIVIDERS, BARRIERS];
const gather = <T>(pick: (set: SetModels) => Record<string, T> | undefined): Record<string, T> => Object.assign({}, ...SET_MODELS.map((set) => pick(set) ?? {}));

/** By the name of their sculpture: `home-` and the id in `FURNITURE`. The game table is the café's `room-table`. */
export const HOME_PROPS: Record<string, Part[]> = {
  ...Object.fromEntries(Object.entries(gather((set) => set.models)).map(([id, parts]) => [`home-${id}`, parts])),
  ...Object.fromEntries(Object.entries(gather((set) => set.leaves)).map(([id, parts]) => [`home-${id}-leaf`, parts])),
  "home-stool": STOOL, "home-chair": CHAIR, "home-donut": DONUT, "home-armchair": ARMCHAIR, "home-bench": BENCH, "home-sofa": SOFA, "home-bed": BED,
  "home-side-table": SIDE_TABLE, "home-cafe-table": CAFE_TABLE, "home-long-table": LONG_TABLE,
  "home-bookshelf": BOOKSHELF, "home-cabinet": CABINET, "home-coffee-bar": COFFEE_BAR,
  "home-fern": FERN, "home-mushrooms": MUSHROOMS, "home-moon-tree": MOON_TREE,
  "home-runner": RUNNER, "home-round-rug": ROUND_RUG, "home-star-rug": STAR_RUG,
  "home-floor-lamp": FLOOR_LAMP, "home-moon-lamp": MOON_LAMP, "home-neon-sign": NEON_SIGN, "home-aquarium": AQUARIUM,
  "home-lift": LIFT, "home-counter": COUNTER,
};

/** What shines on a lamp while it's on, by its id in `FURNITURE`. Not in its sculpture: `build()` draws it on top, and it's switched. */
export const LAMP_LIGHTS: Record<string, Part[]> = {
  ...gather((set) => set.lights),
  "floor-lamp": [["tube", 0xffa850, [0, 1.09, 0], [0.512, 0.27, 0.512], undefined, 1.1], ["tube", LAMP, [0, 1.244, 0], [0.4, 0.014, 0.4], undefined, 1.5], ["tube", LAMP, [0, 0.93, 0], [0.4, 0.014, 0.4], undefined, 1.5]],
  "moon-lamp": moonBall(0.49, 0.61, [1.1, 0.8]),
  "neon-sign": neon(true),
  aquarium: [["box", 0x62d4f0, [0, 1.195, 0], [1.6, 0.03, 0.6], undefined, 0.8], ["box", 0x2a6ab8, [0, 0.81, 0], [1.57, 0.75, 0.036], undefined, 0.45], ...JELLIES.flatMap(([x, y, z, size, color]) => jelly(x, y, z, size * 1.03, color, 1.3))],
};

/** The light a lamp throws on the floor around it. */
export const LAMP_POOLS: Record<string, [color: number, wide: number, alpha: number]> = {
  ...gather((set) => set.pools),
  "floor-lamp": [0xffa850, 3, 0.42], "moon-lamp": [0xffe0b0, 3, 0.36], "neon-sign": [0xff8ab0, 2.8, 0.26], aquarium: [0x46dcec, 3, 0.3],
};
/** A rug rolled up: how thick, its outside and its back. */
export const RUG_ROLLS: Record<string, [thick: number, out: number, back: number]> = {
  ...gather((set) => set.rolls),
  runner: [0.27, 0x8a2f6a, 0xc88a50], "round-rug": [0.24, 0x2a8a88, 0xc88a50], "star-rug": [0.32, 0x3a2c88, 0xc88a50],
};

/** How high a piece is, from its parts. */
export function heightOf(kind: string): number {
  let top = 0;
  for (const [shape, , [, y], [w, h, d], turn] of [...(HOME_PROPS[`home-${kind}`] ?? []), ...(HOME_PROPS[`home-${kind}-leaf`] ?? []), ...(LAMP_LIGHTS[kind] ?? [])]) {
    const [a, , c] = turn ?? [0, 0, 0], up = shape === "ring" || shape === "hoop" ? h * 0.14 : h;
    top = Math.max(top, y + (Math.abs(Math.cos(a) * Math.cos(c)) * up + Math.abs(Math.sin(a)) * d + Math.abs(Math.cos(a) * Math.sin(c)) * w) / 2);
  }
  return top;
}
