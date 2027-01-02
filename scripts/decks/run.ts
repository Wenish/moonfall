// The best deck of each color combination, on all cores. README.md in this folder says how: npx tsx scripts/decks/run.ts [options]
//   --minutes 60       stops in time, whatever is left to do
//   --resume           goes on with the run in --state
//   --combos a,b+c     only these
//   --workers 22, --seed 1, --blocks 22, --rounds 4, --chunks 4
//   --size 0.1         all counts of matches times this, to try something out
//   --state file       where the run is kept (.decks/run.json), --out folder for the results (scripts/decks/results)
import { existsSync } from "node:fs";
import { availableParallelism, constants, setPriority } from "node:os";
import { parseArgs } from "node:util";
import { neutralsIn } from "./combos.js";
import { load, save } from "./checkpoint.js";
import { openPool } from "./pool.js";
import { writeResults } from "./results.js";
import { DEFAULTS, begin, converged, step, type Config, type State } from "./search.js";

const text = { type: "string" } as const;
const { values } = parseArgs({ options: {
  minutes: text, resume: { type: "boolean" }, combos: text, workers: text, seed: text, blocks: text, rounds: text, chunks: text, size: text,
  state: { ...text, default: ".decks/run.json" }, out: { ...text, default: "scripts/decks/results" },
} });
const number = (value: string | undefined, usual: number) => {
  const n = value === undefined ? usual : Number(value);
  if (!(n > 0)) { throw new Error(`${value} isn't a number above 0`); }
  return n;
};
const size = number(values.size, 1), sized = (games: number, unit: number) => Math.max(unit, Math.round((games * size) / unit) * unit);
const config: Config = {
  ...DEFAULTS, seed: number(values.seed, DEFAULTS.seed), combos: values.combos?.split(",") ?? DEFAULTS.combos,
  blocks: number(values.blocks, DEFAULTS.blocks), pairGames: sized(DEFAULTS.pairGames, 4),
  rounds: DEFAULTS.rounds.slice(0, number(values.rounds, DEFAULTS.rounds.length)).map(([candidates, games]) => [candidates, sized(games, 20)]),
  chunks: number(values.chunks, DEFAULTS.chunks), winnerGames: sized(DEFAULTS.winnerGames, 20), otherGames: sized(DEFAULTS.otherGames, 20), baselineGames: sized(DEFAULTS.baselineGames, 20),
};

if (!values.resume && existsSync(values.state) && load(values.state).stage !== "done") {
  throw new Error(`There's an unfinished run in ${values.state}. Go on with --resume, or choose another file with --state`);
}
const state: State = values.resume ? load(values.state) : begin(config);
const minutes = number(values.minutes, Infinity);
/** What share of the time is over once a stage has to end. The others need the rest. */
const SHARES = { search: 0.57, finalists: 0.82, confirm: 1, done: 1 };

// so the computer stays usable meanwhile
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const pool = openPool(number(values.workers, Math.max(1, availableParallelism() - 2)));
const before = state.seconds, started = performance.now();
while (state.stage !== "done") {
  const { stage, matches } = state, from = performance.now();
  await step(state, pool.play, (each) => {
    const now = performance.now();
    // the next step takes about as long as this one
    return before + (now - started + now - from) / 1000 > SHARES[each] * minutes * 60;
  });
  state.seconds = before + (performance.now() - started) / 1000;
  save(values.state, state);
  const learners = Object.values(state.learners), speed = (state.matches - matches) / ((performance.now() - from) / 1000);
  console.log(`${(state.seconds / 60).toFixed(1)} min, ${stage} ${state.blocks}/${state.rounds}/${state.chunks}: ${state.matches} matches, ${speed.toFixed(0)}/s, neutral ${learners.map(({ history, entries, confirmed }) =>
    neutralsIn((confirmed[0] ?? (state.rounds ? entries[0] : undefined))?.deck ?? history.at(-1))).join(" ")}, ${learners.filter(({ history }) => converged(history)).length} converged`);
}
pool.close();
for (const { combo, neutrals, rate, error, games, simulated } of writeResults(values.out, state).combos) {
  console.log(`${combo.padEnd(18)} ${String(neutrals).padStart(2)} neutral, wins ${(100 * rate).toFixed(1)}% ± ${(100 * error).toFixed(1)} of ${games}, ${simulated} simulated`);
}
