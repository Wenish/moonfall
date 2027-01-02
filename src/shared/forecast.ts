import {
  DOCK, TOUCHES, act, at, clash, drawFirst, findGear, finishTurn, powerOf, totalPower, whyNot,
  type Action, type ChainItem, type GameEvent, type HandCard, type Match, type Side, type Touch,
} from "./rules.js";

/** A card the viewer may not see. */
const UNKNOWN = "?";

/** What an action or a showdown would lead to. Nobody knows how a Gamble ends, so neither what a win nor what a loss brings is in it. */
export interface Outcome {
  /** The moon it's about, `DOCK` (-1) when none is. */
  moon: number;
  /** The seat left standing alone on `moon` afterwards, -1 when nobody does. */
  holder: number;
  /** What each seat deals in the clash, after the chain resolved and Quickdraws were dealt. Without a clash, each seat's Power there afterwards. */
  power: [number, number];
  /** Monsters on the table before that are destroyed. */
  fallen: number[];
  /** Monsters that stay: `by` is the change in their Power, `damage` the change in their damage. */
  changes: { id: number; by: number; damage: number }[];
  standoff: boolean;
}

const hide = ({ id }: HandCard): HandCard => ({ id, card: UNKNOWN });
const keep = (c: HandCard): HandCard => c.card ? { ...c } : { id: c.id, card: UNKNOWN };

function copySide(side: Side, open: boolean): Side {
  const cards = open ? keep : hide;
  return {
    ...side,
    planets: [...side.planets],
    deck: side.deck.map(() => UNKNOWN),
    hand: side.hand.map(cards),
    looking: side.looking.map(cards),
    looks: {},
    energies: [...side.energies],
    pile: [...side.pile].sort((a, b) => a - b),
    charms: [...side.charms],
    polished: [...side.polished],
    marks: [...side.marks],
    fired: [...side.fired],
  };
}

/** Clients get -1 where the rules leave something out. */
function copyItem(item: ChainItem): ChainItem {
  const next = { ...item };
  if (next.monster === -1) { delete next.monster; }
  if (next.moon === -1) { delete next.moon; }
  if (next.crew === -1) { delete next.crew; }
  return next;
}

function viewOf(match: Match, viewer: number, crew?: number): Match {
  const waiting = crew !== undefined && match.partner !== null && viewer === 0 && crew !== match.lead;
  const copy: Match = {
    ...match,
    sides: match.sides.map((side, seat) => copySide(side, seat === viewer && !waiting)),
    partner: match.partner ? copySide(match.partner, waiting) : null,
    bets: [], seed: 0,
    moons: match.moons.map((moon) => ({ ...moon })),
    monsters: match.monsters.map((m) => ({ ...m })),
    gears: match.gears.map((g) => ({ ...g })),
    showdown: match.showdown ? { ...match.showdown, chain: match.showdown.chain.map(copyItem) } : null,
  };
  // The client's match starts counting at 0: new monsters mustn't share an id or arrive before old ones.
  let last = copy.nextId - 1;
  for (const m of copy.monsters) { last = Math.max(last, m.id, m.order); }
  for (const g of copy.gears) { last = Math.max(last, g.id); }
  for (const item of copy.showdown?.chain ?? []) { last = Math.max(last, item.id); }
  for (const side of copy.partner ? [...copy.sides, copy.partner] : copy.sides) {
    for (const c of side.hand) { last = Math.max(last, c.id); }
    for (const c of side.looking) { last = Math.max(last, c.id); }
  }
  copy.nextId = last + 1;
  return copy;
}

/** A copy of the match with only what `viewer` may know. -1 sees no hands. */
export function publicMatch(match: Match, viewer: number): Match {
  return viewOf(match, viewer);
}

const powers = (match: Match, moon: number): [number, number] =>
  moon >= 0 && match.moons[moon] ? [totalPower(match, moon, 0), totalPower(match, moon, 1)] : [0, 0];

/** Plays out the showdown with every pass given for a whole side. Returns the Power there before the clash, if there is one. */
function playOut(match: Match, events: GameEvent[]): [number, number] | null {
  const limit = 6 * ((match.showdown?.chain.length ?? 0) + 2);
  for (let i = 0; match.showdown; i++) {
    if (i >= limit) { throw new Error("The showdown doesn't end"); }
    const { moon, done, priority } = match.showdown;
    if (done) {
      const drawn = viewOf(match, -1);
      drawFirst(drawn, moon, []);
      const power = powers(drawn, moon);
      events.push(...clash(match, moon));
      return power;
    }
    events.push(...act(match, priority, { type: "pass" }));
  }
  return null;
}

function outcome(before: Match, after: Match, moon: number, clashed: [number, number] | null, events: GameEvent[]): Outcome {
  const now = new Map(after.monsters.map((m) => [m.id, m]));
  const fallen: number[] = [], changes: Outcome["changes"] = [];
  for (const was of before.monsters) {
    const is = now.get(was.id);
    if (!is) { fallen.push(was.id); continue; }
    const by = powerOf(after, is) - powerOf(before, was), damage = is.damage - was.damage;
    if (by !== 0 || damage !== 0) { changes.push({ id: was.id, by, damage }); }
  }
  const known = moon >= 0 && !!after.moons[moon];
  const standing = known ? [0, 1].filter((seat) => at(after, moon, seat).length > 0) : [];
  return {
    moon: known ? moon : DOCK,
    holder: standing.length === 1 ? standing[0] : -1,
    power: clashed ?? (known ? powers(after, moon) : [0, 0]),
    fallen,
    changes,
    standoff: events.some((e) => e.type === "standoff"),
  };
}

/** How the current showdown ends if nobody does anything more. */
export function forecastClash(match: Match, viewer: number): Outcome | null {
  try {
    if (!match.showdown || match.winner !== -1) { return null; }
    const before = viewOf(match, viewer), after = viewOf(before, viewer);
    const events: GameEvent[] = [];
    const clashed = playOut(after, events);
    return outcome(before, after, match.showdown.moon, clashed, events);
  } catch {
    return null;
  }
}

/** The moon an action outside a showdown is about. */
function moonOf(before: Match, after: Match, action: Action): number {
  const zone = (id: number | undefined) => before.monsters.find((m) => m.id === id)?.zone ?? DOCK;
  const places: (number | undefined)[] = [];
  if (action.type === "move") { places.push(action.to, zone(action.monster)); }
  if (action.type === "play") { places.push(action.moon, zone(action.monster)); }
  if (action.type === "equip") { places.push(zone(action.monster)); }
  if (action.type === "activate") {
    const gear = findGear(before, action.gear);
    places.push(zone(action.target), zone(gear ? gear.on : action.monster));
  }
  const aimed = places.find((p) => p !== undefined && p >= 0 && !!before.moons[p]);
  if (aimed !== undefined) { return aimed; }
  for (const was of before.monsters) {
    const is = after.monsters.find((m) => m.id === was.id);
    const touched = !is || is.zone !== was.zone || is.damage !== was.damage || powerOf(before, was) !== powerOf(after, is);
    if (!touched) { continue; }
    if (was.zone >= 0) { return was.zone; }
    if (is && is.zone >= 0) { return is.zone; }
  }
  return after.monsters.find((m) => m.zone >= 0 && !before.monsters.some((was) => was.id === m.id))?.zone ?? DOCK;
}

/** What an action would do, with any showdown then played out to its end. */
export function forecastAction(match: Match, seat: number, action: Action, crew?: number): Outcome | null {
  try {
    if (seat !== 0 && seat !== 1) { return null; }
    const before = viewOf(match, seat, crew), after = viewOf(before, seat, crew);
    if (whyNot(after, seat, action, crew) !== null) { return null; }
    const events = act(after, seat, action, crew);
    const started = events.find((e) => e.type === "showdown");
    const fought = before.showdown?.moon ?? (started?.type === "showdown" ? started.moon : undefined) ?? after.showdown?.moon;
    const clashed = playOut(after, events);
    return outcome(before, after, fought ?? moonOf(before, after, action), clashed, events);
  } catch {
    return null;
  }
}

/** One thing for each monster that's there now: the most important. */
function worst(before: Match, touched: Touch[]): Touch[] {
  const all = new Map<number, Touch>();
  for (const touch of touched) {
    const known = all.get(touch.id);
    if (before.monsters.some((m) => m.id === touch.id) && (!known || TOUCHES.indexOf(touch.what) < TOUCHES.indexOf(known.what))) { all.set(touch.id, touch); }
  }
  return [...all.values()];
}

/**
 * Whom an action is about by itself: a card with its On Play, a move with that monster's On Attack. Not what others do because of it, and not
 * the clash after it. In a showdown it's what this would do if it happened right away.
 */
export function forecastReach(match: Match, seat: number, action: Action, crew?: number): Touch[] {
  try {
    if (seat !== 0 && seat !== 1) { return []; }
    const before = viewOf(match, seat, crew), after = viewOf(before, seat, crew);
    if (whyNot(after, seat, action, crew) !== null) { return []; }
    const waiting = after.showdown?.chain.length ?? 0, events = act(after, seat, action, crew);
    const top = after.showdown?.chain.at(-1), first = events.find((e) => e.type === "play" || e.type === "activate");
    let monster = action.type === "move" ? action.monster : undefined, gear = action.type === "equip" ? action.gear : undefined;
    if (first?.type === "play") { gear = first.gear; if (gear === undefined) { monster = first.monster; } }
    const played = first?.type === "play" && action.type === "play" && !before.monsters.some((m) => m.id === first.monster);
    const own = events.filter((e) => e === first || e.type === "echo"
      || (e.type === "trigger" && (gear !== undefined ? e.gear === gear : monster !== undefined && (action.type === "move" || played) && e.monster === monster)));
    if (first && top && after.showdown.chain.length > waiting) {
      own.push(...act(after, after.showdown.priority, { type: "pass" }).filter((e) => e.type === "resolve" || e.type === "echo"));
    }
    // what keywords do to their own monster is no news
    return worst(before, own.flatMap((e) => ("touched" in e && e.touched?.filter(({ id }) => e.type !== "trigger" || !e.ability || id !== e.monster)) || []));
  } catch {
    return [];
  }
}

/** Whom each Trick or Action on the chain touches, by its id, if nobody does anything more. */
export function forecastChain(match: Match, viewer: number): Map<number, Touch[]> {
  const all = new Map<number, Touch[]>();
  try {
    const before = viewOf(match, viewer), after = viewOf(before, viewer);
    for (let top = after.showdown?.chain.at(-1); top; top = after.showdown?.chain.at(-1)) {
      const { id } = top, events: GameEvent[] = [];
      for (let i = 0; i < 3 && after.showdown?.chain.some((item) => item.id === id); i++) { events.push(...act(after, after.showdown.priority, { type: "pass" })); }
      if (after.showdown?.chain.some((item) => item.id === id)) { break; }
      all.set(id, worst(before, events.flatMap((e) => ((e.type === "resolve" || e.type === "echo") && e.touched) || [])));
    }
  } catch { /* then it isn't shown */ }
  return all;
}

/** The points `seat` gains by ending the turn now. */
export function forecastEnd(match: Match, seat: number): number {
  try {
    if (match.winner !== -1 || match.turn !== seat) { return 0; }
    const after = viewOf(match, seat), had = after.sides[seat].score;
    playOut(after, []);
    if (after.winner === -1) { finishTurn(after); }
    return after.sides[seat].score - had;
  } catch {
    return 0;
  }
}
