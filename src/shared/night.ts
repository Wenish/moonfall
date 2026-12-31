import { CARDS, PLANET_IDS, baseOf, totalCost, type Card, type PlanetId, type Rarity } from "./cards.js";
import { CHARMS, charmsOf, type CharmRarity } from "./charms.js";
import { autoEnergy, isCard, isEnergy, planetsOf, type Profile } from "./collection.js";
import { DARES, FOR_DUST, FOR_MORE, RULES, dareFor, keptDare, type Dare, type Dared } from "./dares.js";
import { ENCOUNTERS, type Effect } from "./encounters.js";
import { ENGRAVINGS, canEngrave, engravingsFor, isMark } from "./engravings.js";
import { FOES, foesOf, type Foe } from "./foes.js";
import { writeDown } from "./nightBook.js";
import { BLESSINGS, SPIRITS } from "./spirits.js";
import { CAFE, LANTERNS, LANTERN_IDS, MAGPIE_DUST, PAPER_DARES, fitsLantern, isLantern, type Lantern } from "./lanterns.js";
import { createMatch, type Match } from "./rules.js";
import { THEMES, leaning, themesOf, type Theme } from "./themes.js";

/**
 * The Long Night: a run over three stops, each with a map of places and a boss at its end. The points of a match are the damage: what
 * enemies score is taken from the Light a run has. Everything that's random comes from the run's seed, so the same seed always gives the
 * same map, enemies and shuffles. Only the server knows it: clients get `viewOf`.
 *
 * What changes a run returns why not, in words for the player, or nothing.
 */
export const START_LIGHT = 25;
/** Light back at a campfire, and on the way from one stop to the next. */
export const CAMPFIRE = 8, DAYBREAK = 6;
/** From this round on the dark takes Light. */
export const DARK = 10;
/** The points an enemy takes at each stop, and at the very first place. */
const GOALS = { first: 3, fight: [4, 6, 9], elite: [5, 7, 9], boss: [7, 10, 11] };
/** What enemies take on top of that from two who travel together, by stop. */
const MORE_FOR_TWO = { first: 1, fight: [3, 4, 4], elite: [3, 4, 4], boss: [4, 4, 4] };
const DUST = { fight: 25, elite: 45, boss: 60 };
/** Stardust for a clean win, with at most so many points given up. */
export const CLEAN = { points: 1, dust: 15 };
/** Stardust for taking none of the cards a fight brings. */
export const SKIP_DUST = 10;
/** Other cards or goods for stardust: what the first time at a stop costs, and how much more each time after it. */
const REROLL = { first: 15, more: 10 };
/** Coins, for each stop. A whole run pays about 430. */
export const NIGHT_COINS = { fight: [15, 20, 30], elite: [25, 35, 50], boss: [40, 60, 90], firstBoss: 60 };
export const LEVELS = 10;
/** Two who want to go different ways have this long to agree. */
export const VOTE_SECONDS = 15;
/** How many are on the board of a daily run. */
export const BOARD = 10;
/** What each level adds, from 1 on. */
export const LEVEL_RULES = [
  "Strong enemies take 1 point more.",
  "All enemies have their better cards from the start.",
  "You begin with 4 Light less.",
  "Traders ask for a quarter more.",
  "Bosses take 1 point more.",
  "Campfires give 3 Light less.",
  "Enemies begin with 1 energy card more.",
  "Strong enemies have a second rule.",
  "The dark comes 2 rounds earlier.",
  "Bosses have a second rule.",
];
const PRICES: { cards: Record<Rarity, number>; charms: Partial<Record<CharmRarity, number>>; remove: number } = {
  cards: { common: 35, uncommon: 60, rare: 110, super: 170 }, charms: { common: 100, uncommon: 150 }, remove: 60,
};
/** How often a card reward is of which rarity. A rare is a super rare in 6 of 100. */
const ODDS: Record<Foe["kind"], [rare: number, uncommon: number]> = { fight: [0.08, 0.32], elite: [0.25, 0.5], boss: [1, 0] };
const SUPER = 0.06;
/** A deck keeps at least this many cards. */
export const LEAST_CARDS = 8;

export type PlaceKind = "fight" | "elite" | "trader" | "campfire" | "encounter" | "treasure" | "boss";
export interface Place { lane: number; kind: PlaceKind; /** The lanes it leads to in the next step. */ next: number[]; }
/** One planet of the night. `steps` go from the bottom of the map to the boss. */
export interface Stop { planet: PlanetId | null; boss: string; steps: Place[][]; /** Its boss has a second rule. */ ruled?: true; }
export const LANES = 3;

export interface Ware { id: string; price: number; sold: boolean; }
/** Something a traveller has to decide before the run goes on. */
export type Task =
  | { kind: "cards"; cards: string[]; /** They come from a fight against such an enemy, and can be swapped for others. */ from?: Foe["kind"]; /** What the first one was picked for. */ fits?: Theme }
  | { kind: "dare"; foe: string; dares: Dared[] }
  | { kind: "charm"; charms: string[] }
  /** What one of `SPIRITS` offers: a boss charm first, then its blessings. */
  | { kind: "spirit"; id: string; charms: string[] }
  | { kind: "planet"; planets: PlanetId[] }
  /** Which card. "polish" is to engrave it: what with is the next task. */
  | { kind: "deck"; what: "remove" | "polish" | "copy" }
  | { kind: "engrave"; card: string; options: string[] }
  | { kind: "campfire" }
  | { kind: "trader"; cards: Ware[]; charms: Ware[]; remove: number; removed: boolean }
  | { kind: "encounter"; id: string; /** What came of it, once they chose. */ after?: string };

export interface Traveller {
  planets: PlanetId[];
  deck: string[];
  /** The card they brought along, and how that copy looks. */
  own: { card: string; look: string } | null;
  /** Cards with the plainest engraving. The others are in `marks`, like "cafe-m3 keen". */
  polished: string[];
  marks?: string[];
  dust: number;
  /** How often they asked for other cards or goods at this stop. */
  rolls?: number;
  /** What they have to decide, the first one now. */
  tasks: Task[];
}

export interface Run {
  /** Goes up when older runs can't be read any more. */
  version: number;
  seed: number;
  level: number;
  /** The day of a daily run, "" for others. */
  day: string;
  light: number;
  most: number;
  charms: string[];
  /** One or two who travel together. */
  crew: Traveller[];
  /** The lantern each of them brought, in the order of `crew`. Their rules are in `charms`, for both. */
  lanterns?: string[];
  /** Lanterns that this run has opened: see `lanterns.ts`. */
  opened?: string[];
  /** How many dares they kept. */
  kept?: number;
  /** Began as a run for two. Such a run has a place of its own at the airlock, also once one of them goes on alone. */
  pair?: boolean;
  /** Only in a saved run for two: whose copy this is. Each has one, so both can go on if they part. */
  self?: number;
  /** Server-only id of a run for two, so the same two players can continue it together. Never sent to clients. */
  pairId?: string;
  /** Server-only player ids of the two travellers in `crew` order. Never sent to clients. */
  mates?: [string, string];
  /** What the two travellers were called last, in `crew` order, for the airlock when the partner is offline. */
  mateNames?: [string, string];
  stops: Stop[];
  stop: number;
  /** The lanes walked at this stop, a step each. */
  way: number[];
  /** Who they fight right now, or "". */
  foe: string;
  /** What they dared in this fight. */
  dare?: Dared;
  /** What was special about the last fight they won: with hardly a scratch, and what they dared, kept or not. */
  last?: { clean: boolean; dare?: string; kept?: boolean };
  /** All they've met on the way, like "charm:ember", for the Night book: see `nightBook.ts`. */
  seen?: string[];
  /** Enemies met so far: nobody comes twice if it can be helped. */
  met: string[];
  /** Fights won, by kind, for the score and the end. */
  won: Record<Foe["kind"], number>;
  /** Fights begun again after leaving. */
  restarts: number;
  coins: number;
  over: "" | "won" | "lost";
}
export const RUN_VERSION = 1;
/** What's written in place of the day for runs for two. */
export const PAIR = "two";
/** Where a run is saved: each player has one for each of these. */
export const slotOf = (run: Run) => (run.pair ? PAIR : run.day);

// ---------------------------------------------------------------- chance

/** Notes what they've met, once each. */
function meet(run: Run, kind: "charm" | "foe" | "encounter" | "engraving" | "spirit" | "lantern", ...ids: string[]) {
  run.seen = [...new Set([...run.seen ?? [], ...ids.map((id) => `${kind}:${id}`)])];
}

/** Always the same numbers for the same seed and purpose. */
export function chance(seed: number, purpose: string): () => number {
  let h = seed ^ 0x9e3779b9;
  for (let i = 0; i < purpose.length; i++) { h = Math.imul(h ^ purpose.charCodeAt(i), 0x5bd1e995); h ^= h >>> 15; }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const one = <T>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)];
/** Where a run is, as the purpose of what happens there. */
const here = (run: Run) => `${run.stop}/${run.way.join("")}`;
/** A daily run is the same for everyone, so its seed also says which planet it starts with, and with which lantern. */
export const planetOfDay = (seed: number): PlanetId => one(PLANET_IDS, chance(seed, "planet"));
export const lanternOfDay = (seed: number): string => one(LANTERN_IDS, chance(seed, "lantern"));

/** Opens a lantern, for everyone on this run. It's in their profile with the next fight that's paid, or when the run ends. */
function opens(run: Run, id: string) { if (!run.opened?.includes(id)) { run.opened = [...run.opened ?? [], id]; } }
function gainDust(run: Run, who: Traveller, amount: number) {
  who.dust += amount;
  if (who.dust >= MAGPIE_DUST) { opens(run, "lamp-magpie"); }
}

/** One of two leaves. What the other still has to decide for both of them comes to them. */
export function leaveRun(run: Run, who: number) {
  if (run.crew.length < 2) { return; }
  const [gone] = run.crew.splice(who, 1), [left] = run.crew;
  run.lanterns?.splice(who, 1);
  left.tasks.push(...gone.tasks.filter(({ kind }) => ["charm", "spirit", "encounter", "dare"].includes(kind)));
  delete run.pairId;
  delete run.mates;
  delete run.mateNames;
  delete run.self;
}

// ---------------------------------------------------------------- the map

/** Paths from the first step to the boss: they split and join, and never cross. */
function drawMap(random: () => number): Place[][] {
  const STEPS = 6;
  const paths = Array.from({ length: STEPS - 1 }, () => new Set<string>());
  const used = Array.from({ length: STEPS }, () => new Set<number>());
  for (let walk = 0; walk < 9; walk++) {
    let lane = walk < 2 ? walk * 2 : Math.floor(random() * LANES);
    used[0].add(lane);
    for (let step = 0; step < STEPS - 1; step++) {
      const options = [lane - 1, lane, lane + 1].filter((to) => to >= 0 && to < LANES
        // it would cross one that goes the other way
        && !(to !== lane && paths[step].has(`${to}>${lane}`)));
      const to = one(options, random);
      paths[step].add(`${lane}>${to}`);
      used[step + 1].add(to);
      lane = to;
    }
  }
  const kinds: PlaceKind[][] = [
    ["fight", "fight", "fight"],
    ["fight", "encounter", random() < 0.5 ? "trader" : "fight"],
    ["elite", "fight", "encounter"],
    ["treasure", "trader", "encounter"],
    ["elite", "fight", random() < 0.5 ? "encounter" : "fight"],
    ["campfire", "campfire", "campfire"],
  ];
  const steps = kinds.map((row, step) => {
    const mixed = shuffled(row, random);
    return [...used[step]].sort((a, b) => a - b).map((lane, i): Place => ({
      lane, kind: mixed[i], next: step === STEPS - 1 ? [1] : [0, 1, 2].filter((to) => paths[step].has(`${lane}>${to}`)),
    }));
  });
  return [...steps, [{ lane: 1, kind: "boss", next: [] }]];
}

export function createRun(options: { seed: number; level?: number; day?: string; crew: { planet: PlanetId; own?: { card: string; look: string } | null; lantern?: string }[] }): Run {
  const { seed, level = 0, day = "", crew } = options, random = chance(seed, "map");
  const planets: (PlanetId | null)[] = [...shuffled(PLANET_IDS, random).slice(0, 2), null];
  const lanterns = crew.map(({ lantern = CAFE }) => lantern), carried = [...new Set(lanterns)].map((id) => LANTERNS[id]);
  const most = START_LIGHT + carried.reduce((sum, { most = 0 }) => sum + most, 0);
  const run: Run = {
    version: RUN_VERSION, seed, level, day, most, light: most - (level >= 3 ? 4 : 0), charms: carried.map(({ id }) => id).filter((id) => id in CHARMS), lanterns,
    crew: crew.map(({ planet, own = null }, seat): Traveller => ({ planets: [planet], deck: [...firstCards(planet, seed, seat, LANTERNS[lanterns[seat]]), ...(own ? [own.card] : [])], own, polished: [], dust: 40 + (LANTERNS[lanterns[seat]].dust ?? 0), tasks: [] })),
    stops: planets.map((planet) => ({ planet, boss: one(foesOf("boss", planet), random).id, steps: drawMap(random) })),
    stop: 0, way: [], foe: "", met: [], won: { fight: 0, elite: 0, boss: 0 }, restarts: 0, coins: 0, over: "", ...(crew.length > 1 ? { pair: true } : {}),
  };
  meet(run, "lantern", ...lanterns);
  run.crew[0].tasks.push({ kind: "charm", charms: findCharms(run, "common", 3, "start") });
  return run;
}

/** How often the star of a first deck is a super rare. */
const SUPER_STAR = 0.25;
/**
 * The ten cards a run begins with, others in every run. The core can always be played: two each of two common monsters for 2 energy, one of
 * them without a Power cost, and two of the café's large plain ones. The rest is what makes a run special: two uncommon or rare monsters, a
 * surprise of any rarity, and last the star, a rare or super rare monster. What they may cost in all keeps them from getting stuck in the hand.
 * The same seed, planet and seat always bring the same cards, so a daily run is fair. A lantern can put two more in, or leave the large ones out.
 */
export function firstCards(planet: PlanetId, seed: number, seat = 0, lantern?: Lantern): string[] {
  const random = chance(seed, `first ${planet}${seat || ""}`), deck: string[] = [];
  const find = (rarities: Rarity[], fits: (card: Card) => boolean) => {
    const rarity = one(rarities, random);
    const { id } = one(Object.values(CARDS).filter((card) => card.rarity === rarity && !isEnergy(card) && !card.altOf && !deck.includes(card.id)
      && (!card.planet || card.planet === planet) && fits(card)), random);
    deck.push(id);
    return id;
  };
  const monster = (most: number, least = 0) => (card: Card) => card.type === "monster" && card.cost >= least && totalCost(card) <= most;
  for (const most of [2, 3]) { deck.push(find(["common"], (card) => card.cost === 2 && monster(most)(card))); }
  deck.push(...shuffled(["cafe-m3", "cafe-m5", "cafe-m6"], random).slice(0, 2));
  for (let i = 0; i < 2; i++) { find(["uncommon", "rare"], monster(7)); }
  find(["common", "uncommon", "uncommon", "rare", "rare", "super"], (card) => totalCost(card) <= 6);
  find([random() < SUPER_STAR ? "super" : "rare"], monster(10, 4));
  if (lantern?.bare) { deck.splice(4, 2); }
  if (lantern?.cards) {
    const extra = chance(seed, `${lantern.id} ${planet}${seat || ""}`), fits = Object.values(CARDS).filter((card) => card.planet === planet && !card.altOf && fitsLantern(lantern, card));
    // before the others: the star is always the last one
    deck.splice(4, 0, ...[...shuffled(fits, extra), ...fits].slice(0, 2).map(({ id }) => id));
  }
  return deck;
}

/** Who has no card of their own for a planet can borrow this one. */
export const LENT: Record<PlanetId, string> = { cindra: "cindra-m2", vitrix: "vitrix-m2", mosshara: "mosshara-m2", nocthra: "nocthra-m2" };
/** Whether someone can bring this card along with that planet. */
export const canBring = (card: unknown, planet: PlanetId): card is string => isCard(card) && !isEnergy(CARDS[card]) && (!CARDS[card].planet || CARDS[card].planet === planet);

/** The place they're at, or null before the first one. */
export const placeOf = (run: Run): Place | null => run.stops[run.stop].steps[run.way.length - 1]?.find(({ lane }) => lane === run.way.at(-1)) ?? null;
/** The lanes they can take next. Empty while something is left to do. */
export function roads(run: Run): number[] {
  if (run.over || run.foe || run.crew.some(({ tasks }) => tasks.length > 0)) { return []; }
  const place = placeOf(run);
  return place ? place.next : run.stops[run.stop].steps[0].map(({ lane }) => lane);
}

// ---------------------------------------------------------------- what's found on the way

const isFar = (run: Run) => run.stop === run.stops.length - 1;
/** Charms nobody of them has yet. When a kind runs out, others take its place. */
function findCharms(run: Run, rarity: CharmRarity, count: number, purpose: string, not: string[] = []): string[] {
  // what's still to be decided about could be taken, too
  const open = run.crew.flatMap(({ tasks }) => tasks.flatMap((task) => (task.kind === "charm" || task.kind === "spirit" ? task.charms : [])));
  const free = (from: CharmRarity) => charmsOf(from).filter((id) => ![...run.charms, ...open, ...not].includes(id));
  const random = chance(run.seed, `charm ${purpose}`);
  const found = shuffled(free(rarity), random);
  if (found.length < count) { found.push(...shuffled((["common", "uncommon"] as const).filter((other) => other !== rarity).flatMap(free), random)); }
  meet(run, "charm", ...found.slice(0, count));
  return found.slice(0, count);
}
const someCharm = (random: () => number): CharmRarity => (random() < 0.35 ? "uncommon" : "common");

/** What a traveller can find: cards of their planets and the café's, but not its plain monsters. */
const pool = (planets: PlanetId[], rarity: Rarity) => Object.values(CARDS)
  .filter((card) => card.rarity === rarity && !isEnergy(card) && (card.planet ? planets.includes(card.planet) : card.rarity !== "common"));
/** `not` are cards they were just shown. With a `theme` the first one fits it, if there's any. */
function findCards(planets: PlanetId[], count: number, rarity: () => Rarity, random: () => number, not: string[] = [], theme: Theme | null = null): string[] {
  const found: string[] = [];
  while (found.length < count) {
    const wanted = rarity();
    const all = pool(planets, wanted).filter(({ id }) => ![...found, ...not].some((other) => baseOf(other) === baseOf(id)));
    const fitting = theme && !found.length ? all.filter(({ id }) => themesOf(id).includes(theme)) : [], cards = fitting.length ? fitting : all;
    // a planet's own cards come twice as often as the café's
    const { id } = one(cards.flatMap((card) => (card.planet ? [card, card] : [card])), random);
    found.push(id);
  }
  return found;
}
function rollRarity(kind: Foe["kind"], random: () => number): Rarity {
  const [rare, uncommon] = ODDS[kind], roll = random();
  return roll < rare ? (random() < SUPER ? "super" : "rare") : roll < rare + uncommon ? "uncommon" : "common";
}
/** The cards a fight brings. From the second one on, the first card fits what they build. */
function rewardCards(run: Run, who: Traveller, kind: Foe["kind"], count: number, random: () => number, not?: string[]): Extract<Task, { kind: "cards" }> {
  const { fight, elite, boss } = run.won, theme = fight + elite + boss > 1 ? leaning(who.deck, run.charms) : null;
  const cards = findCards(who.planets, count, () => rollRarity(kind, random), random, not, theme);
  return { kind: "cards", from: kind, cards, ...(theme && themesOf(cards[0]).includes(theme) ? { fits: theme } : {}) };
}
const rewardSize = (run: Run) => 3 + (run.charms.includes("loupe") ? 1 : 0) - (run.charms.includes("spirit-pack") ? 1 : 0);

/** Who waits after a boss, and what it offers. Never the same one twice in a run, and only what can work here. */
function meetSpirit(run: Run): Extract<Task, { kind: "spirit" }> {
  const random = chance(run.seed, `spirit ${here(run)}`), fresh = Object.values(SPIRITS).filter(({ id }) => !run.met.includes(id));
  const { id, blessings } = one(fresh.length ? fresh : Object.values(SPIRITS), random);
  const fits = blessings.filter((blessing) => !run.charms.includes(blessing)
    && (blessing !== "spirit-glass" || run.most > GLASS + 5)
    // on the highest level bosses have that rule anyway
    && (blessing !== "spirit-quiet" || (run.level < 10 && elitesAhead(run).length > 0)));
  const gifts = shuffled(fits, random).slice(0, BLESSINGS);
  run.met.push(id);
  meet(run, "spirit", id);
  meet(run, "charm", ...gifts);
  return { kind: "spirit", id, charms: [...findCharms(run, "boss", 1, here(run)), ...gifts] };
}
/** The strong enemies of the stop they're at. */
const elitesAhead = (run: Run) => run.stops[run.stop].steps.flat().filter(({ kind }) => kind === "elite");
/** What Glass Lantern takes. */
const GLASS = 10;

export function heal(run: Run, amount: number) { run.light = Math.min(run.most, run.light + amount); }
/** At least 0: on high levels little is left with some charms. */
export const campfireLight = (run: Run) => Math.max(0, CAMPFIRE - (run.level >= 6 ? 3 : 0) + (run.charms.includes("jar") ? 5 : 0) - (run.charms.includes("lamp-magpie") ? 2 : 0) - (run.charms.includes("spirit-rise") ? 4 : 0));

function gainCharm(run: Run, id: string) {
  run.charms.push(id);
  if (id === "lantern") { run.most += 10; run.light += 10; }
  if (id === "spirit-glass") { run.most -= GLASS; run.light = Math.min(run.light, run.most); }
  if (id === "spirit-quiet") { for (const place of elitesAhead(run)) { place.kind = "treasure"; } run.stops[run.stop].ruled = true; }
  // the rest is for each of them, right after what they decide now
  const next = (count: number, what: "remove" | "polish") => { for (const who of run.crew) { who.tasks.splice(1, 0, ...Array.from({ length: count }, () => ({ kind: "deck" as const, what }))); } };
  if (id === "spirit-pack") { next(4, "remove"); }
  if (id === "spirit-bargain") { next(3, "polish"); }
  if (id === "spirit-pearls") { for (const who of run.crew) { gainDust(run, who, 200); } }
}

/** `shown` is what he had before, if he goes to get something else. */
function openTrader(run: Run, who: Traveller, purpose: string, shown?: Extract<Task, { kind: "trader" }>): Extract<Task, { kind: "trader" }> {
  const random = chance(run.seed, `trader ${purpose}`), dearer = (run.level >= 4 ? 1.25 : 1) * (run.charms.includes("spirit-pearls") ? 0.5 : 1);
  const priced = (price: number) => Math.round((price * dearer * (0.9 + random() * 0.2)) / 5) * 5;
  const slots: Rarity[] = ["common", "common", "uncommon", "uncommon", random() < SUPER * 2 ? "super" : "rare"];
  const cards = findCards(who.planets, slots.length, () => slots.shift(), random, shown?.cards.map(({ id }) => id));
  const not = shown?.charms.map(({ id }) => id), charms = [...findCharms(run, "common", 1, purpose, not), ...findCharms(run, "uncommon", 1, purpose, not)];
  return {
    kind: "trader", removed: false, remove: priced(PRICES.remove),
    cards: cards.map((id) => ({ id, price: priced(PRICES.cards[CARDS[id].rarity]), sold: false })),
    charms: [...new Set(charms)].map((id) => ({ id, price: priced(PRICES.charms[CHARMS[id].rarity]), sold: false })),
  };
}

/** Whose turn it is to decide about something all of them share. */
const decider = (run: Run) => run.crew[(run.charms.length + run.way.length) % run.crew.length];

/** What they can dare in the fight that comes: not in the very first one, and not in the last, after which nothing is of use. */
function findDares(run: Run, foe: string): Dared[] {
  if ((run.stop === 0 && run.way.length === 1) || (FOES[foe].kind === "boss" && isFar(run))) { return []; }
  const random = chance(run.seed, `dare ${here(run)}`);
  return [FOR_DUST, FOR_MORE].map((ids) => {
    const id = one(ids, random);
    return DARES[id].rule === "any" ? { id, rule: one(RULES.filter((rule) => !rulesOf(run, FOES[foe]).includes(rule)), random) } : { id };
  });
}
function faceFoe(run: Run, foe: string, dare?: Dared) {
  run.foe = foe;
  delete run.dare;
  delete run.last;
  if (dare) { run.dare = dare; }
  meet(run, "foe", foe);
  meet(run, "charm", ...rulesOf(run));
}
/** What they dared in the fight they're in, or nothing. */
const dareOf = (run: Run): Partial<Dare> => (run.dare ? dareFor(run.dare, run.crew.length) : {});

/** Goes to a place. A fight without dares begins with `dealFight`, everything else is in `tasks`. */
export function travel(run: Run, lane: unknown): string | void {
  if (!roads(run).includes(lane as number)) { return "There's no way there"; }
  run.way.push(lane as number);
  const { kind } = placeOf(run), { planet, boss } = run.stops[run.stop], random = chance(run.seed, `place ${here(run)}`);
  if (kind === "boss" || kind === "fight" || kind === "elite") {
    const all = foesOf(kind, planet), fresh = all.filter(({ id }) => !run.met.includes(id));
    const foe = kind === "boss" ? boss : one(fresh.length ? fresh : all, random).id, dares = findDares(run, foe);
    if (dares.length) { decider(run).tasks.push({ kind: "dare", foe, dares }); } else { faceFoe(run, foe); }
  } else if (kind === "treasure") {
    decider(run).tasks.push({ kind: "charm", charms: findCharms(run, someCharm(random), 2, here(run)) });
  } else if (kind === "encounter") {
    const all = Object.keys(ENCOUNTERS), fresh = all.filter((id) => !run.met.includes(id)), id = one(fresh.length ? fresh : all, random);
    run.met.push(id);
    meet(run, "encounter", id);
    decider(run).tasks.push({ kind: "encounter", id });
  } else {
    run.crew.forEach((who, i) => { who.tasks.push(kind === "campfire" ? { kind } : openTrader(run, who, `${here(run)} ${i}`)); });
  }
}

// ---------------------------------------------------------------- decisions

/** Why a price can't be paid, or null. */
function whyNotEffect(run: Run, who: Traveller, { light = 0, dust = 0, most = 0 }: Effect): string | null {
  if (light < 0 && run.light <= -light) { return "You need that Light"; }
  if (most < 0 && run.most <= 10) { return "Your lantern is too small for that"; }
  return dust < 0 && who.dust < -dust ? "Not enough stardust" : null;
}
/** For the button of a choice: why it can't be taken. */
export const whyNotChoice = (run: Pick<Run, "light" | "most">, dust: number, does: Effect) => whyNotEffect(run as Run, { dust } as Traveller, does);

function apply(run: Run, who: Traveller, does: Effect, random: () => number) {
  const { light = 0, most = 0, dust = 0 } = does;
  run.most += most;
  run.light = Math.min(run.most, run.light + light);
  gainDust(run, who, dust);
  if (does.card) { who.deck.push(...Array<string>(does.times ?? 1).fill(does.card)); }
  who.tasks.splice(1, 0, ...tasksOf(run, who, does, random));
}
/** What an effect leaves to decide. */
function tasksOf(run: Run, who: Traveller, does: Effect, random: () => number, purpose = `gift ${here(run)}`): Task[] {
  return [
    ...(does.cards ? [{ kind: "cards" as const, cards: findCards(who.planets, 3, () => does.cards, random) }] : []),
    ...(does.charm ? [{ kind: "charm" as const, charms: findCharms(run, does.charm, does.of ?? 1, purpose) }] : []),
    ...(does.deck ? [{ kind: "deck" as const, what: does.deck }] : []),
  ];
}

/** What they can have engraved on a card here: the plainest one if it's of use, and two others. Asking again brings the same. */
function engravings(run: Run, card: string): string[] {
  const all = engravingsFor(card), plain = all.filter((id) => id === "polished");
  return [...plain, ...shuffled(all.filter((id) => id !== "polished"), chance(run.seed, `engrave ${here(run)} ${baseOf(card)}`))].slice(0, 3);
}
/** What one of them has engraved is there for both: on the table their monsters are the same side. */
function engrave(run: Run, card: string, engraving: string) {
  const base = baseOf(card);
  for (const who of run.crew) {
    if (engraving === "polished") { who.polished = [...who.polished, base]; } else { who.marks = [...who.marks ?? [], `${base} ${engraving}`]; }
    // the other one was still thinking about the same card
    who.tasks = who.tasks.map((task) => (task.kind === "engrave" && baseOf(task.card) === base ? { kind: "deck", what: "polish" } : task));
  }
}

/** Changes one card of the deck, by its place in it. */
function changeDeck(who: Traveller, what: "remove" | "copy", index: unknown): string | void {
  const card = Number.isInteger(index) ? who.deck[index as number] : undefined;
  if (!card) { return "Pick a card"; }
  if (what === "remove") {
    if (who.deck.length <= LEAST_CARDS) { return `A deck keeps at least ${LEAST_CARDS} cards`; }
    who.deck.splice(index as number, 1);
    if (who.own?.card === card && !who.deck.includes(card)) { who.own = null; }
  } else {
    who.deck.push(card);
  }
}

/** What other cards or goods cost right now. */
export function rerollPrice({ rolls = 0 }: Pick<Traveller, "rolls">, charms: string[]): number {
  const paid = rolls - (charms.includes("lamp-magpie") ? 1 : 0);
  return paid < 0 ? 0 : REROLL.first + REROLL.more * paid;
}
/** Swaps what a fight brought or what a trader has for something else. */
function reroll(run: Run, seat: number, task: Task): string | void {
  const who = run.crew[seat], price = rerollPrice(who, run.charms), purpose = `reroll ${here(run)} ${seat} ${who.rolls ?? 0}`;
  if (task.kind !== "trader" && !(task.kind === "cards" && task.from)) { return "That's all there is"; }
  if (who.dust < price) { return "Not enough stardust"; }
  who.dust -= price;
  who.rolls = (who.rolls ?? 0) + 1;
  if (task.kind === "cards") {
    who.tasks[0] = rewardCards(run, who, task.from, task.cards.length, chance(run.seed, purpose), task.cards);
  } else if (task.kind === "trader") {
    const { cards, charms } = openTrader(run, who, purpose, task);
    Object.assign(task, { cards, charms });
  }
}

/**
 * Decides about the first of a traveller's tasks. `pick` is the place of what they take, or -1 for none of it.
 * At the trader, `data.what` says from which shelf, and he stays until they leave with -1. "reroll" brings other cards or goods.
 */
export function decide(run: Run, seat: number, data: { pick?: unknown; what?: unknown }): string | void {
  const who = run.crew[seat], task = who?.tasks[0], pick = data?.pick;
  if (!task || run.over || run.foe) { return "There's nothing to decide"; }
  if (!Number.isInteger(pick)) { return "Pick one"; }
  const at = pick as number, done = () => { who.tasks.splice(who.tasks.indexOf(task), 1); };
  if (data.what === "reroll") { return reroll(run, seat, task); }
  if (task.kind === "cards") {
    if (at !== -1 && !task.cards[at]) { return "Pick a card, or none"; }
    if (at !== -1) { who.deck.push(task.cards[at]); } else if (task.from) { gainDust(run, who, SKIP_DUST); }
    return done();
  }
  if (task.kind === "dare") {
    if (at !== -1 && !task.dares[at]) { return "Pick a dare, or none"; }
    done();
    return faceFoe(run, task.foe, task.dares[at]);
  }
  if (task.kind === "charm") {
    if (at !== -1 && !task.charms[at]) { return "Pick a charm, or none"; }
    if (at !== -1) { gainCharm(run, task.charms[at]); }
    return done();
  }
  if (task.kind === "spirit") {
    if (!task.charms[at]) { return "Pick one"; }
    gainCharm(run, task.charms[at]);
    return done();
  }
  if (task.kind === "planet") {
    if (at === -1 && who.planets.length >= 2) { return done(); }
    if (!task.planets[at]) { return "Pick a planet"; }
    if (!who.planets.includes(task.planets[at])) { who.planets.push(task.planets[at]); }
    return done();
  }
  if (task.kind === "deck") {
    if (at === -1) { return done(); }
    if (task.what === "polish") {
      const card = who.deck[at];
      if (!card) { return "Pick a card"; }
      if (!canEngrave(who, card)) { return "There's something engraved on it already"; }
      const options = engravings(run, card);
      meet(run, "engraving", ...options);
      who.tasks[0] = { kind: "engrave", card, options };
      return;
    }
    return changeDeck(who, task.what, at) ?? done();
  }
  if (task.kind === "engrave") {
    if (at === -1) { who.tasks[0] = { kind: "deck", what: "polish" }; return; }
    if (!task.options[at]) { return "Pick an engraving"; }
    done();
    return engrave(run, task.card, task.options[at]);
  }
  if (task.kind === "campfire") {
    // two at the fire share its warmth
    if (at === 0) { heal(run, Math.ceil(campfireLight(run) / run.crew.length)); return done(); }
    if (at === 1) { who.tasks[0] = { kind: "deck", what: "polish" }; return; }
    return "Rest, or engrave a card";
  }
  if (task.kind === "encounter") {
    if (task.after !== undefined) { return done(); }
    const choice = ENCOUNTERS[task.id].choices[at];
    if (!choice) { return "Pick one"; }
    const reason = whyNotEffect(run, who, choice.does) ?? (choice.else ? whyNotEffect(run, who, choice.else) : null);
    if (reason) { return reason; }
    const random = chance(run.seed, `choice ${here(run)} ${at}`), works = choice.chance === undefined || random() < choice.chance;
    apply(run, who, works ? choice.does : choice.else, random);
    task.after = works ? choice.after : choice.afterElse;
    return;
  }
  if (at === -1) { return done(); }
  if (data.what === "remove") {
    if (task.removed) { return "Once is enough for tonight"; }
    if (who.dust < task.remove) { return "Not enough stardust"; }
    const reason = changeDeck(who, "remove", at);
    if (reason) { return reason; }
    who.dust -= task.remove;
    task.removed = true;
    return;
  }
  const ware = (data.what === "charms" ? task.charms : task.cards)[at];
  if (!ware || ware.sold) { return "That's gone"; }
  // the other traveller can have found it meanwhile
  if (data.what === "charms" && run.charms.includes(ware.id)) { return "You have that already"; }
  if (who.dust < ware.price) { return "Not enough stardust"; }
  who.dust -= ware.price;
  ware.sold = true;
  if (data.what === "charms") { gainCharm(run, ware.id); } else { who.deck.push(ware.id); }
}

// ---------------------------------------------------------------- fights

/** The points it takes to beat who they fight now, or who waits for them. */
export function goalOf(run: Run, foe = run.foe): number {
  const { kind } = FOES[foe], first = run.stop === 0 && run.way.length === 1;
  const more = (kind === "elite" && run.level >= 1) || (kind === "boss" && run.level >= 5) ? 1 : 0;
  return (first ? GOALS.first : GOALS[kind][run.stop]) + more + (dareOf(run).goal ?? 0) + (run.crew.length < 2 ? 0 : first ? MORE_FOR_TWO.first : MORE_FOR_TWO[kind][run.stop]);
}
/** The rules of who they fight now. */
export function rulesOf(run: Run, foe = FOES[run.foe]): string[] {
  const more = foe.second && ((foe.kind === "elite" && run.level >= 8) || (foe.kind === "boss" && (run.level >= 10 || run.stops[run.stop].ruled)));
  const { rule } = dareOf(run);
  return [...foe.charms, ...(more ? [foe.second] : []), ...(isFar(run) ? ["foe-far"] : []), ...(rule ? [rule] : [])];
}

/** The fight they're in, from its start. Always with the same shuffles, so starting it again brings no better cards. */
export function dealFight(run: Run, nextId = 1): Match {
  const foe = FOES[run.foe], [who, other] = run.crew, random = chance(run.seed, `fight ${here(run)}`), dare = dareOf(run);
  const deck = foe.later && (run.stop > 0 || run.level >= 2) ? [...foe.deck, ...foe.later] : foe.deck;
  const decks = [shuffled(who.deck, random), shuffled(deck, random)];
  // the last card is the top: four are drawn at once, and one each turn
  if (foe.ace) { decks[1].splice(Math.max(0, decks[1].length - 7), 0, foe.ace); }
  const sidePlanets = (own: PlanetId[], energy: string[]) => {
    const all = [...new Set([...own, ...energy.map((id) => CARDS[id].planet).filter(Boolean) as PlanetId[]])];
    return all.length ? all : ["cindra" as PlanetId];
  };
  const energies = [autoEnergy(who.deck, {}), autoEnergy(deck, {})].map((cards) => shuffled(cards, random));
  const planets = [sidePlanets(who.planets, energies[0]), sidePlanets(planetsOf(deck), energies[1])];
  // a deck of nothing but café cards still has planets
  energies.forEach((cards, i) => { if (!cards.length) { energies[i] = Array<string>(12).fill(`${planets[i][0]}-e1`); } });
  const match = createMatch(planets, decks, dare.second ? 1 : 0, energies, [who.own?.look ? { [who.own.card]: [who.own.look] } : {}, {}], nextId);
  const [mine, theirs] = match.sides;
  mine.pile = mine.pile.slice(2);
  if (other) {
    // dealt like the first one, in a match of which only their side is used
    const energy = shuffled(autoEnergy(other.deck, {}), random), theirs = sidePlanets(other.planets, energy);
    const dealt = createMatch([theirs, []], [shuffled(other.deck, random), []], 0, [energy.length ? energy : Array<string>(12).fill(`${theirs[0]}-e1`), []],
      [other.own?.look ? { [other.own.card]: [other.own.look] } : {}, {}], match.nextId);
    match.partner = dealt.sides[0];
    match.partner.pile = match.partner.pile.slice(2);
    match.nextId = dealt.nextId;
  }
  if (run.charms.includes("spirit-palm")) {
    for (const side of match.partner ? [mine, match.partner] : [mine]) {
      for (const { card, look } of side.hand.splice(0, 1)) { side.deck.unshift(card); if (look) { side.looks[card] = [...side.looks[card] ?? [], look]; } }
    }
  }
  theirs.pile = theirs.pile.slice(2 + run.stop + (run.level >= 7 ? 1 : 0) + (dare.energy ?? 0));
  for (let i = 0; i < (dare.cards ?? 0) + (run.charms.includes("spirit-guest") ? 2 : 0) + (run.charms.includes("spirit-pearls") ? 1 : 0) && theirs.deck.length; i++) { theirs.hand.push({ id: match.nextId++, card: theirs.deck.pop(), look: "" }); }
  Object.assign(mine, { goal: goalOf(run), charms: [...run.charms], polished: [...who.polished], marks: [...who.marks ?? []] });
  Object.assign(theirs, { goal: run.light, charms: [...rulesOf(run)] });
  match.dark = DARK - (run.level >= 9 ? 2 : 0) - (dare.dark ?? 0) - (run.charms.includes("spirit-tide") ? 3 : 0);
  return match;
}

/** Coins for the fight that was just won. */
const coinsFor = (run: Run, kind: Foe["kind"]) => NIGHT_COINS[kind][run.stop];

/** A fight that was won, until it's paid. */
export interface Won { coins: number; boss: boolean; /** It was the last one. */ last: boolean; }
/** What a won fight brings in coins and free boosters, and what's first of the day. */
export interface NightReward { coins: number; firstBoss: number; boosters: number; }

/**
 * After a fight that took so many rounds: takes the Light the enemy scored, and gives stardust, rewards and what was dared. Returns what it's worth, or null when it's lost.
 * It's paid with `payNight`, in the same save.
 */
export function endFight(run: Run, won: boolean, scored: number, rounds = 1): Won | null {
  const foe = FOES[run.foe], dare = run.dare && dareFor(run.dare, run.crew.length);
  if (!foe || run.over) { return null; }
  run.light = Math.max(0, run.light - scored);
  if (!won || run.light === 0) {
    run.light = 0;
    run.over = "lost";
    return null;
  }
  const { kind } = foe, coins = coinsFor(run, kind), random = chance(run.seed, `reward ${here(run)}`);
  const clean = scored <= CLEAN.points, kept = !!dare && keptDare(dare, scored, rounds), gift = chance(run.seed, `dared ${here(run)}`), purpose = `dared ${here(run)}`;
  run.foe = "";
  delete run.dare;
  run.last = { clean, ...(dare ? { dare: dare.id, kept } : {}) };
  // it hurts, but it's never what ends a run
  if (dare && !kept) { run.light = Math.max(1, run.light - dare.fine); }
  run.met.push(foe.id);
  run.won[kind]++;
  run.coins += coins;
  if (kept) { run.kept = (run.kept ?? 0) + 1; }
  if ((run.kept ?? 0) >= PAPER_DARES) { opens(run, "lamp-paper"); }
  if (kind === "boss") { opens(run, "lamp-moth"); }
  if (kind === "boss" && isFar(run)) { opens(run, "lamp-hollow"); }
  if (kind === "boss" && isFar(run)) { run.over = "won"; return { coins, boss: true, last: true }; }
  if (run.charms.includes("plaster")) { heal(run, 2); }
  if (run.charms.includes("spirit-sworn")) { run.light = Math.max(1, run.light - 1); }
  const dust = DUST[kind] * (run.charms.includes("purse") ? 1.25 : 1) * (run.charms.includes("spirit-bargain") ? 0.5 : 1);
  for (const who of run.crew) {
    gainDust(run, who, Math.round(dust + random() * 10 - 5) + (clean ? CLEAN.dust : 0) + (kept ? dare.reward.dust ?? 0 : 0));
    who.tasks.push(rewardCards(run, who, kind, rewardSize(run), random));
  }
  if (kind === "elite") { decider(run).tasks.push({ kind: "charm", charms: findCharms(run, someCharm(random), 2, here(run)) }); }
  if (kept) {
    const { charm, of, ...own } = dare.reward;
    // a charm is for both of two, all else for each
    if (charm) { decider(run).tasks.push(...tasksOf(run, decider(run), { charm, of }, gift, purpose)); }
    for (const who of run.crew) { who.tasks.push(...tasksOf(run, who, own, gift)); }
  }
  if (kind === "boss") {
    if (run.stop < 2) { run.crew.forEach((who) => { who.tasks.push({ kind: "planet", planets: shuffled(PLANET_IDS.filter((id) => !who.planets.includes(id)), random) }); }); }
    heal(run, DAYBREAK);
    run.stop++;
    run.way = [];
    // it knows what's ahead, so it comes last
    decider(run).tasks.push(meetSpirit(run));
    for (const who of run.crew) { who.rolls = 0; }
  }
  return { coins, boss: kind === "boss", last: false };
}

/** Puts the lanterns a run has opened into a profile. */
export function keepLanterns({ night }: Pick<Profile, "night">, { opened = [] }: Pick<Run, "opened">) { night.lanterns = [...new Set([...night.lanterns, ...opened])]; }
/** Puts what stays of a run into a profile, once it's over: the lanterns it opened, and all it has shown for the Night book. */
export function keepRun({ night }: Pick<Profile, "night">, run: Run) {
  keepLanterns({ night }, run);
  writeDown(night, run);
}
/** Puts what a fight brought into the profile of who's at this place of the crew. `today` is the date in UTC. */
export function payNight(profile: Pick<Profile, "coins" | "packs" | "night"> & Partial<Pick<Profile, "stats">>, run: Pick<Run, "day" | "level" | "lanterns" | "opened">, { coins, boss, last }: Won, today: string, pair = false, who = 0): NightReward {
  const { night } = profile;
  const firstBoss = boss && night.bonus !== today ? NIGHT_COINS.firstBoss : 0;
  if (firstBoss) { night.bonus = today; }
  profile.coins += coins + firstBoss;
  keepLanterns(profile, run);
  let boosters = boss ? 1 : 0;
  if (last) {
    night.wins++;
    // the lantern of a daily run isn't their own
    const lantern = run.lanterns?.[who] ?? CAFE;
    if (!run.day) { night.dawns = { ...night.dawns, [lantern]: Math.max(night.dawns[lantern] ?? 0, run.level) }; }
    if (pair && profile.stats) { profile.stats.nightPairs++; }
    // each level opens the next one, and gives an extra booster the first time
    if (!run.day && !night.beaten.includes(run.level)) {
      night.beaten.push(run.level);
      night.level = Math.max(night.level, Math.min(LEVELS, run.level + 1));
      boosters++;
    }
  }
  profile.packs += boosters;
  return { coins, firstBoss, boosters };
}

/** The score of a daily run: how far it went, what it beat on the way, and the Light that's left at the end. */
export const scoreOf = (run: Run) => Math.max(0, run.won.fight * 20 + run.won.elite * 40 + run.won.boss * 100 + (run.over === "won" ? 200 + run.light * 5 : 0) - run.restarts * 15);

// ---------------------------------------------------------------- what players see

/** A run as traveller `seat` may see it, or a spectator with -1. Neither the seed nor who waits ahead, but for the bosses. */
export interface RunView extends Omit<Run, "seed" | "crew" | "met" | "version" | "self" | "pairId" | "mates" | "mateNames"> {
  seat: number;
  /** Whose things are shown: their own, and to a spectator those of who has to decide. */
  who: number;
  names: string[];
  /** The lane each of two wants to take, or -1. */
  votes: number[];
  crew: (Omit<Traveller, "tasks"> & { /** How much they still have to decide. */ busy: number })[];
  /** What `who` has to decide now. */
  task: Task | null;
  roads: number[];
  score: number;
}
export function viewOf(run: Run, seat: number, names: string[] = [], votes: number[] = []): RunView {
  const { seed: _seed, crew, met: _met, version: _version, self: _self, pairId: _pairId, mates: _mates, mateNames: _mateNames, ...rest } = run;
  const who = seat === -1 ? Math.max(0, crew.findIndex(({ tasks }) => tasks.length)) : seat;
  return {
    ...rest, seat, who, names, votes, roads: roads(run), score: scoreOf(run), task: crew[who]?.tasks[0] ?? null,
    crew: crew.map(({ tasks, ...who }) => ({ ...who, busy: tasks.length })),
  };
}

/** What someone asks for at the airlock: a new run with their planet and a card of their own, today's daily run, or to go on with one. */
export type NightOrder = { planet: PlanetId; card: string; copy: number; level: number; lantern?: string } | { daily: true } | { goOn: true; daily?: boolean; two?: boolean };
/** A run that waits at the airlock. */
export interface Going {
  level: number;
  stop: number;
  light: number;
  most: number;
  planets: PlanetId[];
  charms: number;
  /** For a run for two that both still have: what the partner is called, and who is waiting at the airlock to go on together. */
  partner?: string;
  waiting?: "self" | "partner";
}
/** One line of the board of a daily run. */
export interface Scored { name: string; score: number; won: boolean; }
/** The best of a day, how the one who asks did, and how many have played it. */
export interface Board { best: Scored[]; own: (Scored & { place: number }) | null; tries: number; }
/** What the airlock shows. */
export interface NightNews { run: Going | null; daily: Going | null; /** One that began for two; can go on together if both still have it, or alone. */ two: Going | null; day: string; planet: PlanetId; /** What the daily run begins with. */ lantern: string; board: Board; }

/** Whether a run saved by some version can still be played: cards, charms and enemies can be taken out of the game. */
export function isRun(data: unknown): data is Run {
  const run = data as Run;
  const fits = (dared: Dared) => dared.id in DARES && (!dared.rule || dared.rule in CHARMS);
  return run?.version === RUN_VERSION && (!run.foe || run.foe in FOES) && (!run.dare || fits(run.dare)) && run.charms.every((id) => id in CHARMS) && (run.lanterns ?? []).every(isLantern) && run.stops.every(({ boss }) => boss in FOES)
    && run.crew.every((who) => who.deck.every(isCard) && (who.marks ?? []).every(isMark) && who.tasks.every((task) => (task.kind !== "encounter" || task.id in ENCOUNTERS)
      && (task.kind !== "spirit" || (task.id in SPIRITS && task.charms.every((id) => id in CHARMS)))
      && (task.kind !== "dare" || (task.foe in FOES && task.dares.every(fits)))
      && (task.kind !== "cards" || (task.cards.every(isCard) && (!task.fits || task.fits in THEMES))) && (task.kind !== "engrave" || (isCard(task.card) && task.options.every((id) => id in ENGRAVINGS))) && (task.kind !== "charm" || task.charms.every((id) => id in CHARMS))
      && (task.kind !== "trader" || (task.cards.every(({ id }) => isCard(id)) && task.charms.every(({ id }) => id in CHARMS)))));
}
