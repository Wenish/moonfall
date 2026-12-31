import { CARDS, type Rarity } from "./cards.js";
import type { CharmRarity } from "./charms.js";

/** What a choice does. A price is negative. */
export interface Effect {
  light?: number;
  /** Changes how much Light the lantern holds. */
  most?: number;
  dust?: number;
  charm?: CharmRarity;
  /** Pick 1 of so many charms. */
  of?: number;
  /** Pick 1 of 3 cards of this rarity. */
  cards?: Rarity;
  /** A certain card, more than once with `times`. */
  card?: string;
  times?: number;
  /** Then they pick a card of their deck for this. */
  deck?: "remove" | "polish" | "copy";
}
export interface Choice {
  label: string;
  /** What it says once it's done. */
  after: string;
  does: Effect;
  /** It only works this often, else `else` happens. The button says so. */
  chance?: number;
  else?: Effect;
  afterElse?: string;
}
export interface Encounter { id: string; name: string; text: string; choices: Choice[]; }

/** The short stories on the way. The last choice of each always works, so nobody gets stuck. */
const LIST: Encounter[] = [
  { id: "vending", name: "A vending machine", text: "It hums in the middle of nowhere. One button still glows.", choices: [
    { label: "Put stardust in", after: "Clunk. It's warm.", does: { dust: -40, charm: "common" } },
    { label: "Kick it", after: "Something falls out!", does: { charm: "common" }, chance: 0.5, else: { light: -4 }, afterElse: "It kicks back." },
    { label: "Walk on", after: "The hum follows you for a while.", does: {} } ] },
  { id: "fox", name: "A fox with a lantern", text: "“Yours is flickering,” it says. “I could fix that. Or we trade.”", choices: [
    { label: "Let it fix your lantern", after: "It burns steadier now.", does: { dust: -30, light: 8 } },
    { label: "Trade Light for a rare card", after: "“A pleasure.” It's gone before you look up.", does: { light: -5, cards: "rare" } },
    { label: "Wish it a good night", after: "“Good? Well. A night, anyway.”", does: {} } ] },
  { id: "well", name: "A well full of stars", text: "You can see to the bottom. There is no bottom.", choices: [
    { label: "Drop a card in", after: "It falls for a very long time. You feel lighter.", does: { deck: "remove" } },
    { label: "Drink", after: "Cold, and very bright.", does: { light: 5 } } ] },
  { id: "printer", name: "The night printer", text: "A copy shop, open all night. Nobody's at the desk.", choices: [
    { label: "Copy a card", after: "Still warm from the machine.", does: { light: -4, deck: "copy" } },
    { label: "Take the change from the tray", after: "Somebody forgot it here.", does: { dust: 25 } } ] },
  { id: "polisher", name: "The engraver", text: "“I engrave everything,” they say. “Spoons. Moons. You name it.”", choices: [
    { label: "Have a card engraved", after: "The lines are finer than a hair.", does: { dust: -25, deck: "polish" } },
    { label: "Offer your own light", after: "They work by it for a while, and pay you well.", does: { light: -4, dust: 45 } },
    { label: "Say no, thank you", after: "“Everyone comes back,” they say, and go on working.", does: {} } ] },
  { id: "wreck", name: "A quiet wreck", text: "The ship has been here for years. Its door is open.", choices: [
    { label: "Search the hold", after: "Stardust, everywhere!", does: { dust: 60 }, chance: 0.6, else: { light: -5 }, afterElse: "The floor gives way." },
    { label: "Only take what's by the door", after: "Better than nothing.", does: { dust: 20 } } ] },
  { id: "moth", name: "A moth the size of a boat", text: "It circles your lantern. It won't stop.", choices: [
    { label: "Let it drink", after: "It leaves something behind.", does: { light: -6, charm: "uncommon" } },
    { label: "Shield the flame", after: "It gives up, in the end.", does: { light: 2 } } ] },
  { id: "choir", name: "The choir", text: "Three voices, no singers. They want to know which card you'd miss the least.", choices: [
    { label: "Sing along", after: "You were quite good.", does: { deck: "polish", light: -3 } },
    { label: "Tell them", after: "You can't remember which one it was.", does: { deck: "remove", light: 2 } } ] },
  { id: "gambler", name: "A card table for one", text: "“Heads I win,” says the gambler, “tails we play again.”", choices: [
    { label: "Bet 30 stardust", after: "Three times the stake!", does: { dust: 60 }, chance: 0.45, else: { dust: -30 }, afterElse: "“Again?” No. Better not." },
    { label: "Ask about the coin", after: "“Take it. I have another.”", does: { dust: 12 } } ] },
  { id: "nursery", name: "The Mofu nursery", text: "Forty small round things are asleep. Two aren't.", choices: [
    { label: "Take the thornlings along", after: "They hold on to your sleeve.", does: { card: "mosshara-m1", times: 2, light: 3 } },
    { label: "Tuck them in", after: "Someone put stardust in your pocket.", does: { dust: 30 } } ] },
  { id: "glass", name: "The glassblower", text: "“A larger lantern?” They look you over. “It'll cost you. Everything does.”", choices: [
    { label: "Have it made larger", after: "There's room for more night in it.", does: { dust: -50, most: 5, light: 5 } },
    { label: "Sell some of the glass", after: "It's smaller now, but your pockets aren't.", does: { most: -3, dust: 60 } },
    { label: "Watch for a while", after: "It's nice and warm in there.", does: { light: 3 } } ] },
  { id: "mirror", name: "A mirror on the path", text: "You look tired in it. Behind you stands someone who isn't there.", choices: [
    { label: "Reach in", after: "Your hand comes back with a card.", does: { cards: "uncommon", light: -2 } },
    { label: "Turn around", after: "Nobody. But they left you something.", does: { charm: "common" }, chance: 0.35, else: {}, afterElse: "Nobody." },
    { label: "Cover it up", after: "Good idea.", does: { light: 2 } } ] },
];
export const ENCOUNTERS: Record<string, Encounter> = Object.fromEntries(LIST.map((encounter) => [encounter.id, encounter]));

/** What a choice does, in words for its button. */
export function effectWords(does: Effect): string {
  const signed = (n: number, what: string) => `${n > 0 ? "+" : ""}${n} ${what}`;
  return [
    ...(does.light ? [signed(does.light, "Light")] : []),
    ...(does.most ? [signed(does.most, "Light at most")] : []),
    ...(does.dust ? [signed(does.dust, "stardust")] : []),
    ...(does.charm ? [does.of ? `1 of ${does.of} ${does.charm === "uncommon" ? "better " : ""}charms` : "a charm"] : []),
    ...(does.cards ? [`1 of 3 ${does.cards} cards`] : []),
    ...(does.card ? [`${does.times ?? 1}× ${CARDS[does.card].name}`] : []),
    ...(does.deck ? [{ remove: "remove a card", polish: "engrave a card", copy: "copy a card" }[does.deck]] : []),
  ].join(", ");
}
