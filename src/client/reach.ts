import type { Graphics } from "pixi.js";
import type { Touch } from "../shared/rules.js";
import { COLORS } from "./theme.js";

/**
 * Who does something to whom, on the table: a line begins at what does it and ends in a ring around whoever it's about, with a small sign
 * that says what happens there. It's the same before, while and after it happens. Everything here is in pixels of the screen.
 */
export interface XY { x: number; y: number; }
/** Something on the table. `last` is where it was, in case it's gone by now. */
export interface Place { monster?: number; gear?: number; moon?: number; last: XY | null; }
/** A monster that's touched, and where it was. */
export interface Touched { what: Touch["what"]; at: Place; }

/** How wide the ring around a monster, a Gear and a moon is. Rings lie on the table, so they're lower than wide. */
export const RING = { monster: 46, gear: 40, moon: 112 }, FLAT = 0.66;
const GOOD = 0xa8f0a0, BAD = COLORS.danger;
/** Seconds a line stays that shows what just happened, until it has reached its end, and until it's gone. */
const LIFE = 1.3, REACH = 0.22, FADE = 0.35;

const ringOf = (place: Place) => (place.monster !== undefined ? RING.monster : place.gear !== undefined ? RING.gear : RING.moon);

interface Trace { from: Place | null; to: Touched[]; color: number; age: number; }

/** `where` is the place of something on the screen right now, or null, and `zoom` how large the interface is. */
export function createReach(g: Graphics, where: (place: Place) => XY | null, zoom: () => number) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let traces: Trace[] = [];

  function spot(place: Place): XY | null {
    const at = where(place);
    if (at) { place.last = { x: at.x, y: at.y }; }
    return place.last;
  }
  /** The way of a line that bends up a little: from 0 to 1. */
  function path(from: XY, to: XY, lift = 50): (t: number) => XY {
    const bend = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift * zoom() };
    return (t) => { const u = 1 - t; return { x: u * u * from.x + 2 * u * t * bend.x + t * t * to.x, y: u * u * from.y + 2 * u * t * bend.y + t * t * to.y }; };
  }
  function ring(at: XY | null, radius: number, color: number, alpha = 1, width = 4) {
    const s = zoom();
    if (at) { g.ellipse(at.x, at.y, radius * s, radius * FLAT * s).stroke({ width: width * s, color, alpha }); }
  }
  /** A line that ends at the edge of a ring, with a head. What's within the ring already needs none. `part` is how much of it is there. */
  function line(from: XY, to: XY, radius: number, color: number, alpha = 0.85, part = 1) {
    const s = zoom(), inside = (p: XY) => Math.hypot(p.x - to.x, (p.y - to.y) / FLAT) < radius * s;
    if (Math.hypot(from.x - to.x, (from.y - to.y) / FLAT) < radius * s * 1.5) { return; }
    const way = path(from, to), points: XY[] = [from];
    for (let i = 1; i <= 24 && i / 24 <= part; i++) {
      const p = way(i / 24);
      if (inside(p)) { break; }
      points.push(p);
    }
    if (points.length < 2) { return; }
    const draw = (width: number, color: number, alpha: number) => {
      g.moveTo(points[0].x, points[0].y);
      for (const p of points.slice(1)) { g.lineTo(p.x, p.y); }
      g.stroke({ width: width * s, color, alpha, cap: "round", join: "round" });
    };
    draw(8, COLORS.space, alpha * 0.45);
    draw(4.5, color, alpha);
    const end = points.at(-1), before = points.at(-2), turn = Math.atan2(end.y - before.y, end.x - before.x);
    const corner = (angle: number, far: number) => [end.x + Math.cos(turn + angle) * far * s, end.y + Math.sin(turn + angle) * far * s];
    g.poly([...corner(0, 11), ...corner(2.4, 10), ...corner(-2.4, 10)]).fill({ color, alpha });
  }
  /** Dots that run along a line. They stand still for who asked for less motion. */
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
    const s = zoom(), x = at.x, y = at.y + RING.monster * FLAT * s, ink = what === "stronger" || what === "guarded" || what === "ready" ? GOOD : what === "moved" ? COLORS.text : BAD;
    const p = (dx: number, dy: number): [number, number] => [x + dx * s, y + dy * s], stroke = { width: 2.8 * s, color: ink, alpha, cap: "round", join: "round" } as const;
    g.circle(x, y, 13 * s).fill({ color: COLORS.panel, alpha: 0.95 * alpha }).stroke({ width: 2 * s, color, alpha });
    if (what === "hurt") { // a sword
      g.moveTo(...p(-3, 3)).lineTo(...p(6, -6)).moveTo(...p(-6, -0.5)).lineTo(...p(0.5, 6)).moveTo(...p(-3, 3)).lineTo(...p(-6, 6)).stroke(stroke);
    } else if (what === "destroyed") {
      g.moveTo(...p(-5, -5)).lineTo(...p(5, 5)).moveTo(...p(5, -5)).lineTo(...p(-5, 5)).stroke({ ...stroke, width: 3.5 * s });
    } else if (what === "stronger" || what === "weaker") {
      const up = what === "stronger" ? 1 : -1;
      g.poly([...p(-6.5, 0), ...p(0, -7 * up), ...p(6.5, 0), ...p(2.5, 0), ...p(2.5, 6.5 * up), ...p(-2.5, 6.5 * up), ...p(-2.5, 0)]).fill({ color: ink, alpha });
    } else if (what === "guarded") {
      g.poly([...p(-6, -5), ...p(0, -7.5), ...p(6, -5), ...p(5.5, 2), ...p(0, 7.5), ...p(-5.5, 2)]).fill({ color: ink, alpha });
    } else if (what === "held") { // a pin
      g.circle(...p(0, -4), 3.8 * s).fill({ color: ink, alpha }).moveTo(...p(0, -1)).lineTo(...p(0, 7.5)).stroke(stroke);
    } else if (what === "moved") {
      g.moveTo(...p(-6.5, 5)).quadraticCurveTo(...p(-4, -7), ...p(3.5, -1)).stroke(stroke).poly([...p(7, 3), ...p(0, 3.2), ...p(5.6, -4.2)]).fill({ color: ink, alpha });
    } else { // ready: once around
      g.moveTo(...p(5.5 * Math.cos(-0.5), 5.5 * Math.sin(-0.5))).arc(x, y, 5.5 * s, -0.5, -5.4, true).stroke({ ...stroke, width: 2.5 * s }).poly([...p(7.8, 1.2), ...p(1, -2.2), ...p(7.6, -6.2)]).fill({ color: ink, alpha });
    }
  }

  return {
    ring, line, dots, sign, spot,
    /** Lines from one place to everyone it touches, each with its ring, and a sign unless something else `tells` it. Without a place only who's touched shows. */
    show(from: XY | null, to: Touched[], color: number, { alpha = 1, part = 1, tells = () => false }: { alpha?: number; part?: number; tells?: (id: number, what: Touch["what"]) => boolean } = {}) {
      const places = to.flatMap(({ at, what }) => { const p = spot(at); return p ? [{ at, what, p: { x: p.x, y: p.y } }] : []; });
      if (from) { for (const { at, p } of places) { line(from, p, ringOf(at), color, 0.85 * alpha, part); } }
      if (part < 1) { return; }
      for (const { at, what, p } of places) {
        ring(p, ringOf(at), color, alpha);
        if (at.monster !== undefined && !tells(at.monster, what)) { sign(p, what, color, alpha); }
      }
    },
    /** Something just happened: shows it for a moment. */
    trace(from: Place | null, to: Touched[], color: number) {
      if (from) { spot(from); }
      for (const { at } of to) { spot(at); }
      if (to.length > 0) { traces.push({ from, to, color, age: 0 }); }
    },
    clear() { traces = []; },
    /** `hide` keeps the time going without drawing. */
    tick(dt: number, hide = false) {
      for (const trace of traces) { trace.age += dt; }
      traces = traces.filter(({ age }) => age < LIFE);
      if (hide) { return; }
      for (const { from, to, color, age } of traces) {
        const start = from && spot(from);
        this.show(start ? { x: start.x, y: start.y } : null, to, color, { alpha: Math.min(1, (LIFE - age) / FADE), part: calm || !start ? 1 : Math.min(1, age / REACH) });
      }
    },
  };
}
