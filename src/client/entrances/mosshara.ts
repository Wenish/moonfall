/** How the rares and super rares of Mosshara from the first seven centuries come to the table. The rules for them are in `VFX_ART_GUIDE.md` under "Entrances". */
import type { Mesh3D } from "@pixi/3d";
import { HUES, chance, column, facing, grow, pool, rain, rays, ring, scatter, shock, swirl, wind } from "../spellBlocks.js";
import type { Point, ShapeId } from "../spellShapes.js";
import { LEAN, clamp, fast, hueOf, smooth, spring, swell, type Show } from "../spellStage.js";
import { GOLD, PALE, TAU, between, leave, mix, part, plate, range, type Entrance } from "./craft.js";

const { main: GREEN, light: LIME, pale: MIST } = HUES.mosshara, BARK = 0x9a6438, STONE = 0x6a6088, PINK = 0xff9ecb;
/** How high something may go: on the far side of the table there is less room above it. */
const room = (near: number, here: number, there: number) => (near > 0 ? here : there);
/** A push that dies away after `at`. */
const kick = (t: number, at: number, soft = 6) => (t > at ? Math.exp(-(t - at) * soft) : 0);
/** The turn from standing straight up to pointing along `d`. */
const along = ([x, y, z]: Point) => { const long = Math.hypot(x, y, z) || 1, w = 1 + y / long, n = Math.hypot(z / long, x / long, w) || 1; return { x: z / long / n, y: 0, z: -x / long / n, w: w / n }; };
/** Lays a thin bar from one place to another. */
function span(node: Mesh3D, a: Point, b: Point, thick: number) {
  const d: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  node.position.set(...between(a, b, 0.5));
  node.quaternion = along(d);
  node.scale.set(thick, Math.max(0.001, Math.hypot(...d)), thick);
}
/** Fir trees, three tiers each. They shoot up at their own time and sink back at `to`. */
function firs(s: Show, color: number, trees: { at: Point; size: number; from: number }[], to: number) {
  const first = Math.min(...trees.map(({ from }) => from));
  const stand = (n: number, t: number) => { const { from, size } = trees[n], k = part(t, from, from + 0.3); return { up: size * spring(k) * (1 - smooth(part(t, to - 0.32, to - 0.04))), sway: 0.16 * Math.sin((t - from) * 15) * Math.exp(-Math.max(0, t - from) * 4.5) }; };
  s.many("drop", color, trees.length * 3, first, to, (node, i, _, t) => {
    const n = Math.floor(i / 3), tier = i % 3, { at } = trees[n], { up, sway } = stand(n, t), high = up * (0.30 + tier * 0.23);
    node.visible &&= up > 0.01;
    node.position.set(at[0] - sway * high, at[1] + high, at[2]); node.rotation.set(-0.12, n * 1.3 + tier, sway); node.scale.set(up * (0.98 - tier * 0.25), Math.max(0.001, up * (0.62 - tier * 0.08)), up * (0.98 - tier * 0.25));
  }, 0.12);
}
/** Birds, no more than two strokes each, fly up and away from `at`. */
function birds(s: Show, color: number, count: number, from: number, to: number, at: Point, rise: number) {
  s.many("chevron", color, count, from, to, (node, i, k, t) => {
    const late = chance(i, 4) * 0.2, way = clamp((k - late) / 0.8), a = (i / count) * TAU, wide = 0.25 + 0.75 * way;
    node.position.set(...facing(at, Math.sin(a) * 0.42 * wide + way * way * (2.1 - rise), 0.1 * Math.cos(a) + way * rise * (1 + 0.5 * chance(i, 2))));
    node.rotation.set(LEAN, 0, -0.35 + 0.25 * Math.sin(t * 6 + i));
    node.scale.set(0.19 * swell(way, 0.12, 0.7) + 0.001, (0.06 + 0.13 * Math.sin(t * 26 + i * 2)) * swell(way, 0.12, 0.7) + 0.001, 0.1);
  }, 0.8);
}

export const MOSSHARA = {
  // the table heaves twice, slabs of it stand up around him, and as he straightens his back a whole crown of birds takes off
  "mosshara-m6": {
    seconds: 2.0, sound: "enterTitan",
    stance(t, s, { tall }) {
      const up = 0.42 * spring(part(t, 0.26, 0.56)) + 0.58 * spring(part(t, 0.84, 1.16)), sag = 0.05 * swell(part(t, 0.56, 0.86), 0.4, 0.6);
      s.seen = t > 0.24; s.y = -(tall + 0.18) * (1 - up) - sag; s.lean = 0.22 * (1 - smooth(part(t, 0.84, 1.1))) - 0.14 * kick(t, 1.06, 5) * smooth(part(t, 1.06, 1.12)); s.turn = 0.35 * (1 - up) * Math.cos(t * 5);
      s.x = 0.014 * Math.sin(t * 85) * (swell(part(t, 0.24, 0.6), 0.2, 0.6) + swell(part(t, 0.82, 1.2), 0.2, 0.6)); s.size = 1 + 0.05 * kick(t, 1.12, 5) * part(t, 1.12, 1.18);
      const end = 1 - smooth(part(t, 1.7, 1.95)); s.lean *= end; s.x *= end;
    },
    stage(s, { near, tall, quake }) {
      const heave = [0.26, 0.84], top: Point = [0, tall * 1.0, 0];
      s.dusk(0.85, 0, 1.9); s.lamp(0xc8ff8a, 6, 0.1, 1.95, [0, 1.1, 0.4]);
      // what's under the table shines through
      plate(s, "shatter", 0xb8ff5c, 0x3a5a1c, 0.02, 1.95, [0, 0.042, 0], (t) => ({ size: 2.6, open: 0.30 * smooth(t / 0.25) + 0.26 * smooth((t - 0.8) / 0.25), hot: 5, alpha: 0.9 * (1 - smooth((t - 1.45) / 0.45)) }), true);
      // slabs, an inner and an outer circle, one for each heave
      heave.forEach((at, n) => s.many("block", n ? 0x544a74 : STONE, n ? 11 : 8, at - 0.06, 1.98, (node, i, _, t) => {
        const count = n ? 11 : 8, a = ((i + 0.5 * chance(i, 3 + n)) / count) * TAU, up = spring(part(t, at - 0.06, at + 0.24)) * (1 - smooth(part(t, 1.5 + 0.1 * chance(i, 8), 1.92))), r = n ? 0.70 + 0.1 * chance(i, 9) : 0.42, tilt = (0.5 + 0.6 * chance(i, 5)) * up, wide = (n ? 0.27 : 0.22) * (0.8 + 0.6 * chance(i, 6));
        node.position.set(Math.sin(a) * r, 0.09 * up * (1 + n * 0.4) - 0.09, Math.cos(a) * r * 0.9); node.rotation.set(-tilt * Math.cos(a), a * 0.3, tilt * Math.sin(a)); node.scale.set(wide, 0.17 + 0.1 * chance(i, 7), wide * 0.8);
      }));
      grow(s, "thorn", BARK, 7, 0.4, 1.95, { radius: 0.42, size: 0.5, lean: 0.55, thin: 0.75, seed: 2 }); grow(s, "thorn", 0x7a4a2c, 9, 0.88, 1.98, { radius: 0.62, size: 0.62, lean: 0.8, thin: 0.8, seed: 6 });
      heave.forEach((at, n) => {
        s.cue(at, () => quake(n ? 1 : 0.55));
        shock(s, n ? 0xd8ff8a : 0xb09a70, n ? 1.4 : 0.8, at, at + 0.5, undefined, n ? 0.3 : 0.2);
        scatter(s, "block", STONE, n ? 12 : 7, at, at + 0.95, [0, 0.12, 0], { size: 0.12, speed: 1.2 + n * 0.5, up: 1.6 + n * 0.5, seed: n });
      });
      ring(s, LIME, 2.4, 0.86, 1.6);
      // his crown
      scatter(s, "leaf", 0x9cf05c, 18, 1.08, 2.0, top, { size: 0.15, speed: 1.7, up: 1.9, seed: 4, glow: 0.35 }); scatter(s, "leaf", 0x54c050, 12, 1.08, 2.0, top, { size: 0.17, speed: 1.3, up: 2.3, seed: 9, glow: 0.2 });
      birds(s, 0xfff0b0, 9, 1.06, 2.0, top, room(near, 1, 0.12));
    },
  },

  // three heavy steps, and with each the forest behind him is a row deeper and a head taller
  "mosshara-bear": {
    seconds: 1.9, sound: "enterBear",
    stance(t, s) {
      const steps = [0.12, 0.44, 0.76], x = [1.02, 0.68, 0.34, 0], n = steps.filter((at) => t >= at).length, k = n ? part(t, steps[n - 1], steps[n - 1] + 0.26) : 0, now = n ? mix(x[n - 1], x[n], smooth(k)) : x[0];
      const land = steps.reduce((v, at) => v + kick(t, at + 0.26, 11), 0), roar = swell(part(t, 1.1, 1.62), 0.3, 0.55);
      s.seen = t > 0.04; s.x = now; s.z = 0.16 * (now / 1.02); s.y = 0.15 * Math.sin(k * Math.PI) * Number(n > 0); s.lean = (n % 2 ? 0.1 : 0.14) * Math.sin(k * Math.PI) + 0.07 * land * (1 - part(t, 1.6, 1.8)) - 0.26 * roar;
      s.turn = -0.75 * smooth(now / 0.5); s.size = (t < 0.2 ? 0.7 + 0.3 * smooth(part(t, 0.04, 0.2)) : 1) * (1 - 0.05 * land * (1 - part(t, 1.6, 1.8)) + 0.09 * roar);
    },
    stage(s, { tall, quake }) {
      const lands = [0.38, 0.70, 1.02], feet = [0.68, 0.34, 0];
      s.dusk(0.9, 0, 1.85); s.lamp(0xa8ffc0, 7, 0.2, 1.85, [0, 1.2, 0.5]);
      // behind it all stands a pale moon
      plate(s, "sun", 0xe0fff0, 0x8fd8c0, 0.9, 1.88, facing([0, 0.95, -0.75], 0.2, 0.42), (t) => ({ size: 1.45 * spring((t - 0.9) / 0.35), open: 0.8, alpha: 0.75 * (1 - smooth((t - 1.5) / 0.36)) }));
      lands.forEach((at, n) => {
        const count = 5 + n * 2, r = 0.6 + n * 0.23, force = 0.4 + n * 0.3;
        firs(s, [0x4cc06a, 0x2f9a62, 0x1f7a5c][n], range(count).map((i) => { const a = Math.PI * (0.06 + (0.88 * i) / (count - 1)); return { at: [-Math.cos(a) * r * 1.12, 0, -Math.sin(a) * r * 0.62 + 0.06] as Point, size: (0.44 + n * 0.18) * (0.85 + 0.3 * chance(i, n)), from: at + 0.03 * Math.abs(i - (count - 1) / 2) }; }), 1.88);
        s.cue(at, () => quake(force));
        const foot: Point = [feet[n], 0.035, 0.16 * (feet[n] / 1.02) + 0.05];
        shock(s, 0xa8ffb0, 0.5 + n * 0.45, at, at + 0.45, foot, 0.14 + n * 0.08); ring(s, n === 2 ? MIST : LIME, 1.0 + n * 0.7, at, at + 0.6, foot);
        scatter(s, "block", BARK, 5 + n * 2, at, at + 0.6, foot, { size: 0.08, speed: 0.9 + n * 0.3, up: 1.1, seed: n });
        // a paw as large as a shield stays where he stepped
        if (n < 2) { s.many("disc", 0xb4ff7a, 5, at, 1.8, (node, i, k) => { const a = -0.9 + (i - 1) * 0.6, big = i === 0, wide = (big ? 0.075 : 0.032) * spring(k / 0.12) * (1 - smooth((k - 0.6) / 0.4)); node.position.set(foot[0] + (big ? 0 : -0.115 * Math.cos(a)), 0.04, foot[2] + 0.12 + (big ? 0 : 0.13 * Math.sin(a))); node.rotation.set(-Math.PI / 2, 0, 0); node.scale = Math.max(0.001, wide); }, 1); }
      });
      rays(s, 0xe8ffe0, 12, 0.8, 1.14, 1.55, facing([0, tall * 0.8, -0.12], 0, 0), 4);
      scatter(s, "leaf", 0x3cb878, 14, 1.12, 1.9, [0, tall * 1.1, -0.3], { size: 0.11, speed: 1.1, up: 1.2, seed: 3 });
      wind(s, "star", 0xd8ff9a, 12, 1.0, 1.9, { radius: 0.9, high: 1.0, size: 0.09, turns: 0.4, glow: 1 });
    },
  },

  // a fairy ring pops up mushroom by mushroom, she turns up through its middle, and it bows as her crown comes down
  "mosshara-queen": {
    seconds: 2.1, sound: "enterQueen",
    stance(t, s, { tall }) {
      const up = smooth(part(t, 0.55, 1.1)), hit = kick(t, 1.42, 9);
      s.seen = t > 0.54; s.y = -(tall + 0.2) * (1 - up) + 0.09 * swell(part(t, 0.95, 1.42), 0.45, 0.5); s.turn = -TAU * 2 * (1 - fast(part(t, 0.55, 1.42))); s.lean = 0.12 * hit * part(t, 1.42, 1.47) * (1 - part(t, 1.7, 1.9)); s.size = 1 - 0.05 * hit * (1 - part(t, 1.7, 1.9));
    },
    stage(s, { tall, quake }) {
      const count = 11, pops = range(count).map((i) => 0.04 + i * 0.048), crowned = 1.42, seat = (i: number): Point => { const a = (i / count) * TAU + 0.3; return [Math.sin(a) * 0.7, 0, Math.cos(a) * 0.62]; };
      s.dusk(0.9, 0, 2.05); s.lamp(0xffb0c8, 7, 0.2, 2.05, [0, 1.1, 0.5]);
      s.put("seal-mosshara", 0xff7ab0, 0.3, 2.05, ({ node, material }, k) => { node.position.set(0, 0.036, 0); node.rotation.set(-Math.PI / 2, 0, -k * 2.2); node.scale.set(0.58, 0.52, 1); material.data.reveal = [smooth((k - 0.72) / 0.28) * 1.1 - 0.06, smooth(k / 0.4) * 1.12 - 0.02, 1, 1]; }, 1);
      s.many("mushroom", 0xffffff, count, 0, 2.08, (node, i, _, t) => {
        const from = pops[i], [x, , z] = seat(i), size = [0.40, 0.24, 0.31, 0.21][i % 4] * spring(part(t, from, from + 0.2)) * (1 - smooth(part(t, 1.74 + chance(i, 5) * 0.1, 2.04))), bow = 0.55 * swell(part(t, crowned, 1.86), 0.25, 0.6), sway = 0.16 * Math.sin((t - from) * 9 + i) * part(t, from, from + 0.3), away = Math.atan2(x, z);
        node.visible = t > from; node.position.set(x, size * 0.5, z); node.rotation.set(-bow * Math.cos(away), 0, bow * Math.sin(away) + sway * (1 - part(t, crowned, crowned + 0.1))); node.scale.set(size * (1 + 0.5 * kick(t, from, 9)), size, size * (1 + 0.5 * kick(t, from, 9)));
      }, 0.15);
      pops.forEach((from, i) => ring(s, i % 2 ? 0x8cf8e0 : 0xffa0c0, 0.42, from, from + 0.35, [seat(i)[0], 0.045, seat(i)[2]]));
      // spores rise from under each cap
      s.many("drop", 0x8cffe8, 30, 0.3, 2.05, (node, i, _, t) => { const [x, , z] = seat(i % count), way = clamp((t - 0.3 - chance(i, 1) * 0.75) / 0.95), a = way * 1.7; node.position.set((x * Math.cos(a) - z * Math.sin(a)) * (1 - 0.3 * way), 0.25 + way * 1.1, (x * Math.sin(a) + z * Math.cos(a)) * (1 - 0.3 * way)); node.rotation.set(LEAN * 0.5, t * 2, 0.4 * Math.sin(t * 5 + i)); node.scale = Math.max(0.001, 0.055 * (0.6 + 0.8 * chance(i, 2)) * swell(way, 0.15, 0.6)); }, 1);
      swirl(s, 0xff9ac8, 0.55, 1.35, { radius: 0.42, high: tall * 1.15, spinning: 8 }); swirl(s, 0x8cf8e0, 0.65, 1.4, { radius: 0.5, high: tall * 0.9, turn: 2.6, spinning: 8 });
      // the crown
      const high = (t: number) => tall * 1.42 + 1.1 * (1 - smooth(part(t, 0.95, crowned)) ** 1.6) + 0.02 * Math.sin(t * 7);
      const crown = (t: number) => 0.21 * smooth(part(t, 0.92, 1.1)) * (1 + 0.35 * kick(t, crowned, 8)) * (1 + 0.6 * smooth(part(t, 1.72, 2.0)));
      s.many("spike", 0xffd86a, 9, 0.92, 2.02, (node, i, _, t) => { const a = (i / 9) * TAU + t * 1.6, r = crown(t), gone = 1 - smooth(part(t, 1.72, 2.0)), tallest = i % 3 ? 0.24 : 0.36; node.position.set(Math.sin(a) * r, high(t) + 0.07 * gone, Math.cos(a) * r); node.rotation.set(0.3 * Math.cos(a), a, -0.3 * Math.sin(a)); node.scale.set(0.34 * gone + 0.001, tallest * gone + 0.001, 0.3 * gone + 0.001); }, 1);
      s.many("hoop", GOLD, 2, 0.92, 2.02, (node, i, _, t) => { const r = crown(t) * (2.1 + i * 0.12), gone = 1 - smooth(part(t, 1.8, 2.0)); node.position.set(0, high(t) - 0.045 + i * 0.05, 0); node.rotation.set(0, t * 2, 0); node.scale.set(r, 1.6 * gone + 0.001, r); }, 1);
      column(s, 0xffe8a0, 0.22, 2.2, 0.95, 1.6, [0, 0.03, -0.32], 0.45);
      s.cue(crowned, () => quake(0.35));
      rays(s, PALE, 13, 0.75, crowned, crowned + 0.42, facing([0, tall * 1.2, 0], 0, 0), 6); ring(s, GOLD, 2.0, crowned, 2.0); ring(s, 0xff8ab8, 1.5, crowned + 0.08, 2.05);
      scatter(s, "star", 0xffe8a0, 12, crowned, 2.08, [0, tall * 1.2, 0], { size: 0.1, speed: 1.0, up: 0.7, seed: 2, glow: 1 });
    },
  },

  // an acorn falls, and a year goes by over it: green, gold, all of it down at once. The rings it draws are the ones of a tree
  "mosshara-oak": {
    seconds: 2.1, sound: "enterOak",
    stance(t, s, { tall }) {
      const up = fast(part(t, 0.44, 0.95));
      s.seen = t > 0.44; s.y = -(tall + 0.1) * 0.55 * (1 - up); s.size = 0.25 + 0.75 * up; s.shade = t < 0.86 ? 0x5a3a24 : null; s.turn = -2.4 * (1 - up); s.lean = 0.05 * Math.sin(t * 9) * swell(part(t, 1.1, 1.7), 0.3, 0.5);
    },
    stage(s, { near, tall, quake }) {
      const hit = 0.24, fall = 1.26, crown: Point = [0, tall * room(near, 1.08, 0.94), -0.06];
      s.dusk(0.8, 0, 2.0); s.lamp(0xffc88a, 7, 0.6, 2.1, [0, 1.2, 0.5]);
      s.put("acorn", 0xffffff, 0, 0.42, ({ node }, _, t) => { const k = part(t, 0, hit), hop = Math.sin(part(t, hit, 0.4) * Math.PI) * 0.1; node.position.set(0, 1.9 * (1 - k * k) + 0.1 + hop, 0.05); node.rotation.set(-0.4, t * 6, 0.25); node.scale = 0.30 * (1 - smooth(part(t, 0.36, 0.42))) + 0.001; });
      s.cue(hit, () => quake(0.3)); rays(s, PALE, 8, 0.4, hit, hit + 0.28, [0, 0.1, 0.05], 2);
      s.put("seedling", 0xffffff, 0.34, 0.74, ({ node }, _, t) => { const up = spring(part(t, 0.34, 0.54)); node.position.set(0, 0.2 * up, 0.12); node.rotation.set(-0.35, Math.sin(t * 14) * 0.5, 0); node.scale = Math.max(0.001, 0.46 * up * (1 - smooth(part(t, 0.62, 0.74)))); });
      // the rings of a tree, one for each season, and they stay
      range(5).forEach((i) => s.pool([0xb8f070, 0x7cdc5c, 0xffd05c, 0xff9a3c, 0xffe8b8][i], 0.3 + i * 0.2, 2.08, ({ node, material }, k) => { const size = (0.62 + i * 0.42) * spring(k / 0.2); node.position.set(0.015 * i, 0.04, -0.01 * i); node.scale.set(Math.max(0.01, size * 1.4), Math.max(0.01, size * 1.33), 1); material.alpha = 0.85 * (1 - smooth((k - 0.68) / 0.32)); }, 1, 0.03));
      // the sun runs over the sky, once around in that year
      plate(s, "sun", 0xffd05c, 0xf07a2c, 0.36, 1.42, [0, 1, -0.6], (t) => { const a = Math.PI * (0.04 + 0.92 * part(t, 0.36, 1.42)); return { size: 0.62, open: 0.85, at: facing([0, tall * 0.5, -0.55], -Math.cos(a) * 1.25, Math.sin(a) * room(near, 0.98, 0.42)), alpha: swell(part(t, 0.36, 1.42), 0.15, 0.85) }; });
      // every leaf of its crown opens green, turns, and falls
      const count = 56, colors: Point[] = [0xd8ff8a, 0x4cc04c, 0xffd04c, 0xf08a34].map((c) => { const [r, g, b] = hueOf(c); return [r, g, b]; });
      range(count).forEach((i) => {
        const y = 1 - (i / (count - 1)) * 0.95, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, home: Point = [crown[0] + Math.sin(a) * r * 0.52, crown[1] + 0.12 + y * 0.34 - 0.06 * Math.cos(a) * r, crown[2] - 0.12 + Math.cos(a) * r * 0.3], born = 0.62 + chance(i, 1) * 0.2, go = fall + chance(i, 2) * 0.22, own = chance(i, 3) * 0.16;
        s.put("leaf", 0xffffff, born, 2.1, ({ node, material }, _, t) => {
          const season = 3 * clamp((t - 0.62 - own) / 0.52), n = Math.min(2, Math.floor(season)), [cr, cg, cb] = between(colors[n], colors[n + 1], smooth(season - n)), way = part(t, go, go + 0.62), down = way * way, low = 0.05;
          material.data.hue = [cr, cg, cb, 1];
          node.position.set(home[0] * (1 + 0.9 * way) + 0.09 * Math.sin(way * 9 + i), Math.max(low, mix(home[1], low, down)), home[2] * (1 + 0.7 * way) + 0.22 * way);
          node.rotation.set(LEAN + 0.4 * Math.sin(i) + way * (1.2 + chance(i, 6)), 0.6 * Math.sin(i * 2.3) + way * 5, -a * 0.6 + way * 4);
          node.scale = Math.max(0.001, 0.23 * (0.8 + 0.5 * chance(i, 4)) * spring(part(t, born, born + 0.22)) * (1 - 0.45 * way) * (1 - smooth(part(t, 1.86 + chance(i, 5) * 0.12, 2.09))));
        }, 0.3);
      });
      s.cue(fall, () => quake(0.3)); ring(s, GOLD, 2.4, fall + 0.1, 1.95); pool(s, 0xffa84c, 1.7, 1.1, 2.1);
      column(s, 0xffd890, 0.42, 1.6, fall, 2.08, [0, 0.03, -0.45], 0.45); wind(s, "star", 0xffe8a8, 10, fall, 2.1, { radius: 0.6, high: 1.1, size: 0.08, turns: 0.4, glow: 1 });
    },
  },

  // a terrarium stands there with a few lights in it. The sage sinks down inside, and as he's seated it opens like a flower
  "mosshara-sloth": {
    seconds: 2.2, sound: "enterSage",
    stance(t, s, { near }) { const down = smooth(part(t, 0.22, 1.18)); s.seen = t > 0.2; s.y = room(near, 0.62, 0.4) * (1 - down) + 0.02 * Math.sin(t * 3) * (1 - down); s.size = 0.55 + 0.45 * smooth(part(t, 0.2, 0.55)); s.turn = 0.5 * Math.sin(t * 2.6) * (1 - down); s.lean = 0.1 * swell(part(t, 1.1, 1.6), 0.4, 0.5); },
    stage(s, { near, tall }) {
      const sides = 6, open = 1.26, shut = 2.18, foot = 0.5, wall = room(near, 0.56, 0.46), roof = room(near, 0.72, 0.58);
      const build = (t: number) => fast(part(t, 0, 0.32)), bloom = (t: number) => { const k = part(t, open, open + 0.6); return smooth(k) + 0.06 * Math.sin(k * Math.PI * 2) * k; }, fade = (t: number) => 1 - smooth(part(t, 1.78, shut));
      // the corners of one pane: its foot, its shoulder and its tip, in the plane it stands in
      const pane = (i: number, t: number) => {
        const a = (i / sides) * TAU + TAU / 12, k = bloom(t), low = 0.14 + 0.86 * k, high = -1.02 + 2.42 * k, grown = build(t), half = Math.tan(Math.PI / sides);
        const at = (r: number, y: number, side: number): Point => [Math.sin(a) * r + Math.cos(a) * side, y * grown + 0.05, Math.cos(a) * r - Math.sin(a) * side];
        const r1 = foot + Math.sin(low) * wall, y1 = Math.cos(low) * wall, long = roof * (1 - 0.4 * k), r2 = r1 + Math.sin(high) * long, y2 = y1 + Math.cos(high) * long, wide = r1 * half * (1 - 0.3 * k);
        return { a, low, high, l0: at(foot, 0, -foot * half), r0: at(foot, 0, foot * half), l1: at(r1, y1, -wide), r1: at(r1, y1, wide), tip: at(Math.max(0, r2), y2, 0), mid0: at(foot, 0, 0), mid1: at(r1, y1, 0), wide };
      };
      s.dusk(0.85, 0, 2.15); s.lamp(0xb0ffe0, 5, 0.1, 2.15, [0, 0.9, 0.4]); pool(s, 0x7cf0c0, 1.5, 0, 2.18);
      s.many("bar", 0xc8ffe8, sides * 6, 0, shut, (node, i, _, t) => { const { l0, r0, l1, r1, tip } = pane(Math.floor(i / 6), t), [from, to] = ([[l0, r0], [l0, l1], [r0, r1], [l1, r1], [l1, tip], [r1, tip]] as [Point, Point][])[i % 6]; span(node, from, to, 0.055 * fade(t) + 0.001); }, 0.9);
      range(sides).forEach((i) => {
        const glass = (roofed: boolean) => s.veil(roofed ? "leaf" : "block", roofed ? 0xa8ffe0 : 0x7ce8c8, 0, shut, ({ node, material }, k) => {
          const t = k * shut, { a, low, high, mid0, mid1, tip, wide } = pane(i, t), [from, to] = roofed ? [mid1, tip] : [mid0, mid1];
          const tilt = (roofed ? high : low) / 2, long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
          node.position.set(...between(from, to, 0.5)); node.quaternion = { x: Math.cos(a / 2) * Math.sin(tilt), y: Math.sin(a / 2) * Math.cos(tilt), z: -Math.sin(a / 2) * Math.sin(tilt), w: Math.cos(a / 2) * Math.cos(tilt) };
          node.scale.set(roofed ? wide * 3.2 : wide * 2.3, Math.max(0.001, roofed ? long : long / 0.8), roofed ? 0.3 : 0.01); material.alpha = (roofed ? 0.6 : 0.4) * fade(t) * build(t);
        });
        glass(false); glass(true);
      });
      // a small garden at his feet
      const garden: [ShapeId, number, number, number][] = [["seedling", 0.34, 0.6, 0.22], ["mushroom", 0.4, 2.1, 0.16], ["seedling", 0.36, 3.5, 0.26], ["bamboo", 0.38, 4.2, 0.3], ["mushroom", 0.38, 5.3, 0.2], ["blossom", 0.38, 0.05, 0.16]];
      garden.forEach(([shape, r, a, size], n) => s.put(shape, 0xffffff, 0.12 + n * 0.05, 2.18, ({ node }, _, t) => { const up = spring(part(t, 0.12 + n * 0.05, 0.42 + n * 0.05)) * fade(t); node.position.set(Math.sin(a) * r, size * 0.5 * up, Math.cos(a) * r); node.rotation.set(-0.3, a, 0.1 * Math.sin(t * 3 + n)); node.scale = Math.max(0.001, size * up); }, 0.2));
      // the lights in it drift, and leave as it opens
      s.many("star", 0xfff0a0, 20, 0.1, 2.2, (node, i, _, t) => {
        const a = i * 2.4 + t * (0.5 + 0.5 * chance(i, 1)), out = smooth(part(t, open + 0.1 + chance(i, 2) * 0.25, 2.2)), r = 0.18 + 0.24 * chance(i, 3) + out * 0.85, y = 0.18 + 0.75 * chance(i, 4) + 0.06 * Math.sin(t * 3 + i) + out * 0.55;
        node.position.set(Math.sin(a) * r, y, Math.cos(a) * r * 0.9); node.rotation.set(LEAN, 0, t + i); node.scale = Math.max(0.001, (0.1 + 0.05 * Math.sin(t * 7 + i * 2)) * smooth(part(t, 0.1, 0.4)) * (1 - smooth((out - 0.6) / 0.4)));
      }, 1);
      ring(s, 0xd8fff0, 1.9, open + 0.12, 2.15); column(s, 0xc8ffe8, 0.34, tall * 2.6, open, 2.1, undefined, 0.45);
      s.many("petal", 0xffb0d0, 12, open, 2.2, (node, i, k, t) => { const a = (i / 12) * TAU + 0.2, r = 0.2 + 0.75 * fast(k); node.position.set(Math.sin(a) * r, 0.75 * swell(k, 0.35, 0.4) + 0.05, Math.cos(a) * r); node.rotation.set(LEAN + Math.sin(t * 4 + i), t * 2, a); node.scale = Math.max(0.001, 0.13 * swell(k, 0.15, 0.6)); }, 0.5);
    },
  },

  // he trots in, and throws a trunk full of water over himself. It stands as a rainbow, and flowers come up where it came down
  "mosshara-elephant": {
    seconds: 1.8, sound: "enterElephant",
    stance(t, s) {
      const run = part(t, 0, 0.56), x = 1.15 * (1 - run) ** 1.15, stop = kick(t, 0.56, 8) * (1 - part(t, 1.3, 1.6)), throwing = swell(part(t, 0.6, 1.12), 0.3, 0.5);
      s.seen = t > 0.02; s.x = x - 0.05 * stop * Math.sin((t - 0.56) * 30); s.y = 0.11 * Math.abs(Math.sin(run * Math.PI * 4)) * (1 - 0.3 * run); s.turn = -1.15 * (1 - smooth(part(t, 0.42, 0.7))); s.lean = 0.12 * Math.sin(run * Math.PI * 8) * (1 - run) - 0.3 * throwing + 0.1 * swell(part(t, 1.05, 1.4), 0.4, 0.5);
      s.size = 0.8 + 0.2 * smooth(part(t, 0.02, 0.2));
    },
    stage(s, { near, tall, quake }) {
      const spray = 0.66, colors = [0xff5a6a, 0xff9a3c, 0xffe04a, 0x5ce07a, 0x4cc0ff, 0xa87cff], back = LEAN * 0.55, wide = 0.84, peak = tall * 0.6 + room(near, 0.74, 0.44);
      /** Along the arc over him, 0 on his right and 1 on his left. */
      const over = (k: number, r = 1): Point => { const y = Math.sin(k * Math.PI) * peak * r * 0.94; return [(0.5 - k) * 2 * wide * r, y * Math.cos(back) + 0.04, y * Math.sin(back) * 0.6 + 0.12]; };
      s.dusk(0.75, 0, 1.75); s.lamp(0xb8f0ff, 6, 0.5, 1.75, [0, 1.2, 0.5]);
      range(4).forEach((i) => { const at = 0.13 + i * 0.14, x = 1.15 * (1 - at / 0.56) ** 1.15; s.cue(at, () => quake(0.18)); ring(s, 0x9cf0d0, 0.6, at, at + 0.35, [x, 0.04, 0.05]); scatter(s, "drop", 0x8ce8ff, 5, at, at + 0.45, [x, 0.08, 0.05], { size: 0.08, speed: 0.8, up: 1.0, seed: i, glow: 0.5 }); });
      // the water, a rope of drops that runs over him
      s.many("drop", 0x7ce0ff, 44, spray, 1.32, (node, i, _, t) => {
        const way = (t - spray - (i / 44) * 0.26) / 0.34, k = clamp(way), [x, y, z] = over(k, 1 + (chance(i, 1) - 0.5) * 0.2), slope = Math.cos(k * Math.PI) * peak;
        node.visible &&= way > 0 && way < 1; node.position.set(x, y, z + (chance(i, 2) - 0.5) * 0.12); node.rotation.set(back, 0, Math.atan2(wide * 2 / Math.PI * 1.6, slope)); node.scale.set(0.12, 0.2 * (0.7 + 0.6 * chance(i, 3)), 0.12);
      }, 0.7);
      // and the rainbow it leaves
      colors.forEach((color, i) => s.put("bow", color, spray + 0.16, 1.74, ({ node, material }, _, t) => {
        const r = 1.06 - i * 0.062, sx = wide * 2 * r; node.position.set(sx / 2, 0.03, 0.02 - i * 0.004); node.rotation.set(back, 0, 0); node.scale.set(-sx, (peak * r) / 0.36, 1.2);
        material.data.reveal = [smooth(part(t, 1.36 + i * 0.02, 1.72)) * 1.1 - 0.05, smooth(part(t, spray + 0.16, spray + 0.46)) * 1.1 - 0.04, 1, 1];
      }, 1));
      rays(s, 0xf0fcff, 8, 0.4, spray, spray + 0.3, facing([0.3, tall * 0.5, 0.2], 0, 0), 3);
      // where it lands
      const wet: Point = [-wide, 0.05, 0.14], landed = spray + 0.36;
      s.cue(landed, () => quake(0.2)); pool(s, 0x6cd8ff, 0.9, landed - 0.04, 1.76, wet); range(3).forEach((i) => ring(s, 0xb8f4ff, 0.7 + i * 0.25, landed + i * 0.1, landed + 0.45 + i * 0.1, wet)); scatter(s, "drop", 0xa8f0ff, 14, landed, 1.6, wet, { size: 0.1, speed: 0.9, up: 1.6, glow: 0.7 });
      const bed: [ShapeId, number, number, number][] = [["peony", -1.0, 0.16, 0.2], ["rose", -0.78, 0.3, 0.32], ["blossom", -1.16, 0.32, 0.22], ["rose", -0.66, 0.02, 0.28], ["seedling", -0.92, 0.42, 0.28], ["blossom", -0.86, -0.08, 0.2], ["peony", 0.92, 0.2, 0.17], ["seedling", 0.76, 0.32, 0.26], ["blossom", 1.06, 0.34, 0.2], ["rose", 0.7, 0.02, 0.26]];
      bed.forEach(([shape, x, z, size], i) => { const from = (x < 0 ? landed : landed + 0.1) + (i % 6) * 0.035; s.put(shape, 0xffffff, from, 1.79, ({ node }, _, t) => { const up = spring(part(t, from, from + 0.26)) * (1 - smooth(part(t, 1.55, 1.78))), tallness = shape === "rose" ? 0.8 : shape === "seedling" ? 0.5 : 0.55; node.position.set(x, size * tallness * up, z); node.rotation.set(shape === "peony" ? 0.35 : -0.2, i + part(t, from, from + 0.4) * 1.5, 0.12 * Math.sin(t * 5 + i)); node.scale = Math.max(0.001, size * up); }, 0.2); });
    },
  },

  // under a pale moon a dragon of leaves and petals flies twice around the place, closes on itself, and is her
  "mosshara-ryu": {
    seconds: 2.4, sound: "enterMidori",
    stance(t, s) { const here = part(t, 1.16, 1.56); s.seen = t > 1.16; s.shade = t < 1.42 ? 0xd8ffc0 : null; s.size = 0.35 + 0.65 * spring(here); s.turn = -TAU * (1 - fast(part(t, 1.16, 1.78))); s.y = 0.22 * (1 - smooth(here)) + 0.05 * swell(part(t, 1.5, 2.2), 0.3, 0.6); },
    stage(s, { near, tall, quake }) {
      const home: Point = [0, tall * 0.5, 0], close = 1.2, closed = 1.46;
      /** Where the head was at `t`: in from the right, twice around and up, then in. */
      const way = (t: number): Point => {
        const k = clamp(t / close), a = 0.9 - k * TAU * 2.1, r = mix(2.5, 0.82, smooth(k / 0.3)) * (1 - 0.12 * k), into = smooth(part(t, close - 0.12, closed)), y = 0.3 + room(near, 0.62, 0.25) * k + 0.20 * Math.sin(k * 15);
        return between([Math.cos(a) * r * 1.1, y, Math.sin(a) * r * 0.74 + room(near, 0, 0.35)], home, into);
      };
      const segment = (i: number, t: number) => { const at = t - 0.04 - i * 0.0098 * (1 - 0.62 * smooth(part(t, 1.2, 1.55))), p = way(at), q = way(at + 0.012); return { at, p, d: [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as Point, gone: 1 - smooth(part(at, close + 0.08, closed)), born: smooth(part(at, 0, 0.06)) }; };
      s.dusk(1.05, 0, 2.35); s.lamp(0xc0ffd0, 7, 0.05, 2.35, [0, 1.3, 0.4]);
      const sky = facing([0, 1.25, -0.6], 0.15, room(near, 0.42, 0.16));
      s.pool(0xd8ffe8, 0, 2.0, ({ node, material }, k) => { node.position.set(sky[0], sky[1], sky[2] - 0.05); node.rotation.set(LEAN, 0, 0); node.scale.set(1.9, 1.9, 1); material.alpha = 0.5 * swell(k, 0.2, 0.7); });
      s.put("moon", 0xffffff, 0, 2.0, ({ node, material }, k) => { node.position.set(sky[0], sky[1] - 0.25 * (1 - fast(k / 0.3)), sky[2]); node.rotation.set(-0.6, k * 0.3, 0); node.scale = 0.95 * (0.8 + 0.2 * fast(k / 0.25)); material.data.reveal = [k > 0.72 ? smooth((k - 0.72) / 0.28) * 1.12 - 0.05 : -1, smooth(k / 0.2) * 1.2, 0.7, 0]; }, 0.7);
      // scales, which rush in at the end, a mane of leaves, and blossoms along its back
      const body = 56;
      s.many("drop", 0x3cb468, body, 0, 1.8, (node, i, _, t) => { const { p, d, gone, born } = segment(i, t), thick = 0.30 * Math.sin(Math.PI * clamp(0.16 + (i / body) * 0.86)) ** 0.7; node.visible &&= born > 0.01 && gone > 0.01; node.position.set(...p); node.quaternion = along(d); node.scale.set(thick * 1.3 * gone + 0.001, 0.30 * gone + 0.001, thick * 1.3 * gone + 0.001); }, 0.25);
      s.many("leaf", 0xb8ff6a, body, 0, 1.8, (node, i, _, t) => { const { p, gone, born } = segment(i, t), flap = Math.sin(t * 16 - i * 0.6) * 0.3; node.visible &&= born > 0.01 && gone > 0.01; node.position.set(p[0], p[1] + 0.09, p[2]); node.rotation.set(LEAN * 0.5, i * 0.5, 0.5 + flap + (i % 2 ? 1.0 : 0)); node.scale = 0.24 * (1 - 0.5 * (i / body)) * gone + 0.001; }, 0.45);
      s.many("blossom", 0xffffff, 16, 0, 1.8, (node, i, _, t) => { const { p, gone, born } = segment(3 + i * 3.3, t); node.visible &&= born > 0.01 && gone > 0.01; node.position.set(p[0] + 0.03 * Math.sin(i * 3), p[1] + 0.13, p[2] + 0.05); node.rotation.set(0.1, i, 0); node.scale = 0.17 * gone + 0.001; }, 0.3);
      // the head: a long snout, two horns, whiskers and eyes
      const head = (shape: ShapeId, color: number, count: number, place: (i: number, t: number) => { up: number; side: number; ahead: number; size: Point; turn: number }, glow: number) => s.many(shape, color, count, 0.02, closed, (node, i, _, t) => {
        const { p, d, gone } = segment(0, t), long = Math.hypot(...d) || 1, f = d.map((v) => v / long) as Point, flat = Math.hypot(f[0], f[2]) || 1, side: Point = [f[2] / flat, 0, -f[0] / flat], { up, side: off, ahead, size, turn } = place(i, t);
        node.position.set(p[0] + f[0] * ahead + side[0] * off, p[1] + f[1] * ahead + up, p[2] + f[2] * ahead + side[2] * off); node.quaternion = along(turn ? [-f[0] * turn + side[0] * off * 4, 0.7, -f[2] * turn + side[2] * off * 4] : f); node.scale.set(size[0] * 1.35 * gone + 0.001, size[1] * 1.35 * gone + 0.001, size[2] * 1.35 * gone + 0.001);
      }, glow);
      head("drop", 0x4cc878, 2, (i) => ({ up: i * 0.07, side: 0, ahead: i ? 0.06 : 0.14, size: i ? [0.56, 0.36, 0.46] : [0.38, 0.50, 0.26], turn: 0 }), 0.25);
      head("spike", 0xffe8a0, 2, (i) => ({ up: 0.24, side: i ? 0.09 : -0.09, ahead: -0.10, size: [0.3, 0.42, 0.3], turn: 0.8 }), 0.8);
      head("star", 0xf8ffd0, 2, (i) => ({ up: 0.2, side: i ? 0.12 : -0.12, ahead: 0.14, size: [0.2, 0.2, 0.2], turn: 0 }), 1);
      head("leaf", 0xb8ff6a, 4, (i) => ({ up: 0.10, side: (i % 2 ? 1 : -1) * (0.13 + 0.04 * Math.floor(i / 2)), ahead: -0.08 - 0.06 * Math.floor(i / 2), size: [0.3, 0.25, 0.3], turn: 1.6 }), 0.5);
      // a breath of petals behind it
      s.many("petal", PINK, 30, 0.1, 2.0, (node, i, _, t) => { const at = 0.12 + (i / 30) * 1.1, age = t - at, p = way(at); node.visible &&= age > 0 && age < 0.8; node.position.set(p[0] + (chance(i, 1) - 0.5) * 0.3, Math.max(0.04, p[1] + 0.1 - 0.7 * age * age), p[2] + (chance(i, 2) - 0.5) * 0.3); node.rotation.set(age * 5 + i, age * 3, i); node.scale = Math.max(0.001, 0.12 * swell(age / 0.8, 0.15, 0.5)); }, 0.5);
      // it closes
      s.cue(1.42, () => quake(0.7)); swirl(s, LIME, 1.1, 1.6, { radius: 0.5, high: tall + 0.35, spinning: 9 }); swirl(s, PINK, 1.16, 1.68, { radius: 0.62, high: tall + 0.1, turn: 3, spinning: 9 });
      rays(s, 0xf8ffe0, 14, 0.95, 1.42, 1.85, facing([0, tall * 0.7, 0], 0, 0), 5); ring(s, MIST, 2.6, 1.42, 2.1); ring(s, PINK, 3.2, 1.5, 2.3); shock(s, 0xa8ffb0, 1.2, 1.42, 1.95);
      scatter(s, "blossom", 0xffffff, 12, 1.42, 2.35, home, { size: 0.16, speed: 1.4, up: 1.5, seed: 3 });
      s.put("peony", 0xffffff, 1.36, 2.36, ({ node, material }, k) => { node.position.set(0, 0.03, 0); node.rotation.set(0, k, 0); node.scale.set(0.95 * spring(k / 0.3), 0.16, 0.95 * spring(k / 0.3)); material.data.reveal = [k > 0.62 ? smooth((k - 0.62) / 0.38) * 1.12 - 0.05 : -1, 2, 0.3, 0]; }, 0.3);
      rain(s, "petal", 0xffb8d8, 26, 1.5, 2.4, { radius: 1.0, high: 1.5, size: 0.12, sway: 0.12, glow: 0.4 });
    },
  },

  // a shoot looks out of the ground to the left and right, ducks, and out he jumps. His hat comes after him, and a dandelion lets go of all its seeds
  "mosshara-mofu": {
    seconds: 2.3, sound: "enterWakaba",
    stance(t, s, { near, tall }) {
      const jump = part(t, 1.0, 1.46), land = kick(t, 1.46, 9) * (1 - part(t, 1.9, 2.1));
      s.seen = t > 1.0; s.y = jump < 1 ? -(tall + 0.1) * (1 - fast(jump / 0.3)) + room(near, 0.92, 0.6) * Math.sin(Math.PI * jump ** 0.85) : 0.10 * Math.abs(Math.sin(part(t, 1.5, 1.8) * Math.PI)); s.turn = -TAU * 2 * (1 - smooth(jump)); s.lean = 0.1 * land; s.size = 1 - 0.16 * land + 0.06 * Math.sin(Math.PI * part(t, 1.5, 1.8));
    },
    stage(s, { near, tall, quake }) {
      const out = 1.0, landed = 1.46, look = (t: number) => 0.95 * (smooth(part(t, 0.5, 0.58)) - 2 * smooth(part(t, 0.68, 0.78))) + 0.95 * smooth(part(t, 0.86, 0.92));
      s.dusk(0.8, 0, 2.2); s.lamp(0xe8ffa8, 7, 0.3, 2.25, [0, 1.1, 0.5]);
      s.put("bean", 0xffffff, 0, 0.36, ({ node }, _, t) => { const k = part(t, 0, 0.18), hop = part(t, 0.18, 0.32); node.position.set(0.16 * (1 - part(t, 0, 0.32)), 1.6 * (1 - k * k) + 0.07 + 0.2 * Math.sin(hop * Math.PI) - 0.2 * part(t, 0.32, 0.36), 0.1); node.rotation.set(t * 9, 0, t * 12); node.scale = 0.2; });
      ring(s, LIME, 0.6, 0.18, 0.5, [0.05, 0.04, 0.1]); ring(s, LIME, 0.9, 0.33, 0.75, [0, 0.04, 0.1]);
      // earth, pushed up
      s.many("block", 0x7a5236, 9, 0.32, 2.0, (node, i, _, t) => { const a = (i / 9) * TAU, up = spring(part(t, 0.32, 0.5)) * (1 - smooth(part(t, 1.6, 1.98))), wide = 0.085 + 0.06 * chance(i, 1), r = 0.17 + 0.2 * smooth(part(t, out, out + 0.12)); node.position.set(Math.sin(a) * r, 0.05 * up - 0.03 + 0.012 * Math.sin(t * 50 + i) * part(t, 0.92, 1.0) * Number(t < out), Math.cos(a) * r + 0.03); node.rotation.set(0.4 * Math.cos(a), i, -0.4 * Math.sin(a)); node.scale = Math.max(0.001, wide * up); });
      // the shoot is curious
      s.put("seedling", 0xffffff, 0.36, out + 0.02, ({ node }, _, t) => { const up = spring(part(t, 0.36, 0.5)) - 0.92 * smooth(part(t, 0.92, 0.99)), bow = look(t); node.position.set(0, 0.30 * up - 0.04, 0.06); node.rotation.set(-0.3, bow * 0.9, -bow * 0.42 + 0.05 * Math.sin(t * 30)); node.scale.set(0.62, 0.62 * Math.max(0.05, up) * (1 + 0.12 * Math.sin(t * 20) * kick(t, 0.36, 8)), 0.62); }, 0.2);
      // out
      s.cue(out, () => quake(0.45)); shock(s, LIME, 0.8, out, out + 0.45); rays(s, MIST, 10, 0.6, out, out + 0.35, [0, 0.12, 0.05], 2); scatter(s, "block", 0x8a5f3c, 11, out, out + 0.8, [0, 0.1, 0], { size: 0.1, speed: 1.1, up: 1.9, seed: 5 }); scatter(s, "leaf", 0xb4ff6a, 14, out, 1.95, [0, 0.15, 0], { size: 0.16, speed: 1.3, up: 2.0, seed: 1, glow: 0.4 });
      swirl(s, 0xb8ff6a, out, 1.5, { radius: 0.3, high: 1.1, spinning: 7 });
      // his hat takes its time
      const float = (t: number): { at: Point; roll: number } => { const k = part(t, 1.04, 1.7), a = k * 7.5; return { at: [0.38 * Math.sin(a) * (1 - k), mix(room(near, 1.65, 1.25), tall * 0.98, k) + 0.1 * Math.cos(a * 2) * (1 - k), 0.02], roll: -0.5 * Math.cos(a) * (1 - k) }; };
      s.many("drop", 0xf0b84a, 1, 1.04, 1.72, (node, _i, _, t) => { const { at, roll } = float(t), size = 0.8 * smooth(part(t, 1.04, 1.14)) * (1 - 0.25 * part(t, 1.6, 1.72)); node.position.set(...at); node.rotation.set(-0.2, t * 5, roll); node.scale.set(size, size * 0.26, size); }, 0.1);
      s.many("seedling", 0xffffff, 1, 1.04, 1.72, (node, _i, _, t) => { const { at, roll } = float(t), size = 0.24 * smooth(part(t, 1.04, 1.14)); node.position.set(at[0] - roll * 0.16, at[1] + 0.17, at[2]); node.rotation.set(-0.2, t * 5, roll); node.scale = size; }, 0.1);
      s.cue(landed, () => quake(0.4)); ring(s, MIST, 2.0, landed, 2.1); shock(s, 0xd8ff8a, 0.9, landed, landed + 0.4);
      // a dandelion around him: it's there at once, stands, and the wind takes it
      const seeds = 46, blown = 1.72, ball = (i: number, t: number): { p: Point; d: Point; size: number } => {
        const y = 1 - (i / (seeds - 1)) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, d: Point = [Math.sin(a) * r, y, Math.cos(a) * r], open = spring(part(t, landed, landed + 0.2)), age = Math.max(0, t - blown - 0.12 * chance(i, 1) - 0.08 * (1 - d[0]) / 2), R = 0.68 * open, gust = age * age * 5.5 + age * 0.5;
        return { p: [d[0] * R + gust * (0.8 + 0.4 * chance(i, 2)), Math.max(0.05, tall * 0.55 + d[1] * R * 0.92) + gust * (0.35 + 0.5 * chance(i, 3)) + 0.05 * Math.sin(age * 14 + i) * Number(age > 0), d[2] * R - gust * 0.2], d: between(d, [0.5, 0.9, 0], clamp(age * 5)), size: open * (1 - smooth(part(t, 2.12, 2.29))) };
      };
      s.many("star", 0xffffff, seeds, landed, 2.3, (node, i, _, t) => { const { p, size } = ball(i, t); node.position.set(...p); node.rotation.set(LEAN, 0, i + t); node.scale = Math.max(0.001, 0.115 * size); }, 1);
      s.many("bar", 0xf0ffd0, seeds, landed, 2.3, (node, i, _, t) => { const { p, d, size } = ball(i, t), long = 0.27; span(node, [p[0] - d[0] * long, p[1] - d[1] * long, p[2] - d[2] * long], p, 0.05 * size + 0.001); }, 0.9);
      wind(s, "leaf", 0xb4ff6a, 8, 1.5, 2.3, { radius: 0.7, high: 0.9, size: 0.11, turns: 0.5, glow: 0.4 });
    },
  },
} satisfies Record<string, Entrance>;
