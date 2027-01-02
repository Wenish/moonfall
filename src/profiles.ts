import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { NAME_LENGTH, PASSWORD_LENGTH, addCopy, fitEnergy, freeFor, freshMilestones, freshProfile, freshStats, isCard, takeCopy, type OwnProfile, type Profile } from "./shared/collection.js";
import { lampsOf } from "./shared/lanterns.js";
import { newCopy, type Copy } from "./shared/grading.js";
import { STARTERS, cleanLook, type Look } from "./shared/look.js";
import { highGradesBefore } from "./shared/milestones.js";
import { ordersOf, readOrders } from "./shared/orders.js";
import { whoIs } from "./discord.js";
import { homesOf } from "./homes.js";
import { cleanName, isReserved } from "./shared/lobby.js";
import { NICKNAME_LENGTH, cleanNickname } from "./shared/friends.js";
import { addFurniture, takeFurniture } from "./shared/furniture.js";
import { summarizePlayerCard, type PlayerCard } from "./shared/playerCard.js";
import { givable, givableFurniture, handOver, type Offered, type TradeCard } from "./shared/trading.js";
import { atomically, db, loadPlayer, savePlayer, type Db, type Saving } from "./storage.js";

/*
 * Everyone has a profile, saved under a player id that never leaves the server. The client holds a secret key:
 * a guest's is made by the browser, and an account's is handed out on login. Only hashes of keys are stored.
 * Creating an account gives the guest's own profile a name and a password, so nothing collected gets lost.
 * Signing in with Discord does the same without a password, and can be added to an account that has one.
 */
/** An account stays logged in on this many browsers, its latest. */
const MAX_SESSIONS = 10;

const digest = (key: string) => createHash("sha256").update(key).digest("hex");

/** Whose key this is. One that isn't a login is a guest's. Without a key it's a guest nobody can come back as. */
export async function playerOf(key: unknown): Promise<string> {
  const hash = digest(typeof key === "string" && key.length >= 20 && key.length <= 100 ? key : randomBytes(24).toString("hex"));
  return (await db.session.findUnique({ where: { key: hash } }))?.player ?? hash;
}

/** A copy from before there were grades. Its condition comes from whose it is, so it's the same until it's saved. */
function oldCopy(player: string, card: string, i: number): Copy {
  const hash = createHash("sha256").update(`${player}/${card}/${i}`).digest();
  let at = 0;
  return newCopy(() => hash.readUInt32LE(4 * at++) / 2 ** 32);
}

/** The look of someone who hasn't chosen one: always the same for them. */
function firstLook(player: string): Look {
  return STARTERS[createHash("sha256").update(`${player}/look`).digest().readUInt32LE(0) % STARTERS.length];
}

async function readProfile(player: string, from?: Db): Promise<Profile> {
  // everyone had one deck before there were several
  const { deck: only, energy, ...saved } = await loadPlayer<Partial<Profile> & { deck?: string[]; energy?: string[] }>(player, from) ?? {};
  const profile: Profile = { ...freshProfile(), ...saved };
  profile.stats = { ...freshStats(), ...saved.stats };
  profile.orders = readOrders(saved.orders);
  profile.milestones = { ...freshMilestones(), ...saved.milestones };
  profile.night = { ...freshProfile().night, ...saved.night };
  // from before there were lanterns
  if (saved.night && !saved.night.lanterns) { Object.assign(profile.night, lampsOf(profile.night)); }
  profile.regulars = Array.isArray(saved.regulars) ? [...new Set(saved.regulars)] : [];
  if (!saved.decks && only?.length) { Object.assign(profile, { decks: [{ id: 1, name: "My deck", cards: only, energy: energy ?? [] }], current: 1 }); }
  profile.look = cleanLook(saved.look, firstLook(player));
  // regulars from before there was a list of first steps know their way around
  if (saved.starter && !saved.guide) { profile.guide = { done: ["starter"], hidden: true }; }
  for (const [card, count] of Object.entries(profile.cards)) {
    const copies = profile.copies[card] ?? [];
    if (copies.length !== count) { profile.copies[card] = Array.from({ length: count }, (_, i) => copies[i] ?? oldCopy(player, card, i)); }
  }
  // from before high grades were counted
  profile.stats.highGrades = saved.stats?.highGrades ?? highGradesBefore(profile);
  // here, so that they're saved with whatever comes next, and stay the same when there are new cards
  if (profile.starter) { profile.orders = ordersOf(profile); }
  // cards can be taken out of the game
  for (const deck of profile.decks) { deck.cards = deck.cards.filter(isCard); deck.energy = deck.energy.filter(isCard); }
  for (const deck of profile.decks) { deck.energy = fitEnergy(deck.energy, deck.cards, freeFor(profile, deck.id)); }
  if (!profile.unopened?.pulls.every(({ card }) => isCard(card))) { profile.unopened = null; }
  return profile;
}

export async function loadProfile(player: string): Promise<OwnProfile> {
  const [profile, account, discord] = await Promise.all([readProfile(player), db.account.findUnique({ where: { player } }), discordName(player)]);
  return { ...profile, account: account?.name ?? null, discord };
}

/** Public stats and showcase card of a guest on a floor. Never exposes secrets, coins, decks, or closed rooms. */
export async function loadPlayerCard(player: string, meta: { guest: string; name: string; look: string }): Promise<PlayerCard> {
  const [profile, homes] = await Promise.all([readProfile(player), homesOf(player)]);
  const open = homes.find(({ access }) => access === "open");
  return summarizePlayerCard(profile, { ...meta, openHome: open ? { id: open.id, name: open.name } : null, rooms: homes.length });
}

/** What someone looks like, without the rest of their profile. */
export async function loadLook(player: string): Promise<Look> {
  return cleanLook((await loadPlayer<Partial<Profile>>(player))?.look, firstLook(player));
}

/** The Discord name of who signed in with it, which everyone in the café sees. */
export async function discordName(player: string): Promise<string | null> {
  return (await db.discord.findUnique({ where: { player } }))?.name ?? null;
}

/** The name a player is seen with everywhere: the one they picked, or their Discord name. */
export async function publicName(player: string): Promise<string | null> {
  const [saved, discord] = await Promise.all([loadPlayer<Partial<Profile>>(player), discordName(player)]);
  return cleanNickname(saved?.nickname) ?? discord;
}

/** The names and looks of people on a friends list. */
export async function knownGuests(players: string[]): Promise<Map<string, { name: string; look: Look }>> {
  if (!players.length) { return new Map(); }
  const [saved, discord] = await Promise.all([db.player.findMany({ where: { id: { in: players } } }), db.discord.findMany({ where: { player: { in: players } } })]);
  const profiles = new Map(saved.map(({ id, data }) => [id, (data ?? {}) as Partial<Profile>])), discords = new Map(discord.map(({ player, name }) => [player, name]));
  return new Map(players.map((player) => {
    const one = profiles.get(player) ?? {};
    return [player, { name: cleanNickname(one.nickname) ?? discords.get(player) ?? (one.knownAs || "A café guest"), look: cleanLook(one.look, firstLook(player)) }];
  }));
}

/** Picks the name others see, or with "" goes back to the usual one. Returns why not. */
export function setNickname(profile: Profile, value: unknown): string | void {
  if (value === "") { profile.nickname = ""; return; }
  const name = cleanNickname(value);
  if (!name) { return `A name has ${NICKNAME_LENGTH.min} to ${NICKNAME_LENGTH.max} letters or digits`; }
  if (isReserved(name)) { return "That name belongs to the café"; }
  profile.nickname = name;
}

/**
 * Changes a profile and saves it, all at once. Returns what `change` does. When that throws nothing is saved, and
 * neither is what it did to the cashier's stock with `saving`.
 */
export function updateProfile<T>(player: string, change: (profile: Profile, saving: Saving) => T | Promise<T>): Promise<T> {
  return updateProfiles([player], ([profile], saving) => change(profile, saving));
}

/** The same with several different players, all in one change. */
export function updateProfiles<T>(players: string[], change: (profiles: Profile[], saving: Saving) => T | Promise<T>): Promise<T> {
  return atomically(players, async (saving) => {
    const profiles: Profile[] = [];
    for (const player of players) { profiles.push(await readProfile(player, saving.db)); }
    const result = await change(profiles, saving);
    for (const [i, player] of players.entries()) { await savePlayer(player, profiles[i], saving.db); }
    return result;
  });
}

/** One side of a trade: who, and which copies and furniture they give away. */
export interface Trader { player: string; gives: Offered[]; furniture?: string[]; }

/**
 * Swaps cards and furniture between two players, and returns the copies each of them got. Both profiles are read again, checked
 * and saved in one transaction, so everything has exactly one owner whenever the server stops. Returns null, with nothing changed,
 * when one of them can't give all of it anymore.
 */
export async function swapGoods(traders: [Trader, Trader]): Promise<[TradeCard[], TradeCard[]] | null> {
  const [a, b] = traders;
  if (a.player === b.player) { return null; } // one profile saved twice would lose a side
  return atomically([a.player, b.player], async (saving) => {
    const profiles = [await readProfile(a.player, saving.db), await readProfile(b.player, saving.db)];
    if (traders.some(({ gives }, i) => givable(profiles[i], gives).length !== gives.length)) { return null; }
    if (traders.some(({ furniture = [] }, i) => givableFurniture(profiles[i], furniture).length !== furniture.length)) { return null; }
    const taken = traders.map(({ gives }, i) => gives.map(({ card, id }) => ({ card, copy: takeCopy(profiles[i], card, id) })));
    const got = profiles.map((profile, i) => taken[1 - i].map(({ card, copy }) => {
      const own = handOver(copy, profile.copies[card], Math.random);
      addCopy(profile, card, own);
      return { card, copy: own };
    }));
    for (const [i, { furniture = [] }] of traders.entries()) { for (const kind of furniture) { takeFurniture(profiles[i].furniture, kind); addFurniture(profiles[1 - i].furniture, kind); } }
    profiles[0].stats.trades++;
    profiles[1].stats.trades++;
    for (const [i, { player }] of traders.entries()) { await savePlayer(player, profiles[i], saving.db); }
    return [got[0], got[1]];
  });
}

// ---------------------------------------------------------------- accounts

/** Something to tell the player. */
export class AccountError extends Error {}

/** 16 MB and a fraction of a second each, so they're done one at a time. */
let hashing: Promise<unknown> = Promise.resolve();
let queued = 0;
function hashPassword(password: string, salt: Buffer): Promise<Buffer> {
  if (queued >= 20) { throw new AccountError("Too many people at the door. Try again in a moment"); }
  queued++;
  const job = hashing.then(() => new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, 32, { N: 2 ** 14, r: 8, p: 5, maxmem: 2 ** 26 }, (e, hash) => { if (e) { reject(e); } else { resolve(hash); } });
  })).finally(() => { queued--; });
  hashing = job.catch(() => {});
  return job;
}

/** Wrong passwords per account name, and until when it takes no more. */
const failures = new Map<string, { count: number; until: number }>();
const MAX_FAILURES = 5, LOCK_MS = 60_000;

const nameKey = (name: string) => name.normalize("NFKC").toLowerCase();

function read(name: unknown, password: unknown): { name: string; password: string } {
  if (typeof name !== "string" || !/^[\p{L}\p{N}_-]+$/u.test(name.trim()) || name.trim().length < NAME_LENGTH.min || name.trim().length > NAME_LENGTH.max) {
    throw new AccountError(`A name has ${NAME_LENGTH.min} to ${NAME_LENGTH.max} letters or digits`);
  }
  if (typeof password !== "string" || password.length < PASSWORD_LENGTH.min || password.length > PASSWORD_LENGTH.max) {
    throw new AccountError(`A password has at least ${PASSWORD_LENGTH.min} characters`);
  }
  return { name: name.trim(), password };
}

/** Logs in this browser: the key it has to keep. */
async function startSession(player: string): Promise<string> {
  const key = randomBytes(32).toString("hex");
  await atomically([player], async ({ db: { session } }) => {
    await session.create({ data: { key: digest(key), player } });
    const old = await session.findMany({ where: { player }, orderBy: { number: "desc" }, skip: MAX_SESSIONS, select: { key: true } });
    if (old.length) { await session.deleteMany({ where: { key: { in: old.map((one) => one.key) } } }); }
  });
  return key;
}

/** What Prisma says when something that has to be unique is there already. */
const TAKEN = "P2002";

/** Turns a guest into an account, with everything they have. Returns their new key. */
export async function register(player: string, data: { name?: unknown; password?: unknown }): Promise<string> {
  const { name, password } = read(data.name, data.password);
  if (await db.account.findUnique({ where: { player } })) { throw new AccountError("You're logged in already"); }
  if (await db.account.findUnique({ where: { key: nameKey(name) } })) { throw new AccountError("That name is taken"); }
  const salt = randomBytes(16);
  const hash = await hashPassword(password, salt);
  try {
    await db.account.create({ data: { key: nameKey(name), name, player, salt: salt.toString("hex"), hash: hash.toString("hex") } });
  } catch (e) {
    if ((e as { code?: string }).code !== TAKEN) { throw e; }
    throw new AccountError("That name was just taken"); // someone was faster
  }
  return startSession(player);
}

export async function login(data: { name?: unknown; password?: unknown }): Promise<{ player: string; key: string }> {
  const { name, password } = read(data.name, data.password);
  const id = nameKey(name);
  const failed = failures.get(id);
  if (failed && failed.count >= MAX_FAILURES) {
    if (Date.now() < failed.until) { throw new AccountError("Too many wrong passwords. Wait a minute"); }
    failures.delete(id);
  }
  // counted before the slow part, so many at once don't get around it
  if (failures.size > 5000) { failures.clear(); }
  failures.set(id, { count: (failures.get(id)?.count ?? 0) + 1, until: Date.now() + LOCK_MS });
  const account = await db.account.findUnique({ where: { key: id } });
  // a name that doesn't exist takes just as long
  const hash = await hashPassword(password, Buffer.from(account?.salt ?? "00", "hex"));
  if (!account || !timingSafeEqual(hash, Buffer.from(account.hash, "hex"))) {
    throw new AccountError("That name and password don't match");
  }
  failures.delete(id);
  return { player: account.player, key: await startSession(account.player) };
}

/**
 * Signs in whoever Discord gave the code to. The first time, what `player` has becomes theirs. `key` is the login this
 * browser has, kept when it's theirs. `claimed` says that a guest became this account.
 */
export async function signInWithDiscord(player: string, data: { code?: unknown; web?: unknown; key?: unknown }): Promise<{ player: string; key: string; claimed: boolean }> {
  const who = await whoIs(data.code, data.web === true);
  if (!who) { throw new AccountError("Discord sign-in didn't work. Try again"); }
  const name = cleanName(who.name);
  // two browsers can sign in for the first time at once, so their Discord account waits in line like a player
  const { owner, claimed } = await atomically([player, `discord ${who.id}`], async (saving) => {
    const known = await saving.db.discord.findUnique({ where: { id: who.id } });
    const linked = await saving.db.discord.findUnique({ where: { player } });
    const account = await saving.db.account.findUnique({ where: { player } });
    if (known) {
      if (known.player !== player && account && !linked) { throw new AccountError("That Discord account has its own collection here. Log out first to use it"); }
      await saving.db.discord.update({ where: { id: who.id }, data: { name } });
      return { owner: known.player, claimed: false };
    }
    // someone else's Discord account on this browser starts from nothing
    const fresh = linked ? randomBytes(32).toString("hex") : player;
    await saving.db.discord.create({ data: { id: who.id, player: fresh, name } });
    return { owner: fresh, claimed: !linked && !account };
  });
  const { key } = data;
  const kept = typeof key === "string" && (await db.session.findUnique({ where: { key: digest(key) } }))?.player === owner;
  return { player: owner, key: kept ? key as string : await startSession(owner), claimed };
}

export async function logout(key: unknown) {
  if (typeof key === "string") { await db.session.deleteMany({ where: { key: digest(key) } }); }
}
