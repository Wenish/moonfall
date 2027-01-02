import { randomInt, randomUUID } from "node:crypto";
import { loadProfile, updateProfile, updateProfiles } from "./profiles.js";
import { finishStep, isPlanet, type Profile } from "./shared/collection.js";
import { lookOf } from "./shared/grading.js";
import { CAFE, hasLantern } from "./shared/lanterns.js";
import { fillOrders, type OrdersNews, type Tally } from "./shared/orders.js";
import { BOARD, LENT, LEVELS, PAIR, canBring, createRun, isRun, keepRun, lanternOfDay, leaveRun, payNight, planetOfDay, scoreOf, slotOf, type Board, type NightReward, type Run, type Won } from "./shared/night.js";
import { atomically, db, type Db, type Saving } from "./storage.js";
import type { PlanetId } from "./shared/cards.js";
import type { Prisma } from "./generated/prisma/client.js";

/*
 * The runs of The Long Night. Each player has one, and one more for the daily run. A run is only ever open in one room: opening it and
 * every save make `step` go up, and who saves with an old step is told that it goes on elsewhere. That's also why no fight is ever paid
 * twice: its coins and the run after it are saved together, or not at all.
 *
 * Of a run for two each of them has a copy, which are saved together. Opened from the airlock with the same partner it goes on together,
 * or alone if either chooses so. The `day` is `PAIR` there.
 */

/** Someone opened the run in another window: `player` did. */
export class GoesOnElsewhere extends Error {
  constructor(readonly player: string) { super(); }
}
/** Who's on a run, and the step of their copy, which goes up as it's saved. */
export interface Saver { player: string; step: number; }
/** A saved run for two that both travellers still share and can continue together. */
export interface Together { pairId: string; mates: [string, string]; partner: string; partnerName: string; }

/** The date in UTC, by which daily runs and the first boss of a day go. */
export const today = () => new Date().toISOString().slice(0, 10);
/** Scores are kept for this many days. */
const KEEP_SCORES = 30;

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
const json = (run: Run) => run as unknown as Prisma.InputJsonObject;

/** A run that isn't over, as saved, without dropping a partner. */
async function readNight(player: string, day: string, from: Db = db): Promise<Run | null> {
  const run = (await from.night.findUnique({ where: { player_day: { player, day } } }))?.run as unknown;
  return isRun(run) && !run.over ? run : null;
}

/** A run that isn't over, or null. A run for two becomes one for `player` alone. */
export async function loadNight(player: string, day: string, from: Db = db): Promise<Run | null> {
  const run = await readNight(player, day, from);
  if (!run) { return null; }
  if (run.crew.length > 1) { leaveRun(run, 1 - (run.self ?? 0)); }
  return run;
}

/** The run for two waiting for `player`, and whether their partner still holds the same one to go on together. */
export async function loadPair(player: string, from: Db = db): Promise<{ run: Run; together: Together | null } | null> {
  const run = await readNight(player, PAIR, from);
  if (!run) { return null; }
  const self = run.self === 1 ? 1 : 0;
  if (run.crew.length === 2 && run.pairId && run.mates?.length === 2 && run.mates[self] === player) {
    const otherIdx = 1 - self, partner = run.mates[otherIdx];
    const theirs = partner !== player ? await readNight(partner, PAIR, from) : null;
    if (theirs && theirs.crew.length === 2 && theirs.pairId === run.pairId && theirs.mates?.[0] === run.mates[0] && theirs.mates?.[1] === run.mates[1]) {
      return { run, together: { pairId: run.pairId, mates: [run.mates[0], run.mates[1]], partner, partnerName: run.mateNames?.[otherIdx] || "your partner" } };
    }
  }
  if (run.crew.length > 1) { leaveRun(run, 1 - self); }
  return { run, together: null };
}

/** The seed of a day, the same for everyone. */
async function seedOf(day: string, to: Db): Promise<number> {
  await to.nightDay.createMany({ data: [{ day, seed: randomInt(2 ** 31 - 1) }], skipDuplicates: true });
  return (await to.nightDay.findUnique({ where: { day } })).seed;
}
/** What today's daily run begins with. */
export async function dailyStart(): Promise<{ planet: PlanetId; lantern: string }> {
  const seed = await seedOf(today(), db);
  return { planet: planetOfDay(seed), lantern: lanternOfDay(seed) };
}

/** What someone wants to begin a run with. */
export interface Start { planet?: unknown; /** A card of theirs, and which copy. */ card?: unknown; copy?: unknown; level?: unknown; /** One of `LANTERNS` that they opened. */ lantern?: unknown; daily?: unknown; }

/** The card they bring along: one of theirs, or a borrowed one. */
function ownCard(profile: Profile, planet: PlanetId, { card, copy }: Start): { card: string; look: string } | string {
  if (card === LENT[planet] && !profile.copies[card]?.length) { return { card, look: "" }; }
  if (!canBring(card, planet)) { return "That card can't come along to this planet"; }
  const own = profile.copies[card]?.find(({ id }) => id === copy);
  return own ? { card, look: lookOf(own) } : "You don't have that card anymore";
}

/** What someone sets out with. */
interface Things { planet: PlanetId; own: { card: string; look: string }; lantern: string; }
/** Why someone can't go to this planet with this card and lantern, or what they bring along. */
function equip(profile: Profile, data: Start): string | Things {
  if (!isPlanet(data.planet)) { return "Pick a planet"; }
  // a café page from before there were lanterns names none
  const { lantern = CAFE } = data, own = ownCard(profile, data.planet, data);
  if (typeof lantern !== "string" || !hasLantern(profile.night, lantern)) { return "You don't have that lantern yet"; }
  return typeof own === "string" ? own : { planet: data.planet, own, lantern };
}
const isOpen = (profile: Profile, level: unknown): level is number => Number.isInteger(level) && (level as number) >= 0 && (level as number) <= Math.min(LEVELS, profile.night.level);
async function write(saving: Saving, player: string, run: Run) {
  const what = { run: json(run), used: new Date() }, day = slotOf(run);
  await saving.db.night.upsert({ where: { player_day: { player, day } }, create: { player, day, ...what }, update: { ...what, step: { increment: 1 } } });
}

/** Whether someone can look for a partner with this, or why not. */
export async function mayPair(player: string, data: Start): Promise<string | null> {
  const profile = await loadProfile(player);
  if (await loadNight(player, PAIR)) { return "Your last run for two still waits for you"; }
  if (!isOpen(profile, data.level ?? 0)) { return "That level isn't open yet"; }
  const things = equip(profile, data);
  return typeof things === "string" ? things : null;
}
/** Begins a run for two, on a level that the first of them has opened. Returns whose fault it is when it can't. */
export function startPair(players: [string, string], data: [Start, Start], names: [string, string] = ["", ""]): Promise<{ savers?: Saver[]; run?: Run; reason?: string; who?: number }> {
  return updateProfiles(players, async (profiles, saving) => {
    const crew: Things[] = [], { level = 0 } = data[0];
    for (const [who, player] of players.entries()) {
      if (await loadNight(player, PAIR, saving.db)) { return { who, reason: "Your last run for two still waits for you" }; }
      const things = equip(profiles[who], data[who]);
      if (typeof things === "string") { return { who, reason: things }; }
      crew.push(things);
    }
    if (!isOpen(profiles[0], level)) { return { who: 0, reason: "That level isn't open yet" }; }
    const run: Run = { ...createRun({ seed: randomInt(2 ** 31 - 1), level, crew }), pairId: randomUUID(), mates: [...players], mateNames: [...names] }, savers: Saver[] = [];
    for (const [self, player] of players.entries()) {
      finishStep(profiles[self], "night");
      await write(saving, player, { ...run, self });
      savers.push({ player, step: (await saving.db.night.findUnique({ where: { player_day: { player, day: PAIR } } })).step });
    }
    return { run, savers };
  });
}

/** Opens a saved run for two for both of its players together, in its original `crew` order. */
export function reopenPair(players: [string, string], pairId: string, names: [string, string]): Promise<{ run: Run; savers: Saver[] } | null> {
  return atomically(players, async ({ db: to }) => {
    const runs = await Promise.all(players.map((player) => readNight(player, PAIR, to)));
    if (runs.some((run, i) => !run || run.crew.length !== 2 || run.pairId !== pairId || run.mates?.[0] !== players[0] || run.mates?.[1] !== players[1] || (run.self ?? 0) !== i)) {
      return null;
    }
    const { self: _self, ...base } = runs[0]!;
    const run: Run = { ...base, mateNames: [...names] }, savers: Saver[] = [];
    for (const [self, player] of players.entries()) {
      const { step } = await to.night.update({
        where: { player_day: { player, day: PAIR } },
        data: { run: json({ ...run, self }), step: { increment: 1 }, used: new Date() },
      });
      savers.push({ player, step });
    }
    return { run, savers };
  });
}

/** Begins a run and returns its day, or why not in `reason`. Nothing of it is in the profile. */
export function startNight(player: string, data: Start): Promise<{ day?: string; reason?: string }> {
  return updateProfile(player, async (profile, saving) => {
    const day = data.daily === true ? today() : "";
    if (await loadNight(player, day, saving.db)) { return { reason: "You're on a run already" }; }
    let run: Run;
    if (day) {
      const seed = await seedOf(day, saving.db);
      run = createRun({ seed, day, crew: [{ planet: planetOfDay(seed), lantern: lanternOfDay(seed) }] });
      // what's left of earlier days can't be played on
      await saving.db.night.deleteMany({ where: { player, day: { notIn: ["", PAIR, day] } } });
    } else {
      const { level = 0 } = data, things = equip(profile, data);
      if (typeof things === "string") { return { reason: things }; }
      if (!isOpen(profile, level)) { return { reason: "That level isn't open yet" }; }
      run = createRun({ seed: randomInt(2 ** 31 - 1), level, crew: [things] });
    }
    finishStep(profile, "night");
    await write(saving, player, run);
    return { day };
  });
}

/** Takes a run to the room that asks. Any other room that had it can't save it anymore. */
export function openNight(player: string, day: string): Promise<{ run: Run; step: number } | null> {
  return atomically([player], async ({ db: to }) => {
    const run = await loadNight(player, day, to);
    if (!run) { return null; }
    const { step } = await to.night.update({
      where: { player_day: { player, day } },
      data: { ...(day === PAIR ? { run: json(run) } : {}), step: { increment: 1 }, used: new Date() },
    });
    return { run, step };
  });
}

async function postScore({ db: to }: Saving, player: string, name: string, run: Run) {
  // only the first try of a day counts
  await to.nightScore.createMany({ data: [{ day: run.day, player, name, score: scoreOf(run), won: run.over === "won" }], skipDuplicates: true });
  await to.nightScore.deleteMany({ where: { day: { lt: daysAgo(KEEP_SCORES) } } });
  await to.nightDay.deleteMany({ where: { day: { lt: daysAgo(KEEP_SCORES) } } });
}

/**
 * Saves a run for all who are on it, in the order of its `crew`, together with the fights that weren't paid yet, which each of them gets.
 * `played` is what each of them did in those fights and in a lost one that counts for their orders, and `orders` gets what came of it.
 * Returns what each player got for each fight.
 */
export async function saveNight(savers: Saver[], name: string, run: Run, won: Won[], orders?: OrdersNews[], played: Tally[] = []): Promise<NightReward[][]> {
  const players = savers.map(({ player }) => player), day = slotOf(run);
  const save = async (saving: Saving) => {
    for (const [self, { player, step }] of savers.entries()) {
      const { count } = await saving.db.night.updateMany({ where: { player, day, step }, data: { run: json(savers.length > 1 ? { ...run, self } : run), step: step + 1, used: new Date() } });
      if (!count) { throw new GoesOnElsewhere(player); }
    }
    if (run.over && run.day) { await postScore(saving, players[0], name, run); }
  };
  const pair = !!run.pair && savers.length === 2;
  // what a run has shown and opened counts as well when it ends without another fight won
  const rewards = won.length || run.over ? await updateProfiles(players, async (profiles, saving) => {
    await save(saving);
    const day = today();
    return profiles.map((profile, i) => {
      const paid = won.map((fight) => payNight(profile, run, fight, day, pair, i));
      if (run.over) { keepRun(profile, run); }
      const news = fillOrders(profile, { ...played[i], night: won.length });
      if (orders) { orders[i] = news; }
      return paid;
    });
  }) : await atomically(players, save).then((): NightReward[][] => []);
  for (const saver of savers) { saver.step++; }
  return rewards;
}

/** Ends a run where it is. Its coins were paid already, and what it opened and has shown stays theirs. */
export function giveUp(player: string, day: string, name: string): Promise<boolean> {
  return updateProfile(player, async (profile, saving) => {
    const run = await loadNight(player, day, saving.db);
    if (!run) { return false; }
    run.over = "lost";
    keepRun(profile, run);
    await saving.db.night.update({ where: { player_day: { player, day } }, data: { run: json(run), step: { increment: 1 } } });
    if (run.day) { await postScore(saving, player, name, run); }
    return true;
  });
}

/** The best of a day, and how `player` did. Nobody's player id is on it. */
export async function boardOf(day: string, player: string): Promise<Board> {
  const [best, mine, tries] = await Promise.all([
    db.nightScore.findMany({ where: { day }, orderBy: [{ score: "desc" }, { at: "asc" }], take: BOARD, select: { name: true, score: true, won: true } }),
    db.nightScore.findUnique({ where: { day_player: { day, player } } }),
    db.nightScore.count({ where: { day } }),
  ]);
  if (!mine) { return { best, own: null, tries }; }
  const { name, score, won, at } = mine;
  const ahead = await db.nightScore.count({ where: { day, OR: [{ score: { gt: score } }, { score, at: { lt: at } }] } });
  return { best, own: { name, score, won, place: ahead + 1 }, tries };
}
