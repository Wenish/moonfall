// How often Actions can be used and are used, bot against bot with random full decks, on all cores: npx tsx scripts/actions.ts [games] [all]
// Counted once for each turn of its owner in which a card with an Action is on the table: 2400 games take about half a minute.
// "Can" means that it could be paid for and had something to do at some moment of that turn, "fits" that it was used or still could be when the
// bot was done with everything else: that's what its price changes. Bots only weigh the table after it and not its price, so "used" hardly moves
// with the price. With "all" every card has its own line.
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { nextAction } from "../src/shared/bot.js";
import { CARDS, PLANET_IDS, baseOf, type PlanetId } from "../src/shared/cards.js";
import { chance, shuffled } from "../src/shared/chance.js";
import { autoEnergy, buildDeck, planetsOf } from "../src/shared/collection.js";
import { act, activeSeat, clash, createMatch, finishTurn, gearUsesOf, startTurn, usesOf } from "../src/shared/rules.js";

/** Turns on the table, turns in which it could be used, in which it was, and in which there was room for it beside everything else. */
type Count = [turns: number, can: number, used: number, fits: number];
type Counts = Record<string, Count>;
const add = (counts: Counts, key: string, can: boolean | number, used: boolean | number, fits: boolean | number, turns = 1) => {
  const count = counts[key] ??= [0, 0, 0, 0];
  count[0] += turns; count[1] += Number(can); count[2] += Number(used); count[3] += Number(fits);
};
const PAIRS = PLANET_IDS.flatMap((a, i) => PLANET_IDS.slice(i + 1).map((b): PlanetId[] => [a, b]));

function playGame(seed: number, counts: Counts) {
  const random = chance(seed, "actions");
  const decks = [0, 1].map(() => buildDeck(PAIRS[Math.floor(random() * PAIRS.length)], random, true));
  const match = createMatch(decks.map(planetsOf), decks.map((deck) => shuffled(deck, random)), seed % 2, decks.map((deck) => shuffled(autoEnergy(deck, {}), random)));
  match.seed = seed;
  while (match.winner === -1 && match.round < 40) {
    startTurn(match);
    const me = match.turn, round = match.round, here = new Map<string, string>(), can = new Set<string>(), used = new Set<string>();
    let left = new Set<string>();
    while (match.winner === -1) {
      if (match.showdown?.done) { clash(match, match.showdown.moon); }
      const seat = activeSeat(match);
      if (seat === me) {
        left = new Set();
        for (const m of match.monsters) { if (m.owner === me && CARDS[m.card].action) { here.set(`m${m.id}`, m.card); if (usesOf(match, me, m).length) { left.add(`m${m.id}`); } } }
        for (const g of match.gears) { if (g.owner === me && CARDS[g.card].action) { here.set(`g${g.id}`, g.card); if (gearUsesOf(match, me, g).length) { left.add(`g${g.id}`); } } }
        for (const key of left) { can.add(key); }
      }
      const action = nextAction(match, seat);
      if (!action) { finishTurn(match); break; }
      if (action.type === "activate" && seat === me) { used.add("gear" in action && action.gear !== undefined ? `g${action.gear}` : `m${action.monster}`); }
      act(match, seat, action);
    }
    for (const [key, card] of here) for (const name of [baseOf(card), `round ${Math.min(round, 10)}`]) { add(counts, name, can.has(key), used.has(key), used.has(key) || left.has(key)); }
  }
}

if (isMainThread) {
  const games = Number(process.argv[2] ?? 2400), cores = Math.max(1, availableParallelism() - 4), all: Counts = {};
  await Promise.all(Array.from({ length: cores }, (_, core) => new Promise<void>((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: Array.from({ length: games }, (_, i) => i).filter((i) => i % cores === core) });
    worker.on("error", reject).on("message", (counts: Counts) => { for (const [key, [turns, can, used, fits]] of Object.entries(counts)) { add(all, key, can, used, fits, turns); } resolve(); });
  })));
  const show = (name: string, [turns, can, used, fits]: Count) => {
    const pct = (n: number) => `${Math.round((100 * n) / turns)}%`.padStart(4);
    console.log(`${name.padEnd(28)} can ${pct(can)}, fits ${pct(fits)}, used ${pct(used)} of ${turns} turns`);
  };
  const sum = (keys: string[]) => keys.reduce<Count>((total, key) => total.map((n, i) => n + (all[key]?.[i] ?? 0)) as Count, [0, 0, 0, 0]);
  const cards = Object.keys(all).filter((id) => CARDS[id]);
  show("All Actions", sum(cards));
  for (const planet of [...PLANET_IDS, undefined]) { show(planet ?? "café", sum(cards.filter((id) => CARDS[id].planet === planet))); }
  for (let round = 1; round <= 10; round++) { if (all[`round ${round}`]) { show(`round ${round}${round === 10 ? " and later" : ""}`, all[`round ${round}`]); } }
  if (process.argv[3] === "all") { for (const id of cards.sort((a, b) => all[b][2] / all[b][0] - all[a][2] / all[a][0])) { show(CARDS[id].name, all[id]); } }
} else {
  const counts: Counts = {};
  for (const seed of workerData as number[]) { playGame(seed, counts); }
  parentPort.postMessage(counts);
}
