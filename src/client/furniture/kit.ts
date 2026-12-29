/**
 * Building blocks for the models of the furniture sets. As in `homeParts.ts`, models face +Z and stand on y = 0 around their middle.
 * A box costs 24 points, a large ball or ring a few hundred, and a model has 1300 at most.
 */
import { CREAM, INK, around, pair, strand, type Part, type Shape } from "../parts.js";
import type { MaterialKind } from "../style.js";

export { CREAM, INK, around, pair, strand, type Part, type MaterialKind };
export type V3 = [number, number, number];

/** What one set's file gives: its models, what shines on its lamps, the light they throw on the floor and its rugs rolled up. All by the id in `FURNITURE`. */
export interface SetModels {
  models: Record<string, Part[]>;
  lights?: Record<string, Part[]>;
  pools?: Record<string, [color: number, wide: number, alpha: number]>;
  rolls?: Record<string, [thick: number, out: number, back: number]>;
  /** One leaf of each gate, hinged at x = 0 and reaching to x = 0.33. */
  leaves?: Record<string, Part[]>;
}

export const FLAT: V3 = [Math.PI / 2, 0, 0];
export const SIDEWAYS: V3 = [0, 0, Math.PI / 2];

const maker = (shape: Shape) => (color: number, at: V3, size: V3, kind?: MaterialKind, turn?: V3, glow?: number): Part => [shape, color, at, size, turn, glow, kind];
export const box = maker("box"), ball = maker("ball"), tube = maker("tube"), cone = maker("cone"), ring = maker("ring"), gem = maker("gem");
/** A part that shines. */
export const glow = (shape: Shape, color: number, at: V3, size: V3, strength = 1.4, turn?: V3): Part => [shape, color, at, size, turn, strength];

export const both = (make: (side: number) => Part[]): Part[] => [...make(-1), ...make(1)];
export const grid = (count: number, apart: number) => Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * apart);
/** Four corners around `z`. */
export const corners = (x: number, z: number, make: (x: number, z: number) => Part | Part[], middle = 0): Part[] =>
  [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => { const made = make(a * x, middle + b * z); return (Array.isArray(made[0]) ? made : [made]) as Part[]; }));

/** Four legs from the floor up to `high`. */
export const legs = (color: number, x: number, z: number, high: number, thick = 0.06, kind: MaterialKind = "painted", middle = 0, shape: Shape = "box"): Part[] =>
  corners(x, z, (a, b) => [shape, color, [a, high / 2, b], [thick, high, thick], undefined, undefined, kind], middle);

/** A cushion whose top is at `top`. */
export const cushion = (color: number, x: number, top: number, z: number, w: number, h: number, d: number): Part => box(color, [x, top - h / 2, z], [w, h, d], "cloth");

/** A knob or a bar to pull at, on a front at `z`. */
export const knob = (color: number, x: number, y: number, z: number): Part => ball(color, [x, y, z + 0.015], [0.045, 0.045, 0.04], "metal");
export const bar = (color: number, x: number, y: number, z: number, long = 0.16, upright = false): Part => box(color, [x, y, z + 0.015], upright ? [0.03, long, 0.03] : [long, 0.03, 0.03], "metal");

/** Rows and columns of drawer fronts on a face at `z`, from `low` to `high`. */
export function drawers(color: number, handle: number, w: number, low: number, high: number, z: number, rows: number, columns = 1, pull: "knob" | "bar" = "knob", x = 0): Part[] {
  const cw = w / columns, ch = (high - low) / rows;
  return grid(columns, cw).flatMap((cx) => Array.from({ length: rows }, (_, r) => low + ch * (r + 0.5)).flatMap((y): Part[] => [
    box(color, [x + cx, y, z + 0.008], [cw - 0.04, ch - 0.04, 0.02]),
    pull === "knob" ? knob(handle, x + cx, y, z + 0.015) : bar(handle, x + cx, y, z + 0.015, Math.min(0.2, cw * 0.4)),
  ]));
}

/** A row of books standing on `y`, starting at `from`. */
export const books = (colors: number[], from: number, y: number, z: number, count: number, tall = 0.24, deep = 0.2): Part[] => Array.from({ length: count }, (_, i) => {
  const h = tall * (0.8 + ((i * 7) % 5) * 0.05);
  return box(colors[i % colors.length], [from + i * 0.07, y + h / 2, z], [0.06, h, deep]);
});

/** A plate, a bowl or a cup standing on `y`. */
export const plate = (color: number, x: number, y: number, z: number, w = 0.24): Part => tube(color, [x, y + 0.008, z], [w, 0.016, w], "ceramic");
export const mug = (color: number, x: number, y: number, z: number, w = 0.1): Part => tube(color, [x, y + w * 0.55, z], [w, w * 1.1, w], "ceramic");

/** A pot with a plant of leaves. */
export const potted = (pot: number, leaf: number, x: number, y: number, z: number, size = 1): Part[] => [
  tube(pot, [x, y + 0.08 * size, z], [0.16 * size, 0.16 * size, 0.16 * size], "ceramic"),
  ...around(4, (a): Part => ball(leaf, [x + Math.sin(a) * 0.06 * size, y + 0.24 * size, z + Math.cos(a) * 0.06 * size], [0.08 * size, 0.2 * size, 0.05 * size], "cloth", [Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5])),
];

/** Rugs: at most 5 layers, each 0.004 above the one below. */
export const LAYER = 0.004;
export const mat = (layer: number, color: number, w: number, d: number, x = 0, z = 0, turn = 0): Part => box(color, [x, (layer * LAYER) / 2, z], [w, layer * LAYER, d], "cloth", turn ? [0, turn, 0] : undefined);
export const patch = (layer: number, color: number, x: number, z: number, w: number, d = w): Part => tube(color, [x, (layer - 0.5) * LAYER, z], [w, LAYER, d], "cloth");
export const fringe = (x: number, count: number, apart: number, color: number): Part[] => both((s) => grid(count, apart).map((z) => box(color, [s * x, LAYER / 2, z], [0.06, LAYER, 0.03], "cloth")));

/** Moves parts by an offset. */
export const moved = (parts: Part[], dx: number, dy: number, dz: number): Part[] => parts.map(([shape, color, [x, y, z], ...rest]): Part => [shape, color, [x + dx, y + dy, z + dz], ...rest] as Part);
