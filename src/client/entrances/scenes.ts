/**
 * How each super rare of Neon Outlaws comes to the table: nine short films of 2 to 3 seconds. Each has the same beats, a sign of what's
 * coming, the figure, the one thing it's known for, and what's left of it. They're put together from the blocks in `spellBlocks.ts` and
 * the plates of light in `plates.ts`, and run on the stage of `spellStage.ts`. Nothing here decides anything: the monster is on the table
 * from the start, its Power is shown, and it can be attacked, moved or destroyed at any time.
 */
import type { SoundId } from "../soundConfig.js";
import { chance, column, facing, grow, pool, rain, ring, scatter, shock, swirl, wind, rays } from "../spellBlocks.js";
import type { Point, ShapeId } from "../spellShapes.js";
import { LEAN, clamp, fast, smooth, spring, swell, type Prop, type Show } from "../spellStage.js";
import type { PlateId } from "./plates.js";

/** How the figure itself stands, added to how it would. `shade` shows it all in one color. */
export interface Stance { seen: boolean; x: number; y: number; z: number; turn: number; lean: number; size: number; shade: number | null; }
export interface Place {
  /** 1 if it's on the near side of the table, -1 on the far one. */
  near: number;
  /** How tall it is. */
  tall: number;
  quake: (force: number) => void;
}
export interface Entrance { seconds: number; sound: SoundId; stage: (s: Show, p: Place) => void; stance: (t: number, s: Stance, p: Place) => void; }

const TAU = Math.PI * 2, GOLD = 0xffcf6b, PALE = 0xfff4d8;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const between = (a: Point, b: Point, k: number): Point => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** 0 before `from`, 1 after `to`. */
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));

/** A picture of light that faces the camera. `move` says how large and how open it is at `t`. */
function plate(s: Show, kind: PlateId, tone: number, deep: number, from: number, to: number, at: Point, look: (t: number, k: number) => { size: number; open: number; hot?: number; alpha?: number; at?: Point; roll?: number; tall?: number }, flat = false): Prop {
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
function tracer(s: Show, color: number, start: Point, end: Point, from: number, to: number, thick = 1, stay = 0.35) {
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
const leave = ({ material }: Prop, k: number, from: number, glow = 0) => { material.data.reveal = [k > from ? smooth((k - from) / (1 - from)) * 1.12 - 0.05 : -1, 2, glow, (material.data.reveal as number[])[3]]; };

/** Ghosts of fighters, who stand in a half circle behind it, aim and fire. */
function posse(s: Show, color: number, count: number, near: number, { from, fire, to, radius = 0.95, size = 0.62, sink = [0, 0.3, 0] as Point }: { from: number; fire: number; to: number; radius?: number; size?: number; sink?: Point }) {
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

export const ENTRANCES = {
  // ---------------------------------------------------------------- Cindra

  // she whirls in before a striped sunset, throws eight rounds in the air and shoots every one of them: their tracks draw a constellation
  "cindra-scarlett": {
    seconds: 2.5, sound: "enterScarlett",
    stance(t, s) {
      s.seen = t > 0.16;
      s.turn = -TAU * 2 * (1 - fast(part(t, 0.16, 0.72))) + TAU * smooth(part(t, 1.68, 2.02));
      s.size = spring(part(t, 0.16, 0.5)); s.y = 0.10 * Math.sin(Math.PI * part(t, 0.5, 0.85)) + 0.06 * Math.sin(Math.PI * part(t, 1.68, 2.02));
      s.lean = t > 1.02 && t < 1.6 ? -0.05 * Math.abs(Math.sin((t - 1.02) * 42)) : 0;
    },
    stage(s, { tall, quake }) {
      const middle: Point = facing([0, tall * 1.35, -0.1], 0, 0), guns = [facing([0, tall * 0.98, 0.1], -0.17, 0), facing([0, tall * 0.98, 0.1], 0.17, 0)];
      s.dusk(1, 0, 2.4);
      s.lamp(0xff3c5a, 11, 0.05, 2.4, [0, 1, 0.4]);
      plate(s, "horizon", 0xff4a6a, 0x8a1a6a, 0, 2.45, [0, tall * 0.95, -0.5], (t) => ({ size: 1.85, open: spring(t / 0.45), alpha: 0.85 * (1 - smooth((t - 2) / 0.45)) }));
      swirl(s, 0xff5a4a, 0.1, 0.8, { radius: 0.5, high: tall, spinning: 9 }); swirl(s, 0xff9adf, 0.16, 0.86, { radius: 0.4, high: tall * 1.2, turn: 2.4, spinning: 9 });
      ring(s, 0xff6a5a, 1.7, 0.18, 0.8);
      const stars = range(8).map((i): Point => { const a = (i / 8) * TAU + 0.3, r = 0.52 + 0.14 * (i % 2); return facing(middle, Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.86 + 0.08); });
      stars.forEach((star, i) => {
        const thrown = 0.5 + chance(i, 2) * 0.1, shot = 1.02 + i * 0.066, start = guns[i % 2];
        s.put("bullet", 0xffffff, thrown, shot, ({ node }, _, t) => { const way = 1 - (1 - part(t, thrown, thrown + 0.42)) ** 2.4, [x, y, z] = between(start, star, way); node.position.set(x, y + 0.012 * Math.sin(t * 9 + i), z); node.rotation.set(LEAN, 0, t * 13 + i); node.scale = 0.15; }, 0.9);
        tracer(s, i % 2 ? 0xffb05a : 0xff6a8a, start, star, shot, shot + 0.5, 0.8, 0.2);
        // each star is tied to the third next
        tracer(s, i % 2 ? 0xff5ab0 : 0xffc86a, star, stars[(i + 3) % 8], shot + 0.05, 2.35, 0.34, 0.6);
        rays(s, PALE, 5, 0.26, shot, shot + 0.3, star, i);
        s.many("star", PALE, 1, shot, 2.35, (node, _, k, t) => { node.position.set(...star); node.rotation.set(LEAN, 0, t); node.scale = Math.max(0.001, (0.17 + 0.03 * Math.sin(t * 14 + i)) * (1 - smooth((k - 0.7) / 0.3))); }, 1);
      });
      s.cue(1.02, () => quake(0.25)); s.cue(1.56, () => quake(0.45));
      s.cue(1.62, () => { ring(s, GOLD, 2.0, 1.62, 2.2); });
      scatter(s, "star", 0xff9a6a, 14, 1.6, 2.45, middle, { size: 0.1, speed: 1.5, up: 0.7, glow: 1 });
    },
  },

  // a sun forms in the chamber of his cannon, and he lets it go over the enemy's heads
  "cindra-jax": {
    seconds: 2.5, sound: "enterJax",
    stance(t, s, { near }) {
      const load = part(t, 0.3, 1.08), kick = t > 1.1 ? Math.exp(-(t - 1.1) * 4.5) : 0;
      s.seen = t > 0.08; s.size = spring(part(t, 0.08, 0.42)) * (1 + 0.03 * load * Number(t < 1.1)); s.x = 0.012 * Math.sin(t * 90) * load * Number(t < 1.1); s.z = near * 0.26 * kick; s.lean = -0.28 * kick;
    },
    stage(s, { near, tall, quake }) {
      const core: Point = facing([-0.24, tall * 0.42, near * 0.34], 0, 0), sky: Point = [0.5, 2.3, -near * 3.4];
      s.dusk(1, 0, 2.3);
      s.lamp(0xff8a2c, 13, 0.05, 2.2, [0, 0.9, 0.5]);
      pool(s, 0xff7a2c, 1.7, 0.05, 2.3);
      wind(s, "flame", 0xffa04a, 16, 0.1, 1.1, { radius: 0.62, high: tall * 1.2, size: 0.17, turns: 1.4, down: true, glow: 0.9 });
      // light runs into it from all sides
      s.many("ray", GOLD, 18, 0.2, 1.06, (node, i, _, t) => { const way = (t * 2.1 + chance(i, 5)) % 1, a = (i / 18) * TAU, r = 0.75 * (1 - way) + 0.1; node.position.set(...facing(core, Math.cos(a) * r, Math.sin(a) * r)); node.rotation.set(LEAN, 0, a - Math.PI / 2); node.scale.set(1.3, Math.max(0.001, 0.2 * Math.sin(way * Math.PI)), 1); }, 1);
      plate(s, "sun", 0xff9a2c, 0xe0301c, 0.18, 1.1, core, (t) => ({ size: 0.34 + 0.56 * smooth((t - 0.18) / 0.9) + 0.03 * Math.sin(t * 40), open: 0.95 }));
      const go = 1.1;
      s.cue(go, () => quake(1));
      plate(s, "sun", 0xffb03c, 0xe0301c, go, go + 0.62, core, (_, k) => ({ size: 0.9 + 1.35 * k, open: 0.95, at: between(core, sky, k ** 1.25), alpha: 1 - smooth((k - 0.8) / 0.2) }));
      tracer(s, 0xffc86a, core, sky, go, go + 0.55, 3.4, 0.1);
      rays(s, PALE, 16, 1.0, go, go + 0.45, core, 8);
      shock(s, 0xff8a3c, 1.5, go, go + 0.6, undefined, 0.34);
      for (const [i, size] of [2.0, 2.9, 3.6].entries()) { ring(s, i ? 0xff8a3c : PALE, size, go + i * 0.1, go + 0.75 + i * 0.12); }
      scatter(s, "rock", 0xffffff, 13, go, 2.4, [0, 0.12, 0], { size: 0.12, speed: 2.1, up: 2.0, seed: 3 });
      scatter(s, "flame", 0xffa84a, 14, go, 2.3, core, { size: 0.15, speed: 1.9, up: 1.5, glow: 1 });
      rain(s, "flame", 0xff8a4a, 12, 1.5, 2.45, { radius: 0.8, high: 1.2, size: 0.08, glow: 1 });
    },
  },

  // ---------------------------------------------------------------- Vitrix

  // the world tears open beside her place, she charges through, and what she ran through stays broken for a moment
  "vitrix-nyxara": {
    seconds: 2.2, sound: "enterNyxara",
    stance(t, s, { near }) {
      const run = part(t, 0.5, 0.86), stop = t > 0.86 ? Math.exp(-(t - 0.86) * 6) : 0;
      s.seen = t > 0.5; s.x = -1.02 * (1 - run ** 0.7) + 0.05 * stop; s.z = -0.30 * (1 - run); s.y = 0.12 * Math.sin(run * Math.PI) + (1 - run) * 0.10; s.lean = 0.16 * (run < 1 ? 1 : stop); s.turn = 0.8 * (1 - run) * near; s.size = 0.75 + 0.25 * run;
    },
    stage(s, { tall, quake }) {
      const door: Point = [-1.05, tall * 0.86, -0.40];
      s.dusk(0.95, 0, 2.1);
      s.lamp(0x8a7cff, 10, 0.05, 2.0, [-0.3, 0.9, 0.4]);
      plate(s, "rift", 0x64d8ff, 0x3c1c9c, 0, 1.35, door, (t) => ({ size: 1.55, tall: 1.75, open: 0.16 * smooth(t / 0.18) + 0.84 * spring((t - 0.26) / 0.26) * (1 - smooth((t - 0.95) / 0.38)), hot: 3 }));
      s.many("spike", 0xa8ecff, 12, 0.24, 0.95, (node, i, k) => { const a = (i / 12) * TAU, r = 0.35 + fast(k) * 0.6; node.position.set(...facing(door, Math.cos(a) * r, Math.sin(a) * r * 1.2)); node.rotation.set(LEAN, 0, a - Math.PI / 2 + k * 3); node.scale = Math.max(0.001, 0.2 * (1 - k)); }, 0.8);
      // broken space along her way
      range(4).forEach((i) => { const at: Point = [-0.86 + i * 0.27, tall * 0.55, -0.26 + i * 0.05], from = 0.54 + i * 0.075; plate(s, "shatter", i % 2 ? 0xff8ae8 : 0x6cd8ff, 0x2c1a8c, from, from + 0.95, at, (_, k) => ({ size: 0.72 - i * 0.05, open: 0.45 * spring(k / 0.2) + 0.55 * smooth((k - 0.25) / 0.75), hot: i * 7, alpha: 0.9 })); });
      s.many("star", 0xd8f4ff, 22, 0.5, 2.05, (node, i, _, t) => { const born = 0.52 + (i / 22) * 0.34, age = t - born, way = (i / 22) ** 0.8; node.position.set(-1.0 + way * 1.0 + chance(i, 1) * 0.1, tall * (0.15 + 0.8 * chance(i, 2)) - age * 0.08, -0.28 * (1 - way) + 0.12 * chance(i, 3) + 0.06); node.rotation.set(LEAN, 0, age * 2 + i); node.scale = age < 0 ? 0.001 : Math.max(0.001, 0.15 * swell(clamp(age / 1.15), 0.1, 0.4)); }, 1);
      s.cue(0.86, () => quake(0.5));
      ring(s, 0x9ce8ff, 1.7, 0.84, 1.5); shock(s, 0x8a7cff, 0.8, 0.84, 1.35);
      rays(s, 0xe8f8ff, 9, 0.5, 0.86, 1.2, [0.1, tall * 0.25, 0.1], 3);
      plate(s, "galaxy", 0x7ce0ff, 0x4a24b0, 0.8, 2.15, [0, 0.04, 0], (_, k) => ({ size: 1.5 * spring(k / 0.25), open: 0.9 * (1 - k * 0.4), alpha: 0.75 * (1 - smooth((k - 0.55) / 0.45)) }), true);
      scatter(s, "shard", 0x9ce0ff, 11, 0.86, 1.8, [0, 0.15, 0], { size: 0.11, speed: 1.5, up: 1.1, glow: 0.5 });
    },
  },

  // she comes down between six rifles, which open like the wings of an angel. Each finds its own target, and they fire as one
  "vitrix-seraphine": {
    seconds: 2.7, sound: "enterSeraphine",
    stance(t, s) {
      s.seen = t > 0.1; s.y = 0.62 * (1 - smooth(part(t, 0.1, 0.8))) + 0.13 * swell(part(t, 0.6, 2.2), 0.2, 0.75) + 0.012 * Math.sin(t * 5); s.size = 0.6 + 0.4 * smooth(part(t, 0.1, 0.4)); s.lean = t > 1.5 ? -0.12 * Math.exp(-(t - 1.5) * 6) : 0;
    },
    stage(s, { tall, quake }) {
      const back = (t: number): Point => [0, tall * 0.68 + 0.62 * (1 - smooth(part(t, 0.1, 0.8))) + 0.13 * swell(part(t, 0.6, 2.2), 0.2, 0.75), -0.12], fire = 1.5;
      s.dusk(0.9, 0, 2.5);
      s.lamp(0x9cecff, 11, 0.05, 2.5, [0, 1.2, 0.5]);
      column(s, 0xc8f4ff, 0.42, 2.2, 0, 1.3, undefined, 0.8); pool(s, 0x7cdcff, 1.5, 0.05, 2.5);
      wind(s, "petal", 0xe8fbff, 13, 0.15, 1.9, { radius: 0.55, high: 1.3, size: 0.11, turns: 0.8, down: true, glow: 0.8 });
      const goals = range(6).map((i): Point => { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2); return facing([0, tall * 0.9, 0], side * (1.05 + 0.16 * row), 0.72 - row * 0.44); });
      goals.forEach((goal, i) => {
        const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), rest = side * (2.7 - row * 0.1), wide = side * (0.62 + row * 0.52), found = 0.92 + i * 0.07, shot = fire + row * 0.05;
        const open = (t: number) => spring(part(t, 0.34 + row * 0.07, 0.78 + row * 0.07)) * (1 - smooth(part(t, 2.1, 2.5))), angle = (t: number) => mix(rest, wide, open(t)) + (t > shot ? side * 0.2 * Math.exp(-(t - shot) * 8) : 0);
        s.put("rifle", 0xffffff, 0.12, 2.62, (prop, k, t) => { const a = angle(t), kick = t > shot ? 0.07 * Math.exp(-(t - shot) * 8) : 0, r = 0.30 + 0.05 * row - kick; prop.node.position.set(...facing(back(t), Math.sin(a) * r, Math.cos(a) * r)); prop.node.rotation.set(LEAN, 0, -a); prop.node.scale.set(0.5 * -side, 0.5 * spring(k / 0.1), 0.5); leave(prop, k, 0.86, 0.15); });
        // feathers of light below each
        s.many("petal", i < 2 ? 0xf0fcff : 0x9ce8ff, 5, 0.4, 2.5, (node, n, _, t) => { const a = angle(t) + side * (0.09 + n * 0.095) * open(t), long = (0.62 - n * 0.055 - row * 0.05) * open(t); node.position.set(...facing([back(t)[0], back(t)[1], back(t)[2] - 0.02 - n * 0.004], Math.sin(a) * long * 0.72, Math.cos(a) * long * 0.72)); node.rotation.set(LEAN, 0, -a); node.scale.set(Math.max(0.001, 0.17 * open(t)), Math.max(0.001, long * 0.95), 0.12); }, 0.9);
        plate(s, "sight", 0x7cf0ff, 0x2c6ac8, found, shot + 0.3, goal, (t) => ({ size: 0.42, open: fast((t - found) / 0.35), alpha: 1 - smooth((t - shot) / 0.3) }));
        const muzzle = facing(back(fire), Math.sin(wide) * 0.58, Math.cos(wide) * 0.58);
        tracer(s, 0xa8f4ff, muzzle, facing(goal, side * 0.7, 0.35 - row * 0.3), shot, shot + 0.45, 1.5, 0.15);
        rays(s, 0xffffff, 6, 0.34, shot, shot + 0.3, muzzle, i); scatter(s, "shard", 0xb8f0ff, 3, shot, shot + 0.7, goal, { size: 0.09, speed: 1.1, up: 0.5, glow: 0.9, seed: i });
      });
      s.cue(fire, () => quake(0.75));
      ring(s, 0xe8fbff, 2.3, fire, 2.1); ring(s, 0x7cdcff, 1.5, fire + 0.08, 2.15);
    },
  },

  // ---------------------------------------------------------------- Mosshara

  // the star of the law stands in the sky, its sights run together on one spot, and he steps out of what comes down there
  "mosshara-cross": {
    seconds: 2.6, sound: "enterCross",
    stance(t, s) { s.seen = t > 1.16; s.shade = t < 1.32 ? 0xf0fff4 : null; s.size = 0.92 + 0.08 * smooth(part(t, 1.16, 1.4)); },
    stage(s, { near, tall, quake }) {
      const star: Point = facing([0, tall + 0.95, -0.55], 0, 0), strike = 1.08;
      s.dusk(1, 0, 2.5);
      s.lamp(0x5cf0a0, 12, 0.05, 2.4, [0, 1.3, 0.4]);
      plate(s, "star", 0x54e89c, 0x0c5a3c, 0, 2.55, star, (t) => ({ size: 1.5 + 0.12 * Math.exp(-Math.abs(t - strike) * 8), open: smooth(t / 0.55), hot: t > strike - 0.25 ? 0.9 * Math.exp(-Math.max(0, t - strike) * 2.5) : 0.1, alpha: 0.85 * (1 - smooth((t - 1.75) / 0.6)), roll: 0.03 * Math.sin(t * 2) }));
      const far: Point[] = [[-1.25, 0.05, 0.5], [1.2, 0.05, 0.42], [-0.7, 0.05, -0.75], [0.85, 0.05, -0.7]];
      far.forEach((start, i) => {
        const from = 0.28 + i * 0.05, where = (t: number): Point => { const k = smooth(part(t, from + 0.1, 0.98)), a = (1 - k) * 1.2 * (i % 2 ? 1 : -1); return [(start[0] * Math.cos(a) - start[2] * Math.sin(a)) * (1 - k), 0.045 + i * 0.002, (start[0] * Math.sin(a) + start[2] * Math.cos(a)) * (1 - k)]; };
        plate(s, "sight", 0x7cffb4, 0x1c8a5c, from, strike + 0.1, start, (t) => ({ size: 0.62, open: fast((t - from) / 0.4), at: where(t) }), true);
        // the thin beam it's drawn with
        s.put("bar", 0x8cffc0, from, strike, ({ node }, _, t) => { const [x, y, z] = where(t), d: Point = [x - star[0], y - star[1], z - star[2]], long = Math.hypot(...d), [u, v, w] = d.map((n) => n / long), q = Math.hypot(w, u, 1 + v) || 1; node.position.set(star[0] + d[0] / 2, star[1] + d[1] / 2, star[2] + d[2] / 2); node.quaternion = { x: w / q, y: 0, z: -u / q, w: (1 + v) / q }; node.scale.set(0.028, long, 0.05); }, 1);
      });
      s.cue(strike, () => quake(1));
      s.plate("beam", 0x6cf8a8, 0x1c8a5c, strike, 1.9, ({ node, material }, k, t) => { node.position.set(0, 1.75, 0.02); node.rotation.set(0, 0, 0); node.scale.set(1.5, 3.5, 1); material.data.plate = [(material.data.plate as number[])[0], fast(k / 0.08) * (1 - smooth((k - 0.22) / 0.78)), t, 0]; material.alpha = 1 - smooth((k - 0.6) / 0.4); });
      column(s, 0xb8ffd4, 0.36, 2.6, strike, 1.85, undefined, 0.9);
      shock(s, 0x5cf0a0, 1.4, strike, strike + 0.6, undefined, 0.3); ring(s, PALE, 2.3, strike, 1.75); ring(s, 0x5cf0a0, 3.1, strike + 0.1, 2.0);
      rays(s, 0xe8fff0, 13, 0.85, strike, strike + 0.45, [0, 0.2, 0.05 * near], 5);
      scatter(s, "badge", 0xffffff, 6, strike + 0.05, 2.5, [0, 0.2, 0], { size: 0.13, speed: 1.4, up: 2.0, seed: 6 });
      scatter(s, "leaf", 0xc8ffb0, 9, strike, 2.2, [0, 0.15, 0], { size: 0.12, speed: 1.9, up: 1.3, glow: 0.7, seed: 2 });
      grow(s, "spike", 0x8cffc0, 9, strike + 0.02, 1.9, { radius: 0.42, size: 0.3, lean: 0.75, glow: 0.8 });
    },
  },

  // first a shadow, then two tons of him: the table cracks in light, and pieces of it forget to fall
  "mosshara-atlas": {
    seconds: 2.4, sound: "enterAtlas",
    stance(t, s) {
      const down = part(t, 0.42, 0.7) ** 2, hit = t > 0.7 ? Math.exp(-(t - 0.7) * 5) : 0;
      s.seen = t > 0.42; s.y = 3.1 * (1 - down); s.size = 1 + 0.06 * hit; s.lean = 0.12 * hit; s.x = 0.02 * Math.sin(t * 80) * hit;
    },
    stage(s, { tall, quake }) {
      const hit = 0.7;
      s.dusk(0.9, 0, 2.2);
      s.lamp(0x9cff6a, 12, 0.4, 2.2, [0, 0.8, 0.4]);
      s.dusk(1.1, 0, hit + 0.12, 1.3);
      range(3).forEach((i) => s.pool(0x9cff6a, 0.02 + i * 0.13, 0.36 + i * 0.13, ({ node, material }, k) => { node.position.set(0, 0.045, 0); node.scale = Math.max(0.001, 2.2 * (1 - k)); material.alpha = k; }, 0.8, 0.05));
      s.many("ray", 0xc8ffa0, 9, 0.4, hit + 0.05, (node, i, k) => { const a = (i / 9) * TAU; node.position.set(Math.cos(a) * 0.22, 2.7 * (1 - k * k) + 0.25, Math.sin(a) * 0.16); node.rotation.set(0, 0, 0); node.scale.set(1.2, 1.25 * (1 - k * 0.4), 1); }, 1);
      s.cue(hit, () => quake(1)); s.cue(1.86, () => quake(0.25));
      // lit cracks run out over the table
      plate(s, "shatter", 0xa8ff5c, 0x2c7a2c, hit, 2.35, [0, 0.042, 0], (_, k) => ({ size: 2.5, open: 0.62 * fast(k / 0.25) + 0.38 * smooth((k - 0.5) / 0.5), hot: 11, alpha: 0.9 * (1 - smooth((k - 0.7) / 0.3)) }), true);
      shock(s, 0xc8ff8a, 1.7, hit, hit + 0.65, undefined, 0.42); shock(s, 0x5cd05c, 1.1, hit + 0.08, hit + 0.8, undefined, 0.26);
      for (const [i, size] of [2.2, 3.1, 3.8].entries()) { ring(s, i ? 0x9cff6a : PALE, size, hit + i * 0.09, hit + 0.7 + i * 0.12); }
      rays(s, 0xf0ffd8, 13, 0.9, hit, hit + 0.42, [0, 0.15, 0.15], 9);
      s.many("rock", 0xffffff, 13, hit, 2.1, (node, i, k, t) => { const a = (i / 13) * TAU + 0.2, r = 0.45 + 0.5 * chance(i, 4), high = (0.32 + 0.6 * chance(i, 6)) * fast(k / 0.4), fall = smooth((k - 0.8) / 0.2) ** 2; node.position.set(Math.cos(a) * r * (0.7 + 0.3 * fast(k / 0.3)), Math.max(0.03, high * (1 - fall) + 0.015 * Math.sin(t * 4 + i)), Math.sin(a) * r * 0.8); node.rotation.set(t * (0.6 + chance(i, 8)), t * 0.9, i); node.scale = Math.max(0.001, (0.10 + 0.12 * chance(i, 9)) * (1 - smooth((k - 0.92) / 0.08))); });
      grow(s, "spike", 0x8aff6a, 11, hit, 1.85, { radius: 0.55, size: 0.36, lean: 0.9, glow: 0.7, seed: 4 });
      wind(s, "leaf", 0xc8ff8a, 10, hit + 0.1, 2.35, { radius: 0.75, high: tall + 0.3, size: 0.12, turns: 0.6, glow: 0.8 });
    },
  },

  // ---------------------------------------------------------------- Nocthra

  // a roulette wheel of light turns under her as she rises from its middle, and the cards around her fall into a royal flush
  "nocthra-velvet": {
    seconds: 2.8, sound: "enterVelvet",
    stance(t, s, { tall }) { const up = smooth(part(t, 0.4, 1.05)); s.seen = t > 0.4; s.y = -(tall + 0.15) * (1 - up) + 0.05 * swell(part(t, 1, 2.5), 0.25, 0.7); s.turn = -TAU * (1 - fast(part(t, 0.4, 1.25))); },
    stage(s, { near, tall, quake }) {
      const hand: ShapeId[] = ["royalten", "royaljack", "royalqueen", "royalking", "royalace"], set = 1.36, at: Point = [0, tall * 1.12, -0.24];
      s.dusk(1, 0, 2.75);
      s.lamp(0xd05cff, 11, 0.05, 2.7, [0, 1.1, 0.5]);
      plate(s, "wheel", 0xb03cff, 0x5a1c9c, 0, 2.75, [0, 0.045, 0], (t) => ({ size: 2.35 * (0.8 + 0.2 * spring(t / 0.4)), open: smooth(t / 0.6), hot: 3.5 * fast(t / 1.5), alpha: 1 - smooth((t - 2.3) / 0.45) }), true);
      column(s, 0xe09aff, 0.40, 1.5, 0.3, 1.25, undefined, 0.8);
      range(15).forEach((i) => {
        const slot = i < 5 ? i : -1, x = slot - 2, turned = set + 0.16 + slot * 0.075, size = slot < 0 ? 0.26 : 0.26;
        s.put(slot < 0 ? "acespades" : hand[slot], 0xffffff, 0.35 + (i % 5) * 0.03, slot < 0 ? 2.0 : 2.75, (prop, k, t) => {
          const a = i * (TAU / 15) + t * 5.2, r = 0.62 + 0.12 * Math.sin(i * 2.1), up = smooth(part(t, 0.35, 0.95)), flying: Point = [Math.cos(a) * r, 0.1 + up * (0.3 + 0.75 * chance(i, 3)), Math.sin(a) * r * 0.8];
          if (slot < 0) { const out = smooth(part(t, set, 1.95)); prop.node.position.set(flying[0] * (1 + out), flying[1] + out * 0.5, flying[2] * (1 + out)); prop.node.rotation.set(LEAN * 0.6, a * 1.5, 0.4); prop.node.scale = Math.max(0.001, size * spring(k / 0.2) * (1 - out)); return; }
          const come = smooth(part(t, set - 0.3, set + slot * 0.03)), place = facing(at, x * 0.36, 0.27 - x * x * 0.045), flip = smooth(part(t, turned, turned + 0.16)), [px, py, pz] = between(flying, place, come);
          prop.node.position.set(px, py, pz); prop.node.rotation.set(mix(LEAN * 0.6, LEAN, come), mix(a * 1.5 % TAU, Math.PI, come) * (1 - flip), -x * 0.17 * come); prop.node.scale = mix(size, 0.52, come) + 0.09 * Math.sin(flip * Math.PI); leave(prop, k, 0.86, 0.35 * flip);
        });
      });
      s.cue(set + 0.62, () => quake(0.45));
      plate(s, "horizon", 0xff6ad8, 0x6a1cc8, set + 0.1, 2.7, [at[0], at[1], at[2] - 0.12], (_, k) => ({ size: 2.0, open: spring(k / 0.3), alpha: 0.45 * (1 - smooth((k - 0.65) / 0.35)) }));
      rays(s, 0xffd0f4, 15, 1.15, set + 0.62, set + 1.0, [at[0], at[1], at[2] - 0.04], 2);
      ring(s, GOLD, 2.6, set + 0.62, 2.6);
      scatter(s, "chip", 0xffffff, 13, set + 0.6, 2.75, [0, tall * 0.9, 0.1 * near], { size: 0.13, speed: 1.6, up: 1.7, seed: 5 });
      wind(s, "star", 0xffc8f8, 12, 0.6, 2.7, { radius: 0.8, high: 1.3, size: 0.1, turns: 0.9, glow: 1 });
    },
  },

  // a small graveyard, its dead get up behind him, and they all fire one salute. Then he takes them back
  "nocthra-lucian": {
    seconds: 2.7, sound: "enterLucian",
    stance(t, s) { s.seen = t > 0.72; s.shade = t < 1.12 ? 0x6a3cd8 : null; s.y = -0.35 * (1 - smooth(part(t, 0.72, 1.1))); s.size = 0.8 + 0.2 * smooth(part(t, 0.72, 1.1)); s.lean = t > 1.42 ? -0.12 * Math.exp(-(t - 1.42) * 6) : 0; },
    stage(s, { tall, quake }) {
      const fire = 1.42;
      s.dusk(1, 0, 2.65);
      s.lamp(0x8a6aff, 11, 0.05, 2.6, [0, 1, 0.5]);
      plate(s, "vortex", 0x9a7cff, 0x24104c, 0.05, 2.65, [0, 0.043, 0], (t) => ({ size: 2.3, open: 0.55 * smooth(t / 0.6) + 0.45 * smooth((t - 1.6) / 0.3) - 0.96 * smooth((t - 2.15) / 0.48), alpha: 0.5 + 0.45 * smooth((t - 1.5) / 0.3) }), true);
      range(7).forEach((i) => {
        const a = Math.PI * (0.02 + 0.96 * (i / 6)), at: Point = [-Math.cos(a) * 0.82, 0, -Math.sin(a) * 0.52 + 0.24], from = 0.12 + Math.abs(i - 3) * 0.05;
        s.put(i % 2 ? "tombcross" : "tombstone", 0xb0a0f0, from, 2.25, (prop, k, t) => { const up = spring(part(t, from, from + 0.38)), down = smooth(part(t, 1.72, 2.2)); prop.node.position.set(at[0] * (1 - down), 0.15 * up * (1 - down) - 0.14 * (1 - up), at[2] * (1 - down)); prop.node.rotation.set(-0.28, (0.5 - i / 6) * 0.7, (chance(i, 2) - 0.5) * 0.3 + down * 4); prop.node.scale = Math.max(0.001, 0.36 * (1 - down)); }, 0.42);
      });
      wind(s, "star", 0xc8a8ff, 12, 0.2, 1.5, { radius: 0.8, high: 0.9, size: 0.09, turns: 0.4, glow: 1 });
      posse(s, 0xa88cff, 6, 1, { from: 0.55, fire, to: 2.12, radius: 1.0, size: 0.66, sink: [0, 0.12, 0.05] });
      s.cue(fire, () => quake(0.7));
      range(6).forEach((i) => { const side = i < 3 ? 1 : -1, a = Math.PI * (0.08 + (0.84 * i) / 5), start: Point = [-Math.cos(a) * 1.0 + (Math.cos(a) > 0 ? 1 : -1) * 0.29, 0.41, -Math.sin(a) * 0.62 + 0.2]; tracer(s, 0xd8c0ff, start, [side * (0.3 + i * 0.12) + start[0] * 0.2, 2.3, -0.8], fire, fire + 0.4, 0.9, 0.1); });
      ring(s, 0xd8c0ff, 2.5, fire, 2.05); rays(s, 0xf0e4ff, 11, 0.7, fire, fire + 0.4, [0, tall * 0.85, 0.12], 3);
      // and back into the ground with them
      s.many("star", 0xc8a8ff, 16, 1.7, 2.35, (node, i, k) => { const a = (i / 16) * TAU + k * 5, r = 1.15 * (1 - k) ** 1.4; node.position.set(Math.cos(a) * r, 0.5 * (1 - k) * (0.4 + chance(i, 1)) + 0.05, Math.sin(a) * r * 0.8); node.rotation.set(LEAN, 0, a); node.scale = Math.max(0.001, 0.15 * swell(k, 0.15, 0.7)); }, 1);
      column(s, 0x9a7cff, 0.34, 1.3, 2.05, 2.65, undefined, 0.7);
    },
  },

  // ---------------------------------------------------------------- the café

  // everything goes dark under an eclipse. He steps out of a tear in the night, others like him stand behind him for a moment, he fires once,
  // and the night itself breaks. Its pieces fall together into a galaxy no larger than his hand
  "cafe-stranger": {
    seconds: 3.2, sound: "enterStranger",
    stance(t, s, { near }) {
      const step = smooth(part(t, 0.62, 1.12)), kick = t > 1.62 ? Math.exp(-(t - 1.62) * 5) : 0;
      s.seen = t > 0.62; s.shade = t < 1.42 ? 0x0c0620 : null; s.z = -0.34 * (1 - step); s.y = 0.10 * (1 - step); s.size = 0.86 + 0.14 * step; s.lean = -0.10 * kick; s.x = 0.05 * kick * -near;
    },
    stage(s, { tall, quake }) {
      const fire = 1.62, sky: Point = facing([0, tall * 0.98, -0.55], 0, 0.12), palm: Point = facing([0, tall * 0.62, 0.12], 0.20, 0.06), muzzle: Point = facing([0, tall * 0.70, 0.18], -0.34, 0.04);
      s.dusk(1.2, 0, 3.0); s.dusk(0.9, 0, 2.6);
      s.lamp(0xffb45c, 9, 0.35, 3.1, [0, 1.3, 0.5]);
      plate(s, "eclipse", 0xffa04c, 0x6a2cc8, 0.05, 2.2, sky, (t) => ({ size: 3.1, open: 0.86 * spring(t / 0.75), hot: 0.5 * swell(part(t, 0.7, 1.5), 0.4, 0.6) + (t > fire ? Math.exp(-(t - fire) * 6) : 0), at: facing(sky, 0, -0.55 * (1 - smooth(t / 0.7))), alpha: smooth(t / 0.3) * (1 - smooth((t - fire - 0.12) / 0.4)) }));
      wind(s, "star", 0xffe0b0, 14, 0.2, 1.7, { radius: 1.0, high: 1.6, size: 0.09, turns: 0.5, glow: 1 });
      plate(s, "rift", 0xffb86c, 0x4a1c9c, 0.35, 1.5, [0, tall * 0.62, -0.22], (t) => ({ size: 1.25, tall: 1.55, open: spring((t - 0.35) / 0.32) * (1 - smooth((t - 1.1) / 0.38)), hot: 8 }));
      posse(s, 0xffb070, 6, 1, { from: 0.86, fire, to: 2.15, radius: 1.12, size: 0.70, sink: [0, tall * 0.7, -0.2] });
      s.cue(fire, () => quake(1));
      // one shot
      tracer(s, 0xfff0c8, muzzle, facing(muzzle, -2.6, 0.5), fire, fire + 0.55, 2.4, 0.15);
      rays(s, 0xfff4d8, 15, 0.95, fire, fire + 0.4, muzzle, 7);
      ring(s, 0xffd08a, 3.2, fire, 2.4);
      // the night breaks
      plate(s, "shatter", 0xff9a5c, 0x3a1a9c, fire + 0.03, 2.75, [sky[0], sky[1], sky[2] + 0.06], (t) => { const back = smooth((t - 2.2) / 0.5); return { size: 3.2 * (1 - 0.94 * back), open: 0.72 * fast((t - fire) / 0.3) + 0.12 * smooth((t - 1.95) / 0.3), hot: 2, at: between([sky[0], sky[1], sky[2] + 0.06], palm, back), roll: back * 2.4, alpha: 1 - smooth((t - 2.6) / 0.15) }; });
      s.many("shard", 0xffd8a8, 22, fire + 0.04, 2.78, (node, i, _, t) => {
        const a = chance(i, 1) * TAU, far = 0.5 + 1.0 * chance(i, 2), out = fast(part(t, fire, fire + 0.4)), back = smooth(part(t, 2.12 + chance(i, 5) * 0.12, 2.74)), start = facing(sky, Math.cos(a) * far * out, Math.sin(a) * far * 0.8 * out), turn = back * 2.6, [x, y, z] = between([start[0], start[1], start[2] + 0.35], palm, back);
        node.position.set(x + Math.sin(turn * 2) * 0.22 * (1 - back), y, z); node.rotation.set(t * 2 + i, t * 3, a); node.scale = Math.max(0.001, (0.12 + 0.16 * chance(i, 3)) * (1 - 0.75 * back));
      }, 0.55);
      // and all of it fits in his hand
      plate(s, "galaxy", 0xffb0e0, 0x5a2cd8, 2.3, 3.18, palm, (_, k) => ({ size: 1.15 * spring(k / 0.32) * (1 - 0.8 * smooth((k - 0.62) / 0.38)), open: 0.95, alpha: 1 - smooth((k - 0.8) / 0.2) }));
      rays(s, 0xffe8ff, 9, 0.42, 2.64, 2.95, palm, 4); ring(s, 0xc89aff, 1.8, 2.66, 3.15);
      rain(s, "star", 0xffe0b8, 16, 2.3, 3.2, { radius: 0.9, high: 1.4, size: 0.07, glow: 1 });
    },
  },
} satisfies Record<string, Entrance>;
export type EntranceId = keyof typeof ENTRANCES;
