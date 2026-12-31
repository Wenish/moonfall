import assert from "assert";
import { readdirSync, readFileSync } from "fs";
import { hasFoil } from "../src/client/foil.js";
import { pack, unpack } from "../src/client/pack.js";

describe("packs of the built client", () => {
  it("give back every file as it was", () => {
    const folder = "public/assets/sound/", files = readdirSync(folder).slice(0, 8).map((name): [string, Uint8Array] => [name, readFileSync(folder + name)]);
    const all = unpack(pack([...files, ["empty", new Uint8Array()]]).buffer as ArrayBuffer);
    assert.deepStrictEqual([...all.keys()], [...files.map(([name]) => name), "empty"]);
    for (const [name, bytes] of files) { assert.ok(Buffer.from(all.get(name)).equals(bytes), name); }
  });

  it("are made for exactly the cards that are loaded in layers", () => {
    const pictures = readdirSync("public/assets/cards");
    const layered = pictures.filter((file) => file.endsWith("-z.webp")).map((file) => file.slice(0, -"-z.webp".length));
    assert.deepStrictEqual(layered.filter((id) => !hasFoil(id)), []);
    assert.deepStrictEqual(pictures.map((file) => file.replace(".webp", "")).filter((id) => hasFoil(id) && !layered.includes(id)), []);
  });
});
