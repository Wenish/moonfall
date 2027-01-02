// The swarm for Dr. Mofu: how many turns he has to hold his moon, what he costs and his Power, played out by bots on all cores.
//   npx tsx scripts/doctor.ts <games for each setting>                     every setting, roughly
//   npx tsx scripts/doctor.ts <games> 2/8/7 3/8/7                          only these: turns/energy/Power, and a fourth number for his Power cost
//   npx tsx scripts/doctor.ts <games> like nocthra-architect cafe-aeternum other cards in his place, to compare
// All settings get the same decks, shuffles and seats, so what differs between them is the card. Each is played four ways: by plain bots, by
// daring ones, by ones that look ahead, and by plain ones with him in both decks. "With" is how often the deck with two of him wins, next to
// two Kettle Hounds in his place. "Once raised" is what became of each moon.
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { nextAction, type BotStyle } from "../src/shared/bot.js";
import { CARDS, PLANET_IDS, baseOf, type PlanetId } from "../src/shared/cards.js";
import { chance, shuffled } from "../src/shared/chance.js";
import { autoEnergy, buildDeck } from "../src/shared/collection.js";
import { DARK_MOON } from "../src/shared/constants.js";
import { REGULARS } from "../src/shared/regulars.js";
import { act, activeSeat, clash, createMatch, finishTurn, startTurn, wonByReign, type GameEvent } from "../src/shared/rules.js";

const DOCTOR = "nocthra-doctor", HOUND = "cafe-m3";
const WAYS = ["plain", "daring", "ahead", "both"] as const;
type Way = (typeof WAYS)[number];
/** What bots play like. Without their mistakes, so that it's about the card. */
const STYLES: Record<Way, BotStyle | undefined> = {
  plain: undefined, both: undefined,
  daring: { moons: 1, board: 1, hand: 0.9, energy: 1, attack: 1.4, mistakes: 0, deep: false },
  ahead: { ...Object.values(REGULARS).map(({ style }) => style).find((style) => style?.deep), mistakes: 0 },
};
interface Setting { card: string; reign: number; cost: number; power: number; violet: number; }
interface Job { setting: number; way: Way; n: number; }
interface Told extends Job { won: boolean; played: boolean; raised: number; reigned: 0 | 1; clashed: number; removed: number; ahead: number; behind: number; stops: string[]; rounds: number; firstWon: boolean; raisedAt: number; }

const PAIRS = PLANET_IDS.flatMap((a, i) => PLANET_IDS.slice(i + 1).map((b): PlanetId[] => [a, b]));

function play({ setting, way, n }: Job, { card, reign, cost, power, violet }: Setting): Told {
  if (card === DOCTOR) { Object.assign(CARDS[DOCTOR], { reign, cost, power, recycle: { nocthra: violet } }); }
  const random = chance(n + 1, "doctor"), { planet } = CARDS[card === HOUND ? DOCTOR : card], own = PAIRS.filter((pair) => !planet || pair.includes(planet));
  // the same pairs for the Hounds that stand in for a card as for the card: all comparisons are with Nocthra
  const planets = [own[n % own.length], way === "both" ? PAIRS.filter((pair) => pair.includes("nocthra"))[Math.floor(n / 3) % 3] : PAIRS[Math.floor(n / own.length) % PAIRS.length]];
  const decks = planets.map((pair, seat) => {
    const deck = buildDeck(pair, random, true).filter((id) => id !== card);
    return seat === 0 || way === "both" ? [...deck.slice(0, 23), card, card] : deck;
  });
  const first = Math.floor(n / 2) % 2, style = STYLES[way];
  const match = createMatch(planets, decks.map((deck) => shuffled(deck, random)), first, decks.map((deck) => shuffled(autoEnergy(deck, {}), random)));
  const told: Told = { setting, way, n, won: false, played: false, raised: 0, reigned: 0, clashed: 0, removed: 0, ahead: 0, behind: 0, stops: [], rounds: 0, firstWon: false, raisedAt: 0 };
  let up = false, last = "", raiser = -1;
  const hear = (events: GameEvent[]) => {
    for (const e of events) {
      if (e.type === "play" && e.seat === 0 && baseOf(e.card) === card) { told.played = true; }
      if (e.type === "play" || e.type === "resolve" || e.type === "trigger") { last = CARDS[e.card].name; }
      if (e.type === "clash" && e.moon === DARK_MOON) { last = "clash"; }
      if (e.type === "moonrise") { up = true; raiser = e.seat; told.raised++; told.raisedAt += match.round; last = ""; }
      if (e.type === "moonfall") { up = false; if (last === "clash") { told.clashed++; } else { told.removed++; told.stops.push(last); } }
    }
  };
  while (match.winner === -1 && match.round < 60) {
    hear(startTurn(match));
    while (match.winner === -1) {
      if (match.showdown?.done) { last = match.showdown.moon === DARK_MOON ? "clash" : last; hear(clash(match, match.showdown.moon)); }
      const action = nextAction(match, activeSeat(match), style, n);
      if (!action) { hear(finishTurn(match)); break; }
      hear(act(match, activeSeat(match), action));
    }
  }
  if (up) { if (wonByReign(match)) { told.reigned = 1; } else if (match.winner === raiser) { told.ahead++; } else { told.behind++; } }
  return { ...told, won: match.winner === 0, rounds: match.round, firstWon: match.winner === first };
}

if (!isMainThread) {
  const settings = workerData as Setting[];
  parentPort.on("message", (jobs: Job[] | null) => { if (!jobs) { process.exit(); } parentPort.postMessage(jobs.map((job) => play(job, settings[job.setting]))); });
} else {
  const GAMES = Number(process.argv[2] ?? 200), rest = process.argv.slice(3), { cost, power, reign, recycle } = CARDS[DOCTOR];
  const hounds: Setting = { card: HOUND, reign: 0, cost: 0, power: 0, violet: 0 };
  const doctor = (reign: number, cost: number, power: number, violet = recycle.nocthra): Setting => ({ card: DOCTOR, reign, cost, power, violet });
  const settings = [hounds, ...(rest[0] === "like" ? [doctor(reign, cost, power), ...rest.slice(1).map((card): Setting => ({ ...hounds, card }))]
    : rest.length ? rest.map((text) => doctor(...text.split("/").map(Number) as [number, number, number, number?]))
      : [1, 2, 3, 4].flatMap((reign) => [7, 8, 9].flatMap((cost) => [5, 6, 7, 8].map((power) => doctor(reign, cost, power)))))];
  const ways = process.env.WAYS ? process.env.WAYS.split(",") as Way[] : [...WAYS];
  const jobs = ways.flatMap((way) => Array.from({ length: Math.ceil(GAMES / ways.length) }, (_, n) => settings.map((_, setting): Job => ({ setting, way, n }))).flat());
  const all: Told[] = [], cores = Math.max(1, Math.min(20, availableParallelism() - 2)), began = performance.now(), total = jobs.length;
  // small handfuls, so that no core waits for another at the end
  await Promise.all(Array.from({ length: cores }, () => new Promise<void>((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: settings }), more = () => { const handful = jobs.splice(-25); worker.postMessage(handful.length ? handful : null); };
    worker.on("message", (told: Told[]) => { all.push(...told); more(); });
    worker.on("error", failed);
    worker.on("exit", () => done());
    more();
  })));
  const pct = (n: number, of: number) => (of ? `${((100 * n) / of).toFixed(1)}%` : "-").padStart(6), sum = (list: Told[], of: (t: Told) => number) => list.reduce((s, t) => s + of(t), 0);
  const by = new Map<string, Told[]>();
  for (const told of all) { const key = `${told.setting} ${told.way}`; if (!by.has(key)) { by.set(key, []); } by.get(key).push(told); }
  console.log(`${total} games in ${Math.round((performance.now() - began) / 1000)} s, ${GAMES} for each setting. With one Nocthra deck against any, unless it's in both.`);
  console.log(`${"turns/energy/Power".padEnd(26)}${ways.filter((way) => way !== "both").map((way) => `${way} with/played`.padEnd(22)).join("")}| once raised: won by it, lost in a clash, sent off, won on points meanwhile, lost meanwhile | round up, rounds, first wins`);
  settings.forEach(({ card, reign, cost, power, violet }, i) => {
    const mine = ways.flatMap((way) => by.get(`${i} ${way}`) ?? []), raised = sum(mine, (t) => t.raised);
    const name = card === DOCTOR ? `${reign}/${cost}/${power}/${violet}` : CARDS[card].name;
    console.log(`${name.padEnd(26)}${ways.filter((way) => way !== "both").map((way) => { const of = by.get(`${i} ${way}`), used = of.filter(({ played }) => played); return `${pct(sum(of, (t) => +t.won), of.length)} ${pct(sum(used, (t) => +t.won), used.length)} (${pct(used.length, of.length).trim()})`.padEnd(22); }).join("")}| `
      + `${pct(sum(mine, (t) => t.reigned), raised)} ${pct(sum(mine, (t) => t.clashed), raised)} ${pct(sum(mine, (t) => t.removed), raised)} ${pct(sum(mine, (t) => t.ahead), raised)} ${pct(sum(mine, (t) => t.behind), raised)} | `
      + `${(sum(mine, (t) => t.raisedAt) / Math.max(1, raised)).toFixed(1).padStart(4)} ${(sum(mine, (t) => t.rounds) / mine.length).toFixed(1).padStart(5)} ${pct(sum(mine, (t) => +t.firstWon), mine.length)}`);
  });
  if (settings.length < 8) {
    settings.forEach(({ card, reign, cost, power, violet }, i) => {
      if (card !== DOCTOR) { return; }
      const stops: Record<string, number> = {};
      for (const name of ways.flatMap((way) => by.get(`${i} ${way}`) ?? []).flatMap((t) => t.stops)) { stops[name] = (stops[name] ?? 0) + 1; }
      console.log(`${reign}/${cost}/${power}/${violet} sent off by: ${Object.entries(stops).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name, n]) => `${name} ${n}`).join(", ")}`);
    });
  }
}
