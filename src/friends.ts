import { randomUUID } from "node:crypto";
import { MAX_BLOCKS, MAX_FRIENDS } from "./shared/friends.js";
import { atomically, db, type Db, type Saving } from "./storage.js";

/*
 * Friends, requests to be friends, and blocks. A request or a friendship is one row for the two of them; a block is one for
 * each direction, so both can block each other. Clients only ever get a row's `id`.
 */

type Row = { id: string; from: string; to: string; kind: string };

export type BondKind = "friend" | "incoming" | "outgoing" | "blocked";
export type Relation = "" | BondKind | "blockedBy";

/** A bond as the server sees it from one player. `other` is a player id and stays on the server. */
export interface Bond { id: string; other: string; kind: BondKind; }

/** How long someone has to wait before asking a player again after a no, in milliseconds. */
export const ASK_AGAIN_AFTER = 5 * 60_000;

const refused = new Map<string, number>();
const pairKey = (a: string, b: string) => `${a}\n${b}`;

function waitFor(asker: string, of: string): boolean {
  const key = pairKey(asker, of), until = refused.get(key);
  if (until === undefined) { return false; }
  if (until > Date.now()) { return true; }
  refused.delete(key);
  return false;
}

function holdOff(asker: string, of: string) {
  const now = Date.now();
  if (refused.size > 1000) { for (const [key, until] of refused) { if (until <= now) { refused.delete(key); } } }
  refused.set(pairKey(asker, of), now + ASK_AGAIN_AFTER);
}

const GONE = "That's no longer on your list";

const isId = (id: unknown): id is string => typeof id === "string" && id.length > 0 && id.length <= 64;
const rowsOf = (player: string) => ({ OR: [{ from: player }, { to: player }] });
const between = (from: Db, a: string, b: string): Promise<Row[]> =>
  from.bond.findMany({ where: { OR: [{ from: a, to: b }, { from: b, to: a }] } });

/** What a row is to `player`, or null when it's not theirs to see. */
function seenFrom(player: string, row: Row): Bond | null {
  if (row.from !== player && row.to !== player) { return null; }
  const mine = row.from === player, other = mine ? row.to : row.from;
  const kind: BondKind | null = row.kind === "friend" ? "friend" : row.kind === "ask" ? (mine ? "outgoing" : "incoming") : row.kind === "block" && mine ? "blocked" : null;
  return kind ? { id: row.id, other, kind } : null;
}

function relationOf(a: string, rows: Row[]): Relation {
  const mine = rows.find((row) => row.from === a), theirs = rows.find((row) => row.to === a);
  if (mine?.kind === "block") { return "blocked"; }
  if (theirs?.kind === "block") { return "blockedBy"; }
  const bond = (mine && seenFrom(a, mine)) ?? (theirs && seenFrom(a, theirs));
  return bond ? bond.kind : "";
}

const friendsOf = (from: Db, player: string) => from.bond.count({ where: { kind: "friend", ...rowsOf(player) } });

async function whyFull(from: Db, me: string, other: string): Promise<string | null> {
  if (await friendsOf(from, me) >= MAX_FRIENDS) { return `You have ${MAX_FRIENDS} friends already`; }
  if (await friendsOf(from, other) >= MAX_FRIENDS) { return "They have as many friends as they can"; }
  return null;
}

/** Changes the bond `id` with both its players locked. */
async function onBond(player: string, id: unknown, change: (bond: Bond, row: Row, saving: Saving) => Promise<string | null>): Promise<string | null> {
  if (!isId(id)) { return GONE; }
  const found = await db.bond.findUnique({ where: { id } }), first = found && seenFrom(player, found);
  if (!first) { return GONE; }
  return atomically([player, first.other], async (saving) => {
    const row = await saving.db.bond.findUnique({ where: { id } }), bond = row && seenFrom(player, row);
    return row && bond && bond.other === first.other ? change(bond, row, saving) : GONE;
  });
}

/** Asks `b` to be friends, or says yes when `b` has already asked `a`. */
export async function askFriend(a: string, b: string): Promise<string | null> {
  if (a === b) { return "You can't add yourself"; }
  return atomically([a, b], async ({ db: to }) => {
    const rows = await between(to, a, b);
    switch (relationOf(a, rows)) {
      case "blocked": return "Unblock them first";
      case "blockedBy": return "They aren't taking friend requests right now";
      case "friend": return "You're friends already";
      case "outgoing": return "You've asked them already";
      case "incoming": {
        const full = await whyFull(to, a, b);
        if (full) { return full; }
        await to.bond.update({ where: { id: rows.find((row) => row.from === b)!.id }, data: { kind: "friend" } });
        return null;
      }
    }
    if (waitFor(a, b)) { return "Wait a few minutes before asking them again"; }
    const full = await whyFull(to, a, b);
    if (full) { return full; }
    if (await to.bond.count({ where: { from: a, kind: "ask" } }) >= MAX_FRIENDS) { return "Too many of your friend requests are still waiting"; }
    await to.bond.create({ data: { id: randomUUID(), from: a, to: b, kind: "ask" } });
    return null;
  });
}

/** Says yes or no to a friend request `player` got. */
export async function answerFriend(player: string, id: unknown, yes: unknown): Promise<string | null> {
  if (typeof yes !== "boolean") { return GONE; }
  return onBond(player, id, async (bond, row, saving) => {
    if (bond.kind !== "incoming") { return GONE; }
    if (yes) {
      const full = await whyFull(saving.db, player, bond.other);
      if (full) { return full; }
      await saving.db.bond.update({ where: { id: row.id }, data: { kind: "friend" } });
      return null;
    }
    await saving.db.bond.delete({ where: { id: row.id } });
    saving.afterwards(() => holdOff(bond.other, player));
    return null;
  });
}

/** Ends a friendship, or takes back a request `player` sent. */
export function removeFriend(player: string, id: unknown): Promise<string | null> {
  return onBond(player, id, async (bond, row, saving) => {
    if (bond.kind !== "friend" && bond.kind !== "outgoing") { return GONE; }
    await saving.db.bond.delete({ where: { id: row.id } });
    if (bond.kind === "outgoing") { saving.afterwards(() => holdOff(player, bond.other)); }
    return null;
  });
}

/** `a` blocks `b`, ending any friendship or request between them. */
export async function blockPlayer(a: string, b: string): Promise<string | null> {
  if (a === b) { return "You can't block yourself"; }
  return atomically([a, b], async ({ db: to }) => {
    const rows = await between(to, a, b);
    if (rows.some((row) => row.from === a && row.kind === "block")) { return "You've blocked them already"; }
    if (await to.bond.count({ where: { from: a, kind: "block" } }) >= MAX_BLOCKS) { return `You have blocked ${MAX_BLOCKS} players already`; }
    await to.bond.deleteMany({ where: { id: { in: rows.filter((row) => row.kind !== "block").map((row) => row.id) } } });
    await to.bond.create({ data: { id: randomUUID(), from: a, to: b, kind: "block" } });
    return null;
  });
}

export function unblock(player: string, id: unknown): Promise<string | null> {
  return onBond(player, id, async (bond, row, saving) => {
    if (bond.kind !== "blocked") { return GONE; }
    await saving.db.bond.delete({ where: { id: row.id } });
    return null;
  });
}

/** `player`'s friends, requests both ways and whom they blocked, oldest first. */
export async function bondsOf(player: string): Promise<Bond[]> {
  const rows = await db.bond.findMany({ where: rowsOf(player), orderBy: [{ at: "asc" }, { id: "asc" }] });
  return rows.flatMap((row): Bond[] => { const bond = seenFrom(player, row); return bond ? [bond] : []; });
}

/** The player on the other end of a bond `player` may act on. */
export async function otherOf(player: string, id: unknown): Promise<string | null> {
  if (!isId(id)) { return null; }
  const row = await db.bond.findUnique({ where: { id } });
  return row ? seenFrom(player, row)?.other ?? null : null;
}

/** What `b` is to `a`. */
export async function related(a: string, b: string): Promise<Relation> {
  return a === b ? "" : relationOf(a, await between(db, a, b));
}

/** Whether either has blocked the other. */
export async function blocked(a: string, b: string): Promise<boolean> {
  return await db.bond.count({ where: { kind: "block", OR: [{ from: a, to: b }, { from: b, to: a }] } }) > 0;
}

/** The players `player` has blocked. */
export async function blockers(player: string): Promise<Set<string>> {
  const rows = await db.bond.findMany({ where: { from: player, kind: "block" }, select: { to: true } });
  return new Set(rows.map(({ to }) => to));
}

// ---------------------------------------------------------------- who is here right now

/** Somewhere a player is: a floor they walk around in. */
export interface Present {
  session: string;
  floor: PresentFloor;
}
export interface PresentFloor {
  roomId: string;
  /** What kind of place it is, and for a room of someone's its id and whether it's closed. */
  whereIs(viewer: string): { where: "cafe" | "home" | "store"; home: string; closed: boolean };
  seen(session: string): { name: string; look: string; playing: boolean } | null;
  sendTo(session: string, type: string, data: unknown): void;
  showFriends(session: string): void;
}

const present = new Map<string, Present[]>();
const blocks = new Map<string, Set<string>>();
const gone = new Map<string, number>();
const listeners = new Set<(a: string, b: string) => void>();
/** Moving to another floor takes a moment: only who was away longer comes online. */
const AWAY_MS = 15_000;
/** Friends one asked over for a match, by the one travelling. */
const travels = new Map<string, { other: string; until: number }>();

export const arrivals = (player: string) => [...(present.get(player) ?? [])];
/** Where a player is now: the last floor they entered. */
export const presenceOf = (player: string): Present | null => present.get(player)?.at(-1) ?? null;

/** Whether `a` and `b` are kept apart by a block. Reads what's in memory for who is here. */
export const keepingApart = (a: string, b: string) => !!a && !!b && a !== b && (!!blocks.get(a)?.has(b) || !!blocks.get(b)?.has(a));

/** Whom `player` blocked, read again. */
export async function blocksChanged(player: string) {
  const mine = await blockers(player);
  if (blocks.size > 5000) { for (const id of blocks.keys()) { if (!present.has(id)) { blocks.delete(id); } } }
  if (mine.size) { blocks.set(player, mine); } else { blocks.delete(player); }
}

const fellows = new Map<string, Set<string>>();
/** Remembers who `player`'s friends are, from what was just read. */
export function rememberBonds(player: string, bonds: Bond[]) {
  fellows.set(player, new Set(bonds.filter(({ kind }) => kind === "friend").map(({ other }) => other)));
  known.set(player, new Set(bonds.map(({ other }) => other)));
}
const known = new Map<string, Set<string>>();
/** Whether `player` has `other` on their list, as last read. */
export const knows = (player: string, other: string) => !!known.get(player)?.has(other);
/** The friends of someone who is here. */
export const friendsHere = (player: string): Present[] => [...(fellows.get(player) ?? [])].flatMap(arrivals);

export function onBondChange(listener: (a: string, b: string) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Tells everyone concerned that something between `a` and `b` changed. */
export function bondChanged(a: string, b: string, news?: { to: string; type: string; data: unknown }) {
  for (const one of [a, b]) { for (const { session, floor } of arrivals(one)) { floor.showFriends(session); } }
  if (news) { for (const { session, floor } of arrivals(news.to)) { floor.sendTo(session, news.type, news.data); } }
  for (const listener of listeners) { listener(a, b); }
}

/** `player` came onto a floor. Returns whether they were offline before. */
export function arrive(player: string, here: Present): boolean {
  const list = present.get(player) ?? [];
  const before = list.length === 0 && Date.now() - (gone.get(player) ?? 0) > AWAY_MS;
  list.push(here);
  present.set(player, list);
  return before;
}

export function leave(player: string, session: string) {
  const list = (present.get(player) ?? []).filter((one) => one.session !== session);
  if (list.length) { present.set(player, list); return; }
  present.delete(player);
  fellows.delete(player);
  known.delete(player);
  const now = Date.now();
  if (gone.size > 5000) { for (const [id, at] of gone) { if (now - at > AWAY_MS) { gone.delete(id); } } }
  gone.set(player, now);
}

export const travelTo = (player: string, other: string) => { if (other) { travels.set(player, { other, until: Date.now() + 90_000 }); } else { travels.delete(player); } };
/** The friend `player` came over to play with, if they're on that floor. */
export function arrivedFor(player: string, floor: PresentFloor): string | null {
  const trip = travels.get(player);
  if (!trip) { return null; }
  if (trip.until < Date.now()) { travels.delete(player); return null; }
  const there = arrivals(trip.other).find((one) => one.floor === floor);
  if (!there) { return null; }
  travels.delete(player);
  return there.session;
}
