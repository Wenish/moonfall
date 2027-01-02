import assert from "assert";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { CREATURES } from "../src/client/creatureList.js";
import { ROOM_PROPS } from "../src/client/cafeParts.js";
import { HOME_PROPS, LAMP_LIGHTS, LAMP_POOLS, RUG_ROLLS } from "../src/client/homeParts.js";
import { unpackModels } from "../src/client/modelFile.js";
import { PROPS } from "../src/client/parts.js";
import { hasFoil } from "../src/client/foil.js";
import { CARDS } from "../src/shared/cards.js";
import { FURNITURE, TILE } from "../src/shared/furniture.js";

const ASSETS = "public/assets";
const sizeOf = (folder: string): number => readdirSync(folder, { withFileTypes: true })
  .reduce((sum, file) => sum + (file.isDirectory() ? sizeOf(join(folder, file.name)) : statSync(join(folder, file.name)).size), 0);

/** What makes the art direction visible has to be there for every card, also for ones added later. See Documentation/ArtDirection. */
describe("art", () => {
  const data = gunzipSync(readFileSync(join(ASSETS, "models.bin")));
  const models = unpackModels(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);

  it("has a sculpture for every monster and everything on the table, in the café and in rooms (npm run art:models, npm run creatures)", () => {
    const wanted = [...Object.keys(PROPS), ...Object.keys(ROOM_PROPS), ...Object.keys(HOME_PROPS)], monsters = Object.values(CARDS).filter(({ type }) => type === "monster").map(({ id }) => id);
    assert.deepStrictEqual([wanted.filter((id) => !models.has(id)), monsters.filter((id) => !CREATURES.has(id))], [[], []]);
    for (const [id, { positions, indices }] of models) {
      assert.ok(positions.length > 0 && positions.every(Number.isFinite), `${id} has broken points`);
      assert.ok(indices.every((i) => i < positions.length / 3), `${id} has a corner without a point`);
    }
  });

  it("has a light model for every piece of furniture that stays on its tiles, with its seats free", () => {
    // the game table is the café's
    const pieces = Object.values(FURNITURE).filter(({ table }) => !table);
    assert.deepStrictEqual(Object.keys(HOME_PROPS).sort(), [...pieces.map(({ id }) => `home-${id}`), ...pieces.filter(({ gate }) => gate === true).map(({ id }) => `home-${id}-leaf`), "home-lift", "home-counter"].sort());
    for (const id of ["home-lift", "home-counter"]) { assert.ok(models.get(id).positions.length / 3 <= 2000, id); }
    for (const { id, size: [across, deep], seats = [], flat, divider, gate } of pieces) {
      const { positions } = models.get(`home-${id}`), room = flat ? 0.001 : -0.03, side = divider || gate === true || gate === "flap" ? 0.001 : room;
      assert.ok(positions.length / 3 <= 1300, `${id} has ${positions.length / 3} points`);
      if (gate === true) {
        const leaf = models.get(`home-${id}-leaf`).positions;
        assert.ok(leaf.length / 3 <= 1300, `${id}'s leaf has ${leaf.length / 3} points`);
        for (let i = 0; i < leaf.length; i += 3) { assert.ok(leaf[i] >= -0.05 && leaf[i] <= 0.341 && Math.abs(leaf[i + 2]) <= 0.08 && leaf[i + 1] > -0.02, `${id}'s leaf sticks out`); }
      }
      for (let i = 0; i < positions.length; i += 3) {
        const [x, y, z] = positions.slice(i, i + 3);
        assert.ok(!gate || Math.abs(x) >= 0.28 || y <= 0.03 || y >= 1.2, `${id} blocks the way through at ${x}, ${y}, ${z}`);
        assert.ok(Math.abs(x) <= (across * TILE) / 2 + side && Math.abs(z) <= (deep * TILE) / 2 + room, `${id} sticks out at ${x}, ${y}, ${z}`);
        assert.ok(y > -0.02 && (!flat || y < 0.0201), `${id} is under the floor or too high at ${x}, ${y}, ${z}`);
        for (const seat of seats) { assert.ok(Math.abs(x - seat.x) > 0.17 || Math.abs(z - seat.z) > 0.17 || y < seat.height + 0.03 || y > seat.height + 0.9, `${id} is in the way of who sits on it at ${x}, ${y}, ${z}`); }
      }
    }
  });

  it("has a light that can be switched for every lamp, of few parts", () => {
    assert.deepStrictEqual(Object.keys(LAMP_LIGHTS).sort(), Object.values(FURNITURE).filter(({ lamp }) => lamp).map(({ id }) => id).sort());
    for (const [id, parts] of Object.entries(LAMP_LIGHTS)) { assert.ok(parts.length <= 14 && parts.every((part) => part[5] > 0), id); }
    assert.deepStrictEqual(Object.keys(LAMP_POOLS).sort(), Object.keys(LAMP_LIGHTS).sort());
    assert.deepStrictEqual(Object.keys(RUG_ROLLS).sort(), Object.values(FURNITURE).filter(({ flat }) => flat).map(({ id }) => id).sort());
  });

  it("has a complete, light file for every creature made by npm run creatures (Documentation/CreatureArt)", () => {
    const folder = join(ASSETS, "creatures"), files = readdirSync(folder).map((file) => file.replace(".glb", ""));
    assert.deepStrictEqual(files.sort(), [...CREATURES].sort());
    assert.deepStrictEqual(readdirSync("scripts/creatures/roster").filter((file) => file.endsWith(".py")).map((file) => file.replace(".py", "")).sort(), files);
    for (const id of files) {
      const file = readFileSync(join(folder, `${id}.glb`));
      assert.strictEqual(file.toString("latin1", 0, 4), "glTF", id);
      assert.strictEqual(file.readUInt32LE(8), file.length, `${id} is cut off`);
      const { accessors, meshes, images } = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12))), [{ attributes }] = meshes[0].primitives;
      assert.deepStrictEqual([meshes.length, meshes[0].primitives.length, images.length], [1, 1, 2], `${id} is one mesh with two pictures`);
      assert.deepStrictEqual(["POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0", "COLOR_1"].filter((name) => !(name in attributes)), [], id);
      assert.ok(accessors[attributes.POSITION].count <= 6000, `${id} has ${accessors[attributes.POSITION].count} points`);
      // people have faces, so they may weigh more (PEOPLE_PIPELINE.md)
      const { century, rarity } = CARDS[id] ?? {}, limit = century !== 8 ? 120 : rarity === "rare" || rarity === "super" ? 200 : 140;
      assert.ok(file.length <= limit * 1024, `${id} is ${Math.round(file.length / 1024)} KB, of ${limit}`);
    }
  });

  it("has a painting for every card, in layers for rares (CARD_ILLUSTRATION_GUIDE.md)", () => {
    const missing = Object.values(CARDS).flatMap(({ id, rarity }) =>
      (rarity === "rare" || rarity === "super" ? ["", "-z", "-back"] : [""]).map((layer) => `${id}${layer}.webp`)).filter((file) => !existsSync(join(ASSETS, "cards", file)));
    assert.deepStrictEqual(missing, []);
  });

  it("has a world behind every rare card", () => {
    const without = Object.values(CARDS).filter(({ id, rarity }) => (rarity === "rare" || rarity === "super") && !hasFoil(id)).map(({ id }) => id);
    assert.deepStrictEqual(without, []);
  });

  it("stays under 36.5 MB, so the game loads quickly", () => {
    assert.ok(sizeOf(ASSETS) < 36.5 * 1024 * 1024, `${(sizeOf(ASSETS) / 1024 / 1024).toFixed(1)} MB`);
  });
});
