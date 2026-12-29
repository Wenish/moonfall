import assert from "assert";

import { buyWear, wearLook } from "../src/closet.js";
import { freshProfile, type Profile } from "../src/shared/collection.js";
import { BODIES, STARTERS, cleanLook, colorOf, missing, packLook, randomLook, readLook, type Look } from "../src/shared/look.js";
import { SKINS } from "../src/shared/palettes.js";
import { CHANNELS, NEEDED, SLOTS, WARDROBE, WITH_EFFECT, colorsFor, isWear, owns, wearFor } from "../src/shared/wardrobe.js";
import { checkAvatars } from "../scripts/avatars/check.js";

/** Numbers by chance that are the same every time. */
function dice(seed: number) { let state = seed; return () => { state = (state * 48271) % 2147483647; return state / 2147483647; }; }
const everything = Object.keys(WARDROBE);
const profile = (coins: number): Profile => ({ ...freshProfile(), coins });

describe("looks", () => {
  it("survive being packed and read, whatever someone wears", () => {
    const random = dice(7);
    for (const look of [...STARTERS, ...Array.from({ length: 200 }, () => randomLook(everything, random))]) {
      const text = packLook(look);
      assert.deepStrictEqual(readLook(text), cleanLook(look));
      assert.ok(text.length < 700, text);
    }
  });

  it("keep only what's real, in its own slot, in colors there are", () => {
    const [first] = STARTERS;
    for (const nothing of [undefined, null, 7, "x", [], {}, { wear: null }, { wear: [] }]) { assert.deepStrictEqual(cleanLook(nothing, first), first); }
    const odd = cleanLook({
      version: 99, body: "giraffe", skin: 0x00ff00, extra: "x",
      wear: { hair: { id: "hat-crown" }, headwear: { id: "constructor" }, face: { id: "gone" }, top: { id: "top-tee", colors: { primary: 0x123456, secondary: "red", accent: 0xf3ece6, evil: 1 }, more: 1 }, back: [], __proto__: { id: "x" } },
    }, first);
    assert.deepStrictEqual(odd, { version: 1, body: first.body, skin: first.skin, wear: { face: first.wear.face, top: { id: "top-tee" }, pants: first.wear.pants, shoes: first.wear.shoes } });
    // what isn't worn on purpose stays off, but nobody goes without the rest
    const bare = cleanLook({ body: "feminine", skin: SKINS[3], wear: {} }, STARTERS[1]);
    assert.deepStrictEqual(Object.keys(bare.wear).sort(), [...NEEDED].sort());
  });

  it("read a text that's broken, or from a newer game", () => {
    for (const text of ["", "1", "9 nobody zzz", "1 feminine f0a886 hat-of-tomorrow top-tee:zzz,,, face-friendly:"]) {
      const look = readLook(text);
      assert.ok(BODIES.includes(look.body) && NEEDED.every((slot) => look.wear[slot]), text);
    }
  });

  it("start with one of the café's own, all of it free", () => {
    for (const look of STARTERS) { assert.deepStrictEqual([missing(look, []), cleanLook(look)], [[], look]); }
    assert.ok(STARTERS.length >= 8);
  });

  it("by chance have only what someone owns", () => {
    const random = dice(3);
    for (let i = 0; i < 100; i++) { assert.deepStrictEqual(missing(randomLook([], random), []), []); }
  });
});

describe("the wardrobe", () => {
  it("has enough of everything", () => {
    const counts = Object.fromEntries(SLOTS.map((slot) => [slot, wearFor(slot).length]));
    assert.ok(counts.hair >= 22 && counts.headwear >= 13 && counts.face >= 10 && counts.top >= 22 && counts.pants >= 14 && counts.shoes >= 14, JSON.stringify(counts));
    assert.ok(counts.clip + counts.eyes + counts.ears + counts.neck + counts.back + counts.hand >= 28, JSON.stringify(counts));
    for (const id of WITH_EFFECT) { assert.ok(isWear(id) && ["clip", "eyes", "ears", "neck", "back", "hand"].includes(WARDROBE[id].slot), id); }
    assert.ok(SKINS.length >= 12 && colorsFor("hair-swept", "primary").length >= 20);
    for (const { id, slot, price, colors } of Object.values(WARDROBE)) {
      assert.ok([0, 40, 80, 150, 300].includes(price), id);
      for (const channel of CHANNELS) { if (colors[channel]) { assert.ok(colorsFor(id, channel).includes(colorOf({ id }, channel)), id); } else { assert.deepStrictEqual(colorsFor(id, channel), []); } }
      if (NEEDED.includes(slot)) { assert.ok(wearFor(slot).some((w) => w.price === 0)); }
    }
  });

  it("has a good model for each thing", () => { assert.deepStrictEqual(checkAvatars(), []); });

  it("sells things once, all that were asked for or none", () => {
    const own = profile(100);
    assert.strictEqual(buyWear(own, ["hat-cap", "hat-crown"]), "Not enough coins");
    assert.deepStrictEqual([own.coins, own.wardrobe], [100, []]);
    assert.strictEqual(buyWear(own, ["hat-cap", "hat-cap", "top-tee", "clip-moon"]), undefined);
    assert.deepStrictEqual([own.coins, own.wardrobe], [20, ["hat-cap", "clip-moon"]]);
    for (const nothing of [["hat-cap"], ["top-tee"], [], ["constructor"], "hat-cap", null, [{}]]) { assert.strictEqual(typeof buyWear(own, nothing), "string", JSON.stringify(nothing)); }
    assert.deepStrictEqual([own.coins, own.wardrobe], [20, ["hat-cap", "clip-moon"]]);
    assert.ok(owns(own.wardrobe, "hat-cap") && owns(own.wardrobe, "top-tee") && !owns(own.wardrobe, "hat-crown"));
  });

  it("lets guests wear only what's theirs", () => {
    const own = profile(1000), [first] = STARTERS;
    own.look = first;
    const crowned: Look = { ...first, wear: { ...first.wear, headwear: { id: "hat-crown" } } };
    assert.match(String(wearLook(own, crowned)), /crown/);
    assert.strictEqual(own.look, first);
    buyWear(own, ["hat-crown"]);
    assert.strictEqual(wearLook(own, crowned), undefined);
    assert.deepStrictEqual(own.look, crowned);
    assert.ok(own.guide.done.includes("look"));
  });
});
