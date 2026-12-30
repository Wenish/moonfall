/** Everything the furniture store sells. What it looks like is in `src/client/homeParts.ts`. */
import { NEW_FURNITURE, SETS, type RoomUse } from "./furnitureSets.js";

export { ROLES, SETS, type FurnitureSet, type Role, type RoomUse } from "./furnitureSets.js";

/** The side of a tile, on the floor of a room. A guest is about 1 tall. */
export const TILE = 0.9;

/** Where someone sits on a piece, from its middle, before it's turned. `height` is how high the seat is. */
export interface Seat { x: number; z: number; height: number; }

export interface Furniture {
  id: string;
  name: string;
  about: string;
  price: number;
  /** Tiles from side to side and from front to back, before it's turned. */
  size: [across: number, deep: number];
  seats?: Seat[];
  /** Lies on the floor: guests walk over it, and other pieces stand on it. */
  flat?: boolean;
  /** Its owner can switch it on and off. */
  lamp?: boolean;
  /** A wall across its tile that joins up with the next one. */
  divider?: boolean;
  /** One of the store's own low walls, which is a divider too. */
  barrier?: boolean;
  /** Its owner opens and closes it. Guests walk through while it's open. A laser gate is closed while its lasers shine. A flap is a barrier's gate. */
  gate?: true | "laser" | "flap";
  /** Two sit down here to play a match. */
  table?: boolean;
  /** The id of its collection in `SETS`. */
  set: string;
  /** Where in a home it belongs, for the themed sets. */
  room?: RoomUse;
}

export type Group = "Seats" | "Tables" | "Shelves" | "Kitchen" | "Plants" | "Rugs" | "Lamps" | "Dividers" | "Extras";

const row = (count: number, apart: number, z: number, height: number): Seat[] => Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * apart, z, height }));

const CAFE: [Group, Omit<Furniture, "set">[]][] = [
  ["Seats", [
    { id: "stool", name: "Velvet stool", about: "Like the ones in the café.", price: 20, size: [1, 1], seats: row(1, 0, 0, 0.3) },
    { id: "chair", name: "Café chair", about: "Bent metal and a soft cushion.", price: 30, size: [1, 1], seats: row(1, 0, 0.04, 0.32) },
    { id: "donut", name: "Donut pouf", about: "Pink icing that never gets sticky.", price: 50, size: [1, 1], seats: row(1, 0, 0, 0.3) },
    { id: "armchair", name: "Cup armchair", about: "Climb into the mug.", price: 80, size: [1, 1], seats: row(1, 0, 0.08, 0.32) },
    { id: "bench", name: "Moon bench", about: "Room for three who wait for the moon to rise.", price: 90, size: [3, 1], seats: row(3, 0.8, 0.04, 0.32) },
    { id: "sofa", name: "Nebula sofa", about: "For two, with a line of light around it.", price: 140, size: [2, 1], seats: row(2, 0.72, 0.08, 0.34) },
    { id: "bed", name: "Cloud bed", about: "For the hours between two matches.", price: 220, size: [2, 2], seats: row(2, 0.8, 0.3, 0.4) },
  ]],
  ["Tables", [
    { id: "side-table", name: "Side table", about: "Holds one mug.", price: 30, size: [1, 1] },
    { id: "cafe-table", name: "Café table", about: "Round, with two espressos on it.", price: 60, size: [1, 1] },
    { id: "long-table", name: "Long table", about: "Cake for everyone.", price: 110, size: [2, 1] },
    { id: "game-table", name: "Game table", about: "Sit down with a friend and play a real match at home.", price: 300, size: [2, 1], table: true },
  ]],
  ["Shelves", [
    { id: "bookshelf", name: "Bookshelf", about: "Tall, and full of old star charts.", price: 90, size: [1, 1] },
    { id: "cabinet", name: "Card cabinet", about: "For the cards you're proud of.", price: 160, size: [2, 1] },
    { id: "coffee-bar", name: "Coffee bar", about: "Your own machine, just for show.", price: 180, size: [2, 1] },
  ]],
  ["Plants", [
    { id: "fern", name: "Mosshara fern", about: "Its tips glow at night. It's always night.", price: 40, size: [1, 1] },
    { id: "mushrooms", name: "Glowing mushrooms", about: "Not for the soup.", price: 60, size: [1, 1] },
    { id: "moon-tree", name: "Little moon tree", about: "Older than the café.", price: 130, size: [1, 1] },
  ]],
  ["Rugs", [
    { id: "runner", name: "Runner", about: "Three tiles long.", price: 40, size: [3, 1], flat: true },
    { id: "round-rug", name: "Round rug", about: "Two moons, woven.", price: 50, size: [2, 2], flat: true },
    { id: "star-rug", name: "Star rug", about: "The big one, for the middle of the room.", price: 90, size: [3, 2], flat: true },
  ]],
  ["Lamps", [
    { id: "floor-lamp", name: "Floor lamp", about: "Warm light in a corner.", price: 50, size: [1, 1], lamp: true },
    { id: "moon-lamp", name: "Moon lamp", about: "A moon of your own.", price: 120, size: [1, 1], lamp: true },
    { id: "neon-sign", name: "Neon mug", about: "Says that there's coffee here.", price: 150, size: [2, 1], lamp: true },
  ]],
  ["Extras", [
    { id: "aquarium", name: "Jelly aquarium", about: "Three small jellies from Vitrix, and their light.", price: 400, size: [2, 1], lamp: true },
  ]],
];

const ALL: [Group, Furniture][] = [...CAFE.flatMap(([group, pieces]) => pieces.map((piece): [Group, Furniture] => [group, { ...piece, set: "cafe" }])), ...NEW_FURNITURE];
/** In the order they're shown. */
export const GROUPS: [Group, Furniture[]][] = (["Seats", "Tables", "Shelves", "Kitchen", "Plants", "Rugs", "Lamps", "Dividers", "Extras"] as Group[]).map((group) => [group, ALL.filter(([g]) => g === group).map(([, piece]) => piece)]);

/** By set, in the order of `SETS`. */
export const FURNITURE: Record<string, Furniture> = Object.fromEntries(SETS.flatMap(({ id }) => ALL.filter(([, piece]) => piece.set === id)).map(([, piece]) => [piece.id, piece]));
/** The kinds of one set. */
export const kindsOf = (set: string): string[] => Object.keys(FURNITURE).filter((kind) => FURNITURE[kind].set === set);
/** The divider and the gate of one set. */
export const dividersOf = (set: string): string[] => kindsOf(set).filter((kind) => (FURNITURE[kind].divider && !FURNITURE[kind].barrier) || FURNITURE[kind].gate === true);
/** Whether a gate stands open. */
export const isOpen = (kind: string, on: boolean | undefined) => (FURNITURE[kind].gate === "laser" ? !on : !!FURNITURE[kind].gate && !!on);
/** Whether its owner can switch it: a lamp or a gate. */
export const switches = (kind: string) => !!(FURNITURE[kind].lamp || FURNITURE[kind].gate);
export const isFurniture = (id: unknown): id is string => typeof id === "string" && Object.hasOwn(FURNITURE, id);

/** What a new piece is wrapped in, from plain to precious: cardboard, a box with a ribbon, dark lacquer, and a vault of stone and light. */
export type Wrap = "plain" | "ribbon" | "lacquer" | "vault";
export const wrapOf = (price: number): Wrap => (price <= 50 ? "plain" : price <= 110 ? "ribbon" : price <= 180 ? "lacquer" : "vault");

/** The café's table is a little too wide for two tiles. */
export const GAME_TABLE_SCALE = 0.92;

/** What someone has in their inventory: how many of each kind. What stands in a room isn't in here. */
export type Inventory = Record<string, number>;
/** The most of one kind in an inventory, so nobody buys by mistake what they can never place. */
export const MAX_OF_A_KIND = 99;
export function addFurniture(inventory: Inventory, kind: string, count = 1) { inventory[kind] = (inventory[kind] ?? 0) + count; }
/** Takes one out, or returns false when there's none. */
export function takeFurniture(inventory: Inventory, kind: string): boolean {
  if (!((inventory[kind] ?? 0) > 0)) { return false; }
  if (--inventory[kind] === 0) { delete inventory[kind]; }
  return true;
}
