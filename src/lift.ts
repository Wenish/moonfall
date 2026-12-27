import { randomUUID } from "node:crypto";
import { matchMaker } from "colyseus";
import { findHomes, homesOf, type Listing } from "./homes.js";
import { LAYOUTS, OUT_MINUTES, SIZES } from "./shared/home.js";
import type { HomeRoom } from "./rooms/HomeRoom.js";

/*
 * The lift between the café, the store and the players' rooms. A player's room is a HomeRoom while someone is in it, and there's
 * only ever one of each. Guests get in only through here: `PASS` never leaves the server, so knowing a room's id opens nothing.
 */

/** Something to tell the guest. */
export class LiftError extends Error {}

export const PASS = randomUUID();

/** Every players' room that's open right now, by its room id. */
export const openHomes = new Map<string, HomeRoom>();
/** The room ids of those, and of the ones just being opened. */
const opening = new Map<string, Promise<string>>();
async function homeRoom(id: string): Promise<HomeRoom | undefined> {
  const roomId = await opening.get(id)?.catch(() => "");
  return roomId ? matchMaker.getLocalRoomById(roomId) as unknown as HomeRoom | undefined : undefined;
}
/** How often to try, and ms in between, when the last guest is just leaving and the room with them. */
const TRIES = 10, PAUSE = 100;

/** A seat in a player's room, which opens when nobody is there yet. Whoever calls it has checked that they may go in. */
export async function rideTo(id: string, options: { name: string; player: string }) {
  for (let tries = 1; ; tries++) {
    const before = opening.get(id);
    // of two who come at once, the second finds the room of the first
    if (!await homeRoom(id) && opening.get(id) === before) { opening.set(id, matchMaker.createRoom("home", { pass: PASS, home: id }).then(({ roomId }) => roomId)); }
    const room = await homeRoom(id);
    if (!room) { opening.delete(id); throw new LiftError("This room isn't there anymore"); }
    if (room.isFull(options.player)) { throw new LiftError("This room is full"); }
    try { return await matchMaker.joinById(room.roomId, { pass: PASS, ...options }); } catch (e) {
      if (tries === TRIES) { throw e; }
      await new Promise((resolve) => setTimeout(resolve, PAUSE));
    }
  }
}

/** A room closed because nobody is in it. */
export async function leftEmpty(id: string, roomId: string) {
  if (await opening.get(id)?.catch(() => roomId) === roomId) { opening.delete(id); }
}

/** Rings at a room. `answer` gets null once the owner opens, or why not. Returns how to stop ringing, or why nobody hears it. */
export function ringAt(id: string, visitor: { name: string; player: string }, answer: (reason: string | null) => void): string | (() => void) {
  const room = [...openHomes.values()].find((other) => other.home?.id === id);
  return room ? room.ring(visitor, answer) : "Nobody is home to open the door";
}

/** Until when players who were sent out of a room can't come back, by the room and the player. */
const out = new Map<string, number>();
export function keepOut(home: string, player: string, now = Date.now()) {
  for (const [key, until] of out) { if (until <= now) { out.delete(key); } }
  out.set(`${home} ${player}`, now + OUT_MINUTES * 60_000);
}
/** Why a player can't go to a room right now, or null when they weren't sent out of it. */
export function whyKeptOut(home: string, player: string, now = Date.now()): string | null {
  const minutes = Math.ceil(((out.get(`${home} ${player}`) ?? 0) - now) / 60_000);
  return minutes > 0 ? `The owner sent you out. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}` : null;
}

/** What the lift shows a player. `inside` is how many guests are in a room now. */
export interface LiftView { mine: LiftHome[]; homes: LiftHome[]; more: boolean; page: number; search: string; }
export type LiftHome = Listing & { inside: number; full: boolean };

export async function liftFor(player: string, search: unknown, page: unknown): Promise<LiftView> {
  const inside = new Map([...openHomes.values()].map((room) => [room.home.id, room.state.guests.size]));
  const busy = [...inside].filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const [mine, found] = await Promise.all([homesOf(player), findHomes(player, busy, search, page)]);
  const show = (home: Listing): LiftHome => { const count = inside.get(home.id) ?? 0; return { ...home, inside: count, full: count >= SIZES[LAYOUTS[home.layout].size].guests }; };
  return { mine: mine.map(show), homes: found.homes.map(show), more: found.more, page: Number.isInteger(page) ? Math.max(0, page as number) : 0, search: typeof search === "string" ? search.slice(0, 40) : "" };
}
