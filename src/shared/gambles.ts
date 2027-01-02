import { CARDS, baseOf, type Card } from "./cards.js";
import { chance, shuffled } from "./chance.js";

/** What can be called: what the next card is, or how many of them will be what's wanted. */
export const CALLS = ["monster", "trick", "gear", "low", "high", "one", "two"] as const;
export type Call = typeof CALLS[number];
/** Up to this much energy is "low". */
const LOW = 3;
export const CALL_NAMES: Record<Call, string> = { monster: "Monster", trick: "Trick", gear: "Gear", low: `${LOW} or less`, high: `${LOW + 1} or more`, one: "1 card", two: "2 cards" };

/** A card of a Gamble. `card` and `look` are "" for whoever may not see it yet. `hit` is whether it's what was wanted. */
export interface BetCard { id: number; card: string; look?: string; turned: boolean; hit: boolean; }
/** A Gamble that waits for its player. Its cards are laid out once it's the first of those that wait. */
export interface Bet {
  id: number;
  seat: number;
  /** Who of two in The Long Night, 0 or 1. Omitted otherwise. */
  crew?: number;
  /** The card that Gambles, and the monster on the table that it is, or -1. */
  source: string;
  look?: string;
  monster: number;
  cards: BetCard[];
}

/**
 * How a card Gambles. Its player does one thing, then it's over: picks a card, makes a call, or swaps a card of a poker hand.
 * What's sure happens before that, in the card's effect. What it wins on top is in `PRIZES` in the rules.
 */
export interface Game {
  /** What whoever plays it is told to do, and what wins. */
  title: string;
  note: string;
  /** How many cards are laid out. */
  row: number;
  /** What can be called. The call turns over the cards by itself. */
  calls?: readonly Call[];
  /** The card that won goes to the hand. */
  keep?: true;
  /** A poker hand: all face up, and 1 of them can be swapped. */
  poker?: true;
  hits: (card: Card, call: Call | "") => boolean;
  /** What a win is about worth after this call, to weigh it against the others. */
  worth?: (call: Call) => number;
}

/** What a card in the hand and 1 Weaken are about worth. */
const CARD = 1.7, WEAKENED = 1.1;
const isMonster = (card: Card) => card.type === "monster";
/** By the id of the card that Gambles. */
export const GAMES: Record<string, Game> = {
  "vitrix-bartender": { title: "Find a Monster", note: "It wins 1 card", row: 3, hits: isMonster },
  "nocthra-gambler": { title: "Find a Monster with 4 Power or more", note: "It wins Weaken 2", row: 3, hits: (card) => isMonster(card) && card.power >= 4 },
  "nocthra-silas": { title: "Find a Trick", note: "It wins Weaken 2", row: 3, hits: (card) => card.type === "trick" },
  "vitrix-cole": { title: "How many do you bet on?", note: "You draw that many if all of them are Monsters", row: 2, calls: ["one", "two"], hits: isMonster, worth: (call) => (call === "two" ? 2 : 1) },
  "nocthra-luckystar": {
    title: "How much energy will it cost?", note: "Right wins 1 more energy", row: 1, calls: ["low", "high"],
    hits: (card, call) => (card.cost <= LOW) === (call === "low"), worth: () => 1,
  },
  "nocthra-velvet": {
    title: "What will it be?", note: "Right puts it in your hand. Trick or Gear: Weaken 2 too", row: 1, calls: ["monster", "trick", "gear"], keep: true,
    hits: (card, call) => card.type === call, worth: (call) => CARD + (call === "monster" ? 0 : 2 * WEAKENED),
  },
  "nocthra-deadman": { title: "Your hand", note: "Same energy cost counts. Tap 1 card to swap it", row: 5, poker: true, hits: () => false },
};
export const gameOf = (source: string): Game => GAMES[baseOf(source)];

/** The one thing a Gamble waits for. */
export const asksFor = (source: string): "call" | "pick" | "swap" => (gameOf(source).poker ? "swap" : gameOf(source).calls ? "call" : "pick");
/** How many cards are turned over. All of them have to be what's wanted. */
export const turnsFor = (call: Call | "") => (call === "two" ? 2 : 1);

/** The cards of a hand that cost as much energy as another one in it. */
export const matching = <T extends { card: string }>(hand: readonly T[]): T[] => {
  const cost = ({ card }: T) => CARDS[card]?.cost;
  return hand.filter((c) => hand.some((o) => o !== c && cost(o) === cost(c)));
};

/** Which card of a hand is best swapped for one of `pool`, or undefined to keep them all. */
export function worthSwapping<T extends { card: string }>(hand: readonly T[], pool: readonly string[]): T | undefined {
  const good = matching(hand);
  let best: T | undefined, most = good.length * pool.length;
  for (const out of hand.filter((c) => !good.includes(c))) {
    const rest = hand.filter((c) => c !== out);
    const sum = pool.reduce((n, card) => n + matching([...rest, { card }]).length, 0);
    if (sum > most) { best = out; most = sum; }
  }
  return best;
}

/** How likely it is to win with this call. `pool` is which cards could come, in no order that means anything. */
function chanceOf(source: string, pool: readonly string[], call: Call | ""): number {
  const game = gameOf(source), share = pool.length ? pool.filter((id) => CARDS[id] && game.hits(CARDS[id], call)).length / pool.length : 0;
  return share ** turnsFor(call);
}

/** The best call for a deck. */
export function bestCall(source: string, pool: readonly string[]): Call {
  const game = gameOf(source), worth = (call: Call) => chanceOf(source, pool, call) * game.worth(call);
  return [...game.calls].sort((a, b) => worth(b) - worth(a))[0];
}

/** How a Gamble ends: how many cards won, or match in a poker hand, and what was called. */
export interface Ending { hits: number; call: Call | ""; }

/** How often a poker hand is dealt to see what it's worth. */
const HANDS = 24;
const dealt = new Map<string, number[]>();
/** How many cards match in hands from this pool, each with the best swap, the fewest first. */
function pokerHands(pool: readonly string[]): number[] {
  const key = pool.join();
  const known = dealt.get(key);
  if (known) { return known; }
  const hands = Array.from({ length: HANDS }, (_, i) => {
    const cards = shuffled(pool, chance(i, "hand")).map((card) => ({ card })), hand = cards.slice(0, 5), rest = cards.slice(5);
    const out = worthSwapping(hand, rest.map(({ card }) => card));
    return matching(out ? [...hand.filter((c) => c !== out), rest[0]] : hand).length;
  }).sort((a, b) => a - b);
  if (dealt.size > 200) { dealt.clear(); }
  dealt.set(key, hands);
  return hands;
}

/**
 * How a Gamble ends by the odds, for bots that plan. `luck` from 0 to 1 is how lucky they are, and comes back changed, so that a row of
 * Gambles goes as well as the odds say. `pool` are the cards left in the deck, sorted.
 */
export function endingFor(source: string, pool: readonly string[], luck: number): { ending: Ending; luck: number } {
  const game = gameOf(source);
  if (game.poker) { return { ending: { hits: pokerHands(pool)[Math.min(HANDS - 1, Math.floor(luck * HANDS))], call: "" }, luck }; }
  const call = game.calls ? bestCall(source, pool) : "";
  const next = luck + chanceOf(source, pool, call), won = next > 1 - 1e-9;
  return { ending: { hits: won ? turnsFor(call) : 0, call }, luck: won ? next - 1 : next };
}

/** What a Gamble that's over brought, in a few words, with what was sure. */
export function prizeOf(source: string, hits: number, call: Call | ""): string {
  const won = hits > 0;
  switch (baseOf(source)) {
    case "vitrix-bartender": return won ? "Armor 1 and 1 card" : "Armor 1";
    case "vitrix-cole": return won ? `Shield and ${hits === 1 ? "1 card" : `${hits} cards`}` : "Shield";
    case "nocthra-luckystar": return `${won ? 2 : 1} energy`;
    case "nocthra-deadman": return `Weaken 2, ${hits + 1} times`;
    case "nocthra-velvet": return !won ? "Weaken 1" : call === "monster" ? "Weaken 1 and the card" : "Weaken 1, the card and Weaken 2";
    default: return won ? "Weaken 1 and Weaken 2" : "Weaken 1"; // Backstreet Gambler and Silas Crow
  }
}
