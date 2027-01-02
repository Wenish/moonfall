/**
 * When each effect of what just happened sets out, whom it goes to and when it gets there. Pure, without PixiJS or clocks, so tests can read
 * it. What one effect sets off starts only once that one has arrived, and who dies does it as they burst. `effects.ts` shows it.
 */
import type { Trigger } from "../shared/cards.js";
import type { Gain, GameEvent, Touch } from "../shared/rules.js";

export type EffectKind = Touch["what"] | Gain["what"];
/** Where an effect comes from or goes to. `card` is the card itself: in the hand, or shown beside the table. `deck`, `energy` and `side` are of this seat. */
export type Spot = { monster: number } | { gear: number } | { card: true } | { deck: number } | { energy: number } | { side: number };
/** Seconds from now. `from` is null for what somebody does to themselves: then it only arrives. */
export interface Flight { kind: EffectKind; seat: number; from: Spot | null; to: Spot; start: number; land: number; count: number; event: GameEvent; }
export interface Plan {
  flights: Flight[];
  /** When an event is shown that has to wait, in seconds: damage as it arrives, the name of an On Death as that monster bursts. */
  when: Map<GameEvent, number>;
  /** When what a card does arrives first. */
  lands: Map<GameEvent, number>;
}

/** Seconds on the way, for a shot before a clash, and until someone destroyed bursts (`DEATH_SECONDS` in `scene.ts`). */
export const FLIGHT = 0.46, SHOT = 0.16, DEATH = 0.42;
/** Between one effect and the next that has nothing to do with it, and before somebody answers. */
const NEXT = 0.2, ANSWER = 0.14;
/** Between two things that happen to the same monster. And nothing takes longer than this in all. */
const AGAIN = 0.16, MOST = 3.2;
/** These have to see somebody fall first. */
const AFTER_DEATH: ReadonlySet<Trigger> = new Set(["destroyed", "mourning", "killing", "collecting"]);
/** These have a choreography of their own, in which the damage waits too. */
const STAGED: ReadonlySet<string> = new Set(["cindra-skull", "mosshara-deny", "cafe-thunder", "cafe-sword"]);
const HITS: ReadonlySet<EffectKind> = new Set(["hurt", "destroyed", "blocked"]);

function sourceOf(event: GameEvent): Spot {
  if (event.type === "trigger") { return event.monster !== undefined ? { monster: event.monster } : { gear: event.gear }; }
  if (event.type === "activate") { return event.monster !== undefined ? { monster: event.monster } : { gear: event.gear }; }
  if (event.type === "resolve" && event.source !== -1) { return { monster: event.source }; }
  if (event.type === "resolve" && (event.gear ?? -1) !== -1) { return { gear: event.gear }; }
  if ((event.type === "charm" || event.type === "mark") && event.monster !== undefined) { return { monster: event.monster }; }
  if (event.type === "play" || event.type === "resolve" || event.type === "echo") { return { card: true }; }
  return { side: "seat" in event ? event.seat : 0 };
}

/**
 * `docked` tells of a Gear whether it stands in its dock: then its effect comes from there, not from the monster it's about. `late` is how
 * long an event has to wait anyway, for its card to be shown or a Gamble to end.
 */
export function planEffects(events: GameEvent[], { docked = () => false, late = () => 0 }: { docked?: (gear: number) => boolean; late?: (event: GameEvent) => number } = {}): Plan {
  const flights: Flight[] = [], when = new Map<GameEvent, number>(), lands = new Map<GameEvent, number>();
  /** When something last arrived at a monster, and anywhere. */
  const landed = new Map<number, number>();
  let last = 0, next = 0, shots = 0;
  const arrive = (id: number, time: number) => { landed.set(id, Math.max(landed.get(id) ?? 0, time)); last = Math.max(last, time); };
  const crowd = events.filter((e) => ("touched" in e && e.touched) || ("gains" in e && e.gains)).length, gap = Math.min(NEXT, 1.2 / Math.max(1, crowd));

  for (const [i, event] of events.entries()) {
    if (event.type === "draw") {
      flights.push({ kind: "hurt", seat: -1, from: { monster: event.monster }, to: { monster: event.target }, start: 0, land: SHOT, count: 1, event });
      const blow = events[i + 1];
      if ((blow?.type === "damage" || blow?.type === "block") && blow.monster === event.target) { when.set(blow, SHOT); }
      arrive(event.target, SHOT);
      shots = next = SHOT + ANSWER;
      continue;
    }
    if ((event.type === "damage" || event.type === "block") && !event.effect && !when.has(event)) { // a clash, after the shots before it
      if (shots) { when.set(event, shots); }
      arrive(event.monster, shots);
      continue;
    }
    if (event.type === "bounty") {
      const start = Math.max(next, (landed.get(event.monster) ?? 0) + DEATH);
      flights.push({ kind: "cards", seat: event.seat, from: { monster: event.monster }, to: { deck: event.seat }, start, land: start + FLIGHT, count: Math.min(3, event.amount), event });
      when.set(event, start);
      next = start + gap;
      continue;
    }
    const touched = ("touched" in event && event.touched) || [], gains = ("gains" in event && event.gains) || [];
    if (event.type !== "trigger" && !touched.length && !gains.length) { continue; }
    if ("card" in event && STAGED.has(event.card)) { continue; }
    const from = event.type === "trigger" && event.gear !== undefined && docked(event.gear) ? { gear: event.gear } : sourceOf(event), own = "monster" in from ? from.monster : -1;
    const dies = event.type === "trigger" && AFTER_DEATH.has(event.trigger), before = landed.get(own) ?? (dies ? last : undefined);
    let start = Math.max(next, before === undefined ? 0 : before + (dies ? DEATH : ANSWER), late(event));
    if (event.type === "echo") { start = Math.max(start, last + ANSWER); }
    const seat = "seat" in event ? event.seat : 0, times = new Map<number, number>();
    let first = Infinity;
    for (const { id, what } of touched) {
      const itself = id === own, nth = times.get(id) ?? 0, land = start + (itself ? 0 : FLIGHT) + nth * AGAIN;
      times.set(id, nth + 1);
      flights.push({ kind: what, seat, from: itself ? null : from, to: { monster: id }, start: start + nth * AGAIN, land, count: 1, event });
      arrive(id, land);
      first = Math.min(first, land);
    }
    for (const gain of gains) {
      flights.push({ kind: gain.what, seat: gain.seat, from, to: gain.what === "energy" ? { energy: gain.seat } : { deck: gain.seat }, start, land: start + FLIGHT, count: Math.min(3, gain.amount), event });
      first = Math.min(first, start + FLIGHT);
    }
    if (first < Infinity) { lands.set(event, first); next = start + gap; }
    when.set(event, start);
  }

  // an effect's damage shows as it arrives, and may be told before or after the effect itself
  const blows = new Map<number, number>();
  for (const event of events) {
    if ((event.type !== "damage" && event.type !== "block") || !event.effect || when.has(event)) { continue; }
    const arrivals = flights.filter(({ kind, to }) => HITS.has(kind) && "monster" in to && to.monster === event.monster), nth = blows.get(event.monster) ?? 0;
    blows.set(event.monster, nth + 1);
    if (arrivals.length) { when.set(event, arrivals[Math.min(nth, arrivals.length - 1)].land); }
  }

  const long = Math.max(0, ...flights.map(({ land }) => land));
  if (long > MOST) {
    const rate = MOST / long;
    for (const flight of flights) { flight.start *= rate; flight.land *= rate; }
    for (const times of [when, lands]) { for (const [event, time] of times) { times.set(event, time * rate); } }
  }
  return { flights, when, lands };
}
