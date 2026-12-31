/** How the rares and super rares of Cindra from the first seven centuries come to the table. The rules for them are in `VFX_ART_GUIDE.md` under "Entrances". */
import { chance, column, facing, grow, pool, rain, rays, ring, scatter, shock, wind } from "../spellBlocks.js";
import type { Point } from "../spellShapes.js";
import { LEAN, clamp, fast, hueOf, smooth, spring, swell, type Show } from "../spellStage.js";
import { GOLD, PALE, TAU, between, leave, mix, part, plate, range, type Entrance } from "./craft.js";

/** Turns a shape's tip to where it flies, as seen by the camera. */
const aim = ([x, y, z]: Point) => Math.atan2(-x, y * 0.645 - z * 0.764);
/** Flames that stay behind something on its way, and catch up with it where that ends. */
function tail(s: Show, color: number, path: (t: number) => Point, from: number, to: number, size: number, { count = 8, step = 0.03, seed = 0 } = {}) {
  s.many("flame", color, count, from, to + count * step, (node, i, _, t) => {
    const then = t - i * step, [x, y, z] = path(Math.min(to, then)), [a, b, c] = path(Math.min(to, then) - 0.02), wild = (chance(i, seed) - 0.5) * size * 0.75 * Math.min(1, i / 3);
    node.position.set(x + wild, y + wild * 0.6, z - i * 0.004);
    node.rotation.set(LEAN, 0, aim([a - x, b - y, c - z]) + wild * 2);
    const now = then < from || then > to ? 0.001 : Math.max(0.001, size * (1 - i / count) ** 1.1 * (0.8 + 0.4 * chance(i, seed + 1)));
    node.scale.set(now * (i ? 0.62 : 0.85), now * (i ? 1.15 : 1), now * 0.6);
  }, 1);
}
/** Round clouds of dust, cut from a few planes. `move` says where each is, and how large. */
const dust = (s: Show, color: number, count: number, from: number, to: number, move: (i: number, k: number, t: number) => { at: Point; size: number }) => s.many("drop", color, count, from, to, (node, i, k, t) => {
  const { at, size } = move(i, k, t);
  node.position.set(...at);
  node.rotation.set(0.3 + i, i * 2.1 + k, i);
  node.scale.set(Math.max(0.001, size * 1.25), Math.max(0.001, size * 0.72), Math.max(0.001, size * 1.25));
}, 0.15);

export const CINDRA = {
  // bricks stack themselves into a kiln around his place, light grows in its joints until it bursts, and he sweeps the table with one breath of fire
  "cindra-m6": {
    seconds: 1.9, sound: "enterKiln",
    stance(t, s) {
      const sweep = smooth(part(t, 1.2, 1.6));
      s.seen = t > 0.98; s.size = 0.8 + 0.2 * spring(part(t, 0.98, 1.2)); s.y = 0.10 * Math.sin(Math.PI * part(t, 0.98, 1.22));
      s.lean = -0.20 * swell(part(t, 1.0, 1.32), 0.4, 0.6) + 0.10 * swell(part(t, 1.2, 1.75), 0.2, 0.6); s.turn = mix(-0.75, 0.55, sweep) * swell(part(t, 1.0, 1.88), 0.2, 0.68);
    },
    stage(s, { tall, quake }) {
      const go = 0.98, rows = [8, 8, 7, 6, 4], wide = [0.42, 0.43, 0.40, 0.31, 0.15], step = tall * 0.29, bricks = rows.flatMap((count, row) => range(count).map((n) => ({ row, a: ((n + (row % 2) / 2) / count) * TAU + 0.2 })));
      s.dusk(0.9, 0, 1.8);
      s.lamp(0xff8a2c, 12, 0.3, 1.85, [0, 0.8, 0.5]);
      for (const odd of [0, 1]) {
        s.many("block", odd ? 0xa84a38 : 0x7c3440, Math.ceil(bricks.length / 2), 0, 1.86, (node, n, _, t) => {
          const i = n * 2 + odd, brick = bricks[i];
          if (!brick) { node.visible = false; return; }
          const { row, a } = brick, land = 0.12 + i * 0.0185, come = part(t, land - 0.15, land) ** 2, load = smooth(part(t, 0.7, go)), out = Math.max(0, t - go), power = 1.5 + 1.1 * chance(i, 1);
          const shiver = t < go ? 0.012 * load * Math.sin(t * 95 + i * 2) : 0, r = wide[row] * (1 + 0.10 * load) + (1 - come) * 0.35 + out * power + shiver, y = step * (row + 0.5) + (1 - come) * 0.75;
          node.visible = come > 0;
          node.position.set(Math.sin(a) * r, Math.max(0.07, y + out * (1.1 + row * 0.42) - 3.4 * out * out), Math.cos(a) * r * (1 - 0.2 * Math.min(1, out * 3)));
          node.rotation.set(out * (5 + 4 * chance(i, 2)), a + out * 3, (1 - come) * 0.8 + out * 4);
          const size = 1 - 0.45 * smooth(out * 5) - 0.55 * smooth(part(t, 1.36, 1.8));
          node.scale.set(Math.max(0.001, (row > 2 ? 0.27 : 0.33) * size), Math.max(0.001, (step / 0.8) * 0.82 * size), Math.max(0.001, 0.16 * size));
        });
      }
      // what burns in there, seen through the joints
      s.put("wall", 0xff7a24, 0.3, go, ({ node, material }, _, t) => { const r = 0.36 + 0.05 * smooth(part(t, 0.7, go)); node.position.set(0, 0.01, 0); node.scale.set(r, step * 3.6, r); material.data.reveal = [-1, 0.1 + 1.0 * smooth(part(t, 0.32, 0.85)), 0.5 + 1.5 * part(t, 0.4, go), 1]; }, 1);
      s.put("flame", 0xffa83c, 0.5, go, ({ node }, k, t) => { const high = step * (1.5 + 3.4 * smooth(k)) * (1 + 0.08 * Math.sin(t * 37)); node.position.set(0, step * 2.2 + high * 0.45, 0); node.rotation.set(LEAN * 0.4, 0, 0.08 * Math.sin(t * 29)); node.scale.set(0.42, high, 0.4); }, 1.4);
      pool(s, 0xff7a2c, 2.0, 0.3, 1.85, undefined, 1);
      rays(s, 0xffd08a, 12, 0.9, 0.74, go + 0.06, [0, tall * 0.55, 0], 4);
      s.cue(go, () => quake(0.8)); s.cue(1.24, () => quake(0.25));
      plate(s, "sun", 0xffb03c, 0xe0301c, go - 0.03, go + 0.3, [0, tall * 0.5, -0.1], (_, k) => ({ size: 0.8 + 1.5 * fast(k), open: 0.95, alpha: 1 - smooth(k) }));
      rays(s, PALE, 14, 1.0, go, go + 0.4, [0, tall * 0.5, 0.05], 6);
      shock(s, 0xff8a3c, 1.35, go, go + 0.5, undefined, 0.32); ring(s, PALE, 2.1, go, go + 0.6);
      // one breath, from the left to the right
      const from = 1.2, long = 0.4, angle = (at: number) => mix(-1.35, 1.25, at), mouth = (a: number): Point => [Math.sin(a) * 0.24, tall * 0.66, 0.12 + Math.cos(a) * 0.2];
      for (const [n, color] of [0xff5a2c, 0xffb43c].entries()) {
        s.many("flame", color, 34, from, 1.88, (node, i, _, t) => {
          const at = (i + n * 0.5) / 34, k = (t - from - at * long) / (0.36 - n * 0.06), a = angle(at) + (chance(i, n) - 0.5) * 0.16, r = (0.98 - n * 0.14) * fast(k), [x, y, z] = mouth(a), wide = (chance(i, n + 7) - 0.5) * 0.34 * k;
          node.position.set(x + Math.sin(a) * r, mix(y, 0.09, smooth(k * 1.2)) + n * 0.03, z + Math.cos(a) * r * 0.5 + wide);
          node.rotation.set(LEAN, 0, aim([Math.sin(a), -0.35 * (1 - k), Math.cos(a) * 0.5]) * (1 - smooth((k - 0.6) / 0.4)));
          node.scale = k <= 0 || k >= 1 ? 0.001 : (0.20 + 0.40 * k) * (1 - 0.32 * n) * (1 - smooth((k - 0.6) / 0.4));
        }, 1);
      }
      // the table burns along it
      s.many("flame", 0xff9a3c, 15, from + 0.16, 1.9, (node, i, _, t) => { const at = i / 14, a = angle(at), born = from + 0.2 + at * long, k = part(t, born, 1.9), r = 0.92 + 0.1 * chance(i, 5), high = (0.2 + 0.12 * chance(i, 6)) * spring(k / 0.3) * (1 - smooth((k - 0.55) / 0.45)); node.position.set(Math.sin(a) * (r + 0.2), 0.04 + high * 0.4, 0.14 + Math.cos(a) * r * 0.55); node.rotation.set(LEAN * 0.6, 0, 0.12 * Math.sin(t * 17 + i * 2)); node.scale = t < born ? 0.001 : Math.max(0.001, high); }, 1);
    },
  },

  // a comet leaves nothing but a heap of ash. It breathes, two fans of burning feathers open out of it, and she rises between them
  "cindra-phoenix": {
    seconds: 2.2, sound: "enterPhoenix",
    stance(t, s, { tall }) {
      const up = part(t, 0.98, 1.34);
      s.seen = t > 0.98; s.y = -(tall * 1.1) * (1 - spring(up)) + 0.20 * swell(part(t, 1.2, 2.18), 0.2, 0.45); s.shade = t < 1.16 ? 0xffe9b0 : null; s.turn = -1.2 * (1 - fast(part(t, 0.98, 1.45)));
    },
    stage(s, { near, tall, quake }) {
      // on the far side the fans are shorter, and open to the sides more than up
      const large = near < 0 ? 0.74 : 1, least = near < 0 ? 0.34 : 0.12, each = near < 0 ? 0.20 : 0.235;
      const hit = 0.36, open = 1.0, sky: Point = [1.75, 2.3, -1.5], path = (t: number): Point => { const k = clamp(t / hit); return between(sky, [0, 0.12, 0], k); };
      s.dusk(1, 0, 2.15);
      s.lamp(0xff9a3c, 12, open - 0.05, 2.15, [0, 1.0, 0.5]);
      tail(s, 0xff7a2c, path, 0, hit, 0.52, { count: 13, step: 0.02 }); tail(s, 0xffd87a, path, 0, hit, 0.32, { count: 8, step: 0.02, seed: 3 });
      plate(s, "sun", 0xffc05c, 0xf0481c, 0, hit, sky, (t) => { const [x, y, z] = path(t); return { size: 0.75, open: 0.8, at: [x, y, z + 0.1] }; });
      s.cue(hit, () => quake(0.45));
      ring(s, 0xffa84a, 1.5, hit, hit + 0.45); scatter(s, "flame", 0xff8a3c, 9, hit, hit + 0.5, [0, 0.1, 0], { size: 0.13, speed: 1.4, up: 1.2, glow: 1 });
      // the heap: gray, and with embers that light up once, like a breath
      const breath = (t: number) => Math.sin(Math.PI * part(t, 0.5, 0.92)) ** 2, sunk = (t: number) => spring(part(t, hit - 0.03, hit + 0.14)) * (1 + 0.09 * breath(t)) * (1 - smooth(part(t, 1.3, 2.0)));
      dust(s, 0x75688a, 11, hit - 0.02, 2.0, (i, _, t) => { const a = i * 2.4, r = i ? 0.1 + 0.022 * i : 0, push = 1 + 0.9 * smooth(part(t, open, 1.3)); return { at: [Math.cos(a) * r * push, 0.02 + (i ? 0.21 - r * 0.56 : 0.22) * sunk(t), Math.sin(a) * r * 0.75 * push], size: (i ? 0.36 - 0.012 * i : 0.42) * sunk(t) }; });
      s.many("star", 0xffa04a, 12, hit, 1.15, (node, i, _, t) => { const a = i * 2.4 + 0.6, r = 0.06 + 0.021 * i; node.position.set(Math.cos(a) * r, 0.34 - r * 0.72, Math.sin(a) * r * 0.75 + 0.08); node.rotation.set(LEAN, 0, i); node.scale = 0.03 + 0.12 * breath(t) * (0.6 + 0.4 * chance(i, 1)) + 0.1 * smooth(part(t, 0.92, 1.05)); }, 1);
      s.pool(0xff7a2c, 0.45, 1.1, ({ node, material }) => { node.position.set(0, 0.032, 0); node.scale = 1.3; material.alpha = 1; });
      s.cue(open, () => quake(0.5));
      pool(s, 0xff7a2c, 2.2, open, 2.15, undefined, 1);
      // two fans, three rows of feathers each
      const spread = (t: number) => spring(part(t, open, 1.38)) + 0.16 * Math.sin(Math.PI * part(t, 1.38, 1.62)), root = (t: number): Point => [0, tall * 0.42 * smooth(part(t, open - 0.04, 1.3)) + 0.05, -0.14], gone = (t: number, i: number) => smooth(part(t, 1.58 + i * 0.02, 1.88 + i * 0.02));
      for (const [row, [color, long, wide]] of ([[0xc83058, 1.05, 0.62], [0xff7a34, 0.8, 0.56], [0xffd86a, 0.54, 0.5]] as const).entries()) {
        s.many("leaf", color, 16, open - 0.04, 2.1, (node, n, _, t) => {
          const side = n % 2 ? 1 : -1, i = n >> 1, a = side * (0.10 + (least + i * each) * spread(t)), size = large * long * (1 - 0.05 * Math.abs(i - 3)) * smooth(part(t, open - 0.04, open + 0.2)), off = gone(t, i), [x, y, z] = facing(root(t), Math.sin(a) * (size * 0.5 + 0.10 + off * 0.35), Math.cos(a) * (size * 0.5 + 0.06) + off * 0.12);
          node.position.set(x, y, z + row * 0.02 - i * 0.004); node.rotation.set(LEAN, 0, -a - side * off * 0.5);
          node.scale.set(Math.max(0.001, size * wide * (1 - off)), Math.max(0.001, size * (1 - off * 0.6)), Math.max(0.001, 0.4 * size));
        }, 0.55);
      }
      // their tips burn
      s.many("flame", 0xffb84a, 16, open + 0.05, 2.1, (node, n, _, t) => { const side = n % 2 ? 1 : -1, i = n >> 1, a = side * (0.10 + (least + i * each) * spread(t)), r = (1.05 * large * (1 - 0.05 * Math.abs(i - 3)) + 0.12) * smooth(part(t, open - 0.04, open + 0.2)), off = gone(t, i); node.position.set(...facing(root(t), Math.sin(a) * r, Math.cos(a) * r + off * 0.3)); node.rotation.set(LEAN, 0, -a * (1 - off * 0.5) + 0.2 * Math.sin(t * 19 + n)); node.scale = Math.max(0.001, (0.20 + 0.05 * Math.sin(t * 23 + n * 2)) * smooth(part(t, 1.1, 1.3)) * (1 - off)); }, 1);
      rays(s, PALE, 15, 1.1, 1.24, 1.62, [0, tall * 0.85, -0.1], 7); ring(s, GOLD, 2.4, 1.24, 1.95);
      rain(s, "leaf", 0xff9a4a, 14, 1.4, 2.2, { radius: 1.0, high: 1.1, size: 0.15, sway: 0.1, glow: 0.7 });
    },
  },

  // he charges along the table in front of a low sun, sparks under his hooves, and brakes so hard that his dust goes on without him
  "cindra-rhino": {
    seconds: 1.8, sound: "enterRhino",
    stance(t, s) {
      const stop = 1.0, run = part(t, 0.3, 0.84), brake = part(t, 0.84, stop), after = t > stop ? Math.exp(-(t - stop) * 8) : 0;
      s.seen = t > 0.3; s.size = 0.7 + 0.3 * smooth(part(t, 0.3, 0.45)); s.x = t < 0.84 ? mix(-1.85, -0.24, run) : -0.24 * (1 - brake) ** 2 + 0.07 * after * Math.sin((t - stop) * 26);
      s.y = t < 0.9 ? 0.10 * Math.abs(Math.sin((t - 0.3) * 13.6)) : 0; s.turn = 1.15 * (1 - smooth(part(t, 0.92, 1.24))); s.lean = 0.16 * after;
    },
    stage(s, { tall, quake }) {
      const stop = 1.0, beats = range(5).map((i) => 0.3 + (i + 0.9) * 0.231 * 0.5), where = (t: number) => mix(-1.85, -0.24, part(t, 0.3, 0.84));
      s.dusk(0.95, 0, 1.75);
      s.lamp(0xffa03c, 11, 0.05, 1.75, [0, 0.9, 0.5]);
      plate(s, "sun", 0xff6a2c, 0xa8143c, 0, 1.7, [0, 0.1, -0.42], (t) => ({ size: 3.3, open: 0.86, at: [0, mix(-0.75, 0.10, fast(t / 0.4)) - 0.8 * smooth(part(t, 1.3, 1.7)), -0.42], alpha: 0.92 * (1 - smooth(part(t, 1.35, 1.68))) }));
      beats.forEach((beat, n) => {
        const x = where(beat);
        s.cue(beat, () => quake(0.12 + n * 0.04));
        s.many("star", 0xffd87a, 6, beat, beat + 0.42, (node, i, k) => { const out = fast(k), up = (0.3 + 0.35 * chance(i, n)) * k - 0.8 * k * k; node.position.set(x - out * (0.15 + 0.4 * chance(i, n + 2)), Math.max(0.03, 0.05 + up), (chance(i, n + 4) - 0.5) * 0.6 * out + 0.12); node.rotation.set(LEAN, 0, i + k * 4); node.scale = Math.max(0.001, 0.17 * (1 - k)); }, 1);
        dust(s, 0xc88a78, 4, beat, beat + 0.7, (i, k) => ({ at: [x - 0.1 - 0.12 * i - k * 0.2, 0.06 + 0.16 * k, (chance(i, n) - 0.5) * 0.4], size: (0.13 + 0.09 * chance(i, n + 1)) * swell(k, 0.2, 0.3) }));
        pool(s, 0xff8a3c, 0.6, beat, beat + 0.45, [x, 0, 0]);
      });
      // two tracks, that cool down slowly
      for (const z of [-0.13, 0.15]) { s.put("bar", 0xff8a2c, 0.8, 1.8, ({ node }, k, t) => { const long = 0.75 * fast(part(t, 0.8, stop)); node.position.set(-0.78 + long / 2, 0.036, z); node.rotation.set(-Math.PI / 2, 0, Math.PI / 2); node.scale.set(Math.max(0.001, 0.16 * (1 - smooth(k))), Math.max(0.001, long), 0.05); }, 1.2); }
      s.cue(stop, () => quake(0.85));
      // the dust goes on
      dust(s, 0xd08a6a, 26, 0.9, 1.78, (i, k) => { const far = (0.35 + 1.25 * chance(i, 1)) * fast(k * 1.3), z = (chance(i, 2) - 0.5) * (0.5 + far * 0.7); return { at: [0.15 + far, 0.07 + (0.10 + 0.42 * chance(i, 3)) * Math.sin(Math.PI * Math.min(1, k * 1.15)) * (1.2 - far * 0.4), z + 0.1], size: (0.17 + 0.17 * chance(i, 4)) * swell(k, 0.12, 0.3) }; });
      scatter(s, "rock", 0xffffff, 8, stop, 1.75, [0.2, 0.08, 0], { size: 0.12, speed: 1.6, up: 1.7, seed: 4 });
      rays(s, PALE, 11, 0.75, stop, stop + 0.35, [0.14, tall * 0.3, 0.15], 2);
    },
  },

  // the shadow of wings circles over the table, faster and faster. She dives, and a nova opens where she lands: one ring of light, one of fire
  "cindra-wyvern": {
    seconds: 2.0, sound: "enterWyvern",
    stance(t, s) {
      const dive = part(t, 0.74, 0.96), after = t > 0.96 ? Math.exp(-(t - 0.96) * 6) : 0;
      s.seen = t > 0.74; s.y = 2.6 * (1 - dive ** 1.6); s.z = -0.5 * (1 - dive); s.shade = t < 0.95 ? 0x2a0c28 : null; s.turn = 3.4 * (1 - fast(part(t, 0.74, 1.1))); s.size = 0.85 + 0.15 * dive + 0.12 * after; s.lean = 0.55 * (1 - dive) + 0.16 * after;
    },
    stage(s, { tall, quake }) {
      const hit = 0.96, around = (t: number) => -0.6 + 9.2 * part(t, 0.05, 0.9) ** 1.9, r = (t: number) => mix(0.86, 0.0, part(t, 0.5, 0.92) ** 1.5);
      s.dusk(1, 0.1, 1.95);
      s.lamp(0xffa85a, 10, 0.0, 1.1, [0, 1.4, 0.4]);
      s.pool(0xff7a3c, 0, hit + 0.05, ({ node, material }, k) => { node.position.set(0, 0.031, 0); node.scale = 3.4 * (0.7 + 0.3 * fast(k * 2)); material.alpha = smooth(k / 0.15); });
      // wings, body and tail of it, flat on the table
      for (const [n, [shape, wide, long, off]] of ([["crescent", 0.62, 0.56, -0.42], ["crescent", 0.34, 0.44, -0.24], ["leaf", 0.5, 0.62, 0.04], ["spike", 0.7, 0.62, -0.40], ["spike", 0.9, 0.34, 0.40]] as const).entries()) {
        s.put(shape, 0x1c0614, 0.02, 0.93, ({ node, material }, _, t) => {
          const a = around(t), size = mix(1.25, 0.8, part(t, 0.4, 0.93)) * smooth(part(t, 0.02, 0.16)), wings = n < 2, flap = wings ? 1 + 0.14 * Math.sin(t * 17) : 1, x = Math.cos(a) * r(t), z = Math.sin(a) * r(t) * 0.72;
          // it flies along its circle, and `off` is ahead
          const dx = -Math.sin(a), dz = Math.cos(a), turn = Math.atan2(-dx, -dz);
          node.position.set(x + dx * off * size, 0.04 + n * 0.002, z + dz * off * size); node.rotation.set(-Math.PI / 2, 0, turn + (wings ? Math.PI / 2 : n === 3 ? Math.PI : 0));
          node.scale.set(Math.max(0.001, wide * size), Math.max(0.001, long * size * flap), 0.02); material.data.reveal = [-1, 2, 1, 0];
        });
      }
      s.many("ray", 0xffc08a, 9, 0.74, hit + 0.04, (node, i, k) => { const a = (i / 9) * TAU; node.position.set(Math.cos(a) * 0.24, 2.3 * (1 - k * k) + 0.2, Math.sin(a) * 0.18 - 0.4 * (1 - k)); node.rotation.set(0, 0, 0); node.scale.set(1.2, 1.2 * (1 - k * 0.4), 1); }, 1);
      s.cue(hit, () => quake(0.9));
      plate(s, "shatter", 0xff9a3c, 0xa01c2c, hit, 1.95, [0, 0.041, 0], (_, k) => ({ size: 1.9, open: 0.6 * fast(k / 0.25) + 0.4 * smooth((k - 0.45) / 0.55), hot: 5, alpha: 0.9 * (1 - smooth((k - 0.65) / 0.35)) }), true);
      plate(s, "sun", 0xffe0a0, 0xff6a2c, hit - 0.02, hit + 0.32, [0, 0.16, -0.05], (_, k) => ({ size: 0.7 + 1.7 * fast(k), open: 0.95, alpha: 1 - smooth(k) }));
      rays(s, 0xffffff, 16, 1.25, hit, hit + 0.42, [0, tall * 0.35, 0.05], 5);
      // the ring of light, standing up a little
      s.put("hoop", 0xffffff, hit, hit + 0.62, ({ node, material }, k) => { const wide = 0.3 + 3.3 * fast(k); node.position.set(0, 0.06 + 0.10 * k, 0); node.scale.set(wide, 1.1 * (1 - k), wide); leave({ node, material }, k, 0.55, 2); }, 2);
      shock(s, 0xff9a5a, 0.9, hit, hit + 0.4, undefined, 0.24);
      // and the one of fire
      for (const [n, color] of [0xff5a2c, 0xffc04a].entries()) {
        s.many("flame", color, 26 - n * 4, hit + 0.06, 1.92, (node, i, k, t) => { const count = 26 - n * 4, a = ((i + n * 0.5) / count) * TAU, r = 0.25 + (1.12 - n * 0.07) * fast(k / 0.55), high = (n ? 0.24 : 0.42) * (0.75 + 0.5 * chance(i, n)) * smooth(k / 0.12) * (1 - smooth((k - 0.42) / 0.58)); node.position.set(Math.sin(a) * r, 0.03 + high * 0.42, Math.cos(a) * r * 0.86 + n * 0.02); node.rotation.set(LEAN * 0.6, 0, -Math.sin(a) * 0.55 + 0.1 * Math.sin(t * 20 + i)); node.scale.set(Math.max(0.001, high * 0.85), Math.max(0.001, high), Math.max(0.001, high)); }, 1);
      }
      wind(s, "star", 0xffb86a, 12, 1.15, 2.0, { radius: 0.6, high: tall + 0.5, size: 0.1, turns: 0.4, glow: 1 });
    },
  },

  // magma breaks out on the left, on the right, and then in the middle, where she pushes herself up in it. Each of her heads spits one ball of fire
  "cindra-hydra": {
    seconds: 2.0, sound: "enterHydra",
    stance(t, s, { tall }) {
      const up = part(t, 0.72, 1.12), spit = [1.26, 1.38, 1.5].reduce((sum, at, i) => sum + (t > at ? [-1, 1, 0.2][i] * Math.exp(-(t - at) * 11) * Math.min(1, (t - at) * 30) : 0), 0), push = [1.26, 1.38, 1.5].reduce((sum, at) => sum + (t > at ? Math.exp(-(t - at) * 11) * Math.min(1, (t - at) * 30) : 0), 0);
      s.seen = t > 0.72; s.y = -(tall * 1.1) * (1 - spring(up)); s.x = up < 1 ? 0.014 * Math.sin(t * 85) : 0; s.shade = t < 0.86 ? 0xffb04a : null; s.turn = 0.4 * spit; s.lean = -0.13 * push;
    },
    stage(s, { tall, quake }) {
      s.dusk(1, 0, 1.95);
      s.lamp(0xff6a1c, 13, 0.1, 1.95, [0, 0.9, 0.5]);
      const jets: { at: Point; from: number; size: number }[] = [{ at: [-0.72, 0, 0.06], from: 0.08, size: 0.72 }, { at: [0.72, 0, 0.0], from: 0.34, size: 0.84 }, { at: [0, 0, 0], from: 0.62, size: 1.25 }];
      jets.forEach(({ at: [x, , z], from, size }, n) => {
        const to = from + (n < 2 ? 0.7 : 0.52);
        s.cue(from, () => quake(0.25 + n * 0.25));
        plate(s, "shatter", 0xffa03c, 0x8a1424, from - 0.07, 1.9, [x, 0.04 + n * 0.001, z], (t) => ({ size: 1.15 * size, open: 0.62 * fast(part(t, from - 0.07, from + 0.15)) + 0.38 * smooth(part(t, 1.45, 1.9)), hot: 3 + n * 4, alpha: 1 - smooth(part(t, 1.5, 1.88)) }), true);
        pool(s, 0xff5a1c, 1.3 * size, from, 1.7, [x, 0, z], 1);
        // the jet: a trunk of three tongues, and drops that fall out of it
        for (const [i, color] of [0xe03c1c, 0xff8a2c, 0xffdc7a].entries()) { s.put("flame", color, from, to, ({ node }, _, t) => { const high = size * (1.15 - i * 0.24) * spring(part(t, from, from + 0.2)) * (1 - smooth(part(t, from + 0.32, to))) * (1 + 0.07 * Math.sin(t * 41 + i * 2)); node.position.set(x, high * 0.42, z + i * 0.05 - (n < 2 ? 0 : 0.26 * smooth(part(t, 0.8, 0.95)))); node.rotation.set(LEAN * 0.35, 0, 0.07 * Math.sin(t * 33 + i + n)); node.scale.set(Math.max(0.001, size * (0.62 - i * 0.15)), Math.max(0.001, high), 0.4 * size); }, 1.2); }
        s.many("drop", n === 2 ? 0xffa03c : 0xff7a2c, 9, from, to + 0.25, (node, i, _, t) => { const age = t - from - 0.03 * (i % 5), a = i * 2.4 + n, vx = Math.cos(a) * (0.35 + 0.5 * chance(i, n)) * size, vy = (2.3 + 1.1 * chance(i, n + 1)) * Math.sqrt(size), y = 0.05 + vy * age - 4.4 * age * age; node.position.set(x + vx * age, Math.max(0.03, y), z + Math.sin(a) * 0.5 * age); node.rotation.set(LEAN * 0.5, 0, aim([vx, vy - 8.8 * age, 0])); const flat = y < 0.03; node.scale.set(...(age < 0 ? [0.001, 0.001, 0.001] : [flat ? 0.2 : 0.15, flat ? 0.03 : 0.2, 0.15]).map((v) => v * (1 - smooth(part(t, to, to + 0.24))) + 0.0005) as Point); }, 1);
      });
      shock(s, 0xff7a2c, 1.2, 0.72, 1.2, undefined, 0.3); ring(s, 0xffc87a, 2.1, 0.72, 1.3);
      scatter(s, "rock", 0xffffff, 14, 0.72, 1.85, [0, 0.08, 0], { size: 0.17, speed: 1.4, up: 2.0, seed: 8 });
      // one ball for each head, to both sides and ahead
      const heads: [Point, Point][] = [[[-0.24, tall * 0.62, 0.16], [-1.15, 0.05, 0.42]], [[0.24, tall * 0.74, 0.12], [1.15, 0.05, 0.38]], [[0, tall * 0.98, 0.1], [0.12, 0.05, 1.0]]];
      heads.forEach(([start, end], n) => {
        const from = 1.26 + n * 0.12, land = from + 0.3, path = (t: number): Point => { const k = part(t, from, land), [x, y, z] = between(start, end, k); return [x, y + Math.sin(Math.PI * k) * 0.55, z]; };
        tail(s, 0xff7a2c, path, from, land, 0.3, { count: 9, step: 0.02, seed: n });
        plate(s, "sun", 0xffb03c, 0xe0301c, from, land, start, (t) => { const [x, y, z] = path(t); return { size: 0.62, open: 0.9, at: [x, y, z + 0.08] }; });
        rays(s, 0xffe0a0, 7, 0.4, from, from + 0.2, start, n);
        grow(s, "flame", 0xff9a3c, 6, land, 1.98, { at: [end[0], 0, end[2]], radius: 0.13, size: 0.32, lean: 0.4, glow: 1, seed: n });
        ring(s, 0xffb45a, 0.9, land, land + 0.36, [end[0], 0.04, end[2]]); scatter(s, "flame", 0xff8a3c, 6, land, 1.98, end, { size: 0.11, speed: 1.1, up: 1.2, glow: 1, seed: n });
        s.cue(land, () => quake(0.2));
      });
    },
  },

  // the light of a cinema finds him. He rattles, one kernel pops, then another, then all of them, and he hops with it
  "cindra-popcorn": {
    seconds: 1.6, sound: "enterPopcorn",
    stance(t, s) {
      const heat = part(t, 0.24, 0.84) ** 1.6 * Number(t < 0.86), hop = part(t, 0.86, 1.2), land = t > 1.2 ? Math.exp(-(t - 1.2) * 11) : 0;
      s.seen = t > 0.06; s.y = 0.9 * (1 - part(t, 0.06, 0.2) ** 2) + 0.035 * heat * Math.abs(Math.sin(t * 58)) + 0.46 * Math.sin(Math.PI * hop); s.x = 0.028 * heat * Math.sin(t * 74); s.turn = 0.16 * heat * Math.sin(t * 47) + TAU * smooth(hop); s.size = 1 + 0.10 * heat - 0.10 * land + 0.06 * Math.sin(Math.PI * hop); s.lean = 0.10 * land;
    },
    stage(s, { tall, quake }) {
      const all = 0.86, singles = [0.34, 0.5, 0.61, 0.69, 0.75, 0.8], top = tall * 0.95;
      s.dusk(1.1, 0, 1.55);
      s.lamp(0xffe8b8, 10, 0, 1.55, [0, 1.3, 0.5]);
      // the spotlight: a cone, and its round on the table
      const on = (t: number) => (t < 0.05 ? 0.6 : t < 0.09 ? 0.15 : 1) * (1 - smooth(part(t, 1.3, 1.56)));
      for (const turn of [0, TAU / 18]) { s.veil("shade", 0xffe6b8, 0, 1.58, ({ node, material }, k) => { node.position.set(0, 1.06, 0); node.rotation.y = turn; node.scale.set(1.75, 4.6, 1.55); material.alpha = 0.09 * on(k * 1.58); }); }
      s.pool(0xffe8b0, 0, 1.58, ({ node, material }, k) => { node.position.set(0, 0.033, 0); node.scale.set(1.9, 1.7, 1); material.alpha = 0.55 * on(k * 1.58); });
      s.pool(0xfff4d8, 0, 1.58, ({ node, material }, k) => { node.position.set(0, 0.035, 0); node.scale.set(2.0, 1.78, 1); material.alpha = on(k * 1.58); }, 1, 0.03);
      // a popped one is three soft lumps, which tumble together, and bounce once
      const pop = (count: number, born: (i: number) => number, power: (i: number) => [number, number, number], size: number, seed: number) => s.many("drop", 0xffe6c8, count * 3, Math.min(...range(count).map(born)), 1.6, (node, n, _, t) => {
        const i = Math.floor(n / 3), age = t - born(i), [vx, vy, vz] = power(i), g = 5.2, fall = (vy + Math.sqrt(vy * vy + 4 * g * (top - 0.06))) / (2 * g), y = age < fall ? top + vy * age - g * age * age : 0.06 + Math.max(0, 1.1 * (age - fall) - g * (age - fall) ** 2);
        const a = (n % 3) * (TAU / 3) + i + Math.min(age, fall + 0.2) * 9, wide = size * (0.8 + 0.4 * chance(i, seed)) * spring(age / 0.09) * (1 - smooth(part(t, 1.38 + 0.08 * chance(i, 3), 1.58)));
        node.visible = age > 0;
        node.position.set(vx * Math.min(age, fall + 0.2) + Math.cos(a) * wide * 0.3, y + Math.sin(a) * wide * 0.3, 0.05 + vz * Math.min(age, fall + 0.2));
        node.rotation.set(a, n, a * 0.7); node.scale = Math.max(0.001, wide);
      }, 0.35);
      pop(singles.length, (i) => singles[i], (i) => [(i % 2 ? 1 : -1) * (0.85 + 0.5 * chance(i, 1)), 1.7 + 0.5 * chance(i, 2), 0.5 * chance(i, 3)], 0.17, 1);
      singles.forEach((when, i) => { rays(s, 0xfff0b8, 5, 0.3, when, when + 0.16, [(i % 2 ? 1 : -1) * 0.08, top, 0.08], i); s.cue(when, () => quake(0.06)); });
      s.cue(0.2, () => quake(0.2)); s.cue(all, () => quake(0.5)); s.cue(1.2, () => quake(0.4));
      pop(21, (i) => all + 0.004 * i, (i) => { const a = i * 2.4, out = 0.75 + 1.0 * chance(i, 5); return [Math.cos(a) * out, 1.5 + 1.5 * chance(i, 6), Math.sin(a) * out * 0.8]; }, 0.165, 2);
      rays(s, 0xff5a4a, 9, 1.05, all, all + 0.34, [0, top, -0.02], 3); rays(s, 0xfff4d8, 9, 0.95, all, all + 0.34, [0, top, 0], 8);
      for (const [i, color] of [0xff4a3c, 0xfff4e0, 0xff4a3c].entries()) { ring(s, color, 1.2 + i * 0.5, 1.2 + i * 0.05, 1.56); }
    },
  },

  // a comet goes by, and he stands black before a red sun. One cut. Nothing happens. Then it burns, and the sun falls apart in two halves
  "cindra-ronin": {
    seconds: 2.4, sound: "enterEnkai",
    stance(t, s) {
      const draw = smooth(part(t, 0.9, 1.04)), cut = fast(part(t, 1.04, 1.12)), rest = smooth(part(t, 1.6, 2.3));
      s.seen = t > 0.4; s.shade = t < 1.46 ? 0x14040c : null; s.size = 0.94 + 0.06 * smooth(part(t, 0.4, 0.6)); s.turn = (-0.75 * draw + 1.35 * cut) * (1 - rest); s.x = (-0.10 * draw + 0.24 * cut) * (1 - rest); s.lean = 0.12 * cut * (1 - rest);
    },
    stage(s, { near, tall, quake }) {
      // on the far side there's less room above him: the sun is lower and smaller, and the cut goes through behind him
      const far = near < 0, cut = 1.06, burn = 1.46, roll = 0.30, sun: Point = facing([0, tall * 0.92, -0.6], 0, far ? -0.24 : 0.12), R = far ? 0.64 : 0.80, along: [number, number] = [Math.cos(roll), Math.sin(roll)], line = (x: number, ahead = 0.40): Point => { const z = far ? ahead - 0.3 : ahead, [a, b, c] = facing(sun, along[0] * x, along[1] * x); return [a, b + z * 0.75, c + z * 0.63]; };
      s.dusk(1.2, 0, 2.3); s.dusk(0.8, 0, 1.9);
      s.lamp(0xff3c2c, 5, 0.2, 1.6, [0, 1.0, 0.4]); s.lamp(0xffa04a, 13, burn, 2.4, [0, 1.0, 0.5]);
      // the comet
      const path = (t: number): Point => { const k = t / 0.5; return facing([0, 0.9, far ? 0.35 : -0.55], mix(-2.5, 2.5, k), 0.5 * Math.sin(k * Math.PI) - 0.2 * k - (far ? 0.4 : 0)); };
      plate(s, "sun", 0xffc05c, 0xf0481c, 0, 0.5, sun, (t) => { const [x, y, z] = path(t); return { size: 0.7, open: 0.8, at: [x, y, z + 0.1] }; });
      tail(s, 0xff6a2c, path, 0, 0.5, 0.48, { count: 16, step: 0.02 }); tail(s, 0xffe0a0, path, 0, 0.5, 0.30, { count: 10, step: 0.02, seed: 4 });
      // the sun is made of slices: ten of them above the cut, ten below
      range(20).forEach((i) => {
        const a = ((i + 0.5) / 20) * TAU, half = i < 10 ? 1 : -1;
        const prop = s.put("pennant", 0xffffff, 0.16, 2.2, ({ node, material }, _, t) => {
          const up = fast(part(t, 0.16, 0.6)), out = part(t, burn, 2.2), slide = half * (0.05 * fast(part(t, burn, burn + 0.08)) + 0.5 * out ** 1.3), apart = half * (0.03 * fast(part(t, burn, burn + 0.08)) + 0.30 * out ** 1.5), wide = R * (0.35 + 0.65 * up);
          const x = Math.cos(a) * wide * 0.5 + slide, y = Math.sin(a) * wide * 0.5 + apart, [px, py, pz] = facing(sun, x * along[0] - y * along[1], x * along[1] + y * along[0] - 0.4 * (1 - up));
          node.position.set(px, py, pz); node.rotation.set(LEAN, 0, roll + a + Math.PI / 2 + Math.PI); node.scale.set((wide * 2 * Math.tan(Math.PI / 20)) / 0.72 * 1.02, wide / 0.9, 0.3);
          material.data.reveal = [-1, t > 1.62 ? 1.06 - 1.12 * smooth(part(t, 1.62, 2.16)) : 2, 0.8, 0];
        }, 0.8);
        const high = (Math.sin(a + roll) + 1) / 2;
        // lighter at the top, and deep red where it touches the table
        prop.material.data.hue = [mix(0.90, 1, high), mix(0.24, 0.38, high), mix(0.48, 0.42, high), 1];
      });
      s.pool(0xff3a2c, 0.16, 1.9, ({ node, material }, k) => { node.position.set(sun[0], sun[1] - 0.05, sun[2] - 0.12); node.rotation.set(LEAN, 0, 0); node.scale = 3.3; material.alpha = swell(k, 0.25, 0.7); });
      // the horizon, and mist on it
      s.many("bar", 0xff4a3c, 5, 0.12, 1.72, (node, i, k) => { const long = (3.6 - i * 0.45) * fast(k / 0.3) * (1 - smooth((k - 0.86) / 0.14)), [x, y, z] = facing(sun, (chance(i, 2) - 0.5) * 0.9 * (1 + k * 0.2), -0.42 - i * 0.10); node.position.set(x, Math.max(0.04, y), z - 0.05); node.rotation.set(LEAN, 0, Math.PI / 2); node.scale.set(0.055 - i * 0.006, Math.max(0.001, long), 0.05); }, 1);
      // one line, from one end to the other
      s.put("bar", 0xffffff, cut, burn + 0.1, ({ node }, _, t) => { const out = fast(part(t, cut, cut + 0.07)), hot = smooth(part(t, burn - 0.03, burn + 0.1)); node.position.set(...line(mix(-1.9, 0, out))); node.rotation.set(LEAN, 0, roll + Math.PI / 2); node.scale.set(0.09 + 0.35 * hot, Math.max(0.001, 3.8 * out), 0.03); }, 2);
      s.cue(cut, () => quake(0.15)); s.cue(burn, () => quake(0.95));
      // it burns, from where it began to where it ended
      for (const [n, color] of [0xff4a1c, 0xffb43c].entries()) {
        s.many("flame", color, 26, burn - 0.02, 2.2, (node, i, _, t) => { const x = mix(-1.85, 1.85, (i + n * 0.5) / 26), born = burn - 0.02 + (i / 26) * 0.09, k = part(t, born, born + 0.55 + 0.15 * chance(i, n)), high = (n ? 0.26 : 0.46) * (0.7 + 0.6 * chance(i, n + 1)) * (1 - Math.abs(x) / 2.6) * smooth(k / 0.12) * (1 - smooth((k - 0.3) / 0.7)), [px, py, pz] = line(x, 0.40 + n * 0.03); node.position.set(px, py + high * 0.3 + k * 0.12, pz); node.rotation.set(LEAN, 0, 0.12 * Math.sin(t * 21 + i)); node.scale = Math.max(0.001, high); }, 1);
      }
      rays(s, PALE, 14, 1.2, burn, burn + 0.4, line(0.1, 0.3), 9); ring(s, 0xff7a3c, 2.8, burn, 2.1); shock(s, 0xff6a2c, 1.2, burn, burn + 0.5);
      rain(s, "star", 0xffa85a, 20, burn, 2.4, { radius: 1.2, high: 1.5, size: 0.11, sway: 0.07, glow: 1 }); rain(s, "flame", 0xff7a3c, 12, burn + 0.05, 2.4, { radius: 1.1, high: 1.4, size: 0.12, sway: 0.09, glow: 1, seed: 3 });
    },
  },

  // a spark hops over the table, higher and brighter each time. At the third he tumbles out of it, shakes himself, and a wreath of little fires lights up
  "cindra-mofu": {
    seconds: 2.3, sound: "enterHinoko",
    stance(t, s, { tall }) {
      const roll = part(t, 0.98, 1.36), a = -TAU * (1 - smooth(roll)), shake = swell(part(t, 1.42, 1.82), 0.2, 0.6), jump = Math.sin(Math.PI * part(t, 1.86, 2.1));
      s.seen = t > 0.98; s.shade = t < 1.08 ? 0xffd87a : null; s.lean = a; s.size = 0.55 + 0.45 * spring(part(t, 0.98, 1.3));
      // he turns around his middle, not his feet
      s.y = tall * 0.5 * (1 - Math.cos(a)) + 0.42 * Math.sin(Math.PI * roll) + 0.16 * jump; s.z = -tall * 0.5 * Math.sin(a); s.turn = 0.5 * shake * Math.sin((t - 1.42) * 44); s.x = 0.02 * shake * Math.sin((t - 1.42) * 44 + 1);
    },
    stage(s, { near, tall, quake }) {
      const lands = [0.24, 0.56, 0.98], places: Point[] = [[-1.75, 0.5, -0.35], [-1.15, 0.05, 0.3], [-0.55, 0.05, -0.12], [0, 0.05, 0]], highs = [0.1, 0.55, 1.0], sizes = [0.24, 0.36, 0.54];
      s.dusk(1, 0, 2.25);
      s.lamp(0xffa04a, 12, 0.7, 2.25, [0, 0.9, 0.5]);
      lands.forEach((land, n) => {
        const from = n ? lands[n - 1] : 0, path = (t: number): Point => { const k = clamp((t - from) / (land - from)), [x, y, z] = between(places[n], places[n + 1], k); return [x, y + Math.sin(Math.PI * k) * highs[n], z]; }, at = places[n + 1], size = sizes[n];
        tail(s, 0xff7a2c, path, from, land, size, { count: 9 + n * 2, seed: n }); tail(s, 0xffdc7a, path, from, land, size * 0.6, { count: 6 + n, seed: n + 5 });
        s.many("star", 0xffffff, 1, from, land, (node, _, __, t) => { const [x, y, z] = path(t); node.position.set(x, y, z + 0.04); node.rotation.set(LEAN, 0, t * 9); node.scale = size * (0.9 + 0.2 * Math.sin(t * 40)); }, 2);
        s.cue(land, () => quake([0.12, 0.25, 0.75][n]));
        ring(s, 0xffb45a, 0.7 + n * 0.45, land, land + 0.4 + n * 0.08, [at[0], 0.04, at[2]]); pool(s, 0xff8a3c, 0.9 + n * 0.3, land, land + 0.7, [at[0], 0, at[2]], 1);
        if (n < 2) { grow(s, "flame", 0xff9a3c, 5 + n * 2, land, land + 0.62, { at: [at[0], 0, at[2]], radius: 0.1 + n * 0.05, size: 0.24 + n * 0.12, lean: 0.55, glow: 1, seed: n }); }
      });
      const hit = lands[2];
      // the fire opens like a flower
      grow(s, "flame", 0xff5a2c, 13, hit, 1.62, { radius: 0.52, size: 0.6, lean: 0.95, glow: 1, seed: 2, thin: 0.7 }); grow(s, "flame", 0xffb43c, 10, hit, 1.5, { radius: 0.36, size: 0.44, lean: 0.85, glow: 1, seed: 5, thin: 0.7 });
      column(s, 0xffc86a, 0.4, 1.7, hit, 1.5, undefined, 0.85); rays(s, PALE, 15, 1.05, hit, hit + 0.42, [0, tall * 0.5, 0.05], 3); shock(s, 0xff8a3c, 1.3, hit, hit + 0.5, undefined, 0.3); ring(s, GOLD, 2.3, hit, hit + 0.65);
      scatter(s, "flame", 0xffa04a, 15, hit, 1.9, [0, 0.3, 0], { size: 0.15, speed: 1.7, up: 1.9, glow: 1, seed: 6 });
      // sparks fly off him as he shakes
      s.many("star", 0xffc86a, 26, 1.44, 2.0, (node, i, _, t) => { const born = 1.44 + (i / 26) * 0.32, k = part(t, born, born + 0.3), a = (i % 2 ? 1 : -1) * (0.7 + 1.0 * chance(i, 1)), r = 0.22 + 0.62 * fast(k); node.position.set(...facing([0, tall * 0.55, 0.08], Math.sin(a) * r, Math.cos(a) * r * 0.8 - 0.3 * k * k)); node.rotation.set(LEAN, 0, i + k * 5); node.scale = t < born ? 0.001 : Math.max(0.001, 0.15 * (1 - k)); }, 1);
      // the wreath: one lights the next, and all of them flare up as he hops
      const count = 14, flare = (t: number) => Math.sin(Math.PI * part(t, 1.88, 2.14));
      for (const [n, color] of [0xff6a2c, 0xffd05a].entries()) {
        s.many("flame", color, count, 1.42, 2.3, (node, i, _, t) => { const born = 1.44 + (i / count) * 0.36, a = near * (i / count) * TAU + (t - 1.44) * 0.9, up = spring(part(t, born, born + 0.16)) * (1 - smooth(part(t, 2.08, 2.29))), high = (n ? 0.17 : 0.28) * up * (1 + 0.75 * flare(t) + 0.1 * Math.sin(t * 27 + i * 2)); node.position.set(Math.sin(a) * 0.62, 0.05 + high * 0.42 + 0.10 * flare(t), Math.cos(a) * 0.54 + n * 0.02); node.rotation.set(LEAN * 0.6, 0, 0.1 * Math.sin(t * 19 + i)); node.scale = t < born ? 0.001 : Math.max(0.001, high); }, 1);
      }
      s.pool(0xffa84a, 1.42, 2.28, ({ node, material }, k) => { node.position.set(0, 0.036, 0); node.scale = 1.72; material.alpha = swell(k, 0.45, 0.72); }, 1, 0.03);
      s.cue(1.88, () => { ring(s, 0xffc86a, 1.9, 1.88, 2.3); });
      wind(s, "star", 0xffb86a, 10, 1.7, 2.3, { radius: 0.62, high: 1.2, size: 0.11, turns: 0.5, glow: 1 });
    },
  },
} satisfies Record<string, Entrance>;
