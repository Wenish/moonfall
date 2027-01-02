// Takes pictures of the real game in its important states, for looking at them side by side with the ones in
// Documentation/ArtDirection/images: node scripts/art/gallery/states.mjs <folder> [cafe] [decks] [pulled] [trade] [grade] [home] [match] [doctor] [damaged] [aims] [gears] [hand] [herder] [outlaws] [gambles] [echoes] [entrances] [together] [avatars] [wardrobe] [journey] [parcels] [rebuild] [night] [pair] [social]
// Two browsers play on a server of their own, whose database is in memory, with coins and cards to look at.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { matchMaker } from "colyseus";

const [out = ".smoke/states", ...only] = process.argv.slice(2);
const wants = (part) => only.length === 0 || only.includes(part);
mkdirSync(out, { recursive: true });
Object.assign(process.env, { DATABASE_URL: "", STATE_DIRECTORY: "" }); // never the real one

const BROWSER = { channel: "chrome" };
/** SHARP=2 for a close look. */
const WIDTH = 1280, HEIGHT = 720, SHARP = Number(process.env.SHARP ?? 1);
/** Where the cards over the head of the one with the booster are, for "pulled". */
const PULLED = { x: 688, y: 253, phone: { x: 147, y: 348 } };

const server = await createServer({ server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const { port } = server.httpServer.address();
const { CARDS } = await server.ssrLoadModule("/src/shared/cards.ts");
const { CAFE_LIFT } = await server.ssrLoadModule("/src/shared/lobby.ts");
const { STORE, doorOf, inRoom } = await server.ssrLoadModule("/src/shared/home.ts");
const { SHOWROOMS, STORE_COUNTER } = await server.ssrLoadModule("/src/shared/store.ts");
/** Puts everyone in the store on a tile, one beside the other. */
const standInStore = (store, x, z) => [...store.walkers].forEach(([id, walker], i) => { const spot = inRoom(STORE, x + i * 0.6, z); for (const one of [walker, store.state.guests.get(id)]) { Object.assign(one, spot); } });
const { freshProfile, starterDeck, addCopy, putDeck } = await server.ssrLoadModule("/src/shared/collection.ts");

/** A guest with a starter deck, coins, and one or two of most cards, some of them worn and some graded. */
async function guest(session, planets, change = () => {}) {
  const profile = { ...freshProfile(), starter: true, coins: 5000, packs: 2, stamps: 3 };
  Object.keys(CARDS).forEach((id, i) => {
    if (i % 5 === 4) { return; }
    for (let n = 0; n <= i % 2; n++) { addCopy(profile, id, { id: i * 10 + n, grade: 1 + ((i * 7 + n * 3) % 10), graded: i % 3 === 0 }); }
  });
  const cards = starterDeck(planets);
  putDeck(profile, { id: 1, name: "Starter deck", cards, energy: [] });
  for (const id of cards) { while ((profile.cards[id] ?? 0) < 2) { addCopy(profile, id, { id: 9000 + Math.floor(Math.random() * 1000), grade: 8, graded: false }); } }
  change(profile);
  // through the room they're in: the server has its own copy of every module, so also of the database
  const { room } = floor();
  await room.change(room.clients.getById(session), (own) => { Object.assign(own, profile); });
}

const browser = await chromium.launch({ ...BROWSER, args: ["--enable-unsafe-swiftshader", "--enable-gpu", ...(process.platform === "darwin" ? ["--use-angle=metal"] : []), "--mute-audio"] });
const problems = [];
async function open(n, planets, change, phone) {
  const key = String(n).repeat(48).slice(0, 48);
  const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: SHARP });
  await context.addInitScript((guest) => localStorage.setItem("moonhold-key", JSON.stringify({ guest })), key);
  const page = await context.newPage();
  page.on("pageerror", (err) => problems.push(`${n}: ${err.message}`));
  page.on("console", (msg) => { if (msg.type() === "error" && !msg.location().url.includes("favicon")) { problems.push(`${n}: ${msg.text()} ${msg.location().url}`); } });
  await page.goto(`http://localhost:${port}/`);
  await page.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 120_000 });
  if (planets) { await guest([...floor().room.clients].at(-1).sessionId, planets, change); } // without any, it's someone who comes back
  await page.waitForTimeout(1500);
  return page;
}
const shot = async (page, name) => { await page.screenshot({ path: join(out, `${name}.png`) }); console.log("Saved", name); };
/** The café floor and who stands on it, in the order they came. */
const floor = () => {
  const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms ?? []].find(({ name }) => name === "lobby")?.roomId);
  return { room, stand(...places) { room.clients.forEach(({ sessionId }, i) => { if (places[i]) { const [x, z] = places[i]; Object.assign(room.walkers.get(sessionId), { x, z }); Object.assign(room.state.guests.get(sessionId), { x, z }); } }); } };
};
/** More guests on the café's floor, in its own looks and then in ones put together by chance. The first six sit. */
async function crowd(room, count) {
  const { STARTERS, packLook, randomLook } = await server.ssrLoadModule("/src/shared/look.ts"), { WARDROBE } = await server.ssrLoadModule("/src/shared/wardrobe.ts");
  const { TABLES, chairSpot } = await server.ssrLoadModule("/src/shared/lobby.ts"), near = TABLES.map(({ x, z }, i) => ({ i, far: Math.hypot(x, z - 2.5) })).sort((a, b) => a.far - b.far);
  const [first] = room.state.guests.values(), looks = [];
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < count; i++) {
    const one = new first.constructor(), n = i - 6;
    Object.assign(one, { name: `Guest ${i + 1}`, x: -1.6 + (n % 4) * 1.05, z: 0.5 + Math.floor(n / 4) * 1.35, look: packLook(i < STARTERS.length ? STARTERS[i] : randomLook(Object.keys(WARDROBE), random)) });
    if (i < 6) { Object.assign(one, { table: near[i >> 1].i, chair: i % 2, ...chairSpot(near[i >> 1].i, i % 2) }); }
    room.state.guests.set(`crowd-${i}`, one);
    looks.push(one);
  }
  return looks;
}
const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); await page.waitForTimeout(400); };
const drag = async (page, from, to) => {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 });
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
};

/** Finds the game's stage, as `seenStage` in the page, to read what's on the canvas. */
const seeStage = (page) => page.evaluate(async () => {
  if (!globalThis.seenStage) {
    const url = performance.getEntriesByType("resource").map(({ name }) => name).find((name) => /\/pixi__js\.js/.test(name));
    const { EventBoundary } = await import(url), map = EventBoundary.prototype.mapEvent;
    EventBoundary.prototype.mapEvent = function (...args) { globalThis.seenStage ??= this.rootTarget; EventBoundary.prototype.mapEvent = map; return map.apply(this, args); };
    const canvas = document.querySelector("canvas");
    for (let i = 0; i < 40 && !globalThis.seenStage; i++) {
      canvas.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, isPrimary: true, pointerId: 1, pointerType: "mouse", clientX: 2, clientY: 2 }));
      await new Promise((done) => setTimeout(done, 50));
    }
    if (!globalThis.seenStage) { throw new Error(`no stage from ${url}`); }
  }
});

try {
  if (wants("cafe")) {
    const loading = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    await loading.goto(`http://localhost:${port}/`, { waitUntil: "commit" });
    await loading.waitForTimeout(500);
    await shot(loading, "loading");
    await loading.close();
    const page = await open(1, ["vitrix", "cindra"]);
    await shot(page, "cafe");
    await page.mouse.click(WIDTH - 145, HEIGHT - 49);
    await page.waitForTimeout(2500);
    await shot(page, "collection");
    await page.mouse.click(420, 330);
    await page.waitForTimeout(1000);
    await shot(page, "collection-card");
    await page.keyboard.press("Escape");
    await page.mouse.click(WIDTH - 360, 44);
    await page.waitForTimeout(700);
    await shot(page, "account");
    await page.keyboard.press("Escape");
    await page.mouse.click(WIDTH - 471, 44);
    await page.waitForTimeout(500);
    await shot(page, "sound");
    await page.keyboard.press("Escape");
    await hold(page, "KeyW", 2600);
    await shot(page, "cashier");
    await page.keyboard.press("Space");
    await page.waitForTimeout(900);
    await shot(page, "boosters");
    await page.keyboard.press("Space");
    await page.waitForTimeout(2200);
    await shot(page, "booster-closed");
    await page.keyboard.press("Space");
    await page.waitForTimeout(1500);
    await page.keyboard.press("Space");
    await page.waitForTimeout(2500);
    await shot(page, "booster-open");
    await page.close();
  }
  if (wants("night")) {
    // The Long Night: from the airlock into a fight, with someone who watches on a large screen and someone on a phone
    const { GATE } = await server.ssrLoadModule("/src/shared/lobby.ts"), { roads } = await server.ssrLoadModule("/src/shared/night.ts"), { nextAction } = await server.ssrLoadModule("/src/shared/bot.ts"), { activeSeat } = await server.ssrLoadModule("/src/shared/rules.ts");
    const { engravingsFor } = await server.ssrLoadModule("/src/shared/engravings.ts");
    const { BOOK } = await server.ssrLoadModule("/src/shared/nightBook.ts");
    const veteran = (profile) => { profile.night = { level: 4, beaten: [0, 1, 2], wins: 4, bonus: "", lanterns: ["lamp-moth", "lamp-paper", "lamp-hollow"], dawns: { "lamp-cafe": 2, "lamp-moth": 0 }, seen: BOOK.flatMap(({ entries }) => entries.filter((_, i) => i % 3 !== 1)), felled: { nest: 4, enkai: 1 } }; };
    const player = await open(13, ["cindra", "vitrix"], veteran), viewer = await open(14, ["vitrix", "nocthra"], veteran), phone = await open(15, ["mosshara", "cindra"], veteran, true);
    const all = async (name) => { await Promise.all([viewer, phone].map((page) => page.waitForTimeout(900))); await Promise.all([shot(player, `night-${name}`), shot(viewer, `night-${name}-watched`), shot(phone, `night-${name}-phone`)]); };
    const press = async (page, x, y) => { await page.mouse.click(x, y); await page.waitForTimeout(400); };
    floor().stand([GATE.x, GATE.z], [GATE.x - 0.1, GATE.z + 0.4], [GATE.x - 0.1, GATE.z - 0.4]);
    await player.waitForTimeout(1200);
    await shot(player, "night-airlock");
    for (const page of [player, phone]) { await page.keyboard.press("Space"); }
    await player.waitForTimeout(900);
    await shot(player, "night-gate");
    await shot(phone, "night-gate-phone");
    // the longest texts of a lantern: one they have, and how to open one they don't
    for (const [name, x] of [["paper", 466], ["locked", 532]]) { await player.mouse.click(x, 487); await player.mouse.move(850, 400); await player.waitForTimeout(400); await shot(player, `night-gate-${name}`); }
    await player.mouse.click(267, 487);
    for (const [name, x] of [["book", 727], ["book-foes", 712], ["book-spirits", 566], ["book-encounters", 858]]) { await player.mouse.click(x, name === "book" ? 40 : 235); await player.waitForTimeout(500); await shot(player, `night-gate-${name}`); }
    await phone.touchscreen.tap(272, 64);
    await phone.waitForTimeout(500);
    await shot(phone, "night-gate-book-phone");
    await player.mouse.click(456, 117);
    await player.waitForTimeout(400);
    await player.keyboard.press("Space");
    const run = () => matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "night")?.roomId);
    for (let i = 0; i < 80 && !run()?.run; i++) { await player.waitForTimeout(100); }
    await viewer.keyboard.press("Space");
    await viewer.waitForTimeout(900);
    await press(viewer, 643, 40);
    await phone.touchscreen.tap(213, 64);
    await phone.waitForTimeout(500);
    await shot(viewer, "night-watch");
    await shot(phone, "night-watch-phone");
    await press(viewer, 562, 306);
    await phone.touchscreen.tap(300, 409);
    const room = run(), me = room.clients[0], does = (what, data) => room.messages[what](me, data);
    room.pace = 0.5;
    await all("charm");
    does("decide", { pick: 0 });
    // something engraved on every card, to see it in the hand and on who's on the table
    const [traveller] = room.run.crew;
    traveller.marks = [...new Set(traveller.deck)].map((card, i) => `${card} ${["bright", ...engravingsFor(card).slice(1)][i % engravingsFor(card).length]}`);
    await all("map");
    does("travel", { lane: roads(room.run)[0] });
    await all("foe");
    await player.keyboard.press("Space");
    const play = async (until) => {
      for (let i = 0; i < 400 && !until(); i++) {
        if (room.state.phase === "playing" && activeSeat(room.match) === 0) { const next = nextAction(room.match, 0); if (next) { room.perform(0, next); } else if (room.match.showdown) { room.perform(0, { type: "pass" }); } else { room.resolveTurn(); } }
        await player.waitForTimeout(60);
      }
    };
    await play(() => room.match.round > 2 && room.match.monsters.length > 2);
    await all("fight");
    await player.mouse.move(640, 700);
    await player.waitForTimeout(600);
    await shot(player, "night-engraved");
    await player.mouse.move(640, 200);
    room.match.sides[0].score = room.match.sides[0].goal - 1;
    await play(() => room.state.phase === "travelling");
    await all("reward");
    Object.assign(room.run, { over: "lost", light: 0 });
    room.afterMatch();
    room.store();
    await all("end");
    await me.leave();
    await viewer.waitForTimeout(1500);
    await shot(viewer, "night-gone");
    // the next scene puts guests in their places by the order they came
    await Promise.all([player, phone, viewer].map((page) => page.close()));
    await new Promise((done) => { setTimeout(done, 1000); });
  }
  if (wants("pair")) {
    // The Long Night for two: they find each other at the airlock, one on a large screen and one on a phone, and someone watches
    const { GATE } = await server.ssrLoadModule("/src/shared/lobby.ts"), { roads } = await server.ssrLoadModule("/src/shared/night.ts"), { nextAction } = await server.ssrLoadModule("/src/shared/bot.ts"), { activeSeat } = await server.ssrLoadModule("/src/shared/rules.ts");
    const one = await open(16, ["cindra", "vitrix"]), other = await open(17, ["vitrix", "nocthra"], undefined, true), viewer = await open(18, ["mosshara", "cindra"]);
    const all = async (name) => { await viewer.waitForTimeout(900); await Promise.all([shot(one, `pair-${name}`), shot(other, `pair-${name}-phone`), shot(viewer, `pair-${name}-watched`)]); };
    floor().stand([GATE.x, GATE.z], [GATE.x - 0.1, GATE.z + 0.4], [GATE.x - 0.1, GATE.z - 0.4]);
    await one.waitForTimeout(1200);
    await one.keyboard.press("Space");
    await one.waitForTimeout(700);
    await one.mouse.click(555, 40);
    await one.waitForTimeout(700);
    await shot(one, "pair-gate");
    await one.keyboard.press("Space");
    await one.waitForTimeout(700);
    await shot(one, "pair-looking");
    await shot(viewer, "pair-airlock");
    await other.keyboard.press("Space");
    await other.waitForTimeout(700);
    await other.touchscreen.tap(140, 64);
    await other.waitForTimeout(700);
    await shot(other, "pair-gate-phone");
    await other.touchscreen.tap(300, 692);
    const run = () => matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "night")?.roomId);
    for (let i = 0; i < 80 && !run()?.travellers.every(({ id }) => id); i++) { await one.waitForTimeout(100); }
    await viewer.keyboard.press("Space");
    await viewer.waitForTimeout(700);
    await viewer.mouse.click(643, 40);
    await viewer.waitForTimeout(500);
    await shot(viewer, "pair-watch");
    await viewer.mouse.click(562, 306);
    const room = run(), does = (who, what, data) => room.messages[what](room.clients.getById(room.travellers[who].id), data);
    room.pace = 0.5;
    await viewer.waitForTimeout(1200);
    // one picks something without taking it, and the other looks on, puts it away and opens it again
    await one.mouse.click(640, 400);
    await all("charm");
    await other.touchscreen.tap(86, 630);
    await other.waitForTimeout(500);
    await shot(other, "pair-closed-phone");
    await other.touchscreen.tap(312, 819);
    await other.waitForTimeout(500);
    await shot(other, "pair-opened-phone");
    does(0, "decide", { pick: 0 });
    await one.waitForTimeout(300);
    const ways = roads(room.run);
    does(1, "travel", { lane: ways[0] });
    does(0, "travel", { lane: ways.at(-1) });
    await all("ways");
    does(1, "travel", { lane: ways.at(-1) });
    await one.waitForTimeout(900);
    for (const page of [one, other]) { await page.keyboard.press("Space"); }
    const play = async (until) => {
      for (let i = 0; i < 400 && !until(); i++) {
        if (room.state.phase === "playing" && activeSeat(room.match) === 0) { const next = nextAction(room.match, 0); if (next) { room.perform(0, next); } else if (room.match.showdown) { room.perform(0, { type: "pass" }); } else { room.resolveTurn(); } }
        await one.waitForTimeout(60);
      }
    };
    await play(() => room.match.round === 3 && room.state.phase === "playing" && room.match.turn === 0);
    await all("first");
    await play(() => room.match.round === 4 && room.state.phase === "playing" && room.match.turn === 0 && room.state.plays.at(-1).by);
    await all("second");
    room.match.sides[0].score = room.match.sides[0].goal - 1;
    await play(() => room.state.phase === "travelling");
    await all("reward");
    does(0, "decide", { pick: 0 });
    await one.waitForTimeout(600);
    await shot(one, "pair-waits");
    room.clients.getById(room.travellers[0].id).leave(4000);
    await other.waitForTimeout(600);
    await shot(other, "pair-parted-phone");
  }
  if (wants("avatars")) {
    // guests in every situation: they drink, sit, walk, open boosters and say things without words
    const page = await open(12, ["vitrix", "cindra"]), { room } = floor(), me = room.state.guests.get([...room.clients].at(-1).sessionId);
    const looks = await crowd(room, 14), close = async (name) => { await page.screenshot({ path: join(out, `avatars-${name}.png`), clip: { x: 190, y: 190, width: 800, height: 420 } }); console.log("Saved", name); };
    floor().stand([0.25, 3.9]);
    await page.waitForTimeout(1200);
    await shot(page, "avatars-cafe");
    // a walk is only seen while they move
    const walkers = looks.filter(({ table }) => table === -1), from = walkers.map(({ x }) => x);
    for (let i = 0; i < 22; i++) { walkers.forEach((one, n) => { one.x = from[n] + (n % 2 ? -1 : 1) * i * 0.11; }); await page.waitForTimeout(33); }
    await close("walk");
    walkers.forEach((one, n) => { one.x = from[n]; });
    Object.assign(me, { coffee: 3, drink: "cappuccino", sips: 3 });
    looks.forEach((one, i) => { if (i % 2) { Object.assign(one, { coffee: 3, drink: i % 4 === 1 ? "espresso" : "cappuccino", sips: 2 }); } else if (one.table === -1) { one.pack = "vitrix"; } });
    await page.waitForTimeout(1500);
    await close("coffee");
    for (const one of [me, ...looks]) { if (one.coffee) { one.sips--; } }
    await page.waitForTimeout(600);
    await close("sip");
    for (const one of [me, ...looks]) { Object.assign(one, { coffee: 0, pack: "" }); }
    for (const emote of ["wave", "cheer", "laugh", "dance", "clap", "nod"]) {
      for (const one of [me, ...looks]) { Object.assign(one, { emote, emotes: one.emotes + 1 }); }
      await page.waitForTimeout(650);
      await close(emote);
    }
    for (const one of looks) { one.emote = ""; }
  }
  if (wants("wardrobe")) {
    // every group of the wardrobe, then one with something to buy, on a large screen and on phones both ways
    const poor = (profile) => { profile.coins = 200; };
    const page = await open(14, ["vitrix", "cindra"], poor), phone = await open(15, ["mosshara", "nocthra"], undefined, true), flat = await open(16, ["vitrix", "cindra"], undefined, true);
    await flat.setViewportSize({ width: 844, height: 390 });
    const all = [[page, ""], [phone, "-phone"], [flat, "-flat"]], each = async (name, wait) => { await page.waitForTimeout(wait); await Promise.all(all.map(([one, end]) => shot(one, `wardrobe-${name}${end}`))); };
    floor().stand([-1.2, 1.4], [0.2, 2.2], [1.5, 1.4]);
    await page.mouse.click(925, 671);
    await each("button", 600);
    await page.mouse.click(925, 671);
    await Promise.all(all.map(([one]) => one.keyboard.press("KeyC")));
    await each("hair", 2500);

    const left = 490, tab = 87.5, tabs = ["body", "hair", "hats", "face", "tops", "pants", "shoes", "extras"];
    for (const [i, name] of tabs.entries()) { if (name === "hair") { continue; } await page.mouse.click(left + 40 + i * tab, 101); await page.waitForTimeout(name === "body" ? 900 : 2000); await shot(page, `wardrobe-${name}`); }
    await page.mouse.click(1159, 484);
    await page.waitForTimeout(2000);
    await shot(page, "wardrobe-extras-more");
    await page.mouse.click(left + 53 + 5 * 116, 185); // the orbiting planet
    await page.waitForTimeout(1500);
    await shot(page, "wardrobe-effect");
    await page.mouse.click(left + 53 + 5 * 116, 185);
    await page.waitForTimeout(400);
    // something that isn't theirs yet, in another color, seen from behind and from close by
    await page.mouse.click(left + 40 + 4 * tab, 101);
    await page.waitForTimeout(500);
    await page.mouse.click(left + 53 + 3 * 116, 128 + 50 + 2 * 108);
    await page.waitForTimeout(400);
    await page.mouse.click(left + 300, 524);
    await drag(page, [160, 300], [420, 300]);
    await page.waitForTimeout(700);
    await shot(page, "wardrobe-buy");
    await page.mouse.click(left + 540, 655);
    await page.waitForTimeout(1200);
    await shot(page, "wardrobe-worn");
  }
  if (wants("journey")) {
    // one guest changes everything about them, while others watch, come later, and see them leave and come back
    const { readLook, packLook } = await server.ssrLoadModule("/src/shared/look.ts"), { wearFor, SLOTS } = await server.ssrLoadModule("/src/shared/wardrobe.ts");
    const check = (what, right) => { console.log(right ? "  yes " : "  NO  ", what); if (!right) { problems.push(`journey: ${what}`); } };
    const a = await open(17, ["vitrix", "cindra"], (profile) => { profile.coins = 500; }), b = await open(18, ["mosshara", "nocthra"]), { room } = floor();
    const newest = () => [...room.clients].at(-1).sessionId, is = (session) => room.state.guests.get(session)?.look;
    const spot = () => { [...room.clients].forEach(({ sessionId }, i) => { const at = { x: -0.9 + i * 0.8, z: 3 }; Object.assign(room.walkers.get(sessionId), at); Object.assign(room.state.guests.get(sessionId), at); }); };
    spot();
    const tab = async (name) => { await a.mouse.click(530 + 87.5 * ["body", "hair", "hats", "face", "tops", "pants", "shoes", "extras"].indexOf(name), 101); await a.waitForTimeout(500); };
    const tile = async (n) => { await a.mouse.click(543 + 116 * (n % 6), 185 + 108 * Math.floor(n / 6)); await a.waitForTimeout(350); };
    const place = (slot, id) => wearFor(slot).findIndex((wear) => wear.id === id) + (slot === "hair" || slot === "headwear" ? 1 : 0); // "none" comes first
    const extras = SLOTS.slice(SLOTS.indexOf("clip")).flatMap((slot) => wearFor(slot).map(({ id }) => id));
    const before = new Map([...room.clients].map(({ sessionId }) => [sessionId, is(sessionId)]));
    await a.waitForTimeout(600);
    await shot(b, "journey-1-before");
    await a.keyboard.press("KeyC");
    await a.waitForTimeout(2500);
    await tab("body");
    await a.mouse.click(833, 290);
    await a.mouse.click(1030, 535);
    await tab("hair"); await tile(place("hair", "hair-ponytail"));
    await a.mouse.click(547, 564); // lavender
    await tab("hats"); await tile(place("headwear", "hat-beanie"));
    await tab("face"); await tile(place("face", "face-playful"));
    await tab("tops"); await tile(place("top", "top-hoodie"));
    await tab("pants"); await tile(place("pants", "pants-wide"));
    await tab("shoes"); await tile(place("shoes", "shoes-slip-on"));
    await tab("extras");
    let page = 0;
    for (const id of ["glasses-round", "neck-scarf", "back-moon", "hand-wristband"]) {
      const n = extras.indexOf(id);
      while (page < Math.floor(n / 18)) { await a.mouse.click(1159, 484); await a.waitForTimeout(400); page++; } // next page
      await tile(n % 18);
    }
    await drag(a, [330, 300], [190, 300]);
    await a.waitForTimeout(500);
    await shot(a, "journey-2-wardrobe");
    check("nothing changes for others before it's saved", [...before].every(([session, look]) => is(session) === look));
    await a.mouse.click(1030, 655);
    await a.waitForTimeout(1200);
    const [mine] = [...before].find(([session, look]) => is(session) !== look) ?? [], look = readLook(is(mine) ?? "");
    const wears = Object.fromEntries(Object.entries(look.wear).map(([slot, { id }]) => [slot, id]));
    const wanted = { hair: "hair-ponytail", headwear: "hat-beanie", face: "face-playful", top: "top-hoodie", pants: "pants-wide", shoes: "shoes-slip-on", eyes: "glasses-round", neck: "neck-scarf", back: "back-moon", hand: "hand-wristband" };
    check("everything picked is worn, at the same time", Object.entries(wanted).every(([slot, id]) => wears[slot] === id));
    check("body, skin and hair color are saved", look.body === "feminine" && look.skin === 0x74432f && look.wear.hair.colors?.primary === 0xa274dc);
    const purse = async (session) => { let coins; await room.change(room.clients.getById(session), (profile) => { coins = profile.coins; }); return coins; };
    check("it cost 230 coins", (await purse(mine)) === 270);
    await shot(a, "journey-3-saved");
    await shot(b, "journey-4-others-see-it");
    const late = await open(19, ["mosshara", "cindra"]);
    spot();
    await late.waitForTimeout(900);
    await shot(late, "journey-5-who-came-later");
    await a.context().close();
    await b.waitForTimeout(1500);
    check("they're gone", !room.state.guests.has(mine));
    await shot(b, "journey-6-left");
    const back = await open(17), again = newest();
    check("they come back as they were, with their coins", is(again) === packLook(look) && (await purse(again)) === 270);
    spot();
    await b.waitForTimeout(900);
    await shot(b, "journey-7-back");
    await back.keyboard.press("KeyC");
    await back.waitForTimeout(2000);
    await back.mouse.click(530 + 87.5 * 4, 101);
    await back.waitForTimeout(500);
    await back.mouse.click(543, 185);
    await back.waitForTimeout(500);
    await shot(back, "journey-8-something-else");
    await back.mouse.click(811, 655); // Cancel
    await back.waitForTimeout(900);
    check("after Cancel they still look the same", is(again) === packLook(look));
    await shot(back, "journey-9-cancelled");
    for (const [key, emote] of [["Digit1", "wave"], ["Digit4", "dance"]]) {
      await back.keyboard.press(key);
      await b.waitForTimeout(700);
      check(`others get the ${emote}`, room.state.guests.get(again).emote === emote);
      await shot(b, `journey-10-${emote}`);
      await b.waitForTimeout(2500);
    }
  }
  if (wants("decks")) {
    const more = (profile) => {
      const rares = Object.values(CARDS).filter((card) => card.type !== "energy" && !card.altOf && (!card.planet || ["mosshara", "nocthra"].includes(card.planet)) && profile.cards[card.id] && !profile.decks[0].cards.includes(card.id));
      putDeck(profile, { id: 2, name: "Moss & Moonlight", cards: rares.slice(-23).map(({ id }) => id), energy: [] });
      putDeck(profile, { id: 3, name: "An unfinished idea", cards: ["vitrix-ninja", "vitrix-koi"].filter((id) => profile.cards[id]), energy: [] });
      profile.current = 2;
    };
    const page = await open(1, ["vitrix", "cindra"], more), phone = await open(2, ["vitrix", "cindra"], more, true);
    await page.mouse.click(WIDTH - 145, HEIGHT - 49);
    await page.waitForTimeout(2500);
    await shot(page, "decks");
    await page.mouse.click(600, 250);
    await page.waitForTimeout(2500);
    await shot(page, "decks-open");
    await page.mouse.click(1106, 597); // Edit deck
    await page.waitForTimeout(3000);
    await shot(page, "decks-editor");
    await page.mouse.move(1080, 230);
    await page.waitForTimeout(500);
    await shot(page, "decks-editor-list");
    await page.mouse.move(100, 260);
    await page.waitForTimeout(500);
    await shot(page, "decks-editor-card");
    await page.mouse.click(1226, 167); // one card less
    await page.waitForTimeout(400);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    await shot(page, "decks-guard");
    await page.keyboard.press("Escape");
    await page.mouse.click(1130, 126); // its energy
    await page.waitForTimeout(1500);
    await shot(page, "decks-editor-energy");
    const taps = [["decks-phone", 195, 754], ["decks-phone-open", 290, 180], ["decks-phone-editor", 270, 800], ["decks-phone-filter", 343, 77], ["decks-phone-list", 270, 32]];
    for (const [name, x, y] of taps) { await phone.touchscreen.tap(x, y); await phone.waitForTimeout(2000); await shot(phone, name); }
  }
  if (wants("pulled")) {
    // someone opens a booster, and the small cards over their head are read with the mouse and with a finger
    const [page, phone] = [await open(1, ["vitrix", "cindra"]), await open(2, ["mosshara", "nocthra"], undefined, true)];
    const { room, stand } = floor(), [first] = room.state.guests.values(), puller = new first.constructor();
    stand([-0.4, 2.6], [0.4, 2.6]);
    Object.assign(puller, { name: "Puller", x: 0, z: 1, look: first.look, pack: "vitrix", ripped: true });
    for (const text of ["vitrix-m1 9/1", "vitrix-m2 3/2", "vitrix-m4 7/3", "vitrix-m6 8/4"]) { puller.pulled.push(text); }
    room.state.guests.set("puller", puller);
    await page.waitForTimeout(3500);
    /** Everything but the cards over the head stands still for whoever compares: whether my guest walked. */
    const where = (i) => { const { x, z } = room.walkers.get([...room.clients][i].sessionId); return `${x.toFixed(2)} ${z.toFixed(2)}`; };
    const stays = (i, before, what) => { if (where(i) !== before) { problems.push(`pulled: ${what} walked off, from ${before} to ${where(i)}`); } };
    const [mouse, finger] = [where(0), where(1)];
    await Promise.all([(async () => {
      await shot(page, "pulled");
      for (const [name, x] of [["first", PULLED.x - 50], ["last", PULLED.x + 50]]) { await page.mouse.move(x, PULLED.y); await page.waitForTimeout(500); await shot(page, `pulled-${name}`); }
      await page.mouse.click(PULLED.x + 50, PULLED.y);
      await page.waitForTimeout(500);
      stays(0, mouse, "a click on a card");
      await page.mouse.move(300, 600);
      await page.waitForTimeout(400);
      await shot(page, "pulled-left");
    })(), (async () => {
      await shot(phone, "pulled-phone");
      await phone.touchscreen.tap(PULLED.phone.x, PULLED.phone.y);
      await phone.waitForTimeout(700);
      await shot(phone, "pulled-phone-read");
      await phone.touchscreen.tap(60, 600);
      await phone.waitForTimeout(700);
      await shot(phone, "pulled-phone-closed");
      stays(1, finger, "a tap on a card, or the one that puts it away,");
    })()]);
    puller.pulled.clear();
    Object.assign(puller, { pack: "", ripped: false, prize: "cafe-sword 9/1" });
    await page.waitForTimeout(2500);
    await page.mouse.move(PULLED.x, PULLED.y - 20);
    await page.waitForTimeout(500);
    await shot(page, "pulled-super");
    room.state.guests.delete("puller");
    await page.context().close();
    await phone.context().close();
  }
  if (wants("trade")) {
    // one opens a booster with a super rare in it while the other two watch, then two of them trade
    const pulls = ["vitrix-m1", "vitrix-m2", "vitrix-m4", "vitrix-m6", "cafe-sword"].map((card, i) => ({ card, copy: { id: 50 + i, grade: 9 - i, graded: false } }));
    const page = await open(4, ["vitrix", "cindra"], (profile) => { for (const { card, copy } of pulls) { addCopy(profile, card, copy); } });
    const other = await open(5, ["mosshara", "nocthra"]), phone = await open(6, ["mosshara", "cindra"], undefined, true);
    const puller = await open(7, ["vitrix", "cindra"], (profile) => { profile.unopened = { id: "shown", planet: "vitrix", pulls }; for (const { card, copy } of pulls) { addCopy(profile, card, copy); } });
    // so nobody stands in front of the one with the booster
    floor().stand([-1.1, 2.5], [-0.2, 2.9], [0.75, 2.6], [0.2, 0.9]);
    await page.waitForTimeout(900);
    await shot(page, "pack-held");
    await puller.keyboard.press("Space");
    await page.waitForTimeout(700);
    await shot(page, "pack-ripped");
    await page.waitForTimeout(1500);
    for (let i = 0; i < 4; i++) { await puller.keyboard.press("Space"); await page.waitForTimeout(1200); if (i === 1) { await shot(page, "pack-cards"); } }
    await puller.keyboard.press("Space");
    await page.waitForTimeout(1500);
    for (let i = 0; i < 4; i++) { await puller.keyboard.press("Space"); await page.waitForTimeout(700); }
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(350); await shot(page, `pack-super-${i}`); }
    await shot(phone, "pack-super-phone");
    await puller.keyboard.press("Space");
    await puller.waitForTimeout(500);
    await shot(puller, "pack-super-own");
    await page.waitForTimeout(500);
    await puller.close();
    await page.waitForTimeout(800);
    await shot(page, "trade-button");
    // whoever is closest gets asked
    await page.keyboard.press("KeyF");
    await page.waitForTimeout(700);
    await shot(page, "trade-asked");
    for (const [one, name] of [[other, "other"], [phone, "phone"]]) { await shot(one, `trade-ask-${name}`); }
    await other.keyboard.press("KeyF");
    await page.waitForTimeout(1200);
    // both put cards in, one agrees, then the other
    for (const [x, y] of [[90, 215], [200, 215], [310, 215]]) { await page.mouse.click(x, y); await page.waitForTimeout(350); }
    for (const [x, y] of [[200, 215], [90, 215]]) { await other.mouse.click(x, y); await other.waitForTimeout(350); }
    await page.mouse.move(640, 20);
    await page.waitForTimeout(1500);
    await shot(page, "trade-offers");
    await other.mouse.click(922, 652);
    await page.waitForTimeout(500);
    await shot(page, "trade-agreed");
    await page.mouse.move(800, 220);
    await page.waitForTimeout(400);
    await shot(page, "trade-reading");
    await page.mouse.click(922, 652);
    await page.waitForTimeout(550);
    await shot(page, "trade-swap");
    await page.waitForTimeout(1500);
    await shot(page, "trade-done");
    await other.keyboard.press("Space");
    await page.keyboard.press("Space");
    floor().stand([-2.6, 2.6], [0.4, 2.6], [-0.4, 2.6]);
    await phone.waitForTimeout(600);
    await phone.keyboard.press("KeyF");
    await phone.waitForTimeout(700);
    await other.keyboard.press("KeyF");
    await phone.waitForTimeout(1200);
    await other.mouse.click(90, 215);
    await phone.waitForTimeout(500);
    await shot(phone, "trade-phone");
  }
  if (wants("grade")) {
    // the server says what it graded, as it does at the counter
    const page = await open(8, ["vitrix", "cindra"]), phone = await open(9, ["mosshara", "cindra"], undefined, true);
    const grade = (n, graded) => floor().room.clients.at(n).send("graded", graded);
    const frames = async (one, name, moments) => { let at = 0; for (const [moment, what] of moments) { await one.waitForTimeout(Math.max(0, moment - at)); at = moment; const start = Date.now(); await shot(one, `${name}-${what}`); at += Date.now() - start; } };
    await Promise.all([
      (async () => {
        grade(-2, { card: "vitrix-ninja", id: 7, from: 9, grade: 10 });
        await frames(page, "grade", [[350, "in"], [800, "fall"], [1700, "scan-1"], [2600, "scan-2"], [3500, "shut"], [4500, "out"], [5000, "rise"], [6400, "sealed"]]);
        await page.mouse.click(WIDTH / 2, HEIGHT / 2);
        await frames(page, "grade", [[200, "flap"], [650, "slide"], [2600, "lamps"], [6500, "ten"]]);
        await page.keyboard.press("Space");
      })(),
      (async () => {
        grade(-1, { card: "cindra-m1", id: 8, from: 4, grade: 4 });
        await frames(phone, "grade-phone", [[2300, "scan"], [6300, "sealed"]]);
        await drag(phone, [90, 520], [310, 360]);
        await frames(phone, "grade-phone", [[60, "ripped"], [4000, "done"]]);
      })(),
    ]);
  }
  if (wants("rebuild")) {
    // an owner tries out and builds a floor and a wall, while a guest watches. Fails if the guest sees what isn't built, or coins are wrong
    const page = await open(40, ["vitrix", "cindra"], (profile) => { profile.coins = 250; }), guest = await open(41, ["mosshara", "cindra"], undefined, true);
    const room = () => matchMaker.getLocalRoomById([...matchMaker.driver.rooms ?? []].findLast(({ name }) => name === "home")?.roomId);
    const expect = (what, ok) => { console.log(ok ? "ok" : "WRONG", what); if (!ok) { problems.push(what); } };
    const coins = async () => { let has; const home = room(); await home.change(home.clients[0], (profile) => { has = profile.coins; }); return has; };
    const settled = async (check) => { for (let i = 0; i < 50 && !check(); i++) { await page.waitForTimeout(100); } return check(); };
    floor().stand([CAFE_LIFT.x, CAFE_LIFT.z], [CAFE_LIFT.x, CAFE_LIFT.z + 0.6]);
    await page.waitForTimeout(1500);
    await page.keyboard.press("Space");
    await page.waitForTimeout(900);
    await page.mouse.click(420, 243);
    await page.waitForTimeout(500);
    await page.mouse.click(710, 608);
    await page.waitForTimeout(2600);
    await guest.keyboard.press("Space");
    await guest.waitForTimeout(900);
    await shot(guest, "rebuild-lift-phone");
    await guest.touchscreen.tap(200, 394);
    await guest.waitForTimeout(2600);
    expect("the guest is in the room", room().clients.length === 2);
    await page.mouse.click(745, 663);
    await page.waitForTimeout(700);
    await page.mouse.click(1049, 37);
    await page.waitForTimeout(500);
    await shot(page, "rebuild-settings");
    await page.mouse.click(640, 494);
    await page.waitForTimeout(1800);
    await shot(page, "rebuild-floor");
    const tile = (i) => page.mouse.click(230 + i * 164, 570), press = () => page.mouse.click(1011, 678), { state } = room();
    await tile(2);
    await page.waitForTimeout(700);
    await shot(page, "rebuild-floor-tried");
    await shot(guest, "rebuild-guest-before-phone");
    expect("trying a floor changes nothing", state.floorKind === "tiles" && await coins() === 250);
    await press();
    expect("the floor is built", await settled(() => state.floorKind === "herringbone") && await coins() === 190);
    await page.mouse.click(269, 481);
    await page.waitForTimeout(1800);
    for (const [i, name] of [[0, "panorama"], [1, "lattice"], [2, "cabin"], [3, "arches"], [4, "moongate"], [5, "observatory"]]) { await tile(i); await page.waitForTimeout(900); await shot(page, `rebuild-wall-${name}`); }
    await tile(3);
    await press();
    await press();
    expect("the wall is built, and paid once", await settled(() => state.wallKind === "arches") && await coins() === 100);
    await page.waitForTimeout(400);
    await page.mouse.click(120 + 14 + 92 + 48 * 6 + 20, 675);
    expect("colors are free", await settled(() => state.wall === "brick") && await coins() === 100);
    await tile(5);
    await page.waitForTimeout(500);
    await press();
    await page.waitForTimeout(500);
    await shot(page, "rebuild-short");
    expect("nothing is built without the coins", state.wallKind === "arches" && await coins() === 100);
    await tile(0);
    await press();
    expect("the old wall is free", await settled(() => state.wallKind === "panorama"));
    await tile(3);
    await page.waitForTimeout(300);
    await press();
    expect("and so is the new one, from now on", await settled(() => state.wallKind === "arches") && await coins() === 100);
    await tile(1);
    // the same panel on a phone, upright and sideways
    for (const [w, h, name] of [[390, 844, "phone"], [844, 390, "flat"]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(1500); await shot(page, `rebuild-${name}`); }
    await page.setViewportSize({ width: WIDTH, height: HEIGHT });
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(900);
    await shot(page, "rebuild-left");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1500);
    await shot(page, "rebuild-done");
    await shot(guest, "rebuild-guest-after-phone");
  }
  if (wants("home")) {
    // the inventory, the lift, the furniture store, and a room that's furnished and visited
    const furniture = { sofa: 2, armchair: 1, "game-table": 1, "floor-lamp": 2, bookshelf: 2, "round-rug": 1, "moon-tree": 1, aquarium: 1, "side-table": 1 };
    const own = (profile) => { profile.furniture = { ...furniture }; };
    const page = await open(10, ["vitrix", "cindra"], own), phone = await open(11, ["mosshara", "cindra"], own, true), both = [[page, ""], [phone, "-phone"]];
    const room = (name) => matchMaker.getLocalRoomById([...matchMaker.driver.rooms ?? []].findLast((each) => each.name === name)?.roomId);
    const each = async (name, wait) => { await page.waitForTimeout(wait); for (const [one, end] of both) { await shot(one, `${name}${end}`); } };
    for (const [one] of both) { await one.keyboard.press("KeyI"); }
    await each("inventory", 900);
    for (const [one] of both) { await one.keyboard.press("Escape"); }
    floor().stand([CAFE_LIFT.x, CAFE_LIFT.z], [CAFE_LIFT.x, CAFE_LIFT.z + 0.6]);
    await each("cafe-lift", 1500);
    for (const [one] of both) { await one.keyboard.press("Space"); }
    await each("lift", 900);
    await page.mouse.click(526, 130);
    await phone.touchscreen.tap(270, 166);
    await each("store", 2800);
    const store = room("store"), door = doorOf(STORE);
    for (const set of ["legends", "pop", "castle"]) {
      const show = SHOWROOMS.find((one) => one.set === set);
      standInStore(store, show.x + show.across / 2, show.z + show.deep + 1.5);
      await page.waitForTimeout(1500);
      await shot(page, `store-${set}`);
    }
    standInStore(store, STORE_COUNTER.x - 0.3, STORE_COUNTER.front);
    await page.waitForTimeout(1200);
    for (const [one] of both) { await one.keyboard.press("Space"); }
    await each("store-catalog", 900);
    // back out, and a room for each
    for (const [id, walker] of store.walkers) { for (const spot of [walker, store.state.guests.get(id)]) { Object.assign(spot, door); } }
    await page.waitForTimeout(800);
    for (const [one] of both) { await one.keyboard.press("Escape"); await one.keyboard.press("Space"); }
    await page.waitForTimeout(900);
    await page.mouse.click(420, 243);
    await phone.touchscreen.tap(200, 245);
    await each("lift-new", 500);
    await page.mouse.click(710, 608);
    await page.waitForTimeout(2600);
    const home = room("home"), [client] = home.clients;
    await page.keyboard.press("KeyS");
    await page.mouse.click(745, 663);
    await page.waitForTimeout(1000);
    await shot(page, "home-empty");
    for (const [kind, x, z, turn = 0] of [["bookshelf", 3, 0], ["bookshelf", 4, 0], ["aquarium", 5, 0], ["sofa", 0, 3, 1], ["round-rug", 1, 3], ["side-table", 2, 3], ["armchair", 3, 3, 3], ["floor-lamp", 0, 2], ["floor-lamp", 7, 1], ["game-table", 5, 4], ["moon-tree", 7, 2]]) {
      home.messages.placePiece.call(home, client, { kind, x, z, turn });
      await page.waitForTimeout(150);
    }
    await page.mouse.click(200, 650);
    await page.waitForTimeout(200);
    await page.mouse.move(700, 400, { steps: 3 });
    await page.waitForTimeout(500);
    await shot(page, "home-furnish");
    home.messages.changeHome.call(home, client, { access: "bell" });
    await phone.keyboard.press("Escape");
    await phone.keyboard.press("Space");
    await phone.waitForTimeout(900);
    await phone.touchscreen.tap(200, 394);
    await phone.waitForTimeout(900);
    await shot(page, "home-ring");
    await shot(phone, "home-ring-phone");
    await page.mouse.click(568, 163);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await each("home", 2800);
    // someone on every seat there is
    const { STARTERS, packLook } = await server.ssrLoadModule("/src/shared/look.ts"), { FURNITURE } = await server.ssrLoadModule("/src/shared/furniture.ts"), { seatOn, LAYOUTS } = await server.ssrLoadModule("/src/shared/home.ts");
    const { constructor: Guest } = home.state.guests.get(client.sessionId);
    let n = 0;
    for (const [id, piece] of home.state.pieces) {
      (FURNITURE[piece.kind].seats ?? []).forEach((_, spot) => { const { x, z } = seatOn(home.layout ?? LAYOUTS[0], piece, spot); home.state.guests.set(`sitting-${n}`, Object.assign(new Guest(), { name: `Guest ${n + 1}`, x, z, seat: id, spot, look: packLook(STARTERS[n++ % STARTERS.length]) })); });
    }
    await each("home-seats", 1800);
  }
  if (wants("parcels")) {
    // furniture is bought and unpacked: with Space, a swipe and a finger, and nothing is ever bought twice or for nothing
    const check = (what, right) => { console.log(right ? "  yes " : "  NO  ", what); if (!right) { problems.push(`parcels: ${what}`); } };
    const page = await open(12, ["vitrix", "cindra"], (profile) => { profile.coins = 1000; }), phone = await open(13, ["mosshara", "cindra"], (profile) => { profile.coins = 1000; }, true), both = [page, phone];
    floor().stand([CAFE_LIFT.x, CAFE_LIFT.z], [CAFE_LIFT.x, CAFE_LIFT.z + 0.6]);
    await page.waitForTimeout(1200);
    for (const one of both) { await one.keyboard.press("Space"); }
    await page.waitForTimeout(800);
    await page.mouse.click(526, 130);
    await phone.touchscreen.tap(270, 166);
    await page.waitForTimeout(2800);
    const store = matchMaker.getLocalRoomById([...matchMaker.driver.rooms ?? []].find(({ name }) => name === "store")?.roomId), [mine, theirs] = store.clients;
    const has = async (client) => { let all; await store.change(client, ({ coins, furniture }) => { all = { coins, count: Object.values(furniture).reduce((a, b) => a + b, 0) }; }); return all; };
    standInStore(store, STORE_COUNTER.x - 0.3, STORE_COUNTER.front);
    await page.waitForTimeout(1200);
    for (const one of both) { await one.keyboard.press("Space"); }
    await page.waitForTimeout(800);
    check("nothing is bought by looking", (await has(mine)).count === 0);
    await page.evaluate(() => { let last = performance.now(); globalThis.slowest = 0; const next = (now) => { globalThis.slowest = Math.max(globalThis.slowest, now - last); last = now; requestAnimationFrame(next); }; requestAnimationFrame(next); });
    // as fast as anyone can press
    await page.evaluate(() => { for (let i = 0; i < 4; i++) { dispatchEvent(new KeyboardEvent("keydown", { code: "Space", key: " " })); } });
    await page.waitForTimeout(1300);
    console.log(`  the slowest frame while the first parcel came: ${Math.round(await page.evaluate(() => globalThis.slowest))} ms`);
    const first = await has(mine);
    check("Space four times buys one", first.count === 1 && first.coins < 1000);
    await shot(page, "parcel-shut");
    await drag(page, [480, 420], [800, 300]);
    await page.waitForTimeout(500);
    await shot(page, "parcel-open");
    await page.waitForTimeout(3200);
    await shot(page, "parcel-shown");
    await page.mouse.click(500, HEIGHT - 42); // Buy another
    await page.waitForTimeout(1300);
    await shot(page, "parcel-another");
    check("Buy another buys one more", (await has(mine)).count === 2);
    await page.keyboard.press("Space");
    await page.waitForTimeout(500);
    await page.keyboard.press("Space"); // see it at once
    await page.waitForTimeout(300);
    await shot(page, "parcel-skipped");
    await page.keyboard.press("Space"); // done
    await page.waitForTimeout(400);
    await shot(page, "parcel-catalog");
    check("opening and closing buys nothing", (await has(mine)).count === 2);
    const { change } = store;
    store.change = async (client) => { client.send("denied", "Not enough coins"); };
    await page.keyboard.press("Space");
    await page.waitForTimeout(900);
    store.change = change;
    await shot(page, "parcel-denied");
    check("what's refused costs nothing", (await has(mine)).count === 2);
    await phone.keyboard.press("Space");
    await phone.waitForTimeout(1300);
    await shot(phone, "parcel-shut-phone");
    await phone.touchscreen.tap(195, 400);
    await phone.waitForTimeout(4200);
    await shot(phone, "parcel-shown-phone");
    check("a finger opens it too", (await has(theirs)).count === 1);
  }
  if (wants("together")) {
    const regular = (profile) => {
      profile.guide.hidden = true;
      profile.stats = { matches: 237, trades: 3, coffees: 7, nightPairs: 1, boosters: 128, highGrades: 34 };
      profile.regulars = ["pip", "odette", "bruno", "kiko", "vesper", "ignatius", "juniper", "sable"];
      profile.night = { level: 2, beaten: [0, 1], wins: 2, bonus: "" };
      // some with all rewards claimed, that go on counting
      profile.milestones = { claimed: ["matches", "regulars", "grades"].flatMap((id) => [1, 2, 3].map((step) => `${id}-${step}`)), title: "matches-1" };
      profile.orders = { list: [{ id: "captures", done: 3 }, { id: "century-9", done: 5 }, { id: "mosshara", done: 5 }], swapped: false, toBooster: 4, total: 13 };
    };
    // orders, milestones, an invite into another café and a match asked for on a player card
    const host = await open(21, ["vitrix", "cindra"], regular), { room } = floor(), me = room.clients[0];
    // what the server last told them
    let latest;
    const tell = me.send.bind(me);
    me.send = (type, data, ...rest) => { if (type === "profile") { latest = data; } return tell(type, data, ...rest); };
    const mine = async () => { await new Promise((done) => setTimeout(done, 300)); return latest; };
    const expect = (ok, what) => { if (!ok) { problems.push(`together: ${what}`); } };
    const click = async (page, x, y, wait = 900) => { await page.mouse.click(x, y); await page.waitForTimeout(wait); };
    const both = async (page, name) => {
      await page.mouse.move(4, HEIGHT - 4);
      await shot(page, `together-${name}`);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(900);
      await shot(page, `together-${name}-tall`);
      await page.setViewportSize({ width: WIDTH, height: HEIGHT });
      await page.waitForTimeout(700);
    };
    // finds a guest's own figure in the middle of the screen, and opens their card
    const ownCard = async (page, on, client) => {
      let asked = false;
      const send = client.send.bind(client);
      client.send = (type, ...rest) => { if (type === "playerCard") { asked = true; } return send(type, ...rest); };
      for (let tries = 0; tries < 12 && !asked; tries++) {
        Object.assign(on.walkers.get(client.sessionId), { x: 0, z: 2.5 });
        Object.assign(on.state.guests.get(client.sessionId), { x: 0, z: 2.5 });
        await page.waitForTimeout(900);
        await click(page, WIDTH / 2, 440 - (tries % 6) * 15, 500);
      }
      client.send = send;
      expect(asked, "no card of their own opened");
      await page.waitForTimeout(500);
    };
    floor().stand([0, 2.5]);
    await host.waitForTimeout(2500);
    const ordersNote = () => click(host, WIDTH - 20 - 100 + 23, HEIGHT - 86 - 23);
    await shot(host, "together-orders-closed");
    await ordersNote();
    await both(host, "orders");
    await host.mouse.move(WIDTH - 20 - 264 + 60, HEIGHT - 86 - 228 + 44 + 50 + 12);
    await host.waitForTimeout(700);
    await shot(host, "together-orders-hint");
    // to the first steps and back, then the orders again
    await click(host, WIDTH - 20 - 264 + 201, HEIGHT - 86 - 228 + 23);
    expect(!(await mine()).guide.hidden, "the first steps didn't open beside the orders");
    await click(host, WIDTH - 20 - 25, HEIGHT - 86 - 44 - 12 * 31 - 10 + 23);
    await ordersNote();
    // swap the first order
    await click(host, WIDTH - 20 - 264 + 235, HEIGHT - 86 - 228 + 44 + 35);
    expect((await mine()).orders.swapped, "the order wasn't swapped");
    await ownCard(host, room, me);
    await both(host, "card");
    await click(host, 105, 293);
    const coins = (await mine()).coins;
    await both(host, "binder");
    await host.keyboard.press("Space");
    await host.waitForTimeout(800);
    expect((await mine()).coins > coins, "no milestone was claimed");
    await click(host, 640, 110);
    await both(host, "guestbook");
    await click(host, 841, 110);
    await both(host, "titles");
    await click(host, 640, 167);
    expect((await mine()).milestones.title === "", "the title wasn't put away");
    await click(host, 640, 223);
    expect((await mine()).milestones.title !== "", "the title wasn't worn");
    await host.keyboard.press("Escape");

    // a friend starts in a café of their own
    room.setPrivate(true);
    const friend = await open(22, null);
    const other = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name, roomId }) => name === "lobby" && roomId !== room.roomId)?.roomId);
    expect(other, "the friend didn't get a café of their own");
    await other.change(other.clients[0], (own) => { own.starter = true; own.guide.hidden = true; });
    const friendId = other.players.get(other.clients[0].sessionId);
    room.setPrivate(false);

    await ownCard(host, room, me);
    const code = new Promise((resolve) => { const send = me.send.bind(me); me.send = (type, data, ...rest) => { if (type === "invite") { resolve(data.code); me.send = send; } return send(type, data, ...rest); }; });
    await click(host, 255, 293);
    await both(host, "invite");
    await ownCard(friend, other, other.clients[0]);
    await click(friend, 255, 293);
    await friend.fill("#invite", await code);
    await shot(friend, "together-join");
    await friend.press("#invite", "Enter");
    for (let i = 0; i < 100 && ![...room.players.values()].includes(friendId); i++) { await friend.waitForTimeout(100); }
    expect([...room.players.values()].includes(friendId), "the friend didn't arrive");
    await friend.waitForTimeout(3500);
    await host.keyboard.press("Escape");
    await both(friend, "arrived");
    await click(friend, 180, 293);
    await both(host, "asked");
    await click(host, 569, 164, 1500);
    const guests = [...room.state.guests.values()];
    expect(guests.length === 2 && guests[0].table >= 0 && guests[0].table === guests[1].table, "they didn't sit together");
    await shot(host, "together-seated");
    const match = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    for (let i = 0; i < 200 && match.state.phase !== "playing"; i++) { await host.waitForTimeout(100); }
    match.pace = 0.1;
    const seat = match.players.indexOf(room.players.get(me.sessionId));
    match.actions[seat] = 3;
    match.counts[seat].done = { mosshara: 3 };
    match.match.winner = seat;
    match.end([]);
    for (let i = 0; i < 100 && match.state.phase !== "over"; i++) { await host.waitForTimeout(100); }
    expect(match.state.phase === "over", "the match didn't end");
    await host.waitForTimeout(1500);
    await both(host, "paid");
  }
  if (wants("match")) {
    const pages = [await open(2, ["vitrix", "cindra"]), await open(3, ["mosshara", "nocthra"])];
    for (const page of pages) { await page.keyboard.press("Space"); await page.waitForTimeout(900); }
    await Promise.all(pages.map((page) => page.waitForSelector("html[data-connected=true]", { state: "attached", timeout: 60_000 })));
    await shot(pages[0], "match-choose");
    await pages[0].waitForTimeout(9000);
    await shot(pages[0], "match-start");
    // both try to play every card and to move onto every moon, whoever's turn it is: what isn't allowed is refused
    for (let round = 0; round < 4; round++) {
      for (const page of pages) {
        for (const x of [480, 560, 640, 720, 800]) { await drag(page, [x, HEIGHT - 60], [x, HEIGHT * 0.6]); await page.waitForTimeout(120); }
        await page.waitForTimeout(500);
        for (const x of [500, 570, 640, 710, 780]) { await drag(page, [x, HEIGHT * 0.66], [x < 640 ? 460 : 820, HEIGHT * 0.46]); await page.waitForTimeout(120); }
        await page.waitForTimeout(700);
        if (round > 0) { await shot(page, `match-${round}-${pages.indexOf(page) + 1}`); }
        await page.keyboard.press("Space");
        await page.waitForTimeout(500);
      }
      for (const page of pages) { await page.keyboard.press("Space"); await page.waitForTimeout(700); }
    }
    await pages[0].mouse.move(640, HEIGHT - 60);
    await pages[0].waitForTimeout(500);
    await shot(pages[0], "match-hand");
    await pages[0].mouse.move(WIDTH - 60, 118);
    await pages[0].waitForTimeout(500);
    await shot(pages[0], "match-log");
    await pages[1].setViewportSize({ width: 390, height: 844 });
    await pages[1].waitForTimeout(1200);
    await shot(pages[1], "match-tall");
  }
  if (wants("doctor")) {
    // Dr. Mofu raises his moon, holds it and wins: for who plays him, for the enemy, who also reloads and has a phone, and for who watches
    const pages = [await open(2, ["nocthra", "cindra"]), await open(3, ["mosshara", "vitrix"])], viewer = await open(4, ["cindra", "vitrix"]);
    for (const page of pages) { await page.keyboard.press("Space"); await page.waitForTimeout(900); }
    await Promise.all(pages.map((page) => page.waitForSelector("html[data-connected=true]", { state: "attached", timeout: 60_000 })));
    const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    for (let i = 0; i < 300 && room.state.phase !== "playing"; i++) { await viewer.waitForTimeout(100); }
    const { TABLES } = await server.ssrLoadModule("/src/shared/lobby.ts"), walker = floor().room.clients.at(-1).sessionId, spot = TABLES[[...floor().room.state.guests].find(([id, { table }]) => id !== walker && table >= 0)[1].table];
    for (const one of [floor().room.walkers.get(walker), floor().room.state.guests.get(walker)]) { Object.assign(one, { x: spot.x, z: spot.z + 1.1 }); }
    const { match } = room, me = room.seats.indexOf(room.clients[0].sessionId), [mine, theirs] = pages;
    const put = (owner, card, zone) => {
      const id = match.nextId++;
      match.monsters.push({ id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, look: "", bounty: 0, quick: 0 });
      return id;
    };
    const all = (name) => Promise.all([shot(mine, `doctor-${name}`), shot(theirs, `doctor-${name}-enemy`), shot(viewer, `doctor-${name}-watched`)]);
    const pass = async () => { for (let i = 0; i < 100 && room.state.phase !== "playing"; i++) { await mine.waitForTimeout(100); } const { turn } = match; room.resolveTurn(); for (let i = 0; i < 100 && match.turn === turn && match.winner === -1; i++) { await mine.waitForTimeout(50); } };
    match.turn = me;
    match.monsters = []; match.gears = []; match.showdown = null;
    for (const side of match.sides) { side.energy = 12; side.energies = side.energies.map((_, i) => `${i % 3 ? "nocthra" : "cindra"}-e1`); side.pile = []; side.hand = []; }
    put(me, "nocthra-m4", 0); put(1 - me, "mosshara-m4", 1); put(1 - me, "cindra-m1", -1); const second = put(me, "vitrix-heron", -1);
    const card = match.nextId++;
    match.sides[me].hand = [{ id: card, card: "nocthra-doctor" }, { id: match.nextId++, card: "nocthra-m1" }]; match.sides[1 - me].hand = [{ id: match.nextId++, card: "nocthra-doctor" }];
    room.state.seconds = 90; room.publish([]);
    await viewer.waitForTimeout(1500);
    await shot(viewer, "doctor-floor");
    await viewer.mouse.click(640, 250);
    await mine.mouse.move(600, 660, { steps: 3 });
    await mine.waitForTimeout(1500);
    await shot(mine, "doctor-read");
    await mine.mouse.move(20, 400);
    // how smoothly it runs, before and as the storm comes: the first time its shaders are made
    const frames = (ms) => mine.evaluate((ms) => new Promise((done) => { const all = []; let last = performance.now(); const from = last; const tick = (now) => { all.push(now - last); last = now; if (now - from < ms) { requestAnimationFrame(tick); } else { all.sort((a, b) => a - b); done(`${(1000 * all.length / (now - from)).toFixed(0)} a second, the longest ${all.at(-1).toFixed(0)} ms, half within ${all[all.length >> 1].toFixed(0)} ms`); } }; requestAnimationFrame(tick); }), ms);
    await mine.bringToFront();
    console.log("Frames before:", await frames(2000));
    const rising = frames(3000);
    room.perform(me, { type: "play", card });
    if (process.env.FRAMES) { console.log("Frames as it comes:", await rising); console.log("Frames in the storm:", await frames(3000)); }
    for (const [wait, name] of [[500, "opens"], [600, "strikes"], [500, "stands"], [1900, "there"]]) { await mine.waitForTimeout(wait); await all(name); }
    room.perform(me, { type: "move", monster: second, to: 2 }); // not yet allowed or joins him: both are fine to look at
    await mine.waitForTimeout(1200);
    await pass();
    await mine.waitForTimeout(2500);
    await all("captured");
    await theirs.reload();
    await theirs.waitForSelector("html[data-connected=true]", { state: "attached", timeout: 60_000 });
    await theirs.waitForTimeout(2500);
    await shot(theirs, "doctor-reloaded");
    await theirs.setViewportSize({ width: 390, height: 844 });
    await pass();
    await mine.waitForTimeout(900);
    await all("counts");
    await mine.waitForTimeout(2200);
    await all("one-left");
    await pass();
    await pass();
    await mine.waitForTimeout(1500);
    await all("wins");
    await mine.waitForTimeout(4500);
    await all("over");
    await mine.mouse.click(289, 536);
    await mine.waitForTimeout(2500);
    await shot(mine, "doctor-cafe"); // as bright as ever
    if (match.winner !== me || match.winMoon !== 2) { problems.push("doctor: he didn't win it"); }
    for (const page of [...pages, viewer]) { await page.context().close(); }
  }
  if (wants("damaged")) {
    // damaged monsters of all sizes, pointed at, aimed at, in a showdown and on a phone
    const page = await open(4, ["cindra", "vitrix"]);
    await page.keyboard.press("Space");
    await page.waitForSelector("html[data-connected=true]", { state: "attached", timeout: 60_000 });
    const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    for (let i = 0; i < 200 && room.state.phase !== "playing"; i++) { await page.waitForTimeout(100); }
    room.nextStep?.clear();
    room.schedule = () => {}; // the regular waits: damage heals when a turn ends
    const { match } = room, named = (name) => Object.keys(CARDS).find((id) => CARDS[id].name === name);
    const put = (owner, name, zone, more) => {
      const id = match.nextId++;
      match.monsters.push({ id, owner, card: named(name), zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, look: "", bounty: 0, quick: 0, ...more });
      return id;
    };
    match.turn = 0;
    put(1, "Magma Hydra", 0, { damage: 2 });
    put(1, "Boba Wisp", 0, { damage: 1, armor: 2 });
    put(1, "Storm Jelly", 1, { damage: 3, bonus: -1 });
    put(1, "Oven Golem", -1, {});
    const mover = put(0, "Enkai, the Comet Ronin", -1, { damage: 4, bonus: 3 });
    put(0, "Ember Archer", -1, { damage: 2, bonus: 2 });
    put(0, "Boba Wisp", -1, { damage: 1, tired: true });
    put(0, "Storm Jelly", -1, {});
    match.sides[0].energy = 12;
    match.sides[0].hand = [{ id: match.nextId++, card: named("Flare Shot") }];
    room.state.seconds = 90;
    room.publish([]);
    await page.waitForTimeout(3500);
    await shot(page, "damaged");
    // the same as the colorblind see it: nothing may depend on a color alone
    const eyes = await page.context().newCDPSession(page);
    for (const type of ["deuteranopia", "protanopia", "tritanopia", "achromatopsia"]) {
      await eyes.send("Emulation.setEmulatedVisionDeficiency", { type });
      await shot(page, `damaged-${type}`);
    }
    await eyes.send("Emulation.setEmulatedVisionDeficiency", { type: "none" });
    await page.mouse.move(460, 480);
    await page.waitForTimeout(600);
    await shot(page, "damaged-pointed");
    // the archer's Action: no card is in the way of what it would do
    await page.mouse.click(608, 455);
    await page.waitForTimeout(600);
    await page.mouse.click(780, 521);
    await page.mouse.move(400, 235, { steps: 4 });
    await page.waitForTimeout(600);
    await shot(page, "damaged-aimed");
    await page.keyboard.press("Escape");
    room.perform(0, { type: "move", monster: mover, to: 0 });
    await page.waitForTimeout(1800);
    await shot(page, "damaged-showdown");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1200);
    await shot(page, "damaged-tall");
    await page.context().close();
  }
  if (wants("aims")) {
    // whom effects hit: before only for who plays, and then as they fly, for the enemy on a large screen and on a phone, and for who watches too
    const pages = [await open(2, ["vitrix", "cindra"]), await open(3, ["mosshara", "nocthra"])], viewer = await open(4, ["cindra", "vitrix"]);
    for (const page of pages) { await page.keyboard.press("Space"); await page.waitForTimeout(900); }
    await Promise.all(pages.map((page) => page.waitForSelector("html[data-connected=true]", { state: "attached", timeout: 60_000 })));
    const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    for (let i = 0; i < 300 && room.state.phase !== "playing"; i++) { await viewer.waitForTimeout(100); }
    room.nextStep?.clear();
    room.schedule = () => {}; // nobody is passed for
    const table = floor().room.state.tables.findIndex(({ watchable, players }) => watchable || players > 0), { TABLES } = await server.ssrLoadModule("/src/shared/lobby.ts"), spot = TABLES[Math.max(0, table)];
    const walker = floor().room.clients.at(-1).sessionId;
    for (const one of [floor().room.walkers.get(walker), floor().room.state.guests.get(walker)]) { Object.assign(one, { x: spot.x, z: spot.z + 1.1 }); }
    await viewer.waitForTimeout(1500);
    await shot(viewer, "aims-floor");
    await viewer.mouse.click(640, 250);
    const { match } = room, named = (name) => Object.keys(CARDS).find((id) => CARDS[id].name === name), me = room.seats.indexOf(room.clients[0].sessionId), [mine, theirs] = pages;
    const put = (owner, name, zone, more) => {
      const id = match.nextId++;
      match.monsters.push({ id, owner, card: named(name), zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, look: "", bounty: 0, quick: 0, ...more });
      return id;
    };
    const hold = (seat, ...names) => { match.sides[seat].hand = names.map((name) => ({ id: match.nextId++, card: named(name) })); room.state.seconds = 90; room.publish([]); return match.sides[seat].hand.map(({ id }) => id); };
    const all = async (name) => { await Promise.all([shot(mine, `aims-${name}`), shot(theirs, `aims-${name}-enemy`), shot(viewer, `aims-${name}-watched`)]); };
    match.turn = me;
    const set = () => {
      match.monsters = []; match.gears = []; match.showdown = null;
      for (const side of match.sides) { side.energy = 12; side.energies = side.energies.map((_, i) => `${["cindra", "vitrix", "mosshara", "nocthra"][i % 4]}-e1`); side.pile = []; side.hand = []; }
      const made = { hydra: put(1 - me, "Magma Hydra", 0), wisp: put(1 - me, "Boba Wisp", 0, { shielded: true }), jelly: put(1 - me, "Storm Jelly", -1), golem: put(me, "Oven Golem", -1), archer: put(me, "Ember Archer", -1), own: put(me, "Boba Wisp", 1) };
      match.sides[1 - me].hand = [0, 1, 2].map(() => ({ id: match.nextId++, card: named("Flare Shot") }));
      return made;
    };
    set();
    for (const [name, card] of [["rain", "Ember Rain"], ["party", "Garden Party"], ["zero", "Absolute Zero"]]) {
      hold(me, card);
      await mine.waitForTimeout(700);
      await mine.mouse.move(640, 655, { steps: 3 });
      await mine.waitForTimeout(600);
      await shot(mine, `aims-read-${name}`);
      await mine.mouse.move(20, 400);
    }
    // aimed at one of them, then let go
    hold(me, "Flare Shot");
    await mine.waitForTimeout(700);
    await mine.mouse.move(640, 660);
    await mine.mouse.down();
    await mine.mouse.move(600, 400, { steps: 4 });
    await mine.mouse.move(400, 250, { steps: 4 });
    await mine.waitForTimeout(700);
    await all("shot");
    await mine.mouse.up();
    await mine.waitForTimeout(250);
    await all("shot-done");
    // everyone at once
    await mine.waitForTimeout(3500);
    set();
    const [rain] = hold(me, "Ember Rain");
    await mine.waitForTimeout(900);
    room.perform(me, { type: "play", card: rain });
    await mine.waitForTimeout(250);
    await all("rain-done");
    // someone dies in a clash, and weakens an enemy as they do
    await mine.waitForTimeout(2500);
    set();
    match.monsters = match.monsters.filter(({ zone }) => zone === -1);
    const last = Object.keys(CARDS).find((id) => CARDS[id].type === "monster" && CARDS[id].trigger === "destroyed" && /weaken/.test(CARDS[id].effect) && /strongest enemy/.test(CARDS[id].effect));
    put(1 - me, CARDS[last].name, 0);
    const fighter = put(me, "Oven Golem", -1, { bonus: 6 });
    hold(me, "Flare Shot");
    await mine.waitForTimeout(900);
    room.perform(me, { type: "move", monster: fighter, to: 0 });
    for (let i = 0; i < 4 && match.showdown && !match.showdown.done; i++) { room.perform(match.showdown.priority, { type: "pass" }); }
    for (let i = 0; i < 100 && match.showdown; i++) { await mine.waitForTimeout(30); }
    for (const moment of ["a", "b", "c"]) { await mine.waitForTimeout(150); await shot(mine, `aims-death-${moment}`); }
    await theirs.setViewportSize({ width: 390, height: 844 });
    await mine.waitForTimeout(3500);
    // a monster is carried onto a moon, and its On Attack picks somebody
    const made = set();
    hold(me, "Flare Shot", "Rich Soil");
    await mine.waitForTimeout(900);
    const spotOf = [560, 470];
    await mine.mouse.move(...spotOf);
    await mine.mouse.down();
    await mine.mouse.move(500, 380, { steps: 4 });
    await mine.mouse.move(470, 330, { steps: 4 });
    await mine.waitForTimeout(700);
    await all("move");
    await mine.mouse.move(...spotOf, { steps: 3 });
    await mine.mouse.up();
    room.perform(me, { type: "move", monster: made.golem, to: 0 });
    await mine.waitForTimeout(500);
    await all("attack");
    // two cards wait, one on the other
    const [flare] = match.sides[me].hand.map(({ id }) => id);
    await mine.waitForTimeout(900);
    room.perform(me, { type: "play", card: flare, monster: match.monsters.find(({ owner, zone }) => owner !== me && zone === 0).id });
    const [soil] = hold(1 - me, "Bubble Wrap");
    if (match.showdown) { room.perform(1 - me, { type: "play", card: soil, monster: match.monsters.find(({ owner, zone }) => owner !== me && zone === 0).id }); }
    await mine.waitForTimeout(1500);
    await all("chain");
    for (const page of [...pages, viewer]) { await page.context().close(); }
  }
  if (wants("gears")) {
    // Gears in both docks, beside few and many monsters, in windows of all shapes
    const page = await open(8, ["cindra", "vitrix"]);
    await page.keyboard.press("Space");
    await page.waitForSelector("html[data-connected=true]", { state: "attached", timeout: 60_000 });
    const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    for (let i = 0; i < 200 && room.state.phase !== "playing"; i++) { await page.waitForTimeout(100); }
    room.nextStep?.clear();
    room.schedule = () => {}; // the regular waits
    const { match } = room, named = (name) => Object.keys(CARDS).find((id) => CARDS[id].name === name);
    const crew = ["Magma Hydra", "Boba Wisp", "Storm Jelly", "Oven Golem", "Ember Archer", "Boba Wisp", "Storm Jelly", "Oven Golem"], kit = ["Starlight Mortar", "Ice Skates", "Pocket Astrolabe", "Travel Mug", "Tide Beacon", "Nova Furnace"];
    match.turn = 0;
    match.sides[0].energy = 12;
    room.state.seconds = 90;
    await page.waitForTimeout(3000); // the camera moves in
    for (const [monsters, gears] of [[0, 3], [2, 2], [5, 3], [8, 6]]) {
      match.monsters.length = match.gears.length = 0;
      for (const owner of [0, 1]) {
        for (const name of crew.slice(0, monsters)) { const id = match.nextId++; match.monsters.push({ id, owner, card: named(name), zone: -1, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, look: "", bounty: 0, quick: 0 }); }
        for (const name of kit.slice(0, gears)) { match.gears.push({ id: match.nextId++, owner, card: named(name), on: -1, acts: 0, look: "" }); }
      }
      room.publish([]);
      for (const [width, height] of [[1280, 720], [390, 844], ...(monsters === 5 ? [[1024, 768], [1366, 600], [2560, 1080]] : [])]) {
        await page.setViewportSize({ width, height });
        await page.mouse.move(width / 2, height * 0.3);
        await page.waitForTimeout(900);
        await shot(page, `gears-${monsters}-${gears}-${width}x${height}`);
        if (monsters === 5 && width === 1280) {
          // the Ice Skates, between two other Gears: their panel opens
          await page.mouse.click(899, 498);
          await page.waitForTimeout(500);
          await shot(page, "gears-clicked");
          await page.keyboard.press("Escape");
        }
      }
    }
    await page.context().close();
  }
  for (const part of ["outlaws", "gambles", "echoes", "entrances"].filter(wants)) {
    // Gambles: each kind as it waits, for who plays it, the other one and who watches, how it ends, and on a phone.
    // Neon Outlaws between two players and someone who watches: Bounties, two entrances at once, a Gamble, Quickdraw in a clash and a phone.
    // Echoes of Eternity: entrances, Resonance and Legacy on a table, and Moon-Worms of both players that come to a fight.
    // Or only entrances of the centuries before, two at once, over a table with numbers on it
    const pages = [await open(5, ["cindra", "nocthra"]), await open(6, ["vitrix", "mosshara"])], [one, two] = pages;
    for (const page of pages) { await page.keyboard.press("Space"); await page.waitForTimeout(900); }
    const viewer = await open(7, ["cindra", "vitrix"]);
    const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    for (let i = 0; i < 300 && room.state.phase !== "playing"; i++) { await one.waitForTimeout(100); }
    // the eye floats over their table, and the café's regulars can be playing at another one
    const { table } = floor().room.state.guests.get(floor().room.clients[0].sessionId);
    const { TABLES } = await server.ssrLoadModule("/src/shared/lobby.ts"), { x, z } = TABLES[table], me = floor().room.clients[2].sessionId;
    for (const who of [floor().room.walkers.get(me), floor().room.state.guests.get(me)]) { Object.assign(who, { x, z: z + 1.3 }); }
    await viewer.waitForTimeout(2500);
    await shot(viewer, "outlaws-eye");
    for (let y = HEIGHT / 2 + 40; y > 120 && room.clients.length < 3; y -= 22) { await viewer.mouse.click(WIDTH / 2, y); await viewer.waitForTimeout(350); }
    if (room.clients.length < 3) { problems.push("outlaws: the viewer didn't get to watch"); await shot(viewer, "outlaws-eye"); }
    await viewer.waitForTimeout(2500);
    const all = [[one, "one"], [two, "two"], [viewer, "viewer"]], each = async (name) => { await Promise.all(all.map(([page, end]) => shot(page, `${part}-${name}-${end}`))); };
    room.nextStep?.clear();
    room.schedule = () => {}; // nobody runs out of time
    const { match } = room;
    match.turn = 0;
    const put = (owner, card, zone, more) => {
      const id = match.nextId++;
      match.monsters.push({ id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, look: "", bounty: 0, quick: 0, ...more });
      return id;
    };
    /** Plays these cards in the same moment, whoever's turn it is. */
    const enter = async (cards, name, moments) => {
      const plays = cards.map(([owner, card]) => {
        const side = match.sides[owner], id = match.nextId++;
        side.energies = side.energies.map(() => CARDS[card].planet ? `${CARDS[card].planet}-e1` : side.energies[0]);
        side.energy = 12;
        side.hand = [{ id, card }];
        return [owner, id];
      });
      room.publish([]);
      await one.waitForTimeout(900);
      for (const [owner, card] of plays) {
        match.turn = owner;
        room.perform(owner, { type: "play", card });
        // some destroy others as they come, so counting monsters says nothing
        if (match.sides[owner].hand.some(({ id }) => id === card)) { problems.push(`outlaws: ${name}, seat ${owner} couldn't play`); }
      }
      match.turn = 0;
      if (!moments.length) {
        // no pictures: how smooth it is. All three browsers draw at the same time
        const times = await one.evaluate(() => new Promise((done) => { const list = []; let last = performance.now(); const step = () => { const now = performance.now(); list.push(now - last); last = now; if (list.reduce((sum, t) => sum + t, 0) > 2600) { done(list); } else { requestAnimationFrame(step); } }; requestAnimationFrame(step); }));
        times.sort((a, b) => a - b);
        console.log(`${name}: ${times.length} frames in 2.6 seconds, half of them within ${times[times.length >> 1].toFixed(1)} ms, 99 of 100 within ${times[Math.floor(times.length * 0.99)].toFixed(1)}, the longest ${times.at(-1).toFixed(1)}`);
      }
      let at = 0;
      for (const moment of moments) { await one.waitForTimeout(Math.max(0, moment - at)); at = moment; await each(`${name}-${moment}`); }
      await one.waitForTimeout(2500);
    };
    match.monsters = [];
    put(1, "mosshara-huntress", 0, { bounty: 2 });
    put(0, "cindra-gunner", 0, { tired: true });
    put(1, "vitrix-deputy", 1, { bounty: 1 });
    if (part === "gambles") {
      const TRICK = "cindra-t2", GEAR = "vitrix-g", BIG = "cafe-m6", SMALL = "cindra-m1";
      const bet = () => match.bets[0];
      const deck = (...cards) => { match.sides[0].deck = [...Array(6).fill("cafe-m3"), ...cards.reverse()]; match.sides[0].hand = []; match.sides[0].energy = 12; };
      const go = (action, seat = 0) => {
        const bets = match.bets.length, stage = JSON.stringify(bet() ?? null);
        room.perform(seat, action);
        if (match.bets.length === bets && JSON.stringify(bet() ?? null) === stage) { problems.push(`gambles: ${JSON.stringify(action)} did nothing`); }
      };
      const click = async (page, x, y) => { await page.mouse.click(x, y); await page.waitForTimeout(600); };
      const ready = async (card) => { const id = put(0, card, -1, {}); room.publish([]); await one.waitForTimeout(900); return id; };
      match.monsters = match.monsters.filter((m) => m.zone >= 0);
      await one.waitForTimeout(2500);
      // one is turned over with the mouse: the one in the middle
      deck(BIG, TRICK, GEAR); go({ type: "activate", monster: await ready("vitrix-bartender") }); await one.waitForTimeout(900); await each("bartender");
      await click(one, WIDTH / 2, HEIGHT * 0.44);
      if (match.bets.length) { problems.push("gambles: clicking a card did nothing"); }
      await each("bartender-over"); await one.waitForTimeout(2600);
      const velvet = await ready("nocthra-velvet");
      deck(TRICK, BIG, GEAR); go({ type: "activate", monster: velvet }); await one.waitForTimeout(900); await each("velvet");
      go({ type: "bet", call: "trick" }); await one.waitForTimeout(1300); await each("velvet-over"); await one.waitForTimeout(2600);
      deck(BIG, SMALL, TRICK); go({ type: "move", monster: await ready("vitrix-cole"), to: 0 }); await one.waitForTimeout(900); await each("cole");
      go({ type: "bet", call: "two" }); await one.waitForTimeout(1300); await each("cole-over"); await one.waitForTimeout(2600);
      match.showdown = null; match.monsters = []; put(1, "cafe-m6", 0, { bonus: 20 });
      const play = async (card) => { const id = match.nextId++; match.sides[0].hand = [{ id, card }]; match.sides[0].energies = match.sides[0].energies.map(() => "nocthra-e1"); match.sides[0].pile = []; room.publish([]); await one.waitForTimeout(700); go({ type: "play", card: id }); };
      deck(BIG, BIG, TRICK, SMALL, "cafe-m3", BIG, GEAR); await play("nocthra-deadman"); await one.waitForTimeout(1600); await each("hand");
      // phones: the same hand upright and sideways, then back
      for (const [name, width, height] of [["tall", 390, 844], ["flat", 844, 390]]) { await one.setViewportSize({ width, height }); await one.waitForTimeout(1300); await shot(one, `gambles-hand-${name}`); }
      await one.setViewportSize({ width: WIDTH, height: HEIGHT }); await one.waitForTimeout(900);
      go({ type: "pick", card: bet().cards.find((c) => !c.hit).id }); await one.waitForTimeout(1600); await each("hand-over"); await one.waitForTimeout(2600);
      match.gears.push({ id: match.nextId++, owner: 0, card: "nocthra-luckystar", on: -1, acts: 0 });
      // the other player gambles, and the first one watches
      match.turn = 1; deck(BIG, SMALL, TRICK, GEAR); room.resolveTurn(); await one.waitForTimeout(3500); await each("star");
      for (const [name, width, height] of [["tall", 390, 844], ["flat", 844, 390]]) { await one.setViewportSize({ width, height }); await one.waitForTimeout(1300); await shot(one, `gambles-star-${name}`); }
      for (const page of [...pages, viewer]) { await page.context().close(); }
      continue;
    }
    if (part === "entrances") {
      const clear = () => { match.monsters = match.monsters.filter((m) => m.zone >= 0); };
      await enter([[0, "nocthra-mofu"], [1, "mosshara-ryu"]], "kage-midori", [900, 1700]); clear();
      await enter([[0, "cafe-herder"], [1, "vitrix-kunoichi"]], "chubei-tsurumi", [1500, 2300]); clear();
      await enter([[0, "mosshara-ryu"], [1, "cindra-phoenix"]], "two entrances, first time", []); clear();
      await enter([[0, "mosshara-ryu"], [1, "cindra-phoenix"]], "two entrances again", []);
      for (const page of [...pages, viewer]) { await page.context().close(); }
      continue;
    }
    if (part === "echoes") {
      const clear = () => { match.monsters = match.monsters.filter((m) => m.zone >= 0); };
      await enter([[0, "cindra-aurelia"], [1, "mosshara-horizon"]], "red-green", [900, 1700, 2500]); clear();
      await enter([[0, "vitrix-nymara"], [1, "cafe-aeternum"]], "two entrances, first time", []); clear();
      await enter([[0, "vitrix-nymara"], [1, "cafe-aeternum"]], "two entrances again", []);
      // what stands on both moons resonates, and what falls leaves its Power behind
      match.monsters = [];
      put(0, "cindra-legionnaire", 0); put(0, "vitrix-navigator", 1); const heir = put(0, "mosshara-glasshorn", -1); put(1, "mosshara-reef", 0); put(1, "nocthra-hive", 1); put(1, "nocthra-drone", -1);
      room.publish([]); await one.waitForTimeout(2500); await each("table");
      room.perform(0, { type: "move", monster: heir, to: 0 }); await one.waitForTimeout(1800); await each("showdown");
      match.showdown = null; match.monsters = [];
      put(0, "vitrix-moonworm", -1, { tired: true }); put(1, "vitrix-moonworm", 0); put(1, "nocthra-sentinel", 1); const scout = put(0, "vitrix-lantern", -1);
      match.turn = 0; room.publish([]); await one.waitForTimeout(2500); await each("worms-asleep");
      room.perform(0, { type: "move", monster: scout, to: 1 }); await one.waitForTimeout(500); await each("worms-coming"); await one.waitForTimeout(1800); await each("worms-there");
      if (match.monsters.some((m) => m.zone !== 1)) { problems.push("echoes: a Moon-Worm didn't come"); }
      for (const page of [...pages, viewer]) { await page.context().close(); }
      continue;
    }
    await enter([[0, "cindra-scarlett"], [1, "mosshara-atlas"]], "red-green", [700, 1500, 2300]);
    match.monsters = match.monsters.filter((m) => m.zone >= 0);
    await enter([[0, "nocthra-velvet"], [1, "vitrix-nyxara"]], "violet-blue", [700, 1500, 2300]);
    await each("table");
    match.monsters = match.monsters.filter((m) => m.zone >= 0);
    await enter([[0, "cindra-jax"], [1, "vitrix-seraphine"]], "two entrances, first time", []);
    match.monsters = match.monsters.filter((m) => m.zone >= 0);
    await enter([[0, "cindra-jax"], [1, "vitrix-seraphine"]], "two entrances again", []);
    match.monsters = match.monsters.filter((m) => m.zone >= 0);
    put(0, "nocthra-velvet", -1, {});
    room.publish([]);
    await one.waitForTimeout(1500);
    const velvet = match.monsters.find((m) => m.card === "nocthra-velvet").id;
    room.perform(0, { type: "activate", monster: velvet });
    room.perform(0, { type: "bet", call: "monster" });
    await one.waitForTimeout(700);
    await each("gamble");
    await one.waitForTimeout(2500);
    match.monsters = match.monsters.filter((m) => m.zone >= 0);
    const shooter = put(0, "cindra-scarlett", -1, {});
    room.publish([]);
    await one.waitForTimeout(1500);
    room.perform(0, { type: "move", monster: shooter, to: 1 });
    await one.waitForTimeout(1800);
    await each("showdown");
    await one.setViewportSize({ width: 390, height: 844 });
    await one.waitForTimeout(1200);
    await shot(one, "outlaws-tall");
    for (const page of [...pages, viewer]) { await page.context().close(); }
  }
  if (wants("herder")) {
    // the Mofu Herder comes, his flock with him, and one whistle later both of them go to a moon
    const page = await open(4, ["cindra", "mosshara"]);
    await page.keyboard.press("Space");
    await page.waitForSelector("html[data-connected=true]", { state: "attached", timeout: 60_000 });
    const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    for (let i = 0; i < 200 && room.state.phase !== "playing"; i++) { await page.waitForTimeout(100); }
    room.nextStep?.clear();
    room.schedule = () => {}; // the regular waits
    const { match } = room, card = match.nextId++, mine = (name) => match.monsters.find((m) => m.owner === 0 && m.card === name)?.id;
    match.turn = 0;
    match.sides[0].pile = match.sides[0].pile.slice(-3);
    match.sides[0].energy = 9;
    match.sides[0].hand = [{ id: card, card: "cafe-herder" }];
    room.state.seconds = 90;
    room.publish([]);
    await page.waitForTimeout(2500);
    await page.mouse.move(640, 690, { steps: 4 });
    await page.waitForTimeout(1200);
    await shot(page, "herder-card");
    await page.mouse.move(640, 60);
    room.perform(0, { type: "play", card });
    await page.waitForTimeout(3500);
    await shot(page, "herder-came");
    room.perform(0, { type: "activate", monster: mine("cafe-herder") });
    await page.waitForTimeout(700);
    await shot(page, "herder-whistle");
    room.perform(0, { type: "move", monster: mine("cindra-mofu"), to: 0 });
    room.perform(0, { type: "move", monster: mine("mosshara-mofu"), to: 1 });
    await page.waitForTimeout(2500);
    await shot(page, "herder-moons");
    await page.context().close();
  }
  if (wants("hand")) {
    // sorting the hand, with a mouse and with a finger, on your own turn and on theirs
    const expect = (ok, what) => { console.log(ok ? "ok" : "WRONG", what); if (!ok) { problems.push(`hand: ${what}`); } };
    const pages = [await open(5, ["cindra", "nocthra"]), await open(6, ["vitrix", "mosshara"], undefined, true)], [mouse, phone] = pages;
    for (const page of pages) { await page.keyboard.press("Space"); await page.waitForTimeout(900); }
    const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    room.pace = 0.1;
    for (let i = 0; i < 200 && room.state.phase !== "playing"; i++) { await mouse.waitForTimeout(100); }
    room.pace = 1;
    room.nextStep?.clear();
    room.schedule = () => {}; // nobody runs out of time
    const { match } = room, named = (name) => Object.keys(CARDS).find((id) => CARDS[id].name === name);
    const deal = (...names) => names.map((name) => ({ id: match.nextId++, card: named(name) }));
    for (const side of match.sides) { side.hand = deal("Boba Wisp", "Storm Jelly", "Magma Hydra", "Oven Golem", "Ember Archer"); side.energy = 4; }
    match.turn = 0;
    room.publish([]);
    await mouse.waitForTimeout(2500);
    /** The cards in the hand from left to right: which one it was when they were dealt, and where it is, in CSS pixels. */
    const cards = async (page) => {
      await seeStage(page);
      return page.evaluate(() => {
        const layers = [], walk = (node) => { if (node.sortableChildren && node.children.length > 2 && node.children.every(({ show }) => show)) { layers.push(node); } for (const child of node.children ?? []) { walk(child); } };
        walk(globalThis.seenStage);
        const [layer] = layers, dealt = layer.children.map(({ uid }) => uid).sort((a, b) => a - b);
        return layer.children.filter(({ visible }) => visible).map((card) => { const { x, y } = card.getGlobalPosition(); return { n: dealt.indexOf(card.uid), x, y }; }).sort((a, b) => a.x - b.x);
      });
    };
    const order = async (page) => (await cards(page)).map(({ n }) => n).join("");
    const settle = () => mouse.waitForTimeout(450);
    expect(await order(mouse) === "01234" && await order(phone) === "01234", "dealt in order");

    const row = await cards(mouse), low = HEIGHT - 60;
    const carry = async (...way) => { const [[x, y], ...rest] = way; await mouse.mouse.move(x, low); await mouse.waitForTimeout(400); await mouse.mouse.move(x, y, { steps: 4 }); await mouse.mouse.down(); for (const to of rest) { await mouse.mouse.move(...to, { steps: 6 }); } await settle(); };
    await carry([row[0].x, low], [row[2].x + 20, low]);
    await shot(mouse, "hand-sorting");
    await mouse.mouse.up();
    await settle();
    expect(await order(mouse) === "12034", `the first card goes to the middle: ${await order(mouse)}`);
    await carry([row[4].x, HEIGHT - 300], [row[0].x, HEIGHT - 300]); // by the top of the enlarged card
    await mouse.mouse.up();
    await settle();
    expect(await order(mouse) === "41203" && match.sides[0].hand.length === 5, `held at its top it's sorted and not played: ${await order(mouse)}`);
    await carry([row[1].x, low], [row[3].x, low], [640, 20], [20, 300]);
    await shot(mouse, "hand-over-table");
    await mouse.mouse.move(row[3].x, low, { steps: 6 });
    await mouse.mouse.move(row[1].x, low, { steps: 6 });
    await mouse.mouse.up();
    await settle();
    expect(await order(mouse) === "41203", `carried out and back: ${await order(mouse)}`);
    await carry([row[2].x, low], [row[2].x, HEIGHT * 0.6]); // Magma Hydra costs too much
    await mouse.mouse.up();
    await settle();
    await shot(mouse, "hand-refused");
    expect(await order(mouse) === "41203" && match.sides[0].hand.length === 5, `what can't be played goes back: ${await order(mouse)}`);
    await carry([row[3].x, low], [row[3].x, HEIGHT * 0.6]); // the Boba Wisp
    await mouse.mouse.up();
    await settle();
    expect(match.sides[0].hand.length === 4 && match.monsters.some(({ card }) => card === named("Boba Wisp")), "a card is still played on the table");
    const { whyNot } = await server.ssrLoadModule("/src/shared/rules.ts"), [ally] = match.monsters;
    for (const [aim, target, spot] of [["ally", { monster: ally?.id }, [640, 510]], ["moon", { moon: 1 }, [850, 335]]]) {
      match.sides[0].energy = 9;
      match.sides[0].energies.push("cindra", "vitrix", "mosshara", "nocthra");
      if (aim === "moon") { ally.zone = 1; }
      const one = { id: match.nextId++, card: "" };
      match.sides[0].hand.push(one);
      const fits = Object.keys(CARDS).find((id) => { one.card = id; return CARDS[id].type === "trick" && CARDS[id].aim === aim && whyNot(match, 0, { type: "play", card: one.id, ...target }) === null; });
      if (!fits) { throw new Error(`hand: no Trick for ${aim}`); }
      room.publish([]);
      await settle();
      const last = (await cards(mouse)).at(-1);
      await carry([last.x, low], spot);
      await mouse.mouse.up();
      await settle();
      expect(!match.sides[0].hand.includes(one), `${CARDS[one.card]?.name} is still played on ${aim === "ally" ? "a monster" : "a moon"}`);
    }
    match.sides[0].hand.push(...deal("Boba Wisp"));
    room.publish([]);
    await settle();
    await shot(mouse, "hand-sorted");
    await mouse.mouse.move(1140, 36);
    await settle();
    await shot(mouse, "hand-rules");

    // the phone, on the enemy's turn
    const cdp = await phone.context().newCDPSession(phone), touch = (type, ...at) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: at.map(([x, y]) => ({ x, y })) });
    const small = await cards(phone), step = small[1].x - small[0].x, from = [small[0].x - step / 2, small[0].y];
    await touch("touchStart", from);
    await settle();
    for (let i = 1; i <= 6; i++) { await touch("touchMove", [from[0], from[1] - i * 7]); }
    await settle();
    expect(await order(phone) === "01234", `lifting a card leaves it where it is: ${await order(phone)}`);
    for (let i = 1; i <= 8; i++) { await touch("touchMove", [from[0] + (i / 8) * step * 3, from[1] - 42]); }
    await settle();
    await shot(phone, "hand-phone-sorting");
    await touch("touchEnd");
    await settle();
    expect(await order(phone) === "12304", `a finger sorts on their turn too: ${await order(phone)}`);
    await shot(phone, "hand-phone-sorted");
    await phone.touchscreen.tap(320, 18);
    await settle();
    await shot(phone, "hand-phone-rules");
    for (const page of pages) { await page.context().close(); }
  }
  if (wants("social")) {
    // café regulars, forecasts, table talk, the recap and friends
    const { nextAction } = await server.ssrLoadModule("/src/shared/bot.ts"), { activeSeat, at } = await server.ssrLoadModule("/src/shared/rules.ts");
    const expect = (ok, what) => { if (!ok) { problems.push(`social: ${what}`); } };
    const twoDecks = (profile) => {
      profile.guide.hidden = true;
      profile.regulars = ["pip", "bruno"];
      const cards = starterDeck(["mosshara", "nocthra"]);
      cards.forEach((id, i) => addCopy(profile, id, { id: 20000 + i, grade: 8, graded: false }));
      putDeck(profile, { id: 2, name: "Moss and night", cards, energy: [] });
    };
    /** Where a text on the canvas is, in CSS pixels. */
    const find = async (page, text) => { await seeStage(page); return page.evaluate((text) => {
      const walk = (node) => {
        if (!node.visible) { return null; }
        if (typeof node.text === "string" && node.text.startsWith(text)) { return node; }
        for (const child of [...node.children ?? []].reverse()) { const found = walk(child); if (found) { return found; } }
        return null;
      };
      const found = walk(globalThis.seenStage), box = found?.getBounds();
      return box ? [box.x + box.width / 2, box.y + box.height / 2] : null;
    }, text); };
    const press = async (page, text, wait = 900) => {
      const where = await find(page, text);
      expect(where, `nothing says "${text}"`);
      if (where) { await page.mouse.click(...where); }
      await page.waitForTimeout(wait);
    };
    const sizes = async (page, name) => {
      for (const [kind, width, height] of [["", WIDTH, HEIGHT], ["-tall", 390, 844], ["-flat", 844, 390]]) {
        await page.setViewportSize({ width, height });
        await page.mouse.move(2, height - 2);
        await page.waitForTimeout(800);
        await shot(page, `social-${name}${kind}`);
      }
      await page.setViewportSize({ width: WIDTH, height: HEIGHT });
      await page.waitForTimeout(700);
    };
    const ana = await open(41, ["vitrix", "cindra"], twoDecks), { room } = floor(), anaClient = room.clients[0];
    const ben = await open(42, ["mosshara", "vitrix"], twoDecks), benClient = room.clients[1];
    await sizes(ana, "cafe");

    await ana.keyboard.press("Space");
    await ana.waitForSelector("html[data-connected=true]", { state: "attached", timeout: 60_000 });
    await ana.waitForTimeout(1000);
    await sizes(ana, "waiting");
    let match = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "cafe")?.roomId);
    await press(ana, "Play a regular", 1500);
    expect(match.state.browsing, "choosing a regular doesn't pause");
    await sizes(ana, "regulars");
    await press(ana, "Champions");
    await sizes(ana, "champions");
    await press(ana, "Regulars");
    await press(ana, "Kiko", 1500);
    expect(match.state.sides[1]?.regular === "kiko", "kiko didn't sit down");
    await ana.waitForTimeout(600);
    await shot(ana, "social-talk");
    await ben.waitForTimeout(800);
    await shot(ben, "social-seated-regular");
    match.pace = 0.15;
    const fight = async (seat, until) => {
      match.actions = [10, 10];
      for (let i = 0; i < 1500 && !until() && match.state.phase !== "over" && match.state.phase !== "finisher"; i++) {
        const now = activeSeat(match.match);
        if (match.state.phase === "playing" && (now === seat || seat < 0)) { const seat = now; const next = nextAction(match.match, seat); if (next) { match.perform(seat, next); } else if (match.match.showdown) { match.perform(seat, { type: "pass" }); } else { match.resolveTurn(); } }
        await ana.waitForTimeout(25);
      }
    };
    const myTurn = () => match.state.phase === "playing" && !match.match.showdown && match.match.turn === 0 && match.match.round >= 3
      && match.match.monsters.some((m) => m.owner === 0 && !m.tired) && [0, 1].some((moon) => at(match.match, moon, 1).length > 0);
    await fight(0, myTurn);
    match.pace = 1;
    await ana.waitForTimeout(1500);
    await sizes(ana, "turn");
    const end = await find(ana, "End turn");
    expect(end, "no End turn");
    // pick up one of my monsters and carry it toward a moon
    let carried = false;
    for (const y of [0.66, 0.62, 0.7, 0.58]) {
      for (const x of [0.5, 0.44, 0.56, 0.38, 0.62, 0.3, 0.7]) {
        if (carried) { break; }
        await ana.mouse.move(WIDTH * x, HEIGHT * y);
        await ana.mouse.down();
        await ana.mouse.move(WIDTH * x + 30, HEIGHT * y - 30, { steps: 3 });
        await ana.waitForTimeout(150);
        if (await find(ana, "You hold") || await find(ana, `${match.state.sides[1].name} holds`) || await find(ana, "Standoff") || await find(ana, "Nobody stays")) { carried = true; break; }
        await ana.mouse.move(WIDTH * x, HEIGHT * y);
        await ana.mouse.up();
        await ana.keyboard.press("Escape");
      }
    }
    expect(carried, "no forecast while carrying a monster");
    if (carried) { await shot(ana, "social-forecast"); await ana.mouse.move(WIDTH / 2, HEIGHT * 0.66, { steps: 3 }); await ana.mouse.up(); await ana.waitForTimeout(500); }
    for (let i = 0; i < 9; i++) {
      await ana.mouse.move(WIDTH / 2 + (i - 4) * 70, HEIGHT - 50);
      await ana.mouse.down();
      await ana.mouse.move(WIDTH / 2, HEIGHT * 0.62, { steps: 4 });
      await ana.waitForTimeout(200);
      await ana.mouse.move(WIDTH / 2, HEIGHT - 30);
      await ana.mouse.up();
    }
    match.pace = 0.15;
    const schedule = match.schedule.bind(match);
    match.schedule = () => { if (!(match.match.showdown && activeSeat(match.match) === 0)) { schedule(); } };
    await fight(0, () => match.state.phase === "playing" && !!match.match.showdown && activeSeat(match.match) === 0);
    if (match.state.phase === "playing" && match.match.showdown) { await ana.waitForTimeout(1500); await sizes(ana, "showdown"); }
    else { problems.push("social: no showdown came"); }
    await ana.mouse.click(WIDTH - 330, 36);
    await ana.waitForTimeout(500);
    await shot(ana, "social-talk-menu");
    await press(ana, "Nice move", 600);
    match.schedule = schedule;
    match.pace = 0.02;
    schedule();
    await fight(0, () => match.match.round >= 8);
    for (let i = 0; i < 100 && !["playing", "finisher", "over"].includes(match.state.phase); i++) { await ana.waitForTimeout(50); }
    match.actions[0] = 10;
    if (match.state.phase === "playing") { match.match.winner = 0; match.end([]); }
    for (let i = 0; i < 200 && match.state.phase !== "over"; i++) { await ana.waitForTimeout(100); }
    await ana.waitForTimeout(2000);
    await sizes(ana, "recap");
    await press(ana, "Deck: ");
    await shot(ana, "social-switch-deck");
    await press(ana, "Starter deck");
    expect(match.picked[0] === 1, "the deck wasn't switched");
    await press(ana, "Back to the café", 1500);

    floor().stand([0, 2.5], [0.9, 2.5]);
    await ana.waitForTimeout(1200);
    room.floorMessages.friendAsk(benClient, { guest: anaClient.sessionId });
    await ana.waitForTimeout(1200);
    await shot(ana, "social-friend-ask");
    await press(ana, "Yes");
    await ana.keyboard.press("KeyG");
    await ana.waitForTimeout(1200);
    await sizes(ana, "friends");
    await press(ana, "Your name");
    await ana.fill("#nickname", "Moonwalker");
    await press(ana, "Save name");
    expect(room.state.guests.get(anaClient.sessionId).name === "Moonwalker", "the name didn't change");
    await sizes(ana, "name");
    await ana.keyboard.press("Escape");
    await ana.waitForTimeout(600);
    anaClient.send("friendHere", { guest: benClient.sessionId, name: "Ben" });
    await ana.waitForTimeout(1500);
    await sizes(ana, "card");
    await press(ana, "Mute", 500);
    expect(await find(ana, "Unmute"), "mute didn't take");
    await press(ana, "Unmute", 500);
    await ana.keyboard.press("Escape");
    await ana.keyboard.press("KeyG");
    await ana.waitForTimeout(800);
    await press(ana, "Play together");
    await ben.waitForTimeout(1000);
    await press(ben, "Play", 1500);
    match = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name, roomId }) => name === "cafe" && matchMaker.getLocalRoomById(roomId)?.clients.length === 2)?.roomId);
    expect(match, "friends didn't get a match");
    if (match) {
      match.pace = 0.05;
      for (let i = 0; i < 300 && match.state.phase !== "playing"; i++) { await ana.waitForTimeout(100); }
      await fight(-1, () => match.match.round >= 3);
      match.actions = [10, 10];
      for (let i = 0; i < 100 && match.state.phase !== "playing"; i++) { await ana.waitForTimeout(50); }
      if (match.state.phase === "playing") { match.match.winner = 0; match.end([]); }
      for (let i = 0; i < 200 && match.state.phase !== "over"; i++) { await ana.waitForTimeout(100); }
      await ana.waitForTimeout(1800);
      await shot(ana, "social-recap-players");
    }
    await ana.context().close();
    await ben.context().close();
    const phone = await open(43, ["cindra", "vitrix"], twoDecks, true);
    const tap = async (text, wait = 900) => { const where = await find(phone, text); expect(where, `nothing says "${text}" on a phone`); if (where) { await phone.touchscreen.tap(...where); } await phone.waitForTimeout(wait); };
    const mine = await find(phone, "My Collection");
    await phone.touchscreen.tap(mine[0] - 130, mine[1]);
    await phone.waitForTimeout(900);
    await tap("Your name");
    await phone.fill("#nickname", "Pocket Moon");
    await tap("Save name");
    await shot(phone, "social-phone-name");
    expect(await find(phone, "Use my usual name"), "the phone didn't save a name");
    await tap("Close", 600);
    floor().stand([0, 2.5]);
    await phone.waitForTimeout(800);
    await tap(await find(phone, "Play") ? "Play" : "Sit here", 2000);
    await tap("Play a regular", 1200);
    await tap("Champions");
    await tap("Magnus", 2500);
    expect(await find(phone, "Magnus (Champion)"), "no champion came on a phone");
    await shot(phone, "social-phone-match");
    await phone.context().close();
  }
} catch (err) { problems.push(err.message); } finally {
  await browser.close();
  await server.close();
}
if (problems.length) { console.error([...new Set(problems)].join("\n")); }
process.exit(problems.length ? 1 : 0);
