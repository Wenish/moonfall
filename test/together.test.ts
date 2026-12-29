import assert from "assert";
import { MAX_TRIES, INVITE_PASS, findInvite, inviteOf } from "../src/invites.js";
import { playerOf } from "../src/profiles.js";
import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import type { LobbyRoom } from "../src/rooms/LobbyRoom.js";
import { GUEST_NAMES, TABLES } from "../src/shared/lobby.js";
import { INVITE_LENGTH, INVITE_MINUTES } from "../src/shared/together.js";
import { colyseus, until } from "./server.js";

const TYPES = ["playAsk", "playAskOver", "playRefused", "playSeat", "invite", "invited", "friendCame", "friendHere", "seat", "refused", "account"];
let people = 0;

async function listen(connection: any, key: string) {
  const got: Record<string, any[]> = Object.fromEntries(TYPES.map((type): [string, any[]] => [type, []]));
  for (const type of TYPES) { connection.onMessage(type, (data: any) => got[type].push(data)); }
  let profile = false;
  connection.onMessage("profile", () => { profile = true; });
  connection.send("profile");
  await until("the profile arrives", () => profile);
  const ask = async (type: string, data: unknown, answer: string) => {
    const before = got[answer].length;
    connection.send(type, data);
    await until(`${type} is answered`, () => got[answer].length > before);
    return got[answer][before];
  };
  return { at: connection, id: connection.sessionId as string, key, got, ask };
}
async function enter(room: any) {
  const key = `a together key for tests ${people++} ${Math.random()}`;
  return listen(await colyseus.connectTo(room, { key, name: GUEST_NAMES[people % GUEST_NAMES.length] }), key);
}
const cafe = async () => await colyseus.createRoom("lobby", {}) as unknown as LobbyRoom;
async function sit(seat: any) {
  const match = await colyseus.sdk.consumeSeatReservation<any>(seat.reservation);
  for (const type of ["hand", "events", "refused", "deck", "reward"]) { match.onMessage(type, () => {}); }
  return match;
}

describe("playing together", () => {
  beforeEach(async () => { await colyseus.cleanup(); });

  it("seats two who agree at one table", async () => {
    const room = await cafe(), ana = await enter(room), ben = await enter(room);
    ana.at.send("playAsk", { guest: ben.id });
    await until("ben is asked", () => ben.got.playAsk.length);
    assert.strictEqual(ben.got.playAsk[0].guest, ana.id);
    ben.at.send("playAnswer", { guest: ana.id, yes: true });
    await until("both get a seat", () => ana.got.playSeat.length && ben.got.playSeat.length);
    const a = await sit(ana.got.playSeat[0]), b = await sit(ben.got.playSeat[0]);
    assert.strictEqual(a.roomId, b.roomId);
    const match = colyseus.getRoomById(a.roomId) as unknown as CafeRoom;
    await until("they choose decks", () => match.state.phase === "choosing");
    assert.strictEqual(room.state.guests.get(ana.id).table, room.state.guests.get(ben.id).table);
    assert.ok(room.state.guests.get(ana.id).table >= 0);
  });

  it("takes a no for a while, and runs out when nobody answers", async () => {
    const room = await cafe(), ana = await enter(room), ben = await enter(room);
    ana.at.send("playAsk", { guest: ben.id });
    await until("ben is asked", () => ben.got.playAsk.length);
    ben.at.send("playAnswer", { guest: ana.id, yes: false });
    await until("ana hears no", () => ana.got.playRefused.length === 1);
    await ana.ask("playAsk", { guest: ben.id }, "playRefused");
    const cleo = await enter(room);
    (room as any).challenges.seconds = 0.1;
    ana.at.send("playAsk", { guest: cleo.id });
    await until("it runs out", () => cleo.got.playAskOver.length && ana.got.playRefused.length === 3);
    assert.match((await cleo.ask("playAnswer", { guest: ana.id, yes: true }, "playRefused")).reason, /too long ago/);
  });

  it("is called off when one of them leaves or sits down", async () => {
    const room = await cafe(), ana = await enter(room), ben = await enter(room);
    ana.at.send("playAsk", { guest: ben.id });
    await until("ben is asked", () => ben.got.playAsk.length);
    await ben.ask("sit", { ticket: 1, table: 0 }, "seat");
    await until("ana hears it", () => ana.got.playRefused.length === 1);
    const cleo = await enter(room);
    cleo.at.send("playAsk", { guest: ana.id });
    await until("ana is asked", () => ana.got.playAsk.length === 1);
    await cleo.at.leave();
    await until("it's gone", () => ana.got.playAskOver.some(({ guest }) => guest === cleo.id));
  });

  it("plays off the floor when the café's tables are taken, and nowhere else", async () => {
    const room = await cafe(), ana = await enter(room), ben = await enter(room);
    for (let i = 0; i < TABLES.length; i++) {
      const match = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
      (room as any).matches[i] = match.roomId;
    }
    ana.at.send("playAsk", { guest: ben.id });
    await until("ben is asked", () => ben.got.playAsk.length);
    ben.at.send("playAnswer", { guest: ana.id, yes: true });
    await until("both get a seat", () => ana.got.playSeat.length && ben.got.playSeat.length);
    const a = await sit(ana.got.playSeat[0]), b = await sit(ben.got.playSeat[0]);
    assert.strictEqual(a.roomId, b.roomId);
    assert.ok(room.state.guests.get(ana.id).away && room.state.guests.get(ben.id).away);
    assert.ok(!(room as any).matches.includes(a.roomId));

    const store = await colyseus.createRoom("store", {}), cleo = await enter(store), dan = await enter(store);
    assert.match((await cleo.ask("playAsk", { guest: dan.id }, "playRefused")).reason, /no table/);
  });

  it("frees the table when someone leaves while it's made", async () => {
    const room = await cafe(), ana = await enter(room), ben = await enter(room);
    ana.at.send("playAsk", { guest: ben.id });
    await until("ben is asked", () => ben.got.playAsk.length);
    const players = (room as any).players as Map<string, string>;
    // ana becomes someone else while the seats are reserved
    const original = (room as any).getUp.bind(room);
    (room as any).getUp = (id: string) => { original(id); players.set(ana.id, "someone else"); };
    ben.at.send("playAnswer", { guest: ana.id, yes: true });
    await until("ben hears it", () => ben.got.playRefused.length);
    assert.strictEqual(ben.got.playSeat.length, 0);
    assert.strictEqual(room.state.guests.get(ben.id).table, -1);
    await until("the table is free again", () => room.state.tables[0].status === "free" && (room as any).matches[0] === "");
  });
});

describe("inviting a friend", () => {
  beforeEach(async () => { await colyseus.cleanup(); });

  it("brings them to the host's café, side by side", async () => {
    const home = await cafe(), ana = await enter(home), ben = await enter(await cafe());
    const { code } = await ana.ask("invite", {}, "invite");
    assert.strictEqual(code.length, INVITE_LENGTH);
    assert.strictEqual((await ana.ask("invite", {}, "invite")).code, code, "the same while it lasts");
    const { reservation } = await ben.ask("joinFriend", { code: code.toLowerCase() }, "invited");
    const arrived = await listen(await colyseus.sdk.consumeSeatReservation(reservation), ben.key);
    assert.strictEqual(arrived.at.roomId, home.roomId);
    await until("both are told", () => ana.got.friendCame.length && arrived.got.friendHere.length);
    assert.strictEqual(arrived.got.friendHere[0].guest, ana.id);
    assert.strictEqual((home as any).players.get(arrived.id), await playerOf(ben.key));
    const a = home.state.guests.get(ana.id), b = home.state.guests.get(arrived.id);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.5);
    assert.strictEqual((await arrived.ask("joinFriend", { code }, "invited")).guest, ana.id, "here already");
    assert.match((await ana.ask("joinFriend", { code }, "invited")).reason, /your own/);
  });

  it("ends with time and when the host leaves", async () => {
    const invite = inviteOf("room", "session", "player", 1000);
    assert.ok(findInvite(invite.code, 2000));
    assert.strictEqual(findInvite(invite.code, 1000 + INVITE_MINUTES * 60_000), null);
    const room = await cafe(), ana = await enter(room);
    await enter(room);
    const ben = await enter(await cafe());
    const { code } = await ana.ask("invite", {}, "invite");
    await ana.at.leave();
    await until("the code is gone", () => !findInvite(code));
    assert.match((await ben.ask("joinFriend", { code }, "invited")).reason, /Nobody/);
  });

  it("refuses a full café and too many wrong codes", async () => {
    const room = await cafe(), ana = await enter(room), ben = await enter(await cafe());
    const { code } = await ana.ask("invite", {}, "invite");
    room.maxClients = 1;
    assert.match((await ben.ask("joinFriend", { code }, "invited")).reason, /full/);
    for (let i = 0; i < MAX_TRIES; i++) { assert.match((await ben.ask("joinFriend", { code: "000000" }, "invited")).reason, /Nobody/); }
    assert.match((await ben.ask("joinFriend", { code }, "invited")).reason, /Too many/);
  });

  it("only comes from the café, and can't be faked", async () => {
    const store = await colyseus.createRoom("store", {}), ana = await enter(store);
    assert.match((await ana.ask("invite", {}, "invite")).reason, /café/);
    const room = await cafe(), host = await enter(room);
    const fake = await colyseus.connectTo(room as any, { key: "a fake key of some twenty letters", pass: `${INVITE_PASS}x`, player: await playerOf(host.key) });
    fake.onMessage("profile", () => {});
    fake.send("profile");
    await until("they're in", () => (room as any).players.has(fake.sessionId));
    assert.notStrictEqual((room as any).players.get(fake.sessionId), await playerOf(host.key));
  });
});
