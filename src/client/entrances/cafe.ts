/** How the rares and super rares of the café from the first seven centuries come to the table. The rules for them are in `VFX_ART_GUIDE.md` under "Entrances". */
import { chance, column, facing, pool, rain, rays, ring, scatter, shock, slash, swirl, wind } from "../spellBlocks.js";
import type { Point } from "../spellShapes.js";
import { LEAN, fast, smooth, spring, swell } from "../spellStage.js";
import { GOLD, PALE, TAU, between, leave, part, plate, range, type Entrance } from "./craft.js";

const COFFEE = 0xa8623a, CREMA = 0xffc98a, REACTOR = 0xf06af0, STONE = 0x8e82b8, COLD = 0xa8f4ff, ROSE = 0xf060c0;
/** The four Mofus Chubei calls: who comes first, and where each one lands around him. */
const HERD: { color: number; deep: number; at: Point; land: number }[] = [
  { color: 0xff6a3c, deep: 0xa8243c, at: [-0.62, 0, 0.30], land: 1.50 }, { color: 0x5ab4ff, deep: 0x2c4fc8, at: [0.62, 0, 0.30], land: 1.64 },
  { color: 0x7ae060, deep: 0x23804c, at: [-0.74, 0, -0.26], land: 1.78 }, { color: 0xb07aff, deep: 0x4a22a0, at: [0.74, 0, -0.26], land: 1.92 },
];

/** How high up the golem is put together: less on the far side, where the picture ends sooner. */
const aloft = (near: number) => (near > 0 ? 0.78 : 0.24);

export const CAFE = {
  // coffee whirls up into a storm. He comes down in the middle of it, spinning, stops dead, and cuts it apart with two strokes
  "cafe-barista": {
    seconds: 2.2, sound: "enterBarista",
    stance(t, s) {
      const down = part(t, 0.42, 0.92), cut = t > 1.12 ? Math.exp(-(t - 1.12) * 6) : 0, squat = Math.sin(Math.PI * part(t, 0.92, 1.12));
      s.seen = t > 0.42; s.y = 1.35 * (1 - down * down); s.turn = -TAU * 2 * (1 - fast(down)) + 0.55 * cut; s.size = 1 - 0.09 * squat; s.lean = 0.16 * squat - 0.14 * cut;
    },
    stage(s, { tall, quake }) {
      const cut = 1.12, chest: Point = [0, tall * 0.56, 0.1];
      s.dusk(0.85, 0, 1.95);
      s.lamp(0xffb060, 9, 0.05, 2.1, [0, 1.0, 0.5]);
      plate(s, "vortex", CREMA, 0x5a2a18, 0, 1.5, [0, 0.04, 0], (t, k) => ({ size: 1.9 * spring(t / 0.45), open: 0.95 * (1 - smooth((k - 0.76) / 0.24)), alpha: 1 - smooth((k - 0.8) / 0.2) }), true);
      // the storm: four bands around each other, wider at the top
      range(4).forEach((i) => swirl(s, i % 2 ? CREMA : COFFEE, 0.06 + i * 0.07, 1.26 + i * 0.03, { radius: 0.36 + i * 0.1, high: 0.75 + i * 0.28, turn: i * 1.7, spinning: 11 - i, glow: i % 2 ? 0.8 : 0.35 }));
      wind(s, "bean", 0xffffff, 18, 0.05, 1.2, { radius: 0.72, high: 1.5, size: 0.13, turns: 1.6 });
      s.cue(0.92, () => quake(0.55));
      shock(s, CREMA, 1.0, 0.9, 1.4);
      // two strokes, and what's left of the storm flies off to both sides
      slash(s, PALE, 0.68, cut, cut + 0.36, chest, -0.62, 1.25); slash(s, CREMA, 0.76, cut + 0.1, cut + 0.44, chest, 3.75, 1.25);
      s.cue(cut, () => quake(0.5));
      rays(s, PALE, 11, 0.85, cut, cut + 0.4, chest, 4);
      for (const side of [-1, 1]) { s.many("drop", COFFEE, 9, cut + 0.02, cut + 0.72, (node, i, k) => { const t = k * 0.7, up = 0.9 + 1.1 * chance(i, 3), out = (1.1 + 1.3 * chance(i, side + 4)) * side; node.position.set(side * (0.1 + 0.3 * chance(i, 8)) + out * t, Math.max(0.03, chest[1] + 0.35 * chance(i, 9) - 0.1 + up * t - 3.4 * t * t), 0.1 + (chance(i, 6) - 0.4) * t); node.rotation.set(LEAN, 0, -side * (0.7 + 2.2 * k)); node.scale = Math.max(0.001, (0.09 + 0.09 * chance(i, 7)) * smooth(k / 0.1) * (1 - smooth((k - 0.6) / 0.4))); }, 0.5); }
      scatter(s, "bean", 0xffffff, 12, cut, 2.0, chest, { size: 0.13, speed: 1.7, up: 1.7, seed: 6 });
      ring(s, CREMA, 2.6, cut + 0.04, 1.8);
      // a thread of steam to finish, as over a fresh cup
      column(s, 0xffe8d0, 0.26, 1.25, 1.36, 2.18, [0, 0.03, -0.1], 0.5);
    },
  },

  // a reactor lights up in the air and pulls stones out of the dark until they're him. Then he drops
  "cafe-golem": {
    seconds: 2.3, sound: "enterGolem",
    stance(t, s, { near }) {
      const built = part(t, 0.72, 1.06), fall = part(t, 1.2, 1.42), hit = t > 1.42 ? Math.exp(-(t - 1.42) * 7) : 0;
      s.seen = t > 0.72; s.y = aloft(near) * (1 - fall * fall); s.size = 0.55 + 0.45 * spring(built) - 0.07 * hit; s.x = 0.012 * Math.sin(t * 85) * Number(t < 1.2) * built; s.turn = 0.7 * (1 - smooth(built)); s.lean = 0.12 * hit; s.shade = t < 1.0 ? 0x4a1c78 : null;
    },
    stage(s, { near, tall, quake }) {
      const core: Point = [0, aloft(near) + tall * 0.5, 0], land = 1.42;
      s.dusk(1.05, 0, 2.05);
      s.lamp(REACTOR, 11, 0.05, 2.2, [0, 1.3, 0.6]);
      plate(s, "vortex", 0xffa0ff, 0x4a1c9c, 0.05, 1.2, [core[0], core[1], core[2] - 0.2], (t) => ({ size: 1.7 * spring((t - 0.05) / 0.4) * (1 - 0.7 * smooth((t - 0.85) / 0.35)), open: 0.9, alpha: 1 - smooth((t - 0.95) / 0.25) }));
      plate(s, "sun", 0xffb0ff, 0x9a2ae0, 0, 0.98, core, (t) => ({ size: (0.16 + 0.42 * smooth(t / 0.8)) * (1 + 0.08 * Math.sin(t * 34)), open: 0.95, alpha: 1 - smooth((t - 0.8) / 0.18) }));
      // every stone has its own way in, and the last ones are the largest
      s.many("boulder", STONE, 22, 0.08, 1.04, (node, i, _, t) => {
        const from = 0.08 + 0.42 * (i / 22), way = part(t, from, from + 0.52), near = way * way, a = (i / 22) * TAU * 3 + near * 2.6, r = 1.75 * (1 - near) + 0.16, h = (chance(i, 2) - 0.6) * 1.1 * (1 - near);
        node.visible &&= way > 0 && way < 1; node.position.set(core[0] + Math.cos(a) * r, Math.max(0.06, core[1] + h), core[2] + Math.sin(a) * r * 0.75); node.rotation.set(t * 4 + i, t * 3, i); const size = Math.max(0.001, (0.12 + 0.14 * (i / 22)) * smooth(way / 0.2)); node.scale.set(size * (0.8 + 0.5 * chance(i, 6)), size, size * (0.8 + 0.5 * chance(i, 7)));
      });
      s.many("ray", REACTOR, 14, 0.15, 0.95, (node, i, _, t) => { const way = (t * 2.3 + chance(i, 5)) % 1, a = (i / 14) * TAU, r = 1.1 * (1 - way) + 0.14; node.position.set(...facing(core, Math.cos(a) * r, Math.sin(a) * r)); node.rotation.set(LEAN, 0, a - Math.PI / 2); node.scale.set(1.2, Math.max(0.001, 0.26 * Math.sin(way * Math.PI)), 1); }, 1);
      rays(s, 0xffd8ff, 13, 1.0, 0.98, 1.4, core, 3); ring(s, REACTOR, 1.9, 0.98, 1.45, core);
      s.cue(land, () => quake(1));
      shock(s, REACTOR, 1.6, land, land + 0.62, undefined, 0.36); shock(s, PALE, 1.0, land, land + 0.4, undefined, 0.2);
      for (const [i, size] of [2.2, 3.3].entries()) { ring(s, i ? REACTOR : PALE, size, land + i * 0.08, land + 0.72 + i * 0.1); }
      scatter(s, "boulder", STONE, 16, land, 2.25, [0, 0.08, 0], { size: 0.15, speed: 2.1, up: 2.0, seed: 8 });
      // slabs of the ground stand up around him
      s.many("shard", 0x9a86d0, 11, land, 2.28, (node, i, k) => { const a = (i / 11) * TAU + 0.2, up = spring(k / 0.18) * (1 - smooth((k - 0.55) / 0.45)), r = 0.62 + 0.16 * chance(i, 4); node.position.set(Math.cos(a) * r, 0.14 * up - 0.02, Math.sin(a) * r * 0.85); node.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6); node.scale = Math.max(0.001, (0.24 + 0.14 * chance(i, 5)) * up); }, 0.15);
      pool(s, REACTOR, 1.9, land, 2.28);
    },
  },

  // two cold stars in the dark, and nothing else. Then the night around them turns out to be a cloak, and it opens
  "cafe-wraith": {
    seconds: 2.3, sound: "enterWraith",
    stance(t, s) {
      const come = smooth(part(t, 0.55, 1.1)), open = t > 1.16 ? Math.exp(-(t - 1.16) * 4) : 0;
      s.seen = t > 0.55; s.z = -0.42 * (1 - come); s.y = 0.2 * (1 - come) + 0.1 * open + 0.03 * Math.sin(t * 5) * (1 - part(t, 1.7, 2.2)); s.size = 0.9 + 0.1 * come + 0.07 * open; s.lean = -0.16 * open; s.shade = t < 1.16 ? 0x0a0420 : null;
    },
    stage(s, { tall, quake }) {
      const open = 1.16, eyes = (t: number): Point => { const come = smooth(part(t, 0.55, 1.1)); return [0, tall * 1.52 + 0.2 * (1 - come), 0.16 - 0.42 * (1 - come)]; }, back: Point = [0, tall * 0.62, -0.3];
      s.dusk(1.25, 0, 2.1); s.dusk(0.8, 0, 1.5);
      s.lamp(ROSE, 9, 0.9, 2.2, [0, 1.1, 0.5]);
      // the two stars: they open, look, blink once
      s.many("star", COLD, 2, 0.12, 1.42, (node, i, _, t) => { const side = i ? 1 : -1, blink = 1 - Math.sin(Math.PI * part(t, 0.5, 0.64)), up = spring(part(t, 0.12, 0.34)) * (1 - smooth((t - 1.2) / 0.2)); node.position.set(...facing(eyes(t), side * 0.07, 0)); node.rotation.set(LEAN, 0, side * 0.25); node.scale.set(Math.max(0.001, 0.22 * up), Math.max(0.001, 0.16 * up * blink), 1); }, 1);
      plate(s, "rift", 0xff80d8, 0x3a1080, 0.42, 1.95, back, (t) => ({ size: 1.5 + 0.9 * fast((t - open) / 0.3), tall: 1.75, open: 0.8 * spring((t - 0.42) / 0.5) * (1 - smooth((t - 1.5) / 0.45)), hot: 5 }));
      // shreds of night run together where he stands
      s.many("petal", 0x6a34c8, 16, 0.1, 1.12, (node, i, _, t) => { const from = 0.1 + 0.35 * chance(i, 1), way = part(t, from, from + 0.62), a = (i / 16) * TAU + way * 1.8, r = 1.35 * (1 - way * way) + 0.08; node.visible &&= way > 0 && way < 1; node.position.set(Math.cos(a) * r, 0.12 + 0.5 * way * tall + 0.3 * chance(i, 2), Math.sin(a) * r * 0.7); node.rotation.set(LEAN * 0.6, 0, a + way * 3); node.scale = Math.max(0.001, 0.26 * swell(way, 0.25, 0.7)); }, 0.3);
      // the cloak opens like wings
      s.cue(open, () => quake(0.7));
      for (const side of [-1, 1]) { range(3).forEach((i) => s.put("crescent", i % 2 ? 0xa84af0 : ROSE, open + i * 0.05, 1.95 + i * 0.04, ({ node, material }, k) => { const out = fast(k / 0.3), size = 0.42 + i * 0.13, roll = side > 0 ? 0.1 + i * 0.34 : Math.PI - 0.1 - i * 0.34; node.rotation.set(LEAN, 0, roll); node.position.set(...facing(back, side * (0.14 + 0.34 * out) - Math.cos(roll) * size * 0.6, 0.16 - Math.sin(roll) * size * 0.35)); node.scale.set(size * (0.4 + 0.6 * out), size, 1); material.data.reveal = [smooth((k - 0.45) / 0.55) * 1.1 - 0.05, fast(k / 0.3) * 1.12, 0.9, 1]; }, 0.9)); }
      rays(s, 0xffc0f0, 13, 1.05, open, open + 0.45, facing(back, 0, 0), 5);
      ring(s, ROSE, 3.0, open, 1.95); shock(s, 0xa84af0, 1.3, open, open + 0.6);
      wind(s, "petal", ROSE, 16, open, 2.28, { radius: 0.9, high: 1.0, size: 0.13, turns: 0.6, glow: 0.5 });
      rain(s, "star", COLD, 12, open + 0.1, 2.28, { radius: 0.9, high: 1.4, size: 0.08, sway: 0.05, glow: 1 });
    },
  },

  // a moon rises over a quiet night. The old rat walks in, sets his crook down and rings the bell on it: four Mofus of light come hopping,
  // one from each planet, and their light runs up into the moon
  "cafe-herder": {
    seconds: 3.1, sound: "enterHerder",
    stance(t, s) {
      const walk = part(t, 0.25, 1.02), step = Math.abs(Math.sin(walk * Math.PI * 4)), ring = t > 1.16 ? Math.exp(-(t - 1.16) * 5) : 0, joy = Math.sin(Math.PI * part(t, 2.2, 2.55));
      s.seen = t > 0.25; s.x = -0.85 * (1 - walk); s.z = -0.2 * (1 - walk); s.y = 0.055 * step * Number(walk < 1) + 0.07 * joy; s.turn = 0.75 * (1 - smooth(part(t, 0.82, 1.06))); s.lean = 0.1 * ring; s.size = smooth(part(t, 0.25, 0.42)); s.shade = t < 0.4 ? 0x2a1a50 : null;
    },
    stage(s, { near, tall, quake }) {
      // on the far side it stands right behind him: above is out of the picture
      const bell = 1.16, full = 2.2, moon: Point = near > 0 ? facing([0, tall * 0.95, -0.6], 0, 0.42) : [0, tall * 0.95, -0.34], crook: Point = facing([0, tall * 0.92, 0.12], -0.26, 0);
      s.dusk(1.15, 0, 2.9);
      s.lamp(0xffd890, 9, 0.2, 3.0, [0, 1.4, 0.4]);
      // the moon, thin at first, full once they're all here
      const rise = (t: number) => facing(moon, 0, -0.75 * (1 - smooth(t / 0.9)));
      plate(s, "sun", 0xfff0c8, 0xf0b860, 0.02, 3.05, moon, (t) => { const grown = smooth(part(t, 1.5, full)); return { size: 1.25 + 0.55 * grown + 0.35 * Math.exp(-Math.max(0, t - full) * 5) * Number(t > full), open: 0.5 + 0.45 * grown, at: rise(t), alpha: 0.85 * smooth(t / 0.4) * (1 - smooth((t - 2.65) / 0.38)) }; });
      s.put("moon", 0xffffff, 0.02, 3.0, (prop, k, t) => { prop.node.position.set(...facing(rise(t), 0, 0)); prop.node.position.z += 0.03; prop.node.rotation.set(LEAN * 0.8, 0, 0.12 * Math.sin(t * 2)); prop.node.scale = Math.max(0.001, 0.72 * spring(t / 0.5) * (1 + 0.12 * Number(t > full) * Math.exp(-(t - full) * 5))); leave(prop, k, 0.86, 0.5); }, 0.5);
      rain(s, "star", PALE, 14, 0.1, 2.0, { radius: 1.3, high: 1.7, size: 0.06, sway: 0.05, glow: 1 });
      // the crook comes down, and the bell rings three times
      s.cue(bell, () => quake(0.35));
      shock(s, GOLD, 0.8, bell, bell + 0.5);
      range(3).forEach((i) => { ring(s, i ? GOLD : PALE, 1.7 + i * 0.7, bell + i * 0.17, bell + 0.72 + i * 0.2); ring(s, GOLD, 0.7 + i * 0.25, bell + i * 0.17, bell + 0.5 + i * 0.17, crook); });
      rays(s, GOLD, 9, 0.5, bell, bell + 0.4, crook, 2);
      for (const [n, { color, deep, at, land }] of HERD.entries()) {
        const side = Math.sign(at[0]), start: Point = [side * 2.1, 0, at[2] + 0.2], come = land - 0.62;
        // three hops, each lower than the one before, then a small one on the spot
        const place = (t: number): Point => { const way = part(t, come, land), hop = way < 1 ? Math.abs(Math.sin(way * Math.PI * 3)) * (0.5 - 0.2 * way) : 0.13 * Math.abs(Math.sin((t - land) * 9)) * (1 - part(t, land, full)); const [x, , z] = between(start, at, way); return [x, 0.17 + hop, z]; };
        const up = (t: number) => part(t, full - 0.02, full + 0.34);
        const now = (t: number): Point => { const u = up(t), here = place(t); return u ? between(here, moon, u * u) : here; };
        plate(s, "sun", color, deep, come, full + 0.34, at, (t) => ({ size: 0.46 * spring((t - come) / 0.2) * (1 - 0.6 * up(t)), open: 0.9, at: now(t) }));
        // a coat of tufts, a pale face and two eyes: what makes it a Mofu
        const big = (t: number) => spring((t - come) / 0.2) * (1 - 0.7 * up(t));
        s.many("leaf", color, 14, come, full + 0.3, (node, i, _, t) => { const a = (i / 14) * TAU, [x, y, z] = now(t), r = 0.115 * big(t); node.position.set(...facing([x, y, z], Math.sin(a) * r, Math.cos(a) * r * 0.9)); node.rotation.set(LEAN, 0, -a); node.scale = Math.max(0.001, (i % 2 ? 0.13 : 0.16) * big(t)); }, 0.7);
        s.many("disc", color, 1, come, full + 0.3, (node, _, __, t) => { const [x, y, z] = now(t); node.position.set(x, y + 0.02, z + 0.03); node.rotation.set(LEAN, 0, 0); node.scale = Math.max(0.001, 0.125 * big(t)); }, 0.7);
        s.many("disc", 0xfff0dc, 1, come, full + 0.3, (node, _, __, t) => { const [x, y, z] = now(t); node.position.set(...facing([x, y + 0.04, z + 0.05], 0, -0.02 * big(t))); node.rotation.set(LEAN, 0, 0); node.scale = Math.max(0.001, 0.085 * big(t)); }, 0.7);
        s.many("disc", 0x0c0618, 2, come, full + 0.3, (node, i, _, t) => { const [x, y, z] = now(t); node.position.set(...facing([x, y + 0.06, z + 0.07], (i ? 0.036 : -0.036) * big(t), -0.005)); node.rotation.set(LEAN, 0, 0); node.scale = Math.max(0.001, 0.021 * big(t)); });
        s.many("star", color, 7, come + 0.05, land + 0.35, (node, i, _, t) => { const born = come + 0.05 + i * 0.08, k = part(t, born, born + 0.35), [x, y, z] = place(born); node.visible &&= k > 0 && k < 1; node.position.set(x, y + 0.05 - 0.1 * k, z); node.rotation.set(LEAN, 0, i + k * 3); node.scale = Math.max(0.001, 0.13 * (1 - k)); }, 1);
        ring(s, color, 0.95, land, land + 0.5, [at[0], 0.04, at[2]]);
        pool(s, color, 0.75, land - 0.05, 2.75, at);
        column(s, color, 0.15, 1.3, full - 0.04 + n * 0.02, 2.85, [at[0], 0.03, at[2]], 0.8);
      }
      // all their light in the moon
      s.cue(full + 0.3, () => quake(0.6));
      rays(s, PALE, 18, 1.5, full + 0.3, full + 0.8, moon, 6);
      ring(s, GOLD, 3.4, full + 0.3, 3.05);
      HERD.forEach(({ color }, n) => scatter(s, "star", color, 7, full + 0.3, 3.08, moon, { size: 0.13, speed: 1.5, up: 0.6, seed: n * 3, glow: 1 }));
    },
  },
} satisfies Record<string, Entrance>;
