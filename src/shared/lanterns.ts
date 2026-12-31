import { totalCost, type Card } from "./cards.js";
import { themesOf } from "./themes.js";

/**
 * The lanterns someone can carry into The Long Night: each is another way to play, not a stronger one. All but the first are charms of the
 * rarity "lantern", so the rule itself is in `charms.ts` and works like any other. What's in here is how a run with it begins, and how it
 * opens. Ids are saved in runs and profiles: never rename or remove one.
 */
export interface Lantern {
  id: string;
  name: string;
  /** How it opens, for who hasn't yet. "" for those everyone has. */
  opens: string;
  /** What two more cards at the start are like. They cost little and aren't rare. */
  cards?: (card: Card) => boolean;
  /** Begins without the café's large plain monsters. */
  bare?: true;
  dust?: number;
  /** Changes how much Light it holds. */
  most?: number;
}
/** The one everyone began with before there were others. It has no rule and isn't a charm. */
export const CAFE = "lamp-cafe";

const LIST: Lantern[] = [
  { id: CAFE, name: "Café Lantern", opens: "" },
  { id: "lamp-tinker", name: "Tinker's Lantern", opens: "", most: 3, cards: ({ type }) => type === "gear" },
  { id: "lamp-moth", name: "Moth Lantern", opens: "Beat the first boss of a run.", most: -4, cards: ({ trigger }) => trigger === "destroyed" },
  { id: "lamp-paper", name: "Paper Lantern", opens: "Keep 3 dares in one run.", most: -7, cards: ({ id }) => themesOf(id).includes("move") },
  { id: "lamp-magpie", name: "Magpie Lantern", opens: "Have 200 stardust at once.", dust: 60 },
  { id: "lamp-hollow", name: "Hollow Lantern", opens: "Win a run.", bare: true, most: 8 },
];
export const LANTERNS: Record<string, Lantern> = Object.fromEntries(LIST.map((lantern) => [lantern.id, lantern]));
export const LANTERN_IDS = LIST.map(({ id }) => id);
export const isLantern = (id: unknown): id is string => typeof id === "string" && Object.hasOwn(LANTERNS, id);
/** What the two extra cards may cost in all. */
export const fitsLantern = ({ cards }: Lantern, card: Card) => !!cards?.(card) && ["common", "uncommon"].includes(card.rarity) && totalCost(card) <= 5;
/** Kept dares and stardust that open one. */
export const PAPER_DARES = 3, MAGPIE_DUST = 200;

/** What a profile knows about lanterns. */
export interface Lamps { lanterns: string[]; /** The highest level won with each. */ dawns: Record<string, number>; }
/** Whether someone can carry it. */
export const hasLantern = ({ lanterns }: Pick<Lamps, "lanterns">, id: string) => isLantern(id) && (!LANTERNS[id].opens || lanterns.includes(id));
/** What runs from before there were lanterns have earned: they were all won with the first one. */
export function lampsOf({ beaten, wins, bonus }: { beaten: number[]; wins: number; bonus: string }): Lamps {
  return { lanterns: [...(wins || bonus ? ["lamp-moth"] : []), ...(wins ? ["lamp-hollow"] : [])], dawns: wins ? { [CAFE]: Math.max(0, ...beaten) } : {} };
}
