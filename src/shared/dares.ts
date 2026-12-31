import { CHARMS } from "./charms.js";
import type { Effect } from "./encounters.js";

/**
 * Dares: what makes the next fight of The Long Night harder, for something in return. Two are offered before each fight, and players take
 * one or none. What they change is counted in `goalOf`, `rulesOf` and `dealFight` in `night.ts`, and paid in `endFight`.
 * Their ids are saved in runs: never rename one.
 */
export interface Dare {
  id: string;
  /** What gets harder, for its button, see `dareText`. */
  text: string;
  reward: Effect;
  /** Points more it takes to win. */
  goal?: number;
  /** Energy cards more the enemy begins with. */
  energy?: number;
  /** Cards more the enemy begins with. */
  cards?: number;
  /** The enemy has the first turn. */
  second?: true;
  /** Rounds the dark comes earlier. */
  dark?: number;
  /** The enemy gets this rule, a charm, or with "any" one of `RULES`. */
  rule?: string;
  /** There's only a reward if the enemy scores this much at most. */
  most?: number;
  /** There's only a reward for who wins by this round. */
  round?: number;
  /** Two who travel together take turns, and enemies get further meanwhile: this is for them instead. */
  forTwo?: Pick<Dare, "most" | "round" | "dark">;
  /** Light it costs to win without keeping to `most` or `round`. */
  fine?: number;
}
/** A dare as it's offered for one fight. */
export interface Dared { id: string; /** The rule the enemy gets, for those with "any". */ rule?: string; }

const LIST: Dare[] = [
  // for stardust
  { id: "charged", text: "It begins with 2 more energy cards", energy: 2, reward: { dust: 35 } },
  { id: "awake", text: "It begins with 2 more cards", cards: 2, reward: { dust: 30 } },
  { id: "late", text: "It goes first", second: true, reward: { dust: 30 } },
  { id: "dusk", text: "The dark comes {dark} rounds earlier", dark: 4, forTwo: { dark: 3 }, reward: { dust: 35 } },
  // for the deck, or a charm
  { id: "long", text: "It takes 2 more points to win", goal: 2, reward: { cards: "rare" } },
  { id: "strong", text: "Its monsters have +1 Power", rule: "foe-strong", reward: { charm: "uncommon", of: 2 } },
  { id: "ruled", text: "It also has {rule}", rule: "any", reward: { charm: "common", of: 2 } },
  { id: "steady", text: "Give up {most} points at most, or lose 3 more Light", most: 3, forTwo: { most: 5 }, fine: 3, reward: { deck: "polish" } },
  { id: "swift", text: "Win by round {round}, or lose 3 more Light", round: 6, forTwo: { round: 8 }, fine: 3, reward: { deck: "copy" } },
];
export const DARES: Record<string, Dare> = Object.fromEntries(LIST.map((dare) => [dare.id, dare]));
/** The dares of one fight are one for stardust and one for something else. */
export const [FOR_DUST, FOR_MORE] = [true, false].map((dust) => LIST.filter(({ reward }) => !!reward.dust === dust).map(({ id }) => id));
/** What an enemy can get as one more rule. */
export const RULES = ["foe-battery", "foe-spores", "foe-walls", "foe-plates", "foe-feast", "foe-ambush"];

/** What someone dares, for so many who travel together. */
export const dareFor = ({ id, rule }: Dared, crew: number): Dare => ({ ...DARES[id], ...(crew > 1 ? DARES[id].forTwo : {}), ...(rule ? { rule } : {}) });
/** What gets harder, in words. */
export function dareText(dared: Dared, crew: number): string {
  const dare = dareFor(dared, crew);
  return dare.text.replace(/\{(\w+)\}/g, (_, key: "rule" | "dark" | "most" | "round") => (key === "rule" ? CHARMS[dare.rule].name : String(dare[key])));
}

/** Whether a fight that was won brings what was dared. */
export const keptDare = ({ most = Infinity, round = Infinity }: Dare, scored: number, rounds: number) => scored <= most && rounds <= round;
