/**
 * What a guest looks like: a body, a skin and one thing for each slot, with its colors. It's saved in the profile as it is, and
 * sent to everyone as a short text. Whatever comes from a client or an old save goes through `cleanLook`, which keeps only what
 * is in the catalog, so nothing here can be broken by a thing that's gone or a color that never was one.
 */
import { SKINS } from "./palettes.js";
import { CHANNELS, NEEDED, SLOTS, WARDROBE, colorsFor, isWear, owns, wearFor, type Channel, type Slot } from "./wardrobe.js";

export const BODIES = ["masculine", "feminine"] as const;
export type Body = typeof BODIES[number];
/** `colors` has only what isn't as it comes. */
export interface Worn { id: string; colors?: Partial<Record<Channel, number>>; }
export interface Look { version: 1; body: Body; skin: number; wear: Partial<Record<Slot, Worn>>; }

const VERSION = 1;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The color a part of a thing has on someone. */
export const colorOf = ({ id, colors }: Worn, channel: Channel): number | undefined => colors?.[channel] ?? WARDROBE[id].colors[channel]?.[1];

/** One thing, if it's real and belongs there, with the colors that are. */
function cleanWorn(slot: Slot, value: unknown): Worn | null {
  if (!isObject(value) || !isWear(value.id) || WARDROBE[value.id].slot !== slot) { return null; }
  const { id } = value, colors: Worn["colors"] = {};
  for (const channel of CHANNELS) {
    const color = isObject(value.colors) ? value.colors[channel] : undefined;
    if (typeof color === "number" && color !== WARDROBE[id].colors[channel]?.[1] && colorsFor(id, channel).includes(color)) { colors[channel] = color; }
  }
  return Object.keys(colors).length ? { id, colors } : { id };
}

/** The same look in the newest version, made of real things only. What's missing comes from `otherwise`. */
export function cleanLook(value: unknown, otherwise: Look = STARTERS[0]): Look {
  // a later version goes here first: take what version 1 had and return it in the new shape
  const from = isObject(value) ? value : {}, worn = isObject(from.wear) ? from.wear : null, wear: Look["wear"] = {};
  for (const slot of SLOTS) {
    const thing = worn ? cleanWorn(slot, worn[slot]) : otherwise.wear[slot] ?? null;
    if (thing) { wear[slot] = thing; } else if (NEEDED.includes(slot)) { wear[slot] = otherwise.wear[slot]; }
  }
  return {
    version: VERSION, wear,
    body: BODIES.includes(from.body as Body) ? from.body as Body : otherwise.body,
    skin: SKINS.includes(from.skin as never) ? from.skin as number : otherwise.skin,
  };
}

/** The things in a look someone doesn't have yet. */
export const missing = (look: Look, bought: readonly string[]): string[] => Object.values(look.wear).map(({ id }) => id).filter((id) => !owns(bought, id));

const hex = (color: number) => color.toString(16).padStart(6, "0");
/** A look as a short text, for the room's state. */
export function packLook({ body, skin, wear }: Look): string {
  const things = SLOTS.flatMap((slot) => {
    const worn = wear[slot];
    if (!worn) { return []; }
    const colors = CHANNELS.map((channel) => (worn.colors?.[channel] === undefined ? "" : hex(worn.colors[channel]))).join(",").replace(/,+$/, "");
    return [colors ? `${worn.id}:${colors}` : worn.id];
  });
  return [VERSION, body, hex(skin), ...things].join(" ");
}
/** Reads such a text. What it doesn't know is left out. */
export function readLook(text: string): Look {
  const [, body, skin, ...things] = text.split(" "), wear: Record<string, unknown> = {};
  for (const thing of things) {
    const [id, colors = ""] = thing.split(":");
    if (!isWear(id)) { continue; }
    const each = colors.split(",");
    wear[WARDROBE[id].slot] = { id, colors: Object.fromEntries(CHANNELS.flatMap((channel, i) => (each[i] ? [[channel, parseInt(each[i], 16)]] : []))) };
  }
  return cleanLook({ body, skin: parseInt(skin, 16), wear });
}

const outfit = (body: Body, skin: number, ...things: (string | [string, Partial<Record<Channel, number>>])[]): Look => {
  const wear: Look["wear"] = {};
  for (const thing of things) {
    const [id, colors] = typeof thing === "string" ? [thing, undefined] : thing;
    wear[WARDROBE[id].slot] = colors ? { id, colors } : { id };
  }
  return { version: VERSION, body, skin, wear };
};
/** What guests wear before they choose for themselves, all of it free. The first two are the measure for everything else: Documentation/AvatarArt. */
export const STARTERS: readonly Look[] = [
  outfit("masculine", 0xb97858, "hair-swept", "face-friendly", "top-moon-hoodie", "pants-joggers", "shoes-high-top"),
  outfit("feminine", 0xf0a886, "hair-bob-bangs", "face-friendly", "top-striped", "pants-wide", "shoes-sneakers", "clip-star"),
  outfit("masculine", 0x5b3529, "hair-curls", "face-happy", "top-sweater", "pants-jeans", ["shoes-high-top", { primary: 0x2a8c86 }], "glasses-round"),
  outfit("feminine", 0xf8cfae, "hair-ponytail", "face-confident", ["top-hoodie", { primary: 0xe8769f, secondary: 0x71365e }], "pants-shorts", ["shoes-slip-on", { primary: 0xf3ece6 }]),
  outfit("masculine", 0xf3b994, "hair-messy", "face-relaxed", ["top-tee", { primary: 0xf2b544, secondary: 0xf2b544 }], "pants-jeans", ["shoes-sneakers", { primary: 0x3f78e0 }], "hat-beanie"),
  outfit("feminine", 0x8d5338, ["hair-curls", { primary: 0x26222b }], "face-friendly", ["top-striped", { primary: 0xa274dc }], ["pants-joggers", { primary: 0x5a5566 }], "shoes-slip-on", "ears-headphones"),
  outfit("feminine", 0xffe0c8, ["hair-bob-bangs", { primary: 0xa8452f }], "face-curious", ["top-sweater", { primary: 0x4e9d5b, secondary: 0x4e9d5b }], ["pants-wide", { primary: 0xb08760 }], ["shoes-high-top", { primary: 0x353141 }]),
  outfit("masculine", 0xe0a070, ["hair-swept", { primary: 0x36b3b0 }], "face-playful", ["top-hoodie", { primary: 0x353141, secondary: 0x3fc6b4 }], ["pants-shorts", { primary: 0x2c3563 }], ["shoes-sneakers", { primary: 0xe58a3c }], "hat-sprout"),
];

/** A look put together by chance from what someone owns. `random` gives 0 to 1. */
export function randomLook(bought: readonly string[], random: () => number): Look {
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)], wear: Look["wear"] = {};
  /** How often each slot stays empty. */
  const none: Partial<Record<Slot, number>> = { hair: 0.04, headwear: 0.65, clip: 0.75, eyes: 0.7, ears: 0.75, neck: 0.75, back: 0.75, hand: 0.75 };
  for (const slot of SLOTS) {
    const all = wearFor(slot).filter(({ id }) => owns(bought, id));
    if (!all.length || random() < (none[slot] ?? 0)) { continue; }
    const { id, colors } = pick(all), own: Worn["colors"] = {};
    for (const channel of CHANNELS) { if (colors[channel] && random() < (slot === "hair" ? 0.8 : 0.5)) { own[channel] = pick(colorsFor(id, channel)); } }
    wear[slot] = { id, colors: own };
  }
  return cleanLook({ body: pick(BODIES), skin: pick(SKINS), wear });
}
