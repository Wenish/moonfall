import assert from "assert";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { discordApi, isGamePage, whoIs } from "../src/discord.js";
import type { LobbyRoom } from "../src/rooms/LobbyRoom.js";
import { GUEST_NAMES, cleanName, uniqueName } from "../src/shared/lobby.js";
import { colyseus, until } from "./server.js";

const main = `http://localhost:${Number(process.env.TEST_PORT) || 2568}`;

describe("Discord", () => {
  /** A made-up Discord: who each code belongs to. A code works once, like the real ones. */
  const people = new Map<string, { id: string; username: string; global_name: string | null }>();
  const asked: URLSearchParams[] = [];
  let discord: Server, codes = 0;
  const { url } = discordApi, { DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET } = process.env;

  before(async () => {
    const tokens = new Map<string, object>();
    discord = createServer(async (req, res) => {
      let body = "";
      for await (const part of req) { body += part; }
      const answer = (status: number, data: unknown) => { res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data)); };
      if (req.url === "/users/@me") {
        const user = tokens.get(req.headers.authorization?.replace("Bearer ", ""));
        return answer(user ? 200 : 401, user ?? {});
      }
      const form = new URLSearchParams(body), code = form.get("code"), user = people.get(code);
      asked.push(form);
      people.delete(code);
      if (!user || form.get("client_secret") !== "the secret") { return answer(400, { error: "invalid_grant" }); }
      tokens.set(`token of ${code}`, user);
      answer(200, { access_token: `token of ${code}`, token_type: "Bearer" });
    });
    await new Promise<void>((resolve) => discord.listen(0, resolve));
    discordApi.url = `http://localhost:${(discord.address() as AddressInfo).port}`;
    Object.assign(process.env, { DISCORD_CLIENT_ID: "12345", DISCORD_CLIENT_SECRET: "the secret" });
  });
  after(() => {
    discord.close();
    discordApi.url = url;
    for (const [name, value] of Object.entries({ DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET })) { if (value === undefined) { delete process.env[name]; } else { process.env[name] = value; } }
  });
  const codeOf = (id: string, name = "Ana") => { const code = `code-${codes++}`; people.set(code, { id, username: "ana_1", global_name: name }); return code; };

  it("knows whose code it is, once", async () => {
    const code = codeOf("7");
    assert.deepStrictEqual(await whoIs(code, false), { id: "7", name: "Ana" });
    assert.strictEqual(asked.at(-1).get("redirect_uri"), null);
    assert.strictEqual(await whoIs(code, false), null);
    assert.deepStrictEqual(await whoIs(codeOf("8", ""), true), { id: "8", name: "ana_1" }, "without a display name it's the username");
    assert.match(asked.at(-1).get("redirect_uri"), /\/discord\/callback$/);
  });

  it("doesn't bother Discord with what can't be a code", async () => {
    const before = asked.length;
    for (const bad of ["", "a b", "x".repeat(300), null, 5, {}]) { assert.strictEqual(await whoIs(bad, false), null); }
    assert.strictEqual(asked.length, before);
  });

  it("only gives codes to pages with the game", () => {
    const { NODE_ENV } = process.env;
    process.env.NODE_ENV = "production";
    try {
      for (const good of ["https://html-classic.itch.zone", "https://wenish.github.io", "https://me.example"]) { assert.ok(isGamePage(good, "https://me.example"), good); }
      for (const bad of ["https://evil.example", "https://evilitch.zone", "http://html.itch.zone", "https://html.itch.zone/x", "https://itch.zone.evil.example", "http://localhost:5173", "null", "", "*", "javascript:1"]) {
        assert.ok(!isGamePage(bad, "https://me.example"), bad);
      }
    } finally { if (NODE_ENV === undefined) { delete process.env.NODE_ENV; } else { process.env.NODE_ENV = NODE_ENV; } }
  });

  it("sends the window to Discord and the code back to the page that opened it", async () => {
    const get = (path: string) => fetch(`${main}${path}`, { redirect: "manual" });
    const page = "https://html.itch.zone", state = "s".repeat(32);
    const there = await get(`/discord/login?${new URLSearchParams({ origin: page, state })}`);
    const to = new URL(there.headers.get("location"));
    assert.deepStrictEqual([there.status, to.origin, to.pathname], [302, "https://discord.com", "/oauth2/authorize"]);
    assert.deepStrictEqual([to.searchParams.get("client_id"), to.searchParams.get("scope"), to.searchParams.get("redirect_uri")], ["12345", "identify", `${main}/discord/callback`]);
    const back = await get(`/discord/callback?${new URLSearchParams({ code: "</script>", state: to.searchParams.get("state") })}`), html = await back.text();
    assert.strictEqual(back.status, 200);
    assert.ok(html.includes(`"state":"${state}"`) && html.includes(`"${page}"`));
    assert.strictEqual(html.split("</script>").length, 2, "nothing in the address gets out of the script");
    for (const path of [`/discord/login?origin=https://evil.example&state=${state}`, "/discord/login", "/discord/callback", `/discord/callback?code=a&state=${state}.${Buffer.from("https://evil.example").toString("base64url")}`]) {
      assert.strictEqual((await get(path)).status, 400, path);
    }
  });

  it("makes names that fit and can't be mixed up", () => {
    assert.strictEqual(cleanName(" a\u202eb "), "ab");
    assert.strictEqual(cleanName("x".repeat(40)).length, 20);
    assert.strictEqual(cleanName("\u200b"), "Discord guest");
    assert.strictEqual(uniqueName("Ana", ["Ana", "Ana 2"]), "Ana 3");
    assert.strictEqual(uniqueName("Barista Bot", []), "Barista Bot 2");
    assert.strictEqual(uniqueName("Mochi", []), "Mochi 2", "a dessert belongs to a guest");
  });

  describe("in the café", () => {
    beforeEach(async () => { await colyseus.cleanup(); });
    let count = 0;
    const fresh = () => `${count++}${Date.now()}`;
    const newKey = () => `a secret key for discord ${fresh()}`;

    async function enter(room: LobbyRoom, key = newKey(), options = {}) {
      const lobby = await colyseus.connectTo(room as any, { key, ...options }) as any;
      const accounts: any[] = [], seats: any[] = [];
      let profile: any;
      lobby.onMessage("account", (answer: any) => { accounts.push(answer); });
      lobby.onMessage("profile", (answer: any) => { profile = answer; });
      lobby.onMessage("seat", (seat: any) => { seats.push(seat); });
      lobby.send("profile");
      await until("the profile arrives", () => profile);
      const ask = async (type: string, data: object) => {
        const before = accounts.length;
        lobby.send(type, data);
        await until("the door answers", () => accounts.length > before);
        return accounts[before];
      };
      const sit = async () => {
        lobby.send("sit", { table: 0, ticket: 1 });
        await until("a seat is given", () => seats.length);
        const match = await colyseus.sdk.consumeSeatReservation<any>(seats[0].reservation);
        for (const type of ["hand", "events", "refused", "deck"]) { match.onMessage(type, () => {}); }
        return match;
      };
      return { lobby, key, ask, sit, profile: () => profile, name: () => room.state.guests.get(lobby.sessionId).name };
    }
    const create = async () => await colyseus.createRoom("lobby", {}) as unknown as LobbyRoom;

    it("keeps what a guest has, shows their Discord name, and finds them again from anywhere", async () => {
      const room = await create(), id = fresh();
      assert.strictEqual(room.state.discord, true);
      const a = await enter(room, newKey(), { name: "Mochi" });
      a.lobby.send("starter", { planets: ["cindra", "nocthra"] });
      await until("the deck is there", () => a.profile().starter);
      const first = await a.ask("discord", { code: codeOf(id) });
      assert.ok(first.claimed && first.profile.starter);
      assert.strictEqual(first.profile.discord, "Ana");
      assert.strictEqual(a.name(), "Ana");
      const again = await a.ask("discord", { code: codeOf(id), key: first.key });
      assert.strictEqual(again.key, first.key, "a login that's theirs is kept");

      const b = await enter(room);
      const other = await b.ask("discord", { code: codeOf(id, "Ana Maria") });
      assert.ok(!other.claimed && other.profile.starter, "the same collection");
      assert.strictEqual(b.name(), "Ana Maria");
      assert.strictEqual((await enter(room, other.key)).name(), "Ana Maria 2", "the key is enough, and names stay unique");
      assert.ok(!JSON.stringify([room.state.toJSON(), first, other]).includes(id), "nobody is told the id");

      const out = await a.ask("logout", { key: first.key, guest: newKey() });
      assert.strictEqual(out.profile.discord, null);
      assert.strictEqual(a.name(), "Mochi", "back to the dessert");
      const bad = await a.ask("discord", { code: "made-up" });
      assert.ok(bad.error && !bad.key);
    });

    it("gives one collection to someone who signs in for the first time in two browsers at once", async () => {
      const room = await create(), id = fresh();
      const [a, b] = [await enter(room), await enter(room)];
      const both = await Promise.all([a, b].map((one) => one.ask("discord", { code: codeOf(id) })));
      assert.deepStrictEqual(both.map(({ error }) => error), [undefined, undefined]);
      assert.strictEqual(both.filter(({ claimed }) => claimed).length, 1);
    });

    it("joins an account with a password, but never two collections", async () => {
      const room = await create(), id = fresh();
      const name = `Dis${Date.now() % 1e6}`, password = "correct horse";
      const a = await enter(room);
      const { key } = await a.ask("register", { name, password });
      const linked = await a.ask("discord", { code: codeOf(id), key });
      assert.deepStrictEqual([linked.profile.account, linked.profile.discord, linked.key, linked.claimed], [name, "Ana", key, false]);
      const b = await enter(room);
      assert.strictEqual((await b.ask("discord", { code: codeOf(id) })).profile.account, name);
      const c = await enter(room);
      await c.ask("register", { name: `${name}c`, password });
      assert.match((await c.ask("discord", { code: codeOf(id) })).error, /own collection/);
      const next = await b.ask("discord", { code: codeOf(fresh(), "Bo") });
      assert.deepStrictEqual([next.profile.account, next.profile.discord, next.claimed], [null, "Bo", false], "someone else on this browser");
    });

    it("plays under the Discord name, also after a reload, and lets nobody else use it", async () => {
      const room = await create();
      const a = await enter(room), b = await enter(room);
      const { key } = await a.ask("discord", { code: codeOf(fresh()) });
      const match = await a.sit();
      await b.sit();
      await until("the match starts", () => match.state.phase === "playing");
      assert.deepStrictEqual([...match.state.sides].map((s: any) => s.name), ["Ana", b.name()]);
      await a.lobby.leave();
      await until("a left the floor", () => room.state.guests.size === 1);
      const thief = await enter(room, newKey(), { match: match.roomId, name: "Ana" });
      assert.ok(GUEST_NAMES.includes(thief.name()));
      const back = await enter(room, key, { match: match.roomId });
      assert.strictEqual(back.name(), "Ana");
      assert.strictEqual(room.state.guests.get(back.lobby.sessionId).table, 0);
      const cafe = await colyseus.sdk.create("cafe", { name: "Ana" }) as any;
      await until("the state arrives", () => cafe.state.sides?.length === 2);
      assert.ok(GUEST_NAMES.includes(cafe.state.sides[0].name));
    });
  });
});
