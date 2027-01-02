import { CARDS, baseOf, recycled, type Card } from "./cards.js";

/**
 * What a card can have engraved in The Long Night: one thing for each card, on all its copies, until the night is over. What they do in a
 * fight is in `rules.ts`: `powerOf`, `costOf`, `fireMarks` and `cleanup`. A side has them as `marks`, "<card> <engraving>", but for
 * "polished", which is a list of its own. Ids are saved in runs: never rename one.
 */
export interface Engraving {
  id: string;
  name: string;
  /** For the player. Keywords are written like in cards: {boost:1}. */
  text: string;
  /** What it says on Tricks and Gear, if that's something else. */
  other?: string;
  /** Has a price that's paid in Light. */
  costly?: true;
  fits(card: Card): boolean;
}

/** Light for each card played with an engraving that has a price. It never takes the last one. */
export const MARK_LIGHT = 1;
/** Power of a hungry monster, energy a borrowed card costs less. */
export const HUNGRY = 3, BORROWED = 2;

const monster = ({ type }: Card) => type === "monster";
const LIST: Engraving[] = [
  { id: "polished", name: "Polished", text: "+1 Power.", other: "Costs 1 energy and 1 Power less.", fits: (card) => monster(card) || card.cost > 1 || recycled(card).length > 0 },
  { id: "keen", name: "Keen", text: "On Attack: {surge:2}.", fits: monster },
  { id: "sturdy", name: "Sturdy", text: "On Play: {armor:2}.", fits: monster },
  // that one comes back by itself
  { id: "loyal", name: "Loyal", text: "The first time each fight one of them is destroyed, it returns to your hand.", fits: (card) => monster(card) && baseOf(card.id) !== "cindra-phoenix" },
  { id: "hungry", name: "Hungry", text: `+${HUNGRY} Power, but ${MARK_LIGHT} Light each time you play it.`, costly: true, fits: monster },
  { id: "bright", name: "Bright", text: "On Play: Draw 1 card.", fits: () => true },
  // twice of what makes things happen twice is nothing
  { id: "echoing", name: "Echoing", text: "The first one you play each fight happens twice.", fits: (card) => card.type === "trick" && baseOf(card.id) !== "vitrix-echo" },
  { id: "borrowed", name: "Borrowed", text: `Costs ${BORROWED} energy less, but at least 1, and ${MARK_LIGHT} Light each time you play it.`, costly: true, fits: (card) => !monster(card) && card.cost > BORROWED },
];
export const ENGRAVINGS: Record<string, Engraving> = Object.fromEntries(LIST.map((one) => [one.id, one]));

/** Who has engraved cards: a side in a fight, or a traveller. */
export interface Marked { polished: string[]; marks?: string[]; }
/** What's engraved on a card, or "". */
export function markOf({ polished, marks = [] }: Marked, card: string): string {
  const base = baseOf(card);
  if (polished.includes(base)) { return "polished"; }
  return marks.find((mark) => mark.startsWith(`${base} `))?.slice(base.length + 1) ?? "";
}
export const hasMark = ({ marks }: Marked, card: string, engraving: string) => !!marks?.length && marks.includes(`${baseOf(card)} ${engraving}`);
/** What can be engraved on a card. */
export const engravingsFor = (card: string): string[] => LIST.filter(({ fits }) => fits(CARDS[card])).map(({ id }) => id);
/** Whether something can still be engraved on it: once each. Energy cards never are in a run's deck. */
export const canEngrave = (who: Marked, card: string) => !markOf(who, card);
/** Whether there is such a card and engraving: for runs that were saved. They may not fit any more, as cards change: then it does nothing. */
export function isMark(mark: string): boolean {
  const [card, engraving] = mark.split(" ");
  return Object.hasOwn(CARDS, card) && Object.hasOwn(ENGRAVINGS, engraving);
}
/** What an engraving does for this card, with its keywords still marked. */
export const engravingText = (id: string, card: string) => (monster(CARDS[card]) ? ENGRAVINGS[id].text : ENGRAVINGS[id].other ?? ENGRAVINGS[id].text);
