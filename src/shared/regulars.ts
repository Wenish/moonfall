/**
 * The café's regulars: the bots who sit down for a match. Each has a deck, a look and a way of playing. Their ids are saved in
 * profiles, so never rename one. Champions have the strongest decks the simulation in `scripts/decks/` found, and only come when they're called.
 */
import type { BotStyle } from "./bot.js";
import type { TableTalk } from "./emotes.js";
import type { Body, Look } from "./look.js";
import { WARDROBE, type Channel } from "./wardrobe.js";

export type Level = "easy" | "fair" | "hard" | "champion";
export type RegularId = "pip" | "odette" | "bruno" | "kiko" | "vesper" | "ignatius" | "juniper" | "sable" | "magnus" | "octavia" | "zenobia" | "corvin";

export interface Regular {
  id: RegularId;
  name: string;
  /** A line about who they are and how they play. */
  about: string;
  look: Look;
  level: Level;
  deck: string[];
  style: BotStyle;
  /** What they say instead of the plain table talk. */
  lines: Partial<Record<TableTalk, string>>;
}

/** Two of each card, and one of those in `single`. */
const deck = (twice: string[], single: string[] = []) => [...twice.flatMap((id) => [id, id]), ...single];

const outfit = (body: Body, skin: number, ...things: (string | [string, Partial<Record<Channel, number>>])[]): Look => {
  const wear: Look["wear"] = {};
  for (const thing of things) {
    const [id, colors] = typeof thing === "string" ? [thing, undefined] : thing;
    wear[WARDROBE[id].slot] = colors ? { id, colors } : { id };
  }
  return { version: 1, body, skin, wear };
};

const style = (own: Partial<BotStyle>): BotStyle => ({ moons: 1, board: 1, hand: 1, energy: 1, attack: 1, mistakes: 0, deep: false, ...own });

const LIST: Regular[] = [
  {
    id: "pip", name: "Pip", level: "easy",
    about: "New at the café and full of beans. Rushes in with Cindra and Mosshara.",
    look: outfit("masculine", 0xf8cfae, ["hair-messy", { primary: 0xd2653a }], "face-happy", ["top-oversized", { primary: 0x7cc653, secondary: 0xe0483e }],
      "pants-cargo-shorts", ["shoes-retro", { accent: 0xe0483e }], ["hat-cap", { primary: 0xe0483e, secondary: 0xffe3c0 }], ["back-small", { primary: 0xf2b544, secondary: 0xe58a3c }]),
    deck: deck(["cindra-m1", "cindra-m4", "cindra-t2", "cindra-match", "cindra-toad", "mosshara-m1", "mosshara-m4", "mosshara-t2", "mosshara-squirrel", "mosshara-slug"],
      ["cafe-m5", "cafe-m6"]),
    style: style({ attack: 1.3, hand: 0.85, mistakes: 0.28 }),
    lines: {
      luck: "Let's have fun!", nice: "Ooh, how did you do that?", wow: "Whoaaa!",
      oops: "Whoops, I meant to do that.", thanks: "Aww, thanks!", gg: "Again sometime? Pretty please?",
    },
  },
  {
    id: "odette", name: "Odette", level: "easy",
    about: "Knits between turns and plays Vitrix and Nocthra without any hurry.",
    look: outfit("feminine", 0x8d5338, ["hair-bob", { primary: 0xe6e0ea }], "face-relaxed", ["top-cardigan", { primary: 0xd3c2f2, accent: 0x3f78e0 }],
      ["pants-wide", { primary: 0x5a5566, secondary: 0x8b8698 }], ["shoes-slip-on", { primary: 0xa274dc }], ["glasses-round", { primary: 0x3f78e0 }], "neck-necklace"),
    deck: deck(["vitrix-m1", "vitrix-m4", "vitrix-t2", "vitrix-shrimp", "vitrix-seal", "nocthra-m1", "nocthra-m4", "nocthra-t2", "nocthra-moth", "nocthra-dim"],
      ["cafe-m6", "vitrix-slime"]),
    style: style({ attack: 0.7, hand: 1.15, mistakes: 0.45 }),
    lines: {
      luck: "Have a lovely game, dear.", nice: "How thoughtful of you.", wow: "Oh my, look at that.",
      oops: "I must have dropped a stitch.", thanks: "That's very kind.", gg: "That was delightful.",
    },
  },
  {
    id: "bruno", name: "Bruno", level: "fair",
    about: "A loud regular who charges headlong with Cindra and Vitrix.",
    look: outfit("masculine", 0xcf8d5e, "face-confident", "hat-cowboy", ["top-denim", { secondary: 0xe0483e }],
      "pants-cuffed", "shoes-casual-boots", ["neck-scarf", { primary: 0xe58a3c }], "hair-side-part"),
    deck: deck(["cindra-m1", "cindra-raider", "cindra-m2", "cindra-gunner", "cindra-bull", "vitrix-m4", "vitrix-squid", "vitrix-ninja", "vitrix-t2", "cindra-fan", "cindra-dante", "cindra-ninja"],
      ["vitrix-m6"]),
    style: style({ attack: 1.4, moons: 1.1, hand: 0.9, mistakes: 0.1 }),
    lines: {
      luck: "Saddle up, partner.", nice: "Well, I'll be. Nice one.", wow: "Yeehaw, what a play!",
      oops: "Missed the barn door.", thanks: "Much obliged.", gg: "Fine ride. Till next time.",
    },
  },
  {
    id: "kiko", name: "Kiko", level: "fair",
    about: "Takes her time and fills the table with Mosshara and Vitrix.",
    look: outfit("feminine", 0xffe0c8, ["hair-buns", { primary: 0x36b3b0, secondary: 0xf2b544 }], "face-curious", "top-space",
      "pants-space", "shoes-space", "ears-moon-headphones", "back-astronaut"),
    deck: deck(["mosshara-cub", "mosshara-squirrel", "mosshara-m4b", "mosshara-marshal", "mosshara-elk", "vitrix-rabbit", "vitrix-m4", "vitrix-kappa", "vitrix-wrap", "mosshara-queen", "mosshara-bear"],
      ["vitrix-t2", "mosshara-t2"]),
    style: style({ board: 1.2, hand: 1.1, attack: 0.8, energy: 1.2, mistakes: 0.12 }),
    lines: {
      luck: "Ready for launch!", nice: "Logging that one for later.", wow: "That's out of this world!",
      oops: "Miscalculated the orbit.", thanks: "Message received. Thank you!", gg: "Mission complete. Good game!",
    },
  },
  {
    id: "vesper", name: "Vesper", level: "fair",
    about: "Plays Cindra and Nocthra after midnight, and turns losses into trouble.",
    look: outfit("feminine", 0xb97858, ["hair-long-wavy", { primary: 0x26222b }], "face-playful", ["hat-beret", { primary: 0x71365e }],
      ["top-turtleneck", { primary: 0xad3845 }], ["pants-wide", { primary: 0x26222f, secondary: 0x353141 }], "shoes-combat", "ears-stars", ["neck-necklace", { secondary: 0xd23f8c }]),
    deck: deck(["nocthra-kitten", "cindra-drone", "nocthra-drifter", "nocthra-cat", "cindra-macaque", "nocthra-raven", "nocthra-raccoon", "cindra-oni", "nocthra-needle", "cindra-fry", "nocthra-empress", "nocthra-slime"],
      ["cindra-phoenix"]),
    style: style({ attack: 1.3, hand: 1.15, energy: 1.1, mistakes: 0.12 }),
    lines: {
      luck: "Don't blink.", nice: "Clever. I like that.", wow: "Now that's shadowy.",
      oops: "Forget you saw that.", thanks: "I'll remember that.", gg: "Good game. See you in the dark.",
    },
  },
  {
    id: "ignatius", name: "Ignatius", level: "hard",
    about: "The master of the corner table. Burns through with Cindra and Mosshara.",
    look: outfit("masculine", 0x432822, ["hair-curls", { primary: 0x8a8494 }], "face-serious", ["top-varsity", { primary: 0xad3845, accent: 0xf2b544, detail: 0xf2b544 }],
      ["pants-chinos", { primary: 0x353141 }], ["shoes-chunky", { secondary: 0xe0483e, accent: 0xf2b544 }], "hat-crown", "hand-watch", ["glasses-square", { primary: 0xf2b544 }]),
    deck: deck(["cindra-m2", "cindra-boar", "cindra-bull", "cindra-rhino", "cindra-g", "cindra-duel", "mosshara-squirrel", "mosshara-m2", "mosshara-m4b", "mosshara-seeds", "mosshara-marshal", "mosshara-ladybug"],
      ["mosshara-queen"]),
    style: style({ attack: 1.15, board: 1.05, energy: 1.05, deep: true }),
    lines: {
      luck: "May the better player win.", nice: "A worthy move.", wow: "Remarkable.",
      oops: "A rare lapse.", thanks: "Your courtesy is noted.", gg: "A fine match. Well played.",
    },
  },
  {
    id: "juniper", name: "Juniper", level: "hard",
    about: "Grows a whole forest with Mosshara and Nocthra while you aren't looking.",
    look: outfit("feminine", 0xe0a070, ["hair-braids", { primary: 0x58b56a, secondary: 0xf2b544 }], "face-friendly", ["top-zip-hoodie", { primary: 0x2a8c86, secondary: 0xbfe3c0 }],
      "pants-cargo", "shoes-hiking", "clip-moon", ["neck-scarf", { primary: 0x4e9d5b, secondary: 0xbfe3c0 }], ["back-moon", { primary: 0xbfe3c0 }]),
    deck: deck(["mosshara-cub", "mosshara-m1", "mosshara-doubles", "mosshara-kai", "mosshara-ram", "mosshara-trellis", "mosshara-regrow", "mosshara-queen", "nocthra-m1", "mosshara-huntress", "nocthra-moose", "nocthra-empress"],
      ["mosshara-greenhouse"]),
    style: style({ board: 1.15, moons: 0.95, energy: 1.2, attack: 0.9, deep: true }),
    lines: {
      luck: "Good luck. You'll need roots.", nice: "Nicely grown.", wow: "Oh, that one blossomed.",
      oops: "Too much water.", thanks: "Thank you, kindly.", gg: "Well played. Come back in spring.",
    },
  },
  {
    id: "sable", name: "Sable", level: "hard",
    about: "A quiet tactician with Vitrix and Nocthra who is always one move ahead.",
    look: outfit("masculine", 0xf0a886, ["hair-undercut", { primary: 0x4a86dc, secondary: 0x26222b }], "face-serious", "hat-wizard",
      ["top-cosmic", { primary: 0x2c3563, secondary: 0xa274dc, accent: 0xb5dcf2, detail: 0x40e5d0 }], ["pants-joggers", { primary: 0x26222f, secondary: 0x40e5d0 }],
      ["shoes-skate", { accent: 0x40e5d0 }], "glasses-sun"),
    deck: deck(["vitrix-courier", "vitrix-walrus", "vitrix-m4", "vitrix-cole", "vitrix-wrap", "vitrix-check", "vitrix-scarf", "vitrix-orrery", "nocthra-yokai", "nocthra-moose", "nocthra-g", "nocthra-empress"],
      ["nocthra-shogun"]),
    style: style({ hand: 1.1, moons: 1.1, energy: 1.1, deep: true }),
    lines: {
      luck: "I leave little to luck.", nice: "I didn't see that. Well done.", wow: "Fascinating.",
      oops: "An error in my notes.", thanks: "Noted with thanks.", gg: "A game worth remembering.",
    },
  },
];

/** Each wears the gold star of a champion. */
const CHAMPIONS: Regular[] = [
  {
    id: "magnus", name: "Magnus", level: "champion",
    about: "Opens with Cindra's fire, then turns your best monster against you with Nocthra. If that isn't enough, Gasha comes down.",
    look: outfit("masculine", 0xcf8d5e, ["hair-top-knot", { primary: 0xe6e0ea, secondary: 0xf2b544 }], "face-confident", ["top-bomber", { primary: 0xad3845, secondary: 0x26222f, accent: 0xf2b544 }],
      ["pants-parachute", { primary: 0x353141 }], "shoes-combat", "neck-star", ["back-cape", { primary: 0x71365e }]),
    deck: deck(["cindra-mofu", "cindra-toad", "nocthra-censer", "nocthra-gambler", "nocthra-moth", "cindra-akita", "nocthra-chime", "nocthra-deadman", "nocthra-bat", "nocthra-spider", "nocthra-shogun", "cafe-herder"],
      ["nocthra-angler"]),
    style: style({ deep: true }),
    lines: {
      luck: "Show me what you have.", nice: "That one hurt. Good.", wow: "Now we're playing!",
      oops: "Hm. That was for the crowd.", thanks: "You have my respect.", gg: "A fight to tell about.",
    },
  },
  {
    id: "octavia", name: "Octavia", level: "champion",
    about: "Weakens with Nocthra, sends you home with Vitrix, and is never in a hurry. Dr. Mofu's third moon is always part of the plan.",
    look: outfit("feminine", 0xf8cfae, ["hair-long-straight", { primary: 0xe6e0ea }], "face-serious", ["hat-top-hat", { primary: 0x2c3563, secondary: 0xf2b544 }], ["top-duffel", { primary: 0x2c3563, secondary: 0xb5dcf2, accent: 0xf2b544 }],
      ["pants-flared", { primary: 0x26222f }], ["shoes-loafers", { primary: 0x26222f }], "neck-star", "glasses-round"),
    deck: deck(["vitrix-compass", "nocthra-gambler", "nocthra-moth", "vitrix-attendant", "vitrix-deputy", "vitrix-seal", "nocthra-deadman", "vitrix-heron", "nocthra-spider", "nocthra-doctor", "cafe-m3", "cafe-thunder"],
      ["vitrix-g"]),
    style: style({ deep: true }),
    lines: {
      luck: "Take your time. I will.", nice: "An elegant answer.", wow: "I shall write that down.",
      oops: "How careless of me.", thanks: "You're too kind.", gg: "A pleasure, truly.",
    },
  },
  {
    id: "corvin", name: "Corvin", level: "champion",
    about: "Lets Mosshara grow in the shade of Nocthra. What you lose comes back to haunt you, and Dr. Mofu waits in the dark.",
    look: outfit("masculine", 0xffe0c8, "hair-slicked", "face-relaxed", ["top-sailor", { primary: 0x26222f, secondary: 0x71365e, accent: 0xa274dc }],
      ["pants-chinos", { primary: 0x353141 }], ["shoes-casual-boots", { primary: 0x26222f }], "neck-star", "glasses-sun", ["back-cape", { primary: 0x26222f, secondary: 0xa274dc, accent: 0xb9bccb }]),
    deck: deck(["mosshara-glasshorn", "mosshara-slug", "nocthra-gambler", "nocthra-moth", "mosshara-m4b", "mosshara-tanuki", "nocthra-deadman", "nocthra-drifter", "mosshara-sunwarden", "nocthra-spider", "nocthra-doctor", "cafe-cartographer"],
      ["nocthra-eclipse"]),
    style: style({ deep: true }),
    lines: {
      luck: "Luck is for daylight.", nice: "I felt that one.", wow: "The night is full of wonders.",
      oops: "Even shadows slip.", thanks: "Kept close, thank you.", gg: "Until the next moon.",
    },
  },
  {
    id: "zenobia", name: "Zenobia", level: "champion",
    about: "Burns with Cindra and shields with Vitrix, and laughs while doing it. Deathskull in Space Wood loves a full table.",
    look: outfit("feminine", 0x432822, ["hair-locs", { primary: 0xd2653a }], "face-playful", ["top-puffer", { primary: 0xe58a3c, secondary: 0xad3845, accent: 0xf2b544 }],
      ["pants-corduroy", { secondary: 0xf2b544 }], ["shoes-high-top", { primary: 0xe0483e }], "neck-star", "ears-hoops", ["back-planet", { primary: 0xe0483e, secondary: 0xf2b544 }]),
    deck: deck(["vitrix-compass", "cindra-mofu", "vitrix-deputy", "vitrix-lantern", "vitrix-seal", "cindra-akita", "cindra-m2", "vitrix-umbrella", "cindra-skull", "vitrix-manta", "cindra-wyvern"],
      ["cindra-m6", "cindra-ronin", "cafe-dose"]),
    style: style({ deep: true }),
    lines: {
      luck: "Ready to burn?", nice: "Ooh, spicy.", wow: "Ha! Do that again!",
      oops: "Too much spark.", thanks: "Warms my heart.", gg: "You kept up. Few do.",
    },
  },
];

/** The regulars and the champions. */
export const REGULARS = Object.fromEntries([...LIST, ...CHAMPIONS].map((regular) => [regular.id, regular])) as Readonly<Record<RegularId, Regular>>;
/** From the easiest to the hardest, without the champions. */
export const REGULAR_IDS: readonly RegularId[] = LIST.map(({ id }) => id);
/** The strongest first. */
export const CHAMPION_IDS: readonly RegularId[] = CHAMPIONS.map(({ id }) => id);
/** Of all of them, champions too. */
export const REGULAR_NAMES: readonly string[] = [...LIST, ...CHAMPIONS].map(({ name }) => name);
export const isRegular = (id: unknown): id is RegularId => typeof id === "string" && Object.hasOwn(REGULARS, id);
/** Champions count for themselves, and nobody has to play them who didn't ask for one. */
export const isChampion = (id: unknown): id is RegularId => isRegular(id) && REGULARS[id].level === "champion";

/**
 * Who sits down next: an easy regular for a beginner, until they've beaten both, a fair one for a `strong` deck until one of those
 * is beaten, then fair and hard ones. Those not `beaten` yet come first, and `except` stays home while there's anyone else.
 * Never a champion.
 */
export function pickRegular(strong: boolean, beaten: string[], random: () => number, except = ""): RegularId {
  const of = (...levels: Level[]) => REGULAR_IDS.filter((id) => levels.includes(REGULARS[id].level));
  const beginner = !strong && of("easy").some((id) => !beaten.includes(id));
  const level = beginner ? of("easy") : of("fair").some((id) => beaten.includes(id)) ? of("fair", "hard") : of("fair");
  const fresh = level.filter((id) => id !== except && !beaten.includes(id));
  const others = (beginner ? level : of("fair", "hard")).filter((id) => id !== except);
  const pool = fresh.length > 0 ? fresh : others.length > 0 ? others : level;
  return pool[Math.min(pool.length - 1, Math.max(0, Math.floor(random() * pool.length)))];
}
