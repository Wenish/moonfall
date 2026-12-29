/**
 * Everything guests can wear: what it's called, what it costs and which of its colors can be changed. It's only data, for both
 * sides. How a thing looks is in `scripts/avatars/items/<slot>/<id>.py`, and what it hides or pushes away is in its model's file.
 * A new thing needs a line here and a model. An id is saved with players: never rename one or give it to something else.
 */
import { COLORS_OF } from "./palettes.js";

/** Where things are worn, in the order the wardrobe shows them. One thing fits in each. */
export const SLOTS = ["hair", "headwear", "face", "top", "pants", "shoes", "clip", "eyes", "ears", "neck", "back", "hand"] as const;
export type Slot = typeof SLOTS[number];
/** Nobody goes without these. */
export const NEEDED: readonly Slot[] = ["face", "top", "pants", "shoes"];

/** The colors of a thing. What each one paints is up to the thing: `parts` names them for the wardrobe. */
export const CHANNELS = ["primary", "secondary", "accent", "detail"] as const;
export type Channel = typeof CHANNELS[number];

export interface Wear {
  id: string;
  slot: Slot;
  name: string;
  /** In coins, paid once. 0 is there for everyone. */
  price: number;
  /** The colors that can be changed, as they come: what it is, and the color. */
  colors: Partial<Record<Channel, readonly [part: string, color: number]>>;
}

const RED = 0xad3845, CREAM = 0xffe3c0, CHARCOAL = 0x353141, NAVY = 0x2c3563, TEAL = 0x2a8c86, LAVENDER = 0xa274dc, DENIM = 0x4a6aa8, GOLD = 0xf2b544, OLIVE = 0x6b7040, SAND = 0xb08760,
  BROWN = 0x6a4433, WHITE = 0xf3ece6, BLACK = 0x26222f, PINK = 0xe8769f, SKY = 0x6fb4e8, GREEN = 0x4e9d5b, ORANGE = 0xe58a3c, GRAY = 0x8b8698, SILVER = 0xb9bccb, DARK_HAIR = 0x3a2a2c, BLOND = 0xe2b266;

const hair = (id: string, name: string, price: number, color: number, more: Wear["colors"] = {}): Wear => ({ id, slot: "hair", name, price, colors: { primary: ["Hair", color], ...more } });
const face = (id: string, name: string): Wear => ({ id, slot: "face", name, price: 0, colors: {} });
const wear = (slot: Slot) => (id: string, name: string, price: number, colors: Wear["colors"]): Wear => ({ id, slot, name, price, colors });
const [headwear, top, pants, shoes, clip, eyes, ears, neck, back, hand] = (["headwear", "top", "pants", "shoes", "clip", "eyes", "ears", "neck", "back", "hand"] as const).map(wear);

const LIST: Wear[] = [
  hair("hair-swept", "Swept hair", 0, DARK_HAIR), hair("hair-messy", "Short messy hair", 0, 0x7a4a32), hair("hair-curls", "Short curls", 0, 0x4a2f2a),
  hair("hair-bob-bangs", "Rounded bob with bangs", 0, LAVENDER), hair("hair-ponytail", "High ponytail", 0, BLOND, { secondary: ["Hair tie", RED] }),
  hair("hair-side-part", "Side part", 40, 0x5a3a2c), hair("hair-pixie", "Short pixie cut", 40, 0xc8553d), hair("hair-slicked", "Slicked back", 40, 0x26222b), hair("hair-bob", "Classic bob", 40, 0x3a2a2c),
  hair("hair-undercut", "Undercut", 80, 0x8a8494, { secondary: ["Shaved sides", 0x4a4552] }), hair("hair-spiky", "Spiky hair", 80, 0xe2b266), hair("hair-long-straight", "Long straight hair", 80, 0x2b2233), hair("hair-long-wavy", "Long wavy hair", 80, 0x9a4a35),
  hair("hair-afro", "Curly afro", 80, 0x33242a), hair("hair-buns", "Double buns", 80, PINK, { secondary: ["Hair ties", CREAM] }), hair("hair-braids", "Braided hair", 150, 0x6e4630, { secondary: ["Hair ties", TEAL] }),
  hair("hair-curtain", "Curtain bangs", 40, 0x6a4433), hair("hair-mullet", "Mullet", 80, 0x8a5a3a), hair("hair-top-knot", "Top knot", 80, 0x2b2233, { secondary: ["Hair tie", RED] }),
  hair("hair-twintails", "Twintails", 80, SKY, { secondary: ["Hair ties", PINK] }), hair("hair-half-up", "Half-up hair", 80, 0xb0603c, { secondary: ["Hair tie", CREAM] }), hair("hair-locs", "Locs", 150, 0x3a2a2c),

  headwear("hat-beanie", "Beanie", 0, { primary: ["Knit", 0x3b3a5c] }), headwear("hat-sprout", "Sprout", 0, { primary: ["Leaves", 0x6cc05a] }),
  headwear("hat-cap", "Baseball cap", 40, { primary: ["Cap", NAVY], secondary: ["Visor", NAVY], accent: ["Button", WHITE] }), headwear("hat-moon-cap", "Moon cap", 80, { primary: ["Cap", RED], secondary: ["Visor", CREAM], accent: ["Moon", CREAM] }),
  headwear("hat-bucket", "Bucket hat", 40, { primary: ["Hat", CREAM], secondary: ["Band", SAND] }), headwear("hat-beret", "Beret", 40, { primary: ["Felt", RED] }),
  headwear("hat-cowboy", "Cowboy hat", 150, { primary: ["Felt", SAND], secondary: ["Band", BROWN], accent: ["Buckle", GOLD] }), headwear("hat-wizard", "Wizard hat", 300, { primary: ["Hat", 0x4a3a8c], secondary: ["Band", GOLD], accent: ["Stars", GOLD] }),
  headwear("hat-crown", "Small crown", 300, { primary: ["Gold", GOLD], secondary: ["Gems", RED] }), headwear("hat-astronaut", "Astronaut helmet", 300, { primary: ["Shell", WHITE], secondary: ["Stripe", TEAL], accent: ["Pads", GRAY] }),
  headwear("hat-cat", "Cat-ear beanie", 80, { primary: ["Knit", PINK], secondary: ["Inner ears", CREAM] }), headwear("hat-sun", "Sun hat", 80, { primary: ["Straw", 0xe2c48a], secondary: ["Ribbon", RED] }),
  headwear("hat-top-hat", "Top hat", 150, { primary: ["Felt", BLACK], secondary: ["Band", RED] }),

  face("face-friendly", "Friendly"), face("face-happy", "Happy"), face("face-relaxed", "Relaxed"), face("face-confident", "Confident"), face("face-shy", "Shy"),
  face("face-sleepy", "Sleepy"), face("face-surprised", "Surprised"), face("face-playful", "Playful"), face("face-serious", "Serious"), face("face-curious", "Curious"),

  top("top-tee", "Basic T-shirt", 0, { primary: ["Shirt", WHITE], secondary: ["Collar", WHITE] }), top("top-striped", "Striped T-shirt", 0, { primary: ["Shirt", TEAL], secondary: ["Stripe", CREAM] }),
  top("top-hoodie", "Basic hoodie", 0, { primary: ["Hoodie", SKY], secondary: ["Inside", 0x4c86b8], accent: ["Drawstrings", WHITE] }),
  top("top-moon-hoodie", "Moon hoodie", 0, { primary: ["Hoodie", RED], secondary: ["Inside", 0x7a2733], accent: ["Drawstrings", CREAM], detail: ["Moon", CREAM] }),
  top("top-sweater", "Crewneck sweater", 0, { primary: ["Sweater", CREAM], secondary: ["Cuffs", CREAM] }),
  top("top-oversized", "Oversized T-shirt", 40, { primary: ["Shirt", CHARCOAL], secondary: ["Print", ORANGE] }), top("top-moon-tee", "Moon T-shirt", 40, { primary: ["Shirt", NAVY], secondary: ["Moon", GOLD] }),
  top("top-zip-hoodie", "Zip hoodie", 80, { primary: ["Hoodie", GREEN], secondary: ["Shirt", WHITE], accent: ["Zip", SILVER] }), top("top-knit", "Knitted sweater", 80, { primary: ["Wool", ORANGE], secondary: ["Pattern", CREAM] }),
  top("top-turtleneck", "Turtleneck", 40, { primary: ["Knit", 0x6a3f74] }), top("top-cardigan", "Cardigan", 80, { primary: ["Wool", SAND], secondary: ["Shirt", WHITE], accent: ["Buttons", BROWN] }),
  top("top-denim", "Denim jacket", 80, { primary: ["Denim", DENIM], secondary: ["Shirt", WHITE], accent: ["Buttons", GOLD] }),
  top("top-varsity", "Varsity jacket", 150, { primary: ["Jacket", NAVY], secondary: ["Sleeves", CREAM], accent: ["Letter", CREAM], detail: ["Stripes", CREAM] }),
  top("top-bomber", "Bomber jacket", 150, { primary: ["Jacket", OLIVE], secondary: ["Lining", ORANGE], accent: ["Zip", SILVER] }),
  top("top-space", "Space explorer jacket", 300, { primary: ["Jacket", WHITE], secondary: ["Panels", ORANGE], accent: ["Badge", TEAL], detail: ["Straps", CHARCOAL] }),
  top("top-cosmic", "Cosmic oversized hoodie", 300, { primary: ["Hoodie", 0x3d2f7a], secondary: ["Inside", PINK], accent: ["Drawstrings", CREAM], detail: ["Planets", GOLD] }),
  top("top-polo", "Polo shirt", 40, { primary: ["Shirt", GREEN], secondary: ["Collar", CREAM], accent: ["Buttons", WHITE] }),
  top("top-flannel", "Open flannel shirt", 80, { primary: ["Flannel", RED], secondary: ["Shirt", CREAM], accent: ["Checks", BLACK] }),
  top("top-sailor", "Sailor sweater", 80, { primary: ["Sweater", WHITE], secondary: ["Collar", NAVY], accent: ["Scarf", RED] }),
  top("top-raincoat", "Raincoat", 150, { primary: ["Coat", GOLD], secondary: ["Lining", NAVY], accent: ["Snaps", WHITE] }),
  top("top-puffer", "Puffer jacket", 150, { primary: ["Jacket", SKY], secondary: ["Yoke", NAVY], accent: ["Zip", SILVER] }),
  top("top-duffel", "Duffel coat", 300, { primary: ["Wool", 0x8a5a3a], secondary: ["Lining", CREAM], accent: ["Toggles", SAND] }),

  pants("pants-jeans", "Classic jeans", 0, { primary: ["Denim", DENIM], secondary: ["Stitching", SAND] }), pants("pants-wide", "Wide-leg jeans", 0, { primary: ["Denim", NAVY], secondary: ["Hems", 0x4a568c] }),
  pants("pants-joggers", "Joggers", 0, { primary: ["Pants", CHARCOAL], secondary: ["Drawstring", CREAM] }), pants("pants-shorts", "Shorts", 0, { primary: ["Shorts", SAND], secondary: ["Hems", 0xe0b37c] }),
  pants("pants-cuffed", "Cuffed jeans", 40, { primary: ["Denim", 0x3c5a94], secondary: ["Cuffs", 0x8ea6d4] }), pants("pants-chinos", "Chinos", 40, { primary: ["Cotton", 0xc9a578], secondary: ["Belt", BROWN] }),
  pants("pants-sweat", "Sweatpants", 40, { primary: ["Pants", GRAY], secondary: ["Stripes", WHITE] }), pants("pants-cargo-shorts", "Cargo shorts", 40, { primary: ["Shorts", OLIVE], secondary: ["Flaps", SAND] }),
  pants("pants-cargo", "Cargo pants", 80, { primary: ["Pants", OLIVE], secondary: ["Flaps", SAND] }), pants("pants-space", "Space explorer pants", 150, { primary: ["Suit", WHITE], secondary: ["Knee pads", ORANGE], accent: ["Rings", GRAY] }),
  pants("pants-basketball", "Basketball shorts", 40, { primary: ["Shorts", ORANGE], secondary: ["Stripes", WHITE] }), pants("pants-corduroy", "Corduroy pants", 80, { primary: ["Corduroy", BROWN], secondary: ["Hems", SAND] }),
  pants("pants-flared", "Flared jeans", 80, { primary: ["Denim", 0x5a78b0], secondary: ["Stitching", GOLD] }), pants("pants-parachute", "Parachute pants", 150, { primary: ["Nylon", GRAY], secondary: ["Straps", BLACK] }),

  shoes("shoes-sneakers", "Basic sneakers", 0, { primary: ["Shoe", LAVENDER], secondary: ["Sole", CREAM], accent: ["Laces", CREAM] }), shoes("shoes-high-top", "High-top sneakers", 0, { primary: ["Shoe", RED], secondary: ["Sole and toe", CREAM], accent: ["Laces", CREAM] }),
  shoes("shoes-slip-on", "Slip-on shoes", 0, { primary: ["Shoe", TEAL], secondary: ["Sole", WHITE] }), shoes("shoes-skate", "Skate shoes", 40, { primary: ["Shoe", BLACK], secondary: ["Sole", WHITE], accent: ["Stripe", WHITE] }),
  shoes("shoes-retro", "Retro sneakers", 40, { primary: ["Shoe", CREAM], secondary: ["Sole", SAND], accent: ["Panels", GREEN] }), shoes("shoes-chunky", "Chunky sneakers", 80, { primary: ["Shoe", WHITE], secondary: ["Sole", PINK], accent: ["Panels", SKY] }),
  shoes("shoes-casual-boots", "Casual boots", 80, { primary: ["Leather", SAND], secondary: ["Sole", BROWN], accent: ["Elastic", BLACK] }), shoes("shoes-hiking", "Hiking boots", 80, { primary: ["Leather", BROWN], secondary: ["Sole", 0x3f2b26], accent: ["Laces", GOLD] }),
  shoes("shoes-combat", "Combat boots", 80, { primary: ["Leather", BLACK], secondary: ["Sole", 0x17141d], accent: ["Laces", GRAY] }), shoes("shoes-space", "Space boots", 150, { primary: ["Boot", WHITE], secondary: ["Sole", GRAY], accent: ["Straps", ORANGE] }),
  shoes("shoes-rain", "Rain boots", 40, { primary: ["Rubber", GOLD], secondary: ["Sole", BLACK] }), shoes("shoes-clogs", "Clogs", 40, { primary: ["Clog", GREEN], secondary: ["Strap", CREAM] }),
  shoes("shoes-loafers", "Loafers", 80, { primary: ["Leather", BROWN], secondary: ["Sole", BLACK], accent: ["Buckle", GOLD] }), shoes("shoes-slippers", "Moon slippers", 150, { primary: ["Plush", NAVY], secondary: ["Sole", CREAM], accent: ["Moon", GOLD] }),

  clip("clip-star", "Star hair clip", 0, { primary: ["Star", GOLD] }), clip("clip-moon", "Moon hair clip", 40, { primary: ["Moon", CREAM] }),
  clip("clip-bow", "Bow hair clip", 40, { primary: ["Ribbon", RED] }), clip("clip-comet", "Comet hair clip", 300, { primary: ["Comet", SKY], secondary: ["Tail", CREAM] }),
  eyes("glasses-round", "Round glasses", 0, { primary: ["Frame", GOLD] }), eyes("glasses-square", "Square glasses", 40, { primary: ["Frame", BLACK] }), eyes("glasses-sun", "Sunglasses", 80, { primary: ["Frame", BLACK] }),
  eyes("glasses-heart", "Heart glasses", 80, { primary: ["Frame", PINK] }),
  ears("ears-headphones", "Headphones", 0, { primary: ["Headband", CHARCOAL], secondary: ["Cushions", TEAL] }), ears("ears-moon-headphones", "Moon headphones", 150, { primary: ["Headband", LAVENDER], secondary: ["Cushions", CREAM], accent: ["Moons", GOLD] }),
  ears("ears-hoops", "Earrings", 40, { primary: ["Metal", GOLD] }), ears("ears-stars", "Star earrings", 80, { primary: ["Stars", GOLD] }),
  ears("ears-muffs", "Earmuffs", 80, { primary: ["Fluff", CREAM], secondary: ["Band", PINK] }),
  neck("neck-scarf", "Scarf", 40, { primary: ["Wool", RED], secondary: ["Stripes", CREAM] }), neck("neck-necklace", "Necklace", 80, { primary: ["Chain", GOLD], secondary: ["Pendant", TEAL] }), neck("neck-bow-tie", "Bow tie", 40, { primary: ["Silk", RED] }),
  neck("neck-tie", "Necktie", 40, { primary: ["Silk", NAVY], secondary: ["Stripes", GOLD] }), neck("neck-star", "Star pendant", 300, { primary: ["Star", GOLD], secondary: ["Chain", SILVER] }),
  back("back-small", "Small backpack", 40, { primary: ["Bag", TEAL], secondary: ["Pocket", 0x216e6a], accent: ["Buckles", CREAM] }), back("back-moon", "Moon backpack", 150, { primary: ["Bag", CREAM], secondary: ["Flap", LAVENDER], accent: ["Moon", GOLD] }),
  back("back-space", "Space backpack", 300, { primary: ["Pack", WHITE], secondary: ["Tanks", GRAY], accent: ["Stripes", ORANGE] }), back("back-astronaut", "Floating astronaut", 300, { primary: ["Suit", WHITE], secondary: ["Pack", ORANGE] }),
  back("back-cape", "Cape", 150, { primary: ["Cape", RED], secondary: ["Lining", GOLD], accent: ["Clasp", GOLD] }),
  back("back-planet", "Orbiting planet", 300, { primary: ["Planet", ORANGE], secondary: ["Ring", CREAM] }),
  back("back-jetpack", "Jetpack", 300, { primary: ["Flame", ORANGE], secondary: ["Pack", SILVER], accent: ["Nozzles", CHARCOAL] }),
  hand("hand-wristband", "Wristband", 40, { primary: ["Band", ORANGE], secondary: ["Stripe", WHITE] }), hand("hand-watch", "Smartwatch", 80, { primary: ["Strap", BLACK] }),
  hand("hand-beads", "Beaded bracelet", 40, { primary: ["Beads", TEAL], secondary: ["Other beads", PINK] }),
];
/** Accessories with small moving lights: `src/client/avatarEffects.ts` draws them. */
export const WITH_EFFECT = ["clip-comet", "neck-star", "back-planet", "back-jetpack"] as const;
export const WARDROBE: Readonly<Record<string, Wear>> = Object.fromEntries(LIST.map((w) => [w.id, w]));
export const isWear = (id: unknown): id is string => typeof id === "string" && Object.hasOwn(WARDROBE, id);
/** What there is for a slot, cheapest first. */
export const wearFor = (slot: Slot): Wear[] => LIST.filter((w) => w.slot === slot);
/** Whether someone can wear this. `bought` is what they paid for: the one place that decides it. */
export const owns = (bought: readonly string[], id: string) => WARDROBE[id].price === 0 || bought.includes(id);
/** The colors a part of a thing can have. */
export const colorsFor = (id: string, channel: Channel): readonly number[] => {
  const own = WARDROBE[id].colors[channel]?.[1], all = WARDROBE[id].slot === "hair" && WARDROBE[id].colors[channel]?.[0] !== "Hair ties" && WARDROBE[id].colors[channel]?.[0] !== "Hair tie" ? COLORS_OF.hair : COLORS_OF.cloth;
  return own === undefined ? [] : all.includes(own) ? all : [own, ...all];
};
