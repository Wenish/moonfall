/**
 * Looks for the best deck of each color combination.
 *
 * "Best" is the legal deck with the highest win rate against a frozen field: one top deck of each of the ten
 * combinations, all equally often, both going first equally often, with the game's plain bot on both sides and every
 * card available. README.md in this folder says more.
 *
 * 1. search: combinations play each other with decks drawn from what's known so far (model.ts). Each match teaches both.
 * 2. finalists: the field is frozen, and candidates play it. The weaker half goes out, again and again.
 * 3. confirm: the last five play it again with new seeds. Who is first was decided before that, so luck can't help.
 */
import { chance } from "../../src/shared/chance.js";
import { COMBOS, baselineDeck, comboOf, neutralsIn, overlap, whyNotFor, type Combo } from "./combos.js";
import { count, freshTally, rateOf, type Tally } from "./fitness.js";
import { bestDeck, freshModel, imagine, learn, solve, type Lesson, type Model } from "./model.js";
import { seedFor, type Job, type Play } from "./play.js";

export interface Config {
  seed: number;
  /** The combinations to find a deck for. The others are opponents with random decks. */
  combos: string[];
  /** The most blocks of the search, matches between each two combinations in one, and matches for each deck drawn. */
  blocks: number; pairGames: number; deckGames: number;
  /** How many candidates are in each round of the finalists, and how many matches each of them plays there. */
  rounds: [candidates: number, games: number][];
  /** The confirmation comes in parts: matches of the first deck, of each other one, and of the first against random decks. */
  chunks: number; winnerGames: number; otherGames: number; baselineGames: number;
  /** Only from this many matches per combination on does the search end as soon as nothing changes any more. */
  target: number;
}

/** About an hour on 12 cores. `target` is far more than that, so there it's the time that ends the search. */
export const DEFAULTS: Config = {
  seed: 20270102, combos: COMBOS.map(({ id }) => id),
  blocks: 22, pairGames: 320, deckGames: 4,
  rounds: [[32, 120], [16, 240], [8, 480], [5, 800]],
  chunks: 4, winnerGames: 1000, otherGames: 300, baselineGames: 200,
  target: 500_000,
};

/** How many decks reach the confirmation. */
export const TOP = 5;

export interface Entry extends Tally { deck: string[]; }
export interface Learner {
  model: Model;
  /** Matches it was in so far, in all stages. */
  games: number;
  /** The best deck after each block. */
  history: string[][];
  /** Neutral cards in the decks drawn for the last block: how many, and in how many decks. */
  neutrals: Record<number, number>;
  entries: Entry[];
  /** The last five, best first, with only the matches of the confirmation. */
  confirmed: Entry[];
  baseline: Tally;
}
/** Everything there is to know about a run. It's saved after each step, and JSON keeps all of it. */
export interface State {
  config: Config;
  stage: "search" | "finalists" | "confirm" | "done";
  /** Steps done in each stage. A run that was stopped early is repeated with these as its limits. */
  blocks: number; rounds: number; chunks: number;
  matches: number; seconds: number;
  learners: Record<string, Learner>;
  field: string[][];
}

export function begin(config: Config): State {
  for (const [, games] of config.rounds) { checkGames(games); }
  for (const games of [config.winnerGames, config.otherGames, config.baselineGames]) { checkGames(games); }
  if (config.pairGames % 4) { throw new Error("pairGames has to be a multiple of 4"); }
  return {
    config, stage: "search", blocks: 0, rounds: 0, chunks: 0, matches: 0, seconds: 0, field: [],
    learners: Object.fromEntries(config.combos.map((id): [string, Learner] => [id, { model: freshModel(comboOf(id)), games: 0, history: [], neutrals: {}, entries: [], confirmed: [], baseline: freshTally() }])),
  };
}
/** Each opponent, and going first or second, has to come up equally often. */
function checkGames(games: number) { if (games % (COMBOS.length * 2)) { throw new Error(`${games} isn't a multiple of ${COMBOS.length * 2} matches`); } }

/** How many blocks in a row have to agree. */
const STEADY = 3;
/** Nothing changes any more: over three blocks the best deck kept its number of neutral cards, give or take one, and at least 80% of its cards each time. */
export function converged(history: string[][]): boolean {
  const last = history.slice(-STEADY - 1);
  if (last.length <= STEADY) { return false; }
  const neutrals = last.map(neutralsIn);
  return Math.max(...neutrals) - Math.min(...neutrals) <= 1 && last.every((deck, i) => i === 0 || overlap(deck, last[i - 1]) >= 0.8);
}

/** Plays jobs that belong to different entries and hands each its results. */
async function playFor<T>(play: Play, state: State, tasks: { job: Job; who: T }[], tell: (who: T, result: number) => void) {
  const results = await play(tasks.map(({ job }) => job));
  state.matches += tasks.length;
  tasks.forEach(({ who }, i) => tell(who, results[i]));
}

async function searchBlock(state: State, play: Play) {
  const { config, blocks: block } = state;
  const decks = new Map<string, string[][]>();
  const needed = Math.ceil((config.pairGames * COMBOS.length) / config.deckGames);
  for (const combo of COMBOS) {
    const learner = state.learners[combo.id];
    const random = chance(config.seed, `decks ${block} ${combo.id}`);
    if (!learner) { decks.set(combo.id, Array.from({ length: needed }, () => baselineDeck(combo, random))); continue; }
    const belief = solve(learner.model);
    const drawn = Array.from({ length: needed }, () => bestDeck(learner.model, imagine(belief, random), combo));
    decks.set(combo.id, drawn);
    learner.neutrals = {};
    for (const deck of drawn) { const n = neutralsIn(deck); learner.neutrals[n] = (learner.neutrals[n] ?? 0) + 1; }
  }
  // each deck meets other opponents every time it's used
  const used = new Map(COMBOS.map(({ id }) => [id, 0]));
  const next = ({ id }: Combo) => { const n = used.get(id); used.set(id, n + 1); return decks.get(id)[n % needed]; };
  const tasks: { job: Job; who: [Combo, Combo] }[] = [];
  COMBOS.forEach((mine, i) => COMBOS.slice(i).forEach((theirs) => {
    if (!state.learners[mine.id] && !state.learners[theirs.id]) { return; }
    // against itself one match counts twice
    const games = mine === theirs ? config.pairGames / 2 : config.pairGames;
    for (let n = 0; n < games; n++) {
      tasks.push({ who: [mine, theirs], job: { decks: [next(mine), next(theirs)], first: (n % 2) as 0 | 1, seed: seedFor(config.seed, `search ${block} ${mine.id} ${theirs.id} ${n}`) } });
    }
  }));
  const lessons = new Map<string, Lesson[]>();
  const results = await play(tasks.map(({ job }) => job));
  state.matches += tasks.length;
  tasks.forEach(({ who: [mine, theirs], job }, i) => {
    for (const [me, them, deck, result] of [[mine, theirs, job.decks[0], results[i]], [theirs, mine, job.decks[1], 1 - results[i]]] as const) {
      const learner = state.learners[me.id];
      if (!learner) { continue; }
      learner.games++;
      const key = `${me.id} ${them.id}`;
      if (!lessons.has(key)) { lessons.set(key, []); }
      lessons.get(key).push({ deck, result });
    }
  });
  for (const id of config.combos) {
    const { model, history } = state.learners[id];
    learn(model, COMBOS.map((them) => lessons.get(`${id} ${them.id}`)));
    history.push(bestDeck(model, solve(model).mean, comboOf(id)));
  }
  state.blocks++;
}

/** Freezes the field and picks who plays it: the best decks of the last blocks, and others that could be as good. */
function pickFinalists(state: State) {
  const { config } = state;
  state.field = COMBOS.map((combo) => state.learners[combo.id]?.history.at(-1) ?? baselineDeck(combo, chance(config.seed, `field ${combo.id}`)));
  for (const id of config.combos) {
    const learner = state.learners[id], combo = comboOf(id), random = chance(config.seed, `finalists ${id}`), belief = solve(learner.model);
    const found = new Map<string, string[]>();
    const add = (deck: string[]) => { if (found.size < config.rounds[0][0]) { found.set(deck.join(), deck); } };
    for (const deck of learner.history.slice(-4).reverse()) { add(deck); }
    // half of them close to the best one, so single cards are tried out too
    for (let n = 0; found.size < config.rounds[0][0] && n < 2000; n++) { add(bestDeck(learner.model, imagine(belief, random, n % 2 ? 1 : 0.5), combo)); }
    learner.entries = [...found.values()].map((deck) => ({ deck, ...freshTally() }));
  }
  state.stage = "finalists";
}

/** Matches of a deck against the field. Every deck gets the same seeds for the same purpose, so they meet the same luck. */
const againstField = (state: State, deck: string[], games: number, purpose: string): Job[] => Array.from({ length: games }, (_, n) => ({
  decks: [deck, state.field[n % COMBOS.length]], first: (Math.floor(n / COMBOS.length) % 2) as 0 | 1, seed: seedFor(state.config.seed, `${purpose} ${n}`),
}));

const byRate = (x: Entry, y: Entry) => rateOf(y).rate - rateOf(x).rate || (x.deck.join() < y.deck.join() ? -1 : 1);

async function finalistRound(state: State, play: Play) {
  const { config, rounds: round } = state, [, games] = config.rounds[round];
  const tasks = config.combos.flatMap((id) => state.learners[id].entries.flatMap((entry) =>
    againstField(state, entry.deck, games, `finalists ${round} ${id}`).map((job) => ({ job, who: { id, entry } }))));
  await playFor(play, state, tasks, ({ id, entry }, result) => { count(entry, [result]); state.learners[id].games++; });
  state.rounds++;
  for (const id of config.combos) {
    const learner = state.learners[id];
    learner.entries = learner.entries.sort(byRate).slice(0, config.rounds[round + 1]?.[0] ?? TOP);
  }
}

async function confirmChunk(state: State, play: Play) {
  const { config, chunks: chunk } = state;
  const tasks = config.combos.flatMap((id) => {
    const { confirmed, baseline } = state.learners[id], random = chance(config.seed, `baseline ${chunk} ${id}`);
    const field = confirmed.flatMap((entry, place) =>
      againstField(state, entry.deck, place ? config.otherGames : config.winnerGames, `confirm ${chunk} ${id}`).map((job) => ({ job, who: { id, tally: entry as Tally } })));
    const others = againstField(state, confirmed[0].deck, config.baselineGames, `baseline ${chunk} ${id}`)
      .map((job, n) => ({ job: { ...job, decks: [job.decks[0], baselineDeck(COMBOS[n % COMBOS.length], random)] as [string[], string[]] }, who: { id, tally: baseline } }));
    return [...field, ...others];
  });
  await playFor(play, state, tasks, ({ id, tally }, result) => { count(tally, [result]); state.learners[id].games++; });
  state.chunks++;
}

/** Does the next step. `late` says whether the time for a stage is up: then it ends, and the next one begins. */
export async function step(state: State, play: Play, late: (stage: State["stage"]) => boolean = () => false) {
  const { config } = state, learners = config.combos.map((id) => state.learners[id]);
  if (state.stage === "search") {
    await searchBlock(state, play);
    const enough = learners.every(({ games, history }) => games >= config.target && converged(history));
    if (state.blocks >= config.blocks || enough || late("search")) { pickFinalists(state); }
  } else if (state.stage === "finalists") {
    await finalistRound(state, play);
    if (state.rounds >= config.rounds.length || late("finalists")) {
      for (const learner of learners) { learner.confirmed = learner.entries.slice(0, TOP).map(({ deck }) => ({ deck, ...freshTally() })); }
      state.stage = "confirm";
    }
  } else if (state.stage === "confirm") {
    await confirmChunk(state, play);
    if (state.chunks >= config.chunks || late("confirm")) { state.stage = "done"; }
  }
  for (const id of config.combos) {
    for (const deck of [state.learners[id].history.at(-1), ...state.learners[id].confirmed.map((entry) => entry.deck)]) {
      const why = whyNotFor(deck, comboOf(id));
      if (why) { throw new Error(`The search made an illegal deck for ${id}: ${why}`); }
    }
  }
}
