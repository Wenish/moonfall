/** What the entrances in this folder are put together from, besides the blocks in `spellBlocks.ts`: plates of light, tracers and the figure's own stance. */
import type { FlatMaterial } from "@pixi/3d";
import type { SoundId } from "../soundConfig.js";
import { chance } from "../spellBlocks.js";
import type { Point } from "../spellShapes.js";
import { LEAN, clamp, smooth, type Prop, type Show } from "../spellStage.js";
import type { PlateId } from "./plates.js";

/** How the figure itself stands, added to how it would. `shade` shows it all in one color. */
export interface Stance { seen: boolean; x: number; y: number; z: number; turn: number; lean: number; size: number; shade: number | null; }
export interface Place {
  /** 1 if it's on the near side of the table, -1 on the far one. */
  near: number;
  /** How tall it is. */
  tall: number;
  /** Dr. Mofu, on the moon he raised: it comes up in front of him, and he steps down from it. */
  dark?: boolean;
  quake: (force: number) => void;
}
export interface Entrance { seconds: number; sound: SoundId; stage: (s: Show, p: Place) => void; stance: (t: number, s: Stance, p: Place) => void; }

export const TAU = Math.PI * 2, GOLD = 0xffcf6b, PALE = 0xfff4d8;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const between = (a: Point, b: Point, k: number): Point => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** 0 before `from`, 1 after `to`. */
export const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
/** Above the far side of the table there's little room in the picture: what flies there stays lower, and more in front. */
export const low = (near: number, by: number) => (near > 0 ? 1 : by);
/** Makes the gray of a small moon white, for snow. */
export const WHITE: [number, number, number, number] = [1.12, 1.24, 1.08, 1];
/** Lumps of snow that fly off and lie where they fall for a moment. */
export const flurry = (s: Show, count: number, from: number, to: number, high: number, { speed = 1.6, up = 1.9, size = 0.24, seed = 0 } = {}) => s.many("moon", 0xffffff, count, from, to, (node, i, k) => {
  const a = ((i + chance(i, seed)) / count) * TAU, t = k * (to - from), power = speed * (0.5 + 0.5 * chance(i, seed + 1)), rise = up * (0.5 + 0.7 * chance(i, seed + 2)), y = high + rise * t - 3.4 * t * t, gone = 1 - smooth((k - 0.7) / 0.3), broad = size * (0.6 + 0.7 * chance(i, seed + 4)) * gone + 0.001;
  // where it touches the table it stays, and is flat
  const land = (rise + Math.sqrt(rise * rise + 13.6 * high)) / 6.8, out = power * Math.min(t, land);
  (node.material as FlatMaterial).data.hue = WHITE;
  node.position.set(Math.sin(a) * out, Math.max(0.05, y), Math.cos(a) * out * 0.85); node.rotation.set(i, 0, i * 2); node.scale.set(broad, broad * (t > land ? 0.7 : 1), broad);
}, 0.3);

/** A picture of light that faces the camera. `move` says how large and how open it is at `t`. */
export function plate(s: Show, kind: PlateId, tone: number, deep: number, from: number, to: number, at: Point, look: (t: number, k: number) => { size: number; open: number; hot?: number; alpha?: number; at?: Point; roll?: number; tall?: number }, flat = false): Prop {
  return s.plate(kind, tone, deep, from, to, ({ node, material }, k, t) => {
    const { size, open, hot = 0, alpha = 1, at: now = at, roll = 0, tall = size } = look(t, k);
    node.position.set(...now);
    node.rotation.set(flat ? -Math.PI / 2 : LEAN, 0, roll);
    node.scale.set(Math.max(0.001, size), Math.max(0.001, tall), 1);
    material.data.plate = [(material.data.plate as number[])[0], open, t - from, hot];
    material.alpha = alpha;
  });
}
/** A straight line of light from one place to another. It shoots out, and thins until it's gone. */
export function tracer(s: Show, color: number, start: Point, end: Point, from: number, to: number, thick = 1, stay = 0.35) {
  const d: Point = [end[0] - start[0], end[1] - start[1], end[2] - start[2]], long = Math.hypot(...d) || 1, [x, y, z] = d.map((v) => v / long);
  // the turn from straight up to there
  const w = 1 + y, n = Math.hypot(z, x, w) || 1, turn = { x: z / n, y: 0, z: -x / n, w: w / n };
  s.put("bar", color, from, to, ({ node }, k) => {
    const out = smooth(k / 0.16), thin = 1 - smooth((k - stay) / (1 - stay));
    node.position.set(...between(start, end, out / 2));
    node.quaternion = turn;
    node.scale.set(Math.max(0.001, 0.09 * thick * thin), Math.max(0.001, long * out), Math.max(0.001, 0.14 * thick * thin));
  }, 1.6);
}
/** Fades something out into light at the end of its time. */
export const leave = ({ material }: Prop, k: number, from: number, glow = 0) => { material.data.reveal = [k > from ? smooth((k - from) / (1 - from)) * 1.12 - 0.05 : -1, 2, glow, (material.data.reveal as number[])[3]]; };

/** Ghosts of fighters, who stand in a half circle behind it, aim and fire. */
export function posse(s: Show, color: number, count: number, near: number, { from, fire, to, radius = 0.95, size = 0.62, sink = [0, 0.3, 0] as Point }: { from: number; fire: number; to: number; radius?: number; size?: number; sink?: Point }) {
  range(count).forEach((i) => {
    const a = Math.PI * (0.08 + (0.84 * i) / (count - 1)), left = Math.cos(a) > 0 ? 1 : -1, at: Point = [-Math.cos(a) * radius, 0, -Math.sin(a) * radius * 0.62 + 0.08], come = from + 0.05 * (count - Math.abs(i - (count - 1) / 2) * 2) / 2;
    s.put("gunslinger", color, come, to, (prop, k, t) => {
      const { node, material } = prop, up = smooth(part(t, come, come + 0.4)), gone = smooth(part(t, to - 0.34, to)), kick = t > fire ? Math.exp(-(t - fire) * 9) : 0, [x, y, z] = between([at[0], 0, at[2]], sink, gone);
      node.position.set(x + left * kick * -0.05, y + size * 0.5 * (0.6 + 0.4 * up), z);
      node.rotation.set(LEAN * 0.35, 0, gone * 5 * left + left * kick * 0.12);
      node.scale.set(left * Math.max(0.001, size * (1 - gone)), Math.max(0.001, size * (1 - gone)), Math.max(0.001, size * (1 - gone)));
      material.data.reveal = [-1, up * 1.15, 0.7 + kick, 1];
    });
    const muzzle: Point = [at[0] + left * size * 0.56, size * 0.685, at[2] + 0.12];
    s.many("star", PALE, 1, fire, fire + 0.24, (node, _, k) => { node.position.set(...muzzle); node.rotation.set(LEAN, 0, k); node.scale = Math.max(0.001, 0.42 * (1 - k)); }, 1);
  });
}
