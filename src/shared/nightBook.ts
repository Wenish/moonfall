import { charmsOf } from "./charms.js";
import { ENCOUNTERS } from "./encounters.js";
import { ENGRAVINGS } from "./engravings.js";
import { FOES } from "./foes.js";
import { LANTERN_IDS } from "./lanterns.js";
import { SPIRITS } from "./spirits.js";

/**
 * The Night book: all there is to meet in The Long Night, in chapters. A run notes what turns up in `Run.seen`, written like "foe:nest",
 * and when it ends that goes into the books of who was on it, also when it's lost. Something new belongs in a chapter by itself, if it's
 * in one of the lists here and `meet()` in `night.ts` notes it.
 */
export interface Chapter { id: string; name: string; entries: string[]; }
const all = (kind: string, ids: string[]) => ids.map((id) => `${kind}:${id}`);
export const BOOK: Chapter[] = [
  { id: "charms", name: "Charms", entries: all("charm", (["common", "uncommon", "boss"] as const).flatMap(charmsOf)) },
  { id: "engravings", name: "Engravings", entries: all("engraving", Object.keys(ENGRAVINGS)) },
  { id: "spirits", name: "Spirits", entries: Object.values(SPIRITS).flatMap(({ id, blessings }) => [`spirit:${id}`, ...all("charm", blessings)]) },
  { id: "foes", name: "Enemies", entries: all("foe", Object.keys(FOES)) },
  { id: "encounters", name: "Encounters", entries: all("encounter", Object.keys(ENCOUNTERS)) },
  { id: "lanterns", name: "Lanterns", entries: all("lantern", LANTERN_IDS) },
];
const ENTRIES = new Set(BOOK.flatMap(({ entries }) => entries));
export const BOOK_SIZE = ENTRIES.size;

/** What a profile has of it. */
export interface NightBook { seen: string[]; /** How often each enemy was beaten. */ felled: Record<string, number>; }
/** How much of it they've met. */
export const metOf = ({ seen }: Pick<NightBook, "seen">) => seen.filter((entry) => ENTRIES.has(entry)).length;
/** Writes down what a run that's over has shown. `met` has each enemy as often as it was beaten. */
export function writeDown(book: NightBook, { seen = [], met }: { seen?: string[]; met: string[] }) {
  book.seen = [...new Set([...book.seen, ...seen.filter((entry) => ENTRIES.has(entry))])];
  book.felled = { ...book.felled };
  for (const id of met) { if (Object.hasOwn(FOES, id)) { book.felled[id] = (book.felled[id] ?? 0) + 1; } }
}
