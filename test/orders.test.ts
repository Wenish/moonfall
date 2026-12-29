import assert from "assert";
import { openNight, saveNight, startNight, today } from "../src/nights.js";
import { loadProfile, playerOf, updateProfile } from "../src/profiles.js";
import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import { freshProfile, type OwnProfile } from "../src/shared/collection.js";
import { LENT, endFight, roads, travel } from "../src/shared/night.js";
import { ORDERS, ORDER_COINS, ORDER_COUNT, WEEK_ORDERS, fillOrders, ordersLine, ordersOf, rotation, swapOrder, tally, weekOf, type OrderId, type OrdersNews, type Tally } from "../src/shared/orders.js";
import { savePlayer } from "../src/storage.js";
import { colyseus, until } from "./server.js";

const DAY = "2026-12-29";
const guest = () => ({ ...freshProfile(), starter: true });
const everything: Tally = Object.fromEntries(Object.keys(ORDERS).map((id) => [id, 100]));
const finishAll = (profile: ReturnType<typeof guest>, day: string) => { for (let i = 0; i < 5; i++) { fillOrders(profile, day, everything); } };

describe("today's orders", () => {
  it("are three different ones a day, the same for everyone", () => {
    const a = ordersOf(guest(), DAY), b = ordersOf(guest(), DAY);
    assert.deepStrictEqual(a.list, b.list);
    assert.strictEqual(new Set(a.list.map(({ id }) => id)).size, ORDER_COUNT);
    const days = Array.from({ length: 10 }, (_, i) => rotation(`2026-12-${String(i + 1).padStart(2, "0")}`).slice(0, ORDER_COUNT).join());
    assert.ok(new Set(days).size > 1, "other days have others");
  });

  it("count a match's events and cap what one match adds", () => {
    const tallies: Tally[] = [{}, {}];
    tally(tallies, [{ type: "capture", seat: 0, moon: 0 }, { type: "hold", seat: 1, moon: 1 }, { type: "showdown", moon: 0 }, { type: "play", seat: 0, card: "cindra-m1" }]);
    assert.deepStrictEqual(tallies, [{ captures: 1, showdowns: 1, monsters: 1 }, { holds: 1, showdowns: 1 }]);
    const profile = guest();
    profile.orders = { ...ordersOf(profile, DAY), list: [{ id: "captures", done: 0 }] };
    const news = fillOrders(profile, DAY, { captures: 50 });
    assert.deepStrictEqual(news.moved, [{ id: "captures", done: ORDERS.captures.most, goal: ORDERS.captures.goal }]);
    assert.match(ordersLine(news), /4 of 6/);
  });

  it("pay once, start over each day, and give a booster for a week's worth", () => {
    const profile = guest(), { coins, packs } = profile;
    finishAll(profile, "2026-12-28");
    assert.strictEqual(profile.coins, coins + ORDER_COINS * ORDER_COUNT);
    assert.deepStrictEqual(fillOrders(profile, "2026-12-28", everything).moved, []);
    assert.ok(ordersOf(profile, DAY).list.every(({ done }) => done === 0), "a new day");
    finishAll(profile, DAY);
    finishAll(profile, "2026-12-30");
    assert.deepStrictEqual([profile.orders.weekDone, profile.orders.total, profile.packs], [WEEK_ORDERS, WEEK_ORDERS, packs + 1]);
    finishAll(profile, "2026-12-31");
    assert.strictEqual(profile.packs, packs + 1, "one a week");
    assert.strictEqual(weekOf("2027-01-03"), "2026-12-28");
    assert.strictEqual(ordersOf(profile, "2027-01-04").weekDone, 0, "a new week");
    assert.strictEqual(profile.orders.total, WEEK_ORDERS + ORDER_COUNT);
  });

  it("can be swapped once a day, while they aren't done", () => {
    const profile = guest(), [first, second] = ordersOf(profile, DAY).list;
    fillOrders(profile, DAY, { [second.id]: 100 });
    fillOrders(profile, DAY, { [second.id]: 100 });
    fillOrders(profile, DAY, { [second.id]: 100 });
    assert.ok(swapOrder(profile, DAY, second.id), "a done one stays");
    assert.strictEqual(swapOrder(profile, DAY, first.id), undefined);
    const now = ordersOf(profile, DAY).list.map(({ id }) => id);
    assert.ok(!now.includes(first.id) && new Set(now).size === ORDER_COUNT);
    assert.ok(swapOrder(profile, DAY, now[0] as OrderId), "only once");
    assert.strictEqual(swapOrder(profile, "2026-12-30", ordersOf(profile, "2026-12-30").list[0].id), undefined);
  });

  it("wait for a starter deck, and reach older profiles", async () => {
    const fresh = freshProfile();
    assert.deepStrictEqual(fillOrders(fresh, DAY, everything).moved, []);
    const player = `orders-old-${Math.random()}`;
    await savePlayer(player, { starter: true, orders: { total: 4 } });
    const old = await loadProfile(player);
    assert.strictEqual(old.orders.total, 4);
    assert.strictEqual(ordersOf(old, DAY).list.length, ORDER_COUNT);
    assert.deepStrictEqual(old.milestones, { claimed: [], title: "" });
  });
});

describe("today's orders on the server", () => {
  beforeEach(async () => { await colyseus.cleanup(); });

  async function enter() {
    const key = `an orders key for tests ${Math.random()}`, player = await playerOf(key);
    await updateProfile(player, (profile) => { profile.starter = true; });
    const lobby = await colyseus.connectTo(await colyseus.createRoom("lobby", {}) as any, { key }) as any;
    const got = { profile: null as OwnProfile, seat: null as any, denied: [] as string[] };
    lobby.onMessage("profile", (profile: OwnProfile) => { got.profile = profile; });
    lobby.onMessage("seat", (seat: any) => { got.seat = seat; });
    lobby.onMessage("denied", (reason: string) => { got.denied.push(reason); });
    lobby.send("profile");
    await until("the profile arrives", () => got.profile);
    return { lobby, got, player };
  }

  it("move on with a finished match", async () => {
    const { lobby, got, player } = await enter();
    await updateProfile(player, (profile) => { profile.orders = { ...ordersOf(profile, today()), list: [{ id: "matches", done: 2 }] }; });
    lobby.send("sit", { ticket: 1 });
    await until("a seat", () => got.seat);
    const match = await colyseus.sdk.consumeSeatReservation<any>(got.seat.reservation);
    let orders: OrdersNews;
    for (const type of ["hand", "events", "refused", "deck"]) { match.onMessage(type, () => {}); }
    match.onMessage("reward", (answer: any) => { orders = answer.orders; });
    const cafe = colyseus.getRoomById(match.roomId) as unknown as CafeRoom;
    cafe.pace = 0.002;
    match.send("wait", { bot: true });
    await until("the match is on", () => cafe.match);
    (cafe as any).actions[0] = 3;
    await until("the match ends", () => {
      if (cafe.state.phase === "playing" && cafe.match.turn === 0) { match.send("endTurn"); }
      return orders;
    });
    assert.strictEqual(orders.coins, ORDER_COINS);
    assert.strictEqual((await loadProfile(player)).orders.total, 1);
  });

  it("move on with a fight of The Long Night, in the same save", async () => {
    const player = `orders-night-${Math.random()}`;
    await savePlayer(player, { starter: true, orders: { ...ordersOf(guest(), today()), list: [{ id: "night", done: 2 }] } });
    await startNight(player, { planet: "cindra", card: LENT.cindra });
    const { run, step } = await openNight(player, "");
    run.crew[0].tasks = [];
    travel(run, roads(run)[0]);
    const orders: OrdersNews[] = [];
    await saveNight([{ player, step }], "Mochi", run, [endFight(run, true, 0)], orders);
    assert.strictEqual(orders[0].coins, ORDER_COINS);
    assert.strictEqual((await loadProfile(player)).orders.total, 1);
  });

  it("are swapped from the floor", async () => {
    const { lobby, got } = await enter();
    const id = ordersOf(got.profile, today()).list[0].id;
    lobby.send("swapOrder", { id });
    await until("it's swapped", () => got.profile.orders.swapped);
    lobby.send("swapOrder", { id: got.profile.orders.list[0].id });
    await until("a second swap is refused", () => got.denied.length === 1);
  });
});
