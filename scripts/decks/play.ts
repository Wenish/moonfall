import { chance, shuffled } from "../../src/shared/chance.js";
import { playTurn } from "../../src/shared/bot.js";
import { autoEnergy, planetsOf } from "../../src/shared/collection.js";
import { createMatch, startTurn } from "../../src/shared/rules.js";

/** One match to play: two decks, who begins, and the seed everything random in it comes from. */
export interface Job { decks: [string[], string[]]; first: 0 | 1; seed: number; }
/** Plays matches and says for each what the first deck got: 1 for a win, 0 for a loss, 0.5 if nobody won. */
export type Play = (jobs: Job[]) => Promise<number[]>;

/** Ties after round 15 go on until someone captures. This many rounds are never reached in practice. */
const ENOUGH = 60;

/** A seed for one purpose. The same seed and purpose always give the same one. */
export const seedFor = (seed: number, purpose: string) => Math.floor(chance(seed, purpose)() * 2 ** 31);

/** One match between two of the game's plain bots, with the energy decks that suit the decks. */
export function playMatch({ decks, first, seed }: Job): number {
  const random = chance(seed, "deal");
  const match = createMatch(decks.map(planetsOf), decks.map((deck) => shuffled([...deck].sort(), random)), first, decks.map((deck) => shuffled(autoEnergy(deck, {}), random)));
  match.seed = Math.floor(random() * 2 ** 31);
  while (match.winner === -1 && match.round < ENOUGH) {
    startTurn(match);
    if (match.winner === -1) { playTurn(match); }
  }
  return match.winner === -1 ? 0.5 : match.winner === 0 ? 1 : 0;
}

/** One after the other, without workers. */
export const playHere: Play = async (jobs) => jobs.map(playMatch);
