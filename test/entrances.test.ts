import assert from "assert";
import { existsSync } from "fs";
import type { Stance } from "../src/client/entrances/craft.js";
import { SOUNDS } from "../src/client/soundConfig.js";
import { CARDS } from "../src/shared/cards.js";

// the client asks the browser at once whether motion should be reduced
const browser = globalThis as { matchMedia?: unknown };
browser.matchMedia = () => ({ matches: false });
const { ENTRANCES } = await import("../src/client/entrances/list.js");
delete browser.matchMedia;

describe("Entrances of rares and super rares", () => {
  const all = Object.entries(ENTRANCES);
  const fresh = (): Stance => ({ seen: true, x: 0, y: 0, z: 0, turn: 0, lean: 0, size: 1, shade: null });

  it("has one for every super rare monster, and for the rare ones of the first seven centuries", () => {
    // Deathskull has its swarm instead: `swarm.ts`
    const wanted = Object.values(CARDS).filter((c) => c.type === "monster" && !c.altOf && c.id !== "cindra-skull" && (c.rarity === "super" || (c.rarity === "rare" && c.century < 8))).map(({ id }) => id);
    assert.deepStrictEqual(all.map(([id]) => id).sort(), wanted.sort());
  });

  it("is short, and has a sound of its own", () => {
    for (const [id, { seconds, sound }] of all) {
      assert.ok(seconds >= 1.4 && seconds <= (CARDS[id].rarity === "super" ? 3.3 : 2.4), `${id} takes ${seconds} seconds`);
      for (const file of SOUNDS[sound].files) { assert.ok(existsSync(`public/assets/sound/${file}.mp3`), `${id} has no sound ${file}`); }
    }
    assert.strictEqual(new Set(all.map(([, { sound }]) => sound)).size, all.length);
  });

  it("ends with the monster standing as it always does, on both sides of the table", () => {
    for (const [id, { seconds, stance }] of all) {
      for (const near of [1, -1]) {
        const s = fresh();
        stance(seconds, s, { near, tall: 0.6, quake: () => {} });
        assert.ok(s.seen && s.shade === null, id);
        const turned = Math.abs(((s.turn / (Math.PI * 2)) % 1 + 1.5) % 1 - 0.5);
        for (const [what, off] of Object.entries({ x: s.x, y: s.y, z: s.z, lean: s.lean, size: s.size - 1, turn: turned })) { assert.ok(Math.abs(off) < 0.02, `${id} jumps at the end: ${what} is off by ${off}`); }
      }
    }
  });

  it("never throws or stands nowhere on the way", () => {
    for (const [id, { seconds, stance }] of all) {
      for (let t = 0; t <= seconds; t += 1 / 30) {
        const s = fresh();
        stance(t, s, { near: 1, tall: 0.6, quake: () => {} });
        for (const n of [s.x, s.y, s.z, s.turn, s.lean, s.size]) { assert.ok(Number.isFinite(n), `${id} at ${t}`); }
      }
    }
  });
});
