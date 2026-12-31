/**
 * The moon spirits of The Long Night: one waits after the first boss and another one after the second. Each offers a boss charm without a
 * price, and two blessings that are stronger and have one. A blessing is a charm of the rarity "spirit", with its price in the same text:
 * what it does in a fight is in `rules.ts`, the rest in `night.ts`. Ids are saved in runs: never rename or remove one.
 */
export interface Spirit {
  id: string;
  name: string;
  line: string;
  /** A monster whose picture is its face. */
  portrait: string;
  blessings: string[];
}
const LIST: Spirit[] = [
  { id: "koi", name: "The Koi of the Tide", line: "The moon pulls at me, and I pull at you. That's only fair.", portrait: "vitrix-koi", blessings: ["spirit-tide", "spirit-rise", "spirit-pearls"] },
  { id: "oak", name: "Grandmother of the Wood", line: "Sit down, child. You carry too much, and all the wrong things.", portrait: "mosshara-oak", blessings: ["spirit-pack", "spirit-bargain", "spirit-guest"] },
  { id: "worm", name: "The Worm Around the Moon", line: "I have been around this moon since it was small. Ask me for something.", portrait: "vitrix-moonworm", blessings: ["spirit-glass", "spirit-sworn", "spirit-quiet", "spirit-palm"] },
];
export const SPIRITS: Record<string, Spirit> = Object.fromEntries(LIST.map((spirit) => [spirit.id, spirit]));
/** How many blessings one offers. */
export const BLESSINGS = 2;
