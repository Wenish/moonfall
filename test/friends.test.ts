import assert from "assert";
import { matchMaker } from "colyseus";
import { playerOf } from "../src/profiles.js";
import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import type { LobbyRoom } from "../src/rooms/LobbyRoom.js";
import type { FriendsView } from "../src/shared/friends.js";
import { GUEST_NAMES } from "../src/shared/lobby.js";
import { REGULARS } from "../src/shared/regulars.js";
import { colyseus, until } from "./server.js";

let people = 0, heardEverywhere: string[] = [];
const ids = new Set<string>();

async function listen(connection: any, key: string) {
  const got: { type: string; data: any }[] = [];
  connection.onMessage("*", (type: string | number, data: any) => {
    got.push({ type: String(type), data });
    heardEverywhere.push(JSON.stringify(data ?? null));
  });
  ids.add(await playerOf(key));
  connection.send("profile");
  const of = (type: string) => got.filter((one) => one.type === type).map(({ data }) => data);
  await until("the friends list arrives", () => of("friends").length);
  const view = () => of("friends").at(-1) as FriendsView;
  const ask = async (type: string, data: unknown, answer: string) => {
    const before = of(answer).length;
    connection.send(type, data);
    await until(`${type} is answered`, () => of(answer).length > before);
    return of(answer)[before];
  };
  return { at: connection, id: connection.sessionId as string, key, of, view, ask };
}
async function enter(room: any, key = `a friends key for tests ${++people} ${Math.random()}`) {
  return listen(await colyseus.connectTo(room, { key, name: GUEST_NAMES[people % GUEST_NAMES.length] }), key);
}
const cafe = async () => await colyseus.createRoom("lobby", {}) as unknown as LobbyRoom;
type Guest = Awaited<ReturnType<typeof listen>>;

async function befriend(a: Guest, b: Guest) {
  a.at.send("friendAsk", { guest: b.id });
  await until("b is asked", () => b.view().incoming.length === 1);
  b.at.send("friendAnswer", { id: b.view().incoming[0].id, yes: true });
  await until("they're friends", () => a.view().friends.length === 1 && b.view().friends.length === 1);
  return a.view().friends[0].id;
}
function noIds(...rooms: any[]) {
  const seen = [...heardEverywhere, ...rooms.map((room) => JSON.stringify(room.state.toJSON()))].join("\n");
  for (const id of ids) { assert.ok(!seen.includes(id), "no player id leaves the server"); }
}

describe("friends", () => {
  beforeEach(async () => { heardEverywhere = []; await colyseus.cleanup(); });

  it("asks, answers, tells the other and removes", async () => {
    const room = await cafe(), ana = await enter(room), ben = await enter(room);
    ana.at.send("friendAsk", { guest: ben.id });
    await until("ben hears of it", () => ben.of("friendNews").length && ben.view().incoming.length);
    assert.strictEqual(ben.of("friendNews")[0].kind, "ask");
    assert.strictEqual(ben.view().here[ana.id].relation, "incoming");
    await until("ana sees she asked", () => ana.view().here[ben.id]?.relation === "outgoing");
    ben.at.send("friendAnswer", { id: ben.view().incoming[0].id, yes: true });
    await until("they're friends", () => ana.view().friends.length && ben.view().friends.length);
    assert.strictEqual(ana.view().friends[0].here, ben.id);
    assert.strictEqual(ana.view().friends[0].where, "cafe");
    await until("ana is told", () => ana.of("friendNews").some(({ kind }) => kind === "made"));
    ben.at.send("friendRemove", { id: ben.view().friends[0].id });
    await until("both lists are empty", () => !ana.view().friends.length && !ben.view().friends.length);
    noIds(room);
  });

  it("shows where friends are and brings one over for a match", async () => {
    const one = await cafe(), two = await cafe(), ana = await enter(one), ben = await enter(one);
    const bond = await befriend(ana, ben);
    await ben.at.leave();
    await until("ben is offline", () => ana.view().friends[0].where === "offline");
    assert.strictEqual(ana.view().friends[0].reachable, false);
    const again = await enter(two, ben.key);
    await until("ben is back in another café", () => ana.view().friends[0].where === "cafe" && ana.view().friends[0].here === "");
    const went = await ana.ask("goToFriend", { id: bond, play: true, ticket: 1 }, "wentToFriend");
    assert.strictEqual(went.where, "cafe");
    const there = await listen(await colyseus.sdk.consumeSeatReservation(went.reservation), ana.key);
    assert.strictEqual(there.at.roomId, two.roomId);
    await ana.at.leave();
    await until("ben is asked for a match", () => again.of("playAsk").some(({ guest }) => guest === there.id));
    again.at.send("playAnswer", { guest: there.id, yes: true });
    await until("both get a seat", () => there.of("playSeat").length && again.of("playSeat").length);
    noIds(one, two);
  });

  it("keeps blocked players out of chat, trades and matches until unblocked", async () => {
    const room = await cafe(), ana = await enter(room), ben = await enter(room), cleo = await enter(room);
    await befriend(ana, ben);
    ana.at.send("block", { guest: ben.id });
    await until("ben is blocked", () => ana.view().blocked.length === 1 && !ben.view().friends.length);
    assert.strictEqual(ana.view().friends.length, 0);
    ben.at.send("chat", "hello there");
    await until("cleo hears ben", () => cleo.of("chat").length === 1);
    await ben.ask("playAsk", { guest: ana.id }, "playRefused");
    ben.at.send("tradeAsk", { guest: ana.id });
    assert.strictEqual((await ben.ask("friendAsk", { guest: ana.id }, "friendNews")).kind, "refused");
    assert.strictEqual(ana.of("chat").length, 0);
    assert.strictEqual(ana.of("playAsk").length + ana.of("tradeAsk").length + ana.view().incoming.length, 0);
    ana.at.send("unblock", { id: ana.view().blocked[0].id });
    await until("ben isn't blocked", () => !ana.view().blocked.length);
    ben.at.send("playAsk", { guest: ana.id });
    await until("ana can be asked again", () => ana.of("playAsk").length === 1);
    noIds(room);
  });

  it("lets anyone pick a name, once standing", async () => {
    const room = await cafe(), ana = await enter(room);
    const name = () => room.state.guests.get(ana.id).name, usual = name();
    await ana.ask("nickname", { name: REGULARS.bruno.name }, "denied");
    await ana.ask("nickname", { name: "x" }, "denied");
    ana.at.send("nickname", { name: "Moonwalker 7" });
    await until("ana has her name", () => name() === "Moonwalker 7");
    await ana.ask("sit", { ticket: 1, table: 0 }, "seat");
    ana.at.send("nickname", { name: "Stargazer" });
    await until("it's saved", () => ana.of("profile").at(-1).nickname === "Stargazer");
    assert.strictEqual(name(), "Moonwalker 7");
    ana.at.send("stand");
    await until("she stands", () => name() === "Stargazer");
    ana.at.send("nickname", { name: "" });
    await until("the usual name is back", () => name() === usual);
  });

  it("offers a friendship after a match between two players", async () => {
    const lobby = await cafe(), ana = await enter(lobby), ben = await enter(lobby);
    const match = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    match.pace = 0.02;
    const seats: { client: any; said: any[]; news: any[] }[] = [];
    for (const guest of [ana, ben]) {
      const client = await colyseus.connectTo(match as any, { player: await playerOf(guest.key) }), said: any[] = [], news: any[] = [];
      client.onMessage("*", (type: string | number, data: any) => { heardEverywhere.push(JSON.stringify(data ?? null)); if (type === "friendAfter") { news.push(data); } if (type === "talk") { said.push(data); } });
      seats.push({ client, said, news });
    }
    await until("they play", () => match.state.phase === "playing");
    const [listing] = await matchMaker.query({ roomId: match.roomId });
    const watcher = await colyseus.sdk.consumeSeatReservation<any>(await matchMaker.reserveSeatFor(listing, { spectate: true })), watched: any[] = [];
    watcher.onMessage("*", (type: string | number, data: any) => { if (type === "talk") { watched.push(data); } });
    watcher.send("talk", { line: "gg" });
    seats[0].client.send("talk", { line: "luck" });
    await until("everyone hears ana", () => seats[1].said.length && watched.length);
    assert.deepStrictEqual(watched.map(({ line }) => line), ["luck"]);
    match.match.winner = 0;
    (match as any).end([]);
    await until("ana can ask", () => match.state.phase === "over" && seats[0].news.length);
    assert.strictEqual(seats[0].news[0].relation, "");
    seats[0].client.send("friendAfter");
    await until("ben has a request", () => ben.view().incoming.length === 1 && seats[1].news.at(-1).relation === "incoming");
    await until("ana sees she asked", () => seats[0].news.at(-1).relation === "outgoing");
    noIds(lobby, match);
  });
});
