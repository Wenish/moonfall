/** How the rares and super rares of Nocthra from the first seven centuries come to the table. The rules for them are in `VFX_ART_GUIDE.md` under "Entrances". */
import type { Mesh3D } from "@pixi/3d";
import { HUES, chance, facing, pool, rain, rays, ring, scatter, shock, wind } from "../spellBlocks.js";
import type { Point, ShapeId } from "../spellShapes.js";
import { LEAN, fast, hueOf, smooth, spring, swell, type Prop, type Show } from "../spellStage.js";
import { GOLD, PALE, TAU, between, leave, mix, part, plate, range, tracer, type Entrance } from "./craft.js";

const { main: VIOLET, light: LILAC, pale: MIST, deep: DEEP } = HUES.nocthra, INK = 0x160c34;

/** Turns something so that its front looks this way: around, then up, then rolled. */
function aim(node: Mesh3D, around: number, up: number, roll = 0) {
  const [a, b, c] = [around / 2, -up / 2, roll / 2], [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
  const [x, y, z, w] = [ca * sb, sa * cb, -sa * sb, ca * cb];
  node.quaternion = { x: x * cc + y * sc, y: y * cc - x * sc, z: z * cc + w * sc, w: w * cc - z * sc };
}
/** A soft light that hangs in the air instead of lying on the table. */
function glow(s: Show, color: number, from: number, to: number, look: (t: number, k: number) => { at: Point; size: number; alpha: number }) {
  s.pool(color, from, to, ({ node, material }, k) => { const { at, size, alpha } = look(from + k * (to - from), k); node.position.set(...at); node.rotation.set(LEAN, 0, 0); node.scale.set(Math.max(0.001, size), Math.max(0.001, size), 1); material.alpha = alpha; });
}
/** The far side is close to the upper edge of the picture: what stands there is smaller. */
const fit = (near: number, small: number) => (near > 0 ? 1 : small);
/** Small, so that it can't be turned inside out. */
const some = (n: number) => Math.max(0.001, n);

/** Dr. Mofu: when the lightning strikes, how high his moon is, and how far it is from where he'll stand (see `layout()` in `scene.ts`). */
const STRIKE = 1.3, MOON_TOP = 0.47, toMoon = (near: number) => near * -0.6;
/** Lightning from one place to another, in six jagged strokes that stay for a moment. */
function bolt(s: Show, color: number, start: Point, end: Point, from: number, to: number, seed: number, thick = 1) {
  const steps = 6, off = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]) * 0.10;
  const points = range(steps + 1).map((i): Point => { const at = between(start, end, i / steps), jag = i === 0 || i === steps ? 0 : off; return [at[0] + (chance(i, seed) - 0.5) * 2 * jag, at[1] + (chance(i, seed + 1) - 0.5) * jag, at[2]]; });
  range(steps).forEach((i) => tracer(s, color, points[i], points[i + 1], from + i * 0.008, to, thick * (1 - i * 0.07), 0.5));
}

/** Paints a thing that has colors of its own over with this one. */
const dye = ({ material }: Prop, color: number, lit: number, from = -1) => { material.data.hue = hueOf(color); material.data.reveal = [from, 2, lit, 0]; };

// the plates of the tortoise's shell: around, up, how large, and when each is in its place
const SHELL = [
  ...range(7).map((i) => ({ around: (i / 7) * TAU + 0.2, up: 0.20, large: 0.66, at: 0.42 + i * 0.045 })),
  ...range(5).map((i) => ({ around: (i / 5) * TAU + 0.5, up: 0.84, large: 0.62, at: 0.74 + i * 0.05 })),
  { around: 0, up: Math.PI / 2, large: 0.60, at: 1.08 },
];
/** The ferry's way over the river, at `t` seconds. It comes from the middle of the table. */
const ferry = (t: number, near: number): Point => { const k = 1 - (1 - part(t, 0.15, 1.32)) ** 1.7; return [-1.75 * (1 - k), 0, near * (-0.42 * (1 - k) - 0.10 * Math.sin(k * TAU))]; };
// where the magpie finds something, in the order he takes it, and when he's there
const LOOT = ([[-1.0, 0.34], [-0.42, -0.36], [0.16, 0.40], [0.72, -0.30], [1.05, 0.30], [0.36, 0.02], [-0.55, 0.16]] as [number, number][]).map(([x, z], i) => ({ x, z, at: 0.36 + i * 0.09 }));
/** When the shogun's drum is beaten. */
const BEATS = [0.14, 0.46, 0.78];

export const NOCTHRA = {
  // a dark sun rises, the plates of a shell fly in and lock, and as the last one falls into place the light behind it shines through the seams
  "nocthra-m6": {
    seconds: 2.1, sound: "enterEclipse",
    stance(t, s) {
      const up = part(t, 1.18, 1.46);
      s.seen = t > 1.0; s.shade = t < 1.12 ? INK : null; s.y = -0.16 * (1 - spring(up)); s.size = 0.92 + 0.08 * smooth(up); s.x = t > 1.08 && t < 1.24 ? 0.012 * Math.sin(t * 95) : 0;
    },
    stage(s, { near, tall, quake }) {
      const lock = 1.08, sky = facing([0, tall * 0.75, -0.22], 0, near > 0 ? 0.1 : -0.16), wide = 0.40 + tall * 0.12, high = tall * 0.98, rise = (t: number) => 0.13 * spring(part(t, 1.18, 1.46));
      const flash = (t: number) => (t > lock ? Math.exp(-(t - lock) * 4) : 0);
      s.dusk(1.1, 0, 2.0);
      s.lamp(0xff9a4c, 10, 0.7, 2.1, [0, 1.0, 0.5]);
      plate(s, "eclipse", 0xff9a4c, 0x7a34d8, 0, 2.05, sky, (t) => ({ size: (2.25 + 0.25 * flash(t)) * fit(near, 0.72), open: 0.88 * spring(t / 0.55), hot: 1.4 * flash(t), at: facing(sky, 0, -0.35 * (1 - smooth(t / 0.55))), alpha: smooth(t / 0.25) * (1 - smooth((t - 1.5) / 0.5)) }));
      SHELL.forEach(({ around, up, large, at }, i) => {
        const normal: Point = [Math.sin(around) * Math.cos(up), Math.sin(up), Math.cos(around) * Math.cos(up)], home: Point = [normal[0] * wide, 0.05 + normal[1] * high * 0.92, normal[2] * wide * 0.9];
        const last = i === SHELL.length - 1, from = at - (last ? 0.34 : 0.42), start: Point = last ? [0, 2.0, 0] : [normal[0] * 2.1, 0.5 + 0.9 * chance(i, 3), normal[2] * 1.5];
        s.put("plate", i % 3 ? 0x5a3a9c : 0x7048b4, from, 1.7, (prop, _, t) => {
          const come = part(t, from, at) ** (last ? 2 : 1.5), burst = 0.05 * swell(part(t, lock, lock + 0.3), 0.2, 0.3), [x, y, z] = between(start, home, come), off = smooth(part(t, 1.26 + (up / 1.6) * 0.12, 1.68));
          prop.node.position.set(x + normal[0] * (burst + off * 0.12), y + normal[1] * burst + rise(t) * come, z + normal[2] * (burst + off * 0.12));
          aim(prop.node, around + (1 - come) * 5, up + (1 - come) * 3, last ? 0 : Math.PI);
          const big = some(large * (0.5 + 0.5 * come) * (1 + 0.16 * Math.exp(-Math.max(0, t - at) * 14) * Number(t > at)) * (1 - off * 0.3)); prop.node.scale.set(big, big * (last ? 0.72 : 0.70), big * 0.55);
          prop.material.data.reveal = [off > 0 ? off * 1.12 - 0.05 : -1, 2, Math.max(flash(t) * 0.9, t > at ? 0.8 * Math.exp(-(t - at) * 9) : 0), 1];
        });
        if (!last) { rays(s, 0xffc890, 4, 0.2, at, at + 0.2, [home[0] * 1.1, home[1], home[2] * 1.1 + 0.05], i); }
      });
      // the light in the seams
      s.put("moon", 0xffffff, 0.42, 1.42, (prop, _, t) => { const big = spring(part(t, 0.42, 0.75)); prop.node.position.set(0, 0.04 + rise(t), 0); prop.node.scale.set(some(wide * 3.0 * big), some(high * 2.75 * big), some(wide * 2.75 * big)); dye(prop, t > lock ? 0xff8a34 : 0x0e0624, t > lock ? 1 : 0, t > 1.22 ? smooth((t - 1.22) / 0.2) * 1.1 : -1); });
      rays(s, 0xffb45c, 17, 1.05, lock, lock + 0.5, [0, tall * 0.55, 0], 4); rays(s, PALE, 9, 0.7, lock, lock + 0.36, [0, tall * 0.7, 0.05], 9);
      s.cue(lock, () => quake(0.8));
      ring(s, 0xffb45c, 2.6, lock, 2.05); ring(s, LILAC, 1.8, lock + 0.08, 2.0); shock(s, 0xff9a4c, 1.1, lock, lock + 0.5, undefined, 0.26);
      scatter(s, "flame", 0xff9a5c, 11, lock, 2.1, [0, 0.2, 0], { size: 0.12, speed: 1.6, up: 1.3, glow: 1 });
    },
  },

  // a river of night runs over the table, one lantern comes down it, and the souls who travel with him go into it
  "nocthra-ferry": {
    seconds: 2.2, sound: "enterFerry",
    stance(t, s, { near }) {
      const [x, , z] = ferry(t, near), calm = 1 - smooth(part(t, 1.3, 2.1));
      s.x = x; s.z = z; s.y = 0.05 * calm + 0.03 * Math.sin(t * 6) * calm; s.lean = 0.12 * Math.sin(t * 5.2) * calm; s.turn = 0.75 * (1 - smooth(part(t, 0.7, 1.4))) + 0.14 * Math.sin(t * 4) * calm;
      s.shade = t < 0.82 ? 0x2c1a5c : null; s.seen = t > 0.2; s.size = 0.8 + 0.2 * smooth(part(t, 0.2, 0.9));
    },
    stage(s, { near, tall, quake }) {
      const full = 1.54, tilt = near * -0.10, lift = (t: number) => smooth(part(t, 1.0, 1.36)), lamp = (t: number): Point => { const [x, y, z] = ferry(t, near); return [x + 0.17, y + tall * 0.66 + 0.03 * Math.sin(t * 6) + tall * fit(near, 0.35) * lift(t) * (1 - smooth(part(t, 1.62, 1.86))), z + 0.16]; };
      // its light stands behind him, so he stays dark in front of it
      const behind = (t: number): Point => { const [x, y, z] = lamp(t); return [x, y - 0.40 * lift(t), z - 0.34 * lift(t)]; };
      s.dusk(1.05, 0, 2.1);
      s.lamp(0xf0a0ff, 7, 0.5, 2.2, [0.2, 0.8, 0.5]);
      plate(s, "rift", 0xa884ff, 0x34209c, 0, 2.15, [-0.35, 0.04, near * -0.10], (t) => ({ size: 1.25, tall: 4.4 * (0.5 + 0.5 * smooth(t / 0.4)), open: 0.92 * smooth(t / 0.5) * (1 - smooth((t - 1.65) / 0.5)), hot: 5, roll: Math.PI / 2 + tilt, alpha: 1 - smooth((t - 1.9) / 0.25) }), true);
      // fog runs along with it
      range(11).forEach((i) => s.pool(i % 3 ? 0x7c60d8 : 0xb48cff, 0, 2.1, ({ node, material }, k) => { const way = (k * 0.75 + chance(i, 1)) % 1; node.position.set(-2.0 + way * 3.4, 0.05 + 0.10 * chance(i, 2), near * -0.1 + (chance(i, 3) - 0.5) * 0.6 - near * (1 - way) * 0.1); node.scale.set(0.9 + 0.5 * chance(i, 4), 0.42, 1); material.alpha = 0.34 * Math.sin(way * Math.PI) * swell(k, 0.2, 0.7); }));
      s.put("lantern", 0xffffff, 0.05, 1.86, (prop, k, t) => { const [x, y, z] = lamp(t); prop.node.position.set(x, y, z); prop.node.rotation.set(-0.35, t, 0.28 * Math.sin(t * 5.5)); prop.node.scale = some(0.30 * spring(k / 0.12) * (1 + 0.35 * swell(part(t, 1.3, 1.86), 0.4, 0.6))); leave(prop, k, 0.8, 1); }, 0.6);
      glow(s, 0xff9aff, 0.05, 2.05, (t) => ({ at: behind(t), size: 0.75 + 0.06 * Math.sin(t * 23) + 0.9 * smooth(part(t, 1.1, full)), alpha: 0.8 * (1 - smooth(part(t, full + 0.05, 2.05))) * smooth(t / 0.15) }));
      // the bow throws small waves
      range(5).forEach((i) => { const at = 0.42 + i * 0.19, [x, , z] = ferry(at, near); ring(s, 0xc8b0ff, 0.65, at, at + 0.55, [x + 0.1, 0.045, z]); });
      // the souls: behind him, then around him, and into the light
      range(6).forEach((i) => {
        const go = 0.98 + i * 0.05;
        s.put("parasolghost", 0xffffff, 0.24 + i * 0.05, go + 0.32, (prop, k, t) => {
          const [bx, , bz] = ferry(t - 0.12 - i * 0.06, near), into = smooth(part(t, go, go + 0.32)), a = into * 4 + i, r = 0.34 * Math.sin(into * Math.PI), light = lamp(t);
          const [x, y, z] = between([bx - 0.26 - i * 0.10, 0.20 + 0.05 * Math.sin(t * 7 + i * 1.7), bz + (i % 2 ? 0.17 : -0.17)], light, into);
          prop.node.position.set(x + Math.cos(a) * r, y + r * 0.7, z + Math.sin(a) * r); prop.node.rotation.set(-0.45, 0.4, 0.2 * Math.sin(t * 6 + i)); prop.node.scale = some((0.27 - i * 0.012) * spring(k / 0.2) * (1 - 0.85 * into)); prop.material.data.reveal = [-1, 2, 0.8 + into, 0];
        }, 0.8);
      });
      s.cue(full, () => quake(0.25));
      rays(s, 0xffe0ff, 13, 0.75, full, full + 0.5, behind(full), 6); ring(s, 0xf0c8ff, 2.3, full, 2.15); ring(s, VIOLET, 1.5, full + 0.08, 2.15);
      wind(s, "star", 0xffd8ff, 10, full, 2.2, { radius: 0.55, high: 0.9, size: 0.09, turns: 0.5, glow: 1 });
    },
  },

  // midnight strikes around a cocoon of dark silk, and at the twelfth stroke it unwinds and she opens her wings
  "nocthra-empress": {
    seconds: 2.2, sound: "enterEmpress",
    stance(t, s, { near, tall }) { s.seen = t > 1.12; s.shade = t < 1.26 ? 0xf0c8ff : null; s.y = tall * 0.34 * fit(near, 0.3) * (1 - smooth(part(t, 1.55, 2.15))); s.turn = -TAU * (1 - fast(part(t, 1.12, 1.6))); s.size = 0.8 + 0.2 * smooth(part(t, 1.12, 1.4)); },
    stage(s, { near, tall, quake }) {
      const open = 1.2, middle: Point = [0, tall * 0.86 * fit(near, 0.75), near > 0 ? -0.02 : 0.1], round = 0.80 * fit(near, 0.74), wing = fit(near, 0.70), sway = (t: number) => 0.05 * Math.sin(t * 4.2) * (1 - part(t, 1.0, open));
      const hour = (i: number, r: number) => { const a = ((i + 1) / 12) * TAU; return facing([middle[0], middle[1], middle[2] - 0.12], Math.sin(a) * r, Math.cos(a) * r); };
      s.dusk(1.1, 0, 2.15);
      s.lamp(0xe07cff, 11, 0.7, 2.2, [0, 1, 0.5]);
      // twelve strokes
      range(12).forEach((i) => {
        const at = 0.16 + i * 0.09, last = i === 11, place = hour(i, round);
        s.put("star", i % 3 === 2 ? GOLD : LILAC, at, 1.75, ({ node }, _, t) => { const out = part(t, open, 1.7), from = hour(i, round + 0.5 * fast(out)); node.position.set(...from); node.rotation.set(LEAN, 0, out * 2); node.scale = some(((i % 3 === 2 ? 0.27 : 0.19) + 0.22 * Math.exp(-(t - at) * 9)) * smooth((t - at) / 0.05) * (1 - smooth(out))); }, 1);
        s.many("ray", i % 3 === 2 ? GOLD : MIST, 1, at, at + (last ? 0.5 : 0.34), (node, _, k) => { const a = ((i + 1) / 12) * TAU; node.position.set(...hour(i, round * 0.45)); node.rotation.set(LEAN, 0, -a); node.scale.set(1.3 * (1 - k), round * 0.5, 1); }, 1);
        if (last) { rays(s, PALE, 9, 0.5, at, at + 0.35, place, 2); }
      });
      s.pool(VIOLET, 0.05, 1.5, ({ node, material }, k) => { node.position.set(...hour(5, 0)); node.rotation.set(LEAN, 0, 0); node.scale = round * 2.94; material.alpha = 0.6 * swell(k, 0.15, 0.75); }, 1, 0.012);
      // the cocoon
      s.put("bar", 0x9a80e0, 0, open + 0.1, ({ node }, _, t) => { node.position.set(sway(t) * 0.5, middle[1] + 1.15, middle[2] - 0.2); node.rotation.set(-0.2, 0, -sway(t) * 0.5); node.scale.set(0.05, 1.7 * smooth(t / 0.2), 0.08); }, 0.6);
      const [half, girth] = [0.42 * (0.55 + tall), 0.27 * (0.55 + tall)], hung = (t: number) => 0.4 * (1 - smooth(t / 0.3)), pulse = (t: number) => 1 + 0.05 * Math.max(0, Math.sin(((t - 0.16) / 0.09) * TAU)) * part(t, 0.4, 1.1);
      s.put("moon", 0xffffff, 0, open + 0.03, (prop, _, t) => { prop.node.position.set(sway(t), middle[1] + hung(t), middle[2]); prop.node.rotation.set(LEAN * 0.45, t * 1.4, sway(t)); prop.node.scale.set((girth / 0.3) * pulse(t), half / 0.3, (girth / 0.3) * pulse(t)); dye(prop, t > open - 0.16 ? 0xf0a0ff : 0x4a2ca4, part(t, 0.7, open) ** 2); });
      range(10).forEach((i) => {
        const h = -0.86 + (i / 9) * 1.72, belly = girth * Math.sqrt(1 - h * h * 0.93) * 1.12;
        s.put("swirl", [0x5a34b8, 0x7a4ce0, 0xb45cd8][i % 3], 0, 2.0, ({ node, material }, _, t) => {
          const free = fast(part(t, open + (i % 4) * 0.03, 1.9)), r = belly * pulse(t) + free * (0.40 + 0.05 * i), up = LEAN * 0.45 * (1 - free * 0.6);
          node.position.set(sway(t) * (1 - free), middle[1] + hung(t) + h * half * Math.cos(up) * (1 + free * 0.4), middle[2] + h * half * Math.sin(up));
          node.rotation.set(up, i * 1.9 + t * 1.4 + free * 6, i % 2 ? 0.22 : -0.22); node.scale.set(r * 2, 0.62 * (1 - free * 0.6), r * 2);
          material.data.reveal = [free > 0.25 ? smooth((free - 0.25) / 0.7) * 1.12 - 0.05 : -1, 2, 0.1 + 0.6 * Math.sin(free * Math.PI), 1];
        });
      });
      // the wings: feathers of dust in four fans, with an eye in each of the upper two
      const back: Point = [0, tall * fit(near, 0.72), -0.14], spread = (t: number) => spring(part(t, open + 0.04, open + 0.36)) * (1 - 0.25 * Math.exp(-((t - 1.72) ** 2) / 0.006)), gone = (t: number) => smooth(part(t, 1.72, 2.16));
      for (const side of [-1, 1]) {
        for (const [count, first, step, long, color] of [[4, 0.52, 0.27, 0.92, 0x7c34c0], [4, 0.56, 0.24, 0.66, 0xd060d0], [3, 1.75, 0.30, 0.66, 0x4c2ab0], [3, 1.80, 0.27, 0.45, 0x9a5cf0]] as const) {
          range(count).forEach((n) => s.put("petal", color, open, 2.18, ({ node, material }, _, t) => {
            const a = side * mix(0.15, first + n * step, spread(t)), l = wing * long * (0.72 + 0.28 * Math.sin(((n + 0.7) / count) * Math.PI)) * (0.3 + 0.7 * spread(t)), drop = tall * 0.34 * fit(near, 0.3) * smooth(part(t, 1.55, 2.15));
            node.position.set(...facing([back[0], back[1] - drop * 0.6, back[2] - (long > 0.6 ? 0.05 : 0.02) - n * 0.003], Math.sin(a) * l * 0.5, Math.cos(a) * l * 0.5)); node.rotation.set(LEAN, 0, -a); node.scale.set(some(l * 0.72), some(l), 0.14);
            material.data.reveal = [gone(t) > 0 ? gone(t) * 1.15 - 0.05 : -1, 2, 0.15 + 0.5 * gone(t), 1];
          }));
        }
        for (const [shape, color, size, z] of [["disc", GOLD, 0.115, 0.05], ["disc", INK, 0.088, 0.06], ["disc", 0x8a5cf0, 0.045, 0.07]] as const) {
          s.many(shape, color, 1, open + 0.12, 1.95, (node, _, k, t) => { const [x, y, w] = facing(back, side * wing * 0.50 * spread(t), wing * 0.36 * spread(t) - tall * 0.2 * fit(near, 0.3) * smooth(part(t, 1.55, 2.15))); node.position.set(x, y, w + z); node.rotation.set(LEAN, 0, 0); node.scale = some(size * wing * spring(k / 0.25) * (1 - smooth((k - 0.75) / 0.25))); }, 0.6);
        }
      }
      s.cue(open, () => quake(0.45));
      ring(s, 0xf0b0ff, 2.6, open, 2.1); rays(s, MIST, 9, 0.8, open, open + 0.3, middle, 5);
      s.many("star", 0xffc0f8, 26, 1.5, 2.2, (node, i, k) => { const side = i % 2 ? 1 : -1, a = 0.3 + 1.7 * chance(i, 1), r = wing * (0.35 + 0.65 * chance(i, 2) + k * 0.3); node.position.set(...facing([0, tall * 0.95 - k * 0.3, -0.05], side * Math.sin(a) * r, Math.cos(a) * r)); node.rotation.set(LEAN, 0, i + k * 3); node.scale = some(0.10 * (0.6 + chance(i, 3)) * swell(k, 0.25, 0.5)); }, 1);
    },
  },

  // coins and gems lie about, and a black streak takes one after the other
  "nocthra-magpie": {
    seconds: 1.8, sound: "enterMagpie",
    stance(t, s) {
      const stops = [{ x: -1.9, z: -0.5, at: 0.24 }, ...LOOT, { x: 0, z: 0, at: 1.10 }], n = Math.min(stops.length - 2, Math.max(0, stops.findIndex(({ at }) => at > t) - 1)), a = stops[t > 1.1 ? stops.length - 2 : n], b = stops[t > 1.1 ? stops.length - 1 : n + 1], k = smooth(part(t, a.at, b.at)), land = t > 1.1 ? Math.exp(-(t - 1.1) * 7) : 0;
      s.seen = t > 0.24; s.x = mix(a.x, b.x, k); s.z = mix(a.z, b.z, k); s.y = 0.10 + 0.10 * Math.sin(k * Math.PI);
      s.turn = (b.x > a.x ? 0.9 : -0.9) * (1 - smooth(part(t, 1.0, 1.14))); s.lean = 0.35 * (1 - smooth(part(t, 1.02, 1.16))) - 0.15 * land;
      if (t > 1.02) { s.y = 0.45 * Math.sin(part(t, 0.99, 1.14) * Math.PI) * Number(t < 1.14) + 0.05 * Math.sin(part(t, 1.2, 1.42) * Math.PI); }
      s.size = 1 + 0.28 * (1 - smooth(part(t, 1.3, 1.7))); s.shade = t < 1.13 ? 0x141048 : null;
    },
    stage(s, { tall, quake }) {
      const things: [ShapeId, number, number][] = [["coin", 0xffffff, 0.27], ["shard", 0xff5a9c, 0.32], ["coin", 0xffffff, 0.24], ["shard", 0x5cf0c0, 0.32], ["cupgold", 0xffffff, 0.26], ["shard", 0x7cc8ff, 0.30], ["coin", 0xffffff, 0.28]], land = 1.14;
      s.dusk(0.75, 0, 1.7);
      s.lamp(0xffc86a, 9, 0.05, 1.8, [0, 0.9, 0.5]);
      pool(s, 0xc08a3c, 2.6, 0, 1.1, undefined, 0.55);
      things.forEach(([shape, color, size], i) => {
        const { x, z, at } = LOOT[i], a0 = (i / 7) * TAU;
        s.put(shape, color, i * 0.015, 1.76, (prop, _, t) => {
          const taken = smooth(part(t, at, at + 0.10)), fly = smooth(part(t, 0.98 + i * 0.012, land + 0.08)), out = fast(part(t, land, land + 0.2)), into = smooth(part(t, 1.46 + i * 0.012, 1.74)), a = a0 + (t - land) * 6.5 + into * 3, r = (0.36 + 0.24 * out) * (1 - into);
          const orbit: Point = [Math.cos(a) * r, tall * 0.62 + 0.10 * Math.sin(a * 2 + i) + into * 0.05, Math.sin(a) * r * 0.85];
          // while he carries it nobody sees it
          const size0 = t < at + 0.10 ? 1 - taken : fly;
          prop.node.position.set(...(t < 0.98 ? [x, 0.12 + 0.02 * Math.sin(t * 6 + i) + taken * 0.25, z] as Point : orbit)); prop.node.rotation.set(-0.7, t < 0.98 ? 0.5 * Math.sin(t * 4 + i) : t * 7 + i, 0.3 * Math.sin(i)); prop.node.scale = some(size * spring(part(t, i * 0.015, 0.2 + i * 0.015)) * size0 * (1 - into * 0.7));
        }, 0.35);
        s.many("star", PALE, 1, 0.04 + i * 0.03, at + 0.02, (node, _, k) => { node.position.set(x + 0.07, 0.24, z + 0.02); node.rotation.set(LEAN, 0, k * 2); node.scale = some(0.20 * Math.max(0, Math.sin(k * 9 + i))); }, 1);
        // the streak, black with an edge of blue
        const to = LOOT[i], from = i ? LOOT[i - 1] : { x: -1.9, z: -0.5, at: 0.24 };
        tracer(s, 0x6c8cff, [from.x, 0.16, from.z - 0.012], [to.x, 0.16, to.z - 0.012], from.at, from.at + 0.36, 1.5, 0.1); tracer(s, 0x1a1450, [from.x, 0.19, from.z], [to.x, 0.19, to.z], from.at, from.at + 0.30, 0.8, 0.1);
        rays(s, GOLD, 6, 0.32, at, at + 0.26, [x, 0.2, z], i);
      });
      const last = LOOT[6]; tracer(s, 0x6c8cff, [last.x, 0.16, last.z - 0.012], [0, 0.5, 0], last.at, last.at + 0.36, 1.5, 0.1); tracer(s, 0x1a1450, [last.x, 0.19, last.z], [0, 0.53, 0], last.at, last.at + 0.3, 0.8, 0.1);
      rain(s, "petal", 0x2c3c9c, 11, 0.5, 1.8, { radius: 1.0, high: 0.8, size: 0.13, sway: 0.12 });
      s.cue(land, () => quake(0.35));
      ring(s, GOLD, 1.9, land, 1.75); rays(s, 0xffe8a8, 13, 0.7, land, land + 0.4, [0, tall * 0.6, 0.05], 3); shock(s, 0x7c8cff, 0.7, land, land + 0.4);
      rays(s, PALE, 8, 0.45, 1.6, 1.8, [0, tall * 0.62, 0.12], 7);
    },
  },

  // a heavy book falls on the table and opens, all its letters spill out, and with them the one who lives in it
  "nocthra-worm": {
    seconds: 1.7, sound: "enterWorm",
    stance(t, s, { tall }) {
      const up = part(t, 0.56, 0.80), fall = part(t, 0.80, 1.02);
      s.seen = t > 0.56; s.y = t < 0.8 ? mix(-tall * 1.2, 0.42, fast(up)) : 0.42 * (1 - fall * fall); s.turn = -TAU * (1 - fast(part(t, 0.56, 0.98)));
      const hit = t > 1.02 ? Math.exp(-(t - 1.02) * 7) * Math.cos((t - 1.02) * 26) : 0; s.size = 1 - 0.13 * hit; s.lean = 0.14 * hit;
    },
    stage(s, { near, tall, quake }) {
      const slam = 0.2, open = 0.34, out = 0.56, size = 0.62;
      s.dusk(0.8, 0, 1.6);
      s.lamp(0xe0a0ff, 9, 0.3, 1.7, [0, 0.8, 0.5]);
      // two covers and two halves of its pages around one spine: the right half turns over to the left
      const angle = (t: number) => Math.PI * spring(part(t, open, open + 0.24)), high = (t: number) => 1.9 * (1 - part(t, 0, slam) ** 2) + 0.05 * Math.sin(part(t, slam, slam + 0.12) * Math.PI), sink = (t: number) => -0.26 * smooth(part(t, 1.2, 1.5));
      for (const [color, thick, over, y, turning] of [[0x5a34b8, 0.05, 1, 0.025, false], [0xc4acec, 0.08, 0.92, 0.085, false], [0xc4acec, 0.08, 0.92, 0.055, true], [0x6a3cc8, 0.05, 1, 0.12, true]] as const) {
        s.put("block", color, 0, 1.58, ({ node, material }, _, t) => {
          const a = turning ? angle(t) : 0, slide = size * 0.5 * smooth(part(t, open, open + 0.24)), x = size * 0.5 * over - size * 0.5 + slide, up = turning ? 0.125 : 0, h = turning ? y - 0.055 + 0.03 : y;
          const [dx, dy] = [size * 0.5 * over, h], hinge = -size * 0.5 + slide;
          node.position.set(turning ? hinge + dx * Math.cos(a) - dy * Math.sin(a) : x, high(t) + sink(t) + (turning ? Math.max(up * (1 - a / Math.PI) + 0.14 * (a / Math.PI), 0) + dx * Math.sin(a) + dy * Math.cos(a) : y), 0);
          node.rotation.set(0, 0, a); node.scale.set((size * over) / 0.8, thick / 0.8, (size * 1.3 * over) / 0.8);
          material.data.reveal = [-1, 2, 0.1, 1];
        });
      }
      s.cue(slam, () => quake(0.7)); s.cue(1.02, () => quake(0.25));
      shock(s, 0xc8a8ff, 1.2, slam, slam + 0.4, undefined, 0.2); ring(s, MIST, 1.8, slam, slam + 0.6); scatter(s, "bubble", 0xb8a0e0, 9, slam, slam + 0.6, [0, 0.05, 0], { size: 0.12, speed: 2.2, up: 0.5 });
      s.veil("wall", 0xffd8ff, open + 0.08, 1.2, ({ node, material }, k) => { node.position.set(0, 0.14, 0); node.scale.set(0.34 + 0.3 * k, 1.5 * fast(k / 0.3), 0.34 + 0.3 * k); material.alpha = 0.8 * swell(k, 0.2, 0.4); });
      // letters
      const ABC: [ShapeId, number, number][] = [["chevron", 0xffc85a, 0.17], ["hoop", 0xff8ae0, 0.20], ["tombcross", 0x9b6bff, 0.20], ["crescent", 0xe08aff, 0.12], ["star", 0xffd070, 0.20], ["link", 0xb07cff, 0.19]];
      ABC.forEach(([shape, color, big], n) => s.many(shape, color, 3, open + 0.14, 1.36, (node, i, k) => {
        const m = i * 6 + n, late = chance(m, 1) * 0.16, w = part(k, late, 1), a = (m / 18) * TAU * 3.1, r = (0.30 + 0.60 * chance(m, 2)) * fast(w * 1.3), y = 0.15 + (0.75 + 0.6 * chance(m, 3)) * fit(near, 0.5) * Math.sin(Math.min(1, w * 1.12) * Math.PI * 0.92);
        node.position.set(Math.sin(a) * r, some(y), Math.cos(a) * r * 0.75); node.rotation.set(shape === "hoop" ? LEAN + Math.PI / 2 : LEAN, 0.5 * Math.sin(w * 7 + m), Math.sin(w * 5 + m) * 0.6); node.scale = some(big * smooth(w / 0.1) * (1 - smooth((w - 0.8) / 0.2)));
      }, 0.5));
      // what's left in it are a few lines
      s.many("block", 0x7a5cc0, 12, open + 0.24, 1.48, (node, i, k, t) => { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), long = (row === 5 ? 0.45 : 0.8 + 0.2 * chance(i, 8)) * size * 0.9; node.position.set(side * size * 0.52 - (size * 0.9 - long) * 0.4, 0.158 + sink(t), (row - 2.5) * 0.115); node.rotation.set(0, 0, 0); node.scale.set(some(long * smooth((k - row * 0.05) / 0.2)), 0.012, 0.03); });
      // and pages
      s.many("block", 0xcdb8f0, 6, open + 0.12, 1.5, (node, i, k) => { const w = part(k, chance(i, 4) * 0.2, 1), a = (i / 9) * TAU + 0.4, r = 0.95 * fast(w) * (0.6 + 0.5 * chance(i, 5)); node.position.set(Math.sin(a) * r, 0.12 + 1.25 * fit(near, 0.45) * Math.sin(w * Math.PI * 0.95) * (0.6 + 0.5 * chance(i, 6)), Math.cos(a) * r * 0.75); node.rotation.set(LEAN + Math.sin(w * 8 + i) * 0.7, Math.sin(w * 6 + i * 2) * 0.8, w * 4 + i); node.scale.set(0.22 * smooth(w / 0.1) * (1 - smooth((w - 0.85) / 0.15)) + 0.001, 0.29 * smooth(w / 0.1) * (1 - smooth((w - 0.85) / 0.15)) + 0.001, 0.012); }, 0.2);
      rays(s, MIST, 11, 0.7, out, out + 0.35, [0, 0.35, 0.05], 5);
      // caps go up, as on the last day of school
      range(5).forEach((i) => {
        const x = [-0.62, -0.26, 0.04, 0.38, 0.72][i], from = 0.78 + [0.10, 0.03, 0, 0.12, 0.05][i], up = [0.62, 0.95, 1.35, 0.78, 1.05][i];
        const cap = (shape: ShapeId, color: number, scale: Point, off: number) => s.many(shape, color, 1, from, 1.66, (node, _, k) => { const y = tall * 0.95 + up * fit(near, 0.42) * 4 * k * (1 - k) * 0.9 - 0.25 * k, turn = k * (i % 2 ? 7 : -7); node.position.set(x * (0.25 + fast(k)), y + off, 0.05 - (i % 2) * 0.12); node.rotation.set(0.5 * Math.sin(k * 11 + i), turn, 0.5 * Math.cos(k * 9 + i * 2)); const z = smooth(k / 0.1) * (1 - smooth((k - 0.82) / 0.18)); node.scale.set(some(scale[0] * z), some(scale[1] * z), some(scale[2] * z)); }, 0.15);
        cap("block", 0x7c50e0, [0.32, 0.035, 0.32], 0); cap("cupgold", 0xffffff, [0.05, 0.10, 0.05], 0.03); cap("block", 0x4a2ca0, [0.17, 0.10, 0.17], -0.045);
      });
    },
  },

  // the storm gathers stones over the hole he opened, lightning strikes his moon as it comes up, and he stands on it. Three times the sky answers his hand,
  // then he steps down. Where the moon is already up he comes to the dock, in the same lightning but without it
  "nocthra-doctor": {
    seconds: 3.1, sound: "enterDoctor",
    stance(t, s, { near, dark }) {
      const top = dark ? 1 - smooth(part(t, 2.42, 2.78)) : 0, hit = t > STRIKE ? Math.exp(-(t - STRIKE) * 6) : 0, land = dark && t > 2.78 ? Math.exp(-(t - 2.78) * 9) * (1 - part(t, 2.95, 3.1)) : 0, hand = t > 1.75 ? Math.exp(-((t - 1.75) % 0.2) * 9) * (1 - part(t, 2.34, 2.42)) : 0;
      s.seen = t > STRIKE; s.shade = t < STRIKE + 0.09 ? 0xe8d8ff : t < STRIKE + 0.34 ? 0x2a1258 : null;
      s.y = (MOON_TOP + 0.13 * swell(part(t, 2.42, 2.78), 0.3, 0.6)) * Math.min(1, top * 1.6) + 0.16 * hit; s.z = toMoon(near) * top;
      s.size = 1 + 0.16 * hit + 0.05 * hand - 0.07 * land; s.lean = -0.10 * hand - 0.12 * hit;
    },
    stage(s, { near, tall, quake, dark }) {
      const z = dark ? toMoon(near) : 0, y = dark ? MOON_TOP : 0, feet: Point = [0, y, z], heart: Point = [0, y + tall * 0.62, z + 0.1], sky = 2.3 * fit(near, 0.62);
      s.dusk(dark ? 0.9 : 1.15, 0, 3.0);
      s.lamp(0xa060ff, 9, 0.2, STRIKE, [0, 0.5, z]); s.lamp(0xd8c0ff, 20, STRIKE, STRIKE + 0.5, [0, y + 0.9, z + 0.3]); s.lamp(0xa060ff, 11, STRIKE + 0.4, 2.9, [0, y + 0.7, z + 0.5]);
      // without his moon a hole of his own opens under him
      if (!dark) { plate(s, "vortex", 0xb060ff, 0x1c0a50, 0, 2.3, [0, 0.045, 0], (t, k) => ({ size: 1.5 * spring(part(t, 0.05, 0.5)), open: 0.95 * (1 - smooth((k - 0.8) / 0.2)), alpha: 1 - smooth((k - 0.82) / 0.18) }), true); }
      // stones rise, circle faster and closer, and burst away as he comes
      for (const [n, color, size] of [[0, 0x3a2a60, 0.13], [1, 0x6a4aa8, 0.08]] as const) {
        s.many("block", color, n ? 16 : 11, 0.12, 1.95, (node, i, _, t) => {
          const count = n ? 16 : 11, up = smooth(part(t, 0.12 + chance(i, n) * 0.4, 1.1)), gone = Math.max(0, t - STRIKE), out = (0.66 + 0.22 * chance(i, n + 2)) * (1 - 0.35 * part(t, 0.5, STRIKE)) + gone * (1.5 + chance(i, n + 3)), a = (i / count) * TAU + n + t * (1.4 + 1.9 * part(t, 0.3, STRIKE)) - gone * 2;
          const high = (0.12 + up * (0.3 + 0.75 * chance(i, n + 4)) * fit(near, 0.72)) + gone * (1.3 + chance(i, n + 5)) - 4.2 * gone * gone;
          node.position.set(Math.cos(a) * out, Math.max(0.03, high), z + Math.sin(a) * out * 0.8); node.rotation.set(t * 3 + i, t * 2 + i, i); node.scale = some(size * (0.6 + 0.8 * chance(i, n + 6)) * up * (1 - smooth(part(t, 1.7, 1.95))));
        }, 0.15);
      }
      s.many("ray", LILAC, 16, 0.25, STRIKE, (node, i, _, t) => { const way = (t * 1.9 + chance(i, 7)) % 1, a = chance(i, 8) * TAU, r = 0.50 * chance(i, 9) ** 0.5; node.position.set(Math.cos(a) * r, 0.05 + way * 0.95 * fit(near, 0.7), z + Math.sin(a) * r * 0.8); node.rotation.set(-0.1, 0, 0); node.scale.set(1.1, some(0.34 * Math.sin(way * Math.PI) * part(t, 0.25, 0.9)), 1); }, 1);
      for (const beat of [0.14, 0.38, 0.62, 0.86]) { s.cue(beat, () => quake(0.22 + beat * 0.25)); ring(s, VIOLET, 1.3 + beat * 0.8, beat, beat + 0.5, [0, 0.05, z]); }

      // the bolt, with two thinner ones that lean in from the sides
      bolt(s, 0xffffff, [0.35, sky, z - 0.35], feet, STRIKE - 0.03, STRIKE + 0.3, 1, 1.0); bolt(s, 0xb48cff, [0.38, sky, z - 0.37], feet, STRIKE - 0.02, STRIKE + 0.42, 1, 1.9);
      bolt(s, 0xd8c4ff, [-1.15, sky * 0.9, z - 0.45], [-0.06, y + 0.02, z], STRIKE + 0.05, STRIKE + 0.34, 4, 1.1); bolt(s, 0xd8c4ff, [1.3, sky * 0.82, z - 0.1], [0.06, y + 0.02, z], STRIKE + 0.1, STRIKE + 0.4, 9, 1.1);
      plate(s, "sun", 0xffffff, 0x8a4cff, STRIKE - 0.02, STRIKE + 0.36, [0, y + 0.25, z], (_, k) => ({ size: 0.6 + 1.5 * fast(k), open: 0.95, alpha: 1 - smooth(k) }));
      s.cue(STRIKE, () => quake(1));
      ring(s, 0xffffff, 1.9, STRIKE, STRIKE + 0.5, [0, 0.06, z]); ring(s, VIOLET, 2.9, STRIKE + 0.04, STRIKE + 0.85, [0, 0.055, z]); shock(s, LILAC, 1.05, STRIKE, STRIKE + 0.45, [0, 0.04, z], 0.2);
      scatter(s, "shard", 0xc8a0ff, 20, STRIKE, STRIKE + 0.85, [0, y + 0.08, z], { speed: 1.7, size: 0.13, up: 1.9, glow: 0.9 });

      // his hand goes up, and each time lightning runs out of him in an arc, and a band of light turns around him
      [1.75, 1.95, 2.15].forEach((at, n) => {
        const side = n === 1 ? 1 : -1;
        bolt(s, 0xe8dcff, [heart[0] - side * 0.10, heart[1], heart[2]], facing(heart, -side * (0.62 + 0.1 * n), 0.42 + 0.12 * n), at, at + 0.26, n * 5 + 2, 0.9);
        bolt(s, 0xb48cff, [heart[0] + side * 0.10, heart[1], heart[2]], facing(heart, side * 0.66, 0.20 + 0.2 * n), at + 0.03, at + 0.28, n * 5 + 4, 0.7);
        s.put("swirl", n === 2 ? MIST : LILAC, at, at + 0.55, ({ node, material }, k) => { const wide = (0.30 + n * 0.07) * (0.7 + 0.5 * fast(k)); node.position.set(0, y + tall * (0.30 + n * 0.16), z); node.rotation.set(0, n * 2.1 + k * 5 * side, 0); node.scale.set(wide, some(tall * 0.5), wide); material.data.reveal = [k > 0.45 ? smooth((k - 0.45) / 0.55) * 1.12 - 0.05 : -1, smooth(k / 0.3) * 1.12, 1, 1]; }, 1);
        ring(s, VIOLET, 1.0 + n * 0.3, at, at + 0.45, [0, Math.max(0.05, y * 0.3), z]);
        s.cue(at, () => quake(0.3));
      });
      if (dark) {
        ring(s, LILAC, 0.9, 2.76, 3.08); shock(s, VIOLET, 0.42, 2.76, 3.04, undefined, 0.1); scatter(s, "shard", 0x8a5ad8, 7, 2.76, 3.08, [0, 0.04, 0], { speed: 0.8, size: 0.07, up: 0.8 });
        s.cue(2.78, () => quake(0.45));
      }
    },
  },

  // three beats of a drum, his banners stand, his bones come back to him, and the fire in his hands lights up all of it
  "nocthra-shogun": {
    seconds: 2.4, sound: "enterGasha",
    stance(t, s) {
      const lit = t > 1.62 ? Math.exp(-(t - 1.62) * 5) : 0;
      s.seen = t > 1.36; s.shade = t < 1.60 ? 0x1c0c40 : null; s.size = 0.9 + 0.1 * smooth(part(t, 1.36, 1.56)) + 0.07 * lit; s.lean = -0.12 * lit; s.x = 0.008 * Math.sin(t * 85) * part(t, 1.3, 1.6) * Number(t < 1.62);
    },
    stage(s, { near, tall, quake }) {
      const fire = 1.62, crown = 1.44;
      s.dusk(1.2, 0, 2.35);
      s.lamp(0xc86aff, 13, 1.2, 2.4, [0, 0.8, 0.5]);
      // the banners, a pair with each beat, from the back to the front
      BEATS.forEach((beat, row) => {
        for (const side of [-1, 1]) {
          const at: Point = [side * (0.62 + row * 0.24), 0, (near > 0 ? -0.50 : -0.16) + row * 0.36], high = 1.02 * fit(near, 0.72), up = (t: number) => spring(part(t, beat, beat + 0.24)), wave = (t: number) => side * (0.05 * Math.sin(t * 5 + row) + (t > fire ? 0.38 * Math.exp(-(t - fire) * 5) * Math.sin((t - fire) * 14 + 0.6) : 0)), end = 2.36 - row * 0.05;
          s.put("bar", 0xc89a4c, beat, end, (prop, k, t) => { prop.node.position.set(at[0], high * 0.5 * up(t) - 0.02, at[2]); prop.node.rotation.set(-0.12, 0, -side * 0.05); prop.node.scale.set(0.14, some(high * up(t)), 0.2); leave(prop, k, 0.72, 0.6); });
          s.put("cloth", row === 1 ? 0xb03cc8 : 0x6a34d8, beat + 0.03, end, (prop, k, t) => { prop.node.position.set(at[0] + side * 0.13, high * 0.60 * up(t), at[2] + 0.01); prop.node.rotation.set(-0.12, wave(t), -side * 0.05); prop.node.scale.set(0.25, some(0.70 * high * up(t)), 1); leave(prop, k, 0.66, 0.9); }, 0.2);
          s.many("luna", 0xffffff, 1, beat + 0.08, end - 0.3, (node, _, k, t) => { node.position.set(at[0] + side * 0.13, high * 0.74 * up(t), at[2] + 0.09); node.rotation.set(-0.12, wave(t), 0); node.scale = some(0.17 * up(t) * (1 - smooth((k - 0.86) / 0.14))); }, 0.5);
          // each catches fire
          s.many("flame", row === 1 ? 0xff7af0 : 0xb07cff, 3, fire + 0.03 + row * 0.03, end, (node, i, k, t) => { node.position.set(at[0] + side * (0.04 + i * 0.09), high * (0.34 + 0.25 * i) + k * 0.25, at[2] + 0.06); node.rotation.set(LEAN * 0.6, 0, 0.2 * Math.sin(t * 17 + i)); node.scale = some((0.30 + 0.05 * Math.sin(t * 21 + i * 2)) * swell(k, 0.2, 0.4)); }, 1);
        }
        s.cue(beat, () => quake(0.35 + row * 0.12));
        ring(s, row === 2 ? 0xe0a0ff : VIOLET, 1.6 + row * 0.5, beat, beat + 0.6); shock(s, 0x9a6cff, 0.7 + row * 0.2, beat, beat + 0.34, undefined, 0.14);
      });
      // his bones: where each belongs, how it's turned and how long it is
      const limbs: [number, number, number, number][] = [[-0.13, 0.12, 0.25, 0.30], [0.13, 0.12, -0.25, 0.30], [0, 0.34, 0, 0.24], [0, 0.50, 0, 0.24], [-0.26, 0.56, 0.8, 0.26], [0.26, 0.56, -0.8, 0.26], [-0.36, 0.36, 0.1, 0.26], [0.36, 0.36, -0.1, 0.26], [-0.14, 0.66, 1.4, 0.22], [0.14, 0.66, -1.4, 0.22]];
      const fly = (i: number, t: number) => { const from = 0.54 + chance(i, 1) * 0.12, home = 0.94 + (i % 10) * 0.02, k = part(t, from, home) ** 1.7, a = (i / 10) * TAU + 0.5; return { k, seen: smooth((t - from) / 0.08) * (1 - smooth((t - 1.48) / 0.12)), start: [Math.cos(a) * 1.9, 0.25 + 1.1 * chance(i, 2), Math.sin(a) * 1.25] as Point }; };
      const place = (node: Mesh3D, i: number, t: number, end: number, thick: number, long: number) => {
        const [x, y, turn, size] = limbs[i], { k, seen, start } = fly(i, t), [px, py, pz] = between(start, facing([0, tall * 0.10, 0.08], x * (0.4 + tall), y * (0.10 + tall)), k), a = turn + (1 - k) * (9 + i % 3), l = size * mix(1.1, 0.35 + tall * 0.8, k);
        node.position.set(...facing([px, py, pz], -Math.sin(a) * end * l * 0.5, Math.cos(a) * end * l * 0.5)); node.rotation.set(LEAN, 0, a); node.scale.set(some(thick * seen * mix(1, 0.7, k)), some((long || l) * seen), some(thick * seen * mix(1, 0.7, k)));
      };
      s.many("bar", 0xf0e8d8, 10, 0.54, 1.6, (node, i, _, t) => place(node, i, t, 0, 0.26, 0), 0.25);
      for (const end of [-1, 1]) { s.many("shard", 0xfff8e8, 10, 0.54, 1.6, (node, i, _, t) => place(node, i, t, end, 0.34, 0.12), 0.35); }
      s.many("crescent", 0xf0e8d8, 6, 0.6, 1.6, (node, i, _, t) => { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), home = 1.0 + i * 0.025, k = part(t, home - 0.4, home) ** 1.6, [x, y, z] = between([side * 1.7, 1.0 - row * 0.3, -0.5 + row * 0.5], facing([0, tall * 0.12, 0.08], side * 0.02, (0.38 + row * 0.10) * (0.10 + tall)), k), size = mix(0.17, 0.12, k) * smooth((t - home + 0.4) / 0.08) * (1 - smooth((t - 1.46) / 0.12)); node.position.set(x, y, z); node.rotation.set(LEAN, 0, (side > 0 ? 0 : Math.PI) + (1 - k) * 8 * side); node.scale.set(some(size), some(size * 0.7), 1); }, 0.25);
      // the helmet comes last
      s.put("kabuto", 0xffffff, 1.1, 1.66, (prop, k, t) => { const down = part(t, 1.14, crown) ** 2, bounce = 0.05 * Math.sin(part(t, crown, crown + 0.12) * Math.PI); prop.node.position.set(0, mix(2.0 * fit(near, 0.6), tall * 1.02, down) + bounce, mix(-0.3, 0.02, down)); prop.node.rotation.set(-0.45, (1 - down) * 4, 0); prop.node.scale = some((0.18 + tall * 0.5) * smooth(k / 0.15)); leave(prop, k, 0.86, 0.5); });
      s.cue(crown, () => quake(0.3)); rays(s, GOLD, 7, 0.4, crown, crown + 0.22, [0, tall * 1.05, 0.1], 2);
      // the fire
      for (const side of [-1, 1]) {
        const palm = facing([0, tall * 0.42, 0.2], side * 0.31, 0);
        s.many("flame", side < 0 ? 0xb45cff : 0xe070ff, 4, fire - 0.05, 2.34, (node, i, k, t) => { const big = (i ? 0.24 : 0.46) * spring(k / 0.16) * (1 - smooth((k - 0.5) / 0.5)); node.position.set(palm[0] + (i ? 0.09 * Math.sin(t * 9 + i * 2.1) : 0), palm[1] + big * 0.42 + (i ? i * 0.12 : 0), palm[2] - i * 0.01); node.rotation.set(LEAN * 0.7, 0, 0.16 * Math.sin(t * 19 + i * 2)); node.scale.set(some(big * 0.9), some(big * (1.2 + 0.2 * Math.sin(t * 23 + i))), some(big * 0.9)); }, 1);
        glow(s, 0xd070ff, fire - 0.05, 2.38, (t, k) => ({ at: [palm[0], palm[1] + 0.1, palm[2] - 0.05], size: 1.0 + 0.08 * Math.sin(t * 25), alpha: 0.9 * swell(k, 0.1, 0.4) }));
        rays(s, 0xffe0ff, 9, 0.5, fire, fire + 0.32, palm, side + 4);
      }
      s.cue(fire, () => quake(0.9));
      ring(s, 0xf0c0ff, 3.2, fire, 2.3); ring(s, VIOLET, 2.2, fire + 0.08, 2.35); shock(s, 0xb45cff, 1.5, fire, fire + 0.55, undefined, 0.32);
      scatter(s, "flame", 0xc87cff, 12, fire, 2.38, [0, 0.2, 0.05], { size: 0.13, speed: 1.9, up: 1.4, glow: 1 });
      rain(s, "star", 0xe0b0ff, 12, 1.75, 2.4, { radius: 1.0, high: 1.1, size: 0.08, glow: 1 });
    },
  },

  // the most terrible shadow there ever was, and the one who throws it. It isn't quite as quick as he is
  "nocthra-mofu": {
    seconds: 2.3, sound: "enterKage",
    stance(t, s, { near }) {
      const come = part(t, 0.92, 1.28), jump = part(t, 1.40, 1.68), hit = t > 1.68 ? Math.exp(-(t - 1.68) * 7) * Math.cos((t - 1.68) * 24) : 0;
      s.seen = t > 0.92; s.z = -0.34 * (1 - smooth(come)); s.y = 0.09 * Math.abs(Math.sin(come * Math.PI * 3)) + 0.42 * fit(near, 0.55) * Math.sin(jump * Math.PI); s.size = (0.72 + 0.28 * smooth(come)) * (1 - 0.10 * hit); s.turn = 0.35 * Math.sin(come * Math.PI * 3) * (1 - come); s.lean = 0.10 * hit - 0.2 * Math.sin(jump * Math.PI);
    },
    stage(s, { near, quake }) {
      // how the shadow moves: it grows, growls, jumps too late, sees that, and slips away under him
      const g = near > 0 ? 0.74 : 0.54, up = (t: number) => spring(part(t, 0.12, 0.62)) * (1 - smooth(part(t, 2.0, 2.26))), leap = (t: number) => 0.34 * Math.sin(part(t, 1.72, 1.98) * Math.PI), growl = (t: number) => swell(part(t, 0.56, 0.98), 0.3, 0.6);
      const spot = (t: number, x: number, y: number, front = 0): Point => { const k = up(t), shake = growl(t) * 0.012 * Math.sin(t * 70), [px, py, pz] = facing([0, 0.40 * fit(near, 0.7), -0.42 * fit(near, 0.7)], (x * (0.72 + 0.28 * k) + shake) * g, ((y + 0.45) * k - 0.45 + leap(t)) * g); return [px, py, pz + front]; };
      s.dusk(1.2, 0, 2.2);
      s.lamp(0xc070ff, 9, 0.1, 2.3, [0, 1.1, 0.4]);
      glow(s, 0xb04cff, 0, 2.25, (t, k) => ({ at: facing([0, 0.42, -0.56], 0, near > 0 ? 0.42 : -0.02), size: 2.6 * g * (0.7 + 0.3 * fast(k * 3)), alpha: 0.95 * swell(k, 0.15, 0.82) }));
      s.pool(0xf0b0ff, 0.05, 2.2, ({ node, material }, k) => { node.position.set(...facing([0, 0.42, -0.55], 0, near > 0 ? 0.40 : -0.02)); node.rotation.set(LEAN, 0, 0); node.scale = 2.65 * g; material.alpha = 0.55 * swell(k, 0.2, 0.75); }, 1, 0.02);
      const dark = 0x0a0418, solid = (shape: ShapeId, count: number, move: (node: Mesh3D, i: number, t: number) => void, color = dark, from = 0.1, to = 2.26, lit = 0) => s.many(shape, color, count, from, to, (node, i, _, t) => { move(node, i, t); const { x, y, z } = node.scale; node.scale.set(x * g, y * g, z * g); }, lit);
      solid("disc", 1, (node, _, t) => { node.position.set(...spot(t, 0, 0.18)); node.rotation.set(LEAN, 0, 0); node.scale.set(0.66, some(0.60 * up(t)), 1); });
      // its mane, which never keeps still
      solid("plate", 22, (node, i, t) => { const a = -2.3 + (i / 21) * 4.6, r = 0.62 + 0.03 * Math.sin(t * 9 + i * 2); node.position.set(...spot(t, Math.sin(a) * r, 0.16 + Math.cos(a) * r * 0.92, -0.004)); node.rotation.set(LEAN, 0, -a + 0.12 * Math.sin(t * 6 + i)); node.rotation.z += Math.PI; node.scale.set(0.30, some((0.42 + 0.15 * (i % 3) + 0.12 * growl(t)) * up(t)), 0.1); });
      // the horns of its helmet
      for (const side of [-1, 1]) { solid("thorn", 1, (node, _, t) => { node.position.set(...spot(t, side * 0.40, 0.92, 0.002)); node.rotation.set(LEAN, 0, side * -0.42); node.scale.set(-side * 1.15, some(0.80 * up(t)), 0.3); }); }
      // eyes that find him, and are startled
      const wide = (t: number) => smooth(part(t, 1.50, 1.60)), blink = (t: number) => smooth(part(t, 0.44, 0.60)) * (1 - 0.94 * swell(part(t, 1.20, 1.34), 0.4, 0.6));
      for (const side of [-1, 1]) {
        solid("disc", 1, (node, _, t) => { const w = wide(t); node.position.set(...spot(t, side * 0.25, 0.34, 0.02)); node.rotation.set(LEAN, 0, side * 0.42 * (1 - w)); node.scale.set(mix(0.17, 0.145, w), some(mix(0.085, 0.15, w) * blink(t) * up(t)), 1); }, 0xffc84c, 0.42, 2.2, 1);
        solid("disc", 1, (node, _, t) => { const w = wide(t), look = mix(0, -0.05, smooth(part(t, 1.1, 1.3))); node.position.set(...spot(t, side * 0.25 - side * 0.03 * (1 - w), 0.34 + look, 0.03)); node.rotation.set(LEAN, 0, 0); node.scale.set(mix(0.032, 0.05, w), some(mix(0.075, 0.05, w) * blink(t) * up(t)), 1); }, 0x2a0c14, 0.42, 2.2, 0);
        glow(s, 0xffa83c, 0.42, 2.15, (t, k) => ({ at: spot(t, side * 0.25, 0.34, 0.05), size: 0.55 * g, alpha: 0.32 * swell(k, 0.1, 0.8) }));
      }
      // its mouth
      solid("disc", 1, (node, _, t) => { node.position.set(...spot(t, 0, -0.13, 0.015)); node.rotation.set(LEAN, 0, 0); node.scale.set(0.42, some(0.02 + 0.22 * growl(t)), 1); }, 0x7a1c5c, 0.56, 1.44, 0.4);
      solid("spike", 9, (node, i, t) => { const x = (i - 4) * 0.085, bite = 0.22 * growl(t) + 0.10 * smooth(part(t, 0.6, 0.7)) * (1 - smooth(part(t, 1.34, 1.44))); node.position.set(...spot(t, x, -0.14 + (i % 2 ? -0.5 : 0.5) * bite * (1.1 - 1.8 * Math.abs(x)), 0.025)); node.rotation.set(LEAN, 0, i % 2 ? 0 : Math.PI); node.scale.set(0.34 * Number(bite > 0.01) + 0.001, some(bite * 0.86), 0.1); }, 0xffd890, 0.56, 1.44, 0.9);
      s.cue(0.66, () => quake(0.7)); ring(s, 0xd08aff, 2.8, 0.64, 1.3);
      rays(s, 0xe0b0ff, 15, 1.0, 0.64, 1.0, facing([0, 0.40, -0.55], 0, 0.3), 5);
      wind(s, "flame", 0x8a4ce8, 12, 0.1, 1.1, { radius: 0.85, high: 1.3, size: 0.17, turns: 0.4, at: [0, 0, -0.75 * g], glow: 0.7 });
      // he lands, and then it does
      s.cue(1.68, () => quake(0.15)); ring(s, 0xffd8ff, 1.2, 1.68, 2.2); scatter(s, "star", 0xffd890, 9, 1.68, 2.3, [0, 0.12, 0.05], { size: 0.13, speed: 1.4, up: 1.3, glow: 1 });
      s.cue(1.98, () => quake(0.4)); shock(s, 0x8a4ce8, 1.2, 1.97, 2.28, undefined, 0.2);
      // what's left of it hides under his feet
      pool(s, 0x7a3ce0, 1.3, 1.95, 2.3); s.many("star", 0xd0a0ff, 12, 1.98, 2.3, (node, i, k) => { const a = (i / 12) * TAU + k * 3, r = 0.8 * (1 - k); node.position.set(Math.cos(a) * r, 0.06 + 0.3 * chance(i, 1) * (1 - k), Math.sin(a) * r * 0.8); node.rotation.set(LEAN, 0, a); node.scale = some(0.12 * swell(k, 0.2, 0.6)); }, 1);
    },
  },
} satisfies Record<string, Entrance>;
