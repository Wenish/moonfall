/** How the rares and super rares of Vitrix from the first seven centuries come to the table. The rules for them are in `VFX_ART_GUIDE.md` under "Entrances". */
import type { FlatMaterial } from "@pixi/3d";
import { chance, column, facing, grow, pool, rain, rays, ring, scatter, seal, shock, swirl, wind } from "../spellBlocks.js";
import type { Point } from "../spellShapes.js";
import { LEAN, fast, smooth, spring, swell, type Show } from "../spellStage.js";
import { GOLD, TAU, between, leave, mix, part, plate, range, tracer, type Entrance } from "./craft.js";

const ICE = 0x8fe0ff, SNOW = 0xf0faff, BLUE = 0x4da3ff;
/** The turn from lying flat to looking along `n`, for hoops. */
const along = ([x, y, z]: Point) => { const long = Math.hypot(x, y, z), w = 1 + y / long, q = Math.hypot(z / long, x / long, w); return { x: z / long / q, y: 0, z: -x / long / q, w: w / q }; };
/** Lightning in short straight pieces, with two arms. */
function bolt(s: Show, color: number, start: Point, end: Point, from: number, to: number, thick: number, seed: number) {
  const steps = 9, joints = range(steps + 1).map((i): Point => facing(between(start, end, (i + (i % steps ? 0.7 * (chance(i, seed + 3) - 0.5) : 0)) / steps), i % steps ? (i % 2 ? 1 : -1) * (0.03 + 0.15 * chance(i, seed)) : 0, 0));
  // all of it is there at once, flickers, and thins out
  const piece = (count: number, from: number, wide: number, ends: (i: number) => [Point, Point]) => s.many("bar", color, count, from, to, (node, i, k, t) => { const [a, b] = ends(i), d: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], now = wide * (1 - smooth((k - 0.15) / 0.85)) * (0.8 + 0.2 * Math.sin(t * 110)); node.position.set(...between(a, b, 0.5)); node.quaternion = along(d); node.scale.set(0.12 * now + 0.001, Math.hypot(...d) * 1.02, 0.18 * now + 0.001); }, 1.6);
  piece(steps, from, thick, (i) => [joints[i], joints[i + 1]]);
  for (const n of [4, 6]) { const side = n === 4 === chance(seed) > 0.5 ? 1 : -1, arm = [joints[n], facing(joints[n], side * 0.24, -0.16), facing(joints[n], side * 0.32, -0.40)]; piece(2, from + 0.02, thick * 0.45, (i) => [arm[i], arm[i + 1]]); }
}

/** Above the far side of the table there's little room in the picture: what flies there stays lower, and more in front. */
const low = (near: number, by: number) => (near > 0 ? 1 : by);
/** The manta's flight: once around in a curve that closes, from the left. */
const glide = (k: number, near: number): Point => { const a = Math.PI + 0.55 - k * 1.5 * Math.PI, r = 1.5 * (1 - k) ** 0.75, z = Math.sin(a) * r; return [Math.cos(a) * r * 1.15, (0.85 * (1 - smooth(k)) + 0.18 * Math.sin(k * Math.PI)) * low(near, 0.45), z * (near > 0 ? (z > 0 ? 0.42 : 0.72) : (z > 0 ? 0.75 : 0.12))]; };
/** The narwhal's leap through its hoops. */
const leap = (k: number, near: number): Point => [-1.5 * (1 - k), 0.78 * low(near, 0.55) * Math.sin(k * Math.PI) - 0.55 * (1 - smooth(k / 0.22)), (near > 0 ? -0.42 : 0.5) * (1 - k)];
const HOOPS = [0.24, 0.50, 0.74];
/** Where the clock's hand stops on its way back: eight, four and twelve. He's there at that moment, in one color. */
const STOPS = [{ at: 0.42, x: -0.68, z: 0.28, shade: 0x9a7cff }, { at: 0.74, x: 0.68, z: 0.28, shade: 0x80b8ff }, { at: 1.06, x: 0, z: -0.60, shade: 0xb8f4ff }], STROKE = 1.38;
/** How far back the large hand is, in turns. */
const wound = (t: number) => STOPS.reduce((sum, { at }) => sum + spring(part(t, at - 0.16, at)) / 3, 0);
/** Makes the gray of a small moon white, for snow. */
const WHITE: [number, number, number, number] = [1.12, 1.24, 1.08, 1];
/** Lumps of snow that fly off and lie where they fall for a moment. */
const flurry = (s: Show, count: number, from: number, to: number, high: number, { speed = 1.6, up = 1.9, size = 0.24, seed = 0 } = {}) => s.many("moon", 0xffffff, count, from, to, (node, i, k) => {
  const a = ((i + chance(i, seed)) / count) * TAU, t = k * (to - from), power = speed * (0.5 + 0.5 * chance(i, seed + 1)), rise = up * (0.5 + 0.7 * chance(i, seed + 2)), y = high + rise * t - 3.4 * t * t, gone = 1 - smooth((k - 0.7) / 0.3), broad = size * (0.6 + 0.7 * chance(i, seed + 4)) * gone + 0.001;
  // where it touches the table it stays, and is flat
  const land = (rise + Math.sqrt(rise * rise + 13.6 * high)) / 6.8, out = power * Math.min(t, land);
  (node.material as FlatMaterial).data.hue = WHITE;
  node.position.set(Math.sin(a) * out, Math.max(0.05, y), Math.cos(a) * out * 0.85); node.rotation.set(i, 0, i * 2); node.scale.set(broad, broad * (t > land ? 0.7 : 1), broad);
}, 0.3);
/** A snowflake as large as a hand: three bars, and an arrow on each arm. */
const flake = (s: Show, color: number, from: number, to: number, at: Point, size: number, turn: number) => {
  const now = (k: number) => size * spring(k / 0.25) * (1 - smooth((k - 0.72) / 0.28)) + 0.001, middle = (k: number): Point => [at[0] + 0.03 * Math.sin(k * 5 + size * 90), at[1] - 0.16 * k, at[2]];
  s.many("bar", color, 3, from, to, (node, i, k) => { node.position.set(...middle(k)); node.rotation.set(LEAN, 0, (i / 6) * TAU + turn * k); node.scale.set(now(k) * 0.32, now(k), now(k) * 0.3); }, 0.9);
  for (const [far, wide] of [[0.26, 0.30], [0.40, 0.20]]) { s.many("chevron", color, 6, from, to, (node, i, k) => { const a = (i / 6) * TAU + turn * k, r = now(k) * far; node.position.set(...facing(middle(k), -Math.sin(a) * r, Math.cos(a) * r)); node.rotation.set(LEAN, 0, a + Math.PI); node.scale.set(now(k) * wide, now(k) * wide, now(k) * 0.3); }, 0.9); }
};
/** Koyuki's snowball: where it is and how large, and how far it has rolled. */
const roll = (t: number) => { const k = part(t, 0.05, 0.98), way = 1 - (1 - k) ** 1.25; return { x: -1.75 * (1 - way), z: 0.45 * Math.sin(way * Math.PI) - 0.25 * (1 - way), size: 0.16 + 0.62 * way, turn: way * TAU * 2.2 }; };

export const VITRIX = {
  // a whirlpool, two bolts of lightning into it, and with the third he winds up out of the deep
  "vitrix-m6": {
    seconds: 2.2, sound: "enterLeviathan",
    stance(t, s, { near, tall }) {
      const up = part(t, 0.86, 1.42), wound = fast(up), top = Math.sin(Math.PI * part(t, 1.12, 1.78));
      s.seen = t > 0.86; s.y = -(tall + 0.35) * (1 - wound) + 0.24 * low(near, 0.3) * top; s.turn = -TAU * 2 * (1 - fast(part(t, 0.86, 1.62)));
      s.x = 0.16 * Math.sin(up * TAU) * (1 - up); s.z = 0.12 * Math.cos(up * TAU) * (1 - up) * Number(up > 0); s.lean = -0.16 * swell(part(t, 1.2, 1.9), 0.3, 0.4);
    },
    stage(s, { tall, quake }) {
      const hit = 0.86;
      s.dusk(1, 0, 2.1);
      s.lamp(0x6cc8ff, 12, 0.3, 2.1, [0, 1.1, 0.4]);
      plate(s, "vortex", 0x58c4ff, 0x0c1c6c, 0, 2.12, [0, 0.045, 0], (t) => ({ size: 2.5, open: 0.95 * fast(t / 0.7) * (1 - smooth((t - 1.6) / 0.5)), alpha: 0.95 * (1 - smooth((t - 1.8) / 0.3)) }), true);
      // foam runs around, faster the closer it gets, and goes down in the middle
      s.many("petal", 0xc8f0ff, 30, 0.04, 1.75, (node, i, _, t) => { const way = (t * 0.75 + chance(i, 1)) % 1, a = i * 2.4 + 3.2 * (t + way * way), r = mix(1.22, 0.30, way ** 1.2); node.position.set(Math.cos(a) * r, 0.07, -Math.sin(a) * r * 0.95); node.rotation.set(-Math.PI / 2, 0, a); node.scale.set(0.07, 0.30 * (1.1 - 0.5 * way) * swell(way, 0.15, 0.7) * smooth(t / 0.3) * (1 - smooth((t - 1.4) / 0.35)) + 0.001, 0.1); }, 0.9);
      bolt(s, 0xd8f4ff, [-0.9, 2.5, -0.7], [-0.42, 0.05, 0.10], 0.34, 0.62, 0.8, 2); bolt(s, 0xd8f4ff, [0.95, 2.5, -0.6], [0.40, 0.05, -0.12], 0.60, 0.86, 0.95, 5);
      for (const [at, x, z] of [[0.38, -0.42, 0.1], [0.64, 0.4, -0.12]]) { ring(s, ICE, 0.7, at, at + 0.4, [x, 0.05, z]); scatter(s, "drop", 0x9ce0ff, 6, at, at + 0.6, [x, 0.08, z], { size: 0.09, speed: 0.8, up: 1.2, glow: 0.6, seed: at * 9 }); s.cue(at, () => quake(0.25)); }
      bolt(s, 0xfff8d0, [0.12, 2.8, -0.5], [0, 0.05, 0], hit, hit + 0.42, 1.9, 8);
      s.cue(hit, () => quake(0.9));
      rays(s, SNOW, 9, 0.75, hit, hit + 0.32, [0, 0.12, 0.1], 4);
      column(s, 0x7cd4ff, 0.46, tall * 1.9, hit, 1.6, undefined, 0.75);
      shock(s, 0x9ce8ff, 1.35, hit, hit + 0.6, undefined, 0.36); ring(s, SNOW, 2.1, hit, 1.6);
      // the water he takes with him
      range(3).forEach((i) => swirl(s, i % 2 ? 0xe8faff : 0x4db4ff, hit + 0.04 + i * 0.1, 1.72 + i * 0.1, { radius: 0.40 + i * 0.07, high: tall * (1.15 + i * 0.15), turn: i * 2.1, spinning: -7 }));
      scatter(s, "drop", 0x8cd8ff, 18, hit + 0.02, 1.9, [0, 0.25, 0], { size: 0.13, speed: 1.35, up: 2.3, glow: 0.5, seed: 3 });
      rain(s, "drop", 0xa8e8ff, 16, 1.2, 2.18, { radius: 0.62, high: tall * 1.5, size: 0.08, glow: 0.6 });
      s.cue(1.5, () => { ring(s, ICE, 1.4, 1.5, 2.1); });
    },
  },

  // ink spreads, its arms feel around, and what's loose in the library flies up. He puts it back in order: two stacks, and a cover on each
  "vitrix-kraken": {
    seconds: 2.0, sound: "enterLibrary",
    stance(t, s, { tall }) {
      const up = part(t, 0.5, 1.02);
      s.seen = t > 0.5; s.y = -(tall + 0.2) * (1 - fast(up)) + 0.10 * Math.sin(Math.PI * part(t, 0.9, 1.45)); s.turn = 0.5 * Math.sin(up * TAU) * (1 - up); s.lean = 0.14 * Math.sin(Math.PI * part(t, 1.5, 1.72));
    },
    stage(s, { tall, quake }) {
      const shut = 1.54;
      s.dusk(0.9, 0, 1.9);
      s.lamp(0x9cc8ff, 9, 0.3, 1.95, [0, 1.1, 0.5]);
      // a blot of ink, from drops that run together
      s.many("disc", 0x1c1a6a, 11, 0, 1.95, (node, i, _, t) => { const a = (i / 10) * TAU, r = i ? 0.34 + 0.24 * chance(i, 2) : 0, grown = spring((t - (i ? 0.08 + 0.12 * chance(i, 3) : 0)) / 0.34) * (1 - smooth((t - 1.35) / 0.5)); node.position.set(Math.sin(a) * r * grown, 0.036 + i * 0.0006, Math.cos(a) * r * 0.85 * grown); node.rotation.set(-Math.PI / 2, 0, i); node.scale = Math.max(0.001, (i ? 0.14 + 0.16 * chance(i, 5) : 0.46) * grown); }, 0.1);
      ring(s, 0x5a6cff, 1.2, 0.02, 0.6);
      s.many("thorn", 0x3a44b8, 7, 0.22, 1.15, (node, i, k, t) => { const a = (i / 7) * TAU + 0.3, high = spring((k - (i % 3) * 0.06) / 0.35) * (1 - smooth((k - 0.6) / 0.4)), r = 0.42; node.position.set(Math.sin(a) * r, 0.27 * high, Math.cos(a) * r * 0.85); node.rotation.set(0.35 * Math.cos(a), a + Math.PI / 2 + 0.6 * Math.sin(t * 8 + i), -0.25 * Math.sin(a)); node.scale.set(0.5, Math.max(0.001, 0.56 * high), 0.5); }, 0.25);
      // the pages
      s.many("block", 0xd2c6b4, 32, 0.3, 1.98, (node, piece, _, t) => {
        const i = piece >> 1, half = piece % 2 ? 1 : -1;
        const side = i % 2 ? 1 : -1, n = Math.floor(i / 2), born = 0.32 + 0.03 * i, up = fast(part(t, born, born + 0.62)), a = i * 2.4 + (t - born) * 5.4, r = 0.2 + 0.55 * up * (0.6 + 0.4 * chance(i, 1));
        const flying: Point = [Math.sin(a) * r, 0.06 + up * tall * (0.5 + 1.25 * chance(i, 4)), Math.cos(a) * r * 0.8], slot: Point = [side * 0.58, 0.06 + n * 0.026, 0.14], home = smooth(part(t, 1.04 + n * 0.04, 1.24 + n * 0.04)), flap = (0.55 + 0.5 * Math.sin(t * 19 + i * 2)) * (1 - home) + 0.03;
        const [x, y, z] = between(flying, slot, home), gone = smooth((t - 1.82) / 0.16);
        // an open book beats its two halves like wings, and lies flat once it's home
        const size = 0.17 * smooth((t - born) / 0.12) * (1 - gone), heading = mix(a % TAU, 0, home), out = size * 0.41 * half * Math.cos(flap);
        node.visible = t > born; node.position.set(x + Math.cos(heading) * out, y + 0.16 * Math.sin(home * Math.PI) + Math.sin(flap) * size * 0.41, z - Math.sin(heading) * out);
        node.rotation.set(0.5 * (1 - home), heading, half * flap); node.scale.set(Math.max(0.001, size), 0.02, Math.max(0.001, size * 1.55));
      }, 0.05);
      for (const side of [-1, 1]) {
        s.many("block", side < 0 ? 0xc8445a : 0x2c8a9c, 2, 0.98, 1.99, (node, i, _, t) => { const fall = i ? part(t, 1.36, shut) ** 2 : 1, gone = smooth((t - 1.84) / 0.14); node.visible = !i || t > 1.36; node.position.set(side * 0.58, i ? 0.285 + 0.6 * (1 - fall) : 0.035, 0.14); node.rotation.set(0, 0, i ? (1 - fall) * side * -0.5 : 0); node.scale.set(0.37 * Math.max(0.001, spring((t - 0.98) / 0.2) * (1 - gone)), 0.045, 0.36 * Math.max(0.001, 1 - gone)); });
        ring(s, 0xd8ecff, 0.75, shut, 1.95, [side * 0.60, 0.045, 0.14]);
        s.many("star", GOLD, 5, shut, 1.98, (node, i, k) => { const a = (i / 5) * TAU + 0.4, r = 0.16 + 0.24 * fast(k); node.position.set(side * 0.60 + Math.sin(a) * r, 0.36 + 0.18 * fast(k), 0.14 + Math.cos(a) * r); node.rotation.set(LEAN, 0, k * 2); node.scale = Math.max(0.001, 0.12 * (1 - smooth(k))); }, 1);
      }
      s.cue(shut, () => quake(0.45));
      scatter(s, "drop", 0x2a2a9c, 10, 0.52, 1.2, [0, 0.1, 0], { size: 0.13, speed: 1.2, up: 1.6, glow: 0.2, seed: 7 });
    },
  },

  // the table lets go of whatever lies on it. She glides over it once, and as she settles it all falls at the same moment
  "vitrix-manta": {
    seconds: 2.0, sound: "enterManta",
    stance(t, s, { near }) {
      const k = smooth(part(t, 0.28, 1.28)) * 0.35 + part(t, 0.28, 1.28) * 0.65, [x, y, z] = glide(k, near), fall = t > 1.36 ? Math.exp(-(t - 1.36) * 7) : 0;
      s.seen = t > 0.28; s.x = x; s.z = z; s.y = Math.max(0, y) + 0.20 * low(near, 0.4) * swell(part(t, 1.0, 1.42), 0.6, 0.8) * Number(t < 1.42); s.turn = TAU * k; s.lean = 0.62 * Math.sin(Math.min(1, k * 1.1) * Math.PI) + 0.10 * fall; s.size = 0.7 + 0.3 * smooth(part(t, 0.28, 0.7));
    },
    stage(s, { near, quake }) {
      const drop = 1.36, land = 1.52;
      s.dusk(0.95, 0, 1.95);
      s.lamp(0x9a8cff, 10, 0.05, 1.95, [0, 1.1, 0.4]);
      seal(s, "spiral", 0x4a46c8, 0.8, 0.02, 1.62, [0, 0.036, 0], -5);
      range(3).forEach((i) => s.pool(0x7ca8ff, 0.05 + i * 0.3, 0.6 + i * 0.3, ({ node, material }, k) => { node.position.set(0, 0.042, 0); node.scale = Math.max(0.001, 2.7 * (1 - k)); material.alpha = 0.8 * smooth(k / 0.4); }, 1, 0.03));
      const hang = (i: number, t: number): Point => { const a = i * 2.4, r = 0.42 + 0.85 * chance(i, 1), born = 0.02 + 0.2 * chance(i, 3), high = (0.22 + 0.62 * low(near, 0.5) * chance(i, 2)) * spring(part(t, born, born + 0.55)) + 0.02 * Math.sin(t * 5 + i), down = part(t, drop, land) ** 2; return [Math.cos(a) * r, Math.max(0.05, high * (1 - down)), Math.sin(a) * r * 0.8]; };
      const stones = (shape: "obsidian" | "shard" | "moon", color: number, first: number, count: number, size: number, glow: number) => s.many(shape, color, count, 0.02, 1.92, (node, n, _, t) => { const i = first + n, spin = Math.min(t, drop); node.position.set(...hang(i, t)); node.rotation.set(spin * (1 + chance(i, 5)) + i, spin * 1.6, t > land ? 1.2 : i); node.scale = Math.max(0.001, size * (0.6 + 0.8 * chance(i, 6)) * smooth(t / 0.2) * (1 - smooth((t - 1.72) / 0.2))); }, glow);
      stones("obsidian", 0xffffff, 0, 8, 0.20, 0.1); stones("shard", 0x8fe0ff, 8, 10, 0.24, 0.5); stones("moon", 0xffffff, 18, 5, 0.26, 0.3);
      // two lines of light from the tips of her wings
      for (const wing of [-1, 1]) {
        s.many("ray", wing < 0 ? 0xc8a0ff : 0x9cecff, 22, 0.3, 1.6, (node, i, _, t) => {
          const then = t - i * 0.02, line = (at: number): Point => { const k = smooth(part(at, 0.28, 1.28)) * 0.35 + part(at, 0.28, 1.28) * 0.65, [x, y, z] = glide(k, near); return [x + Math.cos(TAU * k) * 0.30 * wing, y + 0.30, z - Math.sin(TAU * k) * 0.30 * wing]; };
          const a = line(then - 0.026), b = line(then), d: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...d);
          node.visible = then > 0.30 && long > 0.002; if (!node.visible) { return; }
          node.position.set(...a); node.quaternion = along(d); node.scale.set(1.3 * (1 - i / 22), long * 1.6, 1.3 * (1 - i / 22));
        }, 1);
      }
      s.cue(land, () => quake(0.85));
      range(23).forEach((i) => { if (i % 3 === 0) { const [x, , z] = hang(i, 0); ring(s, 0xa8d0ff, 0.42, land, land + 0.3, [x, 0.042, z]); } });
      shock(s, 0x8a9cff, 1.5, land, land + 0.42, undefined, 0.2); ring(s, SNOW, 2.3, land, 1.98);
      scatter(s, "shard", 0xb8e8ff, 14, land, 1.98, [0, 0.06, 0], { size: 0.08, speed: 2.2, up: 0.9, glow: 0.7 });
    },
  },

  // three hoops of sound, one leap through all of them. Each rings as he passes, a note higher than the one before
  "vitrix-narwhal": {
    seconds: 1.9, sound: "enterNarwhal",
    stance(t, s, { near }) {
      const k = part(t, 0.42, 1.1), [x, y, z] = leap(k, near), hit = t > 1.1 ? Math.exp(-(t - 1.1) * 6) : 0;
      s.seen = t > 0.42; s.x = x; s.y = t > 1.1 ? 0.12 * Math.abs(Math.sin((t - 1.1) * 9)) * hit : y; s.z = z; s.turn = 1.05 * (1 - smooth((k - 0.62) / 0.38)); s.lean = mix(-0.55, 0.45, k) * Math.sin(Math.min(1, k * 1.02) * Math.PI) + 0.16 * hit; s.size = 1 - 0.05 * hit;
    },
    stage(s, { near, tall, quake }) {
      s.dusk(0.9, 0, 1.8);
      s.lamp(0x7cdcff, 10, 0.1, 1.85, [-0.3, 1, 0.4]);
      const tones = [0x5a9cff, 0x6ce0ff, 0xd8f8ff];
      HOOPS.forEach((k, i) => {
        const [x, y, z] = leap(k, near), at: Point = [x, y + tall * 0.42, z], pass = 0.42 + k * 0.68, look = along([0.76, 0.12, 0.64]), broad = 0.70 + i * 0.05, from = 0.08 + i * 0.09;
        // it stands up, waits, and swings once it's struck
        s.many("hoop", tones[i], 2, from, pass + 0.62, (node, n, _, t) => { const swing = t > pass ? Math.exp(-(t - pass) * 5) : 0, wide = (broad - n * 0.10) * spring((t - from) / 0.32) * (1 + 0.13 * swing * Math.sin((t - pass) * 46 + n)) * (1 - smooth((t - pass - 0.34) / 0.28)); node.position.set(...at); node.quaternion = look; node.scale.set(Math.max(0.001, wide), Math.max(0.001, wide * (n ? 1 : 3)), Math.max(0.001, wide)); }, 1);
        // and its echo runs on
        range(2).forEach((n) => s.put("hoop", tones[i], pass + n * 0.08, pass + 0.34 + n * 0.08, ({ node }, e) => { const on = 0.06 + 0.2 * fast(e), wide = broad * (1 + 0.55 * fast(e)); node.position.set(at[0] + 0.86 * on, at[1] + 0.1 * on, at[2] + 0.5 * on); node.quaternion = look; node.scale.set(wide, wide * 1.2 * (1 - e) + 0.001, wide); }, 1));
        s.many("star", SNOW, 9, pass, pass + 0.55, (node, n, e) => { const a = (n / 9) * TAU, r = broad * 0.48 + 0.26 * fast(e); node.position.set(at[0] - Math.sin(a) * r * 0.5, at[1] + Math.cos(a) * r, at[2] + Math.sin(a) * r * 0.86); node.rotation.set(LEAN, 0, e * 3); node.scale = Math.max(0.001, 0.15 * (1 - e)); }, 1);
        s.cue(pass, () => quake(0.15));
      });
      // out of the water and back into it
      const [x0, , z0] = leap(0.04, near); ring(s, ICE, 0.9, 0.36, 0.9, [x0, 0.045, z0]); scatter(s, "drop", 0x7cd0ff, 9, 0.4, 1.1, [x0, 0.08, z0], { size: 0.12, speed: 0.9, up: 1.7, glow: 0.5, seed: 4 });
      s.cue(1.1, () => quake(0.55));
      shock(s, 0x8ce4ff, 1.1, 1.1, 1.6, undefined, 0.30); scatter(s, "drop", 0x8cd8ff, 15, 1.1, 1.88, [0, 0.08, 0], { size: 0.12, speed: 1.3, up: 1.9, glow: 0.5, seed: 6 });
      range(3).forEach((i) => ring(s, tones[2 - i], 1.3 + i * 0.55, 1.12 + i * 0.13, 1.62 + i * 0.13));
    },
  },

  // the hands run back. He's at eight, at four, at twelve, each time in another color, and at the stroke he's here
  "vitrix-octopus": {
    seconds: 2.1, sound: "enterChronarch",
    stance(t, s) {
      const stop = STOPS.find(({ at }) => t >= at && t < at + 0.24);
      if (stop) { const k = (t - stop.at) / 0.24; Object.assign(s, { x: stop.x, z: stop.z, shade: stop.shade, size: 0.92 * spring(k / 0.3) * (1 - smooth((k - 0.75) / 0.25)), y: 0.05 * Math.sin(k * Math.PI) }); return; }
      const ring = t > STROKE ? Math.exp(-(t - STROKE) * 5.5) : 0;
      s.seen = t > STROKE; s.size = 0.8 + 0.2 * spring(part(t, STROKE, STROKE + 0.22)); s.x = 0.05 * Math.sin(t * 92) * ring; s.turn = 0.16 * Math.sin(t * 74) * ring; s.y = 0.16 * Math.sin(Math.PI * part(t, STROKE, STROKE + 0.3)); s.shade = t < STROKE + 0.05 ? 0xfff6d8 : null;
    },
    stage(s, { tall, quake }) {
      const wide = 0.88, flat = (a: number, r: number, y = 0.05): Point => [Math.sin(a) * r, y, -Math.cos(a) * r * 0.92], end = 2.05;
      const shown = (t: number) => spring(t / 0.34) * (1 - smooth((t - 1.72) / 0.32));
      s.dusk(1, 0, 2.05);
      s.lamp(0xffd890, 10, 0.1, 2.05, [0, 1.1, 0.5]);
      pool(s, 0x5a8cff, 1.6, 0, 2.05);
      s.many("hoop", 0xd89038, 3, 0, end, (node, i, _, t) => { const r = [2.24, 1.98, 0.62][i] * shown(t) * wide; node.position.set(0, 0.05, 0); node.rotation.set(0, t * (i % 2 ? 0.4 : -0.4), 0); node.scale.set(Math.max(0.001, r), 0.9, Math.max(0.001, r * 0.92)); }, 0.35);
      // twelve hours, lit once the hand has run over them
      range(12).forEach((i) => s.put("bar", i % 3 ? 0x8cc8ff : GOLD, 0.02 + i * 0.012, end, ({ node, material }, _, t) => { const a = (i / 12) * TAU, over = wound(t) * 12 >= (12 - i) % 12 || t > STROKE, out = t > STROKE ? 0.12 * Math.exp(-(t - STROKE) * 6) : 0; node.position.set(...flat(a, (0.86 + out) * wide * shown(t))); node.rotation.set(-Math.PI / 2, 0, -a); node.scale.set((i % 3 ? 0.18 : 0.36) * shown(t) + 0.001, (i % 3 ? 0.13 : 0.2) * shown(t) + 0.001, 0.3); material.data.reveal = [-1, 2, over ? 1.3 : 0.1, 1]; }));
      const hand = (length: number, broad: number, y: number, angle: (t: number) => number) => s.put("clockhand", 0xffffff, 0.1, end, (prop, k, t) => { const a = angle(t), size = shown(t - 0.08) * length + 0.001; prop.node.position.set(0, y, 0); prop.node.rotation.set(-Math.PI / 2, 0, -a); prop.node.scale.set(size * broad, size, 1); leave(prop, k, 0.85, 0.15); }, 0.15);
      hand(0.78, 1.0, 0.075, (t) => -TAU * wound(t) + 0.04 * Math.sin(t * 60) * Math.exp(-Math.max(0, t - STROKE) * 6) * Number(t > STROKE)); hand(0.50, 1.4, 0.065, (t) => (TAU / 4) * (1 - fast(part(t, 0.3, STROKE))) );
      STOPS.forEach(({ at, x, z, shade }, i) => {
        column(s, shade, 0.30, tall * 1.5, at - 0.02, at + 0.34, [x, 0.03, z], 0.9); ring(s, shade, 0.7, at, at + 0.4, [x, 0.05, z]);
        // he goes, and what's left of him runs to the next place
        const next: Point = i < 2 ? [STOPS[i + 1].x, tall * 0.4, STOPS[i + 1].z] : [0, tall * 0.4, 0], till = i < 2 ? STOPS[i + 1].at : STROKE;
        s.many("star", shade, 10, at + 0.18, till + 0.04, (node, n, k) => { const way = smooth((k - n * 0.03) / 0.7), a = n * 2.4, [px, py, pz] = between([x, tall * 0.4, z], next, way), r = 0.24 * Math.sin((1 - way) * Math.PI / 2); node.position.set(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.9, pz + 0.1); node.rotation.set(LEAN, 0, k * 4 + n); node.scale = Math.max(0.001, 0.15 * swell(k, 0.15, 0.75)); }, 1);
        s.cue(at, () => quake(0.12));
      });
      // sand runs up while time does
      wind(s, "star", 0xffd88a, 16, 0.15, STROKE, { radius: 0.75, high: 1.1, size: 0.07, turns: -0.8, glow: 1 });
      s.cue(STROKE, () => quake(0.75));
      rays(s, 0xfff4d0, 12, 1.0, STROKE, STROKE + 0.42, [0, tall * 0.62, -0.06], 6);
      ring(s, 0xfff0c0, 2.4, STROKE, 1.95); shock(s, 0xffd070, 1.25, STROKE, STROKE + 0.5, undefined, 0.26);
      // his bells
      for (const side of [-1, 1]) { range(3).forEach((n) => s.many("chevron", GOLD, 1, STROKE + 0.06 + n * 0.12, STROKE + 0.36 + n * 0.12, (node, _, k) => { const r = 0.26 + 0.26 * k; node.position.set(...facing([0, tall * 0.95, 0.05], side * r, 0.10 + r * 0.5)); node.rotation.set(LEAN, 0, -side * 1.05); node.scale = Math.max(0.001, 0.2 * (0.6 + k) * (1 - smooth((k - 0.5) / 0.5))); }, 1)); }
      rain(s, "star", 0xffd88a, 14, STROKE, 2.1, { radius: 0.8, high: 1.1, size: 0.07, glow: 1 });
    },
  },

  // paper cranes from every side fold into one white shape. Two cuts, a breath, and the paper falls from her
  "vitrix-kunoichi": {
    seconds: 2.4, sound: "enterTsurumi",
    stance(t, s, { near }) {
      const off = t > 1.46 ? Math.exp(-(t - 1.46) * 5) : 0;
      s.seen = t > 0.84; s.shade = t < 1.46 ? 0xeaf6ff : null; s.size = t < 1.46 ? 0.55 + 0.45 * spring(part(t, 0.84, 1.12)) : 1 + 0.07 * off; s.turn = -TAU * 0.5 * (1 - fast(part(t, 0.84, 1.14))); s.y = 0.16 * low(near, 0.2) * swell(part(t, 0.9, 1.75), 0.3, 0.5); s.lean = -0.12 * off;
    },
    stage(s, { near, tall, quake }) {
      const cuts = [1.18, 1.29], open = 1.46, heart: Point = [0, tall * 0.62 + 0.12, 0.10];
      s.dusk(1.1, 0, 2.3);
      s.lamp(0xb8e8ff, 11, 0.1, 1.5, [0, 1.3, 0.5]); s.lamp(0xe8f4ff, 12, open - 0.1, 2.4, [0, 1.3, 0.7]);
      pool(s, 0x6ca8ff, 1.6, 0.1, 2.3);
      // they fly in one curve each, wings beating, and fold up where they arrive
      s.many("crane", 0xffffff, 26, 0, 1.12, (node, i, _, t) => {
        const from = 0.01 + (i % 13) * 0.022, to = 0.74 + 0.30 * chance(i, 3), k = part(t, from, to), way = k * k * (1.7 - 0.7 * k), a = (i / 26) * TAU + 1.5 * (1 - way), r = 1.6 * (1 - way);
        const goal: Point = [(chance(i, 5) - 0.5) * 0.34, 0.1 + tall * 0.95 * chance(i, 6), 0.02], flat: Point = [Math.cos(a) * r * 1.15, 0.12 + 1.0 * chance(i, 2) + 0.35 * Math.sin(k * Math.PI), Math.sin(a) * r * 0.75], [x, y, z] = between(flat, goal, smooth((k - 0.35) / 0.65)), beat = Math.sin(t * 24 + i);
        node.visible = k > 0 && k < 1; node.position.set(x, y, z); node.rotation.set(0.35, Math.atan2(-Math.cos(a) + Math.sin(a) * 0.9, -Math.sin(a) - Math.cos(a) * 0.9), beat * 0.12);
        const size = (0.24 + 0.12 * chance(i, 7)) * smooth(k / 0.12) * (1 - 0.55 * smooth((k - 0.78) / 0.22)); node.scale.set(size, size * (0.5 + 0.9 * beat), size);
      }, 0.45);
      // it's still folding itself
      s.many("shard", SNOW, 14, 0.72, 1.2, (node, i, k) => { const a = i * 2.4, r = 0.55 * (1 - fast(k)); node.position.set(...facing([0, 0.1 + tall * chance(i, 2), 0.05], Math.cos(a) * r, Math.sin(a) * r)); node.rotation.set(LEAN, k * 6, a + Math.PI / 2); node.scale = Math.max(0.001, 0.2 * swell(k, 0.2, 0.5)); }, 0.8);
      ring(s, 0xd8f0ff, 1.3, 1.0, 1.4);
      // the cuts: a stroke, and the line it leaves
      cuts.forEach((at, i) => { const side = i ? -1 : 1, far = 1.15; s.put("spike", i ? 0xff8a7a : 0xb8f0ff, at, open + 0.3, ({ node }, _, t) => { const out = fast((t - at) / 0.09), a = side * -0.9; node.position.set(...facing(heart, Math.sin(-a) * far * (out - 1), Math.cos(a) * far * (out - 1))); node.rotation.set(LEAN, 0, a); node.scale.set(0.42 * (1 - smooth((t - open) / 0.3)) + 0.001, far * 1.9 * out + 0.001, 0.2); }, 1.4); s.cue(at, () => quake(0.2)); });
      s.cue(open, () => quake(0.7));
      rays(s, 0xffffff, 9, 0.7, open, open + 0.3, heart, 11); ring(s, SNOW, 2.4, open, 2.15); ring(s, BLUE, 1.6, open + 0.08, 2.2);
      s.many("plane", 0xffffff, 18, open, 2.35, (node, i, k, t) => { const a = (i / 18) * TAU, r = 0.12 + 1.15 * fast(k) * (0.6 + 0.4 * chance(i, 1)); node.position.set(Math.cos(a) * r, Math.max(0.05, 0.1 + tall * chance(i, 2) + 0.75 * k - 1.5 * k * k), Math.sin(a) * r * 0.75); node.rotation.set(t * 5 + i, t * 3, i); node.scale = Math.max(0.001, 0.17 * (1 - smooth((k - 0.5) / 0.5))); }, 0.35);
      // four cranes are left, and fly away
      s.many("crane", 0xffffff, 4, open + 0.02, 2.38, (node, i, k, t) => { const side = i % 2 ? 1 : -1, beat = Math.sin(t * 22 + i); node.position.set(side * (0.2 + (1.2 + 0.35 * i) * k), tall * 0.8 + (1.0 + 0.25 * i) * k, -0.1 - 0.7 * k); node.rotation.set(-0.2, side * 2.2, 0); const size = 0.42 * smooth(k / 0.1) * (1 - smooth((k - 0.7) / 0.3)); node.scale.set(size + 0.001, size * (0.5 + 0.9 * beat), size + 0.001); }, 0.45);
      // and feathers come down around her, from as high as she is
      s.many("leaf", 0xe6f4ff, 20, open, 2.4, (node, i, k, t) => { const a = i * 2.4, r = 0.28 + 0.75 * Math.sqrt(chance(i, 1)), fall = (t - open) * (0.55 + 0.3 * chance(i, 3)), y = 0.05 + (0.25 + tall * 1.35 * chance(i, 2)) * low(near, 0.8) + 0.18 * fast(k * 3) - fall, sway = Math.sin(t * 4.5 + i * 2), down = y < 0.05; node.position.set(Math.cos(a) * r + (down ? 0 : 0.06 * sway), Math.max(0.05, y), Math.sin(a) * r * 0.7); node.rotation.set(down ? -1.5 : LEAN, down ? 0 : 0.5 * sway, i + 0.5 * sway); const size = (0.20 + 0.10 * chance(i, 5)) * spring(k / 0.12) * (1 - smooth((k - 0.82) / 0.18)) + 0.001; node.scale.set(size * 0.55, size, size * 0.6); }, 0.6);
    },
  },

  // something digs its way here under the table. A moon rises out of the ground, shakes, cracks, and it wasn't empty
  "vitrix-moonworm": {
    seconds: 3, sound: "enterMoonworm",
    stance(t, s, { near, tall }) {
      const burst = 1.72, up = part(t, burst, 2.32), roar = swell(part(t, 2.2, 2.9), 0.3, 0.55);
      s.seen = t > burst; s.y = -(tall * 0.55) * (1 - spring(up)) + 0.16 * low(near, 0.3) * Math.sin(Math.PI * part(t, burst + 0.1, 2.3)); s.turn = -TAU * (1 - fast(up)); s.size = 0.55 + 0.45 * spring(up);
      s.lean = 0.20 * roar - 0.14 * Math.sin(Math.PI * part(t, 1.9, 2.3)); s.x = 0.022 * Math.sin(t * 46) * roar;
    },
    stage(s, { near, tall, quake }) {
      const here = 0.80, burst = 1.72, from: Point = [-1.9, 0, 0.35 * near], size = 1.0;
      const tunnel = (k: number): Point => [from[0] * (1 - k), 0, from[2] * (1 - k) + 0.26 * Math.sin(k * Math.PI * 2) * (1 - k)];
      s.dusk(1.05, 0, 2.85);
      s.lamp(0x7ce4ff, 12, 1.0, 2.9, [0, 1.1, 0.5]);
      // its way here: the ground bulges and falls again behind it
      s.many("boulder", 0x8a94bc, 26, 0.02, 1.5, (node, i, _, t) => {
        const k = i / 25, at = 0.04 + k * (here - 0.08), high = spring((t - at) / 0.16) * (1 - smooth((t - at - 0.24) / 0.42)), [x, , z] = tunnel(k), side = i % 2 ? 1 : -1;
        node.visible = t > at; node.position.set(x, 0.10 * high - 0.05, z + side * 0.09); node.rotation.set(i, i * 2, side * 0.4); node.scale = Math.max(0.001, (0.20 + 0.10 * chance(i, 2)) * high);
      }, 0.05);
      for (const at of [0.2, 0.42, 0.62]) { s.cue(at, () => quake(0.18)); }
      pool(s, 0x4cb4f0, 1.5, here, 2.9);
      // the moon, that trembles more and more
      s.put("moon", 0xffffff, here, burst, ({ node, material }, _, t) => { const rise = spring((t - here) / 0.42), rage = part(t, 1.12, burst) ** 2; node.position.set(0.045 * rage * Math.sin(t * 71), size * (-0.5 + 0.98 * rise) * low(near, 0.8), 0.03 * rage * Math.cos(t * 63)); node.rotation.set(0.2, 0.7 * (t - here), 0.05 * rage * Math.sin(t * 58)); node.scale = size * (1 + 0.10 * rage); material.data.hue = [0.80, 0.86, 1.02, 1]; });
      ring(s, 0xc8d4ff, 1.5, here, here + 0.5); s.cue(here, () => quake(0.4));
      // light through its cracks, one after the other
      [[1.14, -0.5, 0.35], [1.30, 0.55, 0.15], [1.42, -0.1, -0.5], [1.52, 0.25, 0.65], [1.60, -0.65, -0.2]].forEach(([at, x, y], i) => {
        const middle: Point = facing([0, size * 0.48 * low(near, 0.8), 0.05], 0, 0), edge = facing(middle, x * size * 0.58, y * size * 0.58), knee = facing(middle, x * size * 0.28 + 0.06 * (i % 2 ? 1 : -1), y * size * 0.26);
        for (const [a, b] of [[facing(middle, x * 0.06, y * 0.06), knee], [knee, edge]] as [Point, Point][]) { const lift = (p: Point): Point => facing([p[0] - 0.10, p[1] + 0.30, p[2] + 0.36], 0, near > 0 ? 0.06 : -0.10); tracer(s, 0x9cf0ff, lift(a), lift(b), at, burst + 0.05, 0.75, 0.9); }
        s.cue(at, () => quake(0.14 + i * 0.05));
      });
      // it bursts
      const heart: Point = [0, size * 0.5 * low(near, 0.8), 0];
      s.cue(burst, () => quake(1));
      rays(s, 0xd8f8ff, 12, 1.05, burst, burst + 0.36, heart, 9);
      shock(s, 0x7ce4ff, 1.5, burst, burst + 0.6, undefined, 0.34); ring(s, SNOW, 2.5, burst, 2.5); ring(s, ICE, 1.6, burst + 0.12, 2.6);
      scatter(s, "boulder", 0xb4bcdc, 20, burst, 2.95, heart, { size: 0.30, speed: 1.75, up: 2.3, seed: 4 });
      scatter(s, "boulder", 0x6c78a8, 14, burst + 0.02, 2.9, heart, { size: 0.17, speed: 2.3, up: 2.8, seed: 8 });
      flurry(s, 14, burst, 2.9, 0.3, { size: 0.10, speed: 1.3, up: 1.4, seed: 5 });
      column(s, 0x5cc8ff, 0.42, tall * 1.7, burst, 2.35, undefined, 0.6);
      swirl(s, 0xbdf2ff, burst + 0.04, 2.55, { radius: 0.62, high: tall * 1.1, spinning: -7 });
      // and it roars: rings from its mouth
      for (const at of [2.28, 2.42, 2.56]) { ring(s, 0x9ce8ff, 1.5, at, at + 0.4, [0, tall * 0.55, 0.25]); }
      s.cue(2.28, () => quake(0.35));
    },
  },

  // a snowball rolls in, larger with every turn, bursts against nothing at all, and he shakes himself
  "vitrix-mofu": {
    seconds: 2.3, sound: "enterKoyuki",
    stance(t, s) {
      const shake = swell(part(t, 1.2, 1.66), 0.25, 0.6);
      s.seen = t > 1.04; s.shade = t < 1.4 ? 0xf0f8ff : null; s.size = (0.82 + 0.18 * spring(part(t, 1.04, 1.24))) * (1 + 0.45 * (1 - smooth(part(t, 1.72, 2.26)))); s.y = 0.18 * Math.sin(Math.PI * part(t, 1.04, 1.24)) + 0.12 * Math.sin(Math.PI * part(t, 1.7, 1.94)); s.turn = 0.75 * Math.sin((t - 1.2) * 34) * shake; s.lean = 0.12 * shake; s.x = 0.03 * Math.sin((t - 1.2) * 34) * shake;
    },
    stage(s, { near, tall, quake }) {
      const burst = 1.04;
      s.dusk(0.95, 0, 2.2);
      s.lamp(0xb8ecff, 11, 0.1, 2.25, [0, 1.1, 0.5]);
      range(9).forEach((i) => s.put("moon", 0xffffff, 0.03, burst, ({ node, material }, _, t) => {
        const { x, z, size, turn } = roll(t), stop = part(t, 0.98, burst), press = 1 - 0.18 * stop, a = i * 2.4, up = (i / 4.5 - 1) * 0.9, out = i ? 0.29 : 0, flatr = Math.sqrt(1 - up * up), y0 = i ? up * out : 0, x0 = i ? Math.cos(a) * flatr * out : 0, z0 = i ? Math.sin(a) * flatr * out : 0, c = Math.cos(-turn), d = Math.sin(-turn);
        node.position.set(x + (x0 * c - y0 * d) * size * press, 0.02 + size * 0.5 + (x0 * d + y0 * c) * size, z + z0 * size); node.rotation.set(0, 0, -turn + i); node.scale = Math.max(0.001, size * (i ? 0.78 : 1.45) * smooth(t / 0.1)); material.data.hue = WHITE;
      }, 0.25));
      s.many("star", SNOW, 26, 0.08, 1.5, (node, i, _, t) => { const born = 0.1 + (i / 26) * 0.88, age = t - born, { x, z, size } = roll(born); node.position.set(x - 0.05 - age * 0.3 * chance(i, 1), Math.max(0.04, 0.05 + age * 1.1 * chance(i, 2) - age * age * 1.6), z + (chance(i, 3) - 0.5) * size); node.rotation.set(LEAN, 0, i + age * 3); node.scale = age < 0 ? 0.001 : Math.max(0.001, 0.15 * (1 - smooth(age / 0.5))); }, 1);
      s.many("disc", 0x9cc4f0, 18, 0.1, 1.95, (node, i, _, t) => { const born = 0.1 + (i / 18) * 0.86, { x, z, size } = roll(born); node.position.set(x, 0.037 + i * 0.0005, z); node.rotation.set(-Math.PI / 2, 0, i); node.scale = t < born ? 0.001 : Math.max(0.001, size * 0.24 * (1 - smooth((t - 1.2) / 0.5))); }, 0.1);
      s.cue(burst, () => quake(0.9));
      rays(s, 0xffffff, 8, 0.7, burst, burst + 0.3, [0, 0.35, 0.1], 5); ring(s, SNOW, 2.3, burst, 1.75); shock(s, 0xd0f0ff, 1.2, burst, burst + 0.55, undefined, 0.34);
      flurry(s, 15, burst, 1.9, 0.35, { size: 0.25, speed: 2.3, up: 1.7, seed: 3 });
      scatter(s, "star", SNOW, 14, burst, 1.8, [0, 0.4, 0], { size: 0.14, speed: 2.0, up: 1.5, glow: 1, seed: 8 });
      // with each turn he throws some off
      range(4).forEach((i) => flurry(s, 6, 1.24 + i * 0.09, 1.84 + i * 0.09, tall * 0.6, { size: 0.15, speed: 1.8, up: 0.9, seed: 20 + i }));
      seal(s, "seal-vitrix", 0x3a78d0, 0.62, burst + 0.02, 2.2, [0, 0.042, 0], 0.4);
      range(6).forEach((i) => { const a = (i / 6) * TAU + 0.52; flake(s, i % 2 ? 0xe4f6ff : 0x9ce4ff, 1.4 + i * 0.05, 2.29, [Math.sin(a) * 1.18, (0.42 + 0.5 * chance(i, 2) + (Math.cos(a) < 0 ? 0.2 : 0)) * low(near, 0.6), Math.cos(a) * 0.62 + (near > 0 ? -0.14 : 0.25)], 0.22 + 0.10 * chance(i, 4), i % 2 ? 1.1 : -1.1); });
      grow(s, "spike", 0xa8ecff, 9, burst + 0.02, 2.0, { radius: 0.52, size: 0.26, lean: 0.8, glow: 0.7, seed: 5 });
      rain(s, "star", SNOW, 14, 1.35, 2.3, { radius: 1.0, high: 1.3, size: 0.06, sway: 0.06, glow: 1 });
    },
  },
} satisfies Record<string, Entrance>;
