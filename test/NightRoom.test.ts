import assert from "assert";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openLocal } from "../src/localDatabase.js";
import { GoesOnElsewhere, boardOf, giveUp, loadNight, loadPair, openNight, dailyStart, reopenPair, saveNight, startNight, startPair, today } from "../src/nights.js";
import { loadProfile, playerOf, updateProfile } from "../src/profiles.js";
import type { NightRoom } from "../src/rooms/NightRoom.js";
import { PLANET_IDS } from "../src/shared/cards.js";
import { addCopy, type Profile } from "../src/shared/collection.js";
import { FOES } from "../src/shared/foes.js";
import { LENT, PAIR, START_LIGHT, createRun, endFight, roads, travel, type NightNews, type Run, type RunView, type Task } from "../src/shared/night.js";
import { activeSeat } from "../src/shared/rules.js";
import { db, savePlayer } from "../src/storage.js";
import { colyseus, until } from "./server.js";

const BEGIN = { planet: "cindra", card: LENT.cindra };

describe("runs of The Long Night, saved", () => {
  let players = 0;
  async function traveller(data: Partial<Profile> = {}) {
    const player = `night-${players++}`;
    await savePlayer(player, data);
    return player;
  }

  it("begin with a card of one's own or a borrowed one, on a level that's open", async () => {
    const player = await traveller();
    await updateProfile(player, (profile) => { addCopy(profile, "cindra-m2", { id: 5, grade: 7, graded: true }); addCopy(profile, "vitrix-m2", { id: 6, grade: 9, graded: false }); });
    for (const data of [
      {}, { planet: "pluto" }, { planet: "cindra" }, { planet: "cindra", card: "vitrix-m2", copy: 6 }, { planet: "cindra", card: "cindra-m2", copy: 9 },
      { planet: "cindra", card: "cindra-m6", copy: 1 }, { ...BEGIN, copy: 5, level: 1 }, { ...BEGIN, copy: 5, level: -1 }, { ...BEGIN, copy: 5, level: 0.5 }, { ...BEGIN, copy: 5, level: "0" },
      { ...BEGIN, copy: 5, lantern: "lamp-moth" }, { ...BEGIN, copy: 5, lantern: "crown" }, { ...BEGIN, copy: 5, lantern: 3 },
    ]) { assert.ok((await startNight(player, data)).reason, JSON.stringify(data)); }
    assert.strictEqual(await loadNight(player, ""), null);
    assert.ok(!(await loadProfile(player)).guide.done.includes("night"));
    assert.deepStrictEqual(await startNight(player, { ...BEGIN, copy: 5 }), { day: "" });
    assert.ok((await loadProfile(player)).guide.done.includes("night"), "one of the first steps is done");
    assert.deepStrictEqual((await loadNight(player, "")).crew[0].own, { card: "cindra-m2", look: "7g/5" });
    assert.strictEqual((await loadProfile(player)).copies["cindra-m2"].length, 1, "it stays theirs");
    assert.ok((await startNight(player, BEGIN)).reason, "one run at a time");
    assert.ok((await startNight(await traveller(), { planet: "nocthra", card: LENT.nocthra })).day === "", "who has no cards borrows one");
  });

  it("carry a lantern, and keep what they opened: also when they're lost or given up, and for two", async () => {
    const lamps = async (player: string) => (await loadProfile(player)).night.lanterns;
    // someone from before there were lanterns has earned some already
    const veteran = await traveller({ night: { level: 3, beaten: [0, 2], wins: 2, bonus: "2026-01-01" } as Profile["night"] });
    const { night } = await loadProfile(veteran);
    assert.deepStrictEqual([night.lanterns, night.dawns, night.level], [["lamp-moth", "lamp-hollow"], { "lamp-cafe": 2 }, 3]);
    assert.deepStrictEqual(await startNight(veteran, { ...BEGIN, lantern: "lamp-moth" }), { day: "" });
    const { run, step } = await openNight(veteran, "");
    assert.deepStrictEqual([run.lanterns, run.charms, run.most], [["lamp-moth"], ["lamp-moth"], START_LIGHT - 4]);
    Object.assign(run, { over: "lost", opened: ["lamp-magpie"] });
    await saveNight([{ player: veteran, step }], "Mochi", run, []);
    assert.deepStrictEqual(await lamps(veteran), ["lamp-moth", "lamp-hollow", "lamp-magpie"], "no fight was won, and it still counts");
    const book = (await loadProfile(veteran)).night;
    assert.ok(book.seen.includes("lantern:lamp-moth") && book.seen.some((entry) => entry.startsWith("charm:")));

    const quitter = await traveller();
    await startNight(quitter, { ...BEGIN, lantern: "lamp-tinker" });
    const open = await openNight(quitter, "");
    open.run.opened = ["lamp-paper"];
    open.run.met = ["nest"];
    await saveNight([{ player: quitter, step: open.step }], "Mochi", open.run, []);
    assert.deepStrictEqual(await lamps(quitter), [], "not before it's over");
    assert.ok(await giveUp(quitter, "", "Mochi"));
    assert.deepStrictEqual([await lamps(quitter), (await loadProfile(quitter)).night.felled], [["lamp-paper"], { nest: 1 }]);

    const { savers, run: both } = await startPair([veteran, quitter], [{ ...BEGIN, lantern: "lamp-hollow" }, { ...BEGIN, lantern: "lamp-paper" }]);
    assert.deepStrictEqual([both.lanterns, both.charms], [["lamp-hollow", "lamp-paper"], ["lamp-hollow", "lamp-paper"]]);
    Object.assign(both, { foe: "deathskull", stop: 2, way: [0] });
    both.crew.forEach((who) => { who.tasks = []; });
    await saveNight(savers, "Mochi", both, [endFight(both, true, 0)]);
    const dawns = async (player: string) => (await loadProfile(player)).night.dawns;
    assert.deepStrictEqual([await dawns(veteran), await dawns(quitter)], [{ "lamp-cafe": 2, "lamp-hollow": 0 }, { "lamp-paper": 0 }], "each with their own");
    assert.ok((await startPair([veteran, await traveller()], [BEGIN, { ...BEGIN, lantern: "lamp-hollow" }])).reason);
  });

  it("can only go on in the room that opened them last, and pay every fight once", async () => {
    const player = await traveller({ coins: 0 });
    await startNight(player, BEGIN);
    const first = await openNight(player, ""), second = await openNight(player, "");
    for (const { run } of [first, second]) { run.crew[0].tasks = []; travel(run, roads(run)[0]); }
    await assert.rejects(saveNight([{ player, step: first.step }], "Mochi", first.run, [endFight(first.run, true, 0)]), GoesOnElsewhere);
    assert.strictEqual((await loadProfile(player)).coins, 0);
    const won = endFight(second.run, true, 0);
    assert.deepStrictEqual(await saveNight([{ player, step: second.step }], "Mochi", second.run, [won]), [[{ coins: 15, firstBoss: 0, boosters: 0 }]]);
    await assert.rejects(saveNight([{ player, step: second.step }], "Mochi", second.run, [won]), GoesOnElsewhere, "the same save twice");
    assert.strictEqual((await loadProfile(player)).coins, 15);
  });

  it("are the same for everyone on a day, and the first try counts for the board", async () => {
    const day = today(), [ana, ben, cleo] = [await traveller(), await traveller(), await traveller()];
    const runs: { run: Run; step: number }[] = [];
    for (const player of [ana, ben]) { assert.deepStrictEqual(await startNight(player, { daily: true }), { day }); runs.push(await openNight(player, day)); }
    assert.deepStrictEqual(runs[0].run, runs[1].run);
    assert.deepStrictEqual({ planet: runs[0].run.crew[0].planets[0], lantern: runs[0].run.lanterns[0] }, await dailyStart());
    assert.strictEqual(runs[0].run.crew[0].own, null, "nobody brings anything along");
    const end = async (player: string, fights: number, { run, step } = runs[0]) => {
      run.won.fight = fights;
      run.over = "lost";
      await saveNight([{ player, step: step }], player === ana ? "Ana" : "Ben", run, []);
    };
    await end(ana, 2, runs[0]);
    await end(ben, 5, runs[1]);
    assert.deepStrictEqual(await boardOf(day, ana), { best: [{ name: "Ben", score: 100, won: false }, { name: "Ana", score: 40, won: false }], own: { name: "Ana", score: 40, won: false, place: 2 }, tries: 2 });
    assert.deepStrictEqual(await startNight(ana, { daily: true }), { day }, "for fun");
    await end(ana, 9, await openNight(ana, day));
    assert.strictEqual((await boardOf(day, ana)).own.score, 40);
    await startNight(cleo, { daily: true });
    assert.ok(await giveUp(cleo, day, "Cleo"));
    assert.deepStrictEqual((await boardOf(day, cleo)).own, { name: "Cleo", score: 0, won: false, place: 3 }, "giving up is a try, too");
    assert.ok(!await giveUp(cleo, day, "Cleo"));
    assert.ok(!JSON.stringify(await boardOf(day, ana)).includes("night-"), "no player ids");
  });

  it("start over when a saved run can't be read anymore", async () => {
    const player = await traveller();
    await db.night.create({ data: { player, run: { version: 0 } } });
    assert.strictEqual(await loadNight(player, ""), null);
    assert.strictEqual(await openNight(player, ""), null);
    assert.deepStrictEqual(await startNight(player, BEGIN), { day: "" });
  });

  it("can reopen a saved run for two together until one of them goes on alone, and still read older pair runs solo", async () => {
    const [ana, ben] = [await traveller(), await traveller()];
    const started = await startPair([ana, ben], [BEGIN, { planet: "vitrix", card: LENT.vitrix }], ["Ana", "Ben"]);
    assert.ok(started.run?.pairId);
    for (const each of [ana, ben]) { assert.ok((await loadProfile(each)).guide.done.includes("night"), "both have done that first step"); }
    const aPair = await loadPair(ana), bPair = await loadPair(ben);
    assert.deepStrictEqual(aPair?.together, { pairId: started.run.pairId, mates: [ana, ben], partner: ben, partnerName: "Ben" });
    assert.deepStrictEqual(bPair?.together, { pairId: started.run.pairId, mates: [ana, ben], partner: ana, partnerName: "Ana" });
    assert.deepStrictEqual([aPair.run.crew[aPair.run.self].planets, bPair.run.crew[bPair.run.self].planets], [["cindra"], ["vitrix"]]);

    const reopened = await reopenPair([ana, ben], started.run.pairId, ["Ana2", "Ben2"]);
    assert.ok(reopened && reopened.savers.length === 2);
    assert.deepStrictEqual([reopened.run.crew[0].planets, reopened.run.crew[1].planets, reopened.run.mateNames], [["cindra"], ["vitrix"], ["Ana2", "Ben2"]]);
    assert.strictEqual(reopened.run.self, undefined);
    // old savers can't save anymore
    await assert.rejects(saveNight(started.savers, "Ana", started.run, []), GoesOnElsewhere);

    // once one opens it alone, it can no longer be continued together
    const solo = await openNight(ana, PAIR);
    assert.strictEqual(solo?.run.crew.length, 1);
    assert.strictEqual((await loadPair(ana))?.together, null);
    assert.strictEqual((await loadPair(ben))?.together, null);
    assert.strictEqual(await reopenPair([ana, ben], started.run.pairId, ["Ana2", "Ben2"]), null);

    // legacy saved pair run without pairId/mates falls back to solo cleanly
    const legacy = await traveller(), old = createRun({ seed: 7, crew: [{ planet: "cindra" }, { planet: "mosshara" }] });
    await db.night.create({ data: { player: legacy, day: PAIR, run: { ...old, self: 1 } as any } });
    const loaded = await loadPair(legacy);
    assert.strictEqual(loaded?.together, null);
    assert.deepStrictEqual(loaded?.run.crew.map(({ planets }) => planets), [["mosshara"]]);
  });

  it("neither lose nor double a coin when the server is killed while a won fight is saved", async () => {
    await Promise.all((["between", "after"] as const).map(async (when) => {
      const dir = mkdtempSync(join(tmpdir(), "night-"));
      try {
        const run = createRun({ seed: 1, crew: [{ planet: "cindra" }] });
        run.crew[0].tasks = [];
        travel(run, roads(run)[0]);
        const fresh = await openLocal(dir);
        await fresh.query("INSERT INTO players VALUES ('ana', $1)", [{ coins: 5 }]);
        await fresh.query("INSERT INTO nights (player, run) VALUES ('ana', $1)", [run]);
        await fresh.close();
        const child = spawn(process.execPath, ["--import", "tsx", "test/crashNight.ts", when], { env: { ...process.env, STATE_DIRECTORY: dir } });
        let out = "", err = "";
        child.stdout.on("data", (data) => { out += data; });
        child.stderr.on("data", (data) => { err += data; });
        await new Promise((resolve) => child.on("close", resolve));
        assert.strictEqual(out, when, err);
        const again = await openLocal(dir);
        const { rows: [{ data, run: saved }] } = await again.query<{ data: Profile; run: Run }>("SELECT data, run FROM players, nights");
        await again.close();
        assert.deepStrictEqual([data.coins, saved.foe === "", saved.light], when === "after" ? [20, true, START_LIGHT - 2] : [5, false, START_LIGHT], when);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }));
  }).timeout(60_000);
});

describe("NightRoom", () => {
  beforeEach(async () => { await colyseus.cleanup(); });

  /** Someone on the floor, with what they were told last. */
  async function enter(key: string) {
    const lobby = await colyseus.sdk.joinOrCreate("lobby", { key }) as any, told: Record<string, any> = {};
    for (const type of ["profile", "seat", "nightSeat", "nightPartner", "refused", "denied", "night"]) { lobby.onMessage(type, (data: any) => { told[type] = data; }); }
    lobby.onMessage("*", () => {});
    return { lobby, told };
  }
  /** Goes through the airlock. */
  async function go(lobby: any, told: Record<string, any>, data: object, how = "nightGo") {
    delete told.seat;
    lobby.send(how, { ticket: 1, ...data });
    await until("a seat is given", () => told.seat);
    return sit(told.seat.reservation);
  }
  async function sit(reservation: any) {
    const joined = await colyseus.sdk.consumeSeatReservation<any>(reservation);
    const got: { run?: RunView; paid: any[]; refused: string[]; hand?: any; all: string[]; parted?: string } = { paid: [], refused: [], all: [] };
    joined.onMessage("parted", (name: any) => { got.parted = name; });
    joined.onMessage("run", (run: any) => { got.run = run; got.all.push(JSON.stringify(run)); });
    joined.onMessage("paid", (paid: any) => { got.paid.push(paid); });
    joined.onMessage("refused", (reason: any) => { got.refused.push(reason); });
    joined.onMessage("hand", (hand: any) => { got.hand = hand; });
    joined.onMessage("*", () => {});
    joined.send("ready");
    await until("the run shows", () => got.run);
    const room = colyseus.getRoomById(joined.roomId) as unknown as NightRoom;
    room.pace = 0.02;
    return { joined, got, room };
  }
  /** Two who found each other at the airlock. */
  async function together(name: string) {
    const ana = await enter(`${name}-who-looks-for-company`), ben = await enter(`${name}-who-comes-along`);
    ana.lobby.send("nightSeek", BEGIN);
    await until("the café knows", () => ben.lobby.state.seekers?.size === 1);
    const one = go(ben.lobby, ben.told, { partner: ana.lobby.sessionId, planet: "vitrix", card: LENT.vitrix }, "nightJoin");
    await until("both get a seat", () => ana.told.nightSeat);
    return { ana: { ...ana, ...await sit(ana.told.nightSeat.reservation) }, ben: { ...ben, ...await one } };
  }

  /** Goes into the first fight and lays it out: an attacker in the dock, an enemy on the left moon, and only these cards in each hand. */
  async function ambush(room: NightRoom, all: { joined: any; got: { run?: RunView; hand?: any } }[], ...hands: string[][]) {
    all[0].joined.send("decide", { pick: 0 });
    await until("there are ways", () => all.every(({ got }) => got.run.roads.length));
    for (const { joined, got } of all) { joined.send("travel", { lane: got.run.roads[0] }); }
    await until("the fight begins", () => room.state.phase === "playing" && all.every(({ got }) => got.hand?.cards.length));
    const { match } = room, [attacker, defender] = [match.nextId++, match.nextId++];
    const plain = { bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "" };
    match.monsters = [{ ...plain, id: attacker, owner: 0, card: "cindra-m4", zone: -1, order: attacker }, { ...plain, id: defender, owner: 1, card: "mosshara-m4", zone: 0, order: defender }];
    match.gears = [];
    [match.sides[0], match.partner].forEach((side, i) => {
      if (side) { Object.assign(side, { energy: 10, charms: [], deck: [], hand: hands[i].map((card) => ({ id: match.nextId++, card, look: "" })) }); }
    });
    Object.assign(match.sides[1], { energy: 0, charms: [], hand: [] });
    const attack = () => all[0].joined.send("act", { type: "move", monster: attacker, to: 0 });
    return { match, attacker, attack, fought: () => match.monsters.find((m) => m.id === attacker)?.used !== 0 && !match.showdown && room.state.phase === "playing" };
  }

  /** Makes the fight end with this turn: the player takes a moon for the last point, or the dark takes the last Light. */
  async function finish(room: NightRoom, joined: any, win = true) {
    await until("it's the player's move", () => room.state.phase === "playing" && activeSeat(room.match) === 0);
    const { match } = room;
    if (win) {
      match.sides[0].score = match.sides[0].goal - 1;
      match.monsters = [];
      Object.assign(match.moons[0], { holder: -1, heldAtStart: -1 });
      match.monsters.push({ id: match.nextId++, owner: 0, card: "cafe-m6", zone: 0, order: 0, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "" } as any);
    } else {
      match.dark = 1;
      match.round = 20;
      match.sides[1].score = match.sides[1].goal - 1;
    }
    joined.send("endTurn");
  }

  it("leads from the airlock over the map into a fight and back, saves every step, and pays when it's won", async () => {
    const key = "a-traveller-who-takes-the-airlock", { lobby, told } = await enter(key), player = await playerOf(key);
    lobby.send("nightGo", { ticket: 1, planet: "cindra", card: "cindra-m6" });
    await until("it's refused", () => told.refused);
    assert.ok(!lobby.state.guests.get(lobby.sessionId).away);
    const { joined, got, room } = await go(lobby, told, BEGIN);
    await until("everyone sees where the guest is", () => lobby.state.guests.get(lobby.sessionId).away);
    assert.ok(joined.state.night && joined.state.phase === "travelling");
    assert.strictEqual(got.run.task.kind, "charm");

    joined.send("travel", { lane: 0 });
    await until("the charm comes first", () => got.refused.length === 1);
    joined.send("decide", { pick: 7 });
    joined.send("decide", { pick: "0" });
    joined.send("decide");
    await until("that's no charm", () => got.refused.length === 4);
    joined.send("decide", { pick: 0 });
    await until("they have the charm", () => got.run.charms.length === 1);
    const [lane] = got.run.roads;
    joined.send("travel", { lane });
    await until("the fight begins", () => joined.state.phase === "playing" && got.run.foe);
    assert.strictEqual(joined.state.sides[1].name, FOES[got.run.foe].name);
    assert.deepStrictEqual([joined.state.sides[0].goal, joined.state.sides[1].goal, joined.state.turn], [3, START_LIGHT, 0]);
    assert.strictEqual((await loadNight(player, "")).foe, got.run.foe, "it's saved that they're in it");
    joined.send("decide", { pick: 0 });
    joined.send("travel", { lane });

    const { seconds } = joined.state;
    await finish(room, joined);
    await until("the coins are there", () => got.paid.length === 1);
    assert.deepStrictEqual(got.paid[0].rewards, [{ coins: 15, firstBoss: 0, boosters: 0 }]);
    assert.strictEqual(got.paid[0].profile.coins, 200 + 15);
    assert.strictEqual(joined.state.seconds, seconds, "nobody is in a hurry");
    await until("the map is back", () => joined.state.phase === "travelling" && got.run.task?.kind === "cards");
    const [, card] = (got.run.task as unknown as { cards: string[] }).cards, had = got.run.crew[0].deck.length;
    joined.send("decide", { pick: 1 });
    // by how many they have: it can be the same card as the last one in their deck
    await until("the card is theirs", () => got.run.crew[0].deck.length === had + 1);
    assert.strictEqual(got.run.crew[0].deck.at(-1), card);
    assert.ok(got.run.roads.length);
    await until("it's saved", async () => (await loadNight(player, "")).crew[0].deck.length === had + 1);
    assert.ok(got.all.every((text) => !text.includes(`${room.run.seed}`) && !text.includes(player)), "neither the seed nor who they are");

    await joined.leave();
    lobby.send("stand");
    lobby.send("night");
    await until("the airlock knows about the run", () => told.night?.run);
    const { run, daily, planet, board } = told.night as NightNews;
    assert.deepStrictEqual([run.stop, run.charms, run.most, daily], [0, 1, room.run.most, null]);
    assert.ok(PLANET_IDS.includes(planet) && Array.isArray(board.best));
    const later = await go(lobby, told, { goOn: true });
    assert.strictEqual(later.got.run.crew[0].deck.at(-1), card);
    assert.strictEqual(later.got.run.restarts, 0);
  });

  it("asks what they dare before the second fight, and begins it once they said", async () => {
    const { lobby, told } = await enter("a-traveller-who-dares"), { joined, got, room } = await go(lobby, told, BEGIN);
    room.run.crew[0].tasks = [{ kind: "dare", foe: "nest", dares: [{ id: "charged" }, { id: "strong" }] }];
    joined.send("travel", { lane: 0 });
    joined.send("decide", { pick: 2 });
    await until("both are refused", () => got.refused.length === 2);
    assert.strictEqual(joined.state.phase, "travelling");
    joined.send("decide", { pick: 1 });
    await until("the fight begins", () => joined.state.phase === "playing" && got.run.foe === "nest");
    assert.deepStrictEqual([got.run.dare, [...joined.state.sides[1].charms]], [{ id: "strong" }, ["foe-strong"]]);
    await until("it's saved", async () => (await loadNight(await playerOf("a-traveller-who-dares"), "")).dare?.id === "strong");
    await finish(room, joined);
    await until("the reward is there", () => joined.state.phase === "travelling" && got.run.last?.kept && got.run.task?.kind === "cards");
    const { cards } = got.run.task as Extract<RunView["task"], { kind: "cards" }>;
    joined.send("decide", { pick: 0, what: "reroll" });
    await until("other cards are there", () => got.run.crew[0].rolls === 1 && !(got.run.task as any).cards.some((card: string) => cards.includes(card)));
  });

  it("begins a fight again that was left, with the same cards, and lets a lost connection come back into it", async () => {
    const { lobby, told } = await enter("a-traveller-who-leaves-in-the-middle"), { joined, got, room } = await go(lobby, told, BEGIN);
    joined.send("decide", { pick: -1 });
    await until("there are ways", () => got.run.roads.length);
    joined.send("travel", { lane: got.run.roads[0] });
    await until("the hand is there", () => got.hand?.cards.length);
    const cards = () => room.match.sides[0].hand.map(({ card }) => card), before = cards();
    joined.reconnection.enabled = false;
    const { reconnectionToken } = joined;
    joined.connection.close();
    await until("the server notices", () => !room.state.sides[0].connected);
    const back = await colyseus.sdk.reconnect<any>(reconnectionToken);
    let hand: any, view: any;
    back.onMessage("hand", (data: any) => { hand = data; });
    back.onMessage("run", (data: any) => { view = data; });
    back.onMessage("*", () => {});
    back.send("ready");
    await until("it goes on", () => hand && view?.foe);
    assert.deepStrictEqual(hand.cards.map(({ card }: any) => card), before);
    await back.leave();
    await until("the room is gone", () => !colyseus.getRoomById(joined.roomId));
    lobby.send("stand");
    const again = await go(lobby, told, { goOn: true });
    await until("the hand is there", () => again.got.hand?.cards.length);
    assert.deepStrictEqual(again.got.hand.cards.map(({ card }: any) => card), before);
    assert.deepStrictEqual([again.got.run.restarts, again.joined.state.round, again.got.run.light], [1, 1, START_LIGHT]);
  });

  it("ends when the dark takes the last Light, and shows it", async () => {
    const { lobby, told } = await enter("a-traveller-who-runs-out-of-light"), { joined, got, room } = await go(lobby, told, BEGIN);
    joined.send("decide", { pick: -1 });
    await until("there are ways", () => got.run.roads.length);
    joined.send("travel", { lane: got.run.roads[0] });
    await finish(room, joined, false);
    await until("it's over", () => joined.state.phase === "over" && got.run.over === "lost");
    assert.strictEqual(got.run.light, 0);
    await until("what they met is written down", () => got.paid.length === 1);
    assert.ok(!got.paid[0].rewards.length && got.paid[0].profile.night.seen.includes("lantern:lamp-cafe"), "nothing was won, and the book fills anyway");
    for (const [type, data] of [["rematch", {}], ["decide", { pick: 0 }], ["travel", { lane: 0 }]] as const) { joined.send(type, data); }
    lobby.send("night");
    await until("the airlock knows", () => told.night);
    assert.strictEqual(told.night.run, null);
    assert.strictEqual(joined.state.phase, "over");
  });

  it("can be watched from the airlock, without a hand and without a say, until its player leaves", async () => {
    const ana = await enter("a-traveller-with-an-audience"), ben = await enter("a-guest-who-likes-to-watch");
    ben.lobby.send("nightWatch", { ticket: 1, id: "nothing" });
    await until("there's nothing to watch", () => ben.told.refused);
    const { joined, got, room } = await go(ana.lobby, ana.told, BEGIN), name = joined.state.sides[0].name;
    await until("the café knows", () => ben.lobby.state.nights.size === 1);
    const [[id, listed]] = [...ben.lobby.state.nights.entries()] as [string, any][];
    assert.deepStrictEqual([listed.name, listed.level, listed.stop, listed.light, listed.foe], [name, 0, 0, START_LIGHT, ""]);
    await assert.rejects(colyseus.sdk.joinById(id, { spectate: true }), "only the café lets someone in");

    const watcher = await go(ben.lobby, ben.told, { id }, "nightWatch");
    assert.ok(!ben.lobby.state.guests.get(ben.lobby.sessionId).away, "they stand at the airlock");
    assert.deepStrictEqual([watcher.got.run.seat, watcher.got.run.who, watcher.got.run.names, watcher.got.run.task.kind], [-1, 0, [name], "charm"]);
    watcher.joined.send("decide", { pick: 0 });
    watcher.joined.send("travel", { lane: 0 });
    joined.send("decide", { pick: 1 });
    await until("the charm is taken", () => [watcher, { got }].every((each) => each.got.run.charms.length === 1));
    assert.deepStrictEqual(watcher.got.run.charms, got.run.charms);
    watcher.joined.send("travel", { lane: got.run.roads[0] });
    joined.send("travel", { lane: got.run.roads.at(-1) });
    await until("both see the fight", () => watcher.joined.state.phase === "playing" && got.hand?.cards.length);
    assert.strictEqual(room.run.way[0], room.run.stops[0].steps[0].at(-1).lane);
    watcher.joined.send("act", { type: "pass" });
    watcher.joined.send("endTurn");
    await until("the café knows about the fight", () => ben.lobby.state.nights.get(id).foe === room.run.foe);
    assert.deepStrictEqual([watcher.got.hand, room.match.turn], [undefined, 0]);
    assert.ok(watcher.got.all.every((text) => !text.includes(`${room.run.seed}`)));

    let gone = false;
    watcher.joined.onLeave(() => { gone = true; });
    await joined.leave();
    await until("it's over for both", () => gone && ben.lobby.state.nights.size === 0);
  });

  it("is for two who found each other at the airlock: they agree on the way, take turns, and both get paid", async () => {
    const { ana, ben } = await together("a-pair"), { room } = ana, players = await Promise.all([ana, ben].map(({ lobby }, i) => playerOf(`a-pair-${["who-looks-for-company", "who-comes-along"][i]}`)));
    assert.deepStrictEqual([ana.got.run.seat, ben.got.run.seat, ana.got.run.crew.length, ana.got.run.names], [0, 1, 2, ben.got.run.names]);
    assert.notStrictEqual(ana.got.run.names[0], ana.got.run.names[1]);
    await until("nobody looks for a partner anymore", () => ben.lobby.state.seekers.size === 0 && ben.lobby.state.guests.get(ana.lobby.sessionId).away);
    assert.deepStrictEqual([ana.got.run.task.kind, ben.got.run.task], ["charm", null]);
    ben.joined.send("decide", { pick: 0 });
    ana.joined.send("decide", { pick: 0 });
    await until("the charm is there", () => [ana, ben].every(({ got }) => got.run.charms.length === 1) && ben.got.refused.length === 1);
    const lanes = ana.got.run.roads;
    assert.ok(lanes.length > 1);
    ana.joined.send("travel", { lane: lanes[0] });
    ben.joined.send("travel", { lane: lanes[1] });
    await until("both see what the other wants", () => [ana, ben].every(({ got }) => got.run.votes.join() === `${lanes[0]},${lanes[1]}`));
    assert.strictEqual(room.state.phase, "travelling");
    await until("the first of them decides", () => room.run.foe && ana.got.hand?.cards.length && ben.got.hand?.cards.length);
    assert.deepStrictEqual(room.run.way, [lanes[0]]);

    const ids = (who: typeof ana) => who.got.hand.cards.map(({ id }: any) => id), shown = () => [ana.joined.state.sides[0].name, ana.joined.state.partner.name];
    assert.ok(ids(ana).every((id: number) => !ids(ben).includes(id)), "each has their own hand");
    assert.deepStrictEqual(shown(), ana.got.run.names);
    ben.joined.send("endTurn");
    ana.joined.send("endTurn");
    await until("it's the other's turn", () => room.match.round === 2 && room.match.turn === 0 && ana.joined.state.phase === "playing" && ana.joined.state.lead === 1);
    assert.deepStrictEqual(shown(), [...ana.got.run.names].reverse());
    ana.joined.send("endTurn");
    await until("the hands are there", () => ben.got.hand.cards.length >= 6 && ana.got.hand.cards.length >= 6);
    await finish(room, ben.joined);
    await until("both are paid", () => ana.got.paid.length === 1 && ben.got.paid.length === 1);
    for (const { got } of [ana, ben]) { assert.deepStrictEqual([got.paid[0].rewards[0].coins, got.paid[0].profile.coins], [15, 215]); }
    await until("both pick a card", () => ana.got.run.task?.kind === "cards" && ben.got.run.task?.kind === "cards");
    assert.notDeepStrictEqual(ana.got.run.task, ben.got.run.task);
    ana.joined.send("decide", { pick: 0 });
    await until("one is through", () => ana.got.run.task === null && ben.got.run.crew[0].busy === 0);
    assert.deepStrictEqual(ana.got.run.roads, [], "they wait for the other");
    assert.ok([...ana.got.all, ...ben.got.all].every((text) => !text.includes(`${room.run.seed}`) && players.every((player) => !text.includes(player))));
  });

  it("shows each of two what the other has before them and has picked, and who lost the connection", async () => {
    const { ana, ben } = await together("looking-on"), { room } = ana, cleo = await enter("who-watches-two");
    await until("the café knows", () => cleo.lobby.state?.nights?.size === 1);
    const watcher = await go(cleo.lobby, cleo.told, { id: room.roomId }, "nightWatch"), seen: Record<string, any[]> = { ana: [], ben: [], cleo: [] };
    for (const [name, { joined }] of Object.entries({ ana, ben, cleo: watcher })) { joined.onMessage("eyes", (data: any) => { seen[name].push(data); }); }
    const [task] = room.run.crew[0].tasks, { charms } = task as Extract<Task, { kind: "charm" }>;
    for (const { got } of [ana, ben, watcher]) { assert.deepStrictEqual(got.run.crew.map(({ doing }) => doing), [task, null]); }

    watcher.joined.send("eyes", { key: charms[0] });
    for (const data of [undefined, {}, { key: 5 }, { key: { a: 1 } }, { key: "x".repeat(61) }, { key: charms[1] }]) { ana.joined.send("eyes", data); }
    await until("both others see it", () => seen.ben.length && seen.cleo.length);
    ben.joined.send("eyes", { key: "" });
    await until("it works the other way, too", () => seen.ana.length);
    assert.deepStrictEqual([seen.ana, seen.ben], [[{ who: 1, key: "" }], [{ who: 0, key: charms[1] }]], "only what a traveller picked, and never back to them");
    assert.strictEqual(room.run.charms.length, 0, "nothing is taken with it");

    ben.joined.reconnection.enabled = false;
    const { reconnectionToken } = ben.joined;
    ben.joined.connection.close();
    await until("ana sees that ben is gone", () => ana.got.run.away.join() === "false,true");
    const back = await colyseus.sdk.reconnect<any>(reconnectionToken);
    back.onMessage("*", () => {});
    await until("and that they're back", () => ana.got.run.away.join() === "false,false");
  });

  it("lets both co-op players act and requires both to pass in showdowns", async () => {
    const { ana, ben } = await together("coop-showdown"), { room } = ana;
    // Ana's turn (lead = 0). Both always hold something they could play, so nobody passes by themselves
    const { match, attacker: attackerId, attack } = await ambush(room, [ana, ben], ["vitrix-wrap"], ["vitrix-wrap", "vitrix-wrap"]);
    const trickId = match.partner.hand[0].id;
    match.partner.deck = ["vitrix-m1"];

    // Ana attacks moon 0 -> showdown starts on seat 0
    attack();
    await until("showdown starts", () => ana.joined.state.showdown.moon === 0 && ben.joined.state.showdown.moon === 0);

    // Ana passes first -> showdown stays on seat 0 waiting for Ben (passed === 1)
    ana.joined.send("act", { type: "pass" });
    await until("ana's pass is recorded", () => ben.joined.state.showdown.passed === 1);
    assert.strictEqual(ben.joined.state.showdown.priority, 0);

    // Ben (waiting partner) plays Bubble Wrap from his own hand onto Ana's attacker
    const benHandBefore = 2;
    ben.joined.send("act", { type: "play", card: trickId, monster: attackerId });
    await until("ben's trick resolves and draws into ben's hand", () =>
      room.match.monsters.find((m) => m.id === attackerId)?.shielded
      && ana.joined.state.showdown.priority === 0
      && ana.joined.state.showdown.chain.length === 0
      && ben.got.hand.cards.length === benHandBefore
    );
    assert.strictEqual(room.state.plays.at(-1)?.by, ana.got.run.names[1], "play log credits partner");

    // Now both must pass to start the clash
    ben.joined.send("act", { type: "pass" });
    await until("ben's pass is recorded", () => ana.joined.state.showdown.passed === 2);
    assert.strictEqual(ana.joined.state.showdown.moon, 0, "waiting for ana to pass too");
    ana.joined.send("act", { type: "pass" });
    await until("clash finishes and showdown ends", () => room.state.phase === "playing" && ana.joined.state.showdown.moon === -1);
    assert.strictEqual(room.match.lead, 0, "still ana's turn after showdown");
    await ana.joined.leave();
    await ben.joined.leave();
  });

  it("passes for whoever can't do anything in a showdown, each of two on their own", async () => {
    const { ana, ben } = await together("nothing-to-play"), { room } = ana;
    const { match, attacker, attack, fought } = await ambush(room, [ana, ben], ["vitrix-m1"], ["vitrix-wrap"]);
    attack();
    await until("the game passes for Ana, who only has a monster", () => ben.joined.state.showdown.passed === 1);
    assert.strictEqual(ben.joined.state.showdown.priority, 0, "Ben can still do something");
    ben.joined.send("act", { type: "play", card: match.partner.hand[0].id, monster: attacker });
    await until("with nothing left to play for anyone, it goes on to the clash", fought);
    assert.deepStrictEqual([ben.got.refused, room.state.plays.at(-1).card, match.round, match.turn], [[], "vitrix-wrap", 1, 0]);
    await ana.joined.leave();
    await ben.joined.leave();
  });

  it("counts for orders what each of two played, also in a fight that's lost", async () => {
    const { ana, ben } = await together("orders-for-two"), { room } = ana;
    const players = await Promise.all(["who-looks-for-company", "who-comes-along"].map((name) => playerOf(`orders-for-two-${name}`)));
    for (const player of players) {
      await updateProfile(player, (profile) => { profile.starter = true; profile.orders = { list: [{ id: "vitrix", done: 0 }, { id: "captures", done: 0 }, { id: "matches", done: 0 }], swapped: false, toBooster: 0, total: 0 }; });
    }
    const { match, attacker, attack, fought } = await ambush(room, [ana, ben], ["cindra-m1"], ["vitrix-wrap"]);
    attack();
    await until("Ana has nothing to play", () => ben.joined.state.showdown.passed === 1);
    ben.joined.send("act", { type: "play", card: match.partner.hand[0].id, monster: attacker });
    await until("the showdown is over", fought);
    await finish(room, ana.joined, false);
    await until("both are told", () => [ana, ben].every(({ got }) => got.paid.length === 1));
    assert.strictEqual(room.run.over, "lost");
    const done = await Promise.all(players.map(async (player) => (await loadProfile(player)).orders.list.map((order) => order.done)));
    assert.deepStrictEqual(done.map(([vitrix, , matches]) => [vitrix, matches]), [[0, 0], [1, 0]], "the card is Ben's, and a fight is no match");
    assert.strictEqual(done[0][1], done[1][1], "moons are for both");
    await ana.joined.leave();
    await ben.joined.leave();
  });

  it("passes for who travels alone too, when they can't do anything", async () => {
    const { lobby, told } = await enter("a-traveller-without-tricks"), one = await go(lobby, told, BEGIN);
    const { match, attack, fought } = await ambush(one.room, [one], []);
    attack();
    await until("it goes on to the clash", fought);
    assert.deepStrictEqual([match.round, match.turn], [1, 0], "the turn goes on");
    await one.joined.leave();
  });

  it("doesn't pass for who stays, when who left was about to", async () => {
    const { ana, ben } = await together("left-before-passing"), { room } = ana;
    const { match, attack } = await ambush(room, [ana, ben], ["vitrix-wrap"], []);
    const planned = () => (room as any).nextStep.active;
    room.pace = 1;
    attack();
    await until("Ben is about to pass", () => match.showdown && planned());
    await ben.joined.leave();
    await until("Ana is alone", () => match.partner === null);
    assert.deepStrictEqual([planned(), match.showdown.priority, match.showdown.passes], [false, 0, 0]);
    await ana.joined.leave();
  });

  it("goes on alone for both when one of two leaves in the middle of a fight", async () => {
    const { ana, ben } = await together("parting"), { room } = ana, [annes, bens] = await Promise.all(["who-looks-for-company", "who-comes-along"].map((who) => playerOf(`parting-${who}`)));
    ana.joined.send("decide", { pick: 0 });
    await until("there are ways", () => ben.got.run.roads.length);
    for (const { joined, got } of [ana, ben]) { joined.send("travel", { lane: got.run.roads[0] }); }
    await until("the fight begins", () => room.state.phase === "playing" && ben.got.hand?.cards.length);
    assert.strictEqual(room.match.sides[0].goal, 4);
    await ana.joined.leave();
    await until("the other knows", () => ben.got.parted && ben.got.run.crew.length === 1 && ben.joined.state.partner.name === "");
    assert.deepStrictEqual([ben.got.run.seat, ben.got.run.crew[0].planets[0], room.match.sides[0].goal], [0, "vitrix", 3]);
    assert.strictEqual(ben.joined.state.sides[0].name, ben.got.run.names[0]);
    await finish(room, ben.joined);
    await until("it's paid", () => ben.got.paid.length === 1);
    await until("the map is back", () => ben.got.run.task?.kind === "cards");
    await until("both have a run of their own", async () => (await loadNight(bens, "two"))?.foe === "" && !!(await loadNight(annes, "two"))?.foe);
    assert.strictEqual((await loadNight(annes, "two")).crew[0].planets[0], "cindra");
    assert.strictEqual(await loadNight(annes, ""), null, "it's not in the way of a run alone");
    ana.lobby.send("stand");
    ana.lobby.send("nightSeek", BEGIN);
    await until("that has to end first", () => ana.told.denied);
    const later = await go(ana.lobby, ana.told, { goOn: true, two: true });
    assert.deepStrictEqual([later.got.run.crew.length, later.got.run.restarts, later.room.match.sides[0].goal], [1, 1, 3]);
    await later.joined.leave();
    ana.lobby.send("stand");
    ana.lobby.send("nightOver", { two: true });
    await until("it's over", () => ana.told.night && !ana.told.night.two);
  });

  it("lets the same two players continue a run together after a restart or when both leave without playing alone", async () => {
    const { ana, ben } = await together("reunion"), { room } = ana;
    const keys = ["reunion-who-looks-for-company", "reunion-who-comes-along"];
    const players = await Promise.all(keys.map(playerOf));
    const pairId = room.run.pairId;
    assert.ok(pairId);
    ana.joined.send("decide", { pick: 0 });
    await until("there are ways", () => ben.got.run.roads.length);
    for (const { joined, got } of [ana, ben]) { joined.send("travel", { lane: got.run.roads[0] }); }
    await until("the fight is saved", () => room.state.phase === "playing" && ben.got.hand?.cards.length);
    const savedFoe = room.run.foe;

    // simulate server stop & restart: all rooms are disposed while the database keeps the saved runs
    await colyseus.cleanup();

    const ben2 = await enter(keys[1]);
    ben2.lobby.send("night");
    await until("Ben sees the saved pair run", () => ben2.told.night?.two?.partner);
    assert.deepStrictEqual([ben2.told.night.two.planets, ben2.told.night.two.waiting], [["vitrix"], undefined]);
    assert.ok(!JSON.stringify(ben2.told.night).includes(pairId) && players.every((p) => !JSON.stringify(ben2.told.night).includes(p)));

    // Ben waits before Ana even reconnects; when Ana enters she is notified
    delete ben2.told.night;
    ben2.lobby.send("nightTogether");
    await until("Ben is waiting", () => ben2.told.night?.two?.waiting === "self");
    assert.strictEqual(ben2.lobby.state.seekers.size, 0, "private reunion is not listed to strangers");

    const ana2 = await enter(keys[0]);
    await until("Ana is notified on arrival", () => ana2.told.nightPartner?.name);
    ana2.lobby.send("night");
    await until("Ana sees Ben waiting", () => ana2.told.night?.two?.waiting === "partner");
    assert.deepStrictEqual(ana2.told.night.two.planets, ["cindra"]);

    // canceling clears waiting for both
    delete ana2.told.night;
    delete ben2.told.night;
    ben2.lobby.send("nightTogether", { stop: true });
    await until("neither is waiting", () => ben2.told.night?.two?.waiting === undefined && ana2.told.night?.two?.waiting === undefined);

    // Ben waits again, Ana joins -> both get nightSeat and keep original crew order (Ana=0, Ben=1)
    delete ana2.told.nightPartner;
    delete ben2.told.night;
    ben2.lobby.send("nightTogether");
    await until("Ben waits again and Ana hears", () => ben2.told.night?.two?.waiting === "self" && ana2.told.nightPartner?.name);
    ana2.lobby.send("nightTogether");
    await until("both get seats", () => ana2.told.nightSeat?.reservation && ben2.told.nightSeat?.reservation);

    const [anaRun, benRun] = await Promise.all([sit(ana2.told.nightSeat.reservation), sit(ben2.told.nightSeat.reservation)]);
    assert.deepStrictEqual([anaRun.got.run.seat, benRun.got.run.seat, anaRun.got.run.crew.length], [0, 1, 2]);
    assert.deepStrictEqual([anaRun.got.run.crew[0].planets, anaRun.got.run.crew[1].planets], [["cindra"], ["vitrix"]]);
    assert.deepStrictEqual([anaRun.got.run.foe, anaRun.got.run.restarts, anaRun.room.match.sides[0].goal], [savedFoe, 1, 4]);
    await until("both have hands", () => anaRun.got.hand?.cards.length && benRun.got.hand?.cards.length);
    assert.ok([...anaRun.got.all, ...benRun.got.all].every((text) => !text.includes(pairId) && players.every((p) => !text.includes(p))));

    // win the fight together: both get paid and reach the map reward step
    await finish(anaRun.room, anaRun.joined);
    await until("both are paid", () => anaRun.got.paid.length === 1 && benRun.got.paid.length === 1);
    await until("both have card rewards", () => anaRun.got.run.task?.kind === "cards" && benRun.got.run.task?.kind === "cards");

    // both leave voluntarily on the map without playing alone -> they can still resume together
    await anaRun.joined.leave();
    await benRun.joined.leave();
    await until("room disposed", () => !colyseus.getRoomById(anaRun.joined.roomId));
    ana2.lobby.send("stand");
    ben2.lobby.send("stand");
    delete ana2.told.night;
    delete ben2.told.night;
    delete ana2.told.nightSeat;
    delete ben2.told.nightSeat;
    ana2.lobby.send("night");
    ben2.lobby.send("night");
    await until("both can resume together again", () => ana2.told.night?.two?.partner && ben2.told.night?.two?.partner);
    ana2.lobby.send("nightTogether");
    await until("Ana waits", () => ana2.told.night?.two?.waiting === "self");
    ben2.lobby.send("nightTogether");
    await until("both resume on the map", () => ana2.told.nightSeat?.reservation && ben2.told.nightSeat?.reservation);
    const [anaMap, benMap] = await Promise.all([sit(ana2.told.nightSeat.reservation), sit(ben2.told.nightSeat.reservation)]);
    assert.deepStrictEqual([anaMap.got.run.seat, benMap.got.run.seat, anaMap.got.run.foe, anaMap.got.run.task?.kind, benMap.got.run.task?.kind], [0, 1, "", "cards", "cards"]);
  });

  it("stops offering to continue together once either player gives up or goes on alone", async () => {
    const first = await together("giveup-pair");
    await first.ana.joined.leave();
    await first.ben.joined.leave();
    await until("first room disposed", () => !colyseus.getRoomById(first.ana.joined.roomId));
    first.ana.lobby.send("stand");
    first.ben.lobby.send("stand");
    delete first.ana.told.night;
    first.ana.lobby.send("nightTogether");
    await until("Ana waits", () => first.ana.told.night?.two?.waiting === "self");
    delete first.ana.told.night;
    first.ben.lobby.send("nightOver", { two: true });
    await until("Ana's wait ends and partner option is gone", () => first.ana.told.night?.two && !first.ana.told.night.two.partner && !first.ana.told.night.two.waiting);

    const second = await together("solo-pair");
    await second.ana.joined.leave();
    await second.ben.joined.leave();
    await until("second room disposed", () => !colyseus.getRoomById(second.ana.joined.roomId));
    second.ana.lobby.send("stand");
    second.ben.lobby.send("stand");
    const solo = await go(second.ana.lobby, second.ana.told, { goOn: true, two: true });
    assert.strictEqual(solo.got.run.crew.length, 1);
    delete second.ben.told.night;
    second.ben.lobby.send("nightTogether");
    await until("Ben is told it can't continue together", () => second.ben.told.denied && second.ben.told.night?.two && !second.ben.told.night.two.partner);
  });

  it("closes a room whose run was opened in another window", async () => {
    const key = "a-traveller-with-two-windows", one = await enter(key), two = await enter(key);
    const { joined, got } = await go(one.lobby, one.told, BEGIN);
    let gone = false, elsewhere = false;
    joined.onLeave(() => { gone = true; });
    joined.onMessage("elsewhere", () => { elsewhere = true; });
    const other = await go(two.lobby, two.told, { goOn: true });
    joined.send("decide", { pick: 0 });
    await until("it closes", () => gone && elsewhere);
    assert.ok(got.run);
    other.joined.send("decide", { pick: 1 });
    await until("the other goes on", () => other.got.run.charms.length === 1);
  });

  it("can't be entered without a run, and ends one that's given up", async () => {
    for (const options of [{}, { player: "nobody", day: "" }]) { await assert.rejects(colyseus.sdk.create("night", options)); }
    const { lobby, told } = await enter("a-traveller-who-gives-up");
    lobby.send("nightGo", { ticket: 1, goOn: true });
    await until("there's nothing to go on with", () => told.refused);
    const { joined } = await go(lobby, told, BEGIN);
    await joined.leave();
    lobby.send("stand");
    lobby.send("nightOver");
    await until("it's over", () => told.night && !told.night.run);
  });
});
