import { CARDS, CENTURIES, type Century } from "./cards.js";
import { isLent, type Profile } from "./collection.js";
import { PRIZED } from "./grading.js";
import { LANTERN_IDS } from "./lanterns.js";
import { BOOK_SIZE, metOf } from "./nightBook.js";
import { REGULAR_IDS } from "./regulars.js";

type Counted = Pick<Profile, "starter" | "cards" | "copies" | "coins" | "packs" | "stats" | "night" | "orders" | "milestones"> & Partial<Pick<Profile, "regulars">>;

/** One lasting goal. Its id is saved, so never rename or remove one. */
export interface Milestone {
  id: string;
  goal: number;
  coins: number;
  packs: number;
  /** What who claimed it may be called on their player card, or "". */
  title: string;
}
/** Milestones that count the same thing, one after the other. */
export interface Track {
  id: string;
  name: string;
  /** The century of a binder page, or null. */
  century: Century | null;
  what: string;
  count(profile: Counted): number;
  /** The most there is to count, or null if it goes on forever. */
  most: number | null;
  steps: Milestone[];
}

/** The shares of a century's cards, and what they bring. */
export const PAGE_SHARE = [{ share: 0.25, coins: 30, packs: 0 }, { share: 0.5, coins: 50, packs: 0 }, { share: 1, coins: 0, packs: 1 }];
const PAGE_TITLES: Record<number, string> = { 1: "Mug Keeper", 2: "Ring Gazer", 3: "Crystal Polisher", 4: "Bell Ringer", 5: "Stargazer", 6: "Wizard's Friend", 7: "Moon Blade", 8: "Star Sheriff", 9: "Vault Keeper" };

/** A binder page: a century's commons, uncommons and rares, without the energy cards the café lends. */
function page({ id: century, name }: { id: Century; name: string }): Track {
  const cards = Object.values(CARDS).filter((card) => card.century === century && card.rarity !== "super" && !isLent(card)).map((card) => card.id);
  return {
    id: `page-${century}`, name, century, what: "cards",
    count: (profile) => cards.reduce((sum, id) => sum + ((profile.cards[id] ?? 0) > 0 ? 1 : 0), 0),
    most: cards.length,
    steps: PAGE_SHARE.map(({ share, coins, packs }) => ({
      id: `page-${century}-${share * 100}`, goal: Math.ceil(cards.length * share), coins, packs,
      title: share === 1 ? PAGE_TITLES[century] ?? `${name} binder` : "",
    })),
  };
}

/** A tier: [goal, coins, packs, title]. */
type Tier = [number, number, number, string];
const track = (id: string, name: string, what: string, count: Track["count"], tiers: Tier[], most: number | null = null): Track => ({
  id, name, century: null, what, count, most,
  steps: tiers.map(([goal, coins, packs, title], i) => ({ id: `${id}-${i + 1}`, goal, coins, packs, title })),
});

/** The round numbers below and above a count, for those that go on after their last milestone: 100, 150, 200, 250, 300, 400, 500, 750, 1000 and so on. */
export function marksAround(count: number): { from: number; to: number } {
  let from = 0;
  for (let ten = 1; ; ten *= 10) {
    for (const to of [1, 1.5, 2, 2.5, 3, 4, 5, 7.5].map((each) => each * ten).filter(Number.isInteger)) {
      if (to > count) { return { from, to }; }
      from = to;
    }
  }
}

/** Where `stats.highGrades` starts for profiles from before it was counted: with the cards they have, and never below what they claimed. */
export const highGradesBefore = ({ copies, milestones }: Pick<Profile, "copies" | "milestones">) => Math.max(
  Object.values(copies).reduce((sum, own) => sum + own.filter(({ graded, grade }) => graded && grade >= PRIZED).length, 0),
  ...milestones.claimed.map((id) => MILESTONES.get(id)).map((step) => (step?.track.id === "grades" ? step.goal : 0)),
);

export const TRACKS: Track[] = [
  ...CENTURIES.map(page),
  track("matches", "At the table", "matches played", ({ stats }) => stats.matches, [[10, 30, 0, "Table Regular"], [50, 0, 1, "Moon Chaser"], [200, 0, 2, "Keeper of Moons"]]),
  track("regulars", "Café regulars", "regulars beaten", ({ regulars = [] }) => REGULAR_IDS.filter((id) => regulars.includes(id)).length, [[2, 40, 0, "Familiar Face"], [5, 0, 1, "Table Challenger"], [8, 0, 2, "House Champion"]], REGULAR_IDS.length),
  track("boosters", "Fresh foil", "boosters opened", ({ stats }) => stats.boosters, [[10, 30, 0, "Foil Fan"], [50, 0, 1, "Pack Whisperer"], [150, 0, 2, "Rip Artist"]]),
  track("grades", "Under the loupe", `cards graded ${PRIZED} or more`, ({ stats }) => stats.highGrades, [[1, 30, 0, "Sharp Eye"], [10, 0, 1, "Owl's Apprentice"], [30, 0, 1, "Mint Connoisseur"]]),
  track("orders", "Order tickets", "orders finished", ({ orders }) => orders.total, [[10, 30, 0, "Barista's Helper"], [50, 0, 1, "Morning Shift"], [150, 0, 1, "Head Barista"]]),
  track("night", "Into the night", "Long Night runs won", ({ night }) => night.wins, [[1, 30, 0, "Night Lantern"], [5, 0, 1, "Lantern Bearer"], [20, 0, 1, "Dawn Chaser"]]),
  track("pairs", "Side by side", "runs won for two", ({ stats }) => stats.nightPairs, [[1, 30, 0, "Night Partner"], [5, 0, 1, "Twin Lanterns"], [15, 0, 1, "Two Against the Dark"]]),
  // other ways to play the same night are worth it by themselves
  track("book", "The Night book", "things met in The Long Night", ({ night }) => metOf(night), [[Math.ceil(BOOK_SIZE / 4), 0, 0, "Night Reader"], [Math.ceil(BOOK_SIZE / 2), 0, 0, "Star Scribe"], [BOOK_SIZE, 0, 0, "Author of the Night"]], BOOK_SIZE),
  track("lanterns", "Six lanterns", "lanterns that saw the morning", ({ night }) => Object.keys(night.dawns).length, [[2, 0, 0, "Lamplighter"], [4, 0, 0, "Flame Keeper"], [6, 0, 0, "Six Dawns"]], LANTERN_IDS.length),
  // these are easy to repeat, so they only bring titles
  track("trades", "Trades", "trades completed", ({ stats }) => stats.trades, [[1, 0, 0, "Good Neighbor"], [10, 0, 0, "Friendly Trader"], [30, 0, 0, "Market Maker"]]),
  track("coffees", "Coffee breaks", "coffees brewed", ({ stats }) => stats.coffees, [[5, 0, 0, "Coffee Sipper"], [25, 0, 0, "Espresso Regular"], [100, 0, 0, "Mostly Coffee"]]),
];

export const MILESTONES = new Map(TRACKS.flatMap((one) => one.steps.map((step) => [step.id, { ...step, track: one }] as const)));

export const hasClaimed = (profile: Pick<Profile, "milestones">, id: string) => profile.milestones?.claimed.includes(id) ?? false;
export const isReady = (profile: Counted, id: string) => {
  const step = MILESTONES.get(id);
  return !!step && profile.starter && !hasClaimed(profile, id) && step.track.count(profile) >= step.goal;
};
export const readyCount = (profile: Counted) => {
  if (!profile.starter) { return 0; }
  let ready = 0;
  for (const one of TRACKS) {
    const have = one.count(profile);
    for (const step of one.steps) { if (have >= step.goal && !hasClaimed(profile, step.id)) { ready++; } }
  }
  return ready;
};

/** Pays for a milestone, once. Returns why not. */
export function claimMilestone(profile: Counted, id: unknown): string | void {
  const step = typeof id === "string" ? MILESTONES.get(id) : undefined;
  if (!step) { return "There's no such milestone"; }
  if (!profile.starter) { return "Take your free starter deck first"; }
  if (hasClaimed(profile, step.id)) { return "You claimed that already"; }
  if (step.track.count(profile) < step.goal) { return "You haven't reached that yet"; }
  profile.milestones.claimed.push(step.id);
  profile.coins += step.coins;
  profile.packs += step.packs;
}

/** Wears the title of a claimed milestone, or with "" the automatic one. Returns why not. */
export function wearTitle(profile: Counted, id: unknown): string | void {
  if (id === "") { profile.milestones.title = ""; return; }
  const step = typeof id === "string" ? MILESTONES.get(id) : undefined;
  if (!step?.title || !hasClaimed(profile, step.id)) { return "You haven't earned that title yet"; }
  profile.milestones.title = step.id;
}

/** The title they chose, or "" for the automatic one. */
export const wornTitle = (profile: Pick<Profile, "milestones">) => {
  const id = profile.milestones?.title ?? "";
  return hasClaimed(profile, id) ? MILESTONES.get(id)?.title ?? "" : "";
};

export const rewardText = ({ coins, packs }: Milestone) => coins ? `${coins} coins` : packs === 1 ? "A free booster" : packs ? `${packs} free boosters` : "A title";
