import assert from "assert";
import { randomBytes } from "node:crypto";

import { loadProfile, playerOf } from "../src/profiles.js";
import { STARTERS, packLook, readLook, type Look } from "../src/shared/look.js";
import { savePlayer } from "../src/storage.js";
import { colyseus, until } from "./server.js";

describe("looks on the floor", () => {
  beforeEach(async () => { await colyseus.cleanup(); });
  const newKey = () => randomBytes(20).toString("hex");

  async function enter(key = newKey()) {
    const floor = await colyseus.sdk.joinOrCreate("lobby", { key }) as any;
    const denied: string[] = [], told = { profile: null as any, account: null as any };
    floor.onMessage("denied", (reason: string) => denied.push(reason));
    floor.onMessage("profile", (profile: any) => { told.profile = profile; });
    floor.onMessage("account", (answer: any) => { told.account = answer; });
    for (const type of ["seat", "refused", "chat"]) { floor.onMessage(type, () => {}); }
    await until("they're in", () => floor.state.guests?.get(floor.sessionId));
    /** What this guest sees another one do. */
    const sees = (id: string) => floor.state.guests.get(id);
    return { key, floor, denied, told, sees, id: floor.sessionId as string };
  }
  const [first, second] = STARTERS;
  const crowned: Look = { ...second, skin: first.skin, wear: { ...second.wear, headwear: { id: "hat-crown" }, top: { id: "top-moon-hoodie", colors: { primary: 0x2a8c86 } } } };

  it("are there from the start, and the same whenever someone comes back", async () => {
    const a = await enter(), b = await enter(), look = b.sees(a.id).look;
    assert.ok(STARTERS.some((starter) => packLook(starter) === look), look);
    await a.floor.leave();
    await until("a is gone", () => !b.sees(a.id));
    const again = await enter(a.key);
    await until("b sees them again", () => b.sees(again.id));
    assert.strictEqual(b.sees(again.id).look, look);
  });

  it("change for everyone once they're paid for, and are still there after coming back", async () => {
    const key = newKey(), player = await playerOf(key);
    await savePlayer(player, { coins: 320, starter: true });
    const a = await enter(key), b = await enter(), before = b.sees(a.id).look;
    a.floor.send("look", crowned);
    await until("they can't have the crown yet", () => a.denied.length === 1);
    assert.strictEqual(b.sees(a.id).look, before);
    a.floor.send("look", { ...crowned, buy: true });
    a.floor.send("look", { ...crowned, wear: { ...crowned.wear, headwear: { id: "hat-wizard" } }, buy: true });
    await until("b sees the crown", () => b.sees(a.id).look === packLook(crowned));
    assert.strictEqual(a.denied.length, 2);
    assert.deepStrictEqual(readLook(b.sees(a.id).look), crowned);
    // who comes later sees it too
    const late = await enter();
    assert.strictEqual(late.sees(a.id).look, packLook(crowned));
    await a.floor.leave();
    await until("a is gone", () => !b.sees(a.id));
    const again = await enter(key);
    assert.strictEqual(again.sees(again.id).look, packLook(crowned));
    const { coins, wardrobe, look } = await loadProfile(player);
    assert.deepStrictEqual([coins, wardrobe, look], [20, ["hat-crown"], crowned]);
  });

  it("don't break on nonsense", async () => {
    const a = await enter(), before = a.sees(a.id).look;
    for (const nothing of [null, 7, "x", [], { wear: { top: { id: "x" } } }] as unknown[]) { a.floor.send("look", nothing); }
    a.floor.send("look", crowned);
    await until("the last one is answered", () => a.denied.length === 1);
    assert.strictEqual(readLook(a.sees(a.id).look).wear.top.id, readLook(before).wear.top.id);
  });

  it("belong to the account: signing out shows the guest's own again", async () => {
    const a = await enter(), b = await enter(), own: Look = { ...first, skin: 0x432822 }, name = `Look${Math.random().toString(36).slice(2, 8)}`;
    a.floor.send("look", own);
    await until("b sees it", () => b.sees(a.id).look === packLook(own));
    a.floor.send("register", { name, password: "a long password" });
    await until("there's an account", () => a.told.account);
    const { key } = a.told.account;
    a.told.account = null;
    a.floor.send("logout", { key, guest: newKey() });
    await until("they're a new guest", () => a.told.account);
    await until("b sees another look", () => b.sees(a.id).look !== packLook(own));
    a.told.account = null;
    a.floor.send("login", { name, password: "a long password" });
    await until("they're back", () => b.sees(a.id).look === packLook(own));
  });

  it("wave and dance for everyone, until they walk off", async () => {
    const a = await enter(), b = await enter(), them = () => b.sees(a.id);
    a.floor.send("emote", "explode");
    a.floor.send("emote", "dance");
    a.floor.send("emote", "wave"); // too soon
    await until("b sees the dance", () => them().emote === "dance");
    assert.strictEqual(them().emotes, 1);
    a.floor.send("walk", { x: 0, z: 1 });
    await until("it ends", () => them().emote === "");
    await new Promise((resolve) => setTimeout(resolve, 850));
    a.floor.send("emote", "nod");
    await until("b sees the nod", () => them().emote === "nod" && them().emotes === 2);
    await until("it's over by itself", () => them().emote === "");
  });
});
