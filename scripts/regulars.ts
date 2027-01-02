// Each café regular and champion against the plain bot with random full decks, and the easy ones against starter decks too:
// npx tsx scripts/regulars.ts [games per pairing] [regular id ...]
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { nextAction } from "../src/shared/bot.js";
import { CARDS, PLANET_IDS, type PlanetId } from "../src/shared/cards.js";
import { autoEnergy, buildDeck, planetsOf, starterDeck } from "../src/shared/collection.js";
import { chance, shuffled } from "../src/shared/night.js";
import { CHAMPION_IDS, REGULAR_IDS, REGULARS, isRegular, type RegularId } from "../src/shared/regulars.js";
import { act, activeSeat, clash, createMatch, finishTurn, startTurn, type Match } from "../src/shared/rules.js";

type Against = "full" | "starter";
interface Game { id: RegularId; against: Against; n: number; }
interface Done extends Game { won: boolean; stuck: boolean; rounds: number; ms: number; }

const PAIRS = PLANET_IDS.flatMap((a, i) => PLANET_IDS.slice(i + 1).map((b): PlanetId[] => [a, b]));

function turn(match: Match, seat: number, id: RegularId, seed: number) {
  for (;;) {
    if (match.showdown?.done) { clash(match, match.showdown.moon); }
    const now = activeSeat(match);
    const action = now === seat ? nextAction(match, now, REGULARS[id].style, seed) : nextAction(match, now);
    if (!action) { finishTurn(match); return; }
    act(match, now, action);
  }
}

function play(game: Game): Done {
  const { id, against, n } = game, theirs = PAIRS[Math.floor(n / 4) % PAIRS.length], mine = REGULARS[id].deck;
  const random = chance(n + 1, id), seed = Math.floor(random() * 2 ** 31);
  const seat = Math.floor(n / 2) % 2, first = n % 2;
  const opponent = against === "full" ? buildDeck(theirs, random) : starterDeck(theirs);
  const decks = seat === 0 ? [mine, opponent] : [opponent, mine];
  const match = createMatch(decks.map(planetsOf), decks.map((deck) => shuffled(deck, random)), first, decks.map((deck) => shuffled(autoEnergy(deck, {}), random)));
  const began = performance.now();
  while (match.winner === -1 && match.round < 60) { startTurn(match); if (match.winner === -1) { turn(match, seat, id, seed); } }
  return { ...game, won: match.winner === seat, stuck: match.winner === -1, rounds: match.round, ms: performance.now() - began };
}

if (!isMainThread) {
  parentPort.postMessage((workerData as Game[]).map(play));
  process.exit();
}

const GAMES = Number(process.argv[2] ?? 60);
const ids = process.argv.slice(3).filter(isRegular);
const chosen = ids.length ? ids : [...REGULAR_IDS, ...CHAMPION_IDS];
const games: Game[] = chosen.flatMap((id) => (REGULARS[id].level === "easy" ? ["full", "starter"] as const : ["full"] as const)
  .flatMap((against) => Array.from({ length: GAMES }, (_, n): Game => ({ id, against, n }))));
const cores = Math.max(1, Math.min(12, availableParallelism() - 2)), done: Done[] = [];
await Promise.all(Array.from({ length: cores }, (_, core) => new Promise<void>((finish, failed) => {
  const worker = new Worker(new URL(import.meta.url), { workerData: games.filter((_, i) => i % cores === core) });
  worker.on("message", (list: Done[]) => { done.push(...list); });
  worker.on("error", failed);
  worker.on("exit", (code) => (code ? failed(new Error(`A worker stopped with ${code}`)) : finish()));
})));

const pct = (part: number, of: number) => `${((100 * part) / Math.max(1, of)).toFixed(1)}%`;
const mean = (list: number[]) => list.reduce((sum, x) => sum + x, 0) / Math.max(1, list.length);
for (const id of chosen) {
  const { name, level, deck } = REGULARS[id];
  const rares = deck.filter((card) => CARDS[card].rarity === "rare").length;
  const told = (["full", "starter"] as const).flatMap((against) => {
    const of = done.filter((game) => game.id === id && game.against === against);
    if (!of.length) { return []; }
    const stuck = of.filter((game) => game.stuck).length;
    return [`${against} ${pct(of.filter((game) => game.won).length, of.length).padStart(6)} (${mean(of.map((g) => g.rounds)).toFixed(1)} rounds, ${mean(of.map((g) => g.ms)).toFixed(0)} ms${stuck ? `, ${stuck} never ended` : ""})`];
  });
  console.log(`${level.padEnd(8)} ${name.padEnd(9)} ${String(rares).padStart(2)} rares  ${told.join("  ")}`);
}
