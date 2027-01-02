import { CARDS, CENTURIES, KEYWORDS, PLANETS, PLANET_IDS, TRIGGERS, keywordTerm, type Ability, type Card, type Keyword, type PlanetId, type Trigger } from "./cards.js";
import { chance, shuffled } from "./chance.js";
import { COPIES, DECK_MIN, freshOrders, isCard, isEnergy, type Orders, type Profile } from "./collection.js";
import type { RecapSide } from "./recap.js";
import type { GameEvent } from "./rules.js";

/**
 * Orders: three small goals at a time, and three new ones as soon as those are done. There's no waiting for anything. Each three are one
 * about the table, one about a kind of card and one about a color, so they lead to other decks.
 */
export interface Order {
  text: (goal: number) => string;
  /** What its text doesn't say. */
  about?: string;
  goal: number;
  /** The most one match or fight adds, so nobody has to stretch one out. */
  most: number;
  group: Group;
  /** Alike ones in a group: the next order is from another family if it can be. */
  family: string;
  /** Its planet, for its color. */
  planet?: PlanetId;
  /** Which cards it's about. Playing them counts, unless `on` says what else has to happen. */
  cards?: (card: Card) => boolean;
  on?: "activate" | "bet" | "bounty";
  /** How many of those cards someone needs for one deck before they get it. */
  own?: number;
  /** What else they need, for those without `cards`. */
  able?: (profile: Owner) => boolean;
}
type Owner = Pick<Profile, "cards">;
export const GROUPS = ["table", "cards", "color"] as const;
export type Group = typeof GROUPS[number];

/** How many cards of that kind fit into a deck of two planets: two copies each, and café cards go with all. */
function inOneDeck({ cards }: Owner, fits: (card: Card) => boolean, planets = 2): number {
  const from: Partial<Record<PlanetId, number>> = {};
  let cafe = 0;
  for (const [id, count] of Object.entries(cards)) {
    if (!isCard(id) || isEnergy(CARDS[id]) || !fits(CARDS[id])) { continue; }
    const { planet } = CARDS[id], usable = Math.min(COPIES, count);
    if (planet) { from[planet] = (from[planet] ?? 0) + usable; } else { cafe += usable; }
  }
  return Object.values(from).sort((a, b) => b - a).slice(0, planets).reduce((sum, count) => sum + count, cafe);
}

const says = (keyword: Keyword) => (card: Card) => `${card.effect} ${card.action?.effect ?? ""}`.includes(`{${keyword}`);
const theme = (cards: Order["cards"], name: string, about: string, goal = 3): Order =>
  ({ text: (n) => `Play ${n} cards with ${name}`, about, goal, most: 2, group: "cards", family: "theme", cards, own: 4 });
const withAbility = (ability: Ability) => theme((card) => card.abilities?.[ability] !== undefined, KEYWORDS[ability].name, keywordTerm(ability).meaning);
const withEffect = (keyword: Keyword, goal: number) => theme(says(keyword), KEYWORDS[keyword].name, keywordTerm(keyword).meaning, goal);
const withTrigger = (trigger: Trigger) => theme((card) => card.trigger === trigger, TRIGGERS[trigger].name, TRIGGERS[trigger].meaning);

/** As much Power as a monster needs for the order about it. */
const GIANT = 10;

/** Its ids are saved with who has them: never rename or remove one. */
const LIST = {
  matches: { text: (n) => `Finish ${n} matches`, goal: 3, most: 1, group: "table", family: "match" },
  win: { text: () => "Win a match", goal: 1, most: 1, group: "table", family: "match" },
  night: { text: (n) => `Win ${n} fights in The Long Night`, goal: 3, most: Infinity, group: "table", family: "night" },
  captures: { text: (n) => `Capture ${n} moons`, goal: 6, most: 4, group: "table", family: "moons" },
  holds: { text: (n) => `Score ${n} by holding moons`, goal: 8, most: 5, group: "table", family: "moons" },
  showdowns: { text: (n) => `Fight in ${n} showdowns`, goal: 6, most: 4, group: "table", family: "fighting" },
  defeats: { text: (n) => `Destroy ${n} enemy monsters`, goal: 8, most: 5, group: "table", family: "fighting" },
  giant: { text: () => `Have a monster with ${GIANT} Power`, about: "On the table, for a moment is enough. Gear, Grow and Boost all count.", goal: 1, most: 1, group: "table", family: "feat" },
  comeback: { text: () => "Win from behind", about: "Win a match in which the other player was ahead at some point.", goal: 1, most: 1, group: "table", family: "feat" },
  different: { text: () => "Play 8 different cards in a match", about: "All in the same match. A second copy of a card doesn't count.", goal: 1, most: 1, group: "table", family: "feat" },
  plain: { text: () => "Win without playing a Trick", about: "Only monsters and Gear, in one match. Your deck can have Tricks, as long as they stay in your hand.", goal: 1, most: 1, group: "table", family: "feat" },
  mono: {
    text: () => "Win with a single planet", about: "Win a match in which all you played was from one planet. Café cards go with every planet.", goal: 1, most: 1, group: "table", family: "feat",
    able: (profile) => inOneDeck(profile, () => true, 1) >= DECK_MIN,
  },
  kinds: {
    text: () => "Play all three kinds in a match", about: "At least one monster, one Trick and one Gear in the same match.", goal: 1, most: 1, group: "table", family: "feat",
    able: (profile) => inOneDeck(profile, (card) => card.type === "gear") >= 3,
  },

  monsters: { text: (n) => `Play ${n} monsters`, goal: 12, most: 7, group: "cards", family: "type", cards: (card) => card.type === "monster", own: 8 },
  tricks: { text: (n) => `Play ${n} Tricks`, goal: 5, most: 4, group: "cards", family: "type", cards: (card) => card.type === "trick", own: 4 },
  gears: { text: (n) => `Play ${n} Gears`, goal: 3, most: 2, group: "cards", family: "type", cards: (card) => card.type === "gear", own: 4 },
  actions: { text: (n) => `Use ${n} Actions`, about: keywordTerm("action").meaning, goal: 3, most: 2, group: "cards", family: "type", on: "activate", cards: (card) => card.action !== undefined, own: 4 },
  quick: { text: (n) => `Play ${n} Showdown Tricks`, about: "Tricks that can also be played in a showdown. On your own turn they count as well.", goal: 4, most: 3, group: "cards", family: "type", cards: (card) => card.type === "trick" && card.showdown === true, own: 5 },

  cheap: { text: (n) => `Play ${n} cards for 2 energy or less`, about: "What's printed on them counts, without the Power they cost.", goal: 8, most: 5, group: "cards", family: "size", cards: (card) => card.cost <= 2, own: 8 },
  heavy: { text: (n) => `Play ${n} cards for 5 energy or more`, about: "What's printed on them counts, without the Power they cost.", goal: 6, most: 4, group: "cards", family: "size", cards: (card) => card.cost >= 5, own: 6 },
  small: { text: (n) => `Play ${n} monsters with up to 3 Power`, about: "What's printed on them counts.", goal: 6, most: 4, group: "cards", family: "size", cards: (card) => card.type === "monster" && card.power <= 3, own: 6 },
  large: { text: (n) => `Play ${n} monsters with 6 Power or more`, about: "What's printed on them counts.", goal: 3, most: 2, group: "cards", family: "size", cards: (card) => card.type === "monster" && card.power >= 6, own: 4 },

  uncommons: { text: (n) => `Play ${n} uncommons`, about: "Cards with a silver line around them.", goal: 5, most: 3, group: "cards", family: "rarity", cards: (card) => card.rarity === "uncommon", own: 6 },
  rares: { text: (n) => `Play ${n} rares`, about: "Super rares count too.", goal: 4, most: 3, group: "cards", family: "rarity", cards: (card) => card.rarity === "rare" || card.rarity === "super", own: 4 },

  stealth: withAbility("stealth"),
  warp: withAbility("warp"),
  resonance: withAbility("resonance"),
  legacy: withAbility("legacy"),
  quickdraw: withAbility("quickdraw"),
  formation: withAbility("formation"),
  weaken: withEffect("weaken", 4),
  surge: withEffect("surge", 4),
  armor: withEffect("armor", 4),
  attackers: withTrigger("attacking"),
  lastWords: withTrigger("destroyed"),
  gambles: { text: (n) => `Gamble ${n} times`, about: "Won or lost. Cards with Gamble let you.", goal: 2, most: 2, group: "cards", family: "theme", on: "bet", cards: says("gamble"), own: 2 },
  bounties: { text: (n) => `Collect ${n} Bounties`, about: "Put a Bounty on enemy monsters and destroy them.", goal: 2, most: 2, group: "cards", family: "theme", on: "bounty", cards: says("bounty"), own: 4 },
  mofus: { text: (n) => `Play ${n} Mofus`, about: "The four small balls of fluff, one for each planet.", goal: 2, most: 2, group: "cards", family: "theme", cards: (card) => card.id.endsWith("-mofu"), own: 2 },

  cafe: { text: (n) => `Play ${n} café cards`, about: "Those without a planet. They go into every deck.", goal: 6, most: 4, group: "color", family: "cafe", cards: (card) => !card.planet, own: 6 },
} satisfies Record<string, Order>;

const plural = { monster: "monsters", trick: "Tricks" };
export const ORDERS: Record<string, Order> = {
  ...LIST,
  // the 1st century is what everyone starts with
  ...Object.fromEntries(CENTURIES.filter(({ id }) => id > 1).map(({ id, name }): [string, Order] => [`century-${id}`, {
    text: (n) => `Play ${n} cards from ${id < 8 ? `the ${name}` : name}`, about: "The sign on a card tells where it's from.", goal: 5, most: 3, group: "cards", family: "century", cards: (card) => card.century === id, own: 6,
  }])),
  ...Object.fromEntries(PLANET_IDS.flatMap((planet): [string, Order][] => {
    const { name } = PLANETS[planet], all = { group: "color", family: planet, planet } as const;
    return [
      [planet, { ...all, text: (n) => `Play ${n} ${name} cards`, goal: 8, most: 5, cards: (card) => card.planet === planet, own: 6 }],
      ...(["monster", "trick"] as const).map((type): [string, Order] => [`${planet}-${type}s`, {
        ...all, text: (n) => `Play ${n} ${name} ${plural[type]}`, goal: type === "monster" ? 5 : 3, most: type === "monster" ? 3 : 2, cards: (card) => card.planet === planet && card.type === type, own: 4,
      }]),
    ];
  })),
};
export type OrderId = string;

export const ORDER_COUNT = GROUPS.length;
/** Coins for each finished order. */
export const ORDER_COINS = 30;
/** Finished orders for a free booster, again and again. */
export const BOOSTER_ORDERS = 9;

const IDS: OrderId[] = Object.keys(ORDERS);
export const isOrder = (id: unknown): id is OrderId => typeof id === "string" && Object.hasOwn(ORDERS, id);
export const orderText = (id: string) => (isOrder(id) ? ORDERS[id].text(ORDERS[id].goal) : "");
export const isDone = ({ id, done }: Orders["list"][number]) => !isOrder(id) || done >= ORDERS[id].goal;

/** Whether someone has the cards for it. They can be in other decks. */
export function canDo(profile: Owner, id: OrderId): boolean {
  const { cards, own = 0, able } = ORDERS[id];
  return (!able || able(profile)) && (!cards || inOneDeck(profile, cards) >= own);
}

/** Another order of that group: not one of `not`, and nothing like `unlike` if there's something else. */
function pick(profile: Owner, group: Group, not: OrderId[], unlike: OrderId[], random: () => number): OrderId | undefined {
  const open = IDS.filter((id) => ORDERS[id].group === group && !not.includes(id) && canDo(profile, id));
  const families = [...new Set(open.map((id) => ORDERS[id].family))], other = families.filter((family) => !unlike.some((id) => ORDERS[id].family === family));
  // first the family, so the large ones don't crowd out the others
  const [family] = shuffled(other.length ? other : families, random);
  return shuffled(open.filter((id) => ORDERS[id].family === family), random)[0];
}

/** Three new ones, after those in `last`. The same for the same cards and number of finished orders. */
function deal(profile: Owner, last: OrderId[], total: number): Orders["list"] {
  return GROUPS.flatMap((group) => {
    const id = pick(profile, group, last, last, chance(total, `orders ${group}`)) ?? pick(profile, group, [], [], chance(total, `orders ${group}`));
    return id ? [{ id, done: 0 }] : [];
  });
}

/** The orders someone has. Who hasn't any or has done them all gets new ones. Doesn't change `profile`. */
export function ordersOf(profile: Pick<Profile, "orders" | "cards">): Orders {
  const orders = { ...profile.orders, list: profile.orders.list.filter(({ id }) => isOrder(id)).map((order) => ({ ...order })) };
  return orders.list.every(isDone) ? { ...orders, list: deal(profile, orders.list.map(({ id }) => id), orders.total), swapped: false } : orders;
}

/** What was saved. Before 2027 orders were for a day, and a booster for a week's worth: what they had done then still counts. */
export function readOrders(saved: Partial<Orders> & { weekDone?: number } = {}): Orders {
  const { list = [], swapped = false, toBooster, total = 0, weekDone = 0 } = saved;
  return toBooster === undefined ? { ...freshOrders(), list, toBooster: weekDone % BOOSTER_ORDERS, total } : { list, swapped, toBooster, total };
}

export type Tally = Record<OrderId, number>;
/** What one player did in a match or a fight so far. */
export interface Count { done: Tally; /** Each card they played, once. */ cards: Set<string>; }
export const freshCount = (): Count => ({ done: {}, cards: new Set() });

const add = (tally: Tally, id: OrderId, by = 1) => { tally[id] = (tally[id] ?? 0) + by; };
/** Adds what one tally has to another. */
export function addTally(to: Tally, from: Tally) { for (const [id, by] of Object.entries(from)) { add(to, id, by); } }

/** Counts what these events are to each player's orders. `whose` tells which of the counts they're for, by seat and by who of two it was. */
export function tally(counts: Count[], events: GameEvent[], whose: (seat: number, crew?: number) => number[] = (seat) => [seat]) {
  const played = IDS.filter((id) => ORDERS[id].cards && !ORDERS[id].on), on = (type: Order["on"]) => IDS.filter((id) => ORDERS[id].on === type);
  for (const event of events) {
    const count = (seat: number, ids: OrderId[], crew?: number) => { for (const one of whose(seat, crew)) { for (const id of ids) { if (counts[one]) { add(counts[one].done, id); } } } };
    if (event.type === "capture") { count(event.seat, ["captures"]); }
    else if (event.type === "hold") { count(event.seat, ["holds"]); }
    else if (event.type === "showdown") { count(0, ["showdowns"]); count(1, ["showdowns"]); }
    else if (event.type === "activate") { count(event.seat, on("activate"), event.crew); }
    else if (event.type === "bet" || event.type === "bounty") { count(event.seat, on(event.type)); }
    else if (event.type === "play" && isCard(event.card)) {
      const card = CARDS[event.card];
      count(event.seat, played.filter((id) => ORDERS[id].cards(card)), event.crew);
      for (const one of whose(event.seat, event.crew)) { counts[one]?.cards.add(card.altOf ?? card.id); }
    }
  }
}

/** What's known at the end of a fight of The Long Night, or of a match. */
export function fightTally({ done }: Count, side?: RecapSide): Tally {
  return { ...done, defeats: side?.defeated ?? 0, giant: (side?.best?.power ?? 0) >= GIANT ? 1 : 0 };
}
/** The same for a match, with what only counts there. `behind` is how far behind they once were. */
export function matchTally(count: Count, won: boolean, side?: RecapSide, behind = 0): Tally {
  const cards = [...count.cards].map((id) => CARDS[id]), types = new Set(cards.map(({ type }) => type)), planets = new Set(cards.map(({ planet }) => planet).filter(Boolean));
  const yes = (is: boolean) => (is ? 1 : 0);
  return {
    ...fightTally(count, side), matches: 1, win: yes(won), comeback: yes(won && behind > 0), different: yes(cards.length >= 8),
    plain: yes(won && !types.has("trick")), mono: yes(won && planets.size === 1), kinds: yes(types.size === 3),
  };
}

/** What a match or some fights did for someone's orders. */
export interface OrdersNews {
  /** The orders that moved on, as they are now. */
  moved: { id: OrderId; done: number; goal: number }[];
  coins: number;
  /** They brought a free booster. */
  booster: boolean;
  /** All three are done, so there are three new ones. */
  fresh: boolean;
}

/** Adds to someone's orders, pays for those that are done now, and brings new ones once all are. Only for who has a starter deck. */
export function fillOrders(profile: Profile, done: Tally): OrdersNews {
  const news: OrdersNews = { moved: [], coins: 0, booster: false, fresh: false };
  if (!profile.starter) { return news; }
  const orders = ordersOf(profile);
  for (const order of orders.list) {
    const { id } = order, { goal, most } = ORDERS[id], by = Math.min(most, done[id] ?? 0);
    if (by <= 0 || order.done >= goal) { continue; }
    order.done = Math.min(goal, order.done + by);
    news.moved.push({ id, done: order.done, goal });
    if (order.done < goal) { continue; }
    news.coins += ORDER_COINS;
    orders.total++;
    orders.toBooster++;
    if (orders.toBooster >= BOOSTER_ORDERS) { orders.toBooster = 0; profile.packs++; news.booster = true; }
  }
  profile.coins += news.coins;
  news.fresh = orders.list.every(isDone);
  profile.orders = orders;
  if (news.fresh) { profile.orders = ordersOf(profile); }
  return news;
}

/** Whether this order can be swapped: one of each three, and always one they no longer have the cards for. */
export const canSwap = (profile: Pick<Profile, "orders" | "cards">, order: Orders["list"][number]) =>
  !isDone(order) && (!profile.orders.swapped || !canDo(profile, order.id));

/** Replaces one unfinished order with another of its group. Returns why not. */
export function swapOrder(profile: Profile, id: unknown): string | void {
  if (!profile.starter) { return "Take your free starter deck first"; }
  const orders = ordersOf(profile), at = orders.list.findIndex((order) => order.id === id), order = orders.list[at];
  if (!order) { return "You don't have that order"; }
  if (isDone(order)) { return "That order is done"; }
  if (!canSwap({ orders, cards: profile.cards }, order)) { return "You swapped one already. Finish these three, and you can swap again"; }
  const next = pick(profile, ORDERS[order.id].group, orders.list.map((other) => other.id), [order.id], chance(orders.total, `swap ${order.id}`));
  if (!next) { return "There's no other order for your cards yet"; }
  if (canDo(profile, order.id)) { orders.swapped = true; }
  orders.list[at] = { id: next, done: 0 };
  profile.orders = orders;
}

/** A short line about it, or "" when nothing moved. */
export function ordersLine(news: OrdersNews | undefined): string {
  if (!news?.moved.length) { return ""; }
  const finished = news.moved.filter(({ done, goal }) => done >= goal).length;
  if (news.booster) { return `Orders: +${news.coins} coins and a free booster`; }
  if (finished) { return `${finished === 1 ? "An order" : `${finished} orders`} done: +${news.coins} coins${news.fresh ? ", 3 new ones" : ""}`; }
  const [best] = [...news.moved].sort((a, b) => b.done / b.goal - a.done / a.goal);
  return `${orderText(best.id)}: ${best.done} of ${best.goal}`;
}
