import assert from "assert";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { buyFurniture, changeHome, createHome, deleteHome, findHomes, homesOf, loadHome, movePiece, packPiece, placePiece, rebuildHome, switchLamp, HOMES_PER_PAGE, type Home } from "../src/homes.js";
import { openLocal } from "../src/localDatabase.js";
import { loadProfile, updateProfile } from "../src/profiles.js";
import type { Profile } from "../src/shared/collection.js";
import { FURNITURE, MAX_OF_A_KIND } from "../src/shared/furniture.js";
import { MAX_HOMES, SIZES, buildPrice } from "../src/shared/home.js";
import { db, savePlayer } from "../src/storage.js";

describe("rooms, saved", () => {
  let players = 0;
  /** Someone new with these coins and this furniture. */
  async function owner(coins = 0, furniture: Record<string, number> = {}) {
    const player = `homes-${players++}`;
    await savePlayer(player, { coins, furniture });
    return player;
  }
  const make = async (player: string, layout = "studio", name = "Den") => {
    const home = await updateProfile(player, (profile, saving) => createHome(saving, player, profile, "Mochi", { name, layout }));
    assert.ok(typeof home !== "string", String(home));
    return home;
  };
  const place = (player: string, home: Home, kind: string, x: number, z: number, turn = 0) =>
    updateProfile(player, (profile, saving) => placePiece(saving, player, profile, home.id, { kind, x, z, turn }));
  const inventory = async (player: string) => (await loadProfile(player)).furniture;
  const standing = async (home: Home) => (await loadHome(home.id)).pieces.map(({ kind }) => kind).sort();

  it("give everyone a small one for free, and sell up to five", async () => {
    const poor = await owner(SIZES.S.price - 1);
    const refused = await updateProfile(poor, (profile, saving) => createHome(saving, poor, profile, "Mochi", { name: "Big", layout: "loft" }));
    assert.strictEqual(refused, "Not enough coins");
    const first = await make(poor);
    assert.deepStrictEqual([first.name, first.access, (await loadProfile(poor)).coins], ["Den", "open", SIZES.S.price - 1]);
    assert.strictEqual(await updateProfile(poor, (profile, saving) => createHome(saving, poor, profile, "Mochi", { layout: "studio" })), "Not enough coins");

    const rich = await owner(5000);
    for (const layout of ["loft", "studio", "hall", "corner", "orbit"]) { await make(rich, layout); }
    assert.strictEqual((await loadProfile(rich)).coins, 5000 - SIZES.M.price - 2 * SIZES.S.price - 2 * SIZES.L.price);
    assert.match(String(await updateProfile(rich, (profile, saving) => createHome(saving, rich, profile, "Mochi", { layout: "studio" }))), new RegExp(`${MAX_HOMES}`));
    assert.strictEqual((await homesOf(rich)).length, MAX_HOMES);
    for (const layout of ["castle", undefined, "constructor"]) { assert.strictEqual(typeof await updateProfile(poor, (profile, saving) => createHome(saving, poor, profile, "Mochi", { layout })), "string"); }
  });

  it("sell furniture for coins, only what there is", async () => {
    const player = await owner(FURNITURE.chair.price * 2 + 1);
    const buy = (kind: unknown) => updateProfile(player, (profile) => buyFurniture(profile, kind));
    assert.strictEqual(typeof await buy("throne"), "string");
    assert.ok(!(await loadProfile(player)).guide.done.includes("furniture"), "nothing bought, so the step isn't done");
    assert.deepStrictEqual([await buy("chair"), await buy("chair"), await buy("chair"), typeof await buy("throne")], [undefined, undefined, "Not enough coins", "string"]);
    const { coins, furniture, guide } = await loadProfile(player);
    assert.deepStrictEqual([coins, furniture, guide.done], [1, { chair: 2 }, ["furniture"]]);
    const poor = await owner(0);
    assert.strictEqual(await updateProfile(poor, (profile) => buyFurniture(profile, "chair")), "Not enough coins");
    assert.deepStrictEqual((await loadProfile(poor)).guide.done, []);
    const full = { coins: 1000, furniture: { chair: MAX_OF_A_KIND } } as unknown as Profile;
    assert.strictEqual(typeof buyFurniture(full, "chair"), "string");
    assert.strictEqual(full.coins, 1000);
  });

  it("hold a piece in one place only: the inventory or one room", async () => {
    const player = await owner(5000, { chair: 1 });
    const [den, attic] = [await make(player), await make(player, "loft", "Attic")];
    const placed = await place(player, den, "chair", 3, 3);
    assert.ok(typeof placed !== "string");
    assert.deepStrictEqual([await inventory(player), await standing(den)], [{}, ["chair"]]);
    assert.match(String(await place(player, attic, "chair", 3, 3)), /no more/);
    const [{ id }] = placed.pieces;
    await updateProfile(player, (_, saving) => movePiece(saving, player, den.id, id, { x: 4, z: 2, turn: 1 }));
    const [moved] = (await loadHome(den.id)).pieces;
    assert.deepStrictEqual(moved, { id, kind: "chair", x: 4, z: 2, turn: 1, on: true });
    await updateProfile(player, (profile, saving) => packPiece(saving, player, profile, den.id, id));
    assert.strictEqual(typeof await updateProfile(player, (profile, saving) => packPiece(saving, player, profile, den.id, id)), "string", "once");
    assert.deepStrictEqual([await inventory(player), await standing(den)], [{ chair: 1 }, []]);
    assert.ok(typeof await place(player, attic, "chair", 3, 3) !== "string");
    assert.deepStrictEqual([await inventory(player), await standing(den), await standing(attic)], [{}, [], ["chair"]]);
  });

  it("don't double a piece that two windows place at once", async () => {
    const player = await owner(5000, { chair: 1 });
    const [den, attic] = [await make(player), await make(player, "loft")];
    const results = await Promise.all([place(player, den, "chair", 3, 3), place(player, attic, "chair", 3, 3), place(player, den, "chair", 5, 3)]);
    assert.strictEqual(results.filter((result) => typeof result !== "string").length, 1);
    assert.deepStrictEqual([await inventory(player), [...await standing(den), ...await standing(attic)]], [{}, ["chair"]]);
  });

  it("change nothing when a piece can't go there, or for anyone but the owner", async () => {
    const player = await owner(0, { chair: 2, "floor-lamp": 1 }), thief = await owner(0, { chair: 1 });
    const den = await make(player), room = await place(player, den, "chair", 3, 3);
    assert.ok(typeof room !== "string");
    const [{ id }] = room.pieces;
    for (const [x, z] of [[3, 3], [1, 0], [9, 9], [0.5, 1]]) { assert.strictEqual(typeof await place(player, den, "chair", x, z), "string"); }
    const theirs = [
      () => place(thief, den, "chair", 5, 3), () => updateProfile(thief, (_, saving) => movePiece(saving, thief, den.id, id, { x: 5, z: 3, turn: 0 })),
      () => updateProfile(thief, (profile, saving) => packPiece(saving, thief, profile, den.id, id)), () => updateProfile(thief, (_, saving) => changeHome(saving, thief, den.id, { name: "Mine" })),
      () => updateProfile(thief, (profile, saving) => deleteHome(saving, thief, profile, den.id)),
    ];
    for (const attempt of theirs) { assert.strictEqual(typeof await attempt(), "string"); }
    assert.deepStrictEqual([await inventory(player), await inventory(thief), await standing(den), (await loadHome(den.id)).name], [{ chair: 1, "floor-lamp": 1 }, { chair: 1 }, ["chair"], "Den"]);
    assert.strictEqual(typeof await updateProfile(player, (_, saving) => switchLamp(saving, player, den.id, id)), "string", "a chair isn't a lamp");
    const lit = await place(player, den, "floor-lamp", 5, 3);
    assert.ok(typeof lit !== "string");
    const off = await updateProfile(player, (_, saving) => switchLamp(saving, player, den.id, lit.pieces[1].id));
    assert.deepStrictEqual(typeof off !== "string" && off.pieces.map(({ on }) => on), [true, false]);
  });

  it("sell another floor and wall once for each room", async () => {
    const small = buildPrice("floor", "planks", "S"), large = buildPrice("wall", "arches", "L"), player = await owner(5000);
    const den = await make(player), hall = await make(player, "hall"), coins = async () => (await loadProfile(player)).coins, start = await coins();
    const build = (home: Home, part: unknown, kind: unknown, buy: unknown = true, who = player) => updateProfile(who, (profile, saving) => rebuildHome(saving, who, profile, home.id, { part, kind, buy }));
    const looks = async (home: Home) => { const { floorKind, wallKind, built } = await loadHome(home.id); return [floorKind, wallKind, built]; };
    assert.deepStrictEqual(await looks(den), ["tiles", "panorama", []]);
    // nobody pays by mistake, for what isn't there, or for someone else's room
    for (const buy of [undefined, false, "yes"]) { assert.strictEqual(typeof await build(den, "floor", "planks", buy ?? null), "string"); }
    for (const [part, kind] of [["floor", "arches"], ["wall", "planks"], ["floor", "constructor"], ["pieces", "planks"], [undefined, undefined]]) { assert.strictEqual(typeof await build(den, part, kind), "string"); }
    assert.strictEqual(typeof await build(den, "floor", "planks", true, await owner(5000)), "string");
    assert.deepStrictEqual([await looks(den), await coins()], [["tiles", "panorama", []], start]);
    // two windows at once
    await Promise.all([build(den, "floor", "planks"), build(den, "floor", "planks")]);
    assert.deepStrictEqual([await looks(den), await coins()], [["planks", "panorama", ["planks"]], start - small]);
    // back and forth is free, also without `buy`
    for (const kind of ["tiles", "planks", "tiles"]) { assert.ok(typeof await build(den, "floor", kind, false) !== "string"); }
    assert.deepStrictEqual([await looks(den), await coins()], [["tiles", "panorama", ["planks"]], start - small]);
    assert.ok(typeof await build(hall, "wall", "arches") !== "string");
    assert.strictEqual(typeof await build(hall, "floor", "planks", false), "string", "it's only built in the other room");
    assert.deepStrictEqual([await looks(hall), await coins()], [["tiles", "arches", ["arches"]], start - small - large]);
    const poor = await owner(small - 1), shed = await make(poor);
    assert.strictEqual(await build(shed, "floor", "planks", true, poor), "Not enough coins");
    assert.deepStrictEqual([await looks(shed), (await loadProfile(poor)).coins], [["tiles", "panorama", []], small - 1]);
  });

  it("give all furniture back when they're deleted", async () => {
    const player = await owner(0, { chair: 2, sofa: 1 });
    const den = await make(player);
    for (const [kind, x] of [["chair", 3], ["chair", 4], ["sofa", 5]] as const) { await place(player, den, kind, x, 3); }
    await updateProfile(player, (profile, saving) => deleteHome(saving, player, profile, den.id));
    assert.deepStrictEqual([await inventory(player), await loadHome(den.id), await homesOf(player)], [{ chair: 2, sofa: 1 }, null, []]);
  });

  it("are found by name, those with guests first and closed ones never", async () => {
    const [player, me] = [await owner(9000), await owner(0)];
    const names = Array.from({ length: 5 }, (_, i) => `Zebra 100% ${i}`), homes: Home[] = [];
    for (const name of names) { homes.push(await make(player, "studio", name)); }
    const mine = await make(me, "studio", "Zebra mine");
    await updateProfile(player, (_, saving) => changeHome(saving, player, homes[1].id, { access: "closed" }));
    await updateProfile(player, (_, saving) => changeHome(saving, player, homes[2].id, { access: "bell" }));
    const found = await findHomes(me, [homes[3].id, mine.id, homes[1].id, homes[0].id], "zebra 100%", 0);
    assert.deepStrictEqual(found.homes.map(({ name }) => name), [names[3], names[0], names[2], names[4]]);
    assert.ok(found.homes.every((home) => !("player" in home)), "nobody learns whose player id it is");
    assert.deepStrictEqual((await findHomes(me, [], "zebra_", 0)).homes, [], "it's text, not a pattern");
    // over several pages every room comes once
    const crowd = await Promise.all([0, 1, 2].map(() => owner(9000)));
    for (const each of crowd) { for (let i = 0; i < 4; i++) { await make(each, "studio", "Quokka"); } }
    const all = await findHomes(me, [], "quokka", 0), busy = [all.homes[5].id, all.homes[2].id];
    const pages = [await findHomes(me, busy, "quokka", 0), await findHomes(me, busy, "quokka", 1)];
    assert.deepStrictEqual(pages.map(({ homes, more }) => [homes.length, more]), [[HOMES_PER_PAGE, true], [12 - HOMES_PER_PAGE, false]]);
    assert.deepStrictEqual(pages[0].homes.slice(0, 2).map(({ id }) => id), busy);
    assert.strictEqual(new Set(pages.flatMap(({ homes }) => homes.map(({ id }) => id))).size, 12);
  });

  it("read rooms with furniture and floor plans that aren't in the game anymore", async () => {
    await db.home.create({ data: { id: "old", player: "x", name: "Old", host: "x", layout: "castle", access: "??", floor: "lava", floorKind: "lava", wallKind: "planks", pieces: [{ id: "a", kind: "throne", x: 0, z: 0, turn: 0, on: true }] } });
    const home = await loadHome("old");
    assert.deepStrictEqual([home.layout, home.access, home.pieces, home.floor, home.wall, home.floorKind, home.wallKind, home.built], ["studio", "closed", [], "plum", "night", "tiles", "panorama", []]);
  });

  it("lose and double nothing when the server is killed while a piece is placed", async () => {
    await Promise.all((["between", "after"] as const).map(async (when) => {
      const dir = mkdtempSync(join(tmpdir(), "homes-"));
      try {
        const fresh = await openLocal(dir);
        await fresh.query("INSERT INTO players VALUES ('ana', $1)", [{ furniture: { chair: 1 } }]);
        await fresh.query("INSERT INTO homes (id, player, name, host, layout, pieces) VALUES ('den', 'ana', 'Den', 'Mochi', 'studio', '[]')");
        await fresh.close();
        const child = spawn(process.execPath, ["--import", "tsx", "test/crashHome.ts", when], { env: { ...process.env, STATE_DIRECTORY: dir } });
        let out = "", err = "";
        child.stdout.on("data", (data) => { out += data; });
        child.stderr.on("data", (data) => { err += data; });
        await new Promise((resolve) => child.on("close", resolve));
        assert.strictEqual(out, when, err);
        const again = await openLocal(dir);
        const { rows: [{ data, pieces }] } = await again.query<{ data: Profile; pieces: unknown[] }>("SELECT data, pieces FROM players, homes");
        await again.close();
        assert.deepStrictEqual([data.furniture, pieces.length], when === "after" ? [{}, 1] : [{ chair: 1 }, 0], when);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }));
  }).timeout(60_000);
});
