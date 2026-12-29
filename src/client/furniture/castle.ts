/** Nocthra Castle: violet stone, pointed arches, spires, candles and velvet. */
import { CREAM, FLAT, INK, LAYER, SIDEWAYS, around, ball, books, both, box, cone, corners, cushion, fringe, gem, glow, grid, legs, mat, pair, patch, plate, ring, strand, tube, type MaterialKind, type Part, type SetModels, type V3 } from "./kit.js";

const STONE = 0x7c74a0, PALE = 0xa49cc4, SLATE = 0x4e4472, NIGHT = 0x2c2244, WOOD = 0x4e2a5e, PLANK = 0x6c3a80;
const VELVET = 0xa040e8, VELVET_DEEP = 0x6a22b0, VELVET_LIGHT = 0xc070ff, GOLD = 0xe0b060, IRON = 0x3e3456;
const WAX = 0xf4e6d0, FLAME = 0xffa860, MAGIC = 0xff6ae0, PARCHMENT = 0xf0dcb0, SEAL = 0xd8306a, BREAD = 0xe0a050, OAK = 0xb08050;
const TOMES = [0xc04a90, 0x5a7ae8, 0xd8a040, 0x3aa898, 0x9a5ae8, 0xd86a50];

const stone = (at: V3, size: V3, color = STONE, turn?: V3) => box(color, at, size, "stone", turn);
const wood = (at: V3, size: V3, color = WOOD, turn?: V3) => box(color, at, size, "painted", turn);
const velvet = (at: V3, size: V3, color = VELVET, turn?: V3) => box(color, at, size, "cloth", turn);
const gold = (at: V3, size: V3, turn?: V3) => box(GOLD, at, size, "metal", turn);

/** A bar in the plane of x and y from one point to another. */
const beam = (color: number, a: [number, number], b: [number, number], z: number, thick: number, deep: number, kind: MaterialKind = "stone"): Part => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return box(color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], [thick, Math.hypot(dx, dy) + thick * 0.6, deep], kind, [0, 0, -Math.atan2(dx, dy)]);
};

/** A flat triangle facing the front. */
const tip = (color: number, x: number, low: number, z: number, w: number, h: number, kind: MaterialKind = "stone"): Part =>
  cone(color, [x, low + h / 2, z], [w, h, 0.01], kind);

/** A filled pointed panel lying on a front at `z`, from `low` to `low + h`. */
const lancet = (color: number, x: number, low: number, z: number, w: number, h: number, kind: MaterialKind = "stone", rise = w * 0.8): Part[] => {
  const body = h - rise;
  return [box(color, [x, low + body / 2, z + 0.006], [w, body, 0.012], kind), tip(color, x, low + body - 0.004, z + 0.007, w, rise + 0.004, kind)];
};

/** The outline of a pointed arch from `spring` up to its point. */
const arch = (color: number, x: number, spring: number, z: number, w: number, rise: number, thick = 0.035, deep = 0.03, kind: MaterialKind = "stone"): Part[] =>
  both((s) => {
    const a: [number, number] = [x + (s * w) / 2, spring], b: [number, number] = [x + s * w * 0.3, spring + rise * 0.58], c: [number, number] = [x, spring + rise];
    return [beam(color, a, b, z, thick, deep, kind), beam(color, b, c, z, thick, deep, kind)];
  });

/** A framed pointed window: an outline with jambs around a filled panel. */
const window = (fill: number, frame: number, x: number, low: number, z: number, w: number, h: number, kind: MaterialKind = "painted"): Part[] => {
  const rise = w * 0.8, spring = low + h - rise;
  return [
    ...lancet(fill, x, low, z, w, h, kind, rise),
    ...pair((s) => stone([x + (s * w) / 2, (low + spring) / 2, z + 0.014], [0.03, spring - low, 0.028], frame)),
    ...arch(frame, x, spring, z + 0.014, w, rise, 0.03, 0.028),
  ];
};

/** A solid pointed gable on top of a panel `w` wide at `y`. */
const gable = (color: number, x: number, y: number, z: number, w: number, deep: number, kind: MaterialKind = "stone"): Part => {
  const side = w / Math.SQRT2;
  return box(color, [x, y, z], [side, side, deep], kind, [0, 0, Math.PI / 4]);
};

/** A little tower spire standing on `y`. */
const spire = (x: number, y: number, z: number, w = 0.08, h = 0.2, color = PALE): Part[] => [
  stone([x, y + 0.02, z], [w, 0.04, w], color),
  cone(color, [x, y + 0.04 + h / 2, z], [w * 0.95, h, w * 0.95], "stone"),
];

/** A candle on `y`, with its flame. */
const candle = (x: number, y: number, z: number, h = 0.12, w = 0.05, holder = true): Part[] => [
  ...(holder ? [tube(GOLD, [x, y + 0.01, z], [w * 1.9, 0.02, w * 1.9], "metal")] : []),
  tube(WAX, [x, y + h / 2, z], [w, h, w], "ceramic"),
  glow("cone", FLAME, [x, y + h + 0.035, z], [w * 0.8, 0.08, w * 0.8], 1.6),
];

/** A crescent on a front at `z`. */
const moon = (x: number, y: number, z: number, w: number, color: number, ground: number): Part[] => [
  tube(color, [x, y, z], [w, 0.01, w], "ceramic", FLAT),
  tube(ground, [x + w * 0.22, y + w * 0.08, z + 0.006], [w * 0.82, 0.01, w * 0.82], "painted", FLAT),
];

/** A goblet standing on `y`. */
const goblet = (x: number, y: number, z: number, color = GOLD): Part[] => [
  tube(color, [x, y + 0.01, z], [0.08, 0.02, 0.08], "metal"),
  tube(color, [x, y + 0.055, z], [0.022, 0.09, 0.022], "metal"),
  cone(color, [x, y + 0.13, z], [0.1, 0.09, 0.1], "metal", [Math.PI, 0, 0]),
  tube(SEAL, [x, y + 0.177, z], [0.085, 0.01, 0.085], "ceramic"),
];

const loaf = (x: number, y: number, z: number, turn = 0): Part[] => [
  ball(BREAD, [x, y + 0.05, z], [0.26, 0.12, 0.14], "painted", [0, turn, 0]),
  box(0xf8d090, [x, y + 0.108, z], [0.15, 0.012, 0.025], "painted", [0, turn, 0]),
];

const pull = (x: number, y: number, z: number): Part => ball(GOLD, [x, y, z + 0.012], [0.04, 0.04, 0.035], "metal");

// ---- bedroom

const POST = 0.76;
const BED: Part[] = [
  stone([0, 0.1, 0], [1.56, 0.2, 1.56], SLATE),
  stone([0, 0.215, 0], [1.6, 0.04, 1.6], STONE),
  cushion(CREAM, 0, 0.38, -0.02, 1.44, 0.15, 1.44),
  cushion(VELVET, 0, 0.4, 0.2, 1.48, 0.18, 1.08),
  velvet([0, 0.4, -0.3], [1.5, 0.04, 0.16], VELVET_LIGHT),
  ...pair((s) => velvet([s * 0.36, 0.44, -0.54], [0.56, 0.13, 0.28], CREAM, [0.25, 0, 0])),
  // the headboard, a pointed arch of velvet in stone
  stone([0, 0.62, -0.76], [1.44, 0.8, 0.08], STONE),
  gable(STONE, 0, 1.02, -0.76, 0.7, 0.08),
  ...lancet(VELVET_DEEP, 0, 0.42, -0.72, 0.9, 0.78, "cloth", 0.36),
  ...moon(0, 0.92, -0.7, 0.2, PARCHMENT, VELVET_DEEP),
  // a low footboard
  stone([0, 0.32, 0.77], [1.44, 0.18, 0.07], STONE),
  ...pair((s) => stone([s * 0.36, 0.32, 0.81], [0.5, 0.1, 0.012], SLATE)),
  // four posts with spires
  ...corners(POST, POST, (x, z) => [stone([x, 0.72, z], [0.1, 1.44, 0.1], PALE), ...spire(x, 1.44, z, 0.12, 0.22)]),
  // the canopy: a frame of stone with a velvet roof and drapes all around
  ...pair((s) => stone([0, 1.42, s * POST], [1.56, 0.07, 0.08], STONE)),
  ...pair((s) => stone([s * POST, 1.42, 0], [0.08, 0.07, 1.56], STONE)),
  velvet([0, 1.47, 0], [1.5, 0.05, 1.5], VELVET_DEEP),
  ...pair((s) => velvet([s * 0.4, 1.5, 0], [0.05, 0.015, 1.5], GOLD)),
  velvet([0, 1.505, 0], [0.36, 0.02, 0.36], VELVET_LIGHT, [0, Math.PI / 4, 0]),
  ...pair((s) => velvet([0, 1.37, s * 0.8], [1.44, 0.1, 0.03], VELVET)),
  ...pair((s) => velvet([s * 0.8, 1.37, 0], [0.03, 0.1, 1.44], VELVET)),
  gold([0, 1.325, 0.815], [1.44, 0.02, 0.02]),
  ...grid(5, 0.28).map((x) => cone(VELVET, [x, 1.28, 0.81], [0.26, 0.08, 0.01], "cloth", [0, 0, Math.PI])),
  // curtains tied back at the posts
  ...corners(0.67, 0.7, (x, z) => [
    velvet([x, 0.92, z], [0.1, 0.86, 0.18], VELVET),
    gold([x, 0.78, z], [0.12, 0.03, 0.2]),
  ]),
];

const NIGHTSTAND: Part[] = [
  ...legs(SLATE, 0.24, 0.2, 0.1, 0.08, "stone"),
  wood([0, 0.27, 0], [0.58, 0.36, 0.5]),
  stone([0, 0.47, 0], [0.66, 0.05, 0.58], PALE),
  ...window(VELVET_DEEP, PALE, 0, 0.12, 0.25, 0.38, 0.3, "cloth"),
  pull(0, 0.24, 0.262),
  ...pair((s) => stone([s * 0.29, 0.27, 0.25], [0.06, 0.36, 0.06], STONE)),
  // a small crest at the back
  stone([0, 0.56, -0.25], [0.4, 0.14, 0.05], STONE),
  gable(STONE, 0, 0.63, -0.25, 0.4, 0.05),
  ...moon(0, 0.62, -0.22, 0.1, GOLD, STONE),
  ...candle(0.15, 0.495, 0.02, 0.16, 0.06),
  box(TOMES[0], [-0.13, 0.52, 0.08], [0.2, 0.05, 0.26], "painted", [0, 0.25, 0]),
  box(PARCHMENT, [-0.13, 0.52, 0.08], [0.21, 0.03, 0.24], "painted", [0, 0.25, 0]),
];

const WARDROBE: Part[] = [
  stone([0, 0.05, -0.04], [1.62, 0.1, 0.66], SLATE),
  wood([0, 0.62, -0.06], [1.5, 1.06, 0.58]),
  ...both((s) => [
    wood([s * 0.36, 0.6, 0.24], [0.68, 0.98, 0.03], PLANK),
    ...window(VELVET_DEEP, PALE, s * 0.36, 0.2, 0.255, 0.42, 0.8, "cloth"),
    gold([s * 0.36, 0.5, 0.27], [0.02, 0.56, 0.015]),
    pull(s * 0.06, 0.56, 0.26),
    stone([s * 0.78, 0.66, -0.06], [0.1, 1.14, 0.62], STONE),
    ...spire(s * 0.78, 1.23, 0.18, 0.12, 0.28),
    ...spire(s * 0.78, 1.23, -0.3, 0.12, 0.2),
  ]),
  stone([0, 1.18, -0.05], [1.6, 0.07, 0.64], PALE),
  // a gable over the middle with a round window of stained glass
  gable(STONE, 0, 1.215, 0.22, 0.62, 0.06),
  tube(NIGHT, [0, 1.31, 0.255], [0.15, 0.01, 0.15], "painted", FLAT),
  glow("tube", MAGIC, [0, 1.31, 0.26], [0.1, 0.01, 0.1], 0.9, FLAT),
  ...pair((s) => wood([s * 0.36, 0.62, -0.355], [0.6, 0.9, 0.02], PLANK)),
];

const DRESSER: Part[] = [
  stone([0, 0.04, -0.03], [1.62, 0.08, 0.66], SLATE),
  stone([0, 0.33, -0.04], [1.52, 0.52, 0.6], STONE),
  ...[0.16, 0.32, 0.48].flatMap((y) => both((s) => [
    wood([s * 0.36, y, 0.27], [0.64, 0.13, 0.03], PLANK),
    gold([s * 0.36, y, 0.29], [0.14, 0.025, 0.025]),
  ])),
  ...pair((s) => stone([s * 0.76, 0.33, 0.27], [0.08, 0.52, 0.06], PALE)),
  stone([0, 0.62, -0.03], [1.64, 0.06, 0.68], PALE),
  // a tall mirror in a pointed frame
  stone([0, 0.86, -0.3], [0.7, 0.42, 0.06], SLATE),
  gable(SLATE, 0, 1.07, -0.3, 0.7, 0.06),
  ...lancet(0x8a9ad8, 0, 0.7, -0.27, 0.52, 0.6, "ceramic", 0.26),
  box(0xc0c8f0, [-0.1, 0.88, -0.255], [0.03, 0.22, 0.01], "ceramic", [0, 0, -0.5]),
  ...both((s) => [stone([s * 0.38, 0.86, -0.3], [0.07, 0.42, 0.08], STONE), ...spire(s * 0.38, 1.07, -0.3, 0.08, 0.16)]),
  ...candle(-0.62, 0.65, 0.04, 0.14),
  ...candle(-0.5, 0.65, 0.14, 0.09, 0.045, false),
  // a little chest
  wood([0.58, 0.71, 0.06], [0.24, 0.12, 0.16], WOOD),
  gold([0.58, 0.71, 0.06], [0.04, 0.13, 0.17]),
  gem(MAGIC, [0.58, 0.72, 0.15], [0.04, 0.05, 0.03]),
];

const DESK: Part[] = [
  stone([0, 0.43, 0], [1.68, 0.06, 0.74], PALE),
  ...both((s) => [
    stone([s * 0.7, 0.2, 0], [0.16, 0.4, 0.62], STONE),
    ...lancet(SLATE, s * 0.7, 0.04, 0.31, 0.09, 0.3, "stone", 0.08),
  ]),
  wood([0.38, 0.33, 0.02], [0.46, 0.14, 0.6], PLANK),
  pull(0.38, 0.33, 0.32),
  wood([0, 0.24, -0.3], [1.3, 0.3, 0.04], WOOD),
  // a hutch of pigeonholes under a pointed crest
  wood([0, 0.61, -0.28], [1.4, 0.3, 0.16], WOOD),
  ...grid(4, 0.33).flatMap((x, i) => [
    ...lancet(NIGHT, x, 0.49, -0.2, 0.24, 0.24, "painted", 0.1),
    i % 2 ? tube(PARCHMENT, [x, 0.53, -0.17], [0.07, 0.18, 0.07], "painted", SIDEWAYS) : box(TOMES[i + 1], [x, 0.56, -0.18], [0.14, 0.13, 0.03]),
  ]),
  stone([0, 0.78, -0.28], [1.46, 0.04, 0.2], STONE),
  gable(STONE, 0, 0.8, -0.3, 0.36, 0.05),
  ...both((s) => spire(s * 0.68, 0.8, -0.28, 0.08, 0.16)),
  // a letter with a wax seal, an inkwell and a quill
  box(PARCHMENT, [-0.12, 0.465, 0.1], [0.36, 0.01, 0.26], "painted", [0, 0.15, 0]),
  tube(SEAL, [-0.04, 0.475, 0.17], [0.07, 0.02, 0.07], "ceramic"),
  tube(INK, [0.3, 0.5, 0.08], [0.09, 0.08, 0.09], "ceramic"),
  cone(CREAM, [0.36, 0.64, 0.08], [0.06, 0.26, 0.03], "cloth", [0, 0, -0.4]),
  ...candle(-0.6, 0.46, 0.06, 0.16),
  box(TOMES[1], [0.6, 0.49, 0.08], [0.22, 0.06, 0.28]),
  box(TOMES[2], [0.6, 0.545, 0.08], [0.18, 0.05, 0.24], "painted", [0, 0.3, 0]),
];

// ---- living room

const SOFA: Part[] = [
  stone([0, 0.12, 0.02], [1.6, 0.2, 0.72], SLATE),
  gold([0, 0.2, 0.385], [1.3, 0.02, 0.015]),
  ...pair((s) => cushion(VELVET, s * 0.34, 0.34, 0.08, 0.66, 0.12, 0.6)),
  // a stone back with three velvet arches
  stone([0, 0.5, -0.34], [1.5, 0.56, 0.1], STONE),
  ...grid(3, 0.48).flatMap((x, i) => [
    gable(STONE, x, 0.78, -0.34, 0.46, 0.1),
    ...lancet(VELVET_DEEP, x, 0.34, -0.29, 0.38, 0.6, "cloth", 0.18),
    i === 1 ? tube(GOLD, [x, 0.78, -0.27], [0.08, 0.01, 0.08], "metal", FLAT) : pull(x, 0.56, -0.28),
  ]),
  ...both((s) => [
    velvet([s * 0.76, 0.36, 0.02], [0.16, 0.3, 0.72], VELVET_DEEP),
    stone([s * 0.76, 0.53, 0.02], [0.18, 0.04, 0.74], PALE),
    stone([s * 0.78, 0.46, -0.33], [0.1, 0.92, 0.12], STONE),
    ...spire(s * 0.78, 0.92, -0.33, 0.11, 0.2),
    stone([s * 0.76, 0.3, 0.36], [0.12, 0.6, 0.08], STONE),
    ball(GOLD, [s * 0.76, 0.62, 0.36], [0.06, 0.06, 0.06], "metal"),
  ]),
  velvet([0, 0.45, -0.2], [0.24, 0.2, 0.08], VELVET_LIGHT, [-0.2, 0, 0.2]),
  ...grid(3, 0.48).map((x) => stone([x, 0.5, -0.395], [0.34, 0.4, 0.015], SLATE)),
];

const ARMCHAIR: Part[] = [
  ...legs(SLATE, 0.28, 0.26, 0.12, 0.09, "stone", 0.04),
  stone([0, 0.16, 0.04], [0.68, 0.1, 0.64], STONE),
  cushion(VELVET, 0, 0.32, 0.08, 0.48, 0.11, 0.54),
  // the tall back
  stone([0, 0.6, -0.3], [0.6, 0.84, 0.1], STONE),
  gable(STONE, 0, 1.02, -0.3, 0.6, 0.1),
  ...lancet(VELVET_DEEP, 0, 0.34, -0.25, 0.42, 0.86, "cloth", 0.22),
  ...moon(0, 0.92, -0.232, 0.13, PARCHMENT, VELVET_DEEP),
  ...spire(0, 1.28, -0.3, 0.07, 0.14),
  ...both((s) => [
    velvet([s * 0.3, 0.36, 0.04], [0.12, 0.3, 0.6], VELVET_DEEP),
    stone([s * 0.3, 0.53, 0.04], [0.14, 0.04, 0.62], PALE),
    stone([s * 0.32, 0.62, -0.3], [0.08, 0.9, 0.12], PALE),
    ...spire(s * 0.32, 1.07, -0.3, 0.09, 0.16),
  ]),
];

const COFFEE: Part[] = [
  stone([0, 0.03, 0], [1.56, 0.06, 0.64], SLATE),
  stone([0, 0.13, 0], [1.2, 0.16, 0.46], STONE),
  ...grid(4, 0.28).flatMap((x) => lancet(NIGHT, x, 0.06, 0.23, 0.18, 0.13, "stone", 0.07)),
  stone([0, 0.235, 0], [1.6, 0.05, 0.7], STONE),
  ...pair((s) => stone([s * 0.7, 0.13, 0], [0.08, 0.2, 0.56], SLATE)),
  velvet([0, 0.265, 0], [0.44, 0.01, 0.72], VELVET),
  ...pair((s) => velvet([0, 0.19, s * 0.355], [0.44, 0.16, 0.012], VELVET)),
  ...pair((s) => gold([0, 0.13, s * 0.362], [0.44, 0.02, 0.01])),
  ...candle(-0.52, 0.26, -0.1, 0.18, 0.06),
  ...candle(-0.38, 0.26, 0.04, 0.11),
  ...candle(-0.6, 0.26, 0.12, 0.08, 0.045, false),
  ...candle(0.5, 0.26, -0.08, 0.16, 0.06),
  ...goblet(0.42, 0.26, 0.14),
  // an open book
  box(TOMES[0], [0, 0.275, 0.02], [0.38, 0.012, 0.26]),
  ...pair((s) => box(PARCHMENT, [s * 0.09, 0.29, 0.02], [0.17, 0.02, 0.24], "painted", [0, 0, s * 0.12])),
];

const SHELF: Part[] = [
  stone([0, 0.6, -0.34], [0.72, 1.2, 0.05], NIGHT),
  ...pair((s) => stone([s * 0.36, 0.6, -0.16], [0.08, 1.2, 0.4], STONE)),
  ...[0.05, 0.42, 0.8].map((y) => stone([0, y, -0.16], [0.68, 0.05, 0.38], PALE)),
  // a pointed arch over the top shelf
  stone([0, 1.2, -0.16], [0.82, 0.06, 0.44], STONE),
  gable(STONE, 0, 1.23, 0.02, 0.62, 0.06),
  ...moon(0, 1.33, 0.055, 0.13, GOLD, STONE),
  ...both((s) => spire(s * 0.36, 1.23, -0.3, 0.08, 0.18)),
  ...books(TOMES, -0.27, 0.075, -0.14, 5, 0.28, 0.24),
  box(TOMES[5], [0.2, 0.11, -0.12], [0.2, 0.07, 0.24]),
  box(TOMES[2], [0.2, 0.175, -0.12], [0.17, 0.06, 0.22], "painted", [0, 0.2, 0]),
  // scrolls
  ...[[-0.22, 0.49], [-0.12, 0.49], [-0.17, 0.575]].flatMap(([x, y]) => [
    tube(PARCHMENT, [x, y, -0.12], [0.09, 0.3, 0.09], "painted", FLAT),
    tube(0x8a5a3a, [x, y, 0.033], [0.045, 0.01, 0.045], "painted", FLAT),
  ]),
  ...books(TOMES.slice(2), 0.06, 0.445, -0.14, 4, 0.28, 0.24),
  ...books(TOMES.slice(1), -0.27, 0.825, -0.14, 4, 0.28, 0.24),
  tube(GOLD, [0.18, 0.84, -0.12], [0.14, 0.03, 0.14], "metal"),
  glow("gem", MAGIC, [0.18, 0.94, -0.12], [0.12, 0.18, 0.12], 0.9),
];

/** Where the five candles of the candelabra stand. */
const FLAMES: V3[] = [[0, 1.1, 0], [-0.17, 1.02, 0], [0.17, 1.02, 0], [-0.33, 0.92, 0], [0.33, 0.92, 0]];
const LAMP: Part[] = [
  tube(SLATE, [0, 0.03, 0], [0.48, 0.06, 0.48], "stone"),
  cone(STONE, [0, 0.14, 0], [0.32, 0.18, 0.32], "stone"),
  tube(IRON, [0, 0.64, 0], [0.055, 0.9, 0.055], "metal"),
  ball(GOLD, [0, 0.48, 0], [0.11, 0.11, 0.11], "metal"),
  ball(GOLD, [0, 0.74, 0], [0.1, 0.1, 0.1], "metal"),
  ...both((s) => [
    ...strand(IRON, [[0, 0.8, 0], [s * 0.12, 0.82, 0], [s * 0.17, 0.9, 0], [s * 0.17, 1.01, 0]], 0.035, 0.035, "metal"),
    ...strand(IRON, [[0, 0.72, 0], [s * 0.2, 0.74, 0], [s * 0.33, 0.82, 0], [s * 0.33, 0.91, 0]], 0.035, 0.035, "metal"),
  ]),
  ...FLAMES.flatMap(([x, y, z]) => [
    tube(GOLD, [x, y, z], [0.11, 0.025, 0.11], "metal"),
    tube(WAX, [x, y + 0.08, z], [0.055, 0.15, 0.055], "ceramic"),
    tube(INK, [x, y + 0.165, z], [0.015, 0.03, 0.015], "painted"),
  ]),
];
const LAMP_LIGHT: Part[] = FLAMES.flatMap(([x, y, z]) => [
  glow("cone", FLAME, [x, y + 0.21, z], [0.055, 0.11, 0.055], 1.7),
  glow("ball", 0xffd890, [x, y + 0.185, z], [0.045, 0.045, 0.045], 1.8),
]);

const GLASS = [0xc050e0, 0x5a70e8, 0xe05aa0, 0x8a60f0];
/** A lancet pane of stained glass lying on the rug, its point outwards. */
const pane = (layer: number, color: number, a: number, from: number, w: number, long: number): Part[] => {
  const at = (out: number): V3 => [Math.sin(a) * out, (layer - 0.5) * LAYER, -Math.cos(a) * out], point = w * 0.9;
  return [
    box(color, at(from + long / 2), [w, LAYER, long], "cloth", [0, -a, 0]),
    cone(color, at(from + long + point / 2 - 0.005), [w, point, LAYER], "cloth", [-Math.PI / 2, 0, -a]),
  ];
};
const RUG: Part[] = [
  mat(1, VELVET_DEEP, 2.58, 1.78),
  mat(2, GOLD, 2.46, 1.66),
  mat(3, NIGHT, 2.4, 1.6),
  ...fringe(1.32, 10, 0.17, GOLD),
  patch(4, SLATE, 0, 0, 1.52),
  ...Array.from({ length: 8 }, (_, i) => pane(5, GLASS[i % 4], (i / 8) * Math.PI * 2, 0.26, 0.17, 0.28)).flat(),
  ...around(8, (a, i) => patch(5, GLASS[(i + 2) % 4], Math.sin(a + Math.PI / 8) * 0.64, -Math.cos(a + Math.PI / 8) * 0.64, 0.08)),
  patch(5, PARCHMENT, 0, 0, 0.38),
  ...both((s) => [
    // a lancet window at each end
    mat(4, SLATE, 0.34, 0.9, s * 1.0, 0.12),
    cone(SLATE, [s * 1.0, 3.5 * LAYER, -0.48], [0.34, 0.3, LAYER], "cloth", [-Math.PI / 2, 0, 0]),
    mat(5, GLASS[s > 0 ? 1 : 2], 0.2, 0.72, s * 1.0, 0.14),
    cone(GLASS[s > 0 ? 1 : 2], [s * 1.0, 4.5 * LAYER, -0.33], [0.2, 0.22, LAYER], "cloth", [-Math.PI / 2, 0, 0]),
  ]),
];

/** A triangle seen from both sides, its point at `from` and its base at `to`. */
const membrane = (color: number, from: [number, number], to: [number, number], z: number, w: number): Part[] => {
  const dx = from[0] - to[0], dy = from[1] - to[1], at: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, z], turn = -Math.atan2(dx, dy), long = Math.hypot(dx, dy);
  return [cone(color, at, [w, long, 0.01], "stone", [0, 0, turn]), cone(color, at, [w, long, 0.01], "stone", [0, Math.PI, -turn])];
};

const GARGOYLE: Part[] = [
  // the pedestal
  stone([0, 0.04, 0], [0.62, 0.08, 0.62], SLATE),
  stone([0, 0.22, 0], [0.46, 0.3, 0.46], STONE),
  ...lancet(SLATE, 0, 0.1, 0.23, 0.24, 0.22, "stone", 0.1),
  stone([0, 0.4, 0], [0.58, 0.07, 0.58], PALE),
  // crouched body
  ball(PALE, [0, 0.62, -0.02], [0.34, 0.36, 0.3], "stone"),
  ...both((s) => [
    ball(PALE, [s * 0.15, 0.54, 0.0], [0.14, 0.2, 0.22], "stone"),
    stone([s * 0.13, 0.46, 0.15], [0.1, 0.06, 0.16], PALE),
    stone([s * 0.1, 0.56, 0.13], [0.07, 0.22, 0.07], PALE),
  ]),
  // head
  ball(PALE, [0, 0.9, 0.04], [0.3, 0.26, 0.26], "stone"),
  stone([0, 0.85, 0.17], [0.15, 0.09, 0.1], PALE),
  box(NIGHT, [0, 0.825, 0.222], [0.1, 0.015, 0.01], "painted"),
  ...both((s) => [
    glow("ball", MAGIC, [s * 0.065, 0.93, 0.16], [0.05, 0.06, 0.03], 1.6),
    cone(STONE, [s * 0.1, 1.07, 0.0], [0.07, 0.16, 0.07], "stone", [0, 0, -s * 0.4]),
    cone(PALE, [s * 0.17, 0.92, 0.02], [0.06, 0.14, 0.04], "stone", [0, 0, -s * 1.2]),
    // bat wings: a bone and the skin hanging from it
    beam(STONE, [s * 0.08, 0.7], [s * 0.24, 1.08], -0.15, 0.05, 0.05),
    beam(STONE, [s * 0.24, 1.08], [s * 0.38, 0.98], -0.15, 0.04, 0.04),
    ...membrane(SLATE, [s * 0.1, 0.7], [s * 0.3, 1.02], -0.15, 0.18),
    ...membrane(SLATE, [s * 0.38, 0.98], [s * 0.3, 0.82], -0.15, 0.12),
    ...[[0.33, 0.78], [0.26, 0.68], [0.17, 0.64]].flatMap(([x, y]) => membrane(SLATE, [s * 0.24, 1.06], [s * x, y], -0.15, 0.15)),
  ]),
  ...strand(PALE, [[0, 0.5, -0.14], [0.1, 0.47, -0.24], [0.22, 0.47, -0.2]], 0.07, 0.04, "stone"),
];

// ---- kitchen

/** The shared stone base of stove, sink and counter, with its top at 0.5. */
const base = (w: number): Part[] => [
  stone([0, 0.04, -0.02], [w - 0.04, 0.08, 0.66], SLATE),
  stone([0, 0.26, -0.02], [w - 0.06, 0.4, 0.64], STONE),
  stone([0, 0.475, 0], [w, 0.05, 0.76], PALE),
  stone([0, 0.6, -0.35], [w, 0.2, 0.06], SLATE),
  ...pair((s) => stone([s * (w / 2 - 0.05), 0.26, 0.3], [0.06, 0.4, 0.04], PALE)),
];
const door = (x: number, w = 0.5): Part[] => [
  ...lancet(PLANK, x, 0.1, 0.3, w, 0.32, "painted", 0.14),
  pull(x, 0.24, 0.312),
];

const FRIDGE: Part[] = [
  stone([0, 0.05, -0.02], [0.76, 0.1, 0.7], SLATE),
  stone([0, 0.66, -0.04], [0.7, 1.14, 0.62], STONE),
  stone([0, 1.26, -0.03], [0.78, 0.07, 0.7], PALE),
  gable(STONE, 0, 1.295, 0.26, 0.4, 0.06),
  ...both((s) => [
    stone([s * 0.33, 0.66, 0.27], [0.08, 1.14, 0.06], PALE),
    ...spire(s * 0.32, 1.295, 0.24, 0.1, 0.2),
    stone([s * 0.355, 0.66, -0.04], [0.02, 0.9, 0.4], SLATE),
  ]),
  // the vault door
  ...window(0x5a6ab0, PALE, 0, 0.16, 0.27, 0.46, 0.98, "metal"),
  ...[0.34, 0.74].map((y) => box(IRON, [0, y, 0.29], [0.42, 0.04, 0.02], "metal")),
  ring(GOLD, [0, 0.54, 0.3], [0.16, 0.3, 0.16], "metal", FLAT),
  gold([0, 0.54, 0.3], [0.03, 0.18, 0.03]),
  gold([0, 0.54, 0.3], [0.18, 0.03, 0.03]),
  glow("gem", 0x5ff0ff, [0, 0.94, 0.29], [0.08, 0.1, 0.04], 1.2),
  stone([0, 0.66, -0.355], [0.5, 0.9, 0.02], SLATE),
];

const STOVE: Part[] = [
  ...base(0.82),
  ...lancet(NIGHT, 0, 0.1, 0.3, 0.46, 0.32, "stone", 0.14),
  glow("cone", 0xff8a3c, [-0.07, 0.17, 0.318], [0.14, 0.13, 0.01], 1.5),
  glow("cone", 0xff8a3c, [0.07, 0.16, 0.318], [0.14, 0.11, 0.01], 1.5),
  glow("cone", FLAME, [0, 0.17, 0.324], [0.12, 0.13, 0.01], 1.7),
  box(IRON, [0, 0.2, 0.33], [0.4, 0.02, 0.015], "metal"),
  // the cauldron
  tube(IRON, [0, 0.51, 0.02], [0.5, 0.02, 0.5], "metal"),
  ball(IRON, [0, 0.65, 0.02], [0.5, 0.3, 0.5], "metal"),
  tube(0x6a5a88, [0, 0.78, 0.02], [0.46, 0.04, 0.46], "metal"),
  glow("tube", MAGIC, [0, 0.802, 0.02], [0.38, 0.01, 0.38], 1.2),
  glow("ball", 0xffa0f0, [0.07, 0.82, 0.06], [0.07, 0.06, 0.07], 1.4),
  glow("ball", 0xffa0f0, [-0.08, 0.815, -0.03], [0.05, 0.04, 0.05], 1.4),
  ...pair((s) => box(IRON, [s * 0.26, 0.73, 0.02], [0.05, 0.04, 0.1], "metal")),
  box(OAK, [0.12, 0.89, -0.06], [0.025, 0.24, 0.025], "painted", [0, 0, -0.5]),
  // a chimney behind
  stone([0, 0.8, -0.34], [0.3, 0.4, 0.08], STONE),
  gable(STONE, 0, 1.0, -0.34, 0.3, 0.08),
  ...lancet(SLATE, 0, 0.7, -0.3, 0.16, 0.36, "stone", 0.08),
];

const SINK: Part[] = [
  ...base(0.82),
  ...door(0),
  // the basin, with a raised rim of stone
  ...pair((s) => stone([0, 0.54, 0.06 + s * 0.2], [0.66, 0.08, 0.07], STONE)),
  ...pair((s) => stone([s * 0.295, 0.54, 0.06], [0.07, 0.08, 0.34], STONE)),
  box(0x5a8ae0, [0, 0.52, 0.06], [0.52, 0.02, 0.34], "ceramic"),
  // a spout from the wall behind
  stone([0, 0.78, -0.3], [0.3, 0.56, 0.1], STONE),
  gable(STONE, 0, 1.06, -0.3, 0.3, 0.1),
  ...lancet(SLATE, 0, 0.66, -0.25, 0.18, 0.46, "stone", 0.1),
  gold([0, 0.82, -0.16], [0.05, 0.05, 0.18]),
  gold([0, 0.79, -0.08], [0.05, 0.06, 0.05]),
  tube(0x8ac0ff, [0, 0.65, -0.08], [0.025, 0.24, 0.025], "ceramic"),
  tube(VELVET_LIGHT, [0.28, 0.54, -0.26], [0.08, 0.08, 0.08], "ceramic"),
];

const COUNTER: Part[] = [
  ...base(1.72),
  ...grid(3, 0.54).flatMap((x) => door(x, 0.42)),
  wood([-0.42, 0.51, 0.06], [0.54, 0.02, 0.34], OAK),
  ...loaf(-0.5, 0.52, 0.0, 0.2),
  ...loaf(-0.32, 0.52, 0.13, -0.3),
  ...goblet(0.18, 0.5, 0.12),
  ...goblet(0.34, 0.5, 0.04),
  // a jug
  ball(VELVET_DEEP, [0.6, 0.6, -0.08], [0.17, 0.2, 0.17], "ceramic"),
  tube(VELVET_DEEP, [0.6, 0.72, -0.08], [0.08, 0.08, 0.08], "ceramic"),
  box(VELVET_DEEP, [0.7, 0.62, -0.08], [0.03, 0.1, 0.03], "ceramic"),
  ...candle(-0.04, 0.5, -0.18, 0.14),
];

const TABLE: Part[] = [
  stone([0, 0.42, 0], [1.7, 0.06, 0.78], PALE),
  ...both((s) => [
    stone([s * 0.6, 0.2, 0], [0.14, 0.4, 0.5], STONE),
    stone([s * 0.6, 0.03, 0], [0.22, 0.06, 0.66], SLATE),
  ]),
  ...arch(SLATE, 0, 0.14, 0, 1.08, 0.24, 0.06, 0.1),
  velvet([0, 0.455, 0], [1.72, 0.01, 0.3], VELVET),
  ...pair((s) => velvet([s * 0.855, 0.38, 0], [0.012, 0.15, 0.3], VELVET)),
  // the feast
  ...both((s) => [
    plate(GOLD, s * 0.5, 0.45, 0.24, 0.2),
    ...goblet(s * 0.66, 0.45, -0.24),
  ]),
  plate(GOLD, 0, 0.46, 0, 0.34),
  ball(0xc87a40, [0, 0.53, 0], [0.24, 0.13, 0.18], "painted"),
  ...pair((s) => ball(0xc87a40, [s * 0.12, 0.52, 0.06], [0.08, 0.06, 0.06], "painted")),
  ...candle(-0.3, 0.46, -0.06, 0.14),
  ...candle(0.3, 0.46, -0.06, 0.14),
  ...around(3, (a) => ball(0xa040c0, [0.5 + Math.sin(a) * 0.03, 0.49, 0.24 + Math.cos(a) * 0.03], [0.06, 0.06, 0.06], "ceramic")),
  ball(0xe04a5a, [-0.5, 0.5, 0.24], [0.08, 0.08, 0.08], "ceramic"),
];

const CHAIR: Part[] = [
  ...legs(WOOD, 0.2, 0.2, 0.26, 0.06, "painted", 0.04),
  wood([0, 0.26, 0.04], [0.5, 0.05, 0.5], PLANK),
  cushion(VELVET, 0, 0.32, 0.06, 0.44, 0.05, 0.44),
  ...both((s) => [
    wood([s * 0.21, 0.6, -0.2], [0.06, 0.7, 0.06], WOOD),
    cone(GOLD, [s * 0.21, 1.0, -0.2], [0.06, 0.1, 0.06], "metal"),
    wood([s * 0.2, 0.1, 0.04], [0.03, 0.03, 0.4], WOOD),
  ]),
  wood([0, 0.62, -0.21], [0.38, 0.56, 0.04], PLANK),
  gable(PLANK, 0, 0.9, -0.21, 0.38, 0.04, "painted"),
  ...lancet(VELVET_DEEP, 0, 0.4, -0.19, 0.26, 0.6, "cloth", 0.13),
  ...moon(0, 0.82, -0.172, 0.09, PARCHMENT, VELVET_DEEP),
];

export const CASTLE: SetModels = {
  models: {
    "castle-bed": BED, "castle-nightstand": NIGHTSTAND, "castle-wardrobe": WARDROBE, "castle-dresser": DRESSER, "castle-desk": DESK,
    "castle-sofa": SOFA, "castle-armchair": ARMCHAIR, "castle-coffee-table": COFFEE, "castle-shelf": SHELF, "castle-lamp": LAMP,
    "castle-rug": RUG, "castle-decor": GARGOYLE, "castle-fridge": FRIDGE, "castle-stove": STOVE, "castle-sink": SINK,
    "castle-counter": COUNTER, "castle-table": TABLE, "castle-chair": CHAIR,
  },
  lights: { "castle-lamp": LAMP_LIGHT },
  pools: { "castle-lamp": [0xffa860, 3, 0.4] },
  rolls: { "castle-rug": [0.32, VELVET_DEEP, GOLD] },
};
