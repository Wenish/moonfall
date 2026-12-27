import assert from "assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openLocal } from "../src/localDatabase.js";
import { loadProfile, playerOf, swapGoods, updateProfile, type Trader } from "../src/profiles.js";
import type { LobbyRoom } from "../src/rooms/LobbyRoom.js";
import { addCopy, putDeck, starterDeck, type Profile } from "../src/shared/collection.js";
import { WEAR_LOOKS, lookOf, type Copy } from "../src/shared/grading.js";
import { readPull } from "../src/shared/lobby.js";
import { TRADE_MAX, TRADE_PAUSE_MS, handOver, readOffer, type TradeEnd, type TradeView } from "../src/shared/trading.js";
import { stock } from "../src/shop.js";
import { atomically, db, loadPlayer, savePlayer } from "../src/storage.js";
import { colyseus, until } from "./server.js";

const copy = (id: number, grade = 5, graded = false): Copy => ({ id, grade, graded });
/** Someone who has only these copies. */
async function owner(player: string, cards: Record<string, Copy[]>, change: (profile: Profile) => void = () => {}) {
  await savePlayer(player, {});
  await updateProfile(player, (profile) => {
    profile.starter = true;
    for (const [card, copies] of Object.entries(cards)) { for (const one of copies) { addCopy(profile, card, { ...one }); } }
    change(profile);
  });
}
/** Every copy of these players with how it looks, whoever has it. */
const allOf = async (...players: string[]) => (await Promise.all(players.map(loadProfile))).flatMap((profile) => Object.entries(profile.copies).flatMap(([card, copies]) => copies.map((one) => `${card} ${lookOf(one)}`))).sort();
const healthy = async (player: string) => {
  const { cards, copies } = await loadPlayer<Profile>(player);
  for (const [card, count] of Object.entries(cards)) { assert.strictEqual(copies[card].length, count, card); }
  assert.deepStrictEqual(Object.keys(copies).sort(), Object.keys(cards).sort());
  for (const list of Object.values(copies)) { assert.strictEqual(new Set(list.map(({ id }) => id)).size, list.length, "ids are unique"); }
};

describe("swapping cards", () => {
  it("moves exactly those copies, with their grade and wear", async () => {
    await owner("ana", { "cindra-m1": [copy(1, 9, true), copy(2)] });
    await owner("ben", { "vitrix-m1": [copy(7, 3)], "cindra-m1": [copy(1, 2)] });
    const before = await allOf("ana", "ben");
    const got = await swapGoods([{ player: "ana", gives: [{ card: "cindra-m1", id: 1 }] }, { player: "ben", gives: [{ card: "vitrix-m1", id: 7 }] }]);
    assert.deepStrictEqual(got[0], [{ card: "vitrix-m1", copy: copy(7, 3) }]);
    const [{ copy: moved }] = got[1];
    assert.ok(moved.id !== 1 && moved.id % WEAR_LOOKS === 1 && moved.grade === 9 && moved.graded, "ben had a copy with that id, so it got another one and looks the same");
    assert.deepStrictEqual(await allOf("ana", "ben"), before);
    assert.deepStrictEqual([(await loadProfile("ana")).cards, (await loadProfile("ben")).cards], [{ "cindra-m1": 1, "vitrix-m1": 1 }, { "cindra-m1": 2 }]);
    await healthy("ana");
    await healthy("ben");
  });

  it("changes nothing when a side can't give all of it, or both sides are one player", async () => {
    await owner("ana", { "cindra-m1": [copy(1), copy(2)] }, (profile) => { putDeck(profile, { id: 1, name: "Deck", cards: ["cindra-m1"], energy: [] }); });
    await owner("ben", { "vitrix-m1": [copy(7)] });
    const before = [await loadPlayer("ana"), await loadPlayer("ben")];
    const bens = [{ card: "vitrix-m1", id: 7 }];
    for (const gives of [[{ card: "cindra-m1", id: 3 }], [{ card: "cindra-m1", id: 1 }, { card: "cindra-m1", id: 2 }], [{ card: "cindra-m1", id: 1 }, { card: "cindra-m1", id: 1 }], [{ card: "gone", id: 1 }]]) {
      assert.strictEqual(await swapGoods([{ player: "ana", gives }, { player: "ben", gives: bens }]), null);
    }
    assert.strictEqual(await swapGoods([{ player: "ana", gives: [{ card: "cindra-m1", id: 1 }] }, { player: "ana", gives: [] }]), null);
    assert.deepStrictEqual([await loadPlayer("ana"), await loadPlayer("ben")], before);
  });

  it("moves furniture from one inventory to the other, and nothing when a side doesn't have it", async () => {
    await owner("ana", { "cindra-m1": [copy(1)] }, (profile) => { profile.furniture = { sofa: 2, bed: 1 }; });
    await owner("ben", {}, (profile) => { profile.furniture = { sofa: 1 }; });
    const inventories = async () => [(await loadProfile("ana")).furniture, (await loadProfile("ben")).furniture];
    const card = [{ card: "cindra-m1", id: 1 }];
    for (const [mine, theirs] of [[["bed", "bed"], []], [["sofa"], ["bed"]], [["sofa", "sofa", "sofa"], []]]) {
      assert.strictEqual(await swapGoods([{ player: "ana", gives: card, furniture: mine }, { player: "ben", gives: [], furniture: theirs }]), null);
    }
    assert.deepStrictEqual([await inventories(), (await loadProfile("ana")).cards], [[{ sofa: 2, bed: 1 }, { sofa: 1 }], { "cindra-m1": 1 }]);
    // furniture for a card, and one of a kind both have
    assert.deepStrictEqual(await swapGoods([{ player: "ana", gives: [], furniture: ["bed", "sofa"] }, { player: "ben", gives: [], furniture: ["sofa"] }]), [[], []]);
    assert.deepStrictEqual(await inventories(), [{ sofa: 2 }, { bed: 1, sofa: 1 }]);
    await swapGoods([{ player: "ana", gives: card }, { player: "ben", gives: [], furniture: ["bed"] }]);
    assert.deepStrictEqual([await inventories(), (await loadProfile("ben")).cards], [[{ sofa: 2, bed: 1 }, { sofa: 1 }], { "cindra-m1": 1 }]);
    // of two trades at once with the same bed, one happens
    await owner("cleo", {});
    const bed: Trader = { player: "ana", gives: [], furniture: ["bed"] };
    const both = await Promise.all([swapGoods([bed, { player: "ben", gives: [] }]), swapGoods([{ player: "cleo", gives: [] }, bed])]);
    assert.strictEqual(both.filter(Boolean).length, 1);
    assert.strictEqual((await Promise.all(["ana", "ben", "cleo"].map(loadProfile))).reduce((sum, { furniture }) => sum + (furniture.bed ?? 0), 0), 1);
  });

  it("never adds or loses a card, however often it's done", async () => {
    const cards = ["cindra-m1", "vitrix-m1", "nocthra-m1"], players = ["ana", "ben", "cleo"];
    for (const [p, player] of players.entries()) { await owner(player, Object.fromEntries(cards.map((card, c) => [card, [1, 2, 3, 4].map((id) => copy(id, 1 + ((p * 4 + c + id) % 10), id === 1))]))); }
    const before = await allOf(...players);
    let done = 0;
    for (let i = 0; i < 300; i++) {
      const pair = [players[i % 3], players[(i + 1 + (i % 2)) % 3]];
      const [a, b] = await Promise.all(pair.map(async (player, side) => ({
        player, gives: Object.entries((await loadProfile(player)).copies).flatMap(([card, copies]) => copies.map(({ id }) => ({ card, id }))).filter((_, n) => (n * 7 + i + side) % 5 === 0).slice(0, TRADE_MAX),
      })));
      if (await swapGoods([a, b])) { done++; }
    }
    assert.ok(done > 250);
    assert.deepStrictEqual(await allOf(...players), before);
    await Promise.all(players.map(healthy));
  });

  it("gives no copy an id its owner has already", async () => {
    let i = 0;
    const next = handOver(copy(8), [copy(8), copy(2)], () => [2 / 2 ** 31, 8 / 2 ** 31, 0.5][i++]);
    assert.ok(![8, 2].includes(next.id) && next.id % WEAR_LOOKS === 2);
  });

  it("saves both sides or neither when something fails in the middle", async () => {
    await owner("ana", { "cindra-m1": [copy(1)] });
    await owner("ben", { "vitrix-m1": [copy(7)] });
    const before = [await loadPlayer("ana"), await loadPlayer("ben")];
    await db.$executeRaw`CREATE FUNCTION full_disk() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'disk full'; END $$`;
    await db.$executeRaw`CREATE TRIGGER full_disk BEFORE UPDATE ON players FOR EACH ROW WHEN (NEW.id = 'ben') EXECUTE FUNCTION full_disk()`;
    try {
      await assert.rejects(swapGoods([{ player: "ana", gives: [{ card: "cindra-m1", id: 1 }] }, { player: "ben", gives: [{ card: "vitrix-m1", id: 7 }] }]), /disk full/);
    } finally { await db.$executeRaw`DROP FUNCTION full_disk CASCADE`; }
    assert.deepStrictEqual([await loadPlayer("ana"), await loadPlayer("ben")], before);
    // and the database goes on
    await assert.rejects(atomically(["ana"], async (saving) => { await savePlayer("ana", {}, saving.db); throw new Error("no"); }), /no/);
    assert.deepStrictEqual(await loadPlayer("ana"), before[0]);
  });

  it("does what's asked for at the same time one after the other", async () => {
    await owner("ana", { "cindra-m1": [copy(1)] });
    await owner("ben", { "vitrix-m1": [copy(7)] });
    await owner("cleo", { "nocthra-m1": [copy(3)] });
    const before = await allOf("ana", "ben", "cleo");
    const ana = { player: "ana", gives: [{ card: "cindra-m1", id: 1 }] };
    const swaps = await Promise.all([swapGoods([ana, { player: "ben", gives: [{ card: "vitrix-m1", id: 7 }] }]), swapGoods([{ player: "cleo", gives: [{ card: "nocthra-m1", id: 3 }] }, ana])]);
    assert.strictEqual(swaps.filter(Boolean).length, 1, "a card can only be given away once");
    assert.deepStrictEqual(await allOf("ana", "ben", "cleo"), before);
    const { coins } = await loadProfile("ana");
    await Promise.all(Array.from({ length: 10 }, () => updateProfile("ana", (profile) => { profile.coins++; })));
    assert.strictEqual((await loadProfile("ana")).coins, coins + 10);
  });

  it("keeps every card in one place when the server is killed during a trade", async function () {
    this.timeout(60_000); // starts four databases on the disk
    for (const [when, traded] of [["between", false], ["after", true]] as const) {
      const dir = mkdtempSync(join(tmpdir(), "trade-"));
      try {
        const profile = (cards: string[], ids: number[]) => ({ starter: true, cards: Object.fromEntries(cards.map((card) => [card, ids.length])), copies: Object.fromEntries(cards.map((card) => [card, ids.map((id) => copy(id))])) });
        const fresh = await openLocal(dir);
        await fresh.query("INSERT INTO players VALUES ('ana', $1), ('ben', $2)", [profile(["cindra-m1"], [1]), profile(["vitrix-m1"], [1, 2])]);
        await fresh.close();
        const { signal, status, stdout, stderr } = spawnSync(process.execPath, ["--import", "tsx", "test/crash.ts", when], { env: { ...process.env, STATE_DIRECTORY: dir }, encoding: "utf8" });
        assert.strictEqual(stdout, when, stderr);
        // Windows has no signals: there it's status 1
        assert.deepStrictEqual([signal, status], process.platform === "win32" ? [null, 1] : ["SIGKILL", null], stderr);
        const again = await openLocal(dir);
        const { rows } = await again.query<{ data: Profile }>("SELECT data FROM players ORDER BY id");
        await again.close(); // Windows can't remove the folder while it's open
        assert.deepStrictEqual(rows.map(({ data }) => data.cards), traded ? [{ "vitrix-m1": 2 }, { "cindra-m1": 1 }] : [{ "cindra-m1": 1 }, { "vitrix-m1": 2 }], when);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }
  });

  it("reads only offers that make sense", async () => {
    const one = { card: "cindra-m1", id: 1 };
    assert.deepStrictEqual(readOffer({ cards: [{ ...one, extra: 1 }] }), { cards: [one], furniture: [] }, "older pages name no furniture");
    assert.deepStrictEqual(readOffer({ cards: [one], furniture: ["sofa", "sofa"] }), { cards: [one], furniture: ["sofa", "sofa"] });
    for (const furniture of [null, "sofa", ["throne"], ["constructor"], [1], Array(TRADE_MAX).fill("sofa")]) { assert.strictEqual(readOffer({ cards: [one], furniture }), null); }
    for (const bad of [null, [one], {}]) { assert.strictEqual(readOffer(bad), null); }
    for (const bad of [null, {}, [null], [one, one], [{ card: "nope", id: 1 }], [{ card: "cindra-m1", id: "1" }], Array.from({ length: TRADE_MAX + 1 }, (_, id) => ({ card: "cindra-m1", id }))]) {
      assert.strictEqual(readOffer({ cards: bad }), null);
    }
  });
});

describe("trading in the café", () => {
  beforeEach(async () => { await colyseus.cleanup(); });
  let keys = 0;
  const create = async () => await colyseus.createRoom("lobby", {}) as unknown as LobbyRoom;

  async function enter(room: LobbyRoom, cards: Record<string, Copy[]>, change?: (profile: Profile) => void, key = `trading-test-key-${keys++}-0123456789`) {
    const player = await playerOf(key);
    if (cards) { await owner(player, cards, change); }
    const lobby = await colyseus.connectTo(room as any, { key }) as any;
    const me = { lobby, key, player, id: lobby.sessionId as string, asked: [] as any[], refused: [] as string[], over: 0, views: [] as TradeView[], ends: [] as TradeEnd[], profile: null as Profile };
    lobby.onMessage("tradeAsk", (ask: any) => me.asked.push(ask));
    lobby.onMessage("tradeAskOver", () => { me.over++; });
    lobby.onMessage("tradeRefused", ({ reason }: any) => me.refused.push(reason));
    lobby.onMessage("trade", (view: TradeView) => me.views.push(view));
    lobby.onMessage("tradeEnd", (end: TradeEnd) => me.ends.push(end));
    lobby.onMessage("profile", (profile: Profile) => { me.profile = profile; });
    for (const type of ["denied", "seat", "account"]) { lobby.onMessage(type, () => {}); }
    return me;
  }
  type Guest = Awaited<ReturnType<typeof enter>>;
  const seen = (guest: Guest) => guest.views.at(-1);
  async function start(a: Guest, b: Guest) {
    a.lobby.send("tradeAsk", { guest: b.id });
    await until("b is asked", () => b.asked.length);
    b.lobby.send("tradeAnswer", { guest: a.id, yes: true });
    await until("they trade", () => seen(a) && seen(b));
  }
  async function offer(from: Guest, to: Guest, cards: { card: string; id: number }[]) {
    const { rev } = seen(to);
    from.lobby.send("tradeOffer", { cards });
    await until("both see the offer", () => seen(to).rev > rev && seen(from).rev === seen(to).rev);
  }
  const pause = () => new Promise((resolve) => setTimeout(resolve, TRADE_PAUSE_MS + 50));
  const agree = (guest: Guest, rev = seen(guest).rev) => guest.lobby.send("tradeReady", { rev, ready: true });

  it("swaps cards once both agreed to the same thing", async () => {
    const room = await create();
    const a = await enter(room, { "cindra-m1": [copy(100, 9, true), copy(101)] }), b = await enter(room, { "vitrix-m1": [copy(20, 2)] });
    const before = await allOf(a.player, b.player);
    await start(a, b);
    assert.ok(room.state.guests.get(a.id).trading && room.state.guests.get(b.id).trading);
    await offer(a, b, [{ card: "cindra-m1", id: 100 }]);
    assert.deepStrictEqual(seen(b).theirs, [{ card: "cindra-m1", copy: copy(100 % WEAR_LOOKS, 9, true) }], "how it looks, but not its id");
    agree(a); // too fast
    await until("a hears it doesn't count yet", () => a.views.length === 3);
    assert.deepStrictEqual(seen(a).ready, [false, false]);
    await pause();
    agree(a);
    await until("b sees that a agreed", () => seen(b).ready[1]);
    const old = seen(a).rev;
    await offer(b, a, [{ card: "vitrix-m1", id: 20 }]);
    assert.deepStrictEqual(seen(a).ready, [false, false], "after a change both have to agree again");
    await pause();
    agree(a, old); // to what was there before
    agree(b);
    await until("only b agreed", () => seen(a).ready[1]);
    assert.strictEqual(seen(a).ready[0], false);
    assert.deepStrictEqual(await allOf(a.player, b.player), before);
    agree(a);
    await until("it's done", () => a.ends.length && b.ends.length);
    assert.deepStrictEqual(a.ends[0], { got: [{ card: "vitrix-m1", copy: copy(20, 2) }], gave: [{ card: "cindra-m1", copy: copy(100, 9, true) }], furniture: [[], []] });
    await until("they're told what they have", () => a.profile?.cards["vitrix-m1"] === 1 && b.profile?.cards["cindra-m1"] === 1);
    assert.deepStrictEqual(await allOf(a.player, b.player), before);
    assert.ok(!room.state.guests.get(a.id).trading && !room.state.guests.get(b.id).trading);
    agree(a); // once more changes nothing
    b.lobby.send("tradeOffer", { cards: [{ card: "cindra-m1", id: 100 }] });
    await pause();
    assert.deepStrictEqual(await allOf(a.player, b.player), before);
    await healthy(a.player);
    await healthy(b.player);
  });

  it("swaps furniture for a card, and notices when a piece is gone from the inventory", async () => {
    const room = await create();
    const a = await enter(room, {}, (profile) => { profile.furniture = { sofa: 1, chair: 2 }; }), b = await enter(room, { "vitrix-m1": [copy(9)] });
    await start(a, b);
    a.lobby.send("tradeOffer", { cards: [], furniture: ["sofa", "sofa", "chair"] });
    await until("b sees what there really is", () => seen(b).furniture[1].length === 2 && seen(a).note);
    assert.deepStrictEqual([seen(a).furniture, seen(b).furniture], [[["sofa", "chair"], []], [[], ["sofa", "chair"]]]);
    await offer(b, a, [{ card: "vitrix-m1", id: 9 }]);
    // it was placed in another window
    await updateProfile(a.player, (profile) => { delete profile.furniture.sofa; });
    await pause();
    agree(a);
    await until("a agreed", () => seen(b).ready[1]);
    agree(b);
    await until("the trade goes on without the sofa", () => seen(b).note && seen(b).furniture[1].length === 1);
    assert.deepStrictEqual(seen(b).ready, [false, false]);
    await pause();
    agree(a);
    await until("a agreed again", () => seen(b).ready[1]);
    agree(b);
    await until("it's done", () => a.ends.length && b.ends.length);
    assert.deepStrictEqual([a.ends[0], b.ends[0]].map((end) => "got" in end && end.furniture), [[[], ["chair"]], [["chair"], []]]);
    await until("they're told what they have", () => a.profile?.furniture.chair === 1 && b.profile?.furniture.chair === 1);
    assert.deepStrictEqual([(await loadProfile(a.player)).furniture, (await loadProfile(b.player)).furniture, (await loadProfile(a.player)).cards], [{ chair: 1 }, { chair: 1 }, { "vitrix-m1": 1 }]);
  });

  it("notices when an offered card was sold in the meantime, and keeps what the deck needs", async () => {
    const room = await create();
    const a = await enter(room, { "cindra-m1": [copy(1), copy(2), copy(3)] }, (profile) => { for (const id of [1, 2]) { putDeck(profile, { id, name: "Deck", cards: ["cindra-m1"], energy: [] }); } });
    const b = await enter(room, { "vitrix-m1": [copy(9)] });
    await start(a, b);
    await offer(a, b, [{ card: "cindra-m1", id: 1 }, { card: "cindra-m1", id: 2 }]);
    assert.strictEqual(seen(a).mine.length, 1);
    assert.ok(seen(a).note);
    await pause();
    agree(b);
    await until("b agreed", () => seen(a).ready[1]);
    const inStock = stock.get("cindra-m1/5") ?? 0;
    a.lobby.send("sell", { card: "cindra-m1", ids: [1] });
    await until("it's sold", () => stock.get("cindra-m1/5") === inStock + 1);
    agree(a);
    await until("the trade goes on without it", () => seen(b).theirs.length === 0 && seen(b).note);
    assert.deepStrictEqual([(await loadProfile(a.player)).cards, (await loadProfile(b.player)).cards], [{ "cindra-m1": 2 }, { "vitrix-m1": 1 }]);
  });

  it("changes nothing when someone leaves, sits down or says no", async () => {
    const room = await create();
    const a = await enter(room, { "cindra-m1": [copy(1)] }), b = await enter(room, { "vitrix-m1": [copy(9)] }), c = await enter(room, { "vitrix-m1": [copy(9)] });
    const same = await enter(room, null, undefined, a.key), fresh = await enter(room, {}, (profile) => { profile.starter = false; });
    const before = await allOf(a.player, b.player, c.player);
    a.lobby.send("tradeAsk", { guest: same.id });
    await until("nobody trades with themselves", () => a.refused.length === 1);
    a.lobby.send("tradeAsk", { guest: fresh.id });
    await until("new guests have nothing to trade", () => a.refused.length === 2);
    a.lobby.send("tradeAsk", { guest: c.id });
    await until("c is asked", () => c.asked.length === 1);
    c.lobby.send("tradeAnswer", { guest: a.id, yes: false });
    await until("c said no", () => a.refused.length === 3);
    a.lobby.send("tradeAsk", { guest: c.id });
    await until("c is left alone", () => a.refused.length === 4);
    assert.strictEqual(c.asked.length, 1);
    await start(a, b);
    c.lobby.send("tradeAsk", { guest: a.id });
    await until("a is busy", () => c.refused.length === 1);
    await offer(a, b, [{ card: "cindra-m1", id: 1 }]);
    await pause();
    agree(a);
    await until("a agreed", () => seen(b).ready[1]);
    a.lobby.send("sit", { table: 1, ticket: 1 });
    await until("sitting down ended it", () => b.ends.length === 1 && a.ends.length === 1);
    assert.ok("reason" in b.ends[0]);
    c.lobby.send("tradeAsk", { guest: b.id });
    b.lobby.send("tradeAsk", { guest: c.id }); // asking back is a yes
    await until("b and c trade", () => seen(c) && seen(b).guest === c.id);
    await offer(b, c, [{ card: "vitrix-m1", id: 9 }]);
    await b.lobby.leave();
    await until("c hears that b left", () => c.ends.length === 1);
    assert.deepStrictEqual(await allOf(a.player, b.player, c.player), before);
  });
});

describe("watching boosters", () => {
  beforeEach(async () => { await colyseus.cleanup(); });

  it("shows the others a card once it's turned over, in its condition, and holds up a super rare", async () => {
    const room = await colyseus.createRoom("lobby", {}) as unknown as LobbyRoom;
    room.prizeSeconds = 1;
    const key = "watching-test-key-0123456789";
    const pulls = [{ card: "cindra-m1", copy: copy(7, 4) }, { card: "cafe-sword", copy: copy(9, 10) }];
    await savePlayer(await playerOf(key), { starter: true, deck: starterDeck(["cindra", "vitrix"]), unopened: { id: "one", planet: "cindra", pulls } });
    const [a, b] = [await colyseus.connectTo(room as any, { key }) as any, await colyseus.connectTo(room as any, {}) as any];
    for (const guest of [a, b]) { for (const type of ["profile", "denied"]) { guest.onMessage(type, () => {}); } }
    await until("b sees a", () => b.state.guests?.get(a.sessionId));
    const guest = () => b.state.guests.get(a.sessionId);
    a.send("ripPack"); // it isn't in their hands
    a.send("holdPack", { id: "other" });
    a.send("holdPack", { id: "one" });
    a.send("turnCard", { index: 1 }); // still sealed
    await until("the booster is in their hands", () => guest().pack === "cindra");
    assert.ok(!guest().ripped && guest().pulled.length === 0 && !guest().prize);
    a.send("ripPack");
    for (const index of [-1, 2, "0", null]) { a.send("turnCard", { index }); }
    await until("it's ripped", () => guest().ripped);
    a.send("turnCard", { index: 0 });
    a.send("turnCard", { index: 0 });
    await until("the first card shows", () => guest().pulled.length === 1);
    assert.deepStrictEqual(readPull(guest().pulled[0]), { card: "cindra-m1", copy: copy(7 % WEAR_LOOKS, 4) });
    assert.strictEqual(guest().prize, "");
    a.send("opened", { id: "one" }); // the server hears that before the last one is up
    a.send("turnCard", { index: 1 });
    await until("the super rare is held up", () => guest().prize && guest().pulled.length === 2);
    assert.deepStrictEqual(readPull(guest().prize), { card: "cafe-sword", copy: copy(9 % WEAR_LOOKS, 10) });
    a.send("putPackAway");
    await until("the booster is gone, but not the card", () => guest().pack === "" && guest().pulled.length === 0);
    assert.ok(guest().prize);
    await until("they put it away", () => !guest().prize);
  });
});
