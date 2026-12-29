import { CARDS } from "./cards.js";
import { freshOrders, type Orders, type Profile } from "./collection.js";
import { chance, shuffled } from "./night.js";
import type { GameEvent } from "./rules.js";

/** Today's orders: three small goals each day (UTC), the same for everyone. All of them can be done with a starter deck. */
export interface Order {
  text: (goal: number) => string;
  goal: number;
  /** The most one match adds, so nobody has to stretch one out. */
  most: number;
}

export const ORDERS = {
  matches: { text: (n) => `Finish ${n} matches`, goal: 3, most: 1 },
  win: { text: () => "Win a match", goal: 1, most: 1 },
  captures: { text: (n) => `Capture ${n} moons`, goal: 6, most: 4 },
  holds: { text: (n) => `Score ${n} by holding moons`, goal: 8, most: 5 },
  monsters: { text: (n) => `Play ${n} monsters`, goal: 12, most: 7 },
  tricks: { text: (n) => `Play ${n} Tricks`, goal: 5, most: 4 },
  showdowns: { text: (n) => `Fight in ${n} showdowns`, goal: 6, most: 4 },
  night: { text: (n) => `Win ${n} fights in The Long Night`, goal: 3, most: Infinity },
} satisfies Record<string, Order>;
export type OrderId = keyof typeof ORDERS;

export const ORDER_COUNT = 3;
/** Coins for each finished order. */
export const ORDER_COINS = 30;
/** Finished orders in one week (UTC) for a free booster. */
export const WEEK_ORDERS = 9;

const IDS = Object.keys(ORDERS) as OrderId[];
export const isOrder = (id: unknown): id is OrderId => typeof id === "string" && Object.hasOwn(ORDERS, id);
export const orderText = (id: string) => (isOrder(id) ? ORDERS[id].text(ORDERS[id].goal) : "");
export const isDone = ({ id, done }: Orders["list"][number]) => !isOrder(id) || done >= ORDERS[id].goal;

/** The day's orders in the order they're handed out: the first `ORDER_COUNT` come at once, the next one when swapping. */
export const rotation = (day: string): OrderId[] => shuffled(IDS, chance(Date.parse(`${day}T00:00:00Z`) / 86_400_000, "orders"));

/** The Monday of the week that day is in. */
export function weekOf(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}

/** The orders of that day as they stand. Doesn't change `profile`. */
export function ordersOf(profile: Pick<Profile, "orders">, today: string): Orders {
  const saved = { ...freshOrders(), ...profile.orders }, week = weekOf(today);
  const same = saved.day === today;
  return {
    ...saved,
    day: today,
    list: same ? saved.list.filter(({ id }) => isOrder(id)).map((order) => ({ ...order })) : rotation(today).slice(0, ORDER_COUNT).map((id) => ({ id, done: 0 })),
    swapped: same && saved.swapped,
    week,
    weekDone: saved.week === week ? saved.weekDone : 0,
  };
}

export type Tally = Partial<Record<OrderId, number>>;

/** What these events add to each side's orders. */
export function tally(tallies: Tally[], events: GameEvent[]) {
  const add = (seat: number, id: OrderId) => { const one = tallies[seat]; if (one) { one[id] = (one[id] ?? 0) + 1; } };
  for (const event of events) {
    if (event.type === "capture") { add(event.seat, "captures"); }
    else if (event.type === "hold") { add(event.seat, "holds"); }
    else if (event.type === "showdown") { add(0, "showdowns"); add(1, "showdowns"); }
    else if (event.type === "play") {
      const type = CARDS[event.card]?.type;
      if (type === "monster") { add(event.seat, "monsters"); } else if (type === "trick") { add(event.seat, "tricks"); }
    }
  }
}

/** What a match or some fights did for today's orders. */
export interface OrdersNews {
  /** The orders that moved on, as they are now. */
  moved: { id: OrderId; done: number; goal: number }[];
  coins: number;
  /** A week's orders brought a free booster. */
  booster: boolean;
}

/** Adds to today's orders and pays for those that are done now. Only for who has a starter deck. */
export function fillOrders(profile: Profile, today: string, done: Tally): OrdersNews {
  const news: OrdersNews = { moved: [], coins: 0, booster: false };
  if (!profile.starter) { return news; }
  const orders = ordersOf(profile, today);
  for (const order of orders.list) {
    const id = order.id as OrderId, { goal, most } = ORDERS[id], by = Math.min(most, done[id] ?? 0);
    if (by <= 0 || order.done >= goal) { continue; }
    order.done = Math.min(goal, order.done + by);
    news.moved.push({ id, done: order.done, goal });
    if (order.done < goal) { continue; }
    news.coins += ORDER_COINS;
    orders.total++;
    orders.weekDone++;
    if (orders.weekDone === WEEK_ORDERS) { profile.packs++; news.booster = true; }
  }
  profile.coins += news.coins;
  profile.orders = orders;
  return news;
}

/** Replaces one unfinished order with another, once a day. Returns why not. */
export function swapOrder(profile: Profile, today: string, id: unknown): string | void {
  if (!profile.starter) { return "Take your free starter deck first"; }
  const orders = ordersOf(profile, today), at = orders.list.findIndex((order) => order.id === id);
  if (at === -1) { return "That order isn't on today's list"; }
  if (orders.swapped) { return "You swapped one today already"; }
  if (isDone(orders.list[at])) { return "That order is done"; }
  const next = rotation(today).find((other) => !orders.list.some((order) => order.id === other));
  if (!next) { return "There are no other orders today"; }
  orders.list[at] = { id: next, done: 0 };
  orders.swapped = true;
  profile.orders = orders;
}

/** A short line about it, or "" when nothing moved. */
export function ordersLine(news: OrdersNews | undefined): string {
  if (!news?.moved.length) { return ""; }
  if (news.booster) { return `Orders: +${news.coins} coins and a free booster`; }
  const finished = news.moved.filter(({ done, goal }) => done >= goal).length;
  if (finished) { return `${finished === 1 ? "An order" : `${finished} orders`} done: +${news.coins} coins`; }
  const [best] = [...news.moved].sort((a, b) => b.done / b.goal - a.done / a.goal);
  return `${orderText(best.id)}: ${best.done} of ${best.goal}`;
}
