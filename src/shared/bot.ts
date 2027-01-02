import { CARDS, isDockGear, totalCost } from "./cards.js";
import { CHANNEL } from "./constants.js";
import { asksFor, bestCall, worthSwapping, type Bet } from "./gambles.js";
import {
  DOCK, act, activeSeat, at, clash, equipUsesOf, finishTurn, flippedOf, gearUsesOf, movesLeft, other, abilityOf, passThrough, powerOf, quickdrawOf, usesOf, whyNot, whyNotCard, holdCap,
  type Action, type HandCard, type Match, type Monster, type Trial, heldBy, reignOf,
} from "./rules.js";

/** A card the bot may draw but not see. */
const UNKNOWN = "?";

/** How lucky a bot tries to be with a plan that Gambles, to see what it brings on average. */
const LUCK = [1 / 8, 3 / 8, 5 / 8, 7 / 8];
/** What a side may know of its deck as a match is copied: which cards are left in it, sorted so that their order tells nothing. */
const freshTrial = (match: Match, seat: number): Trial =>
  ({ left: match.sides.map(({ deck }, s) => (s === seat ? deck.filter((card) => CARDS[card]).sort() : null)), luck: 1 / 2, gambles: 0, paid: [0, 0] });

/** Copies what a turn can change. The bot never looks at the next card or at the other hand: it only knows how many cards are left, and what its own cost. */
function copy(match: Match, seat: number, luck?: number): Match {
  const trial = match.trial ?? freshTrial(match, seat);
  return {
    ...match,
    bets: [],
    trial: { ...trial, luck: luck ?? trial.luck, paid: [...trial.paid] },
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

/**
 * How a bot likes to play. The weights are 1 for the usual bot: `moons` are points and held moons, `board` the monsters and Gear on the
 * table, `hand` the cards kept, `energy` the planets on the table, and `attack` how gladly it starts a showdown. `mistakes` is how often
 * it takes a worse option, from 0 to 1. `deep` looks one step further.
 */
export interface BotStyle { moons: number; board: number; hand: number; energy: number; attack: number; mistakes: number; deep: boolean; }

/** What one more point of Quickdraw is worth, a card a Bounty may bring, and one the enemy drew for a Bounty. */
const QUICK = 0.7, PRICE = 0.9, PAID = 1.8;
/** What the keywords on a monster are worth to its owner, besides its Power. */
const keywordsWorth = (match: Match, m: Monster) => {
  const legacy = abilityOf(match, m, "legacy");
  const heir = legacy && match.monsters.some((o) => o !== m && o.owner === m.owner && o.zone === m.zone);
  return quickdrawOf(match, m) * QUICK + (heir ? legacy * 0.5 : 0) - Math.min(m.bounty, match.sides[other(m.owner)].deck.length) * PRICE;
};

/** What it's worth that Dr. Mofu is one turn short of winning. Two turns short is half of that, and so on. */
const DOOM = 18;
const reignWorth = (match: Match, seat: number) => {
  const reign = reignOf(match);
  return reign ? (reign.seat === seat ? 1 : -1) * DOOM / Math.max(1, reign.of - reign.count) : 0;
};

/** How good the table looks for `seat` once this turn ends, whoever's it is. */
function judge(before: Match, seat: number, style?: BotStyle): number {
  const match = copy(before, seat);
  passThrough(match);
  finishTurn(match);
  if (match.winner !== -1) { return match.winner === seat ? 10_000 : -10_000; }
  const darkKills = match.dark > 0 && match.turn === 0 && match.round >= match.dark
    && match.sides[1].score + (match.round - match.dark + 1) >= match.sides[1].goal;
  if (darkKills) { return seat === 1 ? 9_500 : -9_500; }
  const reign = reignOf(match), held = heldBy(match, match.turn);
  if ((reign?.seat === match.turn && reign.count + 1 >= reign.of)
    || (!match.sudden && held >= 2 && match.sides[match.turn].score >= match.sides[match.turn].goal - held)) {
    return match.turn === seat ? 9_000 : -9_000;
  }
  if (style) { return styled(match, seat, style); }
  let value = 0;
  // a planet pays for as long as the match goes on
  const planet = 0.4 + 0.1 * Math.max(0, 8 - match.round);
  for (const s of [0, 1]) {
    const sign = s === seat ? 1 : -1;
    const side = match.sides[s];
    const held = heldBy(match, s);
    value += sign * (side.score * 9 + flippedOf(side).length * planet);
    match.moons.forEach((moon, i) => {
      if (moon.holder === s) {
        value += sign * (held >= 2 && side.score >= side.goal - held ? 12 : side.score >= holdCap(side) ? 4 : 8);
      } else if (s === seat && side.score >= holdCap(side) && at(match, i, other(s)).length === 0) {
        value += 6; // a free moon to capture for the last point
      }
    });
    for (const m of match.monsters) {
      if (m.owner !== s) { continue; }
      value += sign * (1 + powerOf(match, m) * (m.zone === DOCK ? 1 : 1.25) - (m.pinned ? 2 : 0) + (m.shielded ? 2 : 0) + m.armor * 0.6 + keywordsWorth(match, m));
    }
    for (const g of match.gears) {
      if (g.owner !== s) { continue; }
      const card = CARDS[g.card];
      value += sign * (isDockGear(card) ? 1.2 + totalCost(card) * 0.45 : g.on === DOCK ? 0.5 + card.power * 0.3 : 0.4);
    }
  }
  for (const { card } of match.sides[seat].hand) { value += 0.6 + (CARDS[card] ? totalCost(CARDS[card]) : 5) * 0.25; } // unknown cards count as average
  return value + reignWorth(match, seat) - match.trial.paid[other(seat)] * PAID; // theirs aren't seen, so what a Bounty brought them is counted here
}

/** The same as the end of `judge`, for a table whose turn is over, weighed by a style. */
function styled(match: Match, seat: number, style: BotStyle): number {
  let value = 0;
  const planet = 0.4 + 0.1 * Math.max(0, 8 - match.round);
  for (const s of [0, 1]) {
    const sign = s === seat ? 1 : -1;
    const side = match.sides[s];
    const held = heldBy(match, s);
    value += sign * (side.score * 9 * style.moons + flippedOf(side).length * planet * style.energy);
    match.moons.forEach((moon, i) => {
      if (moon.holder === s) {
        value += sign * (held >= 2 && side.score >= side.goal - held ? 12 : side.score >= holdCap(side) ? 4 : 8) * style.moons;
      } else if (s === seat && side.score >= holdCap(side) && at(match, i, other(s)).length === 0) {
        value += 6 * style.moons;
      }
    });
    for (const m of match.monsters) {
      if (m.owner !== s) { continue; }
      value += sign * (1 + powerOf(match, m) * (m.zone === DOCK ? 1 : 1.25) - (m.pinned ? 2 : 0) + (m.shielded ? 2 : 0) + m.armor * 0.6 + keywordsWorth(match, m)) * style.board;
    }
    for (const g of match.gears) {
      if (g.owner !== s) { continue; }
      const card = CARDS[g.card];
      value += sign * (isDockGear(card) ? 1.2 + totalCost(card) * 0.45 : g.on === DOCK ? 0.5 + card.power * 0.3 : 0.4) * style.board;
    }
  }
  for (const { card } of match.sides[seat].hand) { value += (0.6 + (CARDS[card] ? totalCost(CARDS[card]) : 5) * 0.25) * style.hand; }
  return value + reignWorth(match, seat) * style.moons - match.trial.paid[other(seat)] * PAID * style.hand;
}

/** Every plan worth weighing: one card, one move, or several monsters going to one moon together. */
function plans(match: Match, seat: number): Action[][] {
  const result: Action[][] = [];
  const seen = new Set<string>();
  for (const { id, card } of match.sides[seat].hand) {
    if (card === UNKNOWN || seen.has(card) || whyNotCard(match, seat, card)) { continue; }
    seen.add(card);
    const { aim } = CARDS[card];
    if (aim === "table") {
      result.push([{ type: "play", card: id }]);
    } else if (aim === "moon") {
      for (let moon = 0; moon < match.moons.length; moon++) { result.push([{ type: "play", card: id, moon }]); }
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
    if (m.zone !== DOCK && abilityOf(match, m, "warp")) {
      match.moons.forEach((_, to) => { if (to !== m.zone) { result.push([{ type: "move", monster: m.id, to }]); } });
    }
  }
  const ready = movable.filter((m) => m.zone === DOCK).sort((a, b) => powerOf(match, b) - powerOf(match, a));
  for (let moon = 0; moon < match.moons.length; moon++) {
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
        for (let to = 0; to < match.moons.length; to++) { result.push([use, { type: "move", monster: friend.id, to }]); }
      }
    } else if (cardId === "vitrix-caelion") {
      // Echo is spent on the next Trick. Compare it with playing that same Trick just once.
      for (const [play] of result.slice()) {
        if (play.type !== "play") { continue; }
        const held = match.sides[seat].hand.find(({ id }) => id === play.card);
        if (held && CARDS[held.card]?.type === "trick") { result.push([use, play]); }
      }
    } else if (effect.startsWith("Gain")) {
      for (const { id, card } of match.sides[seat].hand) { if (CARDS[card]?.aim === "table") { result.push([use, { type: "play", card: id }]); } }
    }
  };
  for (const m of match.monsters) for (const use of usesOf(match, seat, m)) { addUse(use, m.card); }
  for (const g of match.gears) for (const use of gearUsesOf(match, seat, g)) { addUse(use, g.card); }
  // Decree can turn a monster played this turn into an immediate attack.
  const decree = match.sides[seat].hand.find(({ card }) => card === "cindra-decree");
  if (decree && !match.showdown) {
    for (const m of match.monsters) {
      if (m.owner !== seat || m.pinned) { continue; }
      for (let to = 0; to < match.moons.length; to++) {
        result.push([{ type: "play", card: decree.id, monster: m.id }, { type: "move", monster: m.id, to }]);
      }
    }
  }
  const star = match.sides[seat].hand.find(({ card }) => card === "vitrix-star");
  if (star && ready.length > 0) {
    // clear the moons, then take them with who's waiting in the dock
    result.push([{ type: "play", card: star.id }, ...ready.slice(0, match.moons.length).map((m, moon): Action => ({ type: "move", monster: m.id, to: moon }))]);
  }
  return result;
}

/** What a bot does in its Gamble. It knows which cards its deck still has, but not which of them lie there: it never reads what's face down. */
function wager(match: Match, bet: Bet): Action {
  const { deck } = bet.crew === undefined || bet.crew === match.lead ? match.sides[bet.seat] : match.partner, { source, cards } = bet;
  const pool = [...deck, ...cards.filter((c) => !c.turned).map(({ card }) => card)].sort();
  const asks = asksFor(source);
  if (asks === "call") { return { type: "bet", call: bestCall(source, pool) }; }
  const swap = asks === "swap" ? worthSwapping(cards, pool) : cards[0];
  return swap ? { type: "pick", card: swap.id } : { type: "bet", keep: true };
}

/** The bot's next action, a pass in a showdown, or null to end the turn. Ask again after each action. */
export function nextAction(match: Match, seat: number, style?: BotStyle, seed = 0): Action | null {
  if (match.bets[0]?.seat === seat) { return wager(match, match.bets[0]); }
  if (style) { return styledAction(match, seat, style, seed); }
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
    const trial = tried(match, seat, plan);
    if (!trial) { continue; }
    const value = worth(match, seat, plan, trial);
    if (value > bestValue) {
      bestValue = value;
      best = plan[0];
    }
  }
  return best;
}

/** The card a bot keeps of those it looks at. */
function kept(match: Match, seat: number): Action {
  const side = match.sides[seat];
  const energy = flippedOf(side).length + CHANNEL;
  const worth = ({ card }: HandCard) => !CARDS[card] ? 0 : CARDS[card].cost <= energy ? totalCost(CARDS[card]) : -totalCost(CARDS[card]);
  return { type: "pick", card: [...side.looking].sort((a, b) => worth(b) - worth(a))[0].id };
}

/** The table after a plan, or null when it can't be done. */
function tried(match: Match, seat: number, plan: Action[], luck?: number): Match | null {
  const trial = copy(match, seat, luck);
  return plan.every((action) => whyNot(trial, seat, action) === null && act(trial, seat, action)) ? trial : null;
}

/** How good the table after a plan is. One that Gambles is tried with good and bad luck, and counts what that brings on average. */
function worth(match: Match, seat: number, plan: Action[], trial: Match, style?: BotStyle): number {
  if (trial.trial.gambles === (match.trial?.gambles ?? 0)) { return judge(trial, seat, style); }
  const tries = LUCK.flatMap((luck) => {
    const other = tried(match, seat, plan, luck);
    return other ? [judge(other, seat, style)] : [];
  });
  return tries.length ? tries.reduce((sum, value) => sum + value, 0) / tries.length : judge(trial, seat, style);
}

/** A number from 0 to 1 that only comes from what this seat sees of the match and `seed`. */
function roll(match: Match, seat: number, seed: number, n: number): number {
  let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b);
  const mix = (x: number) => { h = Math.imul(h ^ x, 0x5bd1e995); h ^= h >>> 15; };
  const mine = match.sides[seat];
  mix(n); mix(seat); mix(match.round); mix(match.turn); mix(mine.energy); mix(mine.hand.length);
  for (const side of match.sides) { mix(side.score); mix(side.deck.length); }
  for (const moon of match.moons) { mix(moon.holder); }
  for (const m of match.monsters) { mix(m.id); mix(m.zone); mix(m.used); mix(m.acts); mix(m.damage); }
  for (const g of match.gears) { mix(g.id); mix(g.on); mix(g.acts); }
  if (match.showdown) { mix(match.showdown.moon); mix(match.showdown.passes); mix(match.showdown.chain.length); }
  mix(match.sides[seat].looking.length);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** How much more a styled bot likes what a plan does, besides where it leads: starting showdowns, or stepping back from them. */
function leaning(match: Match, seat: number, plan: Action[], style: BotStyle): number {
  const bold = style.attack - 1;
  if (bold === 0 || match.showdown) { return 0; }
  for (const action of plan) {
    if (action.type !== "move") { continue; }
    if (action.to === DOCK) { return -2 * bold; }
    if (at(match, action.to, other(seat)).length > 0) { return 3 * bold; }
  }
  return 0;
}

/** How many of the best plans a deep bot looks further at, how many of its next plans it weighs for each, and how many in all. */
const DEEP_PLANS = 4, DEEP_NEXT = 10, DEEP_CAP = 40;
/** How far below doing nothing a plan may be and still be looked at further: some only pay off with what comes after them. */
const DEEP_SLACK = 6;

interface Plan { plan: Action[]; trial: Match; value: number; }

/** The value of a plan once its best follow-up is made too. */
function further(seat: number, style: BotStyle, { trial, value }: Plan, budget: { left: number }, lean: number): number {
  if (Math.abs(value) >= 9_000 || trial.turn !== seat) { return value; }
  const after = copy(trial, seat);
  if (after.sides[seat].looking.length > 0) { act(after, seat, kept(after, seat)); }
  passThrough(after);
  if (after.winner !== -1 || after.sides[seat].looking.length > 0) { return value; }
  const next = plans(after, seat);
  // the moves first, going to moons before coming back, then the cards
  const rank = (plan: Action[]) => {
    const last = plan[plan.length - 1];
    return plan.length > 1 && last.type === "move" && last.to !== DOCK ? 0 : last.type === "move" ? (last.to === DOCK ? 3 : 1) : 2;
  };
  next.sort((a, b) => rank(a) - rank(b));
  const moving = next.filter((plan) => rank(plan) < 2), rest = next.filter((plan) => rank(plan) >= 2);
  const order: Action[][] = [];
  for (let i = 0; i < Math.max(moving.length, rest.length); i++) {
    if (moving[i]) { order.push(moving[i]); }
    if (rest[i]) { order.push(rest[i]); }
  }
  let best = value;
  for (let n = 0, i = 0; i < order.length && n < DEEP_NEXT && budget.left > 0; i++) {
    const following = tried(after, seat, order[i]);
    if (!following) { continue; }
    n++;
    budget.left--;
    best = Math.max(best, worth(after, seat, order[i], following, style) + lean);
  }
  return best;
}

function styledAction(match: Match, seat: number, style: BotStyle, seed: number): Action | null {
  const { looking } = match.sides[seat];
  if (looking.length > 0) {
    if (style.mistakes > 0 && roll(match, seat, seed, 0) < style.mistakes) { return { type: "pick", card: looking[Math.floor(roll(match, seat, seed, 1) * looking.length)].id }; }
    return kept(match, seat);
  }
  const idle: Action | null = match.showdown ? { type: "pass" } : null;
  const floor = judge(match, seat, style) + 0.01;
  const weighed: (Plan & { lean: number })[] = [];
  for (const plan of plans(match, seat)) {
    const trial = tried(match, seat, plan);
    if (!trial) { continue; }
    const plain = worth(match, seat, plan, trial, style), lean = Math.abs(plain) >= 9_000 ? 0 : leaning(match, seat, plan, style);
    weighed.push({ plan, trial, value: plain + lean, lean });
  }
  // a stable sort keeps the first of equal plans in front, as the plain bot does
  weighed.sort((a, b) => b.value - a.value);
  let best: (typeof weighed)[number] | undefined = weighed[0]?.value > floor ? weighed[0] : undefined;
  if (style.deep && !match.showdown && weighed.length > 0 && !(best && best.value >= 9_000)) {
    const budget = { left: DEEP_CAP };
    const candidates = weighed.filter(({ value }) => value > floor - DEEP_SLACK);
    // the best few, and among them at most one of each card, so different ideas are tried
    const chosen: typeof weighed = [], kinds = new Set<string>();
    for (const each of candidates) {
      const [first] = each.plan;
      const kind = first.type === "play" ? `${first.card}` : first.type === "move" ? `move ${first.to}` : JSON.stringify(first);
      if (kinds.has(kind)) { continue; }
      kinds.add(kind);
      chosen.push(each);
      if (chosen.length === DEEP_PLANS) { break; }
    }
    let bestValue = floor;
    best = undefined;
    for (const each of chosen) {
      each.value = further(seat, style, each, budget, each.lean);
      if (each.value > bestValue) { bestValue = each.value; best = each; }
    }
    weighed.sort((a, b) => b.value - a.value);
  }
  if (style.mistakes > 0 && roll(match, seat, seed, 0) < style.mistakes) {
    // another option that looks nearly as good, or nothing at all
    const near = (best?.value ?? floor) - 5;
    const others: (Action | null)[] = weighed.filter((each) => each !== best && each.value >= near && each.value > floor - 1 && each.value > -9_000).slice(0, 4).map(({ plan }) => plan[0]);
    if (best && best.value - floor < 2.5 && floor > -9_000) { others.push(idle); }
    if (others.length > 0) { return others[Math.floor(roll(match, seat, seed, 1) * others.length)]; }
  }
  return best ? best.plan[0] : idle;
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
