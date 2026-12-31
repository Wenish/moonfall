import { chance, column, facing, grow, pool, rain, rays, ring, scatter, shock, swirl, wind } from "../spellBlocks.js";
import type { Point } from "../spellShapes.js";
import { LEAN, fast, smooth, spring, swell } from "../spellStage.js";
import { GOLD, PALE, TAU, between, flurry, leave, low, part, plate, range, tracer, type Entrance } from "./craft.js";

const SNOW = 0xf0faff, ICE = 0x8fe0ff;
const sea = 0x44ffd9, ice = 0x98ecff, fire = 0xff5220, dusk = 0x4b239e;
const ease = (t: number, a: number, b: number) => smooth(part(t, a, b));
const circle = (p: Point, a: number, r: number) => facing(p, Math.cos(a) * r, Math.sin(a) * r);

export const ECHOES = {
  "cafe-aeternum": {
    seconds: 3.3, sound: "enterAeternum",
    stance(t, s) {
      const settle = ease(t, 2.14, 3.19);
      s.seen = t > 1.59;
      s.size = ease(t, 1.59, 2.17) * (2.1 - 1.1 * settle);
      s.turn = -1.36 * (1 - settle);
      s.y = 0.19 * (1 - settle);
    },
    stage(s, { tall, quake }) {
      const hub: Point = [0, tall * 0.85, -0.48], star: Point = [0, tall * 1.17 + 0.43, 0.33];
      s.dusk(1, 0, 3.28);
      plate(s, "world", ice, 0x375cef, 0, 2.95, hub, t => ({
        size: 4.9 - 2.2 * ease(t, 1.46, 2.75), open: ease(t, 0.2, 1.67),
        hot: ease(t, 1.22, 2.28), alpha: 0.76 * ease(t, 0, 0.55) * (1 - ease(t, 2.11, 2.95)),
      }));
      s.many("boulder", 0xb6abe9, 27, 0.15, 2.7, (node, i, k, t) => {
        const a = i * 2.4 + k * k, d = (0.43 + chance(i) * 1.46) * (1 - ease(t, 1.68, 2.55));
        node.position.set(Math.cos(a) * d, (0.26 + chance(i, 3)) * k, Math.sin(a) * d);
        node.scale = (0.055 + chance(i, 5) * 0.13) * Math.sin(k * Math.PI);
        node.rotation.set(t + i, a, t);
      });
      // Continental shelves tear free. Turn their broad faces away as the surface closes.
      s.many("boulder", 0x72c3cb, 11, 0.84, 2.92, (node, i, k, t) => {
        const a = i * TAU / 11 + k * 1.9, h = ease(t, 1.12, 1.87), sink = ease(t, 2.12, 2.92);
        node.position.set(...circle(hub, a, (0.48 + 0.43 * h) * (1 - sink)));
        node.rotation.set(LEAN + h * i, 0, a);
        const size = 0.57 * ease(k, 0, 0.29) * (1 - sink);
        node.scale.set(size * 0.59, size, size * 0.24);
      });
      plate(s, "sun", GOLD, fire, 1.36, 2.54, star, t => ({
        open: ease(t, 1.36, 2.14), size: 1.4, alpha: 1 - ease(t, 2.16, 2.54),
      }));
      s.lamp(ice, 12, 1.65, 3.1, [0, 1.35, 0.36]);
      s.cue(2.17, () => quake(0.85));
      shock(s, ice, 2.9, 2.17, 2.94, undefined, 0.42);
      ring(s, PALE, 4.7, 2.17, 2.97);
      rays(s, GOLD, 21, 1.9, 2.16, 2.71, star);
      wind(s, "moon", 0xffffff, 4, 2.36, 3.28, { radius: 0.5, high: tall, size: 0.14, turns: 0.6 });
    },
  },
  "nocthra-architect": {
    seconds: 2.8, sound: "enterArchitect",
    stance(t, s) {
      s.seen = t > 1.52;
      s.turn = -TAU * (1 - fast(part(t, 1.52, 2.58)));
      s.size = ease(t, 1.52, 1.92) * (1.86 - 0.86 * ease(t, 1.97, 2.72));
    },
    stage(s, { tall }) {
      const center: Point = [0, tall * 1.1, -0.44];
      s.dusk(0.98, 0, 2.7);
      plate(s, "shatter", 0xe8d7ff, dusk, 0.6, 2.16, center, (_, k) => ({ size: 3.9, open: k, alpha: swell(k, 0.2, 0.72) }));
      plate(s, "galaxy", GOLD, dusk, 0.2, 2.57, center, (_, k) => ({ size: 1.9, open: swell(k, 0.4, 0.64), roll: k * 1.2 }));
      range(8).forEach(i => {
        const a = i * TAU / 8, start = 0.14 + i * 0.122;
        for (const seam of [false, true]) {
          s.put("block", seam ? GOLD : 0xaca4e2, start, 2, ({ node }, k, t) => {
            const align = ease(t, 1.02, 1.56), draw = ease(t, 1.42, 1.93), h = ease(k, 0, 0.28) * (1 - draw);
            const angle = a + draw * 0.8, pos = circle(center, angle, 0.91 - 0.66 * draw);
            node.position.set(pos[0], pos[1] - 0.55 * (1 - ease(k, 0, 0.24)), pos[2] + (seam ? 0.054 : 0));
            node.rotation.set(LEAN, (1 - align) * (i + 1), (angle - Math.PI / 2) * align);
            node.scale.set(h * (seam ? 0.036 : 0.22), h * 0.84, h * 0.14);
          }, seam ? 0.93 : 0.1);
        }
        const first = circle(center, a, 1.49), next = circle(center, a + TAU / 8, 1.49);
        tracer(s, GOLD, first, next, 1.89 + i * 0.034, 2.63, 0.32);
      });
      s.lamp(GOLD, 9, 1.35, 2.58, [0, 0.95, 0.17]);
      ring(s, GOLD, 3.7, 1.83, 2.7);
      scatter(s, "shard", 0xdfbcff, 24, 1.86, 2.77, center, { up: 0.72, speed: 1.25, glow: 0.7 });
    },
  },
  "cindra-cathedral": {
    seconds: 3, sound: "enterCathedral",
    stance(t, s) {
      const descend = ease(t, 1.87, 2.94);
      s.seen = t > 0.22;
      s.y = (0.21 + 0.2 * (1 - ease(t, 0.3, 1.37))) * (1 - descend);
      s.size = ease(t, 0.22, 1.1) * (2.04 - 1.04 * descend);
      s.shade = t < 0.85 ? 0x23163a : null;
      s.turn = (0.65 - t * 0.46) * (1 - descend);
    },
    stage(s, { tall, quake }) {
      const sun: Point = [0, 0.23 + tall * 1.42, -0.46];
      s.dusk(1, 0, 2.89);
      plate(s, "eclipse", GOLD, fire, 0, 2.39, sun, (_, k) => ({ size: 2.8, open: swell(k, 0.46, 0.74) }));
      wind(s, "boulder", 0x503765, 19, 0, 1.25, { radius: 1, high: 0.84, size: 0.36, turns: 0.23 });
      for (const side of [-1, 1]) {
        range(5).forEach(i => {
          const tip: Point = [side * (0.42 + i * 0.16), 0.46 + i * 0.12, 0];
          s.put("block", GOLD, 0.67 + i * 0.083, 2.33, ({ node }, k) => {
            const u = swell(k, 0.38, 0.64);
            node.position.set(...between(sun, tip, u));
            node.rotation.set(0.3, side * (1 - u) * 1.58, side * 0.36);
            node.scale.set(0.175 * u, 0.56 * u, 0.056);
          }, 0.45);
          tracer(s, PALE, tip, [0, 0.23, 0], 1.39 + i * 0.045, 2.11, 0.35);
        });
      }
      plate(s, "beam", GOLD, fire, 1.66, 2.48, [0, 1.3, 0.18], (_, k) => ({ size: 1.52, tall: 3.66, open: swell(k, 0.11, 0.42), alpha: 1 - k * k }));
      s.lamp(GOLD, 14, 1.47, 2.67, [0, 0.87, 0.45]);
      s.cue(1.66, () => quake(0.86));
      shock(s, GOLD, 2.2, 1.66, 2.38);
      scatter(s, "flame", GOLD, 22, 1.72, 2.9, [0, 0.16, 0], { speed: 1.6, up: 1.94, glow: 0.85 });
    },
  },
  "cindra-aurelia": {
    seconds: 2.8, sound: "enterAurelia",
    stance(t, s) {
      const land = ease(t, 0.62, 1.8);
      s.seen = t > 0.54;
      s.y = 0.82 * (1 - land);
      s.size = ease(t, 0.54, 1.08) * (1.46 - 0.46 * ease(t, 1.87, 2.67));
      s.turn = 0.56 * (1 - land);
    },
    stage(s, { tall, quake }) {
      const sky: Point = [0, tall + 0.31, -0.35];
      s.dusk(0.89, 0, 2.73);
      for (const side of [-1, 1]) {
        plate(s, "sun", side === 1 ? GOLD : 0xff8a46, 0xc32c24, 0, 2.43, sky, (t, k) => ({
          at: facing(sky, side * 0.66 * (1 - ease(t, 0.8, 1.77)), -0.71 * (1 - ease(t, 0, 0.89))),
          size: 0.93 + 0.94 * ease(t, 1.72, 2.23), open: swell(k, 0.27, 0.76), alpha: swell(k, 0.21, 0.76),
        }));
        for (const i of range(3)) {
          s.put(i === 1 ? "standard" : "pillar", 0xffffff, 0.18 + i * 0.11, 2.43, ({ node }, k) => {
            const h = Math.max(0.001, (1.5 - i * 0.15) * swell(k, 0.35, 0.72)), banner = i === 1;
            node.position.set(side * (0.5 + i * 0.23), banner ? h * 0.62 : h / 2, banner ? -0.4 : -0.51);
            if (banner) { node.scale = h * 0.78; } else { node.scale.set(0.72, h, 0.72); }
          }, 0.1);
        }
        tracer(s, GOLD, [side * 0.84, 1.06, -0.52], [0, 1.48, -0.52], 0.43, 2.46, 1.33, 0.73);
        s.many("courtier", 0xffffff, 5, 0.54, 2.36, (node, i, k, t) => {
          const bow = ease(t, 0.95 + i * 0.09, 1.34 + i * 0.09), h = swell(k, 0.24, 0.77) * (0.42 - 0.11 * bow);
          node.position.set(side * (0.43 + 0.156 * i), 0.5 * h, 0.21 - 0.21 * i);
          node.rotation.set(0, -side * 0.74, side * bow * 0.55);
          node.scale = Math.max(0.001, h * 1.15);
        }, 0.15);
      }
      s.lamp(GOLD, 10, 1.18, 2.68, [0, 1.2, 0.41]);
      s.cue(1.76, () => quake(0.38));
      rays(s, GOLD, 33, 1.89, 1.76, 2.49, sky);
      ring(s, GOLD, 3.6, 1.77, 2.68);
      rain(s, "petal", 0xff445d, 20, 1.13, 2.78, { radius: 0.81, high: 1.28, sway: 0.15 });
    },
  },
  "mosshara-rhakar": {
    seconds: 2.68, sound: "enterRhakar",
    stance(t, s, { near }) {
      const walk = 1 - ease(t, 0.12, 1.15), roar = Math.sin(part(t, 1.16, 2.04) * Math.PI);
      s.seen = t > 0.27;
      s.z = -near * 0.88 * walk;
      s.lean = -roar * 0.27;
      s.size = ease(t, 0.27, 1.14) * (1.57 - 0.57 * ease(t, 1.76, 2.54));
      s.y = Math.abs(Math.sin(t * 7.47)) * walk * 0.13;
    },
    stage(s, { near, quake, tall }) {
      s.dusk(0.76, 0, 2.34);
      wind(s, "shard", 0xf7b35b, 45, 0, 1.48, { radius: 1.07, high: 1.04, turns: 1.32, size: 0.18, glow: 0.2 });
      for (const [i, t] of [0.22, 0.65, 1.06].entries()) {
        const at: Point = [i % 2 ? -0.34 : 0.34, 0.04, near * (i * 0.41 - 0.76)];
        s.cue(t, () => quake(0.28 + i * 0.14));
        pool(s, GOLD, 0.52, t, t + 0.47, at);
        shock(s, GOLD, 0.8, t, t + 0.53, at, 0.16);
      }
      s.lamp(sea, 12, 1.22, 2.54, [0, tall + 0.32, 0.16]);
      for (const t of [1.51, 1.72, 1.93]) { ring(s, sea, 2.96, t, t + 0.57); }
      grow(s, "shard", sea, 21, 1.69, 2.66, { radius: 0.91, size: 0.88, glow: 0.6, lean: 0.82 });
      scatter(s, "shard", PALE, 24, 1.76, 2.64, [0, 0.16, 0], { up: 1.6, glow: 0.8 });
    },
  },
  "nocthra-veyra": {
    seconds: 2.72, sound: "enterVeyra",
    stance(t, s) {
      s.seen = t > 0.45;
      s.size = ease(t, 0.45, 1.29) * (1.56 - 0.56 * ease(t, 1.94, 2.65));
      s.shade = t < 1.05 ? 0x391832 : null;
      s.turn = -TAU * (1 - ease(t, 0.43, 1.46));
    },
    stage(s, { tall, quake }) {
      s.dusk(0.96, 0, 2.61);
      pool(s, fire, 1.84, 0, 2.56);
      const reactor: Point = [0, tall, 0.18];
      for (const i of range(6)) {
        const a = (i + 0.5) * TAU / 6, from = 0.16 + i * 0.16;
        const socket = circle(reactor, a, 0.23), tip = circle(reactor, a, 1.07);
        s.put("block", 0x946587, from, 1.54, ({ node }, k) => {
          node.position.set(...between(tip, socket, fast(k)));
          node.scale.set(0.39 * swell(k, 0.13, 0.62), 0.21, 0.13);
          node.rotation.set(LEAN, k * TAU, a);
        });
        s.put("forgearm", 0xffffff, from, 2.53, (prop, k, t) => {
          const { node } = prop, unfold = ease(t, 1.65, 1.94);
          node.position.set(...circle(reactor, a, 0.72 - 0.37 * ease(k, 0, 0.5) + 0.44 * unfold));
          node.rotation.set(LEAN, 0.63, a + 1.57 + (1 - unfold) * 0.63);
          node.scale = Math.max(0.001, 0.92 * swell(k, 0.24, 0.73));
          leave(prop, k, 0.72, 0.38);
        });
        tracer(s, fire, socket, tip, 1.72, 2.34, 0.73);
      }
      column(s, fire, 0.48, 1.15, 0.35, 1.64);
      s.lamp(fire, 13, 0.83, 2.55, [0, 0.82, 0.56]);
      plate(s, "sun", GOLD, fire, 0.99, 2.31, reactor, (_, k) => ({ size: 0.62, open: swell(k, 0.49, 0.62) }));
      s.cue(1.72, () => quake(0.71));
      scatter(s, "flame", fire, 37, 1.72, 2.7, reactor, { speed: 1.61, glow: 0.91 });
    },
  },
  "vitrix-caelion": {
    seconds: 2.83, sound: "enterCaelion",
    stance(t, s) {
      const land = ease(t, 1.61, 2.68);
      s.seen = t > 1.25;
      s.y = 0.27 * (1 - land);
      s.size = ease(t, 1.25, 1.65) * (1.72 - 0.72 * land);
      s.turn = -0.74 * (1 - land);
    },
    stage(s, { tall }) {
      const point: Point = [0, tall, 0];
      s.dusk(0.84, 0, 2.77);
      s.many("echoghost", 0xffffff, 24, 0, 1.72, (node, i, k, t) => {
        const a = i * 2.4 + k * k, r = (0.74 + chance(i, 9) * 1.03) * (1 - ease(t, 0.5 + chance(i) * 0.6, 1.69));
        node.position.set(...circle(point, a, r));
        node.rotation.set(LEAN * 0.7, Math.sin(t * 4 + i), Math.cos(t * 3 + i) * 0.31);
        node.scale = (0.21 + 0.32 * chance(i, 3)) * swell(k, 0.19 + i * 0.011, 0.86);
      }, 0.48);
      plate(s, "vortex", ice, dusk, 0.32, 2.18, point, (_, k) => ({ size: 2.84, open: swell(k, 0.56, 0.72), alpha: 0.69 }));
      s.lamp(ice, 9, 1.3, 2.41, point);
      for (const i of range(14)) {
        const vertex = (j: number) => circle(point, j * TAU / 14, 0.86 + 0.34 * Math.sin(j * 3.59));
        const v = vertex(i);
        tracer(s, ice, v, vertex((i + 1) % 14), 1.62 + i * 0.029, 2.58, 0.23);
        rays(s, PALE, 4, 0.16, 1.66 + i * 0.029, 2.51, v, i);
      }
      scatter(s, "star", ice, 29, 1.65, 2.78, point, { size: 0.11, up: 0.51, speed: 1.63, glow: 0.92 });
    },
  },
  "vitrix-nymara": {
    seconds: 2.84, sound: "enterNymara",
    stance(t, s) {
      const crest = Math.sin(part(t, 1.09, 2.55) * Math.PI);
      s.seen = t > 1.09;
      s.size = ease(t, 1.09, 1.55) + 0.49 * crest;
      s.y = crest * 0.28;
      s.turn = -TAU * (1 - fast(part(t, 1.09, 2.19)));
    },
    stage(s, { tall }) {
      const center: Point = [0, tall * 1.25, -0.05];
      s.dusk(0.91, 0, 2.77);
      plate(s, "tide", sea, 0x1654af, 0, 1.82, center, (t, k) => ({
        size: 1.92 + 0.91 * ease(t, 1.23, 1.81), open: 0.97 * ease(k, 0, 0.51), alpha: 1 - ease(t, 1.19, 1.81),
      }));
      s.many("rayfish", 0x0d2c60, 3, 0.25, 1.49, (node, i, k) => {
        const a = k * 5 + i * 2.09;
        node.position.set(...circle(center, a, 0.39 * swell(k, 0.36, 0.82)));
        node.rotation.set(LEAN + Math.cos(a) * 0.41, Math.sin(a), a);
        node.scale = 0.53 * swell(k, 0.36, 0.76);
      });
      s.lamp(sea, 10, 0.58, 2.69, [0, 0.78, 0.46]);
      s.many("rayfish", sea, 104, 1.21, 2.8, (node, i, k) => {
        const f = part(k, chance(i, 3) * 0.3, 1), r = (0.36 + chance(i) * 1.18) * fast(f), a = i * TAU / 13 + 5.6 * f;
        node.position.set(...circle(center, a, r));
        node.rotation.set(LEAN, Math.sin(a * 3), a - 0.53);
        node.scale = (0.047 + chance(i, 5) * 0.121) * swell(f, 0.24, 0.56);
      }, 0.81);
      swirl(s, ice, 1.24, 2.74, { high: tall, radius: 0.76, spinning: 4 });
      ring(s, sea, 2.63, 1.47, 2.41);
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
  "mosshara-horizon": {
    seconds: 3, sound: "enterHorizon",
    stance(t, s) {
      const rise = ease(t, 1.15, 1.98);
      s.seen = t > 1.15;
      s.lean = -0.34 * (1 - rise);
      s.size = rise * (1.72 - 0.72 * ease(t, 2.04, 2.88));
      s.y = -0.18 * (1 - rise);
    },
    stage(s, { tall, quake }) {
      const eye: Point = [0, tall, 0.14];
      s.dusk(0.88, 0, 2.93);
      s.many("boulder", 0x50736f, 16, 0, 2.05, (node, i, k, t) => {
        const x = (i % 8 - 3.5) * 0.29, up = ease(t, 0.22 * chance(i), 0.75 + chance(i) * 0.51), apart = ease(t, 1.16, 1.95);
        node.position.set(x * (1 + apart), 0.29 * up, i < 8 ? -0.22 : 0.18);
        node.rotation.set(0.4 * apart, i, x * apart);
        const h = (0.69 + chance(i, 4)) * up * (1 - apart);
        node.scale.set(h * 0.57, h, h * 0.59);
      });
      plate(s, "iris", sea, 0x175148, 0.68, 1.89, eye, (_, k) => ({ size: 1.38, tall: 0.91, open: swell(k, 0.51, 0.71), alpha: swell(k, 0.24, 0.76) }));
      s.cue(1.58, () => quake(0.88));
      s.lamp(sea, 13, 1.25, 2.65, [0, 0.72, 0.28]);
      shock(s, sea, 1.74, 1.58, 2.46);
      wind(s, "shard", sea, 68, 1.35, 2.98, { high: 1.7, radius: 1.05, turns: 0.28, size: 0.14, glow: 0.8 });
      wind(s, "shard", GOLD, 39, 1.68, 2.85, { high: 1.23, radius: 0.91, turns: 0.19, size: 0.09, glow: 0.72 });
    },
  },
} satisfies Record<string, Entrance>;
