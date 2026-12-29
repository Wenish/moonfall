import { FURNITURE, GAME_TABLE_SCALE, TILE, isFurniture, type Furniture } from "./furniture.js";
import { CHAIR, WALK_SPEED, cleanChat, distance, type Place, type Spot, type Walker } from "./lobby.js";

/** Rooms of the players and the furniture store: their shapes, what can stand where, and how guests walk in them. */

export type Size = "S" | "M" | "L";
export type Access = "open" | "bell" | "closed";
export const ACCESS: Access[] = ["open", "bell", "closed"];

/** What a room costs, how many guests it holds and how many pieces. The first one is free when it's small: see `homePrice`. */
export const SIZES: Record<Size, { price: number; guests: number; pieces: number }> = {
  S: { price: 200, guests: 10, pieces: 40 },
  M: { price: 400, guests: 16, pieces: 70 },
  L: { price: 800, guests: 24, pieces: 120 },
};
export const MAX_HOMES = 5;
/** Game tables in one room. */
export const MAX_TABLES = 4;
export const HOME_NAME_LENGTH = 24;
/** How long someone at the door waits for the owner. */
export const RING_SECONDS = 30;
/** How long a guest stays out who was sent out. */
export const OUT_MINUTES = 10;
export const homePrice = (size: Size, owned: number) => (size === "S" && owned === 0 ? 0 : SIZES[size].price);

/**
 * The floor of a room from the back to the front. "." is a tile, "D" the one in front of the lift, which always stays free, "#" one
 * with something on it that's always there, "W" a low wall, "P" a planter, and a space is none. `limits` replaces what its size allows.
 */
export interface Layout { name: string; size: Size; map: string[]; limits?: { guests: number; pieces: number }; }
export const limitsOf = (layout: Layout) => layout.limits ?? SIZES[layout.size];
const rows = (count: number, row: string) => Array<string>(count).fill(row);
export const LAYOUTS: Record<string, Layout> = {
  studio: { name: "Studio", size: "S", map: [".D......", ...rows(5, "........")] },
  corner: { name: "Corner", size: "S", map: [".D.......", ...rows(3, "........."), ...rows(2, "....     ")] },
  loft: { name: "Loft", size: "M", map: ["..D........", ...rows(7, "...........")] },
  terrace: { name: "Terrace", size: "M", map: ["..D.........", ...rows(5, "............"), ...rows(2, "  ........  ")] },
  hall: { name: "Hall", size: "L", map: ["..D...........", ...rows(10, "..............")] },
  orbit: { name: "Orbit", size: "L", map: ["..D...........", ...rows(4, ".............."), ...rows(3, ".....    ....."), ...rows(4, "..............")] },
};
export const isLayout = (id: unknown): id is string => typeof id === "string" && Object.hasOwn(LAYOUTS, id);

/** What an owner can paint a floor and the wall in. The first of each is what a room has at the start. They stay dark, so the light still shows. */
export interface Paint { name: string; color: number; }
export const FLOORS: Record<string, Paint> = {
  plum: { name: "Plum", color: 0x4e387a }, midnight: { name: "Midnight", color: 0x2f3f7d }, lagoon: { name: "Lagoon", color: 0x22606e }, moss: { name: "Moss", color: 0x3a6145 },
  honey: { name: "Honey", color: 0x7d5b32 }, ember: { name: "Ember", color: 0x82432f }, berry: { name: "Berry", color: 0x772f56 }, ash: { name: "Ash", color: 0x575266 },
};
export const WALLS: Record<string, Paint> = {
  night: { name: "Night", color: 0x2a1f3d }, violet: { name: "Violet", color: 0x52358f }, ocean: { name: "Ocean", color: 0x274489 }, teal: { name: "Teal", color: 0x1d6670 },
  fern: { name: "Fern", color: 0x2f6643 }, caramel: { name: "Caramel", color: 0x8a5a2e }, brick: { name: "Brick", color: 0x8a3f30 }, rose: { name: "Rose", color: 0x8c3565 },
};
export const isFloor = (id: unknown): id is string => typeof id === "string" && Object.hasOwn(FLOORS, id);
export const isWall = (id: unknown): id is string => typeof id === "string" && Object.hasOwn(WALLS, id);

/**
 * What a floor and the back wall can be made of, in any of those colors. An owner pays once for each in each room: see `buildPrice`.
 * The first of each is what a room has at the start, for free. Their ids are saved, so never rename or remove one, and none is in
 * both lists. What they look like is in `src/client/floors.ts` and `walls.ts`.
 */
export interface Build { name: string; about: string; cost: number; }
export const FLOOR_KINDS: Record<string, Build> = {
  tiles: { name: "Stone tiles", about: "What every room starts with.", cost: 0 },
  planks: { name: "Wooden planks", about: "They only creak when nobody listens.", cost: 10 },
  herringbone: { name: "Herringbone", about: "Laid by someone very patient.", cost: 20 },
  honeycomb: { name: "Honeycomb stone", about: "Six sides, like the storm on Vitrix.", cost: 20 },
  terrazzo: { name: "Stardust terrazzo", about: "What was swept up after a meteor shower.", cost: 30 },
  phases: { name: "Moon phases", about: "Brass moons, from new to full.", cost: 40 },
};
export const WALL_KINDS: Record<string, Build> = {
  panorama: { name: "Panorama window", about: "What every room starts with.", cost: 0 },
  lattice: { name: "Wood and lattice", about: "Tall panels, and windows with many panes.", cost: 20 },
  cabin: { name: "Ship's cabin", about: "Riveted plates and brass portholes.", cost: 20 },
  arches: { name: "Brick arches", about: "Old bricks, round windows on top.", cost: 30 },
  moongate: { name: "Moon gate", about: "Hewn stone with windows as round as the moon.", cost: 30 },
  observatory: { name: "Observatory", about: "Pointed windows, each with a star of brass.", cost: 40 },
};
export type RoomPart = "floor" | "wall";
export const KINDS: Record<RoomPart, Record<string, Build>> = { floor: FLOOR_KINDS, wall: WALL_KINDS };
export const isKind = (part: RoomPart, id: unknown): id is string => typeof id === "string" && Object.hasOwn(KINDS[part], id);
/** What it costs to build one into a room of this size. */
export const buildPrice = (part: RoomPart, kind: string, size: Size) => KINDS[part][kind].cost * { S: 3, M: 5, L: 8 }[size];

/** A piece that stands in a room. `x` and `z` are the tile at its back left, and it's turned a quarter to the left `turn` times. */
export interface Piece { id: string; kind: string; x: number; z: number; turn: number; on: boolean; }
type Where = Pick<Piece, "kind" | "x" | "z" | "turn">;

/** The furniture store: one of everything, along a winding way. */
export { STORE, STORE_PIECES } from "./store.js";

const odd = (turn: number) => turn % 2 === 1;
/** The tiles a piece takes, across and deep, the way it's turned. */
export const sizeOf = ({ kind, turn }: Pick<Piece, "kind" | "turn">): [number, number] => {
  const [across, deep] = FURNITURE[kind].size;
  return odd(turn) ? [deep, across] : [across, deep];
};
const widthOf = ({ map }: Layout) => map[0].length;
const tileAt = ({ map }: Layout, x: number, z: number) => map[z]?.[x] ?? " ";
/** Where a point between the tiles is in the room, whose middle is at 0. `x` 0 is the left edge, and 1 the end of the first tile. */
export const inRoom = (layout: Layout, x: number, z: number): Spot => ({ x: (x - widthOf(layout) / 2) * TILE, z: (z - layout.map.length / 2) * TILE });
/** The tile under a spot, which can be outside the room. */
export const tileUnder = (layout: Layout, { x, z }: Spot): [number, number] => [Math.floor(x / TILE + widthOf(layout) / 2), Math.floor(z / TILE + layout.map.length / 2)];
/** How far the room reaches from its middle. */
export const reachOf = (layout: Layout): Spot => ({ x: (widthOf(layout) * TILE) / 2, z: (layout.map.length * TILE) / 2 });
/** The middle of the tile in front of the lift, where guests arrive. */
export const doorOf = (layout: Layout): Spot => inRoom(layout, layout.map[0].indexOf("D") + 0.5, 0.5);
export const atLift = (layout: Layout, spot: Spot) => distance(doorOf(layout), spot) < 0.75;

export const middleOf = (layout: Layout, piece: Where): Spot => {
  const [across, deep] = sizeOf(piece);
  return inRoom(layout, piece.x + across / 2, piece.z + deep / 2);
};
/** A spot on a piece, given from its middle before it was turned, and which way it looks there. */
function onPiece(layout: Layout, piece: Where, { x, z }: Spot): Spot {
  const middle = middleOf(layout, piece), angle = piece.turn * (Math.PI / 2), cos = Math.round(Math.cos(angle)), sin = Math.round(Math.sin(angle));
  return { x: middle.x + x * cos + z * sin, z: middle.z - x * sin + z * cos };
}
/** Where someone sits on a piece, how high, and which way they look. */
export function seatOn(layout: Layout, piece: Where, seat: number): Spot & { height: number; heading: number } {
  const place = FURNITURE[piece.kind].seats[seat];
  return { ...onPiece(layout, piece, place), height: place.height, heading: piece.turn * (Math.PI / 2) };
}
/** The same for the two chairs of a game table. */
export function chairOn(layout: Layout, piece: Where, chair: number): Spot & { heading: number } {
  return { ...onPiece(layout, piece, { x: (chair ? CHAIR : -CHAIR) * GAME_TABLE_SCALE, z: 0 }), heading: (piece.turn + (chair ? -1 : 1)) * (Math.PI / 2) };
}
/** How far a spot is from the edge of a piece, 0 on it. */
export function awayFrom(layout: Layout, piece: Where, spot: Spot): number {
  const middle = middleOf(layout, piece), [across, deep] = sizeOf(piece);
  return Math.hypot(Math.max(0, Math.abs(spot.x - middle.x) - (across * TILE) / 2), Math.max(0, Math.abs(spot.z - middle.z) - (deep * TILE) / 2));
}
/** How close someone has to be to use a piece. */
export const PIECE_REACH = 1.2;

const covers = (piece: Where, x: number, z: number) => { const [across, deep] = sizeOf(piece); return x >= piece.x && x < piece.x + across && z >= piece.z && z < piece.z + deep; };
/** The piece on a tile: what stands there, or else the rug. */
export const pieceOn = <P extends Where>(pieces: P[], x: number, z: number): P | undefined => {
  const all = pieces.filter((piece) => covers(piece, x, z));
  return all.find(({ kind }) => !FURNITURE[kind].flat) ?? all[0];
};

const isTurn = (turn: unknown): turn is number => turn === 0 || turn === 1 || turn === 2 || turn === 3;
/** Copies only what says where a piece goes, or returns null when it doesn't. */
export function readWhere(data: any): Where | null {
  const { kind, x, z, turn } = data ?? {};
  return isFurniture(kind) && Number.isInteger(x) && Number.isInteger(z) && isTurn(turn) ? { kind, x, z, turn } : null;
}

/** Why a piece can't stand there, in words for the player, or null when it can. `others` is what's in the room without it. */
export function whyNotPlace(layout: Layout, others: Where[], piece: Where): string | null {
  const [across, deep] = sizeOf(piece), { flat, table } = FURNITURE[piece.kind];
  for (let x = piece.x; x < piece.x + across; x++) {
    for (let z = piece.z; z < piece.z + deep; z++) {
      const tile = tileAt(layout, x, z);
      if (tile !== "." && tile !== "D") { return "There's no room for it there"; }
      if (tile === "D" && !flat) { return "The way out of the lift stays free"; }
      if (others.some((other) => !!FURNITURE[other.kind].flat === !!flat && covers(other, x, z))) { return flat ? "There's a rug already" : "Something stands there already"; }
    }
  }
  const most = limitsOf(layout).pieces;
  if (others.length >= most) { return `The room is full: ${most} pieces`; }
  if (table && others.filter(({ kind }) => FURNITURE[kind].table).length >= MAX_TABLES) { return `${MAX_TABLES} game tables at most`; }
  return null;
}

/** A name for a room, on one line. */
export const cleanHomeName = (name: unknown) => [...cleanChat(name).replace(/[<>]/g, "")].slice(0, HOME_NAME_LENGTH).join("").trim() || "My room";

// ---------------------------------------------------------------- walking

/** How far a guest's middle stays from what's in the way. */
const ROOM_FOR_ONE = 0.2;
const DIAGONAL = Math.SQRT2;

export interface HomePlace extends Place {
  /** Where someone goes who stands in the way of a new piece or gets up: close by, or to the lift when there's no way out from here. */
  settle(spot: Spot): Spot;
  /** Where to stand to use a piece, coming from `from`. */
  beside(piece: Where, from: Spot): Spot;
}

/** Tiles waiting to be looked at, the nearest first. */
class Queue {
  private tiles: number[] = [];
  private fars: number[] = [];
  get size() { return this.tiles.length; }
  push(tile: number, far: number) {
    const { tiles, fars } = this;
    let i = tiles.length;
    tiles.push(tile); fars.push(far);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (fars[up] <= far) { break; }
      tiles[i] = tiles[up]; fars[i] = fars[up]; i = up;
    }
    tiles[i] = tile; fars[i] = far;
  }
  pop(): [number, number] {
    const { tiles, fars } = this, first: [number, number] = [tiles[0], fars[0]], tile = tiles.pop(), far = fars.pop();
    if (!tiles.length) { return first; }
    let i = 0;
    for (;;) {
      let down = i * 2 + 1;
      if (down >= tiles.length) { break; }
      if (down + 1 < tiles.length && fars[down + 1] < fars[down]) { down++; }
      if (fars[down] >= far) { break; }
      tiles[i] = tiles[down]; fars[i] = fars[down]; i = down;
    }
    tiles[i] = tile; fars[i] = far;
    return first;
  }
}

/** Whether guests walk over or through a piece: a rug, or a gate that's open. */
export const passable = ({ kind, on }: Where & { on?: boolean }) => !!(FURNITURE[kind].flat || (FURNITURE[kind].gate && on));

/** Walking around in a room with these pieces. Make a new one when a piece comes, goes or moves, or a gate opens or closes. */
export function createHomePlace(layout: Layout, pieces: (Where & { on?: boolean })[]): HomePlace {
  const width = widthOf(layout), depth = layout.map.length;
  const free = Array.from({ length: width * depth }, (_, i) => {
    const tile = tileAt(layout, i % width, Math.floor(i / width));
    return tile === "." || tile === "D";
  });
  const shut = new Set<number>();
  for (const piece of pieces) {
    if (passable(piece)) { continue; }
    const [across, deep] = sizeOf(piece);
    for (let x = Math.max(0, piece.x); x < Math.min(width, piece.x + across); x++) {
      for (let z = Math.max(0, piece.z); z < Math.min(depth, piece.z + deep); z++) {
        if (FURNITURE[piece.kind].gate && free[z * width + x]) { shut.add(z * width + x); }
        free[z * width + x] = false;
      }
    }
  }
  const isFree = (x: number, z: number) => x >= 0 && z >= 0 && x < width && z < depth && free[z * width + x];
  const middle = (tile: number) => inRoom(layout, (tile % width) + 0.5, Math.floor(tile / width) + 0.5);
  const under = (spot: Spot) => { const [x, z] = tileUnder(layout, spot); return Math.max(0, Math.min(depth - 1, z)) * width + Math.max(0, Math.min(width - 1, x)); };
  const open = ({ x, z }: Spot) => [-1, 1].every((a) => [-1, 1].every((b) => isFree(...tileUnder(layout, { x: x + a * ROOM_FOR_ONE, z: z + b * ROOM_FOR_ONE }))));
  /** The spot on a tile that's nearest, with room for a guest whatever is next to it. */
  const within = (tile: number, { x, z }: Spot): Spot => {
    const at = middle(tile), slack = TILE / 2 - ROOM_FOR_ONE - 0.001;
    return { x: Math.max(at.x - slack, Math.min(at.x + slack, x)), z: Math.max(at.z - slack, Math.min(at.z + slack, z)) };
  };
  /** The nearest spot on any of the tiles. */
  function nearest(spot: Spot, on: (tile: number) => boolean): Spot {
    let best: Spot | null = null;
    free.forEach((_, tile) => {
      if (!on(tile)) { return; }
      const at = within(tile, spot);
      if (!best || distance(at, spot) < distance(best, spot)) { best = at; }
    });
    return best ?? doorOf(layout);
  }

  /** How to get from a tile to all others: how far each is, and the one before it on the way. */
  function ways(from: number, can: (x: number, z: number) => boolean = isFree) {
    const far = Array<number>(free.length).fill(Infinity), before = Array<number>(free.length).fill(-1), waiting = new Queue();
    far[from] = 0;
    waiting.push(from, 0);
    while (waiting.size) {
      const [here, long0] = waiting.pop();
      if (long0 > far[here]) { continue; }
      const x = here % width, z = Math.floor(here / width);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          // never across the corner of a piece
          if ((!dx && !dz) || !can(x + dx, z + dz) || (dx && dz && !(can(x + dx, z) && can(x, z + dz)))) { continue; }
          const next = (z + dz) * width + x + dx, long = far[here] + (dx && dz ? DIAGONAL : 1);
          if (long < far[next] - 1e-9) { far[next] = long; before[next] = here; waiting.push(next, long); }
        }
      }
    }
    return { far, before };
  }
  // behind a closed gate nobody is walled in for good
  const fromDoor = ways(under(doorOf(layout)), shut.size ? (x, z) => isFree(x, z) || (x >= 0 && x < width && shut.has(z * width + x)) : isFree).far;

  function straight(a: Spot, b: Spot): boolean {
    const steps = Math.ceil(distance(a, b) / 0.08);
    for (let i = 1; i <= steps; i++) { if (!open({ x: a.x + ((b.x - a.x) * i) / steps, z: a.z + ((b.z - a.z) * i) / steps })) { return false; } }
    return true;
  }
  /** The corners on the way to a goal, or to the spot nearest to it that can be reached. */
  function route(from: Spot, goal: Spot): Spot[] {
    const start = under(from), { far, before } = ways(start);
    const end = nearest(goal, (tile) => far[tile] < Infinity && (free[tile] || tile === start)), last = open(goal) && far[under(goal)] < Infinity ? goal : end;
    const way: Spot[] = [last];
    for (let tile = under(last); tile !== start && tile !== -1; tile = before[tile]) { way.unshift(middle(tile)); }
    const corners: Spot[] = [];
    for (let at = from, i = 0; i < way.length;) {
      let next = way.length - 1;
      if (way.length - i > 24) {
        // on a long way, look ahead from here instead of back from the end
        next = i;
        while (next + 1 < way.length && straight(at, way[next + 1])) { next++; }
      } else { while (next > i && !straight(at, way[next])) { next--; } }
      at = way[next];
      corners.push(at);
      i = next + 1;
    }
    return corners;
  }

  const place: HomePlace = {
    clear: (spot) => (open(spot) ? { x: spot.x, z: spot.z } : nearest(spot, (tile) => free[tile])),
    settle(spot) {
      if (open(spot) && fromDoor[under(spot)] < Infinity) { return { x: spot.x, z: spot.z }; }
      const near = nearest(spot, (tile) => free[tile] && fromDoor[tile] < Infinity);
      return distance(near, spot) < TILE * 2 ? near : doorOf(layout);
    },
    beside(piece, from) {
      const { far } = ways(under(from));
      let best = -1;
      free.forEach((ok, tile) => {
        if (!ok || far[tile] === Infinity || awayFrom(layout, piece, middle(tile)) > TILE * 0.6 || (FURNITURE[piece.kind].gate && awayFrom(layout, piece, middle(tile)) === 0)) { return; }
        if (best === -1 || far[tile] < far[best]) { best = tile; }
      });
      return best === -1 ? this.clear(middleOf(layout, piece)) : middle(best);
    },
    step(w: Walker, dt: number) {
      let length = WALK_SPEED * dt;
      if (w.dx || w.dz) {
        w.goal = null;
        const size = Math.hypot(w.dx, w.dz);
        // along what's in the way, instead of stopping at it
        const aside = { x: w.x + (w.dx / size) * length, z: w.z }, on = open(aside) ? aside : { x: w.x, z: w.z };
        const ahead = { x: on.x, z: w.z + (w.dz / size) * length };
        Object.assign(w, open(ahead) ? ahead : on);
        return;
      }
      if (!w.goal) { return; }
      if (w.way?.goal !== w.goal || w.way.place !== place) { w.way = { goal: w.goal, place, corners: route(w, w.goal) }; }
      const { corners } = w.way;
      while (length > 0 && corners.length) {
        const [next] = corners, left = distance(w, next);
        if (left <= length + 0.001) { w.x = next.x; w.z = next.z; length -= left; corners.shift(); } else {
          w.x += ((next.x - w.x) / left) * length;
          w.z += ((next.z - w.z) / left) * length;
          length = 0;
        }
      }
      if (!corners.length) { w.goal = null; }
    },
  };
  return place;
}
