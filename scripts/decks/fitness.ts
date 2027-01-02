/** What a deck has done so far. */
export interface Tally { games: number; won: number; squares: number; }
export const freshTally = (): Tally => ({ games: 0, won: 0, squares: 0 });
export function count(tally: Tally, results: number[]) {
  for (const each of results) { tally.games++; tally.won += each; tally.squares += each * each; }
}

export interface Rate { rate: number; /** Standard error. */ error: number; /** 95% confidence interval (Wilson). */ low: number; high: number; games: number; }

const Z = 1.959964;

/** The fitness of a deck: its win rate, and how sure that is. */
export function rateOf({ games, won, squares }: Tally): Rate {
  if (games === 0) { return { rate: 0.5, error: 0.5, low: 0, high: 1, games }; }
  const rate = won / games, error = Math.sqrt(Math.max(0, squares / games - rate * rate) / games);
  const z2 = (Z * Z) / games, middle = (rate + z2 / 2) / (1 + z2);
  const half = (Z / (1 + z2)) * Math.sqrt((rate * (1 - rate)) / games + z2 / (4 * games));
  return { rate, error, low: Math.max(0, middle - half), high: Math.min(1, middle + half), games };
}
