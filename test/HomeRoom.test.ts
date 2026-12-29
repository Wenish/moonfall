import assert from "assert";
import { matchMaker } from "colyseus";

import { homesOf, loadHome } from "../src/homes.js";
import { openHomes, type LiftView } from "../src/lift.js";
import { loadProfile, playerOf } from "../src/profiles.js";
import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import type { HomeRoom } from "../src/rooms/HomeRoom.js";
import type { LobbyRoom } from "../src/rooms/LobbyRoom.js";
import type { OwnProfile } from "../src/shared/collection.js";
import { FURNITURE } from "../src/shared/furniture.js";
import { LAYOUTS, STORE, STORE_PIECES, awayFrom, chairOn, buildPrice, doorOf, inRoom, seatOn, whyNotPlace } from "../src/shared/home.js";
import { atCafeLift, distance, type Spot } from "../src/shared/lobby.js";
import { savePlayer } from "../src/storage.js";
import { colyseus, until } from "./server.js";

const { studio } = LAYOUTS;

describe("the lift and players' rooms", () => {
  beforeEach(async () => { await colyseus.cleanup(); openHomes.clear(); });
  let keys = 0;

  /** Someone on a floor, who hears everything. `ride` takes them to a room, and they're there then. */
  async function guest(profile: object = {}, key = `home-test-key-${keys++}-0123456789`) {
    const player = await playerOf(key);
    if (profile) { await savePlayer(player, { starter: true, coins: 5000, ...profile }); }
    const me = {
      key, player, floor: null as any, denied: [] as string[], refused: [] as string[], ringing: 0, rings: [] as { ring: string; name: string }[], ringsOver: 0, sentOut: 0, seats: [] as any[], rides: [] as any[],
      lifts: [] as LiftView[], profile: null as OwnProfile, gone: false,
      get id() { return me.floor.sessionId as string; },
      get self() { return me.floor.state.guests.get(me.id); },
      listen(floor: any) {
        me.floor = floor;
        floor.onMessage("profile", (profile: OwnProfile) => { me.profile = profile; });
        floor.onMessage("denied", (reason: string) => me.denied.push(reason));
        floor.onMessage("ride", (ride: any) => { if (ride.ringing) { me.ringing++; } else if (ride.reservation) { me.rides.push(ride.reservation); } else { me.refused.push(ride.reason); } });
        floor.onMessage("lift", (view: LiftView) => me.lifts.push(view));
        floor.onMessage("ring", (ring: any) => me.rings.push(ring));
        floor.onMessage("ringOver", () => { me.ringsOver++; });
        floor.onMessage("seat", (seat: any) => me.seats.push(seat.reservation));
        floor.onMessage("refused", ({ reason }: any) => me.refused.push(reason));
        floor.onMessage("sentOut", () => { me.sentOut++; });
        floor.onMessage("homeGone", () => { me.gone = true; });
        floor.onMessage("account", () => {});
      },
      async arrive() {
        await until("the lift comes", () => me.rides.length);
        const old = me.floor;
        me.listen(await colyseus.sdk.consumeSeatReservation(me.rides.pop()));
        await old.leave();
        await until("they're in", () => me.floor.state?.guests?.has(me.id));
        return matchMaker.getLocalRoomById(me.floor.roomId) as unknown as HomeRoom;
      },
      async ride(home: string) { me.floor.send("ride", { home }); return me.arrive(); },
      async make(layout = "studio", name = "Den") { me.floor.send("newHome", { layout, name }); return me.arrive(); },
      async lift(search = "", page = 0) { const count = me.lifts.length; me.floor.send("lift", { search, page }); await until("the list is there", () => me.lifts.length > count); return me.lifts.at(-1); },
      async place(kind: string, x: number, z: number, turn = 0) {
        // the room knows first: a piece that was just packed up can still be in this guest's state
        const room = matchMaker.getLocalRoomById(me.floor.roomId) as unknown as HomeRoom, before = [...room.state.pieces.keys()];
        me.floor.send("placePiece", { kind, x, z, turn });
        const placed = () => [...room.state.pieces.keys()].find((id) => !before.includes(id));
        await until(`the ${kind} stands there`, () => !!placed() && me.floor.state.pieces.has(placed()));
        return placed();
      },
      async walk(to: Spot) { me.floor.send("walk", to); await until("they're there", () => distance(me.self, to) < 0.05); },
      async sit(table: number) {
        const count = me.seats.length;
        me.floor.send("sit", { table });
        await until("a seat is given", () => me.seats.length > count);
        return play(me.seats.at(-1));
      },
    };
    const lobbies = await matchMaker.query({ name: "lobby" });
    const lobby = lobbies.length ? matchMaker.getLocalRoomById(lobbies[0].roomId) : await colyseus.createRoom("lobby", {});
    me.listen(await colyseus.connectTo(lobby as any, { key }));
    return me;
  }
  async function play(reservation: any) {
    const match = await colyseus.sdk.consumeSeatReservation<any>(reservation);
    for (const type of ["hand", "events", "refused", "deck", "reward"]) { match.onMessage(type, () => {}); }
    return match;
  }
  const tile = (x: number, z: number) => inRoom(studio, x + 0.5, z + 0.5);

  it("let someone make a room and furnish it for everyone to see, and nobody else", async () => {
    const [ana, ben] = [await guest({ furniture: { chair: 1, "floor-lamp": 1 } }), await guest({ furniture: { chair: 1 } })];
    const room = await ana.make();
    assert.deepStrictEqual([room.state.name, room.state.layout, ana.self.host], ["Den", "studio", true]);
    assert.ok(distance(ana.self, doorOf(studio)) < 0.5, "they come out of the lift");
    assert.ok((await loadProfile(ana.player)).guide.done.includes("home"), "one of the first steps is done");
    await ben.ride(room.home.id);
    assert.deepStrictEqual([ben.self.host, room.state.guests.size], [false, 2]);
    const chair = await ana.place("chair", 4, 3), lamp = await ana.place("floor-lamp", 6, 3);
    await until("ben sees them", () => ben.floor.state.pieces.size === 2);
    ana.floor.send("switchLamp", { id: lamp });
    ana.floor.send("movePiece", { id: chair, x: 5, z: 4, turn: 3 });
    await until("the lamp is off and the chair moved", () => !ben.floor.state.pieces.get(lamp).on && ben.floor.state.pieces.get(chair).turn === 3);
    ben.floor.send("packPiece", { id: chair });
    ben.floor.send("placePiece", { kind: "chair", x: 2, z: 2, turn: 0 });
    await until("ben is told no", () => ben.denied.length === 1);
    ana.floor.send("placePiece", { kind: "chair", x: 2, z: 2, turn: 0 });
    await until("ana has no other chair", () => ana.denied.length === 1);
    ana.floor.send("packPiece", { id: chair });
    await until("it's in her inventory", () => ana.profile.furniture.chair === 1);
    assert.deepStrictEqual([[...room.state.pieces.keys()], (await loadProfile(ben.player)).furniture], [[lamp], { chair: 1 }]);
  });

  it("let the owner close a gate behind a guest, who stays where they are", async () => {
    const [ana, ben] = [await guest({ furniture: { "cabin-divider": 7, "cabin-gate": 1 } }), await guest()];
    const room = await ana.make();
    for (const x of [0, 2, 3, 4, 5, 6, 7]) { await ana.place("cabin-divider", x, 2); }
    const gate = await ana.place("cabin-gate", 1, 2);
    await ben.ride(room.home.id);
    await ben.walk(tile(1, 4));
    ben.floor.send("switchLamp", { id: gate });
    await until("ben can't close it", () => ben.denied.length === 1);
    ana.floor.send("switchLamp", { id: gate });
    await until("the gate is closed", () => !ben.floor.state.pieces.get(gate).on);
    assert.ok(distance(room.state.guests.get(ben.id), tile(1, 4)) < 0.05, "ben stays behind it");
    assert.strictEqual((await loadHome(room.home.id)).pieces.find(({ id }) => id === gate).on, false);
    ana.floor.send("switchLamp", { id: gate });
    await until("the gate is open again", () => ben.floor.state.pieces.get(gate).on);
    await ben.walk(tile(1, 1));
  });

  it("keep a room as it was while nobody is in it, and open it only once", async () => {
    const ana = await guest({ furniture: { sofa: 1 } }), others = await Promise.all([guest(), guest(), guest()]);
    const { home: { id } } = await ana.make("loft", "Attic");
    await ana.place("sofa", 4, 4, 1);
    await ana.floor.leave();
    await until("it's closed", () => openHomes.size === 0);
    const rooms = await Promise.all(others.map((each) => each.ride(id)));
    assert.strictEqual(new Set(rooms.map(({ roomId }) => roomId)).size, 1);
    assert.deepStrictEqual([...rooms[0].state.pieces.values()].map(({ kind, x, z, turn }) => [kind, x, z, turn]), [["sofa", 4, 4, 1]]);
  });

  it("take you back to the lift in the café", async () => {
    await colyseus.createRoom("lobby", {});
    const back = await colyseus.sdk.joinOrCreate<any>("lobby", { key: "someone-out-of-the-lift-0123", lift: true });
    back.onMessage("*", () => {});
    await until("they're in the café", () => back.state?.guests?.has(back.sessionId));
    assert.ok(atCafeLift(back.state.guests.get(back.sessionId)));
  });

  it("show rooms in the lift: your own, then those with guests, and never a closed one", async () => {
    const [ana, ben, cleo] = [await guest(), await guest(), await guest()];
    const den = (await ana.make("studio", "Walrus den")).home.id;
    await ben.make("studio", "Walrus cave");
    ben.floor.send("changeHome", { access: "closed", name: "Walrus vault" });
    await until("it's closed", () => ben.floor.state.access === "closed" && ben.floor.state.name === "Walrus vault");
    const seen = await cleo.lift("walrus");
    assert.deepStrictEqual(seen.homes.map(({ id, name, inside, access }) => [id, name, inside, access]), [[den, "Walrus den", 1, "open"]]);
    assert.ok(!JSON.stringify(seen).includes(ana.player), "nobody learns a player id");
    assert.deepStrictEqual((await ben.lift()).mine.map(({ name, access }) => [name, access]), [["Walrus vault", "closed"]]);
    cleo.floor.send("ride", { home: ben.floor.state.id });
    await until("it stays closed", () => cleo.refused.length === 1);
    cleo.floor.send("ride", { home: "nowhere" });
    await until("there's nothing", () => cleo.refused.length === 2);
  });

  it("don't let anyone in who knows a room's id but wasn't let in by the lift", async () => {
    const ana = await guest(), room = await ana.make();
    await assert.rejects(colyseus.sdk.joinById(room.roomId, { player: ana.player }));
    await assert.rejects(colyseus.sdk.joinById(room.roomId, { pass: "x", key: ana.key }));
    await assert.rejects(colyseus.sdk.create("home", { home: room.home.id }));
    await assert.rejects(colyseus.sdk.join("home", {}));
    assert.strictEqual(room.state.guests.size, 1);
  });

  it("ring at the door: the owner lets someone in, or doesn't, or doesn't answer", async () => {
    const [ana, ben, cleo] = [await guest(), await guest(), await guest()];
    const room = await ana.make();
    room.ringSeconds = 0.6;
    ana.floor.send("changeHome", { access: "bell" });
    await until("there's a bell", () => room.state.access === "bell");
    const { id } = room.home;
    ben.floor.send("ride", { home: id });
    await until("it rings", () => ana.rings.length === 1 && ben.ringing === 1);
    assert.strictEqual(ana.rings[0].name, ben.self.name);
    ana.floor.send("letIn", { ring: ana.rings[0].ring, yes: true });
    await ben.arrive();
    cleo.floor.send("ride", { home: id });
    await until("it rings again", () => ana.rings.length === 2);
    ben.floor.send("letIn", { ring: ana.rings[1].ring, yes: true }); // not his room
    ana.floor.send("letIn", { ring: ana.rings[1].ring, yes: false });
    await until("she's told no", () => cleo.refused.length === 1);
    cleo.floor.send("ride", { home: id });
    await until("she can't ring again at once", () => cleo.refused.length === 2);
    assert.strictEqual(ana.rings.length, 2);
    await new Promise((resolve) => setTimeout(resolve, 650));
    cleo.floor.send("ride", { home: id });
    await until("nobody answers", () => cleo.refused.length === 3 && ana.ringsOver === 3);
    await ana.floor.leave();
    await until("ana is gone", () => room.state.guests.size === 1);
    cleo.floor.send("ride", { home: id });
    await until("nobody is home", () => cleo.refused.length === 4);
    assert.match(cleo.refused[3], /home/);
    assert.strictEqual(cleo.rides.length, 0);
  });

  it("are painted by their owner, in colors there are", async () => {
    const [ana, ben] = [await guest(), await guest()], room = await ana.make();
    await ben.ride(room.home.id);
    assert.deepStrictEqual([room.state.floor, room.state.wall], ["plum", "night"]);
    ben.floor.send("changeHome", { floor: "moss", wall: "rose" });
    await until("ben is told no", () => ben.denied.length === 1);
    ana.floor.send("changeHome", { floor: "ember" });
    ana.floor.send("changeHome", { floor: "constructor", wall: "teal" });
    await until("ben sees the new colors", () => ben.floor.state.wall === "teal");
    assert.deepStrictEqual([ben.floor.state.floor, room.state.name, room.state.access], ["ember", "Den", "open"]);
    const { floor, wall } = await loadHome(room.home.id);
    assert.deepStrictEqual([floor, wall], ["ember", "teal"]);
  });

  it("are rebuilt by their owner, for coins", async () => {
    const [ana, ben] = [await guest({ coins: 100 }), await guest()], room = await ana.make(), price = buildPrice("floor", "honeycomb", "S"), look = () => [room.state.floorKind, room.state.wallKind, [...room.state.built]];
    await ben.ride(room.home.id);
    ben.floor.send("rebuild", { part: "floor", kind: "honeycomb", buy: true });
    await until("ben is told no", () => ben.denied.length === 1);
    ana.floor.send("rebuild", { part: "floor", kind: "honeycomb", buy: true });
    await until("ben sees it, and she paid", () => ben.floor.state.floorKind === "honeycomb" && ana.profile.coins === 100 - price);
    ana.floor.send("rebuild", { part: "wall", kind: "observatory", buy: true });
    await until("she can't pay for that too", () => ana.denied.length === 1);
    assert.deepStrictEqual(look(), ["honeycomb", "panorama", ["honeycomb"]]);
    ana.floor.send("changeHome", { floor: "moss" });
    ana.floor.send("rebuild", { part: "floor", kind: "tiles" });
    ana.floor.send("rebuild", null);
    await until("the old floor is back", () => ben.floor.state.floorKind === "tiles" && ana.denied.length === 2);
    assert.deepStrictEqual([look(), room.state.floor, ana.profile.coins], [["tiles", "panorama", ["honeycomb"]], "moss", 100 - price]);
    // the room closes when it's empty, and is read again
    const { id } = room.home;
    await ben.floor.leave();
    const old = ana.floor;
    ana.listen(await colyseus.sdk.joinOrCreate("store", { key: ana.key }));
    await old.leave();
    await until("the room is closed", () => !openHomes.has(room.roomId));
    const again = await ana.ride(id);
    assert.deepStrictEqual([again.state.floorKind, [...again.state.built]], ["tiles", ["honeycomb"]]);
  });

  it("send a guest out, who can't come straight back", async () => {
    const ana = await guest({ furniture: { "game-table": 1 } }), [ben, cleo] = [await guest(), await guest()];
    const room = await ana.make(), { id } = room.home;
    await ana.place("game-table", 3, 3);
    await ben.ride(id);
    await cleo.ride(id);
    // only the owner can, and not themselves
    ben.floor.send("sendOut", { guest: cleo.id });
    ana.floor.send("sendOut", { guest: ana.id });
    ana.floor.send("sendOut", { guest: "nobody" });
    const match = await ben.sit(0);
    let over = false, closed = false;
    match.onLeave(() => { over = true; });
    ben.floor.onLeave(() => { closed = true; });
    await until("he waits there", () => room.state.tables[0].status === "waiting");
    ana.floor.send("sendOut", { guest: ben.id });
    await until("ben is out, and up from the table", () => closed && over && ben.sentOut === 1 && room.state.guests.size === 2 && room.state.tables[0].status === "free");
    assert.deepStrictEqual([ana.sentOut, cleo.sentOut], [0, 0]);
    const again = await guest(null, ben.key), away = await guest();
    again.floor.send("ride", { home: id });
    await until("he can't come back", () => again.refused.length === 1);
    assert.match(again.refused[0], /sent you out.*10 minutes/);
    await away.ride(id);
    // his own room is still his, and others' are open
    await again.make();
  });

  it("let someone who's sent out finish their match", async () => {
    const ana = await guest({ furniture: { "game-table": 1 } }), ben = await guest();
    const room = await ana.make();
    await ana.place("game-table", 3, 3);
    await ben.ride(room.home.id);
    const match = await ana.sit(0), listed = matchMaker.getLocalRoomById(match.roomId) as unknown as CafeRoom;
    listed.pace = 0.01;
    const other = await ben.sit(0);
    await until("they play", () => listed.match !== null && room.state.tables[0].status === "playing");
    ana.floor.send("sendOut", { guest: ben.id });
    await until("ben is out", () => ben.sentOut === 1 && room.state.guests.size === 1);
    assert.ok(listed.seatOf(ben.player) !== -1 && listed.match.winner === -1);
    for (const each of [match, other]) { await each.leave(); }
  });

  it("let guests sit on furniture, one on each seat, until they walk or it's gone", async () => {
    const ana = await guest({ furniture: { sofa: 1, chair: 2 } }), [ben, cleo] = [await guest(), await guest()];
    const room = await ana.make();
    const sofa = await ana.place("sofa", 3, 2), at = { kind: "sofa", x: 3, z: 2, turn: 0 };
    await ben.ride(room.home.id);
    await cleo.ride(room.home.id);
    ben.floor.send("rest", { piece: sofa });
    for (const [each, x] of [[ana, 3], [ben, 4], [cleo, 4]] as const) { await each.walk(tile(x, 3)); }
    assert.strictEqual(ben.self.seat, "", "he was too far away");
    ana.floor.send("rest", { piece: sofa });
    await until("ana sits", () => room.state.guests.get(ana.id).seat === sofa);
    ben.floor.send("rest", { piece: sofa });
    await until("ben sits", () => room.state.guests.get(ben.id).seat === sofa);
    cleo.floor.send("rest", { piece: sofa });
    await until("it's full", () => cleo.denied.length === 1);
    const spots = [ana, ben].map(({ id }) => room.state.guests.get(id));
    spots.forEach((s) => assert.ok(distance(s, seatOn(studio, at, s.spot)) < 0.01));
    assert.notStrictEqual(spots[0].spot, spots[1].spot);
    ben.floor.send("walk", { dx: 0, dz: 0 });
    await ben.walk(tile(6, 4));
    assert.strictEqual(ben.self.seat, "");
    // it moves with who sits on it, and they stand once it's packed up
    ana.floor.send("movePiece", { id: sofa, x: 5, z: 1, turn: 0 });
    await until("she's carried along", () => distance(room.state.guests.get(ana.id), seatOn(studio, { ...at, x: 5, z: 1 }, 0)) < 0.8 && room.state.guests.get(ana.id).seat === sofa);
    ana.floor.send("packPiece", { id: sofa });
    await until("she stands", () => room.state.guests.get(ana.id).seat === "");
    // whoever stands in the way steps aside
    await ana.place("chair", 6, 4);
    await until("ben steps aside", () => awayFrom(studio, { kind: "chair", x: 6, z: 4, turn: 0 }, room.state.guests.get(ben.id)) > 0.1);
  });

  it("play a real match at a table at home, which stays where it is until it's over", async () => {
    const ana = await guest({ furniture: { "game-table": 1 } }), [ben, cleo] = [await guest(), await guest()];
    const room = await ana.make();
    const table = await ana.place("game-table", 3, 3, 1), at = { kind: "game-table", x: 3, z: 3, turn: 1 };
    await cleo.ride(room.home.id);
    ana.floor.send("changeHome", { access: "bell" });
    await until("there's a bell", () => room.state.access === "bell");
    const match = await ana.sit(0);
    const listed = matchMaker.getLocalRoomById(match.roomId) as unknown as CafeRoom;
    listed.pace = 0.01;
    await until("others see that she waits", () => cleo.floor.state.tables[0].status === "waiting");
    assert.ok(distance(room.state.guests.get(ana.id), chairOn(studio, at, 0)) < 0.01);
    ana.floor.send("movePiece", { id: table, x: 5, z: 3, turn: 1 });
    ana.floor.send("packPiece", { id: table });
    ana.floor.send("deleteHome");
    await until("the table stays", () => ana.denied.length === 3);
    const stranger = await colyseus.sdk.joinOrCreate("cafe", {});
    for (const type of ["hand", "events", "deck"]) { stranger.onMessage(type, () => {}); }
    assert.notStrictEqual(stranger.roomId, match.roomId, "nobody from outside is sent there");
    // the friend she waits for rings, and she lets them in from her chair
    ben.floor.send("ride", { home: room.home.id });
    await until("it rings", () => ana.rings.length === 1);
    ana.floor.send("letIn", { ring: ana.rings[0].ring, yes: true });
    await ben.arrive();
    const other = await ben.sit(0);
    assert.strictEqual(other.roomId, match.roomId);
    await until("they play", () => listed.match !== null && room.state.tables[0].status === "playing");
    cleo.floor.send("watch", { table: 0 });
    await until("cleo can watch", () => cleo.seats.length === 1);
    const watching = await play(cleo.seats[0]);
    await until("she sees it", () => watching.state.sides?.length === 2);
    assert.strictEqual(watching.roomId, match.roomId);
    // whoever reloads the page is in the café, and still in that match
    await ana.floor.leave();
    const back = await colyseus.sdk.joinOrCreate("lobby", { key: ana.key, match: match.roomId }) as any;
    for (const type of ["profile", "denied"]) { back.onMessage(type, () => {}); }
    await until("she's away", () => back.state.guests?.get(back.sessionId)?.away);
    const lobby = matchMaker.getLocalRoomById(back.roomId) as unknown as LobbyRoom;
    assert.ok([...lobby.state.tables].every(({ status }) => status === "free"));
    for (const each of [watching, match, other]) { await each.leave(); }
    ben.floor.send("stand");
    await until("the table is free", () => room.state.tables[0].status === "free" && room.state.guests.get(ben.id).table === -1);
    assert.ok(awayFrom(studio, at, room.state.guests.get(ben.id)) > 0.1, "he stands beside it");
  });

  it("send everyone out when the owner gives the room up, and give the furniture back", async () => {
    const ana = await guest({ furniture: { chair: 1 } }), ben = await guest();
    const room = await ana.make();
    await ana.place("chair", 4, 4);
    await ben.ride(room.home.id);
    ben.floor.send("deleteHome");
    await until("only she can", () => ben.denied.length === 1);
    let left = 0;
    for (const each of [ana, ben]) { each.floor.onLeave(() => { left++; }); }
    ana.floor.send("deleteHome");
    await until("both are out", () => left === 2 && ana.gone && ben.gone);
    assert.deepStrictEqual([await homesOf(ana.player), (await loadProfile(ana.player)).furniture, await loadHome(room.home.id)], [[], { chair: 1 }, null]);
  });

  it("sell furniture only in the store, where one of each stands", async () => {
    const ana = await guest({ coins: FURNITURE.fern.price + 5 });
    const store = await colyseus.sdk.joinOrCreate("store", { key: ana.key }) as any;
    ana.listen(store);
    await until("she's in", () => store.state.guests?.has(ana.id));
    assert.strictEqual(store.state.pieces.size, STORE_PIECES.length);
    assert.ok(distance(ana.self, doorOf(STORE)) < 0.5);
    for (const kind of ["fern", "fern", "throne"]) { store.send("buyPiece", { kind }); }
    await until("one is paid for", () => ana.denied.length === 2);
    assert.deepStrictEqual([ana.profile.coins, ana.profile.furniture], [5, { fern: 1 }]);
    store.send("sit", { table: 0 });
    // the lift goes on from here
    const room = await ana.make();
    await ana.place("fern", 4, 4);
    assert.strictEqual(whyNotPlace(studio, [], { kind: "fern", x: 4, z: 4, turn: 0 }), null);
    assert.strictEqual(room.state.pieces.size, 1);
  });
});
