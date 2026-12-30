import { FURNITURE, SETS, dividersOf, type Role } from "./furniture.js";
import type { Layout, Piece } from "./home.js";

/**
 * The furniture store: a hall in two wings with eight showrooms. The way winds down the left wing and back up the right one, and
 * ends at the counter. Each showroom stands behind its aisle and looks to the front. "W" is a low wall, "#" the counter.
 */
const ROOM = { across: 19, deep: 6 }, AISLE = 3, BAND = 1 + ROOM.deep + AISLE, WELCOME = 4, WING = ROOM.across + 4;
/** The wall between the two wings. */
export const STORE_SPINE = WING;
const WIDE = WING * 2 + 1, BANDS = Math.ceil(SETS.length / 2);
const backOf = (band: number) => WELCOME + band * BAND;
const aisleOf = (band: number) => backOf(band) + 1 + ROOM.deep + AISLE / 2;
/** The first tile of a wing's passage at the outer edge or beside the wall in the middle. */
const passage = (right: boolean, inner: boolean) => (right ? (inner ? WING + 1 : WIDE - 2) : inner ? WING - 2 : 0);

export interface Showroom { set: string; x: number; z: number; across: number; deep: number; }
/** In the order of the way through the store. */
export const SHOWROOMS: Showroom[] = SETS.map(({ id }, i) => {
  const right = i >= BANDS, band = right ? BANDS * 2 - 1 - i : i;
  return { set: id, x: (right ? WING + 1 : 0) + 2, z: backOf(band) + 1, across: ROOM.across, deep: ROOM.deep };
});

const DOOR = WING - 2;
/** The counter, in tiles: its middle, and where to stand in front of it. */
export const STORE_COUNTER = { x: WING + 2.5, z: 1.5, front: 2.5 };

const map = Array.from({ length: WELCOME + BANDS * BAND }, () => Array<string>(WIDE).fill("."));
map[0][DOOR] = "D";
for (const z of [0, 1]) { for (let x = WING + 1; x < WING + 4; x++) { map[z][x] = "#"; } }
/** Planters along the back of the welcome, each three tiles wide. */
export const PLANTERS = [3, 10, 33, 40];
for (const x of PLANTERS) { for (let i = 0; i < 3; i++) { map[0][x + i] = "P"; } }
for (let band = 0; band < BANDS; band++) {
  const z = backOf(band), inner = band % 2 === 0;
  for (const right of [false, true]) {
    const open = passage(right, inner), from = right ? WING + 1 : 0;
    for (let x = from; x < from + WING; x++) { if (x !== open && x !== open + 1) { map[z][x] = "W"; } }
  }
}
// the wall between the wings, open where the way crosses at the front and for one shortcut halfway
const crossings = [BANDS - 1, 1].map((band) => backOf(band) + 1 + ROOM.deep);
for (let z = WELCOME; z < map.length; z++) { if (!crossings.some((at) => z >= at && z < at + AISLE)) { map[z][STORE_SPINE] = "W"; } }
export const STORE: Layout = { name: "Furniture store", size: "L", map: map.map((row) => row.join("")), limits: { guests: 40, pieces: 400 } };

/** Which barrier a tile of the store's walls is. */
export function barrierAt(x: number, z: number): string {
  const room = SHOWROOMS.find((r) => r.z === z + 1 && x >= r.x && x < r.x + r.across);
  return room ? `${room.set}-barrier` : "store-barrier";
}

/** Where the way goes, in tiles, for the arrows on the floor: from the lift back to the counter. */
export const STORE_WAY: [number, number][] = [[DOOR + 0.5, 1.5]];
for (let band = 0; band < BANDS; band++) {
  const inner = band % 2 === 0;
  STORE_WAY.push([passage(false, inner) + 1, aisleOf(band)], [passage(false, !inner) + 1, aisleOf(band)]);
}
for (let band = BANDS - 1; band >= 0; band--) {
  const inner = band % 2 === 0;
  STORE_WAY.push([passage(true, !inner) + 1, aisleOf(band)], [passage(true, inner) + 1, aisleOf(band)]);
}
STORE_WAY.push([passage(true, true) + 1, STORE_COUNTER.front + 0.5]);

type Spot = [kind: string, x: number, z: number, turn?: number];

const CAFE: Spot[] = [
  ["bookshelf", 0, 0], ["cabinet", 1, 0], ["coffee-bar", 4, 0], ["neon-sign", 7, 0], ["aquarium", 10, 0], ["fern", 12, 0], ["bed", 13, 0], ["floor-lamp", 15, 0], ["moon-tree", 17, 0],
  ["stool", 0, 2], ["chair", 2, 2], ["donut", 4, 2], ["armchair", 6, 2], ["sofa", 8, 2], ["bench", 11, 2], ["mushrooms", 14, 3],
  ["round-rug", 0, 4], ["star-rug", 3, 4], ["runner", 7, 5], ["side-table", 7, 4], ["cafe-table", 9, 4], ["long-table", 11, 4], ["game-table", 14, 5], ["moon-lamp", 17, 4],
];
const LEGENDS: Spot[] = [
  ["moon-throne", 9, 0], ["dragon-lamp", 7, 0], ["dragon-egg", 11, 0], ["trophy", 5, 0], ["elephant", 13, 0], ["amber-lamp", 3, 0], ["fan", 15, 0],
  ["ice-cream", 1, 0], ["soda-machine", 17, 0], ["fountain", 8, 2], ["dj-desk", 2, 2], ["laser-gate", 14, 2], ["typewriter", 5, 3], ["parasol", 2, 4], ["hammock", 14, 4],
];
/** Bedroom on the left, living room in the middle, kitchen on the right. */
const HOME: [Role, number, number, number?][] = [
  ["wardrobe", 0, 0], ["bed", 2, 0], ["nightstand", 4, 0], ["dresser", 0, 3, 1], ["desk", 3, 3],
  ["shelf", 6, 0], ["sofa", 8, 0], ["lamp", 10, 0], ["decor", 11, 0], ["rug", 8, 2], ["coffee-table", 8, 2], ["armchair", 11, 3, 3],
  ["fridge", 13, 0], ["stove", 14, 0], ["sink", 15, 0], ["counter", 16, 0], ["table", 15, 3], ["chair", 14, 3, 1],
];
/** Where the bedroom, living room and kitchen of a themed showroom begin and end, across it. */
export const HOME_AREAS: [from: number, to: number][] = [[0, 5.5], [5.5, 12.5], [12.5, 19]];

const spotsOf = (set: string): Spot[] => (set === "cafe" ? CAFE : set === "legends" ? LEGENDS : HOME.map(([role, x, z, turn]) => [`${set}-${role}`, x, z, turn]));
/** Where a showroom's divider and gate stand side by side. */
const WALL_AT: Record<string, [number, number]> = { cafe: [10, 5], legends: [5, 5] };
/** Where a showroom's barrier gate stands. */
const FLAP_AT: Record<string, [number, number]> = { cafe: [12, 3], legends: [8, 5] };
export const STORE_PIECES: Piece[] = SHOWROOMS.flatMap((room) => {
  const [wx, wz] = WALL_AT[room.set] ?? [5, 5];
  const walls = [...dividersOf(room.set), `${room.set}-barrier`].map((kind, i): Spot => [kind, wx + i, wz]);
  const [gx, gz] = FLAP_AT[room.set] ?? [8, 5];
  walls.push([`${room.set}-barrier-gate`, gx, gz]);
  if (room.set === "cafe") { walls.push(["store-barrier", 13, 5], ["store-barrier-gate", 16, 5]); }
  return [...spotsOf(room.set), ...walls].map(([kind, x, z, turn = 0]) => ({ id: kind, kind, x: room.x + x, z: room.z + z, turn, on: FURNITURE[kind].gate !== true && FURNITURE[kind].gate !== "flap" }));
});
