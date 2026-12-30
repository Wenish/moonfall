import assert from "assert";

import { FURNITURE, GROUPS, ROLES, SETS, TILE, addFurniture, dividersOf, kindsOf, takeFurniture, wrapOf, type Inventory } from "../src/shared/furniture.js";
import {
  KINDS, LAYOUTS, MAX_TABLES, PIECE_REACH, SIZES, STORE, STORE_PIECES, awayFrom, buildPrice, chairOn, cleanHomeName, createHomePlace, doorOf, homePrice, inRoom, middleOf, passable, pieceOn, readWhere, seatOn, sizeOf, tileUnder, whyNotPlace, type Layout, type Piece,
} from "../src/shared/home.js";
import { distance, type Spot, type Walker } from "../src/shared/lobby.js";
import { SHOWROOMS, STORE_COUNTER, STORE_WAY } from "../src/shared/store.js";

const piece = (kind: string, x: number, z: number, turn = 0): Piece => ({ id: `${kind} ${x} ${z}`, kind, x, z, turn, on: true });
const { studio, corner, orbit } = LAYOUTS;
const tiles = ({ map }: Layout) => map.flatMap((row, z) => [...row].flatMap((tile, x) => (tile === "." || tile === "D" ? [[x, z] as const] : [])));

describe("rooms", () => {
  it("have the promised sizes, one way to the lift, and only get bigger", () => {
    for (const { map } of [...Object.values(LAYOUTS), STORE]) {
      assert.ok(map.every((row) => row.length === map[0].length));
      assert.strictEqual(map.join("").split("D").length, 2);
      assert.ok(map[0].includes("D"), "the lift is at the back");
    }
    const area = (size: string) => Object.values(LAYOUTS).filter((layout) => layout.size === size).map((layout) => tiles(layout).length);
    assert.ok(Math.max(...area("S")) < Math.min(...area("M")) && Math.max(...area("M")) < Math.min(...area("L")));
    assert.deepStrictEqual([homePrice("S", 0), homePrice("S", 1), homePrice("M", 0), homePrice("L", 0)], [0, SIZES.S.price, SIZES.M.price, SIZES.L.price]);
  });

  it("start with a floor and a wall that are free, and others cost more in larger rooms", () => {
    const { floor, wall } = KINDS, ids = [...Object.keys(floor), ...Object.keys(wall)];
    assert.strictEqual(new Set(ids).size, ids.length, "one list has what was paid for, of both");
    for (const part of ["floor", "wall"] as const) {
      const [first, ...rest] = Object.keys(KINDS[part]);
      assert.strictEqual(first, { floor: "tiles", wall: "panorama" }[part]);
      assert.deepStrictEqual((["S", "M", "L"] as const).map((size) => buildPrice(part, first, size)), [0, 0, 0]);
      for (const kind of rest) { const [s, m, l] = (["S", "M", "L"] as const).map((size) => buildPrice(part, kind, size)); assert.ok(0 < s && s < m && m < l, kind); }
    }
  });

  it("have tidy names", () => {
    assert.strictEqual(cleanHomeName("  My\n<b>den</b> "), "My bden/b");
    assert.strictEqual(cleanHomeName("x".repeat(99)).length, 24);
    for (const nothing of ["", " ", null, 7]) { assert.strictEqual(cleanHomeName(nothing), "My room"); }
  });
});

describe("furniture", () => {
  it("has 181 pieces that cost something, with seats that are on them", () => {
    const all = GROUPS.flatMap(([, pieces]) => pieces);
    assert.strictEqual(all.length, 181);
    assert.strictEqual(Object.keys(FURNITURE).length, 181);
    for (const { id, set, price, size: [across, deep], seats = [], flat, table } of all) {
      assert.ok(price >= 20 && price <= (set === "legends" ? 800 : 400), id);
      assert.ok(!flat || (!seats.length && !table), id);
      for (const { x, z } of seats) { assert.ok(Math.abs(x) < (across * TILE) / 2 && Math.abs(z) < (deep * TILE) / 2, id); }
    }
  });

  it("comes in sets, and each themed one furnishes a bedroom, a living room and a kitchen", () => {
    assert.strictEqual(SETS.length, 8);
    assert.strictEqual(kindsOf("cafe").length, 30);
    assert.strictEqual(kindsOf("legends").length, 19);
    for (const { id } of SETS) { assert.deepStrictEqual(dividersOf(id), [`${id}-divider`, `${id}-gate`]); }
    for (const { id } of SETS.slice(2)) {
      assert.deepStrictEqual(kindsOf(id), [...Object.keys(ROLES), "divider", "gate", "barrier", "barrier-gate"].map((role) => `${id}-${role}`));
      for (const room of ["Bedroom", "Living room", "Kitchen"]) { assert.ok(kindsOf(id).filter((kind) => FURNITURE[kind].room === room).length >= 5, `${id} ${room}`); }
    }
  });

  it("is counted in the inventory, and never below none", () => {
    const inventory: Inventory = {};
    addFurniture(inventory, "chair", 2);
    assert.deepStrictEqual([takeFurniture(inventory, "chair"), takeFurniture(inventory, "chair"), takeFurniture(inventory, "chair"), inventory], [true, true, false, {}]);
  });

  it("only stands on free tiles, whichever way it's turned", () => {
    assert.strictEqual(whyNotPlace(studio, [], piece("sofa", 6, 5)), null);
    assert.ok(whyNotPlace(studio, [], piece("sofa", 7, 5)), "past the edge");
    assert.ok(whyNotPlace(studio, [], piece("sofa", 6, 5, 1)), "turned, it's two deep");
    assert.strictEqual(whyNotPlace(studio, [], piece("sofa", 7, 4, 1)), null);
    assert.ok(whyNotPlace(studio, [], piece("chair", -1, 2)));
    assert.ok(whyNotPlace(corner, [], piece("chair", 6, 5)), "where there's no floor");
    assert.ok(whyNotPlace(studio, [piece("sofa", 3, 3)], piece("chair", 4, 3)), "on something else");
    assert.strictEqual(whyNotPlace(studio, [piece("sofa", 3, 3)], piece("chair", 5, 3)), null);
    assert.ok(whyNotPlace(STORE, [], piece("chair", Math.floor(STORE_COUNTER.x), 0)), "the counter is there");
  });

  it("leaves the lift free, but for a rug, which others stand on", () => {
    assert.ok(whyNotPlace(studio, [], piece("chair", 1, 0)));
    const rug = piece("star-rug", 0, 0);
    assert.strictEqual(whyNotPlace(studio, [], rug), null);
    assert.strictEqual(whyNotPlace(studio, [rug], piece("chair", 2, 1)), null);
    assert.strictEqual(whyNotPlace(studio, [piece("chair", 2, 1)], rug), null);
    assert.ok(whyNotPlace(studio, [rug], piece("round-rug", 2, 1)));
    assert.strictEqual(pieceOn([rug, piece("chair", 2, 1)], 2, 1).kind, "chair");
    assert.strictEqual(pieceOn([rug, piece("chair", 2, 1)], 1, 1).kind, "star-rug");
  });

  it("fits only so often in one room", () => {
    const tables = Array.from({ length: MAX_TABLES }, (_, i) => piece("game-table", 0, i + 1));
    assert.ok(whyNotPlace(studio, tables, piece("game-table", 3, 3)));
    assert.strictEqual(whyNotPlace(studio, tables.slice(1), piece("game-table", 3, 3)), null);
    const chairs = tiles(orbit).slice(3, 3 + SIZES.L.pieces).map(([x, z]) => piece("chair", x, z));
    assert.match(whyNotPlace(orbit, chairs, piece("chair", 13, 11)), /full/);
  });

  it("turns with its seats: they stay on it and look away from its back", () => {
    for (let turn = 0; turn < 4; turn++) {
      const sofa = piece("sofa", 3, 2, turn), table = piece("game-table", 3, 2, turn);
      for (const i of [0, 1]) {
        const seat = seatOn(studio, sofa, i), middle = middleOf(studio, sofa);
        assert.strictEqual(awayFrom(studio, sofa, seat), 0);
        assert.ok((seat.x - middle.x) * Math.sin(seat.heading) + (seat.z - middle.z) * Math.cos(seat.heading) > 0);
        const chair = chairOn(studio, table, i), center = middleOf(studio, table);
        assert.strictEqual(awayFrom(studio, table, chair), 0);
        assert.ok((center.x - chair.x) * Math.sin(chair.heading) + (center.z - chair.z) * Math.cos(chair.heading) > 0.7, "players look at the table");
      }
    }
  });

  it("reads only real places from a message", () => {
    assert.deepStrictEqual(readWhere({ kind: "sofa", x: 1, z: 2, turn: 3, on: "x" }), { kind: "sofa", x: 1, z: 2, turn: 3 });
    for (const bad of [null, 3, {}, { kind: "no-such-piece", x: 1, z: 2, turn: 0 }, { kind: "constructor", x: 1, z: 2, turn: 0 }, { kind: "sofa", x: 1.5, z: 2, turn: 0 }, { kind: "sofa", x: 1, z: 2, turn: 4 }, { kind: "sofa", x: "1", z: 2, turn: 0 }]) { assert.strictEqual(readWhere(bad), null); }
  });

  it("comes in a fancier parcel the more it costs, and every kind of parcel is used", () => {
    const kinds = ["plain", "ribbon", "lacquer", "vault"], wraps = Object.values(FURNITURE).sort((a, b) => a.price - b.price).map(({ price }) => kinds.indexOf(wrapOf(price)));
    assert.deepStrictEqual(wraps, [...wraps].sort());
    assert.deepStrictEqual([...new Set(wraps)], [0, 1, 2, 3]);
  });

  it("is all shown in the store, with a way to each piece", () => {
    assert.deepStrictEqual(STORE_PIECES.map(({ kind }) => kind).sort(), Object.keys(FURNITURE).sort());
    const place = createHomePlace(STORE, STORE_PIECES), door = doorOf(STORE);
    for (const each of STORE_PIECES) {
      assert.strictEqual(whyNotPlace(STORE, STORE_PIECES.filter((other) => other !== each), each), null, each.kind);
      const spot = place.beside(each, door);
      assert.ok(awayFrom(STORE, each, walk(STORE, STORE_PIECES, door, spot, place)) < PIECE_REACH, each.kind);
    }
  }).timeout(60_000);

  it("stands along a way through the store that leads from the lift past every showroom back to the counter", () => {
    const place = createHomePlace(STORE, STORE_PIECES), [ex, ez] = STORE_WAY.at(-1);
    assert.ok(distance(inRoom(STORE, ...STORE_WAY[0]), doorOf(STORE)) < 1.2);
    assert.ok(distance(inRoom(STORE, ex, ez), inRoom(STORE, STORE_COUNTER.x, STORE_COUNTER.front)) < 1.3);
    for (let i = 1; i < STORE_WAY.length; i++) {
      const [x0, z0] = STORE_WAY[i - 1], [x1, z1] = STORE_WAY[i], steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 4);
      for (let s = 0; s <= steps; s++) {
        const [x, z] = tileUnder(STORE, inRoom(STORE, x0 + ((x1 - x0) * s) / steps, z0 + ((z1 - z0) * s) / steps));
        assert.ok(".D".includes(STORE.map[z][x]) && !pieceOn(STORE_PIECES, x, z), `the way is blocked at ${x} ${z}`);
      }
      const goal = inRoom(STORE, x1, z1);
      assert.ok(distance(walk(STORE, STORE_PIECES, inRoom(STORE, x0, z0), goal, place), goal) < 0.01);
    }
    const passed = SHOWROOMS.map((room) => STORE_WAY.findIndex(([x, z]) => z > room.z + room.deep && z < room.z + room.deep + 3 && Math.abs(x - (room.x + room.across / 2)) < room.across / 2 + 2));
    assert.ok(passed.every((at, i) => at > 0 && (i === 0 || at > passed[i - 1])), `showrooms in order: ${passed}`);
  });
});

/** Walks from one spot to another, checking every step, and returns where it ends. */
function walk(layout: Layout, pieces: Piece[], from: Spot, goal: Spot, place = createHomePlace(layout, pieces)): Spot {
  const solid = pieces.filter((each) => !passable(each));
  const w: Walker = { ...from, dx: 0, dz: 0, goal: { ...goal } };
  for (let i = 0; i < 1200 && w.goal; i++) {
    place.step(w, 0.05);
    const [x, z] = tileUnder(layout, w);
    assert.ok(".D".includes(layout.map[z]?.[x] ?? "x") && layout.map[z][x], `left the floor at ${x} ${z}`);
    assert.ok(solid.every((each) => awayFrom(layout, each, w) > 0.1), "walked into something");
  }
  assert.strictEqual(w.goal, null, `stuck going to ${JSON.stringify(goal)}`);
  return w;
}

describe("walking in a room", () => {
  const wall = [piece("bench", 0, 3), piece("bench", 3, 3), piece("chair", 6, 3)]; // only the right column is open

  it("reaches every tile of every layout, around holes and corners", () => {
    for (const layout of Object.values(LAYOUTS)) {
      const all = tiles(layout), ends = [all[0], all.at(-1), all[Math.floor(all.length / 2)]];
      for (const [fx, fz] of ends) { for (const [x, z] of all) {
        const goal = inRoom(layout, x + 0.5, z + 0.5);
        assert.ok(distance(walk(layout, [], inRoom(layout, fx + 0.5, fz + 0.5), goal), goal) < 0.01);
      } }
    }
  }).timeout(30_000);

  it("goes around furniture, over rugs, and as near as it can to what can't be reached", () => {
    const from = inRoom(studio, 0.5, 2.5), behind = inRoom(studio, 0.5, 4.5);
    assert.ok(distance(walk(studio, wall, from, behind), behind) < 0.01);
    const closed = [...wall, piece("chair", 7, 3)];
    const end = walk(studio, closed, from, behind);
    assert.strictEqual(tileUnder(studio, end)[1], 2, "stays on its side");
    const rug = [piece("star-rug", 2, 2)], over = inRoom(studio, 3.5, 2.5);
    assert.ok(distance(walk(studio, rug, from, over), over) < 0.01);
  });

  it("slides along things with the keys, and never through them", () => {
    const place = createHomePlace(studio, wall), w: Walker = { ...inRoom(studio, 0.5, 2.5), dx: 1, dz: 1, goal: null };
    for (let i = 0; i < 200; i++) { place.step(w, 0.05); assert.ok(wall.every((each) => awayFrom(studio, each, w) > 0.1)); }
    assert.deepStrictEqual(tileUnder(studio, w), [7, 5], "past the wall and into the corner");
    for (const [dx, dz] of [[-1, 0], [0, -1], [1, 0], [0, 1], [-1, -1]]) {
      for (let i = 0; i < 100; i++) { place.step(Object.assign(w, { dx, dz }), 0.1); assert.ok(".D".includes(studio.map[tileUnder(studio, w)[1]]?.[tileUnder(studio, w)[0]] ?? "x")); }
    }
  });

  it("frees who stands in the way of a new piece, and brings who is walled in to the lift", () => {
    const spot = inRoom(studio, 5.5, 4.5);
    const near = createHomePlace(studio, [piece("chair", 5, 4)]).settle(spot);
    assert.ok(distance(near, spot) > 0.1 && distance(near, spot) < TILE * 1.2);
    assert.deepStrictEqual(createHomePlace(studio, []).settle(spot), spot);
    assert.deepStrictEqual(createHomePlace(studio, [...wall, piece("chair", 7, 3)]).settle(inRoom(studio, 4.5, 5.5)), doorOf(studio));
  });

  it("goes through an open gate, stops at a closed one, and leaves who is behind it there", () => {
    const dividers = [0, 1, 2, 4, 5, 6, 7].map((x) => piece("pop-divider", x, 3)), gate = piece("pop-gate", 3, 3), shut = [...dividers, { ...gate, on: false }];
    const from = inRoom(studio, 3.5, 1.5), behind = inRoom(studio, 3.5, 5.5);
    assert.ok(distance(walk(studio, [...dividers, gate], from, behind), behind) < 0.01);
    assert.strictEqual(tileUnder(studio, walk(studio, shut, from, behind))[1], 2);
    const place = createHomePlace(studio, shut);
    assert.deepStrictEqual(place.settle(behind), behind);
    assert.ok(awayFrom(studio, gate, place.settle(middleOf(studio, gate))) > 0.1, "steps out of a gate that closes");
    assert.ok(awayFrom(studio, gate, createHomePlace(studio, [...dividers, gate]).beside(gate, from)) > 0, "stands beside an open gate");
  });

  it("goes through a barrier gate only while it's open", () => {
    const barriers = [0, 1, 2, 4, 5, 6, 7].map((x) => piece("pop-barrier", x, 3)), gate = piece("pop-barrier-gate", 3, 3);
    const from = inRoom(studio, 3.5, 1.5), behind = inRoom(studio, 3.5, 5.5);
    assert.ok(distance(walk(studio, [...barriers, gate], from, behind), behind) < 0.01);
    assert.strictEqual(tileUnder(studio, walk(studio, [...barriers, { ...gate, on: false }], from, behind))[1], 2);
  });

  it("goes through the laser gate only while its lasers are off", () => {
    const dividers = [0, 1, 2, 5, 6, 7].map((x) => piece("legends-divider", x, 3)), laser = piece("laser-gate", 3, 3);
    const from = inRoom(studio, 3.5, 1.5), behind = inRoom(studio, 3.5, 5.5);
    assert.ok(distance(walk(studio, [...dividers, { ...laser, on: false }], from, behind), behind) < 0.01);
    assert.strictEqual(tileUnder(studio, walk(studio, [...dividers, laser], from, behind))[1], 2);
    assert.deepStrictEqual(createHomePlace(studio, [...dividers, laser]).settle(behind), behind);
  });
});
