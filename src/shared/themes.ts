import { CARDS, type Card, type Trigger } from "./cards.js";
import { CHARMS } from "./charms.js";

/** What a deck in The Long Night can be built around. After a fight, one of the cards comes from the theme it has most of. */
export type Theme = "gear" | "weaken" | "fall" | "tricks" | "grow" | "move";
/** As in "The first one fits your Tricks". */
export const THEMES: Record<Theme, string> = { gear: "Gear", weaken: "Weaken", fall: "fallen monsters", tricks: "Tricks", grow: "Boosts", move: "moves" };

const on = ({ trigger }: Card, ...triggers: Trigger[]) => triggers.includes(trigger);
const FITS: Record<Theme, (card: Card, text: string) => boolean> = {
  gear: (card, text) => card.type === "gear" || /\bGears?\b/.test(text),
  weaken: (_card, text) => /\{weaken/.test(text),
  fall: (card, text) => on(card, "destroyed", "mourning") || !!card.action?.sacrifice || !!card.abilities?.legacy || /Destroy 1 of your|last (lost )?monster/.test(text),
  tricks: (card, text) => card.type === "trick" || on(card, "casting", "reacting") || /\bTricks?\b/.test(text),
  grow: (card, text) => /\{boost|\bBoosts\b/.test(text) || !!card.abilities?.grow,
  move: (card, text) => on(card, "moving", "attacking") || !!card.abilities?.drift || /\{ready/.test(text),
};
const known = new Map<string, Theme[]>();
/** The themes a card goes with. Many have none. */
export function themesOf(id: string): Theme[] {
  const card = CARDS[id], text = `${card.effect} ${card.action?.effect ?? ""}`;
  if (!known.has(id)) { known.set(id, (Object.keys(FITS) as Theme[]).filter((theme) => FITS[theme](card, text))); }
  return known.get(id);
}

/** Every deck has a few Tricks, so each says less about it. A charm says more than a card. */
const TRICK = 0.6, CHARM = 2;
/** With less than this, a deck has no direction yet. */
const LEAST = 3;
/** What a deck with these charms is built around, or null. */
export function leaning(deck: string[], charms: string[]): Theme | null {
  const sums = { gear: 0, weaken: 0, fall: 0, tricks: 0, grow: 0, move: 0 };
  for (const id of deck) { for (const theme of themesOf(id)) { sums[theme] += theme === "tricks" && CARDS[id].type === "trick" ? TRICK : 1; } }
  for (const id of charms) { for (const theme of CHARMS[id]?.themes ?? []) { sums[theme] += CHARM; } }
  const [theme, most] = (Object.entries(sums) as [Theme, number][]).reduce((best, next) => (next[1] > best[1] ? next : best));
  return most >= LEAST ? theme : null;
}
