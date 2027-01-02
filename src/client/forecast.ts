import { Container, Graphics } from "pixi.js";
import { forecastAction, forecastChain, forecastClash, forecastEnd, forecastReach, type Outcome } from "../shared/forecast.js";
import type { Action, Match, Touch } from "../shared/rules.js";
import { COLORS, label, sideColor } from "./theme.js";

const STRONG = 0xa8f0a0;

/** One short line about what happens on a moon. */
export function tellOf(outcome: Outcome, seat: number, names: [string, string], watching: boolean) {
  const mine = outcome.power[seat], theirs = outcome.power[1 - seat], power = theirs > 0 || outcome.fallen.length > 0 ? `${mine} vs ${theirs}` : "";
  const tell = (who: string, power: string, color: number) => ({ text: power ? `${who} (${power})` : who, who, power, color });
  if (outcome.standoff) { return tell("Standoff", `${mine} vs ${theirs}`, COLORS.lamp); }
  if (outcome.holder === -1) { return tell("Nobody stays", power, COLORS.lamp); }
  const own = outcome.holder === seat;
  const who = own ? (watching ? `${names[0]} holds it` : `${names[0]} hold it`) : `${names[1]} holds it`;
  return tell(who, power, sideColor(own));
}

function mark(text: string, color: number) {
  const root = new Container(), back = new Graphics(), words = label(text, 15, { fontWeight: "800", fill: color });
  words.anchor.set(0.5);
  const width = words.width + 16;
  back.roundRect(-width / 2, -12, width, 24, 12).fill({ color: COLORS.panel, alpha: 0.94 }).stroke({ width: 1.5, color });
  root.addChild(back, words);
  return root;
}

function cross() {
  const g = new Graphics().circle(0, 0, 13).fill(COLORS.panel).stroke({ width: 2, color: COLORS.danger });
  return g.moveTo(-6, -6).lineTo(6, 6).moveTo(6, -6).lineTo(-6, 6).stroke({ width: 3.5, color: COLORS.danger, cap: "round" });
}

/** What a move would do. Each answer is worked out once for a state of the match. */
export function createForecast() {
  const root = new Container({ eventMode: "none" });
  /** Changes in Power only show while somebody aims, so they're in front of the card and the ring they aim with. */
  const front = new Container({ eventMode: "none" });
  let match: Match | null = null, key = "", seat = 0, viewer = -1, crew: number | undefined;
  const known = new Map<string, unknown>();
  const nobody: Touch[] = [], empty = new Map<number, Touch[]>();
  const moons = new Map<number, Container>(), pieces = new Map<number, Container>(), numbers = new Set<number>();
  let drawn = "";

  function once<T>(what: string, make: (match: Match) => T): T | null {
    if (!match) { return null; }
    if (!known.has(what)) { known.set(what, make(match)); }
    return known.get(what) as T;
  }
  function clear() {
    for (const child of [...root.removeChildren(), ...front.removeChildren()]) { child.destroy({ children: true }); }
    moons.clear();
    pieces.clear();
    numbers.clear();
    drawn = "";
  }

  return {
    root, front,
    /** `next` in the order of the rules. `crew` is which of two plays in The Long Night. */
    set(next: Match | null, bottom: number, who: number, which?: number) {
      if (!next) { match = null; key = ""; known.clear(); return clear(); }
      const now = JSON.stringify([next, bottom, who, which ?? -1]);
      if (now === key) { return; }
      key = now;
      match = next;
      seat = bottom;
      viewer = who;
      crew = which;
      known.clear();
    },
    clash: () => once("clash", (m) => forecastClash(m, viewer)),
    action: (action: Action) => (viewer < 0 ? null : once(JSON.stringify(action), (m) => forecastAction(m, seat, action, crew))) ?? null,
    /** Whom an action is about by itself, without the clash after it. */
    reach: (action: Action) => (viewer < 0 ? null : once(`reach ${JSON.stringify(action)}`, (m) => forecastReach(m, seat, action, crew))) ?? nobody,
    /** The same for everything that waits in a showdown. */
    chain: () => once("chain", (m) => forecastChain(m, viewer)) ?? empty,
    /** Whether it already says with a cross or a number what this does to a monster. A cross can also be about the clash after it. */
    tells: (id: number, what: Touch["what"]) => numbers.has(id) || (pieces.has(id) && what === "destroyed"),
    end: () => (viewer < 0 ? 0 : once("end", (m) => forecastEnd(m, seat)) ?? 0),
    /** Draws lines under the moons' labels, crosses on who falls, and changes in Power beside them. */
    show(lines: { moon: number; text: string; color: number }[], outcome: Outcome | null, changes: boolean, seatOf: (id: number) => number) {
      const deltas = changes && outcome ? outcome.changes.filter(({ by, damage }) => by - damage !== 0) : [];
      const fallen = outcome?.fallen ?? [];
      const now = JSON.stringify([lines, fallen, deltas, seat]);
      if (now === drawn) { return; }
      clear();
      drawn = now;
      for (const { moon, text, color } of lines) { const node = mark(text, color); moons.set(moon, node); root.addChild(node); }
      for (const id of fallen) { const node = cross(); pieces.set(id, node); root.addChild(node); }
      for (const { id, by, damage } of deltas) {
        const delta = by - damage, good = (delta > 0) === (seatOf(id) === seat);
        const node = mark(delta > 0 ? `+${delta}` : String(delta), good ? STRONG : COLORS.danger);
        pieces.set(id, node);
        numbers.add(id);
        front.addChild(node);
      }
    },
    place(moon: (i: number) => Container | null, piece: (id: number) => { x: number; y: number } | null) {
      for (const [i, node] of moons) { const at = moon(i); node.visible = !!at; if (at) { node.position.set(at.x, at.y + 31); } }
      for (const [id, node] of pieces) {
        const at = piece(id);
        node.visible = !!at;
        if (at) { node.position.set(at.x, at.y + 32); }
      }
    },
  };
}
