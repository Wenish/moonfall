import assert from "assert";

import { moveCard, overTable, restoreOrder, slotAt } from "../src/client/handOrder.js";

describe("sorting the hand", () => {
  it("finds the place under a card, and stays inside the row", () => {
    // 4 places at 350, 450, 550 and 650
    for (const [x, slot] of [[350, 0], [395, 0], [405, 1], [550, 2], [650, 3], [-999, 0], [9999, 3]]) { assert.strictEqual(slotAt(x, 500, 100, 4), slot, `at ${x}`); }
    for (const count of [0, 1]) { assert.strictEqual(slotAt(9999, 500, 100, count), 0); }
  });

  it("moves a card to the left and to the right", () => {
    const cards = ["a", "b", "c", "d"];
    assert.ok(moveCard(cards, "a", 2, [...cards]));
    assert.deepStrictEqual(cards, ["b", "c", "a", "d"]);
    assert.ok(moveCard(cards, "a", 3, [...cards]));
    assert.deepStrictEqual(cards, ["b", "c", "d", "a"]);
    assert.ok(moveCard(cards, "d", 0, [...cards]));
    assert.deepStrictEqual(cards, ["d", "b", "c", "a"]);
    assert.ok(!moveCard(cards, "b", 1, [...cards]), "it's there already");
    assert.ok(!moveCard(cards, "gone", 1, [...cards]));
    assert.deepStrictEqual(cards, ["d", "b", "c", "a"]);
  });

  it("keeps cards that were played and aren't confirmed yet", () => {
    const cards = ["a", "sent", "b", "c"];
    moveCard(cards, "c", 0, ["a", "b", "c"]);
    assert.deepStrictEqual(cards, ["c", "a", "sent", "b"]);
    moveCard(cards, "c", 1, ["c", "a", "b"]);
    assert.deepStrictEqual(cards.filter((c) => c !== "sent"), ["a", "c", "b"]);
    assert.strictEqual(cards.length, 4);
  });

  it("goes back to the order from before, whatever came and went", () => {
    const cards = ["d", "b", "new", "a"];
    restoreOrder(cards, ["a", "b", "gone", "d"]);
    assert.deepStrictEqual(cards, ["a", "b", "d", "new"]);
  });

  it("tells the hand from the table", () => {
    const line = 530;
    assert.ok(!overTable(600, line, 640, false), "in the hand");
    assert.ok(overTable(500, line, 640, false), "carried out of it");
    assert.ok(!overTable(440, line, 430, false), "sideways on an enlarged card");
    assert.ok(overTable(390, line, 430, false) && overTable(470, line, 430, false), "up or down from there");
    assert.ok(overTable(430, line, 430, true), "once out, it stays out");
    assert.ok(!overTable(600, line, 430, true), "until it's back in the hand");
  });
});
