import { CARDS, baseOf, type Card } from "./cards.js";
import { chance, shuffled } from "./chance.js";

/** What can be called before a card is turned over. */
export const CALLS = ["monster", "trick", "gear", "low", "high"] as const;
export type Call = typeof CALLS[number];
/** Up to this much energy is "low". */
const LOW = 3;
export const CALL_NAMES: Record<Call, string> = { monster: "Monster", trick: "Trick", gear: "Gear", low: `${LOW} or less`, high: `${LOW + 1} or more` };

/** A card of a Gamble. `card` and `look` are "" for whoever may not see it yet. `hit` is whether it's what was wanted. */
export interface BetCard { id: number; card: string; look?: string; turned: boolean; hit: boolean; }
/** A Gamble that's being played. Its cards are laid out once it's the first of those that wait. */
export interface Bet {
  id: number;
  seat: number;
  /** Who of two in The Long Night, 0 or 1. Omitted otherwise. */
  crew?: number;
  /** The card that Gambles, and the monster on the table that it is, or -1. */
  source: string;
  look?: string;
  monster: number;
  /** What was called, "" before that and for games without a call. */
  call: Call | "";
  cards: BetCard[];
}

/** How a card Gambles. What it wins is in `PRIZES` in the rules. */
export interface Game {
  /** What whoever plays it is told to do, and what wins. */
  title: string;
  note: string;
  /** How many cards are laid out. */
  row: number;
  /** How many of them can be turned over: until one is a hit, or with `double` as long as they're hits. */
  turns: number;
  calls?: readonly Call[];
  /** After a hit its player can stop, or go on and lose it all. */
  double?: true;
  /** The card that won goes to the hand. */
  keep?: true;
  /** A poker hand instead: all face up, and any of them can be swapped once. */
  poker?: true;
  hits: (card: Card, call: Call | "") => boolean;
}

const isMonster = (card: Card) => card.type === "monster";
/** By the id of the card that Gambles. */
export const GAMES: Record<string, Game> = {
  "vitrix-bartender": { title: "Find a Monster", note: "It wins 1 card", row: 3, turns: 1, hits: isMonster },
  "nocthra-gambler": { title: "Find a Monster", note: "The more Power it has, the more it weakens", row: 3, turns: 1, hits: isMonster },
  "nocthra-silas": { title: "Find a Trick", note: "You have 2 tries", row: 3, turns: 2, hits: (card) => card.type === "trick" },
  "vitrix-cole": { title: "Find a Monster", note: "Then take it, or go for double", row: 3, turns: 2, double: true, hits: isMonster },
  "nocthra-luckystar": {
    title: "How much energy will it cost?", note: "Right wins 2 energy", row: 3, turns: 1, calls: ["low", "high"],
    hits: (card, call) => (card.cost <= LOW) === (call === "low"),
  },
  "nocthra-velvet": { title: "What will it be?", note: "Right puts it in your hand", row: 3, turns: 1, calls: ["monster", "trick", "gear"], keep: true, hits: (card, call) => card.type === call },
  "nocthra-deadman": { title: "Your hand", note: "Same energy cost counts. Tap the cards to swap, you can do it once", row: 5, turns: 0, poker: true, hits: () => false },
};
export const gameOf = (source: string): Game => GAMES[baseOf(source)];

/** What a Gamble waits for: a call, a card to turn over, whether to go for double, or which cards to swap. Null once it's over. */
export function waitsFor({ source, call, cards }: Pick<Bet, "source" | "call" | "cards">): "call" | "turn" | "double" | "swap" | null {
  const game = gameOf(source), turned = cards.filter((c) => c.turned);
  if (game.poker) { return "swap"; }
  if (game.calls && !call) { return "call"; }
  if (turned.length === 0) { return "turn"; }
  if (turned.length >= game.turns || turned.length === cards.length) { return null; }
  return turned.at(-1).hit ? (game.double ? "double" : null) : game.double ? null : "turn";
}

/** The cards of a hand that cost as much energy as another one in it. */
export const matching = <T extends { card: string }>(hand: readonly T[]): T[] => {
  const cost = ({ card }: T) => CARDS[card]?.cost;
  return hand.filter((c) => hand.some((o) => o !== c && cost(o) === cost(c)));
};

/** The cards of a hand that are better swapped: all that don't match. With nothing that matches, all but the cost there's most of in `pool`. */
export function worthSwapping<T extends { card: string }>(hand: readonly T[], pool: readonly string[]): T[] {
  const good = matching(hand);
  if (good.length > 0) { return hand.filter((c) => !good.includes(c)); }
  const left = ({ card }: T) => pool.filter((id) => CARDS[id]?.cost === CARDS[card]?.cost).length;
  const [kept] = [...hand].sort((a, b) => left(b) - left(a));
  return hand.filter((c) => c !== kept);
}

/** What the prizes are about worth, to weigh a call and whether to go for double. */
const CARD = 1.7, WEAKENED = 1.1, SHIELD = 2;
const worthOf = (call: Call, p: number) => p * (call === "low" || call === "high" ? 1 : CARD + (call === "monster" ? 0 : 2 * WEAKENED))
  + (call === "low" || call === "high" ? 0 : (1 - p) * WEAKENED);
const share = (pool: readonly string[], hits: (card: Card) => boolean) => pool.length ? pool.filter((id) => CARDS[id] && hits(CARDS[id])).length / pool.length : 0;

/** The best call for a deck. `pool` is which cards could come, in no order that means anything. */
export function bestCall(source: string, pool: readonly string[]): Call {
  const game = gameOf(source), worth = (call: Call) => worthOf(call, share(pool, (card) => game.hits(card, call)));
  return [...game.calls].sort((a, b) => worth(b) - worth(a))[0];
}
/** Whether to go for double, like Cole Maverick: 2 cards and a Shield, or nothing, against 1 card and a Shield. */
export const goesOn = (source: string, pool: readonly string[]) => share(pool, (card) => gameOf(source).hits(card, "")) * (2 * CARD + SHIELD) > CARD + SHIELD;

/** How a Gamble could end: how many hits, with which call, and the card that won or an ordinary one of its kind. */
export interface Ending { hits: number; call: Call | ""; card: string; }

/** How often a poker hand is dealt to see what it's worth. */
const HANDS = 24;
const dealt = new Map<string, number[]>();
/** How many cards match in hands from this pool, each swapped as well as it goes, the fewest first. */
function pokerHands(pool: readonly string[]): number[] {
  const key = pool.join();
  const known = dealt.get(key);
  if (known) { return known; }
  const hands = Array.from({ length: HANDS }, (_, i) => {
    const cards = shuffled(pool, chance(i, "hand")).map((card) => ({ card })), hand = cards.slice(0, 5), rest = cards.slice(5);
    const out = worthSwapping(hand, rest.map(({ card }) => card)).slice(0, rest.length);
    return matching([...hand.filter((c) => !out.includes(c)), ...rest.slice(0, out.length)]).length;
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
  if (game.poker) { return { ending: { hits: pokerHands(pool)[Math.min(HANDS - 1, Math.floor(luck * HANDS))], call: "", card: "" }, luck }; }
  const call = game.calls ? bestCall(source, pool) : "", p = share(pool, (card) => game.hits(card, call));
  const double = game.double && goesOn(source, pool), tries = game.double ? 1 : Math.min(game.turns, pool.length);
  const next = luck + (double ? p * p : 1 - (1 - p) ** tries), won = next > 1 - 1e-9;
  const good = pool.filter((id) => game.hits(CARDS[id], call)).sort((a, b) => CARDS[a].power - CARDS[b].power);
  return { ending: { hits: won ? (double ? 2 : 1) : 0, call, card: won ? good[Math.floor(good.length / 2)] ?? "" : "" }, luck: won ? next - 1 : next };
}

/** What a Gamble that's over brought, in a few words. `card` is the one that won. */
export function prizeOf(source: string, hits: number, call: Call | "", card = ""): string {
  const id = baseOf(source);
  if (id === "nocthra-velvet") { return !hits ? `Weaken 1` : call === "monster" ? "It goes to the hand" : "It goes to the hand, and Weaken 2"; }
  if (!hits) { return "Nothing"; }
  return id === "nocthra-gambler" ? `Weaken ${dice(CARDS[card]?.power ?? 0)}` : id === "nocthra-silas" ? "Weaken 2" : id === "nocthra-luckystar" ? "2 energy"
    : id === "nocthra-deadman" ? `${hits} times Weaken 2` : id === "vitrix-cole" ? `${hits === 1 ? "1 card" : "2 cards"} and Shield` : "1 card";
}
/** What Backstreet Gambler weakens by, for a monster with this much Power. */
export const dice = (power: number) => Math.min(3, Math.ceil(power / 2));
