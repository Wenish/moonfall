import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CARDS } from "../../src/shared/cards.js";
import { autoEnergy } from "../../src/shared/collection.js";
import { isNeutral, neutralsIn } from "./combos.js";
import { rateOf } from "./fitness.js";
import { converged, type Entry, type State } from "./search.js";

const round = (n: number) => Math.round(n * 1e5) / 1e5;
const rated = (entry: Omit<Entry, "deck">) => { const { rate, error, low, high, games } = rateOf(entry); return { rate: round(rate), error: round(error), low: round(low), high: round(high), games }; };
const counted = (ids: string[]) => ids.reduce<Record<string, number>>((all, id) => ({ ...all, [id]: (all[id] ?? 0) + 1 }), {});
/** The middle one and where 90% of them are. */
function spread(numbers: Record<number, number>) {
  const all = Object.entries(numbers).flatMap(([n, times]) => Array<number>(times).fill(Number(n))).sort((a, b) => a - b);
  const at = (share: number) => all[Math.min(all.length - 1, Math.floor(share * all.length))];
  return { median: at(0.5), low: at(0.05), high: at(0.95) };
}
const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();

/** What a finished run found, small enough to commit. */
export function summary(state: State) {
  const { config, learners } = state;
  return {
    rules: git("log", "-1", "--format=%h", "--", "src/shared") + (git("status", "--porcelain", "--", "src/shared") ? " with changes" : ""),
    seed: config.seed, matches: state.matches, minutes: Math.round(state.seconds / 6) / 10,
    done: { blocks: state.blocks, rounds: state.rounds, chunks: state.chunks }, config,
    combos: config.combos.map((combo) => {
      const { confirmed, games, history, baseline, neutrals } = learners[combo], best = confirmed[0];
      return {
        combo, neutrals: neutralsIn(best.deck), size: best.deck.length, ...rated(best), simulated: games, seed: config.seed, converged: converged(history),
        deck: counted(best.deck), energy: counted(autoEnergy(best.deck, {}).map((id) => CARDS[id].planet)), baseline: rated(baseline),
        top: confirmed.map((entry) => ({ neutrals: neutralsIn(entry.deck), ...rated(entry), deck: counted(entry.deck) })),
        /** In the decks that were still possible at the end of the search. */
        possible: spread(neutrals), byBlock: history.map(neutralsIn),
      };
    }),
    field: state.field.map(counted),
  };
}

export function writeResults(folder: string, state: State) {
  const all = summary(state);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "results.json"), `${JSON.stringify(all, null, 1)}\n`);
  const quote = (text: string) => `"${text.replaceAll("\"", "\"\"")}"`;
  const rows = all.combos.flatMap(({ combo, simulated, seed, top }) => top.map(({ deck, neutrals, rate, error, low, high, games }, place) => {
    const list = (ids: string[]) => quote(ids.map((id) => `${deck[id]} ${CARDS[id].name}`).join(", "));
    const ids = Object.keys(deck);
    return [combo, place + 1, neutrals, rate, error, low, high, games, simulated, seed, list(ids.filter(isNeutral)), list(ids.filter((id) => !isNeutral(id)))].join(",");
  }));
  writeFileSync(join(folder, "top-decks.csv"), `${["combo,place,neutrals,win_rate,standard_error,low_95,high_95,confirmation_matches,simulated_matches,seed,neutral_cards,planet_cards", ...rows].join("\n")}\n`);
  return all;
}
