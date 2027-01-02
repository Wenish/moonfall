import assert from "assert";
import { openNight, saveNight, startNight } from "../src/nights.js";
import { loadProfile, playerOf, updateProfile } from "../src/profiles.js";
import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import { CARDS, PLANET_IDS } from "../src/shared/cards.js";
import { freshProfile, starterDeck, type OwnProfile, type Profile } from "../src/shared/collection.js";
import { LENT, endFight, roads, travel } from "../src/shared/night.js";
import {
  BOOSTER_ORDERS, GROUPS, ORDERS, ORDER_COINS, ORDER_COUNT, canDo, canSwap, fightTally, fillOrders, freshCount, matchTally, orderText, ordersLine, ordersOf, readOrders, swapOrder, tally, type OrdersNews, type Tally,
} from "../src/shared/orders.js";
import type { GameEvent } from "../src/shared/rules.js";
import { savePlayer } from "../src/storage.js";
import { colyseus, until } from "./server.js";

const owning = (ids: string[]) => ids.reduce<Record<string, number>>((cards, id) => ({ ...cards, [id]: (cards[id] ?? 0) + 1 }), {});
const pairs = PLANET_IDS.flatMap((a, i) => PLANET_IDS.slice(i + 1).map((b) => [a, b]));
const guest = (planets = pairs[0]): Profile => ({ ...freshProfile(), starter: true, cards: owning(starterDeck(planets)) });
const collector = (): Profile => ({ ...freshProfile(), starter: true, cards: Object.fromEntries(Object.keys(CARDS).map((id) => [id, 2])) });
const everything: Tally = Object.fromEntries(Object.keys(ORDERS).map((id) => [id, 100]));
/** Until all three are done, whatever they are. */
const finishThree = (profile: Profile) => { for (let i = 0; i < 9; i++) { if (fillOrders(profile, everything).fresh) { return; } } assert.fail("three new ones never came"); };
const groupsOf = (profile: Profile) => profile.orders.list.map(({ id }) => ORDERS[id].group);
const side = (defeated: number, power: number) => ({ captures: 0, showdowns: 0, defeated, best: { card: "cindra-m1", look: "", power } });

describe("orders", () => {
  it("are one about the table, one about a kind of card and one about a color, all within reach, and others each time", () => {
    for (const profile of [...pairs.map(guest), collector()]) {
      let last: string[] = [];
      for (let i = 0; i < 40; i++) {
        profile.orders = ordersOf(profile);
        const ids = profile.orders.list.map(({ id }) => id);
        assert.deepStrictEqual(groupsOf(profile), [...GROUPS]);
        assert.ok(ids.every((id) => canDo(profile, id) && !last.includes(id)), ids.join());
        last = ids;
        finishThree(profile);
      }
    }
  });

  it("lead a collector through every one of them, and a starter deck to more with each new card", () => {
    const profile = collector(), seen = new Set<string>();
    for (let i = 0; i < 3000 && seen.size < Object.keys(ORDERS).length; i++) { finishThree(profile); for (const { id } of profile.orders.list) { seen.add(id); } }
    assert.deepStrictEqual(Object.keys(ORDERS).filter((id) => !seen.has(id)), []);
    const starter = guest(["cindra", "mosshara"]);
    for (const id of ["cindra", "mosshara", "monsters", "tricks", "cafe"]) { assert.ok(canDo(starter, id), id); }
    for (const id of ["vitrix", "gears", "kinds", "mono", "rares", "century-9"]) { assert.ok(!canDo(starter, id), id); }
    for (const id of Object.keys(CARDS).filter((id) => CARDS[id].type === "gear" && CARDS[id].planet === "vitrix").slice(0, 2)) { starter.cards[id] = 9; }
    assert.ok(canDo(starter, "gears"), "two copies of two Gears");
    const scattered = { cards: Object.fromEntries(PLANET_IDS.map((planet) => [Object.keys(CARDS).find((id) => CARDS[id].type === "gear" && CARDS[id].planet === planet), 1])) };
    assert.ok(!canDo(scattered, "gears"), "a deck has two planets at most");
  });

  it("all say what to do and can be done by playing", () => {
    const event = (id: string): GameEvent[] => {
      const { on, cards } = ORDERS[id], card = cards && Object.values(CARDS).find((card) => card.type !== "energy" && cards(card))?.id;
      if (on === "activate") { return [{ type: "activate", seat: 0, card, waits: false }]; }
      if (on === "bet") { return [{ type: "bet", id: 1, seat: 0, source: card, call: "", hits: 0, cards: [] }]; }
      if (on === "bounty") { return [{ type: "bounty", seat: 0, monster: 1, card: "cindra-m1", amount: 1 }]; }
      if (card) { return [{ type: "play", seat: 0, card }]; }
      if (id === "captures") { return [{ type: "capture", seat: 0, moon: 0 }]; }
      if (id === "holds") { return [{ type: "hold", seat: 0, moon: 0 }]; }
      return id === "showdowns" ? [{ type: "showdown", moon: 0 }] : [];
    };
    const plays = (...ids: string[]) => ids.map((card): GameEvent => ({ type: "play", seat: 0, card }));
    const gear = Object.values(CARDS).find(({ type }) => type === "gear").id;
    for (const [id, { goal, most }] of Object.entries(ORDERS)) {
      assert.ok(orderText(id) && goal > 0 && most > 0 && goal / most <= 4, id);
      if (id === "night") { continue; } // `saveNight` counts it
      const count = freshCount();
      tally([count], event(id));
      if (id === "different") { tally([count], plays(...starterDeck(["cindra", "vitrix"]).slice(0, 18))); }
      if (id === "mono") { tally([count], plays("cindra-m1", "cafe-m2")); }
      if (id === "kinds") { tally([count], plays("cindra-m1", "cindra-t2", gear)); }
      assert.ok(matchTally(count, true, side(1, 10), 1)[id] > 0, id);
    }
    const mixed = freshCount();
    tally([mixed], plays("cindra-m1", "cindra-m1", "vitrix-m1", "cindra-t2"));
    const won = matchTally(mixed, true, side(0, 3)), lost = matchTally(freshCount(), false, side(0, 3), 4);
    for (const id of ["different", "mono", "plain", "kinds", "giant", "comeback"]) { assert.ok(!won[id] && !lost[id], id); }
    assert.ok(!("win" in fightTally(mixed)) && !("matches" in fightTally(mixed)), "a fight of The Long Night is no match");
  });

  it("count a match's events for who did them, and cap what one match adds", () => {
    const counts = [freshCount(), freshCount(), freshCount()];
    tally(counts, [
      { type: "capture", seat: 0, moon: 0 }, { type: "hold", seat: 1, moon: 1 }, { type: "play", seat: 0, card: "cindra-m1", crew: 1 }, { type: "play", seat: 0, card: "cindra-t2", crew: 0 },
    ], (seat, crew) => (seat ? [1] : crew === undefined ? [0, 2] : [crew ? 2 : 0]));
    assert.deepStrictEqual(counts.map(({ done }) => [done.captures, done.holds, done.cindra, done.monsters, done.tricks]),
      [[1, undefined, 1, undefined, 1], [undefined, 1, undefined, undefined, undefined], [1, undefined, 1, 1, undefined]]);
    const profile = guest();
    profile.orders = { ...ordersOf(profile), list: [{ id: "captures", done: 0 }] };
    const news = fillOrders(profile, { captures: 50 });
    assert.deepStrictEqual([news.moved, news.fresh], [[{ id: "captures", done: ORDERS.captures.most, goal: ORDERS.captures.goal }], false]);
    assert.match(ordersLine(news), /4 of 6/);
  });

  it("pay once, bring three new ones at once, and a booster for every nine", () => {
    const profile = guest(), { coins, packs } = profile;
    profile.orders = { ...ordersOf(profile), list: [{ id: "win", done: 1 }, { id: "tricks", done: 4 }, { id: "cafe", done: 5 }], swapped: true };
    assert.strictEqual(fillOrders(profile, { win: 1, tricks: 1 }).coins, ORDER_COINS, "the first was paid before");
    assert.ok(profile.orders.swapped && profile.orders.list.length === ORDER_COUNT);
    const news = fillOrders(profile, { cafe: 3, captures: 9 });
    assert.ok(news.fresh && news.moved.length === 1);
    assert.match(ordersLine(news), /An order done: \+30 coins, 3 new ones/);
    assert.ok(!profile.orders.swapped && profile.orders.list.every(({ done }) => done === 0), "nothing of that match counts for the new ones");
    assert.deepStrictEqual([profile.coins, profile.orders.total], [coins + 2 * ORDER_COINS, 2]);

    const busy = guest();
    for (let threes = 1; threes <= 6; threes++) {
      finishThree(busy);
      assert.deepStrictEqual([busy.orders.total, busy.orders.toBooster, busy.packs], [threes * 3, threes * 3 % BOOSTER_ORDERS, packs + Math.floor(threes * 3 / BOOSTER_ORDERS)]);
    }
  });

  it("can be swapped once for each three, for something else of the same group", () => {
    for (const planets of pairs) {
      for (let at = 0; at < ORDER_COUNT; at++) {
        const profile = guest(planets);
        profile.orders = ordersOf(profile);
        const before = structuredClone(profile.orders.list), { id } = before[at];
        assert.ok(swapOrder(profile, "toString") && swapOrder(profile, undefined));
        assert.strictEqual(swapOrder(profile, id), undefined, id);
        const after = profile.orders.list;
        assert.ok(after[at].id !== id && ORDERS[after[at].id].group === ORDERS[id].group && canDo(profile, after[at].id));
        assert.deepStrictEqual(after.filter((_, i) => i !== at), before.filter((_, i) => i !== at));
        assert.ok(swapOrder(profile, after[at].id), "only once");
        finishThree(profile);
        assert.strictEqual(swapOrder(profile, profile.orders.list[at].id), undefined, "and again with the next three");
      }
    }
    const profile = guest();
    profile.orders = { ...ordersOf(profile), list: [{ id: "win", done: 1 }, { id: "tricks", done: 0 }, { id: "cafe", done: 0 }] };
    assert.ok(swapOrder(profile, "win"), "a done one stays");
  });

  it("never leave anyone stuck: what their cards can't do any more can always be swapped", () => {
    const profile = guest(["cindra", "vitrix"]);
    profile.orders = { ...profile.orders, list: [{ id: "win", done: 0 }, { id: "gears", done: 1 }, { id: "nocthra", done: 2 }], swapped: true };
    assert.deepStrictEqual(profile.orders.list.map((order) => canSwap(profile, order)), [false, true, true]);
    assert.ok(swapOrder(profile, "win"));
    assert.strictEqual(swapOrder(profile, "gears"), undefined);
    assert.strictEqual(swapOrder(profile, "nocthra"), undefined);
    assert.ok(profile.orders.list.every(({ id }) => canDo(profile, id)));
    profile.orders = { ...profile.orders, list: [{ id: "gears", done: 0 }, { id: "win", done: 0 }], swapped: false };
    swapOrder(profile, "gears");
    assert.strictEqual(swapOrder(profile, "win"), undefined, "that one was free");
  });

  it("wait for a starter deck, and go on from what older profiles had done", async () => {
    const fresh = freshProfile();
    assert.deepStrictEqual(fillOrders(fresh, everything).moved, []);
    assert.ok(swapOrder(fresh, "win"));
    const from = async (orders: unknown) => {
      const player = `orders-old-${Math.random()}`;
      await savePlayer(player, { starter: true, cards: owning(starterDeck(["cindra", "vitrix"])), orders });
      return loadProfile(player);
    };
    const old = await from({ day: "2026-12-29", list: [{ id: "captures", done: 3 }, { id: "win", done: 1 }, { id: "tricks", done: 1 }], swapped: true, week: "2026-12-28", weekDone: 4, total: 12 });
    assert.deepStrictEqual(old.orders, { list: [{ id: "captures", done: 3 }, { id: "win", done: 1 }, { id: "tricks", done: 1 }], swapped: false, toBooster: 4, total: 12 });
    const done = await from({ day: "2026-12-29", list: [{ id: "win", done: 1 }], swapped: false, week: "2026-12-28", weekDone: 11, total: 30 });
    assert.deepStrictEqual([done.orders.toBooster, done.orders.total, done.orders.list.length, done.orders.list.every((order) => order.done === 0)], [2, 30, ORDER_COUNT, true]);
    const bare = await from({ total: 4 });
    assert.deepStrictEqual([bare.orders.total, bare.orders.list.length, bare.milestones], [4, ORDER_COUNT, { claimed: [], title: "" }]);
    assert.deepStrictEqual(readOrders(old.orders), old.orders, "only once");
    assert.deepStrictEqual(readOrders(undefined), freshProfile().orders);
  });
});

describe("orders on the server", () => {
  beforeEach(async () => { await colyseus.cleanup(); });

  async function enter() {
    const key = `an orders key for tests ${Math.random()}`, player = await playerOf(key);
    await updateProfile(player, (profile) => { profile.starter = true; profile.cards = owning(starterDeck(["cindra", "vitrix"])); });
    const lobby = await colyseus.connectTo(await colyseus.createRoom("lobby", {}) as any, { key }) as any;
    const got = { profile: null as OwnProfile, seat: null as any, denied: [] as string[] };
    lobby.onMessage("profile", (profile: OwnProfile) => { got.profile = profile; });
    lobby.onMessage("seat", (seat: any) => { got.seat = seat; });
    lobby.onMessage("denied", (reason: string) => { got.denied.push(reason); });
    lobby.send("profile");
    await until("the profile arrives", () => got.profile);
    return { lobby, got, player };
  }

  it("come with the starter deck", async () => {
    const key = `an orders key for tests ${Math.random()}`, player = await playerOf(key);
    const lobby = await colyseus.connectTo(await colyseus.createRoom("lobby", {}) as any, { key }) as any;
    lobby.onMessage("*", () => {});
    lobby.send("starter", { planets: ["mosshara", "nocthra"] });
    await until("they have both", async () => { const { starter, orders } = await loadProfile(player); return starter && orders.list.length === ORDER_COUNT; });
  });

  it("move on with a finished match", async () => {
    const { lobby, got, player } = await enter();
    await updateProfile(player, (profile) => { profile.orders = { ...profile.orders, list: [{ id: "matches", done: 2 }, { id: "cindra", done: 0 }] }; });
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
    assert.deepStrictEqual([orders.coins, orders.fresh], [ORDER_COINS, false]);
    assert.strictEqual((await loadProfile(player)).orders.total, 1);
  });

  it("move on with a fight of The Long Night, in the same save", async () => {
    const player = `orders-night-${Math.random()}`;
    await savePlayer(player, { starter: true, cards: owning(starterDeck(["cindra", "vitrix"])), orders: { ...guest().orders, list: [{ id: "night", done: 2 }, { id: "gears", done: 0 }, { id: "nocthra", done: 0 }] } });
    await startNight(player, { planet: "cindra", card: LENT.cindra });
    const { run, step } = await openNight(player, "");
    run.crew[0].tasks = [];
    travel(run, roads(run)[0]);
    const orders: OrdersNews[] = [];
    await saveNight([{ player, step }], "Mochi", run, [endFight(run, true, 0)], orders, [{ nocthra: 2 }]);
    assert.deepStrictEqual([orders[0].coins, orders[0].moved.length], [ORDER_COINS, 2]);
    const saved = (await loadProfile(player)).orders;
    assert.deepStrictEqual([saved.total, saved.list[2]], [1, { id: "nocthra", done: 2 }]);
  });

  it("are swapped from the floor", async () => {
    const { lobby, got } = await enter(), [{ id }, { id: second }] = got.profile.orders.list;
    lobby.send("swapOrder", { id });
    await until("it's swapped", () => got.profile.orders.swapped && got.profile.orders.list[0].id !== id);
    lobby.send("swapOrder", { id: second });
    await until("a second swap is refused", () => got.denied.length === 1);
  });
});
