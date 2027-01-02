// Bot against bot, every planet pair against every other: npx tsx scripts/balance.ts [games per pairing]
// One card against a Kettle Hound in its place: npx tsx scripts/balance.ts <games> <card id> [cost to try]
// Every card at once, by how much more often a random deck wins with it in: npx tsx scripts/balance.ts <games> cards
// Echoes of Eternity, including super rares: npx tsx scripts/balance.ts <games per pairing> echoes [seed]
// Whole runs of The Long Night, played by bots on all cores: npx tsx scripts/balance.ts <runs> night [level] [two]
// With each of the six lanterns in turn: LANTERNS=1 in front of that, or LANTERNS=lamp-moth,lamp-paper for some
// The same again and again, making strong cards dearer and weak ones cheaper by 1 energy: npx tsx scripts/balance.ts <games> tune [rounds]
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { CARDS, PLANET_IDS, baseOf, totalCost, type Card, type PlanetId } from "../src/shared/cards.js";
import { CHARMS } from "../src/shared/charms.js";
import { DECK_MAX, autoEnergy, buildDeck as randomDeck } from "../src/shared/collection.js";
import { playTurn } from "../src/shared/bot.js";
import { FOES } from "../src/shared/foes.js";
import { DARES } from "../src/shared/dares.js";
import { campfireLight, chance, shuffled, rerollPrice, createRun, dealFight, decide, endFight, placeOf, roads, travel, whyNotChoice, type Run } from "../src/shared/night.js";
import { ENCOUNTERS } from "../src/shared/encounters.js";
import { ENGRAVINGS, canEngrave } from "../src/shared/engravings.js";
import { LANTERNS, LANTERN_IDS, isLantern } from "../src/shared/lanterns.js";
import { leaning } from "../src/shared/themes.js";
import { createMatch, startTurn, type Match } from "../src/shared/rules.js";

/** What a card changes for all: WITHOUT=<id,id> leaves these out, as if they had never been made. */
for (const id of (process.env.WITHOUT ?? "").split(",").filter(Boolean)) { delete (CARDS as Record<string, unknown>)[id]; }
const GAMES = Number(process.argv[2] ?? 20);
const shuffle = <T>(items: T[]) => {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};

/** With the café's own monsters, so they get a fair price too: starter decks are full of them. */
const buildDeck = (planets: PlanetId[]) => randomDeck(planets, Math.random, true);

/** A match between two decks, with the energy decks that suit them. */
const deal = (planets: PlanetId[][], decks: string[][], first: number) =>
  createMatch(planets, decks.map((deck) => shuffle([...deck])), first, decks.map((deck) => shuffle(autoEnergy(deck, {}))));

const pairs = PLANET_IDS.flatMap((a) => PLANET_IDS.filter((b) => b !== a).map((b) => [a, b] as PlanetId[]));

const pct = (n: number, of: number) => `${((100 * n) / of).toFixed(1)}%`;
function testCard(id: string) {
  const { planet } = CARDS[id];
  const unique = pairs.filter(([a, b]) => a < b);
  let games = 0, held = 0, heldWins = 0;
  const rate = (card: string) => {
    let won = 0;
    games = held = heldWins = 0;
    for (const mine of unique.filter((pair) => !planet || pair.includes(planet))) for (const theirs of unique) for (let n = 0; n < GAMES; n++) {
      // two copies, the most a player can have
      const deck = [...buildDeck(mine).filter((other) => other !== id).slice(0, DECK_MAX - 2), card, card];
      const match = deal([mine, theirs], [deck, buildDeck(theirs)], n % 2);
      let used = false;
      while (match.winner === -1 && match.round < 60) {
        startTurn(match);
        if (match.winner !== -1) { break; }
        const had = match.sides[0].hand.filter((c) => c.card === card).length;
        playTurn(match);
        used ||= match.sides[0].hand.filter((c) => c.card === card).length < had;
      }
      games++;
      if (match.winner === 0) { won++; }
      if (used) { held++; if (match.winner === 0) { heldWins++; } }
    }
    return won / games;
  };
  const without = rate("cafe-m3"), rated = rate(id);
  console.log(`${CARDS[id].name}, cost ${CARDS[id].cost}: wins ${pct(rated, 1)} with two, ${pct(without, 1)} with Kettle Hounds instead. Played in ${pct(held, games)} of ${games} games, wins ${pct(heldWins, held)} of those`);
}

const wins: Record<string, number> = {};
const played: Record<string, number> = {};
let games = 0, firstWins = 0, rounds = 0, actions = 0, late = 0, stuck = 0;

/** Wins per copy in the deck, compared to an even match, and how many of the copies drawn were played. */
function rateAll() {
  const seen: Record<string, [number, number]> = {}, drawn: Record<string, number> = {}, kept: Record<string, number> = {};
  const unique = pairs.filter(([a, b]) => a < b);
  const count = (key: string, copies: number, won: boolean) => {
    const entry = seen[key] ??= [0, 0];
    entry[0] += copies;
    if (won) { entry[1] += copies; }
  };
  for (const a of unique) for (const b of unique) for (let n = 0; n < GAMES; n++) {
    const decks = [buildDeck(a), buildDeck(b)];
    const match = deal([a, b], decks, n % 2);
    while (match.winner === -1 && match.round < 60) { startTurn(match); if (match.winner === -1) { playTurn(match); } }
    decks.forEach((deck, seat) => {
      for (const id of deck) { drawn[id] = (drawn[id] ?? 0) + 1; }
      for (const id of match.sides[seat].deck) { drawn[id]--; }
      for (const { card } of match.sides[seat].hand) { kept[card] = (kept[card] ?? 0) + 1; }
      for (const id of deck) { count(id, 1, match.winner === seat); }
      for (const planet of [a, b][seat]) { count(planet, 1, match.winner === seat); }
    });
  }
  const rate = (key: string) => seen[key][1] / seen[key][0];
  console.log(PLANET_IDS.map((id) => `${id} ${pct(rate(id), 1)}`).join(", "));
  return Object.values(CARDS).filter(({ id }) => seen[id])
    // a whole planet that wins too much counts half, or all of its cards would jump up and down together
    .map((card) => ({ card, gain: (rate(card.id) - 0.5 - (card.planet ? (rate(card.planet) - 0.5) / 2 : 0)) * 100, copies: seen[card.id][0], used: 1 - (kept[card.id] ?? 0) / drawn[card.id] })).sort((x, y) => y.gain - x.gain);
}
const priceOf = (card: Card) => `${card.cost}+${totalCost(card) - card.cost}`;
function testAll() {
  for (const { card, gain, copies, used } of rateAll()) {
    console.log(`${gain.toFixed(1).padStart(6)}  ${card.name} (${card.planet ?? "café"} ${card.type}, ${priceOf(card)}, century ${card.century}), played ${pct(used, 1)} of ${copies}`);
  }
}

/** The most a card may be off before its price changes, and how far that goes. What bots leave in their hand says nothing about its price. */
const FAIR = 1.5, FARTHEST = 2, LEAST_USED = 0.5;
function tune(rounds: number) {
  const before = new Map(Object.values(CARDS).map((card) => [card.id, card.cost]));
  for (let i = 0; i < rounds; i++) {
    let changed = 0;
    for (const { card, gain, used } of rateAll()) {
      const by = Math.abs(gain) <= FAIR || (gain < 0 && used < LEAST_USED) ? 0 : Math.sign(gain);
      const start = before.get(card.id), cost = Math.max(1, start - FARTHEST, Math.min(start + FARTHEST, card.cost + by));
      if (cost !== card.cost) { card.cost = cost; changed++; }
    }
    console.log(`Round ${i + 1}: ${changed} changed`);
  }
  for (const card of Object.values(CARDS)) { if (card.cost !== before.get(card.id)) { console.log(`${card.id} ${before.get(card.id)} -> ${card.cost}`); } }
}

// ---------------------------------------------------------------- The Long Night

const RARITY = ["common", "uncommon", "rare", "super"];
/** How a bot likes a card for its deck: rare, cheap enough for a short fight, and more monsters than Tricks. */
function liking(run: Run, id: string, { deck } = run.crew[0]): number {
  const card = CARDS[id], support = deck.filter((other) => CARDS[other].type !== "monster").length;
  return RARITY.indexOf(card.rarity) * 1.2 + (card.type === "monster" ? card.power * 0.35 : support * 4 > deck.length ? -3 : 0.5) - Math.max(0, totalCost(card) - 7) * 0.9;
}
/** The lanterns to try, from the variable LANTERNS: ids with commas, or 1 for all. */
const LAMPS = process.env.LANTERNS === "1" ? LANTERN_IDS : (process.env.LANTERNS?.split(",") ?? []).filter(isLantern);
const pickOne = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const bestOf = (ids: string[], value: (id: string) => number) => ids.reduce((best, id, i) => (value(id) > value(ids[best]) ? i : best), 0);
/** Decides like someone who knows the game a little. */
function decideWell(run: Run, seat = 0) {
  const who = run.crew[seat], [task] = who.tasks;
  const choose = (pick: number, what?: string) => { const reason = decide(run, seat, { pick, what }); if (reason) { throw new Error(`${task.kind}: ${reason}`); } };
  const toEngrave = () => bestOf(who.deck, (id) => (canEngrave(who, id) ? who.deck.filter((other) => baseOf(other) === baseOf(id)).length * 2 + (CARDS[id].type === "monster" ? 1 : Math.random() * 4) - totalCost(CARDS[id]) * 0.1 : -99));
  const toRemove = () => bestOf(who.deck, (id) => -liking(run, id, who));
  if (task.kind === "cards") {
    const pick = bestOf(task.cards, (id) => liking(run, id, who));
    if (task.from && liking(run, task.cards[pick], who) < 1.6 && rerollPrice(who, run.charms) <= Math.min(25, who.dust - 60)) { return choose(0, "reroll"); }
    choose(liking(run, task.cards[pick], who) > 0.6 || who.deck.length < 16 ? pick : -1);
  } else if (task.kind === "dare") {
    choose(process.env.NO_DARES || run.light < run.most * 0.5 ? -1 : Math.floor(Math.random() * task.dares.length));
  } else if (task.kind === "charm") {
    // one for a theme is only of use to who builds that
    const theme = leaning(who.deck, run.charms), any = task.charms.map((_, i) => i), fine = any.filter((i) => { const { themes } = CHARMS[task.charms[i]]; return !themes || themes.includes(theme); });
    choose(any.length ? pickOne(fine.length ? fine : any) : -1);
  } else if (task.kind === "spirit") {
    choose(Math.floor(Math.random() * task.charms.length));
  } else if (task.kind === "planet") {
    choose(Math.floor(Math.random() * task.planets.length));
  } else if (task.kind === "campfire") {
    choose((run.light < run.most * 0.7 && campfireLight(run) > 0) || !who.deck.some((id) => canEngrave(who, id)) ? 0 : 1);
  } else if (task.kind === "deck") {
    const pick = task.what === "polish" ? toEngrave() : task.what === "remove" ? toRemove() : bestOf(who.deck, (id) => liking(run, id, who));
    choose((task.what === "polish" && !canEngrave(who, who.deck[pick])) || (task.what === "remove" && who.deck.length <= 10) ? -1 : pick);
  } else if (task.kind === "engrave") {
    // what costs Light is for cards that aren't played all the time
    const any = task.options.map((_, i) => i), often = who.deck.filter((id) => baseOf(id) === baseOf(task.card)).length > 1;
    choose(pickOne(any.filter((i) => !often || !ENGRAVINGS[task.options[i]].costly)));
  } else if (task.kind === "encounter") {
    if (task.after !== undefined) { return choose(0); }
    const { choices } = ENCOUNTERS[task.id];
    const fine = choices.flatMap(({ does, else: or = {} }, i) => (whyNotChoice(run, who.dust, does) || whyNotChoice(run, who.dust, or) || (run.light < 15 && Math.min(does.light ?? 0, or.light ?? 0) < 0) ? [] : [i]));
    choose(fine[Math.floor(Math.random() * fine.length)]);
  } else {
    const charm = task.charms.findIndex(({ price, sold, id }) => !sold && price <= who.dust && !run.charms.includes(id));
    const card = task.cards.findIndex(({ price, sold, id }) => !sold && price <= who.dust && liking(run, id, who) > 2);
    if (charm !== -1) { choose(charm, "charms"); } else if (card !== -1) { choose(card, "cards"); }
    else if (!task.removed && who.dust >= task.remove && who.deck.length > 10) { choose(toRemove(), "remove"); } else { choose(-1); }
  }
}
interface Told { seed: number; lantern: string; planet: PlanetId; won: boolean; bosses: number; fights: number; rounds: number; coins: number; light: number; lostTo: string; lostAt: string; charms: string[]; marks: string[]; hurt: [foe: string, points: number, stop: number][]; dared: [dare: string, kept: boolean, points: number][]; deck: number; }
function playFight(match: Match): number {
  let turns = 0;
  while (match.winner === -1) { startTurn(match); if (match.winner === -1) { if (match.turn === 0) { turns++; } playTurn(match); } }
  return turns;
}
function playNight(seed: number, level: number, two: boolean): Told {
  const planet = PLANET_IDS[seed % 4], run = createRun({ seed: Math.floor(Math.random() * 2 ** 31), level, crew: [planet, ...(two ? [PLANET_IDS[(seed >> 2) % 4]] : [])].map((planet) => ({ planet, own: { card: "cafe-m3", look: "" }, ...(LAMPS.length ? { lantern: LAMPS[(seed >> 2) % LAMPS.length] } : {}) })) });
  const told: Told = { seed, planet, lantern: run.lanterns[0], won: false, bosses: 0, fights: 0, rounds: 0, coins: 0, light: 0, lostTo: "", lostAt: "", charms: [], marks: [], hurt: [], dared: [], deck: 0 };
  while (!run.over) {
    const busy = run.crew.findIndex(({ tasks }) => tasks.length);
    if (busy !== -1) { decideWell(run, busy); continue; }
    if (!run.foe) { const ways = roads(run); travel(run, ways[Math.floor(Math.random() * ways.length)]); continue; }
    const match = dealFight(run), { foe, stop } = run, { kind } = placeOf(run);
    const dared = run.dare?.id ?? "none";
    told.rounds += playFight(match);
    told.fights++;
    told.hurt.push([foe, match.sides[1].score, stop]);
    endFight(run, match.winner === 0, match.sides[1].score, match.round);
    told.dared.push([dared, run.last?.kept ?? false, match.sides[1].score]);
    if (run.over === "lost") { told.lostTo = foe; told.lostAt = `${stop + 1} ${kind}`; }
  }
  return { ...told, won: run.over === "won", bosses: run.won.boss, coins: run.coins, light: run.light, charms: run.charms, marks: run.crew.flatMap(({ polished, marks = [] }) => [...polished.map(() => "polished"), ...marks.map((mark) => mark.split(" ")[1])]), deck: run.crew[0].deck.length };
}
async function rateNights(level: number, two: boolean) {
  const cores = Math.max(1, Math.min(12, availableParallelism() - 2)), told: Told[] = [];
  await Promise.all(Array.from({ length: cores }, (_, core) => new Promise<void>((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { level, two, seeds: Array.from({ length: GAMES }, (_, i) => i).filter((i) => i % cores === core) } });
    worker.on("message", (runs: Told[]) => { told.push(...runs); });
    worker.on("error", failed);
    worker.on("exit", () => done());
  })));
  const share = (of: Told[], is: (t: Told) => boolean) => pct(of.filter(is).length, Math.max(1, of.length));
  const mean = (list: number[]) => (list.reduce((sum, n) => sum + n, 0) / Math.max(1, list.length)).toFixed(1);
  const winners = told.filter(({ won }) => won);
  console.log(`Level ${level}${two ? " for two" : ""}, ${told.length} runs: won ${share(told, ({ won }) => won)}, past the first boss ${share(told, ({ bosses }) => bosses > 0)}, the second ${share(told, ({ bosses }) => bosses > 1)}`);
  console.log(`Fights: ${mean(told.flatMap(({ rounds, fights }) => rounds / fights))} rounds each. A won run has ${mean(winners.map(({ fights }) => fights))}, pays ${mean(winners.map(({ coins }) => coins))} coins, ends with ${mean(winners.map(({ light }) => light))} Light, ${mean(winners.map(({ deck }) => deck))} cards and ${mean(winners.map(({ charms }) => charms.length))} charms`);
  for (const planet of PLANET_IDS) { const of = told.filter((t) => t.planet === planet); console.log(`${planet}: won ${share(of, ({ won }) => won)}, past the first boss ${share(of, ({ bosses }) => bosses > 0)}`); }
  if (LAMPS.length) { for (const id of LAMPS) { const of = told.filter(({ lantern }) => lantern === id); console.log(`${LANTERNS[id].name}: won ${share(of, ({ won }) => won)} of ${of.length}, past the first boss ${share(of, ({ bosses }) => bosses > 0)}`); } }
  const count = (keys: string[]) => Object.entries(keys.reduce<Record<string, number>>((sum, key) => ({ ...sum, [key]: (sum[key] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  console.log(`Lost at: ${count(told.filter(({ lostAt }) => lostAt).map(({ lostAt }) => lostAt)).map(([at, n]) => `${at} ${n}`).join(", ")}`);
  const fights = told.flatMap(({ hurt }) => hurt);
  console.log("Light each enemy takes, by stop:");
  for (const { id, name, kind } of Object.values(FOES)) {
    console.log(`  ${kind.padEnd(5)} ${name.padEnd(26)} ${[0, 1, 2].map((stop) => { const of = fights.filter(([foe, , at]) => foe === id && at === stop); return of.length ? `${mean(of.map(([, points]) => points))} (${of.length})` : "-"; }).map((text) => text.padEnd(11)).join(" ")}`);
  }
  console.log(`Dares, how often they're kept and the Light their fights take: ${["none", ...Object.keys(DARES)].map((id) => { const of = told.flatMap(({ dared }) => dared.filter(([dare]) => dare === id)); return `${id} ${id === "none" ? "" : `${pct(of.filter(([, kept]) => kept).length, Math.max(1, of.length))} `}${mean(of.map(([, , points]) => points))} (${of.length})`; }).join(", ")}`);
  console.log(`Engravings, by the bosses beaten by who had them: ${Object.keys(ENGRAVINGS).map((id) => { const of = told.filter(({ marks }) => marks.includes(id)); return `${id} ${mean(of.map(({ bosses }) => bosses))} (${of.length})`; }).join(", ")}`);
  console.log("Charms, by the bosses beaten by who had them:");
  console.log(Object.keys(CHARMS).filter((id) => told.some(({ charms }) => charms.includes(id))).map((id) => { const of = told.filter(({ charms }) => charms.includes(id)); return [Number(mean(of.map(({ bosses }) => bosses))), `${id} ${mean(of.map(({ bosses }) => bosses))} (${share(of, ({ won }) => won)} of ${of.length})`] as const; })
    .sort((a, b) => b[0] - a[0]).map(([, text]) => text).join(", "));
}
/** Every two-color pairing. Compare the new century to itself and to the earlier sets with the same rarity mix. */
function echoes(seed: number) {
  const random = chance(seed, "echoes"), unique = pairs.filter(([a, b]) => a < b);
  const pool = (pair: PlanetId[], fresh: boolean) => Object.values(CARDS).filter((c) => (c.century === 9) === fresh
    && !c.altOf && c.type !== "energy" && (!c.planet || pair.includes(c.planet)));
  // Singletons. Two super rares, six rares, seven uncommons and ten commons.
  function deck(pair: PlanetId[], fresh: boolean) {
    const cards = pool(pair, fresh);
    return shuffled(["super", "rare", "uncommon", "common"].flatMap((rarity, i) =>
      shuffled(cards.filter((c) => c.rarity === rarity), random).slice(0, [2, 6, 7, 10][i]).map(({ id }) => id)), random);
  }
  for (const mirror of [true, false]) {
    let won = 0, first = 0, rounds = 0, games = 0;
    const colors = new Map(PLANET_IDS.map((planet) => [planet, { games: 0, won: 0 }]));
    const featured = new Map(Object.values(CARDS).filter((c) => c.century === 9).map((c) => [c.id, { games: 0, won: 0, played: 0 }]));
    for (const a of unique) for (const b of unique) for (let n = 0; n < GAMES; n++) {
      const decks = [deck(a, true), deck(b, mirror)];
      const match = createMatch([a, b], decks, n % 2, decks.map((d) => shuffled(autoEnergy(d, {}), random)));
      while (match.winner === -1 && match.round < 60) {
        startTurn(match);
        if (match.winner === -1) { playTurn(match); }
      }
      if (match.winner === -1) { throw new Error("Unfinished match " + games); }
      games++;
      rounds += match.round;
      if (match.winner === 0) { won++; }
      if (match.winner === match.first) { first++; }
      for (const seat of mirror ? [0, 1] : [0]) {
        for (const planet of [a, b][seat]) {
          const stats = colors.get(planet);
          stats.games++;
          if (match.winner === seat) { stats.won++; }
        }
        const side = match.sides[seat];
        for (const id of decks[seat]) {
          const stats = featured.get(id);
          stats.games++;
          if (match.winner === seat) { stats.won++; }
          if (!side.hand.some((h) => h.card === id) && !side.deck.includes(id)) { stats.played++; }
        }
      }
    }
    console.log(`Echoes vs ${mirror ? "Echoes" : "centuries 1 to 8"}, ${games} games. Seat 0 ${pct(won, games)}, first ${pct(first, games)}, ${(rounds / games).toFixed(1)} rounds.`);
    for (const [planet, data] of colors) { console.log(planet, pct(data.won, data.games)); }
    for (const [id, data] of featured) {
      console.log(id, data.games, pct(data.won, data.games), "played", pct(data.played, data.games));
    }
  }
}
if (!isMainThread) {
  const { level, two, seeds } = workerData as { level: number; two: boolean; seeds: number[] };
  parentPort.postMessage(seeds.map((seed) => playNight(seed, level, two)));
  process.exit();
}
if (process.argv[3] === "night") { await rateNights(Number(process.argv[4] ?? 0), process.argv[5] === "two"); process.exit(); }
if (process.argv[3] === "echoes") { echoes(Number(process.argv[4] ?? 9)); process.exit(); }
if (process.argv[3] === "cards") { testAll(); process.exit(); }
if (process.argv[3] === "tune") { tune(Number(process.argv[4] ?? 5)); testAll(); process.exit(); }
if (process.argv[3]) {
  if (process.argv[4]) { CARDS[process.argv[3]].cost = Number(process.argv[4]); }
  testCard(process.argv[3]);
  process.exit();
}

for (const a of pairs) for (const b of pairs) for (let n = 0; n < GAMES; n++) {
  const first = n % 2;
  const match = deal([a, b], [buildDeck(a), buildDeck(b)], first);
  while (match.winner === -1 && match.round < 60) {
    startTurn(match);
    if (match.winner !== -1) { break; }
    actions += playTurn(match);
  }
  games++;
  if (match.winner === -1) { stuck++; continue; }
  rounds += match.round;
  if (match.round >= 15) { late++; }
  if (match.winner === first) { firstWins++; }
  [a, b].forEach((pair, seat) => {
    for (const planet of pair) {
      played[planet] = (played[planet] ?? 0) + 1;
      if (match.winner === seat) { wins[planet] = (wins[planet] ?? 0) + 1; }
    }
  });
}

console.log(`${games} games, first player wins ${pct(firstWins, games)}, ${(rounds / games).toFixed(1)} rounds, ${(actions / games).toFixed(0)} actions`);
console.log(`round 15 or later: ${pct(late, games)}, never ended: ${stuck}`);
for (const planet of PLANET_IDS) { console.log(planet, pct(wins[planet], played[planet])); }
