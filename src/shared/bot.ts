import { CARDS, isDockGear, totalCost } from "./cards.js";
import { CHANNEL, MOONS } from "./constants.js";
import {
  DOCK, act, activeSeat, at, clash, equipUsesOf, finishTurn, flippedOf, gearUsesOf, movesLeft, other, abilityOf, passThrough, powerOf, usesOf, whyNot, whyNotCard, holdCap,
  type Action, type HandCard, type Match,
} from "./rules.js";

/** A card the bot may draw but not see. */
const UNKNOWN = "?";

/** Copies what a turn can change. The bot never looks at decks or at the other hand: it only knows how many cards are left. */
function copy(match: Match, seat: number): Match {
  return {
    ...match,
    sides: match.sides.map((side, i) => ({
      ...side, deck: side.deck.map(() => UNKNOWN), looks: {},
      hand: i === seat ? [...side.hand] : [], looking: i === seat ? [...side.looking] : [],
    })),
    partner: match.partner && {
      ...match.partner, deck: match.partner.deck.map(() => UNKNOWN), looks: {}, hand: [], looking: [],
    },
    moons: match.moons.map((moon) => ({ ...moon })),
    monsters: match.monsters.map((m) => ({ ...m })),
    gears: match.gears.map((g) => ({ ...g })),
    showdown: match.showdown && { ...match.showdown, chain: match.showdown.chain.map((item) => ({ ...item })) },
  };
}

/** How good the table looks for `seat` once this turn ends, whoever's it is. */
function judge(before: Match, seat: number): number {
  const match = copy(before, seat);
  passThrough(match);
  finishTurn(match);
  if (match.winner !== -1) { return match.winner === seat ? 10_000 : -10_000; }
  const darkKills = match.dark > 0 && match.turn === 0 && match.round >= match.dark
    && match.sides[1].score + (match.round - match.dark + 1) >= match.sides[1].goal;
  if (darkKills) { return seat === 1 ? 9_500 : -9_500; }
  if (!match.sudden && match.moons.every((moon) => moon.holder === match.turn)
    && match.sides[match.turn].score >= match.sides[match.turn].goal - MOONS) {
    return match.turn === seat ? 9_000 : -9_000;
  }
  let value = 0;
  // a planet pays for as long as the match goes on
  const planet = 0.4 + 0.1 * Math.max(0, 8 - match.round);
  for (const s of [0, 1]) {
    const sign = s === seat ? 1 : -1;
    const side = match.sides[s];
    const both = match.moons.every((moon) => moon.holder === s);
    value += sign * (side.score * 9 + flippedOf(side).length * planet);
    match.moons.forEach((moon, i) => {
      if (moon.holder === s) {
        value += sign * (both && side.score >= side.goal - MOONS ? 12 : side.score >= holdCap(side) ? 4 : 8);
      } else if (s === seat && side.score >= holdCap(side) && at(match, i, other(s)).length === 0) {
        value += 6; // a free moon to capture for the last point
      }
    });
    for (const m of match.monsters) {
      if (m.owner !== s) { continue; }
      value += sign * (1 + powerOf(match, m) * (m.zone === DOCK ? 1 : 1.25) - (m.pinned ? 2 : 0) + (m.shielded ? 2 : 0) + m.armor * 0.6);
    }
    for (const g of match.gears) {
      if (g.owner !== s) { continue; }
      const card = CARDS[g.card];
      value += sign * (isDockGear(card) ? 1.2 + totalCost(card) * 0.45 : g.on === DOCK ? 0.5 + card.power * 0.3 : 0.4);
    }
  }
  for (const { card } of match.sides[seat].hand) { value += 0.6 + (CARDS[card] ? totalCost(CARDS[card]) : 5) * 0.25; } // unknown cards count as average
  return value;
}

/** Every plan worth weighing: one card, one move, or several monsters going to one moon together. */
function plans(match: Match, seat: number): Action[][] {
  const result: Action[][] = [];
  const seen = new Set<string>();
  for (const { id, card } of match.sides[seat].hand) {
    if (seen.has(card) || whyNotCard(match, seat, card)) { continue; }
    seen.add(card);
    const { aim } = CARDS[card];
    if (aim === "table") {
      result.push([{ type: "play", card: id }]);
    } else if (aim === "moon") {
      for (let moon = 0; moon < MOONS; moon++) { result.push([{ type: "play", card: id, moon }]); }
    } else {
      for (const m of match.monsters) { result.push([{ type: "play", card: id, monster: m.id }]); }
    }
  }
  for (const g of match.gears) {
    if (g.owner === seat && g.on === DOCK) {
      for (const eq of equipUsesOf(match, seat, g)) { result.push([eq]); }
    }
  }
  const movable = match.monsters.filter((m) => m.owner === seat && movesLeft(match, m) > 0);
  for (const m of movable) {
    if (m.zone !== DOCK) { result.push([{ type: "move", monster: m.id, to: DOCK }]); }
    if (m.zone !== DOCK && abilityOf(match, m, "warp")) { result.push([{ type: "move", monster: m.id, to: 1 - m.zone }]); }
  }
  const ready = movable.filter((m) => m.zone === DOCK).sort((a, b) => powerOf(match, b) - powerOf(match, a));
  for (let moon = 0; moon < MOONS; moon++) {
    for (const m of ready) { result.push([{ type: "move", monster: m.id, to: moon }]); }
    for (let n = 2; n <= ready.length; n++) {
      result.push(ready.slice(0, n).map((m) => ({ type: "move", monster: m.id, to: moon })));
    }
  }
  const addUse = (use: Extract<Action, { type: "activate" }>, cardId: string) => {
    result.push([use]);
    // some only pay off with what comes after them
    const { effect } = CARDS[cardId].action;
    if (effect.includes("{ready}")) {
      for (const friend of match.monsters.filter((o) => o.owner === seat)) {
        for (let to = 0; to < MOONS; to++) { result.push([use, { type: "move", monster: friend.id, to }]); }
      }
    } else if (effect.startsWith("Gain")) {
      for (const { id, card } of match.sides[seat].hand) { if (CARDS[card].aim === "table") { result.push([use, { type: "play", card: id }]); } }
    }
  };
  for (const m of match.monsters) for (const use of usesOf(match, seat, m)) { addUse(use, m.card); }
  for (const g of match.gears) for (const use of gearUsesOf(match, seat, g)) { addUse(use, g.card); }
  const star = match.sides[seat].hand.find(({ card }) => card === "vitrix-star");
  if (star && ready.length > 0) {
    // clear the moons, then take them with who's waiting in the dock
    result.push([{ type: "play", card: star.id }, ...ready.slice(0, MOONS).map((m, moon): Action => ({ type: "move", monster: m.id, to: moon }))]);
  }
  return result;
}

/** The bot's next action, a pass in a showdown, or null to end the turn. Ask again after each action. */
export function nextAction(match: Match, seat: number): Action | null {
  const { looking } = match.sides[seat];
  if (looking.length > 0) {
    // the biggest card it can pay for next turn, or else the cheapest
    const energy = flippedOf(match.sides[seat]).length + CHANNEL;
    const worth = ({ card }: HandCard) => (CARDS[card].cost <= energy ? totalCost(CARDS[card]) : -totalCost(CARDS[card]));
    return { type: "pick", card: [...looking].sort((a, b) => worth(b) - worth(a))[0].id };
  }
  let best: Action | null = match.showdown ? { type: "pass" } : null;
  let bestValue = judge(match, seat) + 0.01;
  for (const plan of plans(match, seat)) {
    const trial = copy(match, seat);
    if (!plan.every((action) => whyNot(trial, seat, action) === null && act(trial, seat, action))) { continue; }
    const value = judge(trial, seat);
    if (value > bestValue) {
      bestValue = value;
      best = plan[0];
    }
  }
  return best;
}

/** A whole turn between two bots, showdowns included, for tests and balance runs. Returns how many actions it took. */
export function playTurn(match: Match): number {
  for (let actions = 0; ; actions++) {
    if (match.showdown?.done) { clash(match, match.showdown.moon); }
    const action = nextAction(match, activeSeat(match));
    if (!action) { finishTurn(match); return actions; }
    act(match, activeSeat(match), action);
  }
}
