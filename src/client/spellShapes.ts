/**
 * What the effects of Tricks and Gear are made of: small things cut from a few flat planes, like everything on the table, made in code
 * because the asset folder is full. Pure data without PixiJS, `spellStage.ts` draws it. A shape is about 1 tall around 0, 0, 0 and faces +Z.
 *
 * Shapes in `TINTED` are light and matter in the color of whoever uses them: their own colors are only grays, from its shadow (`DARK`)
 * over the color itself (`MID`) to nearly white (`PALE`). All others are things with colors of their own.
 * `way` says for each corner when it's drawn, 0 to 1, as a shape shows or vanishes bit by bit. From the bottom up if not given.
 */
export type Point = [number, number, number];
type Flat = [number, number];
export interface Face { at: [Point, Point, Point]; color: number; way?: Point; }

const DARK = 0x303030, DIM = 0x585858, MID = 0x808080, LIGHT = 0xb0b0b0, PALE = 0xf4f4f4;
const TAU = Math.PI * 2;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const spin = (r: number, angle: number): Flat => [Math.cos(angle) * r, Math.sin(angle) * r];

// ---------------------------------------------------------------- tools

const quad = (a: Point, b: Point, c: Point, d: Point, color: number, way?: [number, number, number, number]): Face[] => [
  { at: [a, b, c], color, way: way && [way[0], way[1], way[2]] }, { at: [a, c, d], color, way: way && [way[0], way[2], way[3]] },
];
/** Moves, sizes and turns faces, around x, then y, then z. */
function put(faces: Face[], [x, y, z]: Point = [0, 0, 0], size: number | Point = 1, [rx, ry, rz]: Point = [0, 0, 0]): Face[] {
  const [sx, sy, sz] = typeof size === "number" ? [size, size, size] : size;
  const [cx, cy, cz, kx, ky, kz] = [Math.cos(rx), Math.cos(ry), Math.cos(rz), Math.sin(rx), Math.sin(ry), Math.sin(rz)];
  const move = ([px, py, pz]: Point): Point => {
    const a = px * sx, b = py * sy, c = pz * sz;
    const b1 = b * cx - c * kx, c1 = b * kx + c * cx, a2 = a * cy + c1 * ky, c2 = c1 * cy - a * ky;
    return [a2 * cz - b1 * kz + x, a2 * kz + b1 * cz + y, c2 + z];
  };
  return faces.map((face) => ({ ...face, at: face.at.map(move) as Face["at"] }));
}
const around = (count: number, make: (angle: number, i: number) => Face[]) => range(count).flatMap((i) => make((i / count) * TAU, i));
/** Shows from the bottom up, whatever its parts say. */
const upward = (faces: Face[]): Face[] => faces.map(({ at, color }) => ({ at, color }));
const both = (faces: Face[]) => [...faces, ...put(faces, [0, 0, 0], [-1, 1, 1])];
const mirrored = (half: Flat[]): Flat[] => [...half, ...half.slice(1, -1).reverse().map(([x, y]): Flat => [-x, y])];
/** Cut like a gem: this outline rises to a point in the middle, in front and behind. */
const cut = (outline: Flat[], deep: number, color: number, [mx, my]: Flat = [0, 0], back = true): Face[] => outline.flatMap(([x, y], i) => {
  const [u, v] = outline[(i + 1) % outline.length], a: Point = [x, y, 0], b: Point = [u, v, 0];
  return [{ at: [a, b, [mx, my, deep / 2]], color } as Face, ...(back ? [{ at: [b, a, [mx, my, -deep / 2]], color } as Face] : [])];
});
/** A plate with this outline. */
const slab = (outline: Flat[], deep: number, color: number, edge = color): Face[] => outline.flatMap(([x, y], i) => {
  const [u, v] = outline[(i + 1) % outline.length], z = deep / 2;
  return [{ at: [[x, y, z], [u, v, z], [0, 0, z]], color }, { at: [[u, v, -z], [x, y, -z], [0, 0, -z]], color }, ...quad([x, y, z], [x, y, -z], [u, v, -z], [u, v, z], edge)] as Face[];
});
const box = (w: number, h: number, d: number, color: number, side = color): Face[] => slab([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, color, side);
/** Turned on a lathe: [radius, height] from one end to the other, with one color or one for each step. */
const lathe = (profile: Flat[], sides: number, color: number | number[], part = 1): Face[] => range(profile.length - 1).flatMap((i) => range(sides).flatMap((s) => {
  const [r, y] = profile[i], [q, u] = profile[i + 1], from = (s / sides) * TAU * part, to = ((s + 1) / sides) * TAU * part, tone = typeof color === "number" ? color : color[i % color.length];
  const at = (radius: number, high: number, angle: number): Point => [Math.sin(angle) * radius, high, Math.cos(angle) * radius];
  if (r === 0) { return [{ at: [at(0, y, 0), at(q, u, to), at(q, u, from)], color: tone }] as Face[]; }
  if (q === 0) { return [{ at: [at(r, y, from), at(r, y, to), at(0, u, 0)], color: tone }] as Face[]; }
  return quad(at(r, y, from), at(r, y, to), at(q, u, to), at(q, u, from), tone);
}));
const ball = (r: number, color: number, tall = 1, sides = 7): Face[] => lathe([[0, -r * tall], [r * 0.72, -r * tall * 0.68], [r, 0], [r * 0.72, r * tall * 0.68], [0, r * tall]], sides, color);
const hoop = (r: number, thick: number, color: number, sides = 14, part = 1): Face[] => lathe([[r - thick, 0], [r, -thick], [r + thick, 0], [r, thick], [r - thick, 0]], sides, color, part);
/** A stem or a wire through these points. It grows from the first to the last. */
function rod(points: Point[], thick: number | ((t: number) => number), color: number, sides = 4): Face[] {
  const wide = typeof thick === "number" ? () => thick : thick, last = points.length - 1;
  const rings = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(last, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(d[0], d[1], d[2]) || 1, [x, y, z] = d.map((v) => v / long);
    // any direction across, then the one across both
    const [ax, ay, az] = Math.abs(y) < 0.9 ? [z, 0, -x] : [0, -z, y], n = Math.hypot(ax, ay, az) || 1, u = [ax / n, ay / n, az / n], v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
    return range(sides).map((s): Point => { const [c, k] = spin(wide(i / last), (s / sides) * TAU); return [p[0] + u[0] * c + v[0] * k, p[1] + u[1] * c + v[1] * k, p[2] + u[2] * c + v[2] * k]; });
  });
  return range(last).flatMap((i) => range(sides).flatMap((s) => quad(rings[i][s], rings[i][(s + 1) % sides], rings[i + 1][(s + 1) % sides], rings[i + 1][s], color, [i / last, i / last, (i + 1) / last, (i + 1) / last])));
}
/** A flat band through these points, as wide as `wide` says, reaching `across`. Its two halves can have two colors. */
const band = (points: Point[], wide: (t: number) => number, across: (t: number) => Point, colors: [number, number]): Face[] => range(points.length - 1).flatMap((i) => {
  const last = points.length - 1, t = i / last, u = (i + 1) / last;
  const at = (n: number, side: number): Point => { const p = points[n], k = n / last, w = wide(k) * side, d = across(k); return [p[0] + d[0] * w, p[1] + d[1] * w, p[2] + d[2] * w]; };
  return [...quad(at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0), colors[0], [t, t, u, u]), ...quad(at(i, 0), at(i, -1), at(i + 1, -1), at(i + 1, 0), colors[1], [t, t, u, u])];
});
/** Part of a flat ring, between two radii and two angles. It's drawn along its angle. */
const arc = (inner: number, outer: number, from: number, to: number, color: number, steps = 6, way: Flat = [from / TAU, to / TAU]): Face[] => range(steps).flatMap((i) => {
  const a = from + ((to - from) * i) / steps, b = from + ((to - from) * (i + 1)) / steps, [t, u] = [i, i + 1].map((n) => way[0] + ((way[1] - way[0]) * n) / steps);
  return quad([...spin(inner, a), 0], [...spin(outer, a), 0], [...spin(outer, b), 0], [...spin(inner, b), 0], color, [t, t, u, u]);
});
/** A flat figure, all of it drawn at the moment `when`, from the middle out. */
const mark = (outline: Flat[], color: number, when: number, middle: Flat = [0, 0]): Face[] => outline.map((p, i) => ({ at: [[...middle, 0], [...p, 0], [...outline[(i + 1) % outline.length], 0]], color, way: [when, when + 0.12, when + 0.12] }));
const rays = (count: number, long: number, short: number, turn = 0): Flat[] => range(count * 2).map((i) => spin(i % 2 ? short : long, turn + (i / (count * 2)) * TAU));
const crescent = (r: number, bite: number, aside: number, steps = 9): Flat[] => {
  // where the two circles meet
  const x = (r * r - bite * bite + aside * aside) / (2 * aside), a = Math.acos(x / r), b = Math.acos((x - aside) / bite);
  return [...range(steps + 1).map((i) => spin(r, a + ((TAU - 2 * a) * i) / steps)), ...range(steps - 1).map((i): Flat => { const [u, v] = spin(bite, TAU - b - ((TAU - 2 * b) * (i + 1)) / steps); return [u + aside, v]; })];
};
/** A crescent moon: `crescent` can't be filled from its middle, which is in the bite. With `when` it's flat, for a sign. */
const sickle = (r: number, bite: number, aside: number, deep: number, color: number, edge = color, when = 0): Face[] => {
  const x = (r * r - bite * bite + aside * aside) / (2 * aside), a = Math.acos(x / r), b = Math.acos((x - aside) / bite), steps = 12;
  const rim = (n: number, z: number): Point => [...spin(r, a + ((TAU - 2 * a) * n) / steps), z], hollow = (n: number, z: number): Point => { const [u, v] = spin(bite, b + ((TAU - 2 * b) * n) / steps); return [u + aside, v, z]; };
  return range(steps).flatMap((i) => {
    const z = deep / 2, j = i + 1;
    if (when) { const [s, t] = [i, j].map((n) => when + (0.2 * n) / steps); return quad(rim(i, 0), rim(j, 0), hollow(j, 0), hollow(i, 0), color, [s, t, t, s]); }
    return [...quad(rim(i, z), rim(j, z), hollow(j, z), hollow(i, z), color), ...quad(rim(j, -z), rim(i, -z), hollow(i, -z), hollow(j, -z), color), ...quad(rim(i, -z), rim(j, -z), rim(j, z), rim(i, z), edge), ...quad(hollow(j, -z), hollow(i, -z), hollow(i, z), hollow(j, z), edge)];
  });
};

// ---------------------------------------------------------------- parts used more than once

/** A leaf, a petal or a feather: folded along the middle, one half in its own shade. */
const fold = (half: Flat[], lift: number, colors: [number, number], curl = 0): Face[] => range(half.length - 1).flatMap((i) => {
  const [x, y] = half[i], [u, v] = half[i + 1], bend = (h: number) => (h + 0.5) ** 2 * curl, mid = (h: number): Point => [0, h, bend(h)];
  return [1, -1].flatMap((s, k) => quad(mid(y), [x * s, y, x * lift + bend(y)], [u * s, v, u * lift + bend(v)], mid(v), colors[k]));
});
const LEAF: Flat[] = [[0, -0.5], [0.17, -0.25], [0.23, 0.02], [0.13, 0.3], [0, 0.5]], PETAL: Flat[] = [[0.03, -0.5], [0.2, -0.12], [0.29, 0.2], [0.2, 0.42], [0, 0.5]], SEPAL: Flat[] = [[0.03, -0.5], [0.15, -0.2], [0.22, 0.06], [0.14, 0.32], [0, 0.5]];
/** A flower that looks up: `count` petals in each ring, from outside in, each ring steeper than the last. */
const flower = (rings: { count: number; long: number; tilt: number; color: [number, number]; when?: number }[], heart: number, outline = PETAL, curl = 0.22): Face[] => [
  ...rings.flatMap(({ count, long, tilt, color, when }, n) => around(count, (a, i) => {
    const petal = put(put(fold(outline, 0.5, color, curl), [0, long * 0.5, 0], [long * 1.15, long, long]), [0, 0.02 * n, 0], 1, [Math.PI / 2 - tilt, a + n * 0.4, 0]);
    // whole flowers open petal by petal
    return when === undefined ? petal : petal.map((face) => ({ ...face, way: [when, when, when].map((w) => w + (i / count) * 0.2) as Point }));
  })),
  ...put(ball(0.13, heart, 0.8), [0, 0.09, 0]),
];
const blade = (long: number, wide: number, light: number, dark: number): Face[] => {
  const half: Flat[] = [[0, 0], [wide, 0], [wide, long * 0.82], [0, long]];
  return [1, -1].flatMap((side) => range(3).slice(1).flatMap((i) => [1, -1].flatMap((s) => quad([0, half[i][1], side * wide * 0.4], [half[i][0] * s, half[i][1], 0], [half[i + 1][0] * s, half[i + 1][1], 0], [0, half[i + 1][1], side * wide * 0.4], s > 0 ? light : dark))));
};
const cup = (body: number, trim: number, drink: number): Face[] => [
  ...lathe([[0, -0.3], [0.2, -0.3], [0.32, 0.06], [0.36, 0.26]], 9, [trim, body, body]), ...lathe([[0.36, 0.26], [0.38, 0.3], [0.31, 0.3], [0.3, 0.22], [0, 0.22]], 9, [trim, trim, trim, drink]),
  ...rod([[0.3, 0.18, 0], [0.5, 0.16, 0], [0.52, -0.02, 0], [0.28, -0.1, 0]], 0.045, trim),
];
/** Tongues of light coming off something hot. */
const TONGUE: Flat[] = [[0, -0.5], [0.21, -0.32], [0.25, -0.08], [0.13, 0.12], [0.17, 0.26], [0.02, 0.56], [-0.06, 0.24], [-0.17, 0.14], [-0.25, -0.12], [-0.18, -0.36]];
const tongue = (color: number, heart: number): Face[] => [...cut(TONGUE, 0.22, color, [0, -0.18]), ...put(cut(TONGUE, 0.3, heart, [0, -0.18]), [0, -0.12, 0.02], [0.5, 0.52, 1])];
const envelope = (paper: number, flap: number, lines: number, seal: number): Face[] => [
  ...box(1, 0.66, 0.06, paper), ...put(slab([[-0.5, 0.17], [0, -0.17], [0.5, 0.17]], 0.03, flap), [0, 0.16, 0.045]), ...both(rod([[0.49, -0.32, 0.04], [0.06, 0, 0.05]], 0.012, lines, 3)), ...put(slab(range(7).map((i) => spin(0.1, (i / 7) * TAU)), 0.05, seal), [0, -0.03, 0.08]),
];
const wing = (color: number, light: number): Face[] => range(4).flatMap((i) => put(fold(LEAF, 0.2, [light, color]), [0.12 + i * 0.13, 0.12 - i * 0.05, -0.03 * i], [0.6, 0.5 - i * 0.07, 0.5], [0, 0, -0.25 - i * 0.32]));
const barrel = (body: number, trim: number): Face[] => [...lathe([[0, 0.36], [0.24, 0.36], [0.27, 0.3], [0.31, 0], [0.36, -0.3], [0.38, -0.36], [0.3, -0.36]], 9, [body, trim, body, body, trim, trim]), ...lathe([[0.31, 0.03], [0.345, 0], [0.33, -0.06]], 9, trim)];

/** A revolver from the side, its barrel to the right. `modern` has a plain barrel and a lit cell instead of the chamber's six holes. */
const revolver = (steel: number, light: number, grip: number, neon: number, modern = false): Face[] => [
  ...put(box(0.62, 0.11, 0.1, light, steel), [0.23, 0.2, 0]), ...put(box(0.5, 0.05, 0.11, neon), [0.2, 0.2, 0]), ...put(box(0.4, 0.06, 0.07, steel), [0.12, 0.1, 0]), ...put(box(0.05, 0.07, 0.05, neon), [0.5, 0.28, 0]),
  ...(modern ? [...put(box(0.26, 0.2, 0.15, steel, light), [-0.1, 0.16, 0]), ...put(box(0.17, 0.08, 0.17, neon), [-0.1, 0.17, 0])]
    : [...put(lathe([[0, -0.13], [0.12, -0.12], [0.14, 0], [0.12, 0.12], [0, 0.13]], 8, [steel, light, light, steel]), [-0.09, 0.16, 0], 1, [0, 0, Math.PI / 2]), ...[-0.07, 0, 0.07].flatMap((y) => put(box(0.17, 0.025, 0.05, neon), [-0.09, 0.16 + y, 0.13 - Math.abs(y) * 0.5]))]),
  ...put(box(0.14, 0.2, 0.09, steel, light), [-0.27, 0.17, 0]), ...put(box(0.05, 0.12, 0.05, light), [-0.36, 0.28, 0], 1, [0, 0, 0.5]), ...put(slab([[-0.09, 0.2], [0.09, 0.22], [0.07, -0.1], [0.13, -0.28], [-0.1, -0.28]], 0.11, grip, light), [-0.33, -0.1, 0], 1, [0, 0, -0.35]),
  ...put(hoop(0.08, 0.016, light, 9), [-0.14, -0.02, 0], 1, [Math.PI / 2, 0, 0]),
];
/** A western hat, its brim curled up at the sides. */
const outlawhat = (felt: number, shade: number, trim: number): Face[] => [...lathe([[0.2, -0.17], [0.52, -0.2], [0.55, -0.18], [0.5, -0.15], [0.25, -0.12]], 14, [shade, trim, felt, felt]), ...lathe([[0.25, -0.13], [0.25, -0.04]], 14, trim), ...lathe([[0.25, -0.04], [0.23, 0.16], [0.16, 0.3], [0, 0.22]], 14, [felt, felt, shade])]
  .map((face) => ({ ...face, at: face.at.map(([x, y, z]): Point => [x, y + Math.max(0, Math.abs(x) - 0.2) ** 1.5 * 1.35, z * 0.86]) as Face["at"] }));
/** A machine horse at full gallop, to the right. */
const horse = (body: number, light: number, mane: number): Face[] => [
  ...put(lathe([[0, -0.3], [0.13, -0.24], [0.12, 0.05], [0.15, 0.22], [0, 0.3]], 7, [body, light, body, body]), [0, 0.04, 0], 1, [0, 0, -Math.PI / 2]), ...rod([[0.22, 0.08, 0], [0.34, 0.24, 0], [0.4, 0.36, 0]], (t) => 0.1 - t * 0.03, body, 6), ...rod([[0.38, 0.38, 0], [0.52, 0.25, 0], [0.58, 0.2, 0]], (t) => 0.075 - t * 0.03, light, 5),
  ...[-0.05, 0.05].flatMap((z) => [...rod([[0.22, 0, z], [0.4, -0.08, z], [0.5 + z, -0.26, z]], (t) => 0.05 - t * 0.02, light, 4), ...rod([[-0.24, 0.02, z], [-0.34, -0.14, z], [-0.52 + z, -0.24, z]], (t) => 0.06 - t * 0.03, light, 4)]), ...cut([[0.18, 0.14], [0.4, 0.46], [0.3, 0.44], [0.16, 0.36], [0.1, 0.2]], 0.06, mane, [0.24, 0.3]), ...cut([[-0.28, 0.1], [-0.42, 0.22], [-0.62, 0.16], [-0.44, 0.08]], 0.06, mane, [-0.42, 0.15]), ...put(ball(0.02, 0xffffff, 1, 5), [0.45, 0.35, 0.07]),
];
const SPADE: Flat[] = [[0, 0.25], [0.18, 0.02], [0.13, -0.1], [0.03, -0.05], [0.07, -0.2], [-0.07, -0.2], [-0.03, -0.05], [-0.13, -0.1], [-0.18, 0.02]];
/** The front of a playing card, with this sign on it. */
const face = (sign: Flat[], color: number): Face[] => [...box(0.7, 1, 0.04, 0xb8a0ff, 0xff8ae0), ...put(mark([[-0.31, 0.46], [0.31, 0.46], [0.31, -0.46], [-0.31, -0.46]], 0xf8f0ff, 0), [0, 0, 0.024]), ...put([...mark([[-0.31, 0.46], [0.31, 0.46], [0.31, -0.46], [-0.31, -0.46]], 0x3a1f78, 0), ...put(mark(rays(5, 0.24, 0.11, Math.PI / 2), 0xffc24a, 0), [0, 0, 0.008]), ...[1, -1].flatMap((n) => put(mark(rays(4, 0.09, 0.03), 0xff8ae0, 0), [0, 0.35 * n, 0.008]))], [0, 0, -0.024], 1, [0, Math.PI, 0]), ...(sign.length ? [...put(mark(sign, color, 0), [0, 0, 0.03]), ...[1, -1].flatMap((s) => put(mark(sign, color, 0), [-0.23 * s, 0.34 * s, 0.03], 0.32, [0, 0, s > 0 ? 0 : Math.PI]))] : [])];

/** A card of a royal flush: its letter in strokes over a small spade. */
const royal = (strokes: [Flat, Flat][]): Face[] => [...face([], 0), ...put(strokes.flatMap(([[ax, ay], [bx, by]]) => { const long = Math.hypot(bx - ax, by - ay) + 0.045; return put(box(0.058, long, 0.016, 0x6a1fc8, 0xff4fb8), [(ax + bx) / 2, (ay + by) / 2, 0], 1, [0, 0, Math.atan2(ax - bx, by - ay)]); }), [0, 0.1, 0.034], [1.25, 1.25, 1]), ...put(mark(SPADE, 0xff3c9a, 0), [0, -0.29, 0.03], 0.5)];

/** The sign of each planet, drawn on the table in light. */
const seal = (figures: Face[], thin = 0.03): Face[] => [...arc(1 - thin * 1.6, 1, 0, TAU, LIGHT, 32), ...arc(0.86, 0.86 + thin * 0.7, 0, TAU, MID, 32), ...figures];

const HELIX = (turns: number, steps: number, r: (t: number) => number, rise = 1): Point[] => range(steps + 1).map((i) => { const t = i / steps, [x, z] = spin(r(t), t * turns * TAU); return [x, (t - 0.5) * rise, z]; });

// ---------------------------------------------------------------- shapes

const make = {
  // ---- light and matter, in the color of whoever uses them ----
  // Echoes silhouettes for crowds and shoals. Only the glow varies within a batch.
  votary: () => [
    ...lathe([[0, -0.48], [0.23, -0.46], [0.105, 0.1], [0.18, 0.22], [0.06, 0.28]], 7, [DIM, MID, LIGHT, DIM]),
    ...put(ball(0.10, LIGHT, 1.22, 7), [0, 0.375, 0]),
    ...put(box(0.14, 0.028, 0.032, PALE), [0, 0.37, 0.086]),
    ...put(hoop(0.13, 0.022, PALE, 12), [0, 0.27, 0]),
  ],
  rayfish: () => [
    ...both(cut([[0, 0.39], [0.63, 0.2], [0.23, -0.01], [0, -0.28]], 0.04, MID, [0.18, 0.08])),
    ...put(ball(0.1, LIGHT, 3.2, 5), [0, 0.065, 0.03]),
    ...rod([[0, -0.18, 0], [0.04, -0.41, 0.02], [-0.09, -0.6, 0.03]], 0.017, PALE),
  ],
  flame: () => tongue(MID, PALE),
  shard: () => lathe([[0, -0.5], [0.13, -0.22], [0.17, 0.12], [0, 0.5]], 5, [DIM, MID, LIGHT]),
  leaf: () => fold(LEAF, 0.5, [LIGHT, MID], 0.12),
  petal: () => fold(PETAL, 0.45, [LIGHT, MID], 0.2),
  star: () => [...cut(rays(4, 0.5, 0.11, Math.PI / 2), 0.2, LIGHT), ...put(cut(rays(4, 0.5, 0.11, Math.PI / 2), 0.3, PALE), [0, 0, 0.01], 0.55)],
  drop: () => lathe([[0, -0.42], [0.22, -0.28], [0.27, -0.06], [0.12, 0.24], [0, 0.54]], 6, [DIM, MID, MID, LIGHT]),
  spike: () => cut([[0, -0.5], [0.12, -0.2], [0, 0.6], [-0.12, -0.2]], 0.24, LIGHT, [0, -0.2]),
  thorn: () => rod([[0, -0.5, 0], [0.05, -0.2, 0], [0.02, 0.1, 0], [-0.12, 0.38, 0], [-0.3, 0.5, 0]], (t) => 0.13 * (1 - t) + 0.004, MID, 5),
  bubble: () => [...hoop(0.46, 0.02, LIGHT, 12), ...put(hoop(0.46, 0.02, PALE, 12), [0, 0, 0], 1, [Math.PI / 2, 0, 0.4]), ...put(cut(rays(4, 0.16, 0.04), 0.06, PALE), [-0.18, 0.2, 0.3])],
  chevron: () => slab([[-0.5, -0.26], [-0.5, 0.02], [0, 0.4], [0.5, 0.02], [0.5, -0.26], [0, 0.1]], 0.12, LIGHT, DIM),
  /** The stroke of a blade: a thin crescent around 0, 0, white where it's sharp. */
  crescent: () => { const steps = 16, from = -1.25, wide = 2.5; return range(steps).flatMap((i) => { const at = (n: number, k: number): Point => { const t = n / steps, w = 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.85; return [...spin(1 - w * k, from + wide * t), 0]; }; const ways: [number, number, number, number] = [i / steps, i / steps, (i + 1) / steps, (i + 1) / steps]; return [...quad(at(i, 0), at(i, 0.38), at(i + 1, 0.38), at(i + 1, 0), LIGHT, ways), ...quad(at(i, 0.38), at(i, 1), at(i + 1, 1), at(i + 1, 0.38), MID, ways)]; }); },
  /** Wind that goes up around something, 1 wide and 1 high. */
  swirl: () => band(HELIX(1.35, 26, (t) => 0.5 - 0.12 * t), (t) => 0.07 * Math.sin(Math.PI * t) ** 0.7, () => [0, 1, 0], [LIGHT, MID]),
  /** A vine with leaves, up around something. */
  vine: () => { const points = HELIX(1.5, 24, (t) => 0.5 - 0.16 * t); return [...rod(points, (t) => 0.045 * (1 - t) + 0.008, DIM, 4), ...[4, 8, 12, 16, 20, 23].flatMap((n) => { const [x, y, z] = points[n]; return put(fold(LEAF, 0.4, [LIGHT, MID]), [x * 1.18, y + 0.05, z * 1.18], 0.24 - n * 0.004, [0, Math.atan2(x, z), 0.5]).map((face) => ({ ...face, way: [n / 24, n / 24, n / 24] as Point })); })]; },
  /** From 0, 0, 0 to 1, 0, 0, over a hill. */
  bow: () => band(range(19).map((i): Point => [i / 18, Math.sin((i / 18) * Math.PI) * 0.36, 0]), (t) => 0.035 + 0.02 * Math.sin(t * Math.PI), () => [0, 0.45, 0.9], [LIGHT, MID]),
  link: () => rod(range(9).map((i): Point => { const [x, y] = spin(1, (i / 8) * TAU); return [x * 0.28, y * 0.5, 0]; }), 0.1, MID, 4),
  ray: () => cut([[0, 0], [0.026, 0.14], [0, 1], [-0.026, 0.14]], 0.05, LIGHT, [0, 0.14]),
  plate: () => cut([[-0.32, 0.42], [0, 0.5], [0.32, 0.42], [0.3, -0.08], [0, -0.5], [-0.3, -0.08]], 0.24, MID, [0, 0.08]),
  /** A round wall without top and bottom, for light that stands or runs out. `way` is its height. */
  wall: () => lathe([[1, 0], [1, 1]], 28, MID),
  /** Lies around something: a hoop of light. */
  hoop: () => hoop(0.48, 0.012, LIGHT, 28),
  /** A flat round, for a dark sun or a pool. */
  disc: () => range(28).map((i): Face => ({ at: [[0, 0, 0], [...spin(1, (i / 28) * TAU), 0], [...spin(1, ((i + 1) / 28) * TAU), 0]], color: MID, way: [0, 1, 1] })),
  corona: () => [...range(22).flatMap((i) => { const a = (i / 22) * TAU, long = i % 2 ? 1.18 : i % 4 ? 1.42 : 1.8; return [{ at: [[...spin(0.98, a - 0.13), 0], [...spin(0.98, a + 0.13), 0], [...spin(long, a + (i % 3 - 1) * 0.05), 0]], color: i % 2 ? MID : LIGHT, way: [0, 0, 1] } as Face]; }), ...arc(0.96, 1.05, 0, TAU, PALE, 32, [0, 0])],
  "seal-cindra": () => seal([...around(8, (a, i) => put(mark([[-0.1, 0], [0.1, 0], [0.03, 0.2], [0.06, 0.34], [-0.05, 0.2]], i % 2 ? LIGHT : PALE, i / 8, [0, 0.08]), [...spin(1.02, a), 0], 1, [0, 0, a - Math.PI / 2])), ...mark(rays(4, 0.66, 0.16), MID, 0.3), ...mark(rays(4, 0.4, 0.12, Math.PI / 4), PALE, 0.55)]),
  "seal-vitrix": () => seal([...around(6, (a, i) => [...put(mark([[-0.025, 0], [0.025, 0], [0.02, 0.78], [0, 0.84], [-0.02, 0.78]], PALE, i / 8, [0, 0.3]), [0, 0, 0], 1, [0, 0, a]), ...[0.4, 0.6].flatMap((r) => both(mark([[0, r], [0.14, r + 0.13], [0.12, r + 0.17], [0, r + 0.06]], LIGHT, i / 8 + 0.1, [0.05, r + 0.06]))).flatMap((face) => put([face], [0, 0, 0], 1, [0, 0, a]))]), ...arc(0.24, 0.29, 0, TAU, LIGHT, 6)]),
  "seal-mosshara": () => seal([...around(8, (a, i) => put(mark([[0, 0.24], [0.13, 0.46], [0.1, 0.68], [0, 0.82], [-0.1, 0.68], [-0.13, 0.46]], i % 2 ? MID : LIGHT, i / 9, [0, 0.52]), [0, 0, 0], 1, [0, 0, a])), ...around(8, (a, i) => put(mark(range(5).map((n) => spin(0.045, (n / 5) * TAU)), PALE, i / 9), [...spin(0.72, a + Math.PI / 8), 0])), ...arc(0.14, 0.2, 0, TAU, PALE, 10)]),
  "seal-nocthra": () => seal([...sickle(0.56, 0.48, 0.2, 0, LIGHT, LIGHT, 0.2), ...around(7, (a, i) => put(mark(rays(4, i % 2 ? 0.07 : 0.12, 0.025, 0.4), PALE, i / 8), [...spin(0.72, a + 0.2), 0])), ...put(mark(rays(4, 0.2, 0.045, Math.PI / 2), PALE, 0.6), [0.2, 0.02, 0])]),
  "seal-cafe": () => seal([...around(12, (a, i) => put(mark(range(7).map((n): Flat => { const [x, y] = spin(1, (n / 7) * TAU); return [x * 0.05, y * 0.085]; }), i % 3 ? MID : PALE, i / 13), [...spin(0.73, a), 0], 1, [0, 0, a])), ...[0.42, 0.28, 0.15].flatMap((r, i) => [...arc(r - 0.03, r + 0.03, -0.5, Math.PI + 0.5, i % 2 ? LIGHT : PALE, 10, [0.1 + i * 0.2, 0.5 + i * 0.2])])]),
  /** Turns heads: three arms winding into the middle. */
  spiral: () => around(3, (turn, n) => put(band(range(29).map((i): Point => { const t = i / 28; return [...spin(1 - t * 0.97, t * TAU * 1.15), 0]; }), (t) => 0.06 * (1 - t * 0.7), (t) => { const [x, y] = spin(1, t * TAU * 1.15); return [x, y, 0]; }, n === 1 ? [PALE, LIGHT] : [LIGHT, MID]), [0, 0, 0], 1, [0, 0, turn])),
  mandala: () => [...seal([], 0.02), ...[[16, 0.98, 0.66, DIM], [12, 0.78, 0.44, MID], [8, 0.56, 0.2, LIGHT]].flatMap(([count, long, short, color], n) => around(count, (a, i) => [...put([1, -1].flatMap((s) => band([[0, short, 0], [s * 0.42 / count * 6 * 0.24, (short + long) / 2, 0], [0, long, 0]], () => 0.012, () => [1, 0, 0], [PALE, color])), [0, 0, 0], 1, [0, 0, a + (n % 2) * 0.2]).map((face) => ({ ...face, way: [i / count, i / count, i / count + 0.1] as Point }))]))],
  /** Knots of a net over something, half a ball. */
  net: () => { const at = (a: number, h: number): Point => { const up = (h * Math.PI) / 2; return [Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)]; }; return [1, -1].flatMap((s) => around(9, (a) => rod(range(7).map((i) => at(a + (s * i * TAU) / 24, i / 7.4)), 0.016, s > 0 ? LIGHT : MID, 3))).concat(hoop(1, 0.028, PALE, 24)); },
  /** A strip of light with a zigzag at its lower end. */
  bar: () => box(0.2, 1, 0.12, LIGHT, DIM),
  block: () => box(0.8, 0.8, 0.8, LIGHT, MID),
  cloth: () => range(9).flatMap((i) => { const x = (n: number) => (n - 4.5) / 9, z = (n: number) => (n % 2 ? 0.05 : -0.05); return quad([x(i) * 0.8, -0.5, z(i)], [x(i + 1) * 0.8, -0.5, z(i + 1)], [x(i + 1), 0.5, z(i + 1)], [x(i), 0.5, z(i)], i % 2 ? MID : DIM); }),
  /** A jackal of shadow, upright. */
  /** The ghost of a fighter in a hood and a long coat, aiming to its right. */
  gunslinger: () => upward([...mark(mirrored([[0, 0.5], [0.05, 0.475], [0.085, 0.41], [0.08, 0.335], [0.11, 0.30], [0.185, 0.27], [0.20, 0.20], [0.165, 0.02], [0.105, -0.06], [0.205, -0.42], [0.115, -0.365], [0.095, -0.5], [0.025, -0.5], [0, -0.2]]), MID, 0), ...put(box(0.24, 0.06, 0.05, LIGHT, MID), [0.22, 0.17, 0.02]), ...put(box(0.40, 0.032, 0.03, PALE), [0.36, 0.185, 0.03]), ...put(box(0.03, 0.08, 0.03, PALE), [0.25, 0.14, 0.03]), ...put(box(0.10, 0.055, 0.03, PALE), [0.14, 0.175, 0.03]), ...both(put(mark([[-0.022, 0], [0, 0.012], [0.022, 0], [0, -0.012]], PALE, 0), [0.032, 0.40, 0.012])), ...put(mark([[-0.17, 0.02], [0.17, 0.02], [0.17, -0.012], [-0.17, -0.012]], LIGHT, 0), [0, 0.005, 0.008])]),
  tombstone: () => [...slab([[-0.3, -0.5], [-0.3, 0.22], [-0.17, 0.44], [0, 0.5], [0.17, 0.44], [0.3, 0.22], [0.3, -0.5]], 0.16, MID, DIM), ...put(mark(rays(5, 0.13, 0.06, Math.PI / 2), PALE, 0), [0, 0.18, 0.09]), ...[-0.02, -0.14].flatMap((y) => put(box(0.34, 0.03, 0.02, DARK), [0, y, 0.085]))],
  tombcross: () => [...box(0.16, 1, 0.13, MID, DIM), ...put(box(0.56, 0.16, 0.13, LIGHT, DIM), [0, 0.2, 0]), ...put(box(0.44, 0.14, 0.26, DIM), [0, -0.44, 0])],
  jackal: () => upward([...mark(mirrored([[0, 0.62], [0.05, 0.66], [0.13, 0.98], [0.17, 0.66], [0.13, 0.5], [0.3, 0.38], [0.4, 0.05], [0.46, -0.3], [0.38, -0.32], [0.29, 0], [0.24, -0.5], [0, -0.5]]), DARK, 0), ...both(put(cut([[0, 0], [0.05, 0.035], [0.075, 0.03], [0.045, -0.005]], 0.02, PALE), [0.02, 0.62, 0.015]))]),

  /** A lump of stone, hewn and a little crooked. */
  boulder: () => [...put(lathe([[0, -0.46], [0.36, -0.3], [0.48, 0.04], [0.3, 0.34], [0, 0.42]], 6, [DIM, MID, MID, LIGHT]), [0, 0, 0], [1.05, 0.9, 0.85], [0.3, 0.4, 0.25]), ...put(lathe([[0, -0.3], [0.26, -0.1], [0.2, 0.18], [0, 0.26]], 5, [DIM, MID, LIGHT]), [0.24, 0.2, 0.1], 1, [0.5, 0, 0.9])],

  // ---- small things ----
  bean: () => [...put(ball(0.36, 0x6b3a20, 1.35), [0, 0, 0], [1, 1, 0.75]), ...put(box(0.05, 0.78, 0.04, 0x2c140c), [0, 0, 0.27], 1, [0, 0, 0.12])],
  rock: () => [...put(lathe([[0, -0.44], [0.3, -0.3], [0.44, 0.02], [0.3, 0.32], [0, 0.42]], 6, [0x4a2430, 0x7a3a34, 0x9a4a38, 0xff8a3c]), [0, 0, 0], 1, [0.3, 0.4, 0.2])],
  fry: () => box(0.17, 1, 0.17, 0xffc64a, 0xd98a24),
  shuriken: () => around(4, (a) => put([...cut([[-0.02, 0], [0.16, 0.12], [0.1, 0.26], [-0.04, 0.55], [-0.13, 0.16]], 0.1, 0xc8b8c8, [0, 0.16])], [0, 0, 0], 1, [0, 0, a])).concat(slab(range(8).map((i) => spin(0.09, (i / 8) * TAU)), 0.12, 0xff7a3c)),
  needle: () => [...lathe([[0, -0.7], [0.03, 0.2], [0.035, 0.45], [0, 0.5]], 5, [0xe8dcff, 0xb9a0e8]), ...put(flower([{ count: 5, long: 0.16, tilt: 0.4, color: [0xff8ae0, 0xc050b8] }], 0xffd0f0), [0, 0.48, 0])],
  plane: () => [1, -1].flatMap((s) => [{ at: [[0, 0.55, 0], [s * 0.42, -0.45, 0.02], [s * 0.05, -0.4, 0]], color: s > 0 ? 0xf2f8ff : 0xb4d2f6 }, { at: [[0, 0.55, 0], [s * 0.05, -0.4, 0], [0, -0.45, -0.17]], color: 0x7faee6 }] as Face[]),
  cube: () => box(0.7, 0.7, 0.7, 0xbfeaff, 0x7cc4f4),
  coin: () => [...slab(range(10).map((i) => spin(0.4, (i / 10) * TAU)), 0.12, 0xffc24a, 0xb87420), ...put(mark(rays(4, 0.24, 0.07, Math.PI / 2), 0xfff0b0, 0), [0, 0, 0.07])],
  pennant: () => slab([[-0.36, 0.4], [0, -0.5], [0.36, 0.4]], 0.05, 0xffa24a, 0xff6f7d),
  heart: () => cut([[0, -0.48], [0.4, -0.02], [0.44, 0.24], [0.22, 0.4], [0, 0.22], [-0.22, 0.4], [-0.44, 0.24], [-0.4, -0.02]], 0.34, 0xff7a9c, [0, 0.02]),
  bamboo: () => [...range(3).flatMap((i) => put(lathe([[0.13, 0], [0.1, 0.04], [0.1, 0.3], [0.13, 0.34]], 6, [0x4c9a3c, 0x7ccc54, 0x5aa844]), [0, -0.52 + i * 0.34, 0])), ...put(fold(LEAF, 0.4, [0xb4ff6a, 0x5fd068]), [0.2, 0.36, 0], 0.4, [0, 0, -1])],
  nutshell: () => [...lathe([[0, -0.34], [0.26, -0.27], [0.42, -0.06], [0.45, 0.02], [0.36, 0.02]], 8, [0x7a4a28, 0xa8703c, 0xd09a5c, 0xf0d0a0], 0.5)],
  luna: () => sickle(0.5, 0.42, 0.2, 0.16, 0xe8d8a8, 0xa088cc),
  shade: () => lathe([[0.16, 0.3], [0.42, -0.24], [0.36, -0.24]], 9, [0x7c50d8, 0x3a1f78]),
  candle: () => [...put(lathe([[0.1, 0], [0.1, 0.4], [0, 0.42]], 7, [0xe8dcf4, 0xffffff]), [0, -0.5, 0]), ...put(tongue(0xa06bff, 0xffe8ff), [0, 0.2, 0], 0.5)],
  card: () => [...box(0.7, 1, 0.05, 0x1c1430, 0xffffff), ...put(box(0.58, 0.88, 0.06, 0x3a2a68), [0, 0, 0]), ...put(cut([[0, 0.3], [0.18, 0], [0, -0.3], [-0.18, 0]], 0.06, 0xffc86a), [0, 0, 0.04])],
  bomb: () => [...put(ball(0.36, 0x40304a, 1, 8), [0, -0.08, 0]), ...put(lathe([[0.13, 0], [0.12, 0.12], [0, 0.12]], 7, 0x9a6a3c), [0, 0.24, 0]), ...rod([[0, 0.34, 0], [0.05, 0.46, 0], [0.16, 0.5, 0]], 0.025, 0xe8c89a, 3), ...put(cut(rays(5, 0.12, 0.05), 0.1, 0xfff0a0), [0.18, 0.5, 0])],
  rocket: () => [...lathe([[0.09, -0.34], [0.09, 0.2], [0.14, 0.2], [0, 0.5]], 6, [0xff5a3c, 0xffc24a, 0xffb040]), ...put(tongue(0xff8a3c, 0xfff0a0), [0, -0.5, 0], [0.4, 0.45, 0.4], [Math.PI, 0, 0])],
  crane: () => [...both([{ at: [[0, 0.02, 0.22], [0.62, 0.22, -0.06], [0, 0.06, -0.16]], color: 0xd8ecff }, { at: [[0, 0.02, 0.22], [0.62, 0.22, -0.06], [0.05, -0.05, 0.02]], color: 0x6fa4e8 }, { at: [[0.05, -0.05, 0.02], [0.62, 0.22, -0.06], [0, 0.06, -0.16]], color: 0x9cc8f8 }]), { at: [[0, 0.03, 0.18], [0.03, -0.06, 0.1], [0, 0.24, 0.5]], color: 0xf6fbff }, { at: [[0, 0.24, 0.5], [0.02, 0.2, 0.46], [0, 0.16, 0.62]], color: 0xff7a6a }, { at: [[-0.04, 0, -0.1], [0.04, 0, -0.1], [0, 0.2, -0.5]], color: 0xbcd6f8 }] as Face[],
  rose: () => [...flower([{ count: 5, long: 0.42, tilt: 0.5, color: [0xff4f7e, 0xb8204e] }, { count: 4, long: 0.3, tilt: 1.05, color: [0xff7a98, 0xd8345c] }], 0x8a1438), ...rod([[0, 0, 0], [0.04, -0.4, 0], [0, -0.75, 0]], 0.028, 0x3f9a4c)],
  seedling: () => [...rod([[0, -0.5, 0], [0.03, -0.2, 0], [0, 0.1, 0]], 0.04, 0x4c9a4c), ...both(put(fold(LEAF, 0.4, [0xb4ff6a, 0x4fc060], 0.2), [0.24, 0.26, 0], 0.62, [0, 0, -0.9])), ...put(ball(0.13, 0xd4ff8c, 1.2), [0, 0.16, 0])],

  // ---- the things on the uncommon Tricks ----
  cookie: () => { const bite = crescent(0.5, 0.34, 0.46, 11); return [...slab(bite, 0.16, 0xe8a850, 0xa8682c), ...[[-0.25, 0.2], [-0.32, -0.1], [-0.1, -0.32], [-0.05, 0.36]].flatMap(([x, y]) => put(ball(0.06, 0x5a2c1c), [x, y, 0.08]))]; },
  popsicle: () => [...put(lathe([[0, -0.3], [0.25, -0.3], [0.27, 0.2], [0.18, 0.46], [0, 0.52]], 8, [0x2f78d8, 0x5ab4ff, 0xa4e4ff, 0xeafaff]), [0, 0.02, 0], [1, 1, 0.7]), ...put(box(0.1, 0.3, 0.05, 0xd8a868), [0, -0.42, 0])],
  seedbomb: () => [...put(ball(0.38, 0xa87440, 0.95, 8), [0, -0.1, 0]), ...rod([[-0.3, 0.02, 0.24], [-0.08, -0.1, 0.36], [0.08, 0.02, 0.36], [0.28, -0.06, 0.26]], 0.025, 0xb4ff6a, 3), ...both(put(fold(LEAF, 0.4, [0xb4ff6a, 0x5fd068], 0.2), [0.12, 0.38, 0], 0.4, [0, 0, -0.7]))],
  horn: () => [...put(lathe([[0.05, -0.3], [0.1, 0], [0.24, 0.22], [0.46, 0.34], [0.4, 0.3], [0.16, 0.1], [0, 0.06]], 9, [0x6a3fc0, 0x8f5ee8, 0xd9a4ff, 0xffd0f8, 0xb070e8, 0x3a1f78]), [0, 0.1, 0.06], 1, [1.05, 0, 0]), ...put(box(0.5, 0.2, 0.4, 0x4a2a5c, 0x2e1840), [0, -0.38, 0]), ...put(box(0.54, 0.04, 0.44, 0xd8a04a), [0, -0.27, 0])],
  plank: () => [...range(4).flatMap((i) => put(box(0.17, 1, 0.08, i % 2 ? 0x9a5a34 : 0x7c4428, 0x4c2618), [(i - 1.5) * 0.18, 0, 0])), ...[-0.3, 0.3].flatMap((y) => put(box(0.74, 0.08, 0.1, 0xc88a3c), [0, y, 0.02])), ...put(ball(0.05, 0xffd070), [0.26, 0, 0.08])],
  /** A breaking wave, 1 high and 1.6 wide, curling to the front. */
  wave: () => range(8).flatMap((i) => { const x = (n: number) => (n - 4) * 0.2, h = (n: number) => 0.62 + 0.38 * Math.cos((n - 4) * 0.42), line = (n: number): Point[] => ([[0, -0.34], [0.32, -0.3], [0.66, -0.16], [0.9, 0.06], [1, 0.3], [0.86, 0.46]] as Flat[]).map(([y, z]) => [x(n), y * h(n) - 0.5, z * h(n)]); const a = line(i), b = line(i + 1); return range(5).flatMap((k) => quad(a[k], b[k], b[k + 1], a[k + 1], [0x2360c8, 0x3a86ee, 0x5fb4ff, 0xa8e4ff, 0xf4fcff][k])); }),
  chalice: () => [...lathe([[0, -0.5], [0.24, -0.5], [0.2, -0.42], [0.05, -0.32], [0.06, -0.08], [0.24, 0.02], [0.32, 0.28], [0.28, 0.28], [0.2, 0.14], [0, 0.14]], 8, [0xb87420, 0xffc24a, 0xd8963a, 0xffc24a, 0x8a5ae0, 0xffc24a, 0xffe09a, 0x5a2aa0, 0xff6ae0]), ...put(cut(rays(8, 0.26, 0.12, 0.2), 0.12, 0xffb43c), [0, 0.42, -0.04])],
  espresso: () => [-0.27, 0.27].flatMap((x) => [...put(cup(0x8a2c3c, 0xffb45e, 0x4a2010), [x, -0.24, 0], 0.6), ...put(tongue(0xff6a3c, 0xffe07a), [x, 0.22, 0], 0.55)]),
  blueprint: () => [...box(0.86, 0.8, 0.03, 0x2f6fd8, 0xffffff), ...[-0.42, 0.42].flatMap((y) => put(lathe([[0, -0.52], [0.06, -0.52], [0.06, 0.52], [0, 0.52]], 6, 0x8cc4ff), [0, y, 0], 1, [0, 0, Math.PI / 2])), ...[-0.24, 0, 0.24].flatMap((v) => [...put(box(0.84, 0.012, 0.04, 0x6fa8f4), [0, v, 0]), ...put(box(0.012, 0.78, 0.04, 0x6fa8f4), [v, 0, 0])]), ...put(box(0.24, 0.24, 0.05, 0xe8f6ff), [0, 0.12, 0]), ...put(box(0.3, 0.26, 0.05, 0xe8f6ff), [0, -0.18, 0])],
  cornucopia: () => [...rod([[0.1, -0.12, 0], [-0.12, -0.08, 0], [-0.3, 0.04, 0], [-0.42, 0.22, 0], [-0.4, 0.36, 0]], (t) => 0.3 * (1 - t) + 0.03, 0xd8964a, 7), ...[[0.2, -0.2, 0.1, 0xff5a4a], [0.26, 0, 0, 0xffc24a], [0.14, 0.02, 0.16, 0x9b6bff], [0.36, -0.2, -0.04, 0x9ae05a], [0.24, 0.14, -0.06, 0xff8a3c]].flatMap(([x, y, z, color]) => put(ball(0.13, color), [x, y, z]))],
  crystalball: () => [...put(ball(0.34, 0xa88cf0, 1, 9), [0, 0.1, 0]), ...put(sickle(0.17, 0.14, 0.08, 0.05, 0xfff4d0), [0, 0.12, 0.34]), ...lathe([[0, -0.5], [0.32, -0.5], [0.24, -0.34], [0.2, -0.22], [0.28, -0.14]], 8, [0x3a1f78, 0x6a3fc0, 0xffc24a, 0xffe09a])],
  bell: () => [...lathe([[0, 0.34], [0.16, 0.3], [0.24, 0.02], [0.4, -0.28], [0.34, -0.28], [0, -0.1]], 9, [0xffe09a, 0xffc24a, 0xf09a3a, 0xffd070, 0x8a4a1c]), ...put(ball(0.09, 0xc8642c), [0, -0.34, 0]), ...put(hoop(0.09, 0.025, 0xffe09a, 8), [0, 0.42, 0], 1, [Math.PI / 2, 0, 0])],
  tank: () => [...put(lathe([[0, -0.42], [0.24, -0.38], [0.27, 0], [0.24, 0.38], [0, 0.42]], 9, [0xc83c2c, 0xf0603c, 0xff8a4a, 0xc83c2c]), [0, 0, 0], 1, [0, 0, Math.PI / 2]), ...[-0.2, 0.2].flatMap((x) => put(hoop(0.27, 0.025, 0xffc24a, 9), [x, 0, 0], 1, [0, 0, Math.PI / 2])), ...put(lathe([[0.05, 0], [0.12, 0.2]], 7, 0x6a5a72), [0.4, 0.05, 0], 1, [0, 0, -1.2]), ...both(rod([[0.22, -0.22, 0], [0.3, -0.44, 0]], 0.03, 0x5a3a44))],
  snowglobe: () => [...put(ball(0.36, 0xc4ecff, 1, 9), [0, 0.12, 0]), ...lathe([[0, -0.46], [0.36, -0.46], [0.34, -0.3], [0.26, -0.16]], 9, [0x2f5fc0, 0x4d8cf0, 0xbfe4ff]), ...put(cut(rays(6, 0.22, 0.05), 0.06, 0xffffff), [0, 0.14, 0.36])],
  stump: () => [...lathe([[0.4, -0.5], [0.28, -0.3], [0.26, 0.2], [0.3, 0.32], [0.24, 0.32], [0, 0.28]], 8, [0x6a4228, 0x8a5a34, 0x9a683c, 0xc89a5c, 0xf0d09a]), ...both(rod([[0.24, 0, 0], [0.42, 0.12, 0], [0.46, 0.34, 0]], (t) => 0.07 - t * 0.04, 0x8a5a34)), ...both(put(fold(LEAF, 0.4, [0xb4ff6a, 0x5fd068]), [0.5, 0.42, 0], 0.26, [0, 0, -0.4]))],
  pot: () => [...lathe([[0, -0.36], [0.26, -0.34], [0.38, -0.06], [0.34, 0.16], [0.4, 0.2], [0.32, 0.2], [0, 0.14]], 9, [0x7a3a24, 0xb85a34, 0xe0824a, 0xffb060, 0xffb060, 0x9ae05a]), ...rod([[0.1, 0.12, 0], [0.24, 0.54, 0]], 0.03, 0xe8c08a), ...both(put(hoop(0.09, 0.03, 0x7a3a24, 6), [0.42, 0.02, 0], 1, [Math.PI / 2, 0, 0]))],
  ticket: () => [...box(0.72, 0.46, 0.05, 0xd8c8ff, 0x7a4fd8), ...put(box(0.2, 0.46, 0.06, 0xff6ac0), [0.34, 0, 0]), ...put(sickle(0.13, 0.11, 0.06, 0.03, 0x7a4fd8), [-0.18, 0, 0.04]), ...both(put(wing(0x9b6bff, 0xe0d0ff), [0.1, 0.24, -0.06], 0.6))],
  oillamp: () => [...lathe([[0, -0.46], [0.22, -0.46], [0.08, -0.34], [0.28, -0.2], [0.3, -0.08], [0.1, 0.02], [0.14, 0.04]], 8, [0xa86a28, 0xffc24a, 0xe0983c, 0xffc24a, 0xffe09a, 0xa86a28]), ...put(tongue(0xc050ff, 0xffd8ff), [0, 0.3, 0], 0.62), ...put(hoop(0.12, 0.03, 0xffc24a, 7), [0.36, -0.14, 0], 1, [Math.PI / 2, 0, 0])],
  tray: () => [...put(lathe([[0, -0.02], [0.4, -0.02], [0.5, 0.05], [0.46, 0.06], [0.38, 0.01], [0, 0.01]], 12, [0xc8863a, 0xe8a850, 0xffd890, 0xf0b860, 0xffd08a]), [0, -0.1, 0], 1, [0.5, 0, 0]), ...put(cup(0xf0457f, 0x8a2456, 0x5a2c1c), [0, 0.1, 0.05], 0.4)],
  fortune: () => [...both(put(lathe([[0, -0.4], [0.2, -0.2], [0.26, 0.06], [0.14, 0.26], [0, 0.32]], 7, [0xc8863a, 0xe8a850, 0xffcf7a, 0xffe0a0]), [0.17, 0, 0], [1, 1, 0.7], [0, 0, 0.7])), ...put(box(0.62, 0.13, 0.02, 0xfff6e8), [0, -0.3, 0.12], 1, [0.2, 0, 0.05])],
  torii: () => upward([...both(rod([[0.38, -0.5, 0], [0.33, 0.34, 0]], 0.055, 0xe8503c, 6)), ...put(box(0.86, 0.07, 0.09, 0xe8503c, 0xa82c2c), [0, 0.14, 0]), ...band([[-0.62, 0.48, 0], [-0.3, 0.4, 0], [0, 0.38, 0], [0.3, 0.4, 0], [0.62, 0.48, 0]], () => 0.07, () => [0, 1, 0], [0x3a2a4c, 0xff6a4c]).flatMap((face) => [...put([face], [0, 0, 0.07]), ...put([face], [0, 0, -0.07])])]),
  blossom: () => put(flower([{ count: 6, long: 0.5, tilt: 0.25, color: [0xffb8d8, 0xff8ab8] }, { count: 6, long: 0.3, tilt: 0.8, color: [0xffd8ea, 0xffa8cc] }], 0xffe07a), [0, 0, 0], 1, [0.5, 0, 0]),
  parasol: () => [...lathe([[0.02, 0.52], [0.16, 0.2], [0.4, -0.06], [0.34, -0.1]], 9, [0xc8a0ff, 0x8f5ee8, 0x5a2aa0]), ...put(ball(0.09, 0xfff4d0), [0.02, 0.12, 0.26]), ...put(ball(0.045, 0x2a1458), [0.03, 0.12, 0.34]), ...rod([[0, -0.06, 0], [0, -0.5, 0]], 0.035, 0xd8a070)],
  parasolghost: () => [...lathe([[0, 0.4], [0.22, 0.24], [0.26, -0.1], [0.34, -0.4]], 8, [0xb8a0f0, 0x8a68d8, 0x5a3aa8]), ...both(put(ball(0.05, 0xffe08a), [0.09, 0.12, 0.22]))],

  // ---- Gear ----
  kettle: () => [...lathe([[0, -0.32], [0.24, -0.32], [0.36, -0.08], [0.26, 0.16], [0.12, 0.22], [0.08, 0.3], [0, 0.32]], 9, [0x6a1c28, 0xc82c34, 0xf0484a, 0xff7a5a, 0xffc24a, 0xffc24a]), ...rod([[0.3, -0.06, 0], [0.44, 0.02, 0], [0.54, 0.2, 0]], (t) => 0.08 - t * 0.03, 0xd8343c, 5), ...rod([[-0.22, 0.14, 0], [-0.3, 0.42, 0], [0, 0.52, 0], [0.24, 0.4, 0], [0.2, 0.16, 0]], 0.03, 0x4a2436), ...put(ball(0.1, 0xffd070), [0, -0.06, 0.32]), ...around(3, (a) => put(tongue(0xff7a2c, 0xfff0a0), [Math.cos(a) * 0.2, -0.44, Math.sin(a) * 0.2], 0.32, [Math.PI, 0, 0]))],
  fins: () => both(put([...cut([[-0.08, 0.5], [0.08, 0.5], [0.1, 0.1], [0.24, -0.42], [0.08, -0.36], [0, -0.48], [-0.1, -0.36], [-0.22, -0.4], [-0.1, 0.1]], 0.14, 0x3a86f4, [0, 0.05]), ...put(cut([[-0.04, 0.4], [0.04, 0.4], [0.08, -0.3], [-0.08, -0.3]], 0.2, 0x9fe0ff), [0, 0, 0.01]), ...put(hoop(0.12, 0.04, 0xe89a4a, 8), [0, 0.38, 0])], [0.27, 0, 0], 1, [0, -0.2, 0.12])),
  mantle: () => [...around(9, (a, i) => put(put(fold(LEAF, 0.35, i % 2 ? [0x8fe05a, 0x3f9a4c] : [0xb4ff6a, 0x5fd068], 0.1), [0, -0.42, 0.12], [0.8, 0.84, 0.7], [0, 0, Math.PI]), [0, 0.32, 0], 1, [-0.3, a, 0])), ...put(hoop(0.2, 0.05, 0x8a4a78, 9), [0, 0.32, 0]), ...put(flower([{ count: 5, long: 0.17, tilt: 0.2, color: [0xff9ec4, 0xe0609a] }], 0xffe07a), [0, 0.28, 0.24], 1, [1.2, 0, 0])],
  obsidian: () => [...put(ball(0.4, 0x4a2a9c, 1.1, 7), [0, 0, 0]), ...[[0, 0.1, 0.36], [0.3, 0.2, 0.16], [-0.3, 0.16, 0.18], [0.2, -0.2, 0.28], [-0.2, -0.22, 0.26], [0, 0.38, 0.1]].flatMap(([x, y, z]) => put(cut(range(5).map((i) => spin(0.14, (i / 5) * TAU)), 0.12, 0x9b6bff), [x, y, z], 1, [-y, x, 0]))],
  fishbowl: () => [...lathe([[0.24, -0.3], [0.4, -0.06], [0.36, 0.22], [0.24, 0.34], [0.3, 0.4], [0.2, 0.36]], 10, [0x3a86f4, 0x6cc0ff, 0xc4f0ff, 0xf0fbff, 0x9fd8ff]), ...lathe([[0, -0.48], [0.38, -0.48], [0.36, -0.36], [0.26, -0.28]], 10, [0x8a4a1c, 0xe8983c, 0xffc870]), ...put(ball(0.1, 0xff9a3c, 0.8), [-0.05, 0, 0.36]), ...put(cut([[0, 0], [0.1, 0.08], [0.1, -0.08]], 0.03, 0xff7a2c), [0.06, 0, 0.37])],
  crown: () => [...hoop(0.38, 0.035, 0x5a8a3c, 14), ...around(8, (a, i) => put(flower([{ count: 5, long: i % 2 ? 0.17 : 0.22, tilt: 0.3, color: ([[0xff8ab8, 0xd84f8a], [0xffc24a, 0xe08a2c], [0xc8a0ff, 0x8f5ee8]] as Flat[])[i % 3] }], 0xffe89a), [Math.sin(a) * 0.38, 0.04, Math.cos(a) * 0.38], 1, [0.7, 0, 0])), ...around(8, (a) => put(fold(LEAF, 0.4, [0xb4ff6a, 0x5fd068]), [Math.sin(a + 0.4) * 0.42, -0.03, Math.cos(a + 0.4) * 0.42], 0.22, [1.2, a, 0]))],
  belt: () => upward([...hoop(0.42, 0.06, 0x8a5230, 14), ...put(slab(range(8).map((i) => spin(0.22, (i / 8) * TAU)), 0.08, 0x1c3f9a, 0xe8a850), [0, 0, 0.44]), ...put(arc(0.18, 0.25, 0, TAU, 0xffc870, 8), [0, 0, 0.49]), ...around(3, (a) => put(band(range(6).map((i): Point => [...spin(0.17 - i * 0.03, i * 0.5), 0]), () => 0.018, () => [0.7, 0.7, 0], [0xeafaff, 0x6cc0ff]), [0, 0, 0.5], 1, [0, 0, a]))]),
  grinder: () => [...lathe([[0, -0.5], [0.24, -0.5], [0.2, -0.36], [0.14, -0.1], [0.18, 0.08], [0.1, 0.14], [0.19, 0.24], [0.14, 0.38], [0, 0.42]], 8, [0x5a2418, 0x9a3c28, 0xc8543a, 0xd8643c, 0xffc24a, 0xb84a30, 0xd8643c, 0xffc24a]), ...rod([[0, 0.4, 0], [0, 0.48, 0], [0.24, 0.5, 0]], 0.025, 0xd8c8d8), ...put(ball(0.05, 0xc8543a), [0.25, 0.54, 0])],
  skates: () => both(put([...box(0.2, 0.44, 0.2, 0x3a78e0, 0x2458b8), ...put(box(0.2, 0.17, 0.4, 0x4d98ff, 0x2f68c8), [0, -0.2, 0.12]), ...put(box(0.24, 0.1, 0.25, 0xf0f8ff), [0, 0.25, 0]), ...put(cut([[-0.32, 0.06], [0.24, 0.06], [0.36, 0], [0.24, -0.06], [-0.32, -0.06]], 0.06, 0xc4ecff), [0, -0.38, 0.12], 1, [0, Math.PI / 2 * -1, 0])], [0.22, 0.05, 0], 1, [0, -0.4, 0])),
  umbrella: () => [...lathe([[0, 0.48], [0.24, 0.36], [0.5, 0.08], [0.42, 0.12], [0, 0.4]], 8, [0xc4f0ff, 0x4dc0f0, 0xffffff, 0x2f78d8]), ...rod([[0, 0.4, 0], [0, -0.38, 0], [0.05, -0.48, 0], [0.13, -0.44, 0]], 0.022, 0xc87a3c)],
  flowerpot: () => [...lathe([[0, -0.5], [0.18, -0.5], [0.24, -0.2], [0.29, -0.2], [0.29, -0.08], [0.22, -0.08], [0, -0.12]], 8, [0x7a3a24, 0xb8562e, 0xe07a44, 0xf09a5c, 0xf09a5c, 0x4a2a1c]), ...rod([[0, -0.1, 0], [0.02, 0.2, 0]], 0.025, 0x4c9a4c), ...put(flower([{ count: 7, long: 0.24, tilt: 0.2, color: [0xff9ec4, 0xe85a90] }], 0xffe07a), [0.02, 0.24, 0], 1, [0.8, 0, 0]), ...both(put(fold(LEAF, 0.4, [0xb4ff6a, 0x5fd068]), [0.12, 0.04, 0], 0.26, [0, 0, -1]))],
  lantern: () => [...put(lathe([[0, 0], [0.26, 0], [0.24, 0.06]], 6, [0x6a3a24, 0xc8863a]), [0, -0.42, 0]), ...put(lathe([[0.3, 0], [0.12, 0.16], [0, 0.2]], 6, [0xb8702c, 0xe8a850]), [0, 0.18, 0]), ...around(6, (a) => rod([[Math.sin(a) * 0.23, -0.38, Math.cos(a) * 0.23], [Math.sin(a) * 0.23, 0.2, Math.cos(a) * 0.23]], 0.018, 0xd8963a, 3)), ...put(tongue(0xe050d8, 0xffd8ff), [0, -0.12, 0], 0.46), ...put(hoop(0.09, 0.02, 0xe8a850, 8), [0, 0.46, 0], 1, [Math.PI / 2, 0, 0])],
  travelmug: () => [...lathe([[0, -0.5], [0.2, -0.5], [0.24, -0.18], [0.25, 0.1], [0.28, 0.3], [0.3, 0.32], [0.28, 0.42], [0, 0.44]], 9, [0x6a3a24, 0x1c7a80, 0xe86a3c, 0x2aa0a0, 0xffc24a, 0x8a4a2c, 0xb86a3c]), ...rod([[0.26, 0.2, 0], [0.42, 0.16, 0], [0.42, -0.12, 0], [0.24, -0.16, 0]], 0.035, 0xffb45e), ...put(cut(rays(5, 0.1, 0.045, Math.PI / 2), 0.06, 0xffd860), [0, 0.14, 0.27])],
  sparkler: () => [...rod([[0.1, -0.5, 0], [0, 0.2, 0]], 0.022, 0x9a6a5c), ...put(cut(rays(9, 0.34, 0.09, 0.2), 0.2, 0xffc84a), [0, 0.24, 0]), ...put(cut(rays(7, 0.2, 0.08), 0.26, 0xfff6d0), [0, 0.24, 0.02])],
  hourglass: () => [...lathe([[0, -0.36], [0.22, -0.32], [0.18, -0.14], [0.04, 0], [0.18, 0.14], [0.22, 0.32], [0, 0.36]], 8, [0xffe09a, 0xffd070, 0xbfeaff, 0xbfeaff, 0x8cd0ff, 0xd8f4ff]), ...[-0.44, 0.36].flatMap((y) => put(lathe([[0, 0], [0.32, 0], [0.32, 0.08], [0, 0.08]], 8, [0x2f68c8, 0x5a9cf4, 0x8cc8ff]), [0, y, 0])), ...around(4, (a) => rod([[Math.sin(a) * 0.28, -0.38, Math.cos(a) * 0.28], [Math.sin(a) * 0.28, 0.38, Math.cos(a) * 0.28]], 0.022, 0xe8b45a, 4))],
  cozy: () => [...lathe([[0.36, -0.36], [0.42, -0.12], [0.4, 0.08], [0.26, 0.28], [0.08, 0.36], [0, 0.36]], 10, [0x3f9a5c, 0xf4ecd8, 0xe8643c, 0x4fb068, 0x3f9a5c]), ...put(ball(0.09, 0xff8a5c), [0, 0.42, 0]), ...rod([[0.38, -0.08, 0], [0.5, 0, 0], [0.58, 0.16, 0]], (t) => 0.06 - t * 0.02, 0xf4ecd8), ...put(hoop(0.14, 0.035, 0xf4ecd8, 8), [-0.44, 0, 0], 1, [Math.PI / 2, 0, 0])],
  witchhat: () => [...lathe([[0, -0.26], [0.54, -0.3], [0.5, -0.24], [0.27, -0.2]], 10, [0x3a1470, 0xa868ff, 0x7a3fd8]), ...put(lathe([[0.27, 0], [0.26, 0.1], [0.17, 0.36]], 8, [0xffc24a, 0x8a4ae8]), [0, -0.2, 0]), ...rod([[0, 0.14, 0], [0.05, 0.34, 0], [0.16, 0.46, 0], [0.3, 0.44, 0]], (t) => 0.17 * (1 - t) + 0.01, 0x9a5cf4, 7), ...put(cut(rays(4, 0.1, 0.03), 0.05, 0xfff0a0), [0.34, 0.38, 0])],
  naginata: () => put([...rod([[0, -0.62, 0], [0, 0.18, 0]], 0.03, 0x7a3428, 5), ...put(hoop(0.05, 0.025, 0xffc24a, 6), [0, 0.18, 0]), ...put(tongue(0xff7a2c, 0xfff0b0), [0.02, 0.42, 0], [0.55, 0.5, 0.6]), ...put(cut([[0, 0], [0.06, -0.2], [-0.05, -0.16]], 0.04, 0xe83c3c), [0.04, 0.16, 0.02])], [0, 0, 0], 1, [0, 0, -0.45]),
  scarf: () => upward([...hoop(0.28, 0.1, 0x3a86f4, 10), ...put(hoop(0.24, 0.08, 0x7cc0ff, 10), [0, 0.12, 0]), ...[0, 1].flatMap((n) => band([[0.24, 0, -0.1], [0.44, 0.06 - n * 0.12, -0.16], [0.62, -0.02 - n * 0.16, -0.2], [0.84, 0.1 - n * 0.2, -0.24]], (t) => 0.07 + t * 0.03, () => [0, 1, 0], [0xa4e4ff, 0x4d98ff]))]),
  bonsai: () => [...put(slab([[-0.26, 0.2], [0.26, 0.2], [0.3, -0.26], [-0.3, -0.26]], 0.24, 0x5fb04c, 0x2f6a34), [0, -0.2, 0]), ...[-0.06, -0.2, -0.34].flatMap((y) => put(box(0.6, 0.03, 0.27, 0xd8543c), [0, y, 0])), ...both(put(box(0.18, 0.2, 0.22, 0x7ccc54, 0x3f8a3c), [0.38, -0.08, 0], 1, [0, 0, -0.35])), ...rod([[0, 0, 0], [-0.06, 0.16, 0], [0.06, 0.28, 0]], 0.04, 0x7a4a34), ...[[-0.2, 0.28, 0, 0.14], [0.2, 0.34, 0, 0.15], [0, 0.44, 0, 0.17]].flatMap(([x, y, z, r]) => put(ball(r, 0xff9ec4, 0.6), [x, y, z]))],
  kabuto: () => [...lathe([[0.36, -0.06], [0.33, 0.14], [0.18, 0.3], [0, 0.34]], 8, [0x5a3aa8, 0x7a50d0, 0xa078f0]), ...lathe([[0.36, -0.06], [0.48, -0.26], [0.44, -0.28]], 8, [0xc89a3c, 0x7a50d0], 1), ...both(put(cut([[0, 0], [0.14, 0.16], [0.22, 0.5], [0.1, 0.24], [-0.02, 0.1]], 0.07, 0xffc84a, [0.1, 0.2]), [0.08, 0.08, 0.34])), ...both(put(cut([[-0.08, 0], [0.06, 0.05], [0.08, 0], [0, -0.03]], 0.05, 0xff8af4), [0.12, -0.12, 0.36])), ...put(box(0.44, 0.16, 0.06, 0x2a1840), [0, -0.12, 0.32])],
  skillet: () => [...put([...lathe([[0, -0.1], [0.34, -0.1], [0.42, 0.06], [0.37, 0.06], [0.32, -0.04], [0, -0.04]], 10, [0x3a2230, 0x5c3a40, 0xffc06a, 0x7a4a48, 0x4a2c38]), ...rod([[0.4, 0, 0], [0.78, 0.08, 0]], 0.04, 0xc87a44, 5)], [0, -0.16, 0], 1, [0.4, 0, 0]), ...put(tongue(0xff9a2c, 0xfff4c0), [-0.02, 0.24, 0], 0.8, [0, 0, 0.25]), ...put(ball(0.15, 0xd8c8d8), [0, -0.1, 0.05])],
  acorn: () => [...lathe([[0, -0.5], [0.16, -0.36], [0.33, -0.1], [0.34, 0.08]], 8, [0xb87a1c, 0xffc83c, 0xffe07a]), ...lathe([[0.34, 0.06], [0.42, 0.1], [0.34, 0.28], [0.14, 0.38], [0, 0.4]], 8, [0x6a4020, 0x9a6430, 0xb87c3e, 0x8a5428]), ...rod([[0, 0.38, 0], [0.05, 0.52, 0]], 0.04, 0x7a4a28), ...both(put(fold(LEAF, 0.4, [0xd4ff7a, 0x5fd068]), [0.16, 0.5, 0], 0.32, [0, 0, -1.1]))],
  mask: () => [...both(put(cut([[0, 0.44], [0.26, 0.36], [0.34, 0.06], [0.22, -0.3], [0, -0.46]], 0.3, 0x5a34b8, [0.08, 0.02]), [0, 0, 0])), ...put(cut([[0, 0.44], [0.26, 0.36], [0.34, 0.06], [0.16, 0.05], [0.12, -0.12], [0, -0.1]], 0.34, 0xffb83c, [0.12, 0.2]), [0, 0, 0.01]), ...around(9, (a, i) => put(cut([[-0.05, 0], [0.05, 0], [0, i % 2 ? 0.14 : 0.22]], 0.06, i % 2 ? 0x9b6bff : 0xffc84a, [0, 0.04]), [...spin(0.42, a + 0.3), -0.04], 1, [0, 0, a + 0.3 - Math.PI / 2])), ...both(put(cut([[-0.08, 0], [0.02, 0.05], [0.09, 0.02], [0, -0.03]], 0.05, 0xfff6e0), [0.14, 0.06, 0.16]))],
  sword: () => [...put(blade(1.05, 0.12, 0x9fe8ff, 0x141028), [0, -0.1, 0]), ...put(blade(0.98, 0.075, 0x1c1638, 0x2c2050), [0, -0.1, 0.02], [1, 1, 1.3]), ...both(rod([[0.05, -0.12, 0], [0.24, -0.1, 0], [0.32, 0.04, 0]], 0.035, 0xffcf6b, 5)), ...put(ball(0.11, 0xffcf6b), [0, -0.13, 0]), ...put(ball(0.06, 0xff5a7a), [0, -0.13, 0.09]), ...rod([[0, -0.2, 0], [0, -0.46, 0]], 0.04, 0x5a3a78, 5), ...put(ball(0.06, 0xffcf6b), [0, -0.5, 0])],

  // ---- what rares bring ----
  kettlepot: () => [...lathe([[0, -0.36], [0.34, -0.34], [0.38, 0.26], [0.42, 0.32], [0.34, 0.32], [0.3, 0.2], [0, 0.2]], 9, [0x3a1c28, 0x6a2c34, 0xff8a3c, 0xb85a3c, 0x3a1c28, 0xffb03c]), ...rod([[-0.38, 0.26, 0], [-0.3, 0.6, 0], [0.3, 0.6, 0], [0.38, 0.26, 0]], 0.03, 0x9a6a5c)],
  pinwheel: () => [...around(6, (a, i) => put([{ at: [[0, 0, 0.02], [0.3, 0.12, 0.1], [0.12, 0.62, 0]], color: i % 2 ? 0x8fe8ff : 0x4da3ff }, { at: [[0, 0, 0.02], [0.12, 0.62, 0], [-0.1, 0.4, 0]], color: i % 2 ? 0x4da3ff : 0xeafaff }] as Face[], [0, 0, 0], 1, [0, 0, a])), ...put(ball(0.08, 0xffd070), [0, 0, 0.05])],
  peony: () => flower([{ count: 9, long: 0.72, tilt: 0.15, color: [0xff9ec8, 0xd8609a], when: 0 }, { count: 8, long: 0.6, tilt: 0.55, color: [0xffb8da, 0xf07ab0], when: 0.2 }, { count: 7, long: 0.46, tilt: 0.95, color: [0xffd4ea, 0xff9ecc], when: 0.4 }], 0xf4ecff),
  moon: () => [...ball(0.3, 0xcdc0ec, 1, 9), ...put(ball(0.05, 0x8f7ec4), [0.1, 0.08, 0.27]), ...put(ball(0.07, 0x8f7ec4), [-0.1, -0.06, 0.26])],
  overbloom: () => flower([[13, 1, 0.08], [12, 0.86, 0.3], [10, 0.7, 0.55], [8, 0.54, 0.85], [6, 0.38, 1.15]].map(([count, long, tilt], i) => ({ count, long, tilt, when: i * 0.16, color: ([[0xff6a5c, 0xc83c50], [0xff8a6a, 0xe85a5c], [0xffa87a, 0xff7a60], [0xffc88a, 0xff9a64], [0xffe0a0, 0xffb870]] as Flat[])[i] })), 0xffc23c),
  lotus: () => [
    ...flower([[9, 1.05, 0.2], [9, 0.98, 0.55], [8, 0.88, 0.9], [7, 0.74, 1.2], [5, 0.56, 1.42]].map(([count, long, tilt], i) => ({ count, long, tilt, when: i * 0.17, color: ([[0x3a2078, 0x140a2c], [0x2c1660, 0x100824], [0x5a2cc0, 0x24104c], [0x9a4af0, 0x4a20a8], [0xf09aff, 0xb050f4]] as Flat[])[i] })), 0xffd890, SEPAL, -0.18),
  ],
  cupgold: () => cup(0xf0a83c, 0xffe0a0, 0x5a2c1c), cupred: () => cup(0xe0384c, 0xff9a9a, 0x5a2c1c), cupteal: () => cup(0x2a9c98, 0x9ff0e0, 0x5a2c1c),
  letter: () => envelope(0x5a34c0, 0x7a50e0, 0xe0c0ff, 0xe8344c),
  letterwings: () => [...envelope(0xc8dcf8, 0x94b8ec, 0x5a86d0, 0xe8344c), ...both(put(wing(0x4d94f0, 0xb4dcff), [0.42, 0.1, -0.06], 0.9))],
  dish: () => [...put(lathe([[0, -0.1], [0.24, -0.04], [0.46, 0.12], [0.5, 0.12]], 10, [0x3f6cc0, 0x6c9ce4, 0xb8d8f8]), [0, 0.12, 0], 1, [1.1, 0, 0]), ...rod([[0, 0.1, 0], [0, 0.2, 0.36]], 0.025, 0xffb45e), ...put(ball(0.07, 0xff6ac0), [0, 0.2, 0.38]), ...lathe([[0.2, -0.5], [0.07, -0.3], [0.05, 0.06]], 7, [0x2f5fc0, 0x4d8cf0])],
  shell: () => [...put(lathe([[0.1, -0.24], [0.2, -0.1], [0.36, 0.14], [0.52, 0.28], [0.46, 0.24], [0.28, 0.06], [0, 0]], 11, [0x4a8ce0, 0x8f6ae0, 0xc8a0ff, 0xffe0ff, 0x7a50c8, 0x2a1458]), [0, 0, 0.02], 1, [1.1, 0, 0]), ...around(5, (a) => put(cut([[-0.07, 0], [0.07, 0], [0, 0.3]], 0.08, 0x6cb4ff, [0, 0.1]), [Math.cos(a * 0.42 + 0.7) * 0.46, Math.sin(a * 0.42 + 0.7) * 0.4, -0.12], 1, [0, 0, a * 0.42 + 0.7 - Math.PI / 2]))],
  barrelpink: () => barrel(0xc84f98, 0xffc870), barrelviolet: () => barrel(0x7a4ad0, 0xffc870), barrelblue: () => barrel(0x3a4fb0, 0xffc870),
  mushroom: () => [...lathe([[0.16, -0.5], [0.1, -0.1], [0.12, 0.12]], 7, 0xe8d8c0), ...lathe([[0.12, 0.12], [0.38, 0.1], [0.3, 0.34], [0, 0.48]], 9, [0xffb08a, 0xf07a4c, 0xff9a5c])],
  door: () => around(4, (a) => put([...put(box(0.46, 1, 0.04, 0xd88ae8, 0xe8a850), [0.25, 0, 0]), ...[-0.48, 0, 0.48].flatMap((y) => put(box(0.48, 0.05, 0.07, 0xffc24a, 0xb8702c), [0.25, y, 0])), ...put(box(0.05, 1, 0.07, 0xe8a050, 0xa8602c), [0.47, 0, 0])], [0, 0, 0], 1, [0, a, 0])).concat(put(lathe([[0.4, -0.05], [0.5, -0.05], [0.5, 0.03], [0.4, 0.03]], 12, [0x8a4a2c, 0xc8783c, 0xe8a050]), [0, 0.54, 0])),
  katana: () => [...put(blade(1.1, 0.055, 0xf4f0ff, 0xb8a8d0), [0, -0.12, 0]), ...put(box(0.2, 0.05, 0.12, 0xffc24a), [0, -0.12, 0]), ...rod([[0, -0.14, 0], [0, -0.5, 0]], 0.038, 0x7a2c34, 5)],
  sun: () => [...slab(range(20).map((i) => spin(0.5, (i / 20) * TAU)), 0.02, 0xff7a3c, 0xffc24a), ...put(slab(range(20).map((i) => spin(0.5, (i / 20) * TAU)), 0.03, 0xffa84a), [0, -0.03, 0], 0.8), ...put(slab(range(20).map((i) => spin(0.5, (i / 20) * TAU)), 0.04, 0xffd27a), [0, -0.05, 0], 0.55)],
  flask: () => [...lathe([[0, -0.44], [0.26, -0.42], [0.34, -0.22], [0.22, 0.02], [0.08, 0.14], [0.08, 0.38], [0.12, 0.42], [0.07, 0.42]], 8, [0xc82c8a, 0xff4fad, 0xff8ad0, 0xe8d8ff, 0xe8d8ff, 0xffc24a, 0xffc24a]), ...put(cut(rays(4, 0.1, 0.03), 0.04, 0xffffff), [-0.12, -0.16, 0.28])],

  // Neon Outlaws
  bullet: () => [...lathe([[0, -0.5], [0.2, -0.5], [0.2, -0.42], [0.16, -0.4], [0.2, -0.36], [0.2, 0.08], [0.16, 0.1]], 8, [0xb87420, 0xffc24a, 0x8a5418, 0xffc24a, 0xffe09a, 0xb87420]), ...lathe([[0.16, 0.1], [0.15, 0.26], [0.09, 0.42], [0, 0.5]], 8, [0xff8a3c, 0xffc06a, 0xfff4d0])],
  revolver: () => revolver(0x8a86b8, 0xe0dcf8, 0x7a3c2c, 0xff5a7a), raygun: () => revolver(0x6a5a8a, 0xc0b0e0, 0xc8543a, 0xff8a3c, true), golden: () => [...revolver(0xd8b8c0, 0xfff4e8, 0x9a2c3c, 0xff7a3c), ...[-0.02, 0.16, 0.34, 0.5].flatMap((x) => put(box(0.035, 0.17, 0.16, 0xffc24a, 0xffe09a), [x, 0.2, 0]))],
  badge: () => [...cut(rays(5, 0.5, 0.24, Math.PI / 2), 0.16, 0xffc24a), ...range(5).flatMap((i) => put(ball(0.055, 0xffe9b0, 1, 6), [...spin(0.5, Math.PI / 2 + (i / 5) * TAU), 0] as Point)), ...put(slab(range(12).map((i) => spin(0.2, (i / 12) * TAU)), 0.06, 0x3a1f78, 0xfff0b0), [0, 0, 0.07]), ...put(slab(crescent(0.14, 0.11, 0.06), 0.04, 0xff8ae0), [0, 0, 0.11])],
  outlawhat: () => outlawhat(0xa86a3c, 0x7a4428, 0xffc24a), blackhat: () => outlawhat(0x4a3c7a, 0x2c2250, 0xff6ac0),
  spurs: () => both(put([...arc(0.2, 0.27, -0.6, Math.PI + 0.6, 0xc4e4ff, 9), ...put(arc(0.2, 0.27, -0.6, Math.PI + 0.6, 0x6c9ce4, 9), [0, 0, -0.05]), ...put(box(0.07, 0.24, 0.06, 0xe4f4ff, 0x6c9ce4), [0, 0.33, 0]), ...put(slab(rays(8, 0.2, 0.1), 0.05, 0x7cf0ff, 0xffffff), [0, 0.48, 0])], [0.27, -0.14, 0])),
  lasso: () => [...put(hoop(0.4, 0.03, 0x64e8ff, 18), [0, 0.12, 0], 1, [1.15, 0, 0]), ...put(hoop(0.4, 0.012, 0xf0ffff, 18), [0, 0.12, 0.02], 1.02, [1.15, 0, 0]), ...rod([[0.1, -0.03, 0.34], [0.08, -0.16, 0.3], [0.02, -0.26, 0.2]], 0.022, 0x64e8ff, 5), ...rod([[0.02, -0.24, 0.2], [-0.06, -0.52, 0.12]], 0.055, 0x7a4a34, 6), ...put(hoop(0.05, 0.03, 0xffc24a, 7), [0.02, -0.25, 0.19])],
  cartridges: () => [...hoop(0.42, 0.07, 0x5a4a8a, 16), ...around(12, (a, i) => { const [x, z] = spin(0.49, a); return put(lathe([[0, -0.17], [0.05, -0.17], [0.05, 0.06], [0, 0.17]], 5, i % 3 ? [0xffc24a, 0x7cf0ff, 0xe4ffff] : [0xffc24a, 0x5a8cff, 0xc8dcff]), [x, 0.02, z]); }), ...put(slab([[-0.13, -0.1], [0.13, -0.1], [0.13, 0.1], [-0.13, 0.1]], 0.05, 0xffc24a, 0xffe9b0), [0, 0, 0.55])],
  holster: () => [...slab([[-0.2, 0.3], [0.2, 0.3], [0.16, -0.2], [0.05, -0.46], [-0.08, -0.46], [-0.16, -0.2]], 0.18, 0x8a5a34, 0x5a3420), ...put(mark([[-0.15, 0.24], [0.15, 0.24], [0.11, -0.18], [0.03, -0.39], [-0.05, -0.39], [-0.11, -0.18]], 0x7cf07a, 0), [0, 0, 0.1]), ...put(mark([[-0.13, 0.22], [0.13, 0.22], [0.09, -0.17], [0.02, -0.35], [-0.04, -0.35], [-0.09, -0.17]], 0x9a683c, 0), [0, 0, 0.105]), ...put(box(0.52, 0.12, 0.24, 0x5a3420, 0x7a4a2c), [0, 0.36, 0]), ...put(box(0.13, 0.15, 0.27, 0xffc24a), [0, 0.36, 0]), ...put(rod([[0, 0, 0], [0.14, 0.22, 0]], 0.07, 0xc8dcc8, 6), [0, 0.38, 0])],
  duster: () => [...slab([[-0.2, 0.44], [0.2, 0.44], [0.32, 0.34], [0.24, 0], [0.4, -0.5], [0.06, -0.44], [0, 0.05], [-0.06, -0.44], [-0.4, -0.5], [-0.24, 0], [-0.32, 0.34]], 0.16, 0x8a5c38, 0x5a3820), ...both([...rod([[0.3, 0.32, 0], [0.46, 0.06, 0.04], [0.44, -0.16, 0.1]], 0.075, 0x9a683c, 6), ...put(ball(0.12, 0xc8d8c0, 0.6, 7), [0.32, 0.36, 0]), ...rod([[0.08, 0.4, 0.1], [0.04, 0, 0.1], [0.08, -0.43, 0.1]], 0.016, 0x7cf07a, 4), ...rod([[0.08, -0.45, 0.06], [0.4, -0.5, 0.06]], 0.018, 0xb4ff6a, 4)])],
  horse: () => horse(0x6fcf9a, 0xc8ffd8, 0xffc24a),
  bandana: () => [...slab([[-0.5, 0.26], [0.5, 0.26], [0.3, -0.06], [0, -0.5], [-0.3, -0.06]], 0.1, 0x7a3fd8, 0xff8ae0), ...put([...mark(range(10).map((i) => spin(0.17, (i / 10) * TAU)), 0xf4e8ff, 0), ...put(mark([[-0.09, 0], [0.09, 0], [0.07, -0.16], [-0.07, -0.16]], 0xf4e8ff, 0), [0, -0.08, 0]), ...both(put(mark(range(6).map((i) => spin(0.05, (i / 6) * TAU)), 0x3a1470, 0), [0.07, 0.01, 0.01]))], [0, 0.03, 0.06])],
  poster: () => [...box(0.7, 0.96, 0.04, 0xf0d8a8, 0xb87a4c), ...put([...put(mark([[-0.27, 0.05], [0.27, 0.05], [0.27, -0.05], [-0.27, -0.05]], 0x5a2c5c, 0), [0, 0.38, 0]), ...put(mark(range(10).map((i) => spin(0.17, (i / 10) * TAU)), 0x5a2c5c, 0), [0, 0.06, 0]), ...put(mark([[-0.27, 0], [0.27, 0], [0.12, 0.05], [0.09, 0.17], [-0.09, 0.17], [-0.12, 0.05]], 0x5a2c5c, 0), [0, 0.15, 0.003]), ...put(mark([[-0.24, 0.05], [0.24, 0.05], [0.24, -0.05], [-0.24, -0.05]], 0xe8348c, 0), [0, -0.24, 0]), ...put(mark([[-0.17, 0.03], [0.17, 0.03], [0.17, -0.03], [-0.17, -0.03]], 0x5a2c5c, 0), [0, -0.37, 0])], [0, 0, 0.025])],
  luckystar: () => [...cut(rays(5, 0.5, 0.24, Math.PI / 2), 0.16, 0x9a68e8), ...range(5).flatMap((i) => put(ball(0.05, 0xffc24a, 1, 6), [...spin(0.5, Math.PI / 2 + (i / 5) * TAU), 0] as Point)), ...put(hoop(0.21, 0.035, 0xffc24a, 14), [0, 0, 0.08], 1, [Math.PI / 2, 0, 0]), ...put(slab(range(14).map((i) => spin(0.2, (i / 14) * TAU)), 0.05, 0x24104c), [0, 0, 0.07]), ...range(3).flatMap((i) => put(arc(0.05, 0.12, 0, 1.6, [0xff8ae0, 0x7cf0ff, 0xffe9b0][i], 4), [0, 0, 0.1], [1.3, 1, 1], [0, 0, (i / 3) * TAU]))],
  chip: () => [...put(slab(range(16).map((i) => spin(0.42, (i / 16) * TAU)), 0.12, 0x7a3fd8, 0xe8dcff), [0, 0, 0]), ...around(6, (a) => put(box(0.12, 0.1, 0.14, 0xfff0d8), [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0], 1, [0, 0, a])), ...put(slab(rays(4, 0.2, 0.08, Math.PI / 2), 0.15, 0xffc24a), [0, 0, 0])],
  acespades: () => face(SPADE, 0x2c1c5c), acediamonds: () => face([[0, 0.24], [0.17, 0], [0, -0.24], [-0.17, 0]], 0xff3c7a), aceskull: () => [...face([], 0), ...put([...mark(range(12).map((i) => spin(0.2, (i / 12) * TAU)), 0x5a1fb8, 0), ...put(mark([[-0.11, 0], [0.11, 0], [0.09, -0.18], [-0.09, -0.18]], 0x5a1fb8, 0), [0, -0.1, 0]), ...both(put(mark(range(6).map((i) => spin(0.06, (i / 6) * TAU)), 0xffc8f8, 0), [0.08, 0.01, 0.006])), ...put(mark([[-0.025, 0], [0.025, 0], [0, 0.05]], 0xffc8f8, 0), [0, -0.1, 0.006])], [0, 0.04, 0.035])],
  royalten: () => royal([[[-0.13, 0.16], [-0.13, -0.16]], [[0.02, 0.14], [0.02, -0.14]], [[0.02, 0.15], [0.16, 0.15]], [[0.16, 0.14], [0.16, -0.14]], [[0.02, -0.15], [0.16, -0.15]]]), royaljack: () => royal([[[0.08, 0.17], [0.08, -0.1]], [[0.08, -0.12], [-0.08, -0.16]], [[-0.08, -0.16], [-0.1, -0.04]], [[-0.04, 0.17], [0.14, 0.17]]]),
  royalqueen: () => royal([[[-0.13, 0.1], [0, 0.17]], [[0, 0.17], [0.13, 0.1]], [[0.13, 0.1], [0.13, -0.08]], [[0.13, -0.08], [0, -0.16]], [[0, -0.16], [-0.13, -0.08]], [[-0.13, -0.08], [-0.13, 0.1]], [[0.02, -0.06], [0.16, -0.19]]]), royalking: () => royal([[[-0.1, 0.17], [-0.1, -0.17]], [[0.12, 0.17], [-0.08, 0]], [[-0.08, 0.02], [0.13, -0.17]]]), royalace: () => royal([[[-0.13, -0.17], [0, 0.18]], [[0, 0.18], [0.13, -0.17]], [[-0.08, -0.05], [0.08, -0.05]]]),
  /** Barrel up. */
  rifle: () => [...put(box(0.075, 0.62, 0.075, 0xe8f6ff, 0xa8c8e8), [0, 0.2, 0]), ...put(box(0.03, 0.5, 0.085, 0x7cf0ff), [0, 0.22, 0]), ...put(box(0.15, 0.3, 0.11, 0xc8dcf4, 0x6c8cc8), [0.02, -0.18, 0]), ...put(box(0.05, 0.16, 0.12, 0x7cf0ff), [0.05, -0.18, 0]), ...put(slab([[-0.05, 0.02], [0.09, 0.02], [0.16, -0.24], [0, -0.24]], 0.08, 0xf4f8ff, 0x8ca8d8), [0, -0.32, 0]), ...put(box(0.06, 0.16, 0.06, 0x5a78b8), [-0.1, -0.1, 0]), ...put(box(0.11, 0.05, 0.1, 0xffcf6b), [0, 0.48, 0])],
  tumbleweed: () => range(7).flatMap((i) => put(hoop(0.4 - (i % 3) * 0.05, 0.016, i % 2 ? 0xc89a5c : 0x9a6c3c, 9), [0, 0, 0], 1, [i * 0.9, i * 1.7, i * 0.5])),
  clockhand: () => [...slab([[-0.03, -0.12], [0.03, -0.12], [0.045, 0.62], [0.1, 0.66], [0, 0.9], [-0.1, 0.66], [-0.045, 0.62]], 0.05, 0xfff0b0, 0xe89a3c)],

  // ---- 5th century Dock Gears ----
  brazier: () => [
    ...lathe([[0, -0.18], [0.28, -0.14], [0.38, 0.06], [0.33, 0.08], [0.24, -0.06], [0, -0.06]], 8, [0x4a2420, 0x8a4230, 0xd88444, 0x5a2820, 0xff6a2c]),
    ...around(3, (a) => rod([[Math.cos(a) * 0.22, -0.14, Math.sin(a) * 0.22], [Math.cos(a) * 0.32, -0.44, Math.sin(a) * 0.32]], 0.035, 0x5a2a24, 5)),
    ...put(tongue(0xff6a2c, 0xfff0a0), [0, 0.22, 0], [0.7, 0.65, 0.7]),
    ...around(4, (a) => put(ball(0.08, 0xff9a3c, 0.7), [Math.cos(a) * 0.14, 0.04, Math.sin(a) * 0.14])),
  ],
  mortar: () => [
    ...put(box(0.46, 0.12, 0.46, 0x5a3228, 0x3a1c1a), [0, -0.36, 0]),
    ...both(put(box(0.08, 0.34, 0.26, 0x8a4c36, 0x5a2a20), [0.2, -0.18, 0])),
    ...put([...lathe([[0.18, -0.28], [0.22, -0.16], [0.19, 0.34], [0.23, 0.38], [0.15, 0.38], [0.14, 0.24], [0, 0.24]], 9, [0x4a2628, 0x7a3e38, 0xffc060, 0x5a2a2c, 0xff7a2c, 0xffe490]), ...put(ball(0.11, 0xffa840), [0, 0.34, 0])], [0, 0.02, 0.04], 1, [0.55, 0, 0]),
  ],
  furnace: () => [
    ...lathe([[0, -0.44], [0.38, -0.44], [0.4, 0.06], [0.3, 0.3], [0.14, 0.38], [0.14, 0.56], [0.18, 0.58], [0.1, 0.58]], 9, [0x3c1e26, 0x6a3034, 0x9a463a, 0xd88a48, 0x5a282c, 0xffa040, 0x3c1e26]),
    ...put(cut([[-0.18, -0.18], [0.18, -0.18], [0.16, 0.08], [0, 0.2], [-0.16, 0.08]], 0.14, 0xffe070), [0, -0.14, 0.32]),
    ...[-0.08, 0, 0.08].flatMap((x) => put(box(0.028, 0.32, 0.05, 0x3a1a20), [x, -0.14, 0.4])),
    ...put(hoop(0.41, 0.03, 0xffc058, 10), [0, 0.06, 0]),
  ],
  astrolabe: () => [
    ...put(hoop(0.42, 0.038, 0xffcf6a, 14), [0, 0, 0], 1, [Math.PI / 2, 0, 0]),
    ...put(hoop(0.3, 0.03, 0x5cb8ff, 12), [0, 0, 0], 1, [0.9, 0.4, 0]),
    ...put(hoop(0.2, 0.024, 0x9fe8ff, 10), [0, 0, 0], 1, [1.2, -0.5, 0.3]),
    ...put(rod([[-0.44, 0, 0], [0.44, 0, 0]], 0.024, 0xffcf6a, 5), [0, 0, 0], 1, [0, 0, 0.6]),
    ...put(ball(0.09, 0xb8f4ff), [0, 0, 0]),
    ...put(hoop(0.08, 0.025, 0xffcf6a, 8), [0, 0.48, 0], 1, [Math.PI / 2, 0, 0]),
  ],
  beacon: () => [
    ...lathe([[0, -0.46], [0.3, -0.44], [0.22, -0.1], [0.26, -0.06], [0.18, -0.02], [0.18, 0.24], [0.28, 0.28], [0, 0.48]], 8, [0x243a78, 0x3f70d0, 0x80c8ff, 0xffd270, 0x9ff0ff, 0x3f70d0, 0x243a78]),
    ...put(ball(0.14, 0xc8f8ff), [0, 0.12, 0]),
    ...put(hoop(0.32, 0.025, 0x80e0ff, 12), [0, 0.12, 0], 1, [0.25, 0, 0.18]),
  ],
  orrery: () => [
    ...lathe([[0, -0.44], [0.32, -0.44], [0.26, -0.34], [0.06, -0.28], [0.05, 0.08], [0, 0.1]], 8, [0x2a3c7a, 0xd8a84a, 0x4a78c8, 0xd8a84a, 0xffe08a]),
    ...put(ball(0.13, 0xffdc78), [0, 0.12, 0]),
    ...put(hoop(0.34, 0.022, 0x70c4ff, 12), [0, 0.12, 0], 1, [0.32, 0, 0.22]),
    ...put(hoop(0.46, 0.02, 0xffcf6a, 14), [0, 0.12, 0], 1, [-0.28, 0, -0.18]),
    ...put(ball(0.075, 0x58b4ff), [0.32, 0.19, 0.1]),
    ...put(ball(0.06, 0xb8f0ff), [-0.42, 0.04, 0.16]),
  ],
  watering: () => [
    ...lathe([[0, -0.32], [0.28, -0.32], [0.32, 0.02], [0.22, 0.2], [0.16, 0.22], [0, 0.18]], 9, [0x2e7a48, 0x5fd068, 0x88e87c, 0xffcf6a, 0x2e7a48]),
    ...rod([[0.26, -0.12, 0], [0.54, 0.18, 0]], (t) => 0.065 - t * 0.02, 0x4cb05c, 6),
    ...put(lathe([[0.05, 0], [0.13, 0.09], [0, 0.1]], 8, [0xffcf6a, 0xfff0a0]), [0.54, 0.18, 0], 1, [0, 0, -0.8]),
    ...put(hoop(0.17, 0.032, 0x4cb05c, 9, 0.65), [-0.24, 0.06, 0], 1, [Math.PI / 2, 0, 2.2]),
    ...around(4, (a) => put(ball(0.04, 0xa8f8ff), [0.64 + Math.cos(a) * 0.06, 0.26 + Math.sin(a) * 0.06, Math.sin(a) * 0.05])),
  ],
  trellis: () => [
    ...both(rod([[0.34, -0.44, 0], [0.34, 0.12, 0], [0.24, 0.36, 0], [0, 0.46, 0]], 0.04, 0x8a5838, 5)),
    ...[-0.24, 0, 0.22].flatMap((y) => put(box(0.66, 0.04, 0.04, 0xa67048), [0, y, 0])),
    ...[-0.14, 0.14].flatMap((x) => put(box(0.04, 0.72, 0.04, 0xa67048), [x, -0.06, 0])),
    ...[[-0.3, 0.18, 0.05], [0.3, 0.2, 0.05], [0, 0.44, 0.05], [-0.18, -0.1, 0.05], [0.2, -0.22, 0.05]].flatMap(([x, y, z], i) => put(ball(0.11, i % 2 ? 0x6ce072 : 0x46b858, 0.75), [x, y, z])),
    ...[[0.22, 0.36, 0.08], [-0.24, 0.04, 0.08], [0.06, 0.48, 0.08]].flatMap(([x, y, z]) => put(ball(0.055, 0xffe08a), [x, y, z])),
  ],
  greenhouse: () => [
    ...lathe([[0, -0.42], [0.42, -0.42], [0.42, -0.26], [0.38, -0.24], [0, -0.24]], 8, [0x4a6a44, 0x709a5c, 0xffcf6a, 0x3a5a38]),
    ...lathe([[0.38, -0.24], [0.4, 0.06], [0.28, 0.32], [0, 0.44]], 8, [0x90f0c8, 0xb8ffe0, 0xd8fff0]),
    ...around(4, (a) => put(hoop(0.39, 0.018, 0xffcf6a, 12, 0.5), [0, -0.22, 0], [1, 1.65, 1], [0, a, 0])),
    ...put(ball(0.14, 0x5fd068, 1.1), [0, -0.06, 0]),
    ...put(ball(0.06, 0xffe88a), [0, 0.48, 0]),
  ],
  chime: () => [
    ...put(hoop(0.28, 0.04, 0xffcf6a, 10, 0.65), [0, 0.3, 0], 1, [Math.PI / 2, 0, 0.4]),
    ...[-0.18, 0, 0.18].flatMap((x, i) => rod([[x, 0.18, 0], [x, -0.34 - (i === 1 ? 0.1 : 0), 0]], 0.042, i === 1 ? 0xb484ff : 0x7a4cd0, 6)),
    ...put(cut(rays(4, 0.14, 0.045), 0.06, 0xffe898), [0, -0.44, 0.04]),
  ],
  censer: () => [
    ...lathe([[0, -0.38], [0.24, -0.36], [0.1, -0.22], [0.3, -0.04], [0.34, 0.08], [0.22, 0.24], [0.08, 0.34], [0, 0.38]], 8, [0x3c1c68, 0xd8a84a, 0x5a30a0, 0x9b6bff, 0xd8a84a, 0x7a4ad0, 0xffd270]),
    ...put(hoop(0.35, 0.025, 0xffcf6a, 10), [0, 0.08, 0]),
    ...[[0, 0.46, 0, 0.07], [0.08, 0.56, 0, 0.055], [-0.06, 0.64, 0, 0.045]].flatMap(([x, y, z, r]) => put(ball(r, 0xd8b8ff), [x, y, z])),
  ],
  reliquary: () => [
    ...put(box(0.5, 0.12, 0.36, 0x361a5c, 0x241040), [0, -0.4, 0]),
    ...both(rod([[0.22, -0.34, 0], [0.24, 0.14, 0], [0.14, 0.38, 0], [0, 0.5, 0]], 0.05, 0x6a3ec0, 6)),
    ...put(hoop(0.18, 0.025, 0xffcf6a, 12), [0, 0.04, 0], 1, [Math.PI / 2, 0, 0]),
    ...put(ball(0.12, 0x1e0e38), [0, 0.04, 0]),
    ...put(cut(rays(4, 0.12, 0.035), 0.05, 0xffe490), [0, 0.54, 0]),
  ],

  // ---- Echoes of Eternity, after the pictures on the cards ----
  /** The blade is in pieces, and light holds them together. */
  shardblade: () => [
    ...rod([[0, -0.06, 0], [0, 0.66, 0]], 0.028, 0xffe27a, 4), ...range(4).flatMap((i) => put(cut([[0, -0.09], [0.125, -0.03], [0.1, 0.08], [-0.1, 0.05], [-0.125, -0.06]], 0.1, i % 2 ? 0xffa27c : 0xff5a44), [(i % 2 ? 1 : -1) * 0.015, 0.07 + i * 0.155, 0.01])),
    ...put(cut([[-0.09, -0.04], [0.09, -0.04], [0, 0.2]], 0.09, 0xff7a5c), [0, 0.69, 0]),
    ...both(put(cut([[0, -0.05], [0.26, 0.1], [0.12, -0.07]], 0.07, 0xf0a040, [0.12, 0]), [0.02, -0.08, 0])), ...put(ball(0.075, 0xffe27a), [0, -0.09, 0.03]), ...rod([[0, -0.14, 0], [0, -0.44, 0]], 0.042, 0x5a3050, 6),
  ],
  /** A map of the ground below in a golden ring, with three needles. */
  geocompass: () => [
    ...put(hoop(0.44, 0.045, 0xf0a840, 18), [0, 0, 0], 1, [Math.PI / 2, 0, 0]), ...slab(range(18).map((i) => spin(0.41, (i / 18) * TAU)), 0.04, 0x2f6fb8, 0x1d3f80),
    ...[[-0.14, 0.13, 0.17, 0x57b8d8], [0.17, 0.08, 0.13, 0x4a94d0], [-0.03, -0.2, 0.15, 0x57b8d8]].flatMap(([x, y, r, color]) => put(cut(range(6).map((i) => spin(r * (i % 2 ? 0.8 : 1), (i / 6) * TAU)), 0.05, color, [0, 0], false), [x, y, 0.022])),
    ...[[0.4, 0x7dfff0], [2.5, 0xffd35a], [4.4, 0xff6a88]].flatMap(([a, color]) => put(cut([[-0.035, 0], [0, -0.09], [0.035, 0], [0, 0.35]], 0.05, color, [0, 0], false), [0, 0, 0.07], 1, [0, 0, a])), ...put(ball(0.05, 0xfff4d8), [0, 0, 0.1]),
  ],
  /** A breastplate grown out of crystal. */
  carapace: () => [
    ...both(range(4).flatMap((i) => put(cut([[0.015, -0.1], [0.3 - i * 0.055, 0.03], [0.32 - i * 0.055, 0.15], [0.015, 0.03]], 0.1, [0x2fae84, 0x3fc79a, 0x2c8f8c, 0x46608c][i], [0.15, 0.03]), [0, 0.2 - i * 0.17, 0]))),
    ...both(put(cut([[0, -0.1], [0.15, 0.04], [0.23, 0.32], [0.02, 0.12]], 0.1, 0x7dffb8, [0.1, 0.08]), [0.27, 0.26, 0])), ...put(cut([[0, -0.17], [0.075, 0], [0, 0.17], [-0.075, 0]], 0.13, 0xffdc6a), [0, 0.09, 0.07]),
  ],
  /** Scales that hang from a collar and don't fall, with the bands that hold them. */
  gravitymantle: () => [
    ...hoop(0.27, 0.05, 0xf0b04a, 12).map((face) => ({ ...face, at: face.at.map(([x, y, z]): Point => [x, y + 0.34, z]) as Face["at"] })),
    ...range(4).flatMap((row) => around(9, (a, i) => put(cut([[0, -0.1], [0.07, 0], [0, 0.09], [-0.07, 0]], 0.04, [0x3fc79a, 0xffc85a, 0x4a6aa0, 0x2fae84][(i + row * 2) % 4]), [Math.sin(a + row * 0.35) * (0.3 + row * 0.045), 0.22 - row * 0.17, Math.cos(a + row * 0.35) * (0.3 + row * 0.045)], 1, [0, a + row * 0.35, 0]))),
    ...[[0.1, 0.44, 0.16], [-0.16, 0.5, -0.14]].flatMap(([y, r, tilt]) => put(hoop(r, 0.014, 0x7dffb8, 18), [0, y, 0], 1, [0.12, 0, tilt])),
  ],
  /** Silver rings that never touch, and in the crystals on them those who wore it before. */
  echocrown: () => [
    ...range(3).flatMap((i) => put(hoop(0.38 + i * 0.025, 0.026, i % 2 ? 0x7dfff0 : 0xc4d0f0, 18), [0, -0.16 + i * 0.11, 0], 1, [0.1 - i * 0.07, 0, 0.09 - i * 0.09])),
    ...around(7, (a, i) => put(cut([[0, -0.13], [0.06, -0.02], [0, 0.2], [-0.06, -0.02]], 0.1, i ? 0xc896ff : 0x7dfff0), [Math.sin(a) * 0.42, i ? 0.24 : 0.12, Math.cos(a) * 0.42], i ? 1 : 1.35, [0, a, 0])),
  ],
  /** Crystal that beats, between ribs of copper. */
  mountainheart: () => [
    ...put(cut([[0, -0.5], [0.13, -0.05], [0, 0.56], [-0.13, -0.05]], 0.3, 0x8affc4), [0, 0, 0]), ...both(put(cut([[0, -0.34], [0.12, 0], [0.02, 0.36], [-0.1, 0.02]], 0.22, 0x46d8a4), [0.18, 0.06, -0.02], 1, [0, 0, -0.35])),
    ...range(3).flatMap((i) => both(rod([[0, -0.44 + i * 0.12, 0.17], [0.22, -0.26 + i * 0.13, 0.14], [0.36 - i * 0.015, 0.02 + i * 0.12, 0]], 0.04, i % 2 ? 0xf0a040 : 0xc0623a, 5))),
    ...put(ball(0.12, 0xffe27a, 1, 9), [0, -0.02, 0.2]), ...put(hoop(0.145, 0.028, 0xf0a040, 12), [0, -0.02, 0.2], 1, [Math.PI / 2, 0, 0]),
  ],
  /** Of the Dominion: plain gold, five points and one red stone. */
  crowngold: () => [...hoop(0.36, 0.05, 0xffb83c, 15), ...around(5, (a) => put(cut([[-0.2, 0], [0.2, 0], [0.08, 0.16], [0, 0.42], [-0.08, 0.16]], 0.07, 0xffd35a, [0, 0.1]), [Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35], 1, [0.12, a, 0])), ...around(5, (a) => put(ball(0.045, 0xfff0c0), [Math.sin(a) * 0.4, 0.42, Math.cos(a) * 0.4])), ...put(cut([[0, -0.1], [0.06, 0], [0, 0.12], [-0.06, 0]], 0.1, 0xff3f5a), [0, 0.1, 0.42])],
  /** A long red banner of the Dominion, with its sun. */
  standard: () => [...slab([[-0.17, 0.5], [0.17, 0.5], [0.17, -0.44], [0, -0.28], [-0.17, -0.44]], 0.04, 0xd02c44, 0xffc24a), ...put(box(0.46, 0.05, 0.07, 0xffc24a, 0xe8963c), [0, 0.5, 0]), ...put(cut(rays(8, 0.12, 0.06), 0.06, 0xffe27a, [0, 0], false), [0, 0.24, 0.022])],
  /** A splinter of a storm out on the glass plains. */
  hailshard: () => [...cut([[0, -0.5], [0.14, -0.1], [0.1, 0.24], [0, 0.5], [-0.12, 0.2], [-0.15, -0.12]], 0.26, 0xff7a5c, [0.02, 0]), ...put(cut([[0, -0.24], [0.08, 0], [0, 0.26], [-0.08, 0]], 0.18, 0xffe27a), [-0.16, 0.08, 0.02], 1, [0, 0, 0.35])],
  /** Who isn't there anymore: robe, hood and one line of light. */
  echoghost: () => [...lathe([[0, -0.48], [0.24, -0.46], [0.12, 0.1], [0.19, 0.22], [0.06, 0.28]], 8, [0x5a3ab0, 0x8a62e0, 0xb48cff, 0x6a48c0]), ...put(ball(0.115, 0x2c1c5c, 1.2, 8), [0, 0.37, 0]), ...put(box(0.16, 0.035, 0.04, 0xf0dcff), [0, 0.38, 0.1]), ...put(hoop(0.15, 0.028, 0xd8b8ff, 12), [0, 0.26, 0])],
  /** A ship of the Houses that takes its fill from the ground. */
  reaper: () => [...both(cut([[0, 0.34], [0.58, 0.02], [0.5, -0.12], [0.16, -0.02], [0, -0.2]], 0.12, 0x8fb0b8, [0.16, 0.08])), ...put(ball(0.13, 0x7dffb8, 1, 8), [0, 0.08, 0.07]), ...both(put(cut([[-0.04, 0], [0.04, 0], [0, -0.26]], 0.05, 0x7dffb8), [0.26, -0.06, 0]))],
  /** One of the Dominion's guards: ivory robe, red sash, golden helmet with a ray on it. */
  courtier: () => [
    ...lathe([[0, -0.5], [0.23, -0.49], [0.12, 0.02], [0.17, 0.17], [0.05, 0.24]], 8, [0xb8a890, 0xfff0d8, 0xe8d4b4, 0xffc24a]), ...put(slab([[-0.055, 0.16], [0.055, 0.16], [0.075, -0.46], [-0.075, -0.46]], 0.03, 0xc8283c, 0xffc24a), [0, 0, 0.16], 1, [-0.12, 0, 0]),
    ...both(put(ball(0.07, 0xffc24a, 0.8, 6), [0.17, 0.15, 0])), ...put(ball(0.1, 0xffb83c, 1.25, 8), [0, 0.33, 0]), ...put(box(0.13, 0.03, 0.04, 0x5a1c30), [0, 0.33, 0.085]), ...put(cut([[-0.045, 0], [0.045, 0], [0, 0.22]], 0.05, 0xffe89a), [0, 0.42, 0]),
  ],
  /** A palace gate's pillar: fluted, with gold at both ends. */
  pillar: () => [...lathe([[0, -0.5], [0.2, -0.5], [0.2, -0.44], [0.13, -0.41], [0.115, 0.38], [0.19, 0.42], [0.19, 0.48], [0, 0.5]], 8, [0xffc24a, 0xffc24a, 0xe89a3c, 0xf4e6d0, 0xe89a3c, 0xffd870, 0xffc24a]), ...put(hoop(0.15, 0.02, 0xc8283c, 8), [0, -0.12, 0])],
  /** An arm of the forge: two dark joints with fire in them and three fingers. Its shoulder is down. */
  forgearm: () => [
    ...put(ball(0.11, 0x4a3a58, 1, 8), [0, -0.44, 0]), ...rod([[0, -0.42, 0], [0.05, -0.02, 0]], (t) => 0.085 - t * 0.025, 0x3c2f4c, 6), ...rod([[0.015, -0.34, 0.07], [0.045, -0.06, 0.055]], 0.018, 0xff7a2c, 4), ...put(ball(0.085, 0xff8a3c, 1, 8), [0.05, 0, 0]),
    ...rod([[0.05, 0.02, 0], [-0.02, 0.28, 0]], (t) => 0.065 - t * 0.01, 0x5a4668, 6), ...put(hoop(0.075, 0.022, 0xff7a2c, 8), [-0.01, 0.24, 0]), ...[-0.09, 0, 0.09].flatMap((x) => rod([[-0.02 + x * 0.5, 0.28, 0], [-0.02 + x * 1.3, 0.39, 0.02], [-0.02 + x * 0.8, 0.5, 0.05]], (t) => 0.03 - t * 0.02, 0xffb05c, 4)),
  ],
  /** One golden tablet, broken in two. */
  treaty: () => [
    ...slab([[-0.4, 0.42], [-0.02, 0.47], [-0.11, 0.2], [-0.02, 0.03], [-0.13, -0.2], [-0.06, -0.44], [-0.36, -0.38]], 0.09, 0xf0a840, 0xffe27a), ...put(slab([[0.05, 0.45], [0.42, 0.38], [0.38, -0.4], [0.02, -0.45], [-0.04, -0.2], [0.06, 0.02], [-0.03, 0.2]], 0.09, 0xffc25a, 0xffe27a), [0.05, -0.03, 0], 1, [0, 0, -0.12]),
    ...[0.24, 0.08, -0.08, -0.24].flatMap((y) => both(put(box(0.17, 0.028, 0.11, 0x7a4a9c), [0.23, y, 0]))),
  ],
  /** What the Architects lock with: rings in each other, and light in the middle. */
  vaultseal: () => [
    ...range(3).flatMap((i) => [...put(hoop(0.47 - i * 0.14, 0.045, 0xe8dcf4, 18), [0, -0.12 + i * 0.12, 0]), ...put(hoop(0.475 - i * 0.14, 0.016, 0xffd35a, 18), [0, -0.05 + i * 0.12, 0]), ...around(3, (a) => put(box(0.09, 0.07, 0.1, 0xb8a0e8, 0x7a5cc0), [Math.sin(a + i) * (0.47 - i * 0.14), -0.12 + i * 0.12, Math.cos(a + i) * (0.47 - i * 0.14)], 1, [0, a + i, 0]))]),
    ...put(ball(0.09, 0xffe898), [0, 0.2, 0]),
  ],
} satisfies Record<string, () => Face[]>;

export type ShapeId = keyof typeof make;
export const SHAPES: Record<ShapeId, () => Face[]> = make;
/** Those that take the color of whoever uses them: all above "small things". */
const names = Object.keys(make) as ShapeId[];
export const TINTED: ReadonlySet<ShapeId> = new Set(names.slice(0, names.indexOf("bean")));

/** A shape as triangles for the graphics card: places, and for each corner its color and its `way`. */
export function trianglesOf(id: ShapeId): { positions: Float32Array; colors: Uint8Array } {
  const faces = SHAPES[id](), positions = new Float32Array(faces.length * 9), colors = new Uint8Array(faces.length * 12);
  const heights = faces.flatMap(({ at }) => at.map(([, y]) => y)), low = Math.min(...heights), high = Math.max(...heights) - low || 1;
  faces.forEach(({ at, color, way }, i) => at.forEach((point, k) => {
    positions.set(point, i * 9 + k * 3);
    const t = way ? way[k] : (point[1] - low) / high;
    colors.set([color >> 16, (color >> 8) & 255, color & 255, Math.round(Math.max(0, Math.min(1, t)) * 255)], i * 12 + k * 4);
  }));
  return { positions, colors };
}
