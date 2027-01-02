import { CARDS, PLANET_IDS, type PlanetId } from "../../src/shared/cards.js";
import { COPIES, buildDeck, planetsOf, whyNotDeck } from "../../src/shared/collection.js";

/** One or two planets whose cards a deck is made of, besides the café's neutral ones. */
export interface Combo { id: string; planets: PlanetId[]; }

/**
 * Every color combination a deck can have: the rules allow two planets at most. A deck of neutral cards alone is legal
 * too, but `autoEnergy` gives it no energy cards, so it can never pay for anything. It's left out.
 */
export const COMBOS: Combo[] = [
  ...PLANET_IDS.map((id) => [id]),
  ...PLANET_IDS.flatMap((a, i) => PLANET_IDS.slice(i + 1).map((b) => [a, b])),
].map((planets) => ({ id: planets.join("+"), planets }));

export const comboOf = (id: string): Combo => {
  const combo = COMBOS.find((each) => each.id === id);
  if (!combo) { throw new Error(`No such combination: ${id}. There are ${COMBOS.map((each) => each.id).join(", ")}`); }
  return combo;
};

/** Enough copies of every card: the search isn't about what someone owns. */
const EVERYTHING = Object.fromEntries(Object.keys(CARDS).map((id) => [id, COPIES]));

/** The cards a combination can use. Alternate pictures play the same as their first one, so only that is in here. */
export const poolOf = ({ planets }: Combo): string[] =>
  Object.values(CARDS).filter((card) => card.type !== "energy" && !card.altOf && (!card.planet || planets.includes(card.planet))).map(({ id }) => id);

/** Why this isn't a legal deck of exactly these colors, or null when it is. The rules themselves are the game's own. */
export function whyNotFor(deck: string[], combo: Combo): string | null {
  const unknown = deck.find((id) => !CARDS[id]);
  if (unknown) { return `There's no card ${unknown}`; }
  const planets = planetsOf(deck), foreign = planets.find((id) => !combo.planets.includes(id)), missing = combo.planets.find((id) => !planets.includes(id));
  return whyNotDeck(deck, EVERYTHING) ?? (foreign ? `${foreign} isn't one of its colors` : missing ? `It has no card of ${missing}` : null);
}

export const isNeutral = (id: string) => !CARDS[id].planet;
export const neutralsIn = (deck: string[]) => deck.filter(isNeutral).length;

/** How much of two decks is the same, from 0 to 1, copies counted. */
export function overlap(a: string[], b: string[]): number {
  const rest = [...b];
  const same = a.filter((id) => { const i = rest.indexOf(id); if (i >= 0) { rest.splice(i, 1); } return i >= 0; }).length;
  return same / Math.max(a.length, b.length);
}

/** A random deck as the game's balance runs use them: no super rares, on a curve of costs. */
export function baselineDeck(combo: Combo, random: () => number): string[] {
  for (;;) {
    const deck = buildDeck(combo.planets, random, true);
    if (whyNotFor(deck, combo) === null) { return deck; }
  }
}
