import { CARDS, PLANET_IDS, type Card, type PlanetId, type Rarity } from "./cards.js";
import { isCard, isEnergy, type Profile } from "./collection.js";
import { MILESTONES, wornTitle } from "./milestones.js";
import { TOP_GRADE, lookOf, type Copy } from "./grading.js";

/** The five collection buckets shown in the player card's color bar. */
export type PlanetGroup = PlanetId | "cafe";
export const PLANET_GROUPS: readonly PlanetGroup[] = [...PLANET_IDS, "cafe"];

/** Public, positives-only snapshot shown when clicking any guest (or yourself) on a floor. Never holds secrets, coins, or decks. */
export interface PlayerCard {
  /** Session ID on the current floor. */
  guest: string;
  name: string;
  /** Packed avatar look (`packLook`). */
  look: string;
  /** Automatic cozy café title derived from what they love doing. */
  title: string;
  /** How many milestones they claimed. */
  milestones: number;
  collection: {
    found: number;
    total: number;
    byPlanet: Record<PlanetGroup, { found: number; total: number }>;
    superRares: number;
    tens: number;
  };
  matches: number;
  trades: number;
  coffees: number;
  /** Boosters opened. */
  boosters: number;
  night: {
    /** Highest level beaten (0..10), or -1 if no Long Night run won yet. */
    highest: number;
    /** Distinct non-daily levels beaten (0..11). */
    beaten: number;
    /** Total Long Night runs won (solo, daily, or co-op). */
    wins: number;
    /** Co-op ("For two") runs won together. */
    pairs: number;
  };
  /** Auto-picked rarest / highest-graded copy owned, or null before any cards. */
  showcase: { card: string; look: string } | null;
  /** Most recently used Open room (never Closed), for a one-click visit. */
  openHome: { id: string; name: string } | null;
}

const RARITY_RANK: Record<Rarity, number> = { common: 0, uncommon: 1, rare: 2, super: 3 };

function prestigeOf(card: Card, copy: Copy): number {
  const gem = copy.graded && copy.grade === TOP_GRADE ? 1000 : 0;
  const rarity = RARITY_RANK[card.rarity] * 180;
  const condition = copy.graded ? 40 + copy.grade * 10 : copy.grade;
  const kind = isEnergy(card) ? 0 : 5;
  const alt = card.altOf ? 3 : 0;
  return gem + rarity + condition + kind + alt;
}

/** Picks a player's most prized owned copy deterministically (Grade 10 slabs first, then rarest and best-kept). */
export function pickShowcase(profile: Pick<Profile, "copies">): { card: string; look: string } | null {
  let best: { card: string; copy: Copy; score: number } | null = null;
  for (const [id, copies] of Object.entries(profile.copies)) {
    if (!isCard(id) || !copies?.length) { continue; }
    const card = CARDS[id];
    for (const copy of copies) {
      const score = prestigeOf(card, copy);
      if (!best || score > best.score || (score === best.score && (id < best.card || (id === best.card && copy.id < best.copy.id)))) {
        best = { card: id, copy, score };
      }
    }
  }
  return best ? { card: best.card, look: lookOf(best.copy) } : null;
}

/** A warm, non-competitive epithet based on what this player enjoys in the café. */
export function titleOf(data: Pick<PlayerCard, "collection" | "matches" | "trades" | "coffees" | "night"> & { starter: boolean; rooms: number }): string {
  if (data.collection.total > 0 && data.collection.found >= data.collection.total) { return "Complete Binder"; }
  if (data.night.highest >= 7) { return "Dawn Bringer"; }
  if (data.night.pairs >= 1) { return "Night Partner"; }
  if (data.night.wins >= 1) { return "Night Lantern"; }
  if (data.collection.found >= Math.ceil(data.collection.total * 0.55)) { return "Star Collector"; }
  if (data.trades >= 5) { return "Friendly Trader"; }
  if (data.coffees >= 10) { return "Espresso Regular"; }
  if (data.matches >= 10) { return "Table Regular"; }
  if (data.rooms >= 1) { return "Room Host"; }
  if (data.starter) { return "Café Guest"; }
  return "First Visit";
}

/** Summarizes a profile into the public `PlayerCard` sent to clients. */
export function summarizePlayerCard(
  profile: Profile,
  meta: { guest: string; name: string; look: string; openHome?: { id: string; name: string } | null; rooms?: number },
): PlayerCard {
  const byPlanet = Object.fromEntries(PLANET_GROUPS.map((group) => [group, { found: 0, total: 0 }])) as Record<PlanetGroup, { found: number; total: number }>;
  let found = 0, total = 0, superRares = 0, tens = 0;
  for (const card of Object.values(CARDS)) {
    const group: PlanetGroup = card.planet ?? "cafe";
    byPlanet[group].total++;
    total++;
    if ((profile.cards[card.id] ?? 0) > 0) {
      byPlanet[group].found++;
      found++;
      if (card.rarity === "super") { superRares++; }
    }
    const copies = profile.copies[card.id];
    if (copies) {
      for (const copy of copies) {
        if (copy.graded && copy.grade === TOP_GRADE) { tens++; }
      }
    }
  }
  const beaten = profile.night?.beaten ?? [];
  const stats = profile.stats ?? { matches: 0, trades: 0, coffees: 0, nightPairs: 0, boosters: 0 };
  const night = {
    highest: beaten.length ? Math.max(...beaten) : -1,
    beaten: beaten.length,
    wins: profile.night?.wins ?? 0,
    pairs: stats.nightPairs,
  };
  const collection = { found, total, byPlanet, superRares, tens };
  const rooms = meta.rooms ?? (meta.openHome ? 1 : 0);
  const title = wornTitle(profile) || titleOf({ collection, matches: stats.matches, trades: stats.trades, coffees: stats.coffees, night, starter: profile.starter, rooms });
  return {
    guest: meta.guest,
    name: meta.name,
    look: meta.look,
    title,
    milestones: (profile.milestones?.claimed ?? []).filter((id) => MILESTONES.has(id)).length,
    collection,
    matches: stats.matches,
    trades: stats.trades,
    coffees: stats.coffees,
    boosters: stats.boosters,
    night,
    showcase: pickShowcase(profile),
    openHome: meta.openHome ?? null,
  };
}
