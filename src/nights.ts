import { randomInt } from "node:crypto";
import { updateProfile, updateProfiles } from "./profiles.js";
import { finishStep, isPlanet, type Profile } from "./shared/collection.js";
import { lookOf } from "./shared/grading.js";
import { BOARD, LENT, LEVELS, canBring, createRun, isRun, payNight, planetOfDay, scoreOf, type Board, type NightReward, type Run, type Won } from "./shared/night.js";
import { atomically, db, type Db, type Saving } from "./storage.js";
import type { PlanetId } from "./shared/cards.js";
import type { Prisma } from "./generated/prisma/client.js";

/*
 * The runs of The Long Night. Each player has one, and one more for the daily run. A run is only ever open in one room: opening it and
 * every save make `step` go up, and who saves with an old step is told that it goes on elsewhere. That's also why no fight is ever paid
 * twice: its coins and the run after it are saved together, or not at all.
 */

/** Someone opened the run in another window. */
export class GoesOnElsewhere extends Error {}

/** The date in UTC, by which daily runs and the first boss of a day go. */
export const today = () => new Date().toISOString().slice(0, 10);
/** Scores are kept for this many days. */
const KEEP_SCORES = 30;

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
const json = (run: Run) => run as unknown as Prisma.InputJsonObject;

/** A run that isn't over, or null. */
export async function loadNight(player: string, day: string, from: Db = db): Promise<Run | null> {
  const run = (await from.night.findUnique({ where: { player_day: { player, day } } }))?.run as unknown;
  return isRun(run) && !run.over ? run : null;
}

/** The seed of a day, the same for everyone. */
async function seedOf(day: string, to: Db): Promise<number> {
  await to.nightDay.createMany({ data: [{ day, seed: randomInt(2 ** 31 - 1) }], skipDuplicates: true });
  return (await to.nightDay.findUnique({ where: { day } })).seed;
}
export const planetToday = async () => planetOfDay(await seedOf(today(), db));

/** What someone wants to begin a run with. */
export interface Start { planet?: unknown; /** A card of theirs, and which copy. */ card?: unknown; copy?: unknown; level?: unknown; daily?: unknown; }

/** The card they bring along: one of theirs, or a borrowed one. */
function ownCard(profile: Profile, planet: PlanetId, { card, copy }: Start): { card: string; look: string } | string {
  if (card === LENT[planet] && !profile.copies[card]?.length) { return { card, look: "" }; }
  if (!canBring(card, planet)) { return "That card can't come along to this planet"; }
  const own = profile.copies[card]?.find(({ id }) => id === copy);
  return own ? { card, look: lookOf(own) } : "You don't have that card anymore";
}

/** Begins a run and returns its day, or why not in `reason`. Nothing of it is in the profile. */
export function startNight(player: string, data: Start): Promise<{ day?: string; reason?: string }> {
  return updateProfile(player, async (profile, saving) => {
    const day = data.daily === true ? today() : "";
    if (await loadNight(player, day, saving.db)) { return { reason: "You're on a run already" }; }
    let run: Run;
    if (day) {
      const seed = await seedOf(day, saving.db);
      run = createRun({ seed, day, crew: [{ planet: planetOfDay(seed) }] });
      // what's left of earlier days can't be played on
      await saving.db.night.deleteMany({ where: { player, day: { notIn: ["", day] } } });
    } else {
      const { planet, level = 0 } = data;
      if (!isPlanet(planet)) { return { reason: "Pick a planet" }; }
      if (!Number.isInteger(level) || (level as number) < 0 || (level as number) > Math.min(LEVELS, profile.night.level)) { return { reason: "That level isn't open yet" }; }
      const own = ownCard(profile, planet, data);
      if (typeof own === "string") { return { reason: own }; }
      run = createRun({ seed: randomInt(2 ** 31 - 1), level: level as number, crew: [{ planet, own }] });
    }
    finishStep(profile, "night");
    const what = { run: json(run), used: new Date() };
    await saving.db.night.upsert({ where: { player_day: { player, day } }, create: { player, day, ...what }, update: { ...what, step: { increment: 1 } } });
    return { day };
  });
}

/** Takes a run to the room that asks. Any other room that had it can't save it anymore. */
export function openNight(player: string, day: string): Promise<{ run: Run; step: number } | null> {
  return atomically([player], async ({ db: to }) => {
    const run = await loadNight(player, day, to);
    if (!run) { return null; }
    const { step } = await to.night.update({ where: { player_day: { player, day } }, data: { step: { increment: 1 }, used: new Date() } });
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
 * Saves a run under the first of its players, together with the fights that weren't paid yet, which all of them get.
 * Returns what each player got for each fight.
 */
export async function saveNight(players: string[], name: string, run: Run, step: number, won: Won[]): Promise<NightReward[][]> {
  const [player] = players, { day } = run;
  const save = async (saving: Saving) => {
    const { count } = await saving.db.night.updateMany({ where: { player, day, step }, data: { run: json(run), step: step + 1, used: new Date() } });
    if (!count) { throw new GoesOnElsewhere(); }
    if (run.over && day) { await postScore(saving, player, name, run); }
  };
  if (!won.length) { await atomically([player], save); return []; }
  return updateProfiles(players, async (profiles, saving) => {
    await save(saving);
    return profiles.map((profile) => won.map((fight) => payNight(profile, run, fight, today())));
  });
}

/** Ends a run where it is. What it earned was paid already. */
export function giveUp(player: string, day: string, name: string): Promise<boolean> {
  return atomically([player], async (saving) => {
    const run = await loadNight(player, day, saving.db);
    if (!run) { return false; }
    run.over = "lost";
    await saving.db.night.update({ where: { player_day: { player, day } }, data: { run: json(run), step: { increment: 1 } } });
    if (day) { await postScore(saving, player, name, run); }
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
