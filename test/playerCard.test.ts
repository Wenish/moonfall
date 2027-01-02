import assert from "assert";
import { randomBytes } from "node:crypto";

import { changeHome, createHome } from "../src/homes.js";
import { loadPlayerCard, loadProfile, playerOf, swapGoods, updateProfile } from "../src/profiles.js";
import { CARDS } from "../src/shared/cards.js";
import { addCopy, freshProfile, payMatch } from "../src/shared/collection.js";
import { readLook, TOP_GRADE } from "../src/shared/grading.js";
import { COFFEE } from "../src/shared/lobby.js";
import { packLook, STARTERS } from "../src/shared/look.js";
import { payNight } from "../src/shared/night.js";
import { PLANET_GROUPS, pickShowcase, summarizePlayerCard, titleOf, type PlayerCard } from "../src/shared/playerCard.js";
import { savePlayer } from "../src/storage.js";
import { colyseus, until } from "./server.js";

describe("player card and community stats", () => {
  it("counts all cards across planets and café, super rares, and Grade 10 slabs", () => {
    const profile = freshProfile();
    addCopy(profile, "cindra-m1", { id: 1, grade: 7, graded: false });
    addCopy(profile, "cindra-m1", { id: 2, grade: TOP_GRADE, graded: true });
    addCopy(profile, "cafe-lotus", { id: 1, grade: 9, graded: true });
    addCopy(profile, "vitrix-e4", { id: 1, grade: TOP_GRADE, graded: true });
    profile.starter = true;
    profile.stats.matches = 12;
    profile.stats.trades = 3;
    profile.stats.coffees = 5;
    profile.stats.boosters = 9;
    profile.night = { level: 4, beaten: [0, 1, 2, 3], wins: 6, bonus: "", lanterns: [], dawns: {}, seen: [], felled: {} };
    profile.stats.nightPairs = 2;

    const card = summarizePlayerCard(profile, { guest: "g1", name: "Mocha", look: packLook(STARTERS[0]), rooms: 1 });
    const allCards = Object.keys(CARDS).length;
    const sumTotals = PLANET_GROUPS.reduce((sum, g) => sum + card.collection.byPlanet[g].total, 0);
    assert.strictEqual(card.collection.total, allCards);
    assert.strictEqual(sumTotals, allCards);
    assert.strictEqual(card.collection.found, 3);
    assert.strictEqual(card.collection.byPlanet.cindra.found, 1);
    assert.strictEqual(card.collection.byPlanet.vitrix.found, 1);
    assert.strictEqual(card.collection.byPlanet.cafe.found, 1);
    assert.strictEqual(card.collection.superRares, 2);
    assert.strictEqual(card.collection.tens, 2);
    assert.deepStrictEqual(card.night, { highest: 3, beaten: 4, wins: 6, pairs: 2 });
    assert.strictEqual(card.matches, 12);
    assert.strictEqual(card.trades, 3);
    assert.strictEqual(card.coffees, 5);
    assert.strictEqual(card.boosters, 9);
    assert.strictEqual(card.title, "Night Partner");
  });

  it("picks the highest-prestige signature card deterministically", () => {
    const empty = freshProfile();
    assert.strictEqual(pickShowcase(empty), null);

    const profile = freshProfile();
    addCopy(profile, "cindra-m1", { id: 1, grade: 8, graded: false });
    assert.strictEqual(pickShowcase(profile)?.card, "cindra-m1");

    // Rare beats common
    addCopy(profile, "cindra-t3", { id: 1, grade: 6, graded: false });
    assert.strictEqual(pickShowcase(profile)?.card, "cindra-t3");

    // Super rare beats ungraded rare
    addCopy(profile, "cafe-lotus", { id: 1, grade: 5, graded: false });
    assert.strictEqual(pickShowcase(profile)?.card, "cafe-lotus");

    // Grade 10 slab beats ungraded super rare
    addCopy(profile, "vitrix-m1", { id: 1, grade: TOP_GRADE, graded: true });
    assert.strictEqual(pickShowcase(profile)?.card, "vitrix-m1");
    const parsed = readLook(pickShowcase(profile)?.look);
    assert.strictEqual(parsed?.graded, true);
    assert.strictEqual(parsed?.grade, TOP_GRADE);

    // Grade 10 super rare beats Grade 10 common
    addCopy(profile, "cafe-lotus", { id: 2, grade: TOP_GRADE, graded: true });
    assert.strictEqual(pickShowcase(profile)?.card, "cafe-lotus");
  });

  it("assigns warm, positive titles across player archetypes", () => {
    const base = {
      collection: { found: 0, total: 277, byPlanet: {} as PlayerCard["collection"]["byPlanet"], superRares: 0, tens: 0 },
      matches: 0, trades: 0, coffees: 0,
      night: { highest: -1, beaten: 0, wins: 0, pairs: 0 },
      starter: false, rooms: 0,
    };
    assert.strictEqual(titleOf(base), "First Visit");
    assert.strictEqual(titleOf({ ...base, starter: true }), "Café Guest");
    assert.strictEqual(titleOf({ ...base, starter: true, rooms: 1 }), "Room Host");
    assert.strictEqual(titleOf({ ...base, starter: true, matches: 10 }), "Table Regular");
    assert.strictEqual(titleOf({ ...base, starter: true, coffees: 10 }), "Espresso Regular");
    assert.strictEqual(titleOf({ ...base, starter: true, trades: 5 }), "Friendly Trader");
    assert.strictEqual(titleOf({ ...base, starter: true, collection: { ...base.collection, found: 160 } }), "Star Collector");
    assert.strictEqual(titleOf({ ...base, starter: true, night: { highest: 0, beaten: 1, wins: 1, pairs: 0 } }), "Night Lantern");
    assert.strictEqual(titleOf({ ...base, starter: true, night: { highest: 0, beaten: 1, wins: 1, pairs: 1 } }), "Night Partner");
    assert.strictEqual(titleOf({ ...base, starter: true, night: { highest: 7, beaten: 8, wins: 8, pairs: 0 } }), "Dawn Bringer");
    assert.strictEqual(titleOf({ ...base, starter: true, collection: { ...base.collection, found: 277 } }), "Complete Binder");
  });

  it("increments matches in payMatch and co-op wins in payNight", () => {
    const profile = freshProfile();
    payMatch(profile, true, false, "2026-12-28");
    payMatch(profile, false, true, "2026-12-28");
    assert.strictEqual(profile.stats.matches, 2);

    // Solo boss win doesn't increment nightPairs
    payNight(profile, { day: "", level: 0 }, { coins: 90, boss: true, last: true }, "2026-12-28", false);
    assert.strictEqual(profile.night.wins, 1);
    assert.strictEqual(profile.stats.nightPairs, 0);

    // Co-op non-final boss doesn't increment nightPairs
    payNight(profile, { day: "", level: 1 }, { coins: 40, boss: true, last: false }, "2026-12-28", true);
    assert.strictEqual(profile.stats.nightPairs, 0);

    // Co-op final boss increments nightPairs
    payNight(profile, { day: "", level: 1 }, { coins: 90, boss: true, last: true }, "2026-12-28", true);
    assert.strictEqual(profile.night.wins, 2);
    assert.strictEqual(profile.stats.nightPairs, 1);
  });

  it("defaults stats for legacy profiles and counts trades atomically", async () => {
    const a = `pc-legacy-${randomBytes(6).toString("hex")}`;
    const b = `pc-trader-${randomBytes(6).toString("hex")}`;
    // Simulate a profile saved before `stats` existed
    await savePlayer(a, { coins: 300, starter: true, cards: { "cindra-m1": 1 }, copies: { "cindra-m1": [{ id: 1, grade: 7, graded: false }] } });
    await savePlayer(b, { coins: 300, starter: true, cards: { "vitrix-m1": 1 }, copies: { "vitrix-m1": [{ id: 1, grade: 8, graded: false }] } });

    const before = await loadProfile(a);
    assert.deepStrictEqual(before.stats, { matches: 0, trades: 0, coffees: 0, nightPairs: 0, boosters: 0, highGrades: 0 });

    const swapped = await swapGoods([
      { player: a, gives: [{ card: "cindra-m1", id: 1 }] },
      { player: b, gives: [{ card: "vitrix-m1", id: 1 }] },
    ]);
    assert.ok(swapped);
    assert.strictEqual((await loadProfile(a)).stats.trades, 1);
    assert.strictEqual((await loadProfile(b)).stats.trades, 1);
  });

  it("filters closed rooms and serves safe player cards over LobbyRoom", async () => {
    const keyA = randomBytes(16).toString("hex");
    const keyB = randomBytes(16).toString("hex");
    const playerA = await playerOf(keyA);
    await updateProfile(playerA, (profile) => {
      profile.coins = 9999;
      profile.starter = true;
      addCopy(profile, "cafe-lotus", { id: 1, grade: 9, graded: true });
      profile.stats.matches = 7;
    });

    // Create a closed room first, verify loadPlayerCard does NOT expose it
    const closedHome = await updateProfile(playerA, async (profile, saving) => {
      const made = await createHome(saving, playerA, profile, "Mocha", { name: "Secret Vault", layout: "studio" });
      assert.ok(typeof made !== "string");
      await changeHome(saving, playerA, made.id, { access: "closed" });
      return made;
    });
    const withoutOpen = await loadPlayerCard(playerA, { guest: "x", name: "Mocha", look: packLook(STARTERS[0]) });
    assert.strictEqual(withoutOpen.openHome, null);
    assert.ok(closedHome.id);

    // Create an open room, verify loadPlayerCard exposes ONLY the open one
    const openHome = await updateProfile(playerA, async (profile, saving) => {
      const made = await createHome(saving, playerA, profile, "Mocha", { name: "Star Lounge", layout: "studio" });
      assert.ok(typeof made !== "string");
      return made;
    });

    const room = await colyseus.createRoom("lobby", {});
    const clientA = await colyseus.connectTo(room, { key: keyA, name: "Mocha" });
    const clientB = await colyseus.connectTo(room, { key: keyB, name: "Latte" });

    // Client A brews a coffee to verify coffee counter increments
    clientA.send("walk", { x: COFFEE.x, z: COFFEE.z });
    await until("clientA reaches coffee machine", () => {
      const g = room.state.guests.get(clientA.sessionId);
      return g && Math.hypot(g.x - COFFEE.x, g.z - COFFEE.z) < 0.7;
    });
    clientA.send("coffee", { drink: "espresso" });
    await until("coffee stat saved", async () => (await loadProfile(playerA)).stats.coffees === 1);

    // Client B clicks Client A -> requests playerCard
    let received: PlayerCard | null = null;
    clientB.onMessage("playerCard", (card: PlayerCard) => { received = card; });
    clientB.send("playerCard", { guest: clientA.sessionId });
    await until("clientB receives playerCard", () => received !== null);

    assert.strictEqual(received.guest, clientA.sessionId);
    assert.strictEqual(received.matches, 7);
    assert.strictEqual(received.coffees, 1);
    assert.strictEqual(received.showcase?.card, "cafe-lotus");
    assert.deepStrictEqual(received.openHome, { id: openHome.id, name: "Star Lounge" });
    // Ensure no private data leaked onto the wire
    const wire = received as unknown as Record<string, unknown>;
    assert.strictEqual(wire.coins, undefined);
    assert.strictEqual(wire.account, undefined);
    assert.strictEqual(wire.player, undefined);
    assert.strictEqual(wire.decks, undefined);

    // Client A clicks themselves -> receives own playerCard
    let ownCard: PlayerCard | null = null;
    clientA.onMessage("playerCard", (card: PlayerCard) => { ownCard = card; });
    clientA.send("playerCard", { guest: clientA.sessionId });
    await until("clientA receives own playerCard", () => ownCard !== null);
    assert.strictEqual(ownCard.guest, clientA.sessionId);
    assert.strictEqual(ownCard.coffees, 1);

    await clientA.leave();
    await clientB.leave();
  });
});
