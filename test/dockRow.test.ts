import assert from "assert";

import { dockRow } from "../src/client/dockRow.js";

describe("the row in a dock", () => {
  it("has the Gears to the right of the monsters, in both docks", () => {
    for (const near of [1, -1]) {
      const { monsters, gears } = dockRow(3, 2, near), xs = [...monsters, ...gears].map(({ x }) => x);
      assert.deepStrictEqual(xs, [...xs].sort((a, b) => a - b));
      assert.ok([...monsters, ...gears].every(({ off }) => off === 0), "one row while there's room");
    }
  });

  it("is in the middle, whatever stands there", () => {
    for (const [monsters, gears] of [[1, 0], [4, 0], [0, 1], [0, 3], [2, 2]]) {
      const row = dockRow(monsters, gears, 1), xs = [...row.monsters, ...row.gears].map(({ x }) => x);
      assert.ok(Math.abs(xs[0] + xs.at(-1)) < 1e-9, `${monsters} and ${gears}`);
    }
    assert.deepStrictEqual(dockRow(0, 0, 1), { monsters: [], gears: [] });
  });

  it("stays between energy and deck, and keeps Gears apart when it's crowded", () => {
    for (const near of [1, -1]) {
      for (let monsters = 0; monsters <= 10; monsters++) {
        for (let gears = 0; gears <= 6; gears++) {
          const row = dockRow(monsters, gears, near);
          for (const { x } of [...row.monsters, ...row.gears]) { assert.ok(x * near > -1.301 && x * near < 1.361, `${monsters} and ${gears}: ${x}`); }
          for (const [i, b] of row.gears.entries()) { const a = row.gears[i - 1]; if (a) { assert.ok(Math.hypot(b.x - a.x, b.off - a.off) > 0.2, `${monsters} and ${gears}`); } }
        }
      }
    }
  });
});
