import assert from "assert";
import { loadPlayer, savePlayer } from "../src/storage.js";

describe("storage", () => {
  it("returns what was saved last, and nothing for a new player", async () => {
    assert.strictEqual(await loadPlayer("ana"), undefined);
    await savePlayer("ana", { coins: 1 });
    await savePlayer("ana", { coins: 2 });
    assert.deepStrictEqual(await loadPlayer("ana"), { coins: 2 });
  });
});
