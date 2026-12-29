/** Steel Loft: frames of chrome pipe with teal collars, slabs of concrete, dark cushions and glass. */
import { CREAM, FLAT, SIDEWAYS, ball, books, both, box, corners, cushion, fringe, glow, grid, mat, mug, pair, patch, plate, potted, strand, tube, type Part, type SetModels, type V3 } from "./kit.js";

const CHROME = 0xf0f6ff, STEEL = 0x8e9cb4, IRON = 0x50586e, BLACK = 0x343848, LEATHER = 0x4a5066, LEATHER_HI = 0x626c8a;
const CONCRETE = 0xb8aca4, CONCRETE_LO = 0x8e827c, TEAL = 0x20c0b4, TEAL_LO = 0x158a86, GLASS = 0x6cc4d4, GLINT = 0xe4fbff, LINEN = 0xdcd8e4;
const WOOD = 0xc08a5a, LEAF = 0x3aa878, CACTUS = 0x4cb87a, WARM = 0xffc27a;
const BOOKS = [TEAL, LINEN, 0xe0903c, 0x7a68d0, TEAL_LO, 0xd0506a];

const metal = (color: number, at: V3, size: V3, turn?: V3) => box(color, at, size, "metal", turn);
const stone = (color: number, at: V3, size: V3) => box(color, at, size, "stone");
const cloth = (color: number, at: V3, size: V3, turn?: V3) => box(color, at, size, "cloth", turn);
const paint = (color: number, at: V3, size: V3, turn?: V3) => box(color, at, size, "ceramic", turn);

/** A chrome pipe through these points. */
const pipe = (points: V3[], thick = 0.05, color = CHROME): Part[] => strand(color, points, thick, thick, "metal");
/** A straight upright pipe from `low` to `high`. */
const post = (x: number, z: number, low: number, high: number, thick = 0.05, color = CHROME): Part => tube(color, [x, (low + high) / 2, z], [thick, high - low, thick], "metal");
const across = (x: number, y: number, z: number, long: number, thick = 0.045, color = CHROME): Part => tube(color, [x, y, z], [thick, long, thick], "metal", SIDEWAYS);
const along = (x: number, y: number, z: number, long: number, thick = 0.045, color = CHROME): Part => tube(color, [x, y, z], [thick, long, thick], "metal", FLAT);
/** The teal collar on a pipe. */
const collar = (x: number, y: number, z: number, thick = 0.05, turn?: V3): Part => tube(TEAL, [x, y, z], [thick * 1.4, 0.05, thick * 1.4], "ceramic", turn);
/** A loop of pipe standing on the floor in the plane of z and y, from `back` to `front`. */
const loop = (x: number, back: number, front: number, high: number, thick = 0.05): Part[] => pipe([[x, thick / 2, back], [x, thick / 2, front], [x, high, front], [x, high, back], [x, thick / 2, back]], thick);

/** A pane of glass lying with its top at `top`, with a streak of light on it. */
const glass = (x: number, top: number, z: number, w: number, d: number): Part[] => [
  box(TEAL_LO, [x, top - 0.022, z], [w + 0.02, 0.02, d + 0.02], "crystal"),
  box(GLASS, [x, top - 0.01, z], [w, 0.02, d], "crystal"),
  box(GLINT, [x - w * 0.22, top + 0.003, z], [0.05, 0.004, d * 0.7], "crystal", [0, 0.6, 0]),
  box(GLINT, [x - w * 0.22 + 0.1, top + 0.003, z], [0.02, 0.004, d * 0.6], "crystal", [0, 0.6, 0]),
];
/** A panel set into each side and the back of a body `w` wide and `d` deep around `z`. */
const panels = (w: number, d: number, z: number, y: number, h: number): Part[] => [
  ...pair((s) => metal(IRON, [s * (w / 2 + 0.004), y, z], [0.01, h, d - 0.16])),
  metal(IRON, [0, y, z - d / 2 - 0.004], [w - 0.16, h, 0.01]),
];

/** Three slots, the motif of the set, on a front at `z`. */
const slots = (x: number, y: number, z: number, w = 0.18, color = BLACK): Part[] => grid(3, 0.045).map((dy) => box(color, [x, y + dy, z + 0.004], [w, 0.02, 0.01]));
const handle = (x: number, y: number, z: number, long = 0.18, upright = false): Part => upright ? post(x, z + 0.02, y - long / 2, y + long / 2, 0.03) : across(x, y, z + 0.02, long, 0.03);

/** A small cup with a handle. */
const cup = (x: number, y: number, z: number, color = TEAL): Part[] => [mug(color, x, y, z, 0.09), tube(0x3a1c14, [x, y + 0.1, z], [0.07, 0.008, 0.07]), box(color, [x + 0.055, y + 0.05, z], [0.03, 0.05, 0.02], "ceramic")];
const stack = (x: number, y: number, z: number, count = 3): Part[] => Array.from({ length: count }, (_, i) => box(BOOKS[i % BOOKS.length], [x + (i % 2) * 0.01, y + 0.018 + i * 0.036, z], [0.22 - i * 0.02, 0.034, 0.16 - i * 0.01], "painted", [0, i * 0.2, 0]));

// ---- bedroom

const BED: Part[] = [
  // the frame of pipes
  ...corners(0.8, 0.8, (x, z) => post(x, z, 0, z < 0 ? 0.92 : 0.3)),
  ...pair((s) => along(s * 0.8, 0.16, 0, 1.6)),
  across(0, 0.28, 0.8, 1.6), across(0, 0.16, -0.8, 1.6),
  ...pair((s) => collar(s * 0.8, 0.28, 0.8)),
  // the headboard: a rail, uprights and a dark pad
  across(0, 0.9, -0.8, 1.6, 0.05),
  ...grid(5, 0.27).map((x) => post(x, -0.8, 0.16, 0.9, 0.035)),
  cloth(LEATHER, [0, 0.6, -0.75], [1.4, 0.34, 0.08]),
  cloth(TEAL, [0, 0.6, -0.705], [1.4, 0.04, 0.012]),
  ...pair((s) => collar(s * 0.8, 0.82, -0.8)),
  // mattress and blanket
  metal(IRON, [0, 0.17, 0], [1.56, 0.05, 1.5]),
  cushion(LINEN, 0, 0.38, 0, 1.5, 0.19, 1.48),
  cushion(BLACK, 0, 0.4, 0.22, 1.54, 0.2, 1.06),
  cloth(TEAL, [0, 0.3, 0.6], [1.55, 0.21, 0.16]),
  cloth(LEATHER_HI, [0, 0.395, -0.26], [1.55, 0.05, 0.16]),
  ...pair((s) => cloth(LINEN, [s * 0.38, 0.44, -0.54], [0.6, 0.14, 0.3], [0.2, 0, 0])),
  cloth(TEAL, [0.05, 0.45, -0.36], [0.3, 0.16, 0.12], [-0.3, 0.15, 0.1]),
];

const NIGHTSTAND: Part[] = [
  // a crate of slats in a steel frame
  ...corners(0.3, 0.28, (x, z) => post(x, z, 0, 0.4, 0.045)),
  metal(IRON, [0, 0.08, 0], [0.6, 0.04, 0.56]),
  metal(BLACK, [0, 0.24, 0], [0.54, 0.28, 0.5]),
  ...both((s) => [0.15, 0.24, 0.33].map((y) => box(WOOD, [s * 0.285, y, 0], [0.03, 0.07, 0.5]))),
  ...[0.15, 0.24, 0.33].map((y) => box(WOOD, [0, y, -0.265], [0.52, 0.07, 0.03])),
  paint(TEAL, [0, 0.24, 0.265], [0.5, 0.26, 0.03]),
  handle(0, 0.28, 0.28, 0.16),
  stone(CONCRETE, [0, 0.42, 0], [0.7, 0.05, 0.66]),
  // a clock and a book
  ...stack(-0.14, 0.445, 0.06, 2),
  paint(BLACK, [0.16, 0.52, -0.06], [0.2, 0.15, 0.1]),
  glow("box", TEAL, [0.16, 0.53, -0.008], [0.14, 0.07, 0.01], 0.9),
  metal(CHROME, [0.16, 0.6, -0.06], [0.08, 0.02, 0.05]),
];

const WARDROBE: Part[] = [
  metal(IRON, [0, 0.04, -0.04], [1.5, 0.08, 0.6]),
  metal(STEEL, [0, 0.74, -0.04], [1.6, 1.32, 0.68]),
  ...panels(1.6, 0.68, -0.04, 0.74, 1.1),
  ...pair((s) => post(s * 0.82, 0.31, 0, 1.42, 0.045)),
  ...pair((s) => collar(s * 0.82, 1.3, 0.31, 0.045)),
  ...both((s) => [
    metal(0xc4d0e4, [s * 0.39, 0.74, 0.31], [0.74, 1.24, 0.03]),
    metal(STEEL, [s * 0.39, 0.72, 0.328], [0.5, 0.36, 0.008]),
    ...slots(s * 0.39, 1.2, 0.325, 0.3),
    ...slots(s * 0.39, 0.3, 0.325, 0.3),
    post(s * 0.08, 0.35, 0.62, 0.88, 0.035, IRON),
    paint(TEAL, [s * 0.39, 1.0, 0.33], [0.18, 0.08, 0.012]),
    ...[0.4, 1.1].map((y) => post(s * 0.77, 0.32, y - 0.05, y + 0.05, 0.04, IRON)),
  ]),
  metal(IRON, [0, 0.74, 0.315], [0.02, 1.26, 0.03]),
  stone(CONCRETE, [0, 1.42, -0.04], [1.66, 0.05, 0.72]),
  // a box on top
  paint(TEAL_LO, [-0.4, 1.52, -0.06], [0.5, 0.15, 0.4]),
  paint(TEAL, [-0.4, 1.6, -0.06], [0.53, 0.03, 0.43]),
];

const DRESSER: Part[] = [
  ...corners(0.76, 0.3, (x, z) => post(x, z - 0.02, 0, 0.6)),
  metal(IRON, [0, 0.1, -0.02], [1.52, 0.04, 0.6]),
  metal(STEEL, [0, 0.36, -0.02], [1.48, 0.46, 0.58]),
  metal(IRON, [0, 0.36, -0.314], [1.3, 0.32, 0.01]),
  ...both((s) => [0.24, 0.46].flatMap((y, i) => [
    i ? paint(TEAL, [s * 0.36, y, 0.28], [0.66, 0.19, 0.03]) : metal(CHROME, [s * 0.36, y, 0.28], [0.66, 0.19, 0.03]),
    handle(s * 0.36, y, 0.295, 0.24),
  ])),
  stone(CONCRETE, [0, 0.63, -0.02], [1.66, 0.07, 0.7]),
  // a mirror in a pipe frame, a vase and a little plant
  ...pipe([[-0.62, 0.66, -0.28], [-0.62, 1.2, -0.28], [-0.08, 1.2, -0.28], [-0.08, 0.66, -0.28]], 0.04),
  box(GLASS, [-0.35, 0.93, -0.28], [0.5, 0.5, 0.02], "crystal"),
  box(GLINT, [-0.42, 0.98, -0.268], [0.04, 0.3, 0.006], "crystal", [0, 0, -0.5]),
  metal(IRON, [-0.35, 0.93, -0.295], [0.5, 0.5, 0.01]),
  ...pair((s) => collar(s * 0.76, 0.07, 0.28)),
  ...potted(CONCRETE_LO, LEAF, 0.5, 0.665, -0.1, 1.1),
  tube(TEAL, [0.15, 0.75, 0.05], [0.1, 0.17, 0.1], "ceramic"),
  tube(BLACK, [0.15, 0.86, 0.05], [0.05, 0.06, 0.05], "ceramic"),
];

const DESK: Part[] = [
  ...both((s) => loop(s * 0.76, -0.32, 0.32, 0.42)),
  across(0, 0.42, -0.32, 1.52), across(0, 0.42, 0.32, 1.52),
  ...pair((s) => collar(s * 0.76, 0.3, 0.32)),
  ...glass(0, 0.47, 0, 1.62, 0.72),
  // a drawer under one side
  metal(STEEL, [0.46, 0.33, 0], [0.5, 0.12, 0.56]),
  handle(0.46, 0.33, 0.28, 0.16),
  // cables underneath
  ...strand(BLACK, [[-0.2, 0.43, -0.25], [-0.3, 0.22, -0.28], [-0.45, 0.04, -0.2], [-0.6, 0.02, 0.05]], 0.025, 0.025, "metal").map((p): Part => [p[0], p[1], p[2], p[3], p[4], undefined, "painted"]),
  ...strand(TEAL, [[-0.1, 0.43, -0.27], [-0.15, 0.2, -0.3], [-0.3, 0.03, -0.26]], 0.022, 0.022, "metal").map((p): Part => [p[0], p[1], p[2], p[3], p[4], undefined, "painted"]),
  metal(IRON, [-0.62, 0.03, 0.1], [0.14, 0.05, 0.1]),
  // the screen, keys and a mug
  metal(CHROME, [-0.15, 0.48, -0.2], [0.2, 0.02, 0.12]),
  post(-0.15, -0.22, 0.48, 0.62, 0.04),
  paint(BLACK, [-0.15, 0.76, -0.2], [0.62, 0.38, 0.04]),
  glow("box", 0x2a8a90, [-0.15, 0.76, -0.177], [0.56, 0.32, 0.01], 0.6),
  glow("box", TEAL, [-0.25, 0.82, -0.17], [0.26, 0.03, 0.008], 1),
  glow("box", WARM, [-0.3, 0.74, -0.17], [0.16, 0.03, 0.008], 1),
  paint(LEATHER_HI, [-0.15, 0.48, 0.12], [0.44, 0.02, 0.14]),
  ...cup(0.5, 0.47, 0.12),
  ...potted(CONCRETE, LEAF, 0.6, 0.47, -0.18, 0.8),
];

// ---- living room

const SOFA: Part[] = [
  ...both((s) => loop(s * 0.8, -0.36, 0.36, 0.48)),
  across(0, 0.16, 0.36, 1.6), across(0, 0.16, -0.36, 1.6), across(0, 0.7, -0.36, 1.6),
  ...pair((s) => post(s * 0.8, -0.36, 0.48, 0.72)),
  ...pair((s) => collar(s * 0.8, 0.36, 0.36)),
  cloth(BLACK, [0, 0.19, 0.02], [1.52, 0.08, 0.68]),
  cloth(BLACK, [0, 0.44, -0.35], [1.52, 0.5, 0.06]),
  cloth(TEAL_LO, [0, 0.5, -0.384], [1.4, 0.04, 0.01]),
  ...pair((s) => cushion(LEATHER, s * 0.37, 0.34, 0.08, 0.72, 0.12, 0.6)),
  ...pair((s) => cloth(LEATHER, [s * 0.37, 0.5, -0.25], [0.72, 0.36, 0.14], [-0.1, 0, 0])),
  ...pair((s) => cloth(LEATHER_HI, [s * 0.8, 0.52, 0.02], [0.1, 0.06, 0.56])),
  ...pair((s) => cloth(BLACK, [s * 0.78, 0.33, 0], [0.04, 0.26, 0.62])),
  // a teal pillow between the seats
  cloth(TEAL, [0, 0.44, -0.17], [0.24, 0.22, 0.1], [-0.25, 0, 0.15]),
  ...pair((s) => cloth(TEAL_LO, [s * 0.37, 0.28, 0.385], [0.6, 0.025, 0.01])),
];

const ARMCHAIR: Part[] = [
  // a cube of chrome
  ...both((s) => loop(s * 0.34, -0.34, 0.32, 0.5)),
  across(0, 0.025, -0.34, 0.68), across(0, 0.7, -0.34, 0.68),
  ...pair((s) => post(s * 0.34, -0.34, 0.5, 0.72)),
  ...pair((s) => collar(s * 0.34, 0.4, 0.32)),
  // the sling hanging in it
  cushion(LEATHER, 0, 0.32, 0.04, 0.56, 0.08, 0.56),
  across(0, 0.25, 0.3, 0.68, 0.04),
  across(0, 0.25, -0.22, 0.68, 0.04),
  cloth(LEATHER, [0, 0.48, -0.26], [0.56, 0.44, 0.06], [-0.22, 0, 0]),
  cloth(TEAL, [0, 0.58, -0.248], [0.56, 0.05, 0.012], [-0.22, 0, 0]),
  ...pair((s) => cloth(BLACK, [s * 0.34, 0.4, -0.01], [0.03, 0.16, 0.6])),
  ...pair((s) => cloth(LEATHER_HI, [s * 0.34, 0.53, -0.01], [0.09, 0.04, 0.6])),
  ...pair((s) => cloth(BLACK, [s * 0.18, 0.68, -0.32], [0.08, 0.08, 0.08])),
];

const COFFEE_TABLE: Part[] = [
  ...both((s) => loop(s * 0.7, -0.3, 0.3, 0.21)),
  across(0, 0.21, -0.3, 1.4), across(0, 0.21, 0.3, 1.4),
  ...pair((s) => collar(s * 0.7, 0.12, 0.3)),
  ...glass(0, 0.26, 0, 1.56, 0.7),
  // a tray with cups and a magazine
  paint(BLACK, [0.3, 0.27, 0], [0.5, 0.02, 0.32]),
  ...cup(0.2, 0.28, 0.02, TEAL), ...cup(0.4, 0.28, -0.04, LINEN),
  box(TEAL, [-0.35, 0.27, 0.05], [0.3, 0.02, 0.22], "painted", [0, 0.3, 0]),
  box(LINEN, [-0.36, 0.285, 0.05], [0.2, 0.01, 0.12], "painted", [0, 0.3, 0]),
];

const SHELF: Part[] = [
  ...corners(0.34, 0.2, (x, z) => post(x, z - 0.08, 0, 1.3, 0.045)),
  ...[0.08, 0.48, 0.88, 1.28].flatMap((y): Part[] => [stone(CONCRETE, [0, y, -0.08], [0.78, 0.05, 0.5]), across(0, y - 0.04, 0.12, 0.68, 0.035)]),
  ...pair((s) => collar(s * 0.34, 0.68, 0.12, 0.045)),
  ...pipe([[-0.34, 0.08, -0.34], [0.34, 1.28, -0.34]], 0.03, IRON),
  // a crate, books and a vase
  paint(TEAL, [-0.12, 0.22, -0.08], [0.36, 0.23, 0.34]),
  box(BLACK, [-0.12, 0.26, 0.092], [0.14, 0.04, 0.01]),
  ...books(BOOKS, -0.26, 0.505, -0.08, 5, 0.26, 0.22),
  tube(LINEN, [0.18, 0.6, -0.08], [0.12, 0.19, 0.12], "ceramic"),
  ...books(BOOKS.slice(2), 0.02, 0.905, -0.08, 4, 0.26, 0.22),
  ...stack(-0.16, 0.905, -0.08, 3),
  ...potted(TEAL, LEAF, 0.12, 1.305, -0.08, 0.9),
];

/** Where the arc lamp's shade hangs. */
const SHADE: V3 = [0.16, 1.12, 0.1];
const ARC: V3[] = Array.from({ length: 9 }, (_, i): V3 => {
  const a = (i / 8) * Math.PI * 0.75, r = 0.235;
  return [-0.005 - Math.cos(a) * r, 0.95 + Math.sin(a) * 0.5, -0.1 + (i / 8) * 0.2];
});
const LAMP: Part[] = [
  stone(CONCRETE, [-0.2, 0.07, -0.1], [0.36, 0.14, 0.36]),
  stone(CONCRETE_LO, [-0.2, 0.02, -0.1], [0.4, 0.04, 0.4]),
  post(-0.24, -0.1, 0.14, 0.95),
  collar(-0.24, 0.2, -0.1),
  ...pipe(ARC, 0.045),
  post(SHADE[0], SHADE[2], SHADE[1] + 0.08, ARC[8][1] + 0.02, 0.04),
  ball(CHROME, [SHADE[0], SHADE[1] + 0.08, SHADE[2]], [0.42, 0.26, 0.42], "metal"),
  tube(CHROME, [SHADE[0], SHADE[1] + 0.2, SHADE[2]], [0.1, 0.06, 0.1], "metal"),
  tube(LINEN, [SHADE[0], SHADE[1] + 0.13, SHADE[2]], [0.4, 0.025, 0.4], "ceramic"),
  tube(TEAL, [SHADE[0], SHADE[1] + 0.04, SHADE[2]], [0.43, 0.05, 0.43], "ceramic"),
  tube(LINEN, [SHADE[0], SHADE[1] - 0.05, SHADE[2]], [0.4, 0.13, 0.4], "ceramic"),
  ball(LINEN, [SHADE[0], SHADE[1] - 0.12, SHADE[2]], [0.24, 0.12, 0.24], "ceramic"),
  // the switch on its base
  tube(TEAL, [-0.1, 0.15, 0.0], [0.07, 0.03, 0.07], "ceramic"),
];
const LAMP_LIGHT: Part[] = [
  glow("tube", WARM, [SHADE[0], SHADE[1] - 0.05, SHADE[2]], [0.415, 0.135, 0.415], 1.3),
  glow("ball", 0xfff0c8, [SHADE[0], SHADE[1] - 0.125, SHADE[2]], [0.26, 0.13, 0.26], 1.6),
  glow("tube", WARM, [SHADE[0], SHADE[1] + 0.13, SHADE[2]], [0.41, 0.03, 0.41], 1.2),
  glow("tube", TEAL, [-0.1, 0.152, 0.0], [0.075, 0.034, 0.075], 1.2),
];

const RUG: Part[] = [
  mat(1, BLACK, 2.56, 1.76),
  mat(2, LEATHER, 2.44, 1.64),
  ...fringe(1.31, 14, 0.12, LINEN),
  ...[-0.95, -0.75, 0.75, 0.95].map((x) => mat(3, CONCRETE_LO, 0.1, 1.64, x)),
  mat(3, TEAL, 0.5, 1.64),
  ...pair((s) => mat(3, TEAL_LO, 0.08, 1.64, s * 0.36)),
  ...pair((s) => mat(3, LINEN, 0.03, 1.64, s * 0.5)),
  // a moon in the middle stripe
  patch(4, LINEN, 0, 0, 0.36), patch(5, TEAL, 0.08, -0.04, 0.3),
];

const DECOR: Part[] = [
  stone(CONCRETE, [0, 0.18, 0], [0.52, 0.36, 0.52]),
  stone(CONCRETE_LO, [0, 0.03, 0], [0.56, 0.06, 0.56]),
  paint(TEAL, [0, 0.27, 0], [0.53, 0.04, 0.53]),
  box(0x4a3a40, [0, 0.362, 0], [0.42, 0.01, 0.42], "stone"),
  // the cactus
  tube(CACTUS, [0, 0.7, 0], [0.22, 0.7, 0.22], "cloth"),
  ball(CACTUS, [0, 1.05, 0], [0.22, 0.2, 0.22], "cloth"),
  ...both((s) => {
    const y = s > 0 ? 0.62 : 0.74, up = s > 0 ? 0.28 : 0.2;
    return [
      tube(CACTUS, [s * 0.17, y, 0], [0.13, 0.2, 0.13], "cloth", SIDEWAYS),
      tube(CACTUS, [s * 0.25, y + up / 2, 0], [0.13, up, 0.13], "cloth"),
      ball(CACTUS, [s * 0.25, y, 0], [0.13, 0.13, 0.13], "cloth"),
      ball(CACTUS, [s * 0.25, y + up, 0], [0.13, 0.12, 0.13], "cloth"),
    ];
  }),
  ...[-0.06, 0, 0.06].map((x) => box(0x2e8a5c, [x, 0.7, 0.1 - Math.abs(x) * 0.4], [0.015, 0.6, 0.02], "cloth")),
  // a flower on top
  ball(0xff7aa8, [0, 1.16, 0], [0.12, 0.08, 0.12], "cloth"),
  ball(WARM, [0, 1.2, 0], [0.05, 0.04, 0.05], "cloth"),
  ...[[-0.15, 0.14], [0.16, 0.12], [0.12, -0.15]].map(([x, z]) => ball(LINEN, [x, 0.37, z], [0.07, 0.04, 0.06], "stone")),
];

// ---- kitchen

/** The body every kitchen unit shares: a dark plinth, steel sides and a concrete worktop at 0.5. */
const unit = (w: number): Part[] => [
  metal(BLACK, [0, 0.03, -0.04], [w - 0.06, 0.06, 0.62]),
  metal(STEEL, [0, 0.255, -0.02], [w - 0.02, 0.39, 0.7]),
  metal(IRON, [0, 0.26, -0.374], [w - 0.16, 0.26, 0.01]),
  stone(CONCRETE, [0, 0.475, 0], [w, 0.05, 0.78]),
];
const FRONT = 0.33;

const FRIDGE: Part[] = [
  metal(BLACK, [0, 0.03, -0.03], [0.7, 0.06, 0.62]),
  metal(STEEL, [0, 0.7, -0.04], [0.76, 1.28, 0.68]),
  ...panels(0.76, 0.68, -0.04, 0.7, 1.06),
  metal(0xc4d0e4, [0, 1.12, 0.32], [0.74, 0.4, 0.04]),
  metal(0xc4d0e4, [0, 0.48, 0.32], [0.74, 0.82, 0.04]),
  metal(IRON, [0, 0.905, 0.33], [0.74, 0.03, 0.03]),
  post(0.28, 0.37, 0.98, 1.2, 0.04, IRON),
  post(0.28, 0.37, 0.48, 0.84, 0.04, IRON),
  collar(0.28, 0.66, 0.37, 0.04),
  paint(TEAL, [-0.18, 1.22, 0.345], [0.16, 0.04, 0.01]),
  // notes held by magnets
  box(CREAM, [-0.15, 0.62, 0.345], [0.16, 0.2, 0.01], "painted", [0, 0, 0.1]),
  box(0xffc060, [0.02, 0.5, 0.345], [0.1, 0.1, 0.01], "painted", [0, 0, -0.15]),
  ball(TEAL, [-0.15, 0.71, 0.355], [0.04, 0.04, 0.03], "ceramic"),
  ...slots(0, 0.15, 0.34, 0.4, IRON),
  ...potted(TEAL, LEAF, -0.15, 1.34, -0.1, 0.9),
];

const STOVE: Part[] = [
  ...unit(0.84),
  // the oven
  metal(CHROME, [0, 0.22, FRONT + 0.01], [0.7, 0.28, 0.03]),
  paint(BLACK, [0, 0.21, FRONT + 0.028], [0.5, 0.16, 0.01]),
  glow("box", 0xff8a3c, [0, 0.17, FRONT + 0.035], [0.4, 0.03, 0.006], 0.8),
  handle(0, 0.33, FRONT + 0.025, 0.5),
  ...grid(4, 0.17).map((x) => tube(TEAL, [x, 0.405, FRONT + 0.015], [0.06, 0.03, 0.06], "ceramic", FLAT)),
  // the burners
  paint(BLACK, [0, 0.505, 0.02], [0.72, 0.012, 0.6]),
  ...corners(0.18, 0.15, (x, z) => tube(IRON, [x, 0.515, z], [0.2, 0.012, 0.2], "metal"), 0.02),
  glow("tube", 0xff7a3c, [0.18, 0.522, 0.17], [0.14, 0.01, 0.14], 1),
  // a pot and the backsplash
  tube(TEAL, [-0.18, 0.59, -0.13], [0.22, 0.14, 0.22], "ceramic"),
  tube(CHROME, [-0.18, 0.665, -0.13], [0.23, 0.02, 0.23], "metal"),
  ball(BLACK, [-0.18, 0.69, -0.13], [0.05, 0.04, 0.05]),
  ...pair((s) => metal(CHROME, [-0.18 + s * 0.13, 0.62, -0.13], [0.05, 0.02, 0.04])),
  metal(STEEL, [0, 0.6, -0.37], [0.84, 0.2, 0.04]),
];

const SINK: Part[] = [
  ...unit(0.84),
  ...both((s) => [paint(TEAL, [s * 0.19, 0.26, FRONT + 0.01], [0.35, 0.34, 0.03]), handle(s * 0.06, 0.34, FRONT + 0.025, 0.12, true)]),
  // the basin
  ...pair((s) => metal(CHROME, [0, 0.52, 0.04 + s * 0.21], [0.66, 0.04, 0.05])),
  ...pair((s) => metal(CHROME, [s * 0.305, 0.52, 0.04], [0.05, 0.04, 0.38])),
  metal(IRON, [0, 0.505, 0.04], [0.56, 0.01, 0.38]),
  tube(CHROME, [0, 0.513, 0.04], [0.08, 0.008, 0.08], "metal"),
  // the tall tap
  ...pipe([[0, 0.5, -0.27], [0, 0.82, -0.27], [0, 0.88, -0.21], [0, 0.88, -0.08], [0, 0.8, -0.03]], 0.04),
  collar(0, 0.56, -0.27, 0.04),
  ...pair((s) => tube(s > 0 ? 0x4a8ae8 : 0xe8505a, [s * 0.13, 0.53, -0.27], [0.06, 0.06, 0.06], "ceramic")),
  tube(LINEN, [0.3, 0.56, -0.27], [0.07, 0.12, 0.07], "ceramic"),
  tube(TEAL, [0.3, 0.64, -0.27], [0.03, 0.05, 0.03], "ceramic"),
  metal(STEEL, [0, 0.6, -0.37], [0.84, 0.2, 0.04]),
];

const COUNTER: Part[] = [
  ...unit(1.74),
  ...grid(3, 0.56).flatMap((x, i) => [
    i === 1 ? paint(TEAL, [x, 0.26, FRONT + 0.01], [0.52, 0.34, 0.03]) : metal(CHROME, [x, 0.26, FRONT + 0.01], [0.52, 0.34, 0.03]),
    handle(x, 0.37, FRONT + 0.025, 0.2),
  ]),
  metal(STEEL, [0, 0.6, -0.37], [1.74, 0.2, 0.04]),
  // a rail with utensils
  ...pair((s) => post(s * 0.78, -0.34, 0.7, 1.0, 0.04)),
  across(0, 0.98, -0.34, 1.56, 0.04),
  ...[-0.55, -0.32, -0.1].flatMap((x, i): Part[] => [metal(CHROME, [x, 0.88, -0.32], [0.025, 0.18, 0.025]), i === 1 ? ball(CHROME, [x, 0.77, -0.31], [0.12, 0.08, 0.12], "metal") : metal(i ? TEAL : CHROME, [x, 0.76, -0.32], [0.09, 0.1, 0.02])]),
  // a pan hanging from the rail
  metal(BLACK, [0.5, 0.9, -0.32], [0.03, 0.14, 0.03]),
  tube(BLACK, [0.5, 0.76, -0.31], [0.18, 0.03, 0.18], "metal", FLAT),
  // a cutting board, bread and jars
  box(WOOD, [-0.4, 0.51, 0.05], [0.46, 0.02, 0.3]),
  ball(0xd8a060, [-0.42, 0.56, 0.05], [0.26, 0.1, 0.14], "cloth"),
  ...[[0.35, 0xe0903c], [0.52, TEAL], [0.69, LINEN]].flatMap(([x, c]): Part[] => [tube(c, [x, 0.58, -0.18], [0.13, 0.16, 0.13], "ceramic"), tube(CHROME, [x, 0.67, -0.18], [0.14, 0.03, 0.14], "metal")]),
  plate(LINEN, 0.3, 0.5, 0.15, 0.26),
  ball(0xe8505a, [0.28, 0.56, 0.15], [0.09, 0.09, 0.09], "ceramic"),
];

const TABLE: Part[] = [
  ...both((s) => loop(s * 0.72, -0.3, 0.3, 0.4)),
  across(0, 0.4, -0.3, 1.44), across(0, 0.4, 0.3, 1.44), across(0, 0.12, 0, 1.44, 0.04),
  ...pair((s) => along(s * 0.72, 0.12, 0, 0.6, 0.04)),
  ...pair((s) => collar(s * 0.72, 0.28, 0.3)),
  stone(CONCRETE, [0, 0.44, 0], [1.68, 0.05, 0.78]),
  cloth(TEAL, [0, 0.468, 0], [1.68, 0.008, 0.22]),
  ...both((s) => [plate(LINEN, s * 0.45, 0.472, 0.2 * s, 0.24), ball(0xe0a050, [s * 0.45, 0.51, 0.2 * s], [0.12, 0.06, 0.12], "cloth"), ...cup(s * 0.62, 0.465, -0.22 * s, s > 0 ? TEAL : LINEN)]),
  tube(BLACK, [0, 0.54, 0], [0.1, 0.14, 0.1], "ceramic"),
  ...[-1, 0, 1].map((i) => ball(i ? LEAF : CACTUS, [i * 0.05, 0.68, 0], [0.06, 0.18, 0.05], "cloth", [0, 0, -i * 0.4])),
];

const CHAIR: Part[] = [
  // one bent tube on each side: along the floor, up the front, back under the seat and up the back
  ...both((s) => pipe([[s * 0.22, 0.025, -0.28], [s * 0.22, 0.025, 0.26], [s * 0.22, 0.24, 0.26], [s * 0.22, 0.24, -0.2], [s * 0.22, 0.72, -0.3]], 0.045)),
  across(0, 0.025, -0.28, 0.44, 0.045),
  across(0, 0.72, -0.3, 0.44, 0.045),
  ...pair((s) => collar(s * 0.22, 0.13, 0.26, 0.045)),
  cushion(LEATHER, 0, 0.32, 0.04, 0.5, 0.08, 0.5),
  cloth(LEATHER, [0, 0.58, -0.25], [0.46, 0.2, 0.06], [-0.2, 0, 0]),
  cloth(TEAL, [0, 0.58, -0.218], [0.46, 0.04, 0.01], [-0.2, 0, 0]),
  cloth(TEAL_LO, [0, 0.58, -0.283], [0.46, 0.04, 0.01], [-0.2, 0, 0]),
  across(0, 0.24, 0.26, 0.44, 0.04),
];

export const LOFT: SetModels = {
  models: {
    "loft-bed": BED, "loft-nightstand": NIGHTSTAND, "loft-wardrobe": WARDROBE, "loft-dresser": DRESSER, "loft-desk": DESK,
    "loft-sofa": SOFA, "loft-armchair": ARMCHAIR, "loft-coffee-table": COFFEE_TABLE, "loft-shelf": SHELF, "loft-lamp": LAMP, "loft-rug": RUG, "loft-decor": DECOR,
    "loft-fridge": FRIDGE, "loft-stove": STOVE, "loft-sink": SINK, "loft-counter": COUNTER, "loft-table": TABLE, "loft-chair": CHAIR,
  },
  lights: { "loft-lamp": LAMP_LIGHT },
  pools: { "loft-lamp": [WARM, 3, 0.4] },
  rolls: { "loft-rug": [0.3, BLACK, TEAL] },
};
