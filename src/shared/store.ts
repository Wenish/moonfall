import { FURNITURE, SETS, dividersOf, type Role } from "./furniture.js";
import type { Layout, Piece } from "./home.js";

/**
 * The furniture store: a hall with a winding way past eight showrooms, two in each row. Each showroom stands behind its aisle and
 * looks to the front. "W" is a low wall, "#" the counter.
 */
const WIDE = 44, ROOM = { across: 19, deep: 6 }, AISLE = 3, BAND = 1 + ROOM.deep + AISLE, WELCOME = 3;
const LEFT = 2, RIGHT = LEFT + ROOM.across + 2, MIDDLE = LEFT + ROOM.across;

export interface Showroom { set: string; x: number; z: number; across: number; deep: number; }
/** In the order of the way through the store. */
export const SHOWROOMS: Showroom[] = SETS.map(({ id }, i) => {
  const band = Math.floor(i / 2), second = i % 2 === 1, right = band % 2 === 0 ? second : !second;
  return { set: id, x: right ? RIGHT : LEFT, z: WELCOME + band * BAND + 1, across: ROOM.across, deep: ROOM.deep };
});

/** The counter, in tiles: its middle, and where to stand in front of it. */
export const STORE_COUNTER = { x: 4.5, z: 1.5, front: 2.5 };

const BANDS = Math.ceil(SHOWROOMS.length / 2);
const map = Array.from({ length: WELCOME + BANDS * BAND }, () => Array<string>(WIDE).fill("."));
map[0][1] = "D";
for (const z of [0, 1]) { for (let x = 3; x < 6; x++) { map[z][x] = "#"; } }
/** Planters along the back of the welcome, each three tiles wide. */
export const PLANTERS = [11, 18, 25, 32, 39];
for (const x of PLANTERS) { for (let i = 0; i < 3; i++) { map[0][x + i] = "P"; } }
for (let band = 0; band < BANDS; band++) {
  const z = WELCOME + band * BAND;
  // the way comes in on the side where the row before ended, and there's a shortcut in the middle
  const open = band % 2 === 0 ? 0 : WIDE - 2;
  for (let x = 0; x < WIDE; x++) {
    if (x === open || x === open + 1 || (band > 0 && (x === MIDDLE || x === MIDDLE + 1))) { continue; }
    map[z][x] = "W";
  }
}
export const STORE: Layout = { name: "Furniture store", size: "L", map: map.map((row) => row.join("")), limits: { guests: 40, pieces: 400 } };

/** Where the way goes, in tiles, for the arrows on the floor. */
export const STORE_WAY: [number, number][] = [[1, 1.5]];
for (let band = 0; band < BANDS; band++) {
  const aisle = WELCOME + band * BAND + 1 + ROOM.deep + AISLE / 2, from = band % 2 === 0 ? 1 : WIDE - 1, to = WIDE - from;
  STORE_WAY.push([from, aisle], [to, aisle]);
}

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
export const STORE_PIECES: Piece[] = SHOWROOMS.flatMap((room) => {
  const [wx, wz] = WALL_AT[room.set] ?? [5, 5];
  const walls = dividersOf(room.set).map((kind, i): Spot => [kind, wx + i, wz]);
  return [...spotsOf(room.set), ...walls].map(([kind, x, z, turn = 0]) => ({ id: kind, kind, x: room.x + x, z: room.z + z, turn, on: FURNITURE[kind].gate !== true }));
});
