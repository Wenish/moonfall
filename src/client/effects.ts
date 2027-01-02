/**
 * What effects look like on the table. Every kind has one look, whoever does it: its own shape in its own color flies from who does it to who
 * it's about, and there it has its own impact, to which the monster reacts. So you learn them once, and never need a line or a word.
 * When they set out is worked out in `effectPlan.ts`.
 */
import { Vector3 } from "@pixi/3d";
import type { EffectKind, Flight } from "./effectPlan.js";
import { arrows, cards, column, facing, grow, pool, rays, ring, scatter, slash, swirl, thing, wind } from "./spellBlocks.js";
import type { Point, ShapeId } from "./spellShapes.js";
import { LEAN, clamp, fast, smooth, spring, swell, type Show } from "./spellStage.js";

/** How a monster takes it. */
export type Reaction = "hop" | "spin" | "sag" | "reel" | "jerk" | "brace" | "cast";
interface Kind {
  color: number; light: number;
  /** What flies, how large, and how it's held: on its head, toward its target, or turning. */
  shape: ShapeId; size: number; hold?: "down" | "aim" | "turn";
  reaction: Reaction | null;
  /** Around whoever it's about, `tall` high. `near` is 1 for the side of the table in front. */
  impact: (s: Show, tall: number, near: number, count: number) => void;
}
const TAU = Math.PI * 2, LONG = 0.85;

/** Things that come in from all around and stay there for a moment. */
function close(s: Show, shape: ShapeId, color: number, count: number, size: number, tall: number, wide: number) {
  s.many(shape, color, count, 0, LONG, (node, i, k) => {
    const shut = spring(k / 0.3), a = ((i + 0.5) / count) * TAU, r = wide * (1.9 - 0.9 * shut);
    node.position.set(Math.sin(a) * r, tall * 0.45 + 0.05, Math.cos(a) * r);
    node.rotation.set(0, a, 0);
    node.scale = Math.max(0.001, size * smooth(k / 0.1) * (1 - smooth((k - 0.68) / 0.32)));
  }, 0.3);
}
/** What flew here, large in front of whoever it's about, for as long as it takes to see what it was. */
function emblem(s: Show, shape: ShapeId, color: number, size: number, at: Point, long = LONG) {
  s.put(shape, color, 0, long, ({ node }, k) => {
    node.position.set(at[0], at[1] + 0.05 * smooth(k), at[2]);
    node.rotation.set(LEAN, 0, 0);
    node.scale = Math.max(0.001, size * spring(k / 0.25) * (1 - smooth((k - 0.65) / 0.35)));
  }, 0.35);
}

export const EFFECTS: Record<EffectKind, Kind> = {
  // damage itself, its number and the recoil come with the blow, in `scene.hit()` and `scene.block()`
  hurt: { color: 0xff5a3c, light: 0xffc070, shape: "spike", size: 0.34, hold: "aim", reaction: null, impact: (s, tall) => { rays(s, 0xffc070, 9, 0.5, 0, 0.5, [0, tall * 0.55, 0.1]); } },
  blocked: { color: 0xff5a3c, light: 0xffc070, shape: "spike", size: 0.34, hold: "aim", reaction: "brace", impact: (s, tall) => { emblem(s, "plate", 0x4dc8f0, 0.42, [0, tall * 0.5, 0.22], 0.6); } },
  destroyed: { color: 0xff2f4f, light: 0xff9a8a, shape: "spike", size: 0.48, hold: "aim", reaction: null, impact: (s, tall) => {
    const chest: Point = [0, tall * 0.55, 0.12];
    slash(s, 0xff2f4f, 0.44, 0, 0.5, chest, -0.75);
    slash(s, 0xffb0a0, 0.44, 0.07, 0.56, chest, Math.PI + 0.75);
    rays(s, 0xffd0c0, 10, 0.55, 0.05, 0.5, chest);
  } },
  weaker: { color: 0x9f5cff, light: 0xd0a0ff, shape: "chevron", size: 0.3, hold: "down", reaction: "sag", impact: (s, tall) => {
    pool(s, 0x9f5cff, 1.1, 0, LONG);
    arrows(s, 0x7a2cff, 3, 0, LONG, true, 0.46, tall + 0.15);
    wind(s, "drop", 0x8a3cff, 7, 0, LONG, { down: true, high: tall + 0.1, size: 0.1, radius: 0.32, glow: 0.6 });
  } },
  stronger: { color: 0x6fd84a, light: 0xc8ff8a, shape: "chevron", size: 0.3, reaction: "hop", impact: (s, tall) => {
    pool(s, 0x8cf060, 1.1, 0, LONG);
    column(s, 0xa8f060, 0.34, tall + 0.35, 0, LONG * 0.8, undefined, 0.5);
    arrows(s, 0x3fc02c, 3, 0, LONG, false, 0.46, tall + 0.3);
  } },
  marked: { color: 0xffc24a, light: 0xffe9b0, shape: "badge", size: 0.3, hold: "turn", reaction: "jerk", impact: (s, tall) => {
    emblem(s, "badge", 0xffffff, 0.36, [0, tall + 0.12, 0.05], 1);
    ring(s, 0xffc24a, 0.85, 0.2, 0.75);
  } },
  dazed: { color: 0xffe27a, light: 0xfff6c8, shape: "spiral", size: 0.15, hold: "turn", reaction: "reel", impact: (s, tall) => {
    s.many("star", 0xffe27a, 5, 0, 1.15, (node, i, k) => {
      const a = (i / 5) * TAU + k * 9;
      node.position.set(Math.sin(a) * 0.27, tall + 0.08 + Math.sin(a * 2) * 0.03, Math.cos(a) * 0.27);
      node.rotation.set(LEAN, 0, a);
      node.scale = Math.max(0.001, 0.22 * swell(k, 0.12, 0.75));
    }, 1);
  } },
  held: { color: 0x4d8cff, light: 0xa8d4ff, shape: "link", size: 0.26, hold: "turn", reaction: "jerk", impact: (s, tall) => {
    close(s, "link", 0x2f78ff, 8, 0.3, tall * 0.7, 0.27);
    s.many("hoop", 0x7cb8ff, 2, 0, LONG, (node, i, k) => { // chains drawn tight
      const wide = (1.3 - 0.65 * fast(k / 0.3)) * (1 - smooth((k - 0.7) / 0.3));
      node.position.set(0, tall * (0.25 + i * 0.4), 0);
      node.rotation.set(0.12 * (i ? 1 : -1), 0, 0);
      node.scale.set(Math.max(0.001, wide), 1.6, Math.max(0.001, wide));
    }, 1);
    ring(s, 0x4d8cff, 0.8, 0.2, 0.7);
  } },
  guarded: { color: 0x4dc8f0, light: 0xc8f6ff, shape: "plate", size: 0.28, reaction: "brace", impact: (s, tall) => {
    close(s, "plate", 0x4dc8f0, 6, 0.34, tall, 0.28);
    emblem(s, "plate", 0x4dc8f0, 0.44, [0, tall * 0.5, 0.24]);
    ring(s, 0xc8f6ff, 0.9, 0.22, 0.75);
  } },
  healed: { color: 0xff7a9c, light: 0xffd0dc, shape: "heart", size: 0.28, reaction: "hop", impact: (s, tall) => {
    pool(s, 0xff7a9c, 1, 0, LONG);
    emblem(s, "heart", 0xffffff, 0.34, [0, tall + 0.16, 0.05]);
    wind(s, "heart", 0xffffff, 6, 0, LONG, { high: tall + 0.3, size: 0.2, glow: 0.4, radius: 0.3, turns: 0.4 });
  } },
  ready: { color: 0xffb43c, light: 0xfff0b0, shape: "star", size: 0.34, hold: "turn", reaction: "spin", impact: (s, tall) => {
    swirl(s, 0xffd070, 0, 0.7, { high: tall + 0.2, spinning: 5 });
    rays(s, 0xfff0b0, 8, 0.42, 0.05, 0.5, [0, tall * 0.5, 0.05]);
  } },
  moved: { color: 0xb8c4ff, light: 0xf0f2ff, shape: "swirl", size: 0.34, hold: "turn", reaction: "hop", impact: (s, tall) => {
    swirl(s, 0xdce2ff, 0, 0.75, { high: tall + 0.2, radius: 0.46, spinning: 4 });
    ring(s, 0xdce2ff, 0.9, 0, 0.6);
  } },
  new: { color: 0xc9b0ff, light: 0xffffff, shape: "bubble", size: 0.26, hold: "turn", reaction: null, impact: (s) => {
    ring(s, 0xe8dcff, 0.95, 0, 0.6);
    column(s, 0xc9b0ff, 0.3, 0.7, 0, 0.6);
    scatter(s, "star", 0xf0e6ff, 8, 0, 0.7, [0, 0.2, 0], { size: 0.1, up: 1.9, speed: 0.8, glow: 1 });
  } },
  cards: { color: 0xa890e8, light: 0xffffff, shape: "card", size: 0.26, reaction: null, impact: (s, _tall, near, count) => { ring(s, 0xe8dcff, 0.7, 0, 0.5); cards(s, count, 0, 0.7, near, 0.3, -near); } },
  energy: { color: 0xffa83c, light: 0xffe0a0, shape: "shard", size: 0.3, hold: "turn", reaction: null, impact: (s) => {
    ring(s, 0xffb45e, 0.9, 0, 0.6);
    grow(s, "shard", 0xffc878, 6, 0, 0.75, { radius: 0.22, size: 0.3, glow: 0.8 });
    rays(s, 0xffe0a0, 8, 0.45, 0, 0.45, [0, 0.15, 0]);
  } },
  look: { color: 0x8f6ae0, light: 0xe0d0ff, shape: "crystalball", size: 0.28, reaction: null, impact: (s) => {
    thing(s, "crystalball", 0, 1, [0, 0.55, 0], 0.34, { turn: 1, leave: 0.75 });
    s.many("card", 0xffffff, 3, 0, 1, (node, i, k) => { // up from the deck, looked at, and back
      const up = swell(k, 0.28, 0.72), a = (i - 1) * 0.5;
      node.position.set(Math.sin(a) * 0.42 * up, 0.12 + 0.24 * up, 0.12);
      node.rotation.set(LEAN, 0, -a * up);
      node.scale = Math.max(0.001, 0.26 * up);
    });
  } },
};

interface Places {
  /** Where the middle of something is, in the world, or null once it's gone. */
  at: (spot: Flight["to"]) => Vector3 | null;
  tall: (id: number) => number;
  /** The side of the table of this seat: 1 in front, -1 at the back. */
  near: (seat: number) => number;
  react: (id: number, how: Reaction) => void;
}
interface Pending { flight: Flight; wait: number; left: number; from: Vector3 | null; to: Vector3 | null; out: boolean; land: () => void; }
type Open = (at: Vector3, stage: (show: Show) => void, follow?: (() => Vector3 | null) | null) => unknown;
const ORIGIN = new Vector3();

/** `calm` is for people who asked for less motion: nothing flies then, but who does it and whom it's about light up with the same sign. */
export function createEffects(open: Open, { at, tall, near, react }: Places, calm: boolean) {
  let pending: Pending[] = [];
  const foot = (v: Vector3) => new Vector3(v.x, 0, v.z);

  function setOut(one: Pending) {
    const { flight } = one, { color, light, shape, size, hold } = EFFECTS[flight.kind];
    if (!flight.from || !one.from) { return; }
    const start = one.from.clone(), count = Math.max(1, flight.count), long = one.left, whole = long + (count - 1) * 0.07;
    // several at once glow less, or together they'd hide what's under them
    const bright = 0.8 / Math.sqrt(pending.filter((other) => other.flight.kind === flight.kind && Math.abs(other.flight.start - flight.start) < 0.2).length);
    // a card comes from the hand, in front of the table: a light there would be larger than anything on it
    if (!("card" in flight.from)) { open(foot(start), (s) => { ring(s, light, 0.7, 0, 0.4); pool(s, color, 0.9, 0, 0.5); }); }
    if ("monster" in flight.from) { react(flight.from.monster, "cast"); }
    if (calm) { return; }
    const goal = start.clone(), spot = new Vector3();
    /** Up over the table and down on its target, faster and faster. */
    const way = (x: number) => {
      const k = clamp(x), t = k * (0.55 + 0.45 * k * k), high = 0.3 + Math.hypot(goal.x - start.x, goal.z - start.z) * 0.16;
      return spot.set(start.x + (goal.x - start.x) * t, start.y + (goal.y - start.y) * t + Math.sin(t * Math.PI) * high, start.z + (goal.z - start.z) * t);
    };
    open(ORIGIN, (s) => {
      // the glow is first, so the target is found before anything else moves. It's behind the shape
      s.pool(color, 0, whole, ({ node, material }, k) => {
        const now = at(flight.to) ?? one.to;
        if (now) { goal.copyFrom(now); }
        const t = (k * whole) / long, { x, y, z } = way(t);
        node.position.set(x, y - 0.03, z - 0.04);
        node.rotation.set(LEAN, 0, 0);
        node.scale.set(size * 2.8, size * 2.8, 1);
        material.alpha = bright * smooth(t / 0.15) * (t > 1 ? 0 : 1);
      });
      s.many(shape, color, count, 0, whole, (node, i, _k, t) => {
        const k = (t - i * 0.07) / long, { x, y, z } = way(k), dx = goal.x - start.x, dz = goal.z - start.z;
        node.position.set(x, y, z);
        node.visible &&= k > 0 && k < 1;
        node.rotation.set(LEAN, shape === "card" ? k * 5 : 0, hold === "down" ? Math.PI : hold === "aim" ? Math.atan2(-dx, -dz * 0.9) : hold === "turn" ? k * 7 : 0);
        node.scale = Math.max(0.001, size * spring(k / 0.3));
      }, 0.75);
      // a tail of light, all the way from where it began
      s.many("star", color, 14, 0, whole + 0.2, (node, i, _k, t) => {
        const k = t / long - (i + 1) * 0.045, { x, y, z } = way(k);
        node.visible &&= k > 0 && k < 1;
        node.position.set(x + Math.sin(i * 2.4) * 0.035, y + Math.cos(i * 3.1) * 0.035, z);
        node.rotation.set(LEAN, 0, i + t * 5);
        node.scale = Math.max(0.001, 0.19 * (1 - i / 16));
      }, 0.6);
    });
  }

  function arrive({ flight, to, land }: Pending) {
    const { color, shape, size, impact, reaction } = EFFECTS[flight.kind], where = at(flight.to) ?? to, id = "monster" in flight.to ? flight.to.monster : -1;
    land();
    if (!where) { return; }
    const high = id !== -1 ? tall(id) : 0.3, follow = id !== -1 ? () => { const now = at(flight.to); return now && foot(now); } : null;
    if (calm) { open(foot(where), (s) => { pool(s, color, 1.1, 0, 1); thing(s, shape, 0, 1, facing([0, high, 0], 0, 0.15), size * 1.2, { color, glow: 0.6 }); }, follow); return; }
    open(foot(where), (s) => impact(s, high, near(flight.seat), flight.count), follow);
    if (id !== -1 && reaction) { react(id, reaction); }
  }

  return {
    /** `land` is called as it arrives: only then does it show in numbers. */
    launch(flight: Flight, land: () => void) { pending.push({ flight, wait: flight.start, left: flight.land - flight.start, from: null, to: null, out: false, land }); },
    /** Seconds until the last effect that's still on its way to this monster arrives. */
    due: (id: number) => pending.reduce((most, { flight: { to }, wait, left }) => ("monster" in to && to.monster === id ? Math.max(most, Math.max(0, wait) + left) : most), 0),
    /** Something else begins: all that's still on its way arrives now. */
    finish() { const all = pending; pending = []; for (const one of all) { arrive(one); } },
    stop() { pending = []; },
    update(dt: number) {
      for (const one of [...pending]) {
        const { flight } = one;
        // who does it, or whom it's about, can be gone by then
        if (!one.out && flight.from) { one.from = at(flight.from) ?? one.from; }
        one.to = at(flight.to) ?? one.to;
        if (!one.out) {
          one.wait -= dt;
          if (one.wait > 0) { continue; }
          one.out = true;
          setOut(one);
        } else { one.left -= dt; }
        if (one.left <= 0) { pending = pending.filter((other) => other !== one); arrive(one); }
      }
    },
  };
}
