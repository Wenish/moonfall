import type { Graphics } from "pixi.js";
import type { Touch } from "../shared/rules.js";
import { COLORS } from "./theme.js";

/**
 * Whom something will be about, before it happens: a ring around them, with a small sign that says what it does to them. What happens then
 * is shown by `effects.ts`. Everything here is in pixels of the screen.
 */
export interface XY { x: number; y: number; }
/** Something on the table. `last` is where it was, in case it's gone by now. */
export interface Place { monster?: number; gear?: number; moon?: number; last: XY | null; }
/** A monster that's touched, and where it was. */
export interface Touched { what: Touch["what"]; at: Place; }

/** How wide the ring around a monster, a Gear and a moon is. Rings lie on the table, so they're lower than wide. */
export const RING = { monster: 46, gear: 40, moon: 112 }, FLAT = 0.66;
const GOOD = 0xa8f0a0, BAD = COLORS.danger;
const GOODS: ReadonlySet<Touch["what"]> = new Set(["stronger", "guarded", "blocked", "healed", "ready"]);
const ringOf = (place: Place) => (place.monster !== undefined ? RING.monster : place.gear !== undefined ? RING.gear : RING.moon);

/** `where` is the place of something on the screen right now, or null, and `zoom` how large the interface is. */
export function createReach(g: Graphics, where: (place: Place) => XY | null, zoom: () => number) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function spot(place: Place): XY | null {
    const at = where(place);
    if (at) { place.last = { x: at.x, y: at.y }; }
    return place.last;
  }
  /** A way that bends up a little: from 0 to 1. */
  function path(from: XY, to: XY, lift = 50): (t: number) => XY {
    const bend = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift * zoom() };
    return (t) => { const u = 1 - t; return { x: u * u * from.x + 2 * u * t * bend.x + t * t * to.x, y: u * u * from.y + 2 * u * t * bend.y + t * t * to.y }; };
  }
  function ring(at: XY | null, radius: number, color: number, alpha = 1, width = 4) {
    const s = zoom();
    if (at) { g.ellipse(at.x, at.y, radius * s, radius * FLAT * s).stroke({ width: width * s, color, alpha }); }
  }
  /** Dots that run from one place to another. They stand still for who asked for less motion. */
  function dots(from: XY, to: XY, color: number, time: number, lift = 40) {
    const s = zoom(), way = path(from, to, lift);
    for (let i = 0; i < 9; i++) {
      const t = (i / 9 + (calm ? 0.05 : time * 0.45)) % 1, p = way(t);
      g.circle(p.x, p.y, (3.5 + t * 3) * s).fill({ color, alpha: Math.sin(t * Math.PI) });
    }
  }
  /** What happens to them, at the front of their ring. Every sign has a shape of its own, so it works without its color. */
  function sign(at: XY, what: Touch["what"], color: number, alpha = 1) {
    if (what === "new") { return; }
    const s = zoom(), x = at.x, y = at.y + RING.monster * FLAT * s, ink = GOODS.has(what) ? GOOD : what === "moved" ? COLORS.text : BAD;
    const p = (dx: number, dy: number): [number, number] => [x + dx * s, y + dy * s], stroke = { width: 2.8 * s, color: ink, alpha, cap: "round", join: "round" } as const;
    g.circle(x, y, 13 * s).fill({ color: COLORS.panel, alpha: 0.95 * alpha }).stroke({ width: 2 * s, color, alpha });
    if (what === "hurt") { // a sword
      g.moveTo(...p(-3, 3)).lineTo(...p(6, -6)).moveTo(...p(-6, -0.5)).lineTo(...p(0.5, 6)).moveTo(...p(-3, 3)).lineTo(...p(-6, 6)).stroke(stroke);
    } else if (what === "destroyed") {
      g.moveTo(...p(-5, -5)).lineTo(...p(5, 5)).moveTo(...p(5, -5)).lineTo(...p(-5, 5)).stroke({ ...stroke, width: 3.5 * s });
    } else if (what === "stronger" || what === "weaker") {
      const up = what === "stronger" ? 1 : -1;
      g.poly([...p(-6.5, 0), ...p(0, -7 * up), ...p(6.5, 0), ...p(2.5, 0), ...p(2.5, 6.5 * up), ...p(-2.5, 6.5 * up), ...p(-2.5, 0)]).fill({ color: ink, alpha });
    } else if (what === "guarded" || what === "blocked") {
      g.poly([...p(-6, -5), ...p(0, -7.5), ...p(6, -5), ...p(5.5, 2), ...p(0, 7.5), ...p(-5.5, 2)]).fill({ color: ink, alpha });
    } else if (what === "held") { // a pin
      g.circle(...p(0, -4), 3.8 * s).fill({ color: ink, alpha }).moveTo(...p(0, -1)).lineTo(...p(0, 7.5)).stroke(stroke);
    } else if (what === "marked") {
      g.star(x, y, 5, 8.5 * s, 4 * s).fill({ color: COLORS.lamp, alpha });
    } else if (what === "dazed") { // round and round
      for (let i = 0; i <= 22; i++) { const a = i * 0.55, far = 0.6 + i * 0.32, [px, py] = p(Math.cos(a) * far, Math.sin(a) * far); if (i) { g.lineTo(px, py); } else { g.moveTo(px, py); } }
      g.stroke({ ...stroke, width: 2.2 * s });
    } else if (what === "healed") {
      g.moveTo(...p(-6, 0)).lineTo(...p(6, 0)).moveTo(...p(0, -6)).lineTo(...p(0, 6)).stroke({ ...stroke, width: 4 * s });
    } else if (what === "moved") {
      g.moveTo(...p(-6.5, 5)).quadraticCurveTo(...p(-4, -7), ...p(3.5, -1)).stroke(stroke).poly([...p(7, 3), ...p(0, 3.2), ...p(5.6, -4.2)]).fill({ color: ink, alpha });
    } else { // ready: once around
      g.moveTo(...p(5.5 * Math.cos(-0.5), 5.5 * Math.sin(-0.5))).arc(x, y, 5.5 * s, -0.5, -5.4, true).stroke({ ...stroke, width: 2.5 * s }).poly([...p(7.8, 1.2), ...p(1, -2.2), ...p(7.6, -6.2)]).fill({ color: ink, alpha });
    }
  }

  return {
    ring, dots, spot,
    /** A ring around everyone it touches, and a sign unless something else `tells` it. */
    show(to: Touched[], color: number, { alpha = 1, tells = () => false }: { alpha?: number; tells?: (id: number, what: Touch["what"]) => boolean } = {}) {
      for (const { at, what } of to) {
        const p = spot(at);
        if (!p) { continue; }
        ring(p, ringOf(at), color, alpha);
        if (at.monster !== undefined && !tells(at.monster, what)) { sign(p, what, color, alpha); }
      }
    },
  };
}
