/**
 * The charms of The Long Night: rules that last for a whole run, or for a whole fight when an enemy has them.
 * What they do in a fight is in `CHARM_EFFECTS`, `powerOf` and `costOf` in `rules.ts`, what they do between fights in `night.ts`.
 */

import type { Theme } from "./themes.js";

/** When a charm acts in a fight. Without one it lasts, or it's for the way between fights. */
export type Moment =
  | "begin" | "turnStart" | "turnEnd" | "played" | "casting" | "moving" | "attacking" | "capturing"
  /** One of its owner's monsters is destroyed. */
  | "destroyed"
  /** One of the other side's is. */
  | "felled"
  /** Its owner plays Gear. */
  | "geared"
  /** An enemy is weakened. */
  | "weakened";

export type CharmRarity = "common" | "uncommon" | "boss" | "spirit" | "lantern" | "foe";

export interface Charm {
  id: string;
  name: string;
  /** Boss charms only come from bosses, a blessing from a spirit (`spirits.ts`), and a lantern is picked before a run (`lanterns.ts`). Those of enemies ("foe") never belong to a player. */
  rarity: CharmRarity;
  /** For the player, also when an enemy has it. Keywords are written like in cards: {boost:1}. */
  text: string;
  when?: Moment;
  /** What it helps, for decks built around that: see `themes.ts`. */
  themes?: Theme[];
  /** Works once each turn, on either player's turn. */
  once?: true;
  /** Works the second or third time it happens in a turn, and only then. */
  nth?: number;
}

const LIST: Charm[] = [
  { id: "ember", name: "Pocket Ember", rarity: "common", themes: ["tricks"], when: "casting", text: "On Trick: Deal 1 damage to the weakest enemy." },
  { id: "cup", name: "Bottomless Cup", rarity: "common", when: "begin", text: "Start of Fight: Draw 2 cards." },
  { id: "battery", name: "Old Battery", rarity: "common", when: "begin", text: "Start of Fight: Flip 1 extra energy card." },
  { id: "needle", name: "Compass Needle", rarity: "common", when: "capturing", text: "On Capture: Draw 1 card." },
  { id: "thorn", name: "Thorn Ring", rarity: "common", themes: ["fall"], when: "destroyed", text: "When 1 of your monsters is destroyed: Deal 1 damage to the strongest enemy." },
  { id: "seed", name: "Lucky Seed", rarity: "common", when: "begin", text: "Start of Fight: Put 1 Thornling in your dock." },
  { id: "scarf", name: "Warm Scarf", rarity: "common", when: "turnEnd", text: "End of Turn: Give your weakest monster {armor:1}." },
  { id: "drum", name: "Small Drum", rarity: "common", themes: ["move"], when: "attacking", text: "On Attack: Give the attacker {surge:1}." },
  { id: "mitten", name: "Knitted Mitten", rarity: "common", when: "played", once: true, text: "Give the first monster you play each turn {armor:2}." },
  { id: "moth", name: "Moth Lamp", rarity: "common", themes: ["fall"], when: "destroyed", once: true, text: "The first time each turn 1 of your monsters is destroyed: Draw 1 card." },
  { id: "ribbon", name: "Red Ribbon", rarity: "common", themes: ["tricks"], text: "Your first Trick each turn costs 1 energy less, but at least 1." },
  { id: "feather", name: "Crane Feather", rarity: "common", themes: ["move"], when: "moving", text: "On Move: Give the monster that moved {armor:1}." },
  { id: "jar", name: "Firefly Jar", rarity: "common", text: "Campfires give 5 more Light." },
  { id: "purse", name: "Stardust Purse", rarity: "common", text: "Enemies leave a quarter more stardust." },
  { id: "plaster", name: "Moon Plaster", rarity: "common", text: "You get 2 Light back after each fight." },
  { id: "loupe", name: "Loupe", rarity: "common", text: "After each fight you pick from 1 more card." },
  { id: "screws", name: "Box of Screws", rarity: "common", themes: ["gear"], when: "geared", once: true, text: "The first time each turn you play Gear: Draw 1 card." },
  { id: "mask", name: "Cracked Mask", rarity: "common", themes: ["weaken"], when: "weakened", once: true, text: "The first time each turn an enemy gets {weaken}: Deal 2 damage to it." },
  { id: "photo", name: "Old Photo", rarity: "common", themes: ["fall"], when: "destroyed", text: "When 1 of your monsters is destroyed: Give your weakest monster {boost:1}." },
  { id: "fan", name: "Card Fan", rarity: "common", themes: ["tricks"], when: "casting", nth: 2, text: "Your second Trick each turn: Draw 1 card." },
  { id: "gloves", name: "Garden Gloves", rarity: "common", themes: ["grow"], when: "turnEnd", text: "End of Turn: Give the strongest monster in your dock {boost:1}." },
  { id: "skates", name: "Roller Skates", rarity: "common", themes: ["move"], when: "moving", nth: 2, text: "Your second move each turn: Draw 1 card." },

  { id: "whistle", name: "Tin Whistle", rarity: "uncommon", when: "played", once: true, text: "{ready} the first monster you play each turn." },
  { id: "bell", name: "Counter Bell", rarity: "uncommon", when: "felled", once: true, text: "The first time each turn an enemy is destroyed: Gain 2 energy." },
  { id: "fang", name: "Wolf Fang", rarity: "uncommon", themes: ["grow"], when: "felled", once: true, text: "The first time each turn an enemy is destroyed: Give your strongest monster {boost:1}." },
  { id: "umbrella", name: "Paper Umbrella", rarity: "uncommon", text: "Your monsters on moons have +1 Power during the enemy's turn." },
  { id: "anchor", name: "Moon Anchor", rarity: "uncommon", text: "Your monsters have +1 Power while they're alone on a moon." },
  { id: "ink", name: "Ink Bottle", rarity: "uncommon", themes: ["weaken"], when: "attacking", once: true, text: "The first time each turn you attack: Give the strongest enemy there {weaken:1}." },
  { id: "kettle", name: "Singing Kettle", rarity: "uncommon", when: "turnStart", text: "Start of Turn: Deal 1 damage to the strongest enemy." },
  { id: "spring", name: "Clock Spring", rarity: "uncommon", themes: ["tricks"], when: "casting", once: true, text: "The first time each turn you play a Trick: {ready} your weakest monster." },
  { id: "shell", name: "Snail Shell", rarity: "uncommon", when: "begin", text: "Start of Fight: Put 1 Moon Crab in your dock." },
  { id: "belt", name: "Tool Belt", rarity: "uncommon", themes: ["gear"], text: "Your monsters wearing Gear have +1 Power." },
  { id: "poison", name: "Slow Poison", rarity: "uncommon", themes: ["weaken"], when: "turnEnd", text: "End of Turn: Give {weaken:1} to every weakened enemy." },
  { id: "compost", name: "Compost Heap", rarity: "uncommon", themes: ["fall"], when: "destroyed", once: true, text: "The first time each turn 1 of your monsters is destroyed: If your dock is empty, put 1 Thornling there." },
  { id: "storm", name: "Storm Glass", rarity: "uncommon", themes: ["tricks"], when: "casting", nth: 2, text: "Your second Trick each turn: Deal 1 damage to all enemies." },
  { id: "oak", name: "Old Oak", rarity: "uncommon", themes: ["grow"], text: "Your monsters with 7 Power or more have +2 Power." },
  { id: "vane", name: "Weather Vane", rarity: "uncommon", themes: ["move"], when: "moving", nth: 3, text: "Your third move each turn: {ready} all your monsters." },

  { id: "crown", name: "Eclipse Crown", rarity: "boss", text: "Your monsters have +1 Power." },
  { id: "heart", name: "Heart of a Star", rarity: "boss", when: "turnStart", text: "Start of Turn: Gain 2 energy." },
  { id: "ledger", name: "Night Ledger", rarity: "boss", when: "turnStart", text: "Start of Turn: Draw 1 card." },
  { id: "key", name: "Crescent Key", rarity: "boss", when: "begin", text: "Start of Fight: You have 1 point already." },
  { id: "hourglass", name: "Broken Hourglass", rarity: "boss", when: "played", text: "{ready} every monster you play." },
  { id: "radio", name: "Shell Radio", rarity: "boss", themes: ["tricks"], when: "turnStart", text: "The first Trick you play in each of your turns happens twice." },
  { id: "greenhouse", name: "Greenhouse", rarity: "boss", when: "turnEnd", text: "End of Turn: If your dock is empty, put 1 Thornling there." },
  { id: "lantern", name: "Big Lantern", rarity: "boss", text: "Your lantern holds 10 more Light, and gets them now." },

  // --- blessings, each with its price ---
  { id: "spirit-tide", name: "Hunger of the Tide", rarity: "spirit", text: "Your monsters have +2 Power. The dark comes 3 rounds earlier." },
  { id: "spirit-rise", name: "Second Moonrise", rarity: "spirit", when: "turnStart", text: "Start of Turn: Draw 2 cards. Campfires give 4 Light less." },
  { id: "spirit-pearls", name: "String of Pearls", rarity: "spirit", text: "You get 200 stardust now, and traders take half. Enemies begin with 1 more card." },
  { id: "spirit-pack", name: "Small Pack", rarity: "spirit", when: "begin", text: "Take up to 4 cards out of your deck now. Start of Fight: Draw 2 cards. After each fight you pick from 1 card less." },
  { id: "spirit-bargain", name: "The Long Bargain", rarity: "spirit", text: "Engrave 3 cards now. Enemies leave half as much stardust." },
  { id: "spirit-guest", name: "A Guest for the Night", rarity: "spirit", when: "begin", text: "Start of Fight: Put 1 Croissant Ram in your dock. Enemies begin with 2 more cards." },
  { id: "spirit-glass", name: "Glass Lantern", rarity: "spirit", when: "turnStart", text: "Start of Turn: Gain 3 energy. Your lantern holds 10 Light less." },
  { id: "spirit-sworn", name: "Sworn Moon", rarity: "spirit", when: "begin", text: "Start of Fight: You have 2 points already. Each fight you win takes 1 Light." },
  { id: "spirit-quiet", name: "Quiet Path", rarity: "spirit", text: "At the next stop, treasures wait where strong enemies were. The boss there has a second rule." },
  { id: "spirit-palm", name: "Open Palm", rarity: "spirit", text: "Your cards cost 1 energy less, but at least 1. You begin each fight with 1 card less." },

  // --- what they carry from the start ---
  { id: "lamp-tinker", name: "Tinker's Lantern", rarity: "lantern", themes: ["gear"], when: "geared", once: true, text: "The first Gear you play each turn costs 1 energy less, but at least 1. 2 Gears and 3 Light more to begin with." },
  { id: "lamp-moth", name: "Moth Lantern", rarity: "lantern", themes: ["fall"], text: "What your monsters do On Death happens twice. 2 of them more to begin with, but 4 Light less." },
  { id: "lamp-paper", name: "Paper Lantern", rarity: "lantern", themes: ["move"], when: "moving", nth: 2, text: "The second time you move each turn, that monster gets {surge:2}. 2 good movers more to begin with, but 7 Light less." },
  { id: "lamp-magpie", name: "Magpie Lantern", rarity: "lantern", text: "60 stardust more to begin with, and one free swap of cards or goods at each stop. Campfires give 2 Light less." },
  { id: "lamp-hollow", name: "Hollow Lantern", rarity: "lantern", when: "begin", text: "Start of Fight: Draw 1 card. 8 Light more to begin with, but without the café's 2 large monsters." },

  // --- what enemies have ---
  { id: "foe-furnace", name: "Furnace", rarity: "foe", when: "turnStart", text: "At the start of its turn, it deals 1 damage to all your monsters on moons." },
  { id: "foe-feathers", name: "Blinding Feathers", rarity: "foe", when: "attacking", once: true, text: "The first time each turn it attacks, your strongest monster there gets {daze}." },
  { id: "foe-bloom", name: "Endless Spring", rarity: "foe", when: "turnEnd", text: "At the end of its turn, its weakest monster gets {boost:1}." },
  { id: "foe-curse", name: "Old Curse", rarity: "foe", when: "turnEnd", text: "At the end of its turn, your strongest monster gets {weaken:1}." },
  { id: "foe-swarm", name: "The Swarm", rarity: "foe", when: "destroyed", text: "When 1 of its monsters is destroyed, your strongest monster takes 2 damage." },
  { id: "foe-refill", name: "Free Refills", rarity: "foe", when: "turnStart", text: "At the start of its turn, it draws 1 card more and gets 2 more energy." },
  { id: "foe-bite", name: "Moon Eater", rarity: "foe", when: "capturing", text: "Each moon it captures takes 1 more Light." },
  { id: "foe-ambush", name: "Out of the Dark", rarity: "foe", when: "played", once: true, text: "The first monster it plays each turn can attack at once." },
  { id: "foe-walls", name: "Thick Walls", rarity: "foe", text: "Its monsters on moons have +1 Power during your turn." },
  { id: "foe-spores", name: "Spores", rarity: "foe", when: "destroyed", text: "When 1 of its monsters is destroyed, your strongest monster takes 1 damage." },
  { id: "foe-plates", name: "Riveted Plates", rarity: "foe", when: "played", text: "Every monster it plays gets {armor:1}." },
  { id: "foe-feast", name: "Night Feast", rarity: "foe", when: "felled", once: true, text: "The first time each turn 1 of your monsters is destroyed, its strongest monster gets {boost:1}." },
  { id: "foe-battery", name: "Full Batteries", rarity: "foe", when: "turnStart", text: "At the start of its turn, it gets 1 more energy." },
  { id: "foe-far", name: "Far Moon", rarity: "foe", text: "Its monsters have +1 Power." },
  { id: "foe-strong", name: "Old Strength", rarity: "foe", text: "Its monsters have +1 Power." },
  { id: "foe-tide", name: "Undertow", rarity: "foe", when: "turnStart", text: "At the start of its turn, your weakest monster on a moon goes back to your dock." },
];

export const CHARMS: Record<string, Charm> = Object.fromEntries(LIST.map((charm) => [charm.id, charm]));
export const isCharm = (id: unknown): id is string => typeof id === "string" && Object.hasOwn(CHARMS, id);
/** What players can find, by rarity. */
export const charmsOf = (rarity: CharmRarity) => LIST.filter((charm) => charm.rarity === rarity).map(({ id }) => id);
