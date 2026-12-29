import { randomUUID } from "node:crypto";
import { finishStep, type Profile } from "./shared/collection.js";
import { FURNITURE, MAX_OF_A_KIND, addFurniture, isFurniture, switches, takeFurniture } from "./shared/furniture.js";
import { ACCESS, LAYOUTS, MAX_HOMES, buildPrice, cleanHomeName, homePrice, isFloor, isKind, isLayout, isWall, readWhere, whyNotPlace, type Access, type Piece } from "./shared/home.js";
import { db, type Db, type Saving } from "./storage.js";

/*
 * The rooms players made, and the furniture in them. A piece is either counted in its owner's `profile.furniture` or stands in one
 * of their rooms. Everything here that moves one is called inside `updateProfile()` of the owner, which changes both or neither and
 * lets nobody else change them meanwhile: that's why no piece can be doubled or lost.
 *
 * What changes something returns why not, in words for the player, or the room as it is now.
 */

export interface Home { id: string; player: string; name: string; host: string; layout: string; access: Access; floor: string; wall: string; floorKind: string; wallKind: string; /** The kinds paid for in this room. */ built: string[]; pieces: Piece[]; }

type Row = Awaited<ReturnType<typeof db.home.findUnique>>;
/** Pieces, layouts and colors can be taken out of the game. */
const read = ({ id, player, name, host, layout, access, floor, wall, floorKind, wallKind, built, pieces }: Row): Home => ({
  id, player, name, host, layout: isLayout(layout) ? layout : "studio", access: ACCESS.includes(access as Access) ? access as Access : "closed",
  floor: isFloor(floor) ? floor : "plum", wall: isWall(wall) ? wall : "night",
  floorKind: isKind("floor", floorKind) ? floorKind : "tiles", wallKind: isKind("wall", wallKind) ? wallKind : "panorama", built: built as string[],
  pieces: (pieces as unknown as Piece[]).filter(({ kind }) => isFurniture(kind)),
});

export async function loadHome(id: unknown, from: Db = db): Promise<Home | null> {
  const row = typeof id === "string" ? await from.home.findUnique({ where: { id } }) : null;
  return row && read(row);
}

const ownHome = async (saving: Saving, player: string, id: string) => {
  const home = await loadHome(id, saving.db);
  return home?.player === player ? home : null;
};
const GONE = "This room isn't there anymore";

/** Pays for a new room. */
export async function createHome(saving: Saving, player: string, profile: Profile, host: string, data: { name?: unknown; layout?: unknown }): Promise<string | Home> {
  if (!isLayout(data.layout)) { return "Pick a floor plan first"; }
  const owned = await saving.db.home.count({ where: { player } });
  if (owned >= MAX_HOMES) { return `You have ${MAX_HOMES} rooms, that's all the lift can hold`; }
  const price = homePrice(LAYOUTS[data.layout].size, owned);
  if (profile.coins < price) { return "Not enough coins"; }
  profile.coins -= price;
  return read(await saving.db.home.create({ data: { id: randomUUID(), player, name: cleanHomeName(data.name), host, layout: data.layout, pieces: [] } }));
}

/** Gives a room up, for good. Its furniture goes back to the inventory. */
export async function deleteHome(saving: Saving, player: string, profile: Profile, id: string): Promise<string | Home> {
  const home = await ownHome(saving, player, id);
  if (!home) { return GONE; }
  await saving.db.home.delete({ where: { id } });
  for (const { kind } of home.pieces) { addFurniture(profile.furniture, kind); }
  return home;
}

export async function changeHome(saving: Saving, player: string, id: string, data: { name?: unknown; access?: unknown; floor?: unknown; wall?: unknown; host?: string }): Promise<string | Home> {
  const home = await ownHome(saving, player, id);
  if (!home) { return GONE; }
  if (data.name !== undefined) { home.name = cleanHomeName(data.name); }
  if (ACCESS.includes(data.access as Access)) { home.access = data.access as Access; }
  if (isFloor(data.floor)) { home.floor = data.floor; }
  if (isWall(data.wall)) { home.wall = data.wall; }
  if (data.host !== undefined) { home.host = data.host; }
  const { name, access, floor, wall, host } = home;
  await saving.db.home.update({ where: { id }, data: { name, access, floor, wall, host, used: new Date() } });
  return home;
}

/** Puts in another floor or wall. What was paid for in this room stays there for free, and with `buy` they pay for the rest first. */
export async function rebuildHome(saving: Saving, player: string, profile: Profile, id: string, data: { part?: unknown; kind?: unknown; buy?: unknown }): Promise<string | Home> {
  const home = await ownHome(saving, player, id), { part, kind } = data;
  if (!home) { return GONE; }
  if ((part !== "floor" && part !== "wall") || !isKind(part, kind)) { return "Nobody can build that. Reload the page"; }
  const price = home.built.includes(kind) ? 0 : buildPrice(part, kind, LAYOUTS[home.layout].size);
  if (price > 0) {
    if (data.buy !== true) { return "It isn't built here yet"; }
    if (profile.coins < price) { return "Not enough coins"; }
    profile.coins -= price;
    home.built.push(kind);
  }
  home[`${part}Kind`] = kind;
  const { floorKind, wallKind, built } = home;
  await saving.db.home.update({ where: { id }, data: { floorKind, wallKind, built } });
  return home;
}

/** Changes what stands in a room, unless `change` returns why not. */
async function furnish(saving: Saving, player: string, id: string, change: (home: Home) => string | void): Promise<string | Home> {
  const home = await ownHome(saving, player, id);
  const reason = home ? change(home) : GONE;
  if (reason) { return reason; }
  await saving.db.home.update({ where: { id }, data: { pieces: home.pieces.map((piece) => ({ ...piece })) } });
  return home;
}

/** Buys furniture, into the inventory. */
export function buyFurniture(profile: Profile, kind: unknown): string | void {
  if (!isFurniture(kind)) { return "The store doesn't have that. Reload the page"; }
  if ((profile.furniture[kind] ?? 0) >= MAX_OF_A_KIND) { return "You have enough of those"; }
  const { price } = FURNITURE[kind];
  if (profile.coins < price) { return "Not enough coins"; }
  profile.coins -= price;
  addFurniture(profile.furniture, kind);
  finishStep(profile, "furniture");
}

/** Puts a piece from the inventory into a room. */
export const placePiece = (saving: Saving, player: string, profile: Profile, id: string, data: unknown) => furnish(saving, player, id, (home) => {
  const where = readWhere(data);
  if (!where) { return "It can't go there"; }
  const reason = whyNotPlace(LAYOUTS[home.layout], home.pieces, where);
  if (reason) { return reason; }
  if (!takeFurniture(profile.furniture, where.kind)) { return "You have no more of it. Pack one up, or buy one"; }
  home.pieces.push({ id: randomUUID().slice(0, 8), ...where, on: true });
});

export const movePiece = (saving: Saving, player: string, id: string, piece: unknown, data: any) => furnish(saving, player, id, (home) => {
  const mine = home.pieces.find((other) => other.id === piece);
  if (!mine) { return "It isn't there anymore"; }
  const where = readWhere({ ...data, kind: mine.kind });
  if (!where) { return "It can't go there"; }
  const reason = whyNotPlace(LAYOUTS[home.layout], home.pieces.filter((other) => other !== mine), where);
  if (reason) { return reason; }
  Object.assign(mine, where);
});

/** Puts a piece back into the inventory. */
export const packPiece = (saving: Saving, player: string, profile: Profile, id: string, piece: unknown) => furnish(saving, player, id, (home) => {
  const mine = home.pieces.find((other) => other.id === piece);
  if (!mine) { return "It isn't there anymore"; }
  home.pieces = home.pieces.filter((other) => other !== mine);
  addFurniture(profile.furniture, mine.kind);
});

/** Switches a lamp on or off, or opens or closes a gate. */
export const switchLamp = (saving: Saving, player: string, id: string, piece: unknown) => furnish(saving, player, id, (home) => {
  const mine = home.pieces.find((other) => other.id === piece);
  if (!mine || !switches(mine.kind)) { return "It isn't there anymore"; }
  mine.on = !mine.on;
});

/** A room as the lift shows it. */
export interface Listing { id: string; name: string; host: string; layout: string; access: Access; }
const LISTED = { id: true, name: true, host: true, layout: true, access: true } as const;
const listing = (row: { id: string; name: string; host: string; layout: string; access: string }): Listing => ({ ...row, layout: isLayout(row.layout) ? row.layout : "studio", access: row.access as Access });

export const homesOf = async (player: string): Promise<Listing[]> =>
  (await db.home.findMany({ where: { player }, select: LISTED, orderBy: [{ used: "desc" }, { id: "asc" }] })).map(listing);

export const HOMES_PER_PAGE = 8;
/**
 * Others' rooms that aren't closed, one page of them, and whether there are more. `busy` are those with guests inside, the fullest
 * first: they come before all others, which come by when their owner was there last.
 */
export async function findHomes(player: string, busy: string[], search: unknown, page: unknown): Promise<{ homes: Listing[]; more: boolean }> {
  const text = typeof search === "string" ? search.trim().slice(0, 40).replace(/[\\%_]/g, "\\$&") : "";
  const start = (Number.isInteger(page) ? Math.max(0, Math.min(1000, page as number)) : 0) * HOMES_PER_PAGE;
  const contains = { contains: text, mode: "insensitive" } as const;
  const where = { player: { not: player }, access: { in: ["open", "bell"] }, ...(text ? { OR: [{ name: contains }, { host: contains }] } : {}) };
  const first = (await db.home.findMany({ where: { ...where, id: { in: busy } }, select: LISTED })).sort((a, b) => busy.indexOf(a.id) - busy.indexOf(b.id));
  const wanted = HOMES_PER_PAGE + 1, shown = first.slice(start, start + wanted);
  const rest = shown.length < wanted ? await db.home.findMany({
    where: { ...where, id: { notIn: busy } }, select: LISTED, orderBy: [{ used: "desc" }, { id: "asc" }], skip: Math.max(0, start - first.length), take: wanted - shown.length,
  }) : [];
  const all = [...shown, ...rest];
  return { homes: all.slice(0, HOMES_PER_PAGE).map(listing), more: all.length > HOMES_PER_PAGE };
}
