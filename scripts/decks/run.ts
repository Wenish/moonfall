// The best deck of each color combination, one match after the other: npx tsx scripts/decks/run.ts [combinations, with commas between them]
import { rateOf } from "./fitness.js";
import { neutralsIn } from "./combos.js";
import { playHere } from "./play.js";
import { DEFAULTS, begin, step } from "./search.js";

const state = begin({ ...DEFAULTS, combos: process.argv[2]?.split(",") ?? DEFAULTS.combos });
while (state.stage !== "done") { await step(state, playHere); }
for (const [id, { confirmed: [best] }] of Object.entries(state.learners)) {
  const { rate, error, games } = rateOf(best);
  console.log(`${id}: ${neutralsIn(best.deck)} neutral, wins ${(100 * rate).toFixed(1)}% ± ${(100 * error).toFixed(1)} of ${games}\n  ${best.deck.join(" ")}`);
}
