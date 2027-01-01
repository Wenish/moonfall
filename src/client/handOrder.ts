/** How far a card that was already held above the hand has to move up or down before it's over the table, in UI pixels. */
const LIFT = 30;

/** The place in the hand for a card whose middle is at `x`. The row's own middle is `middle`, and its places are `gap` apart. */
export function slotAt(x: number, middle: number, gap: number, count: number): number {
  if (count < 2) { return 0; }
  return Math.max(0, Math.min(count - 1, Math.round((x - middle) / gap + (count - 1) / 2)));
}

/** Puts a card at a place among the `shown` ones, in `cards` itself. The others keep their order, also those not shown. Returns whether it moved. */
export function moveCard<T>(cards: T[], card: T, slot: number, shown: readonly T[]): boolean {
  const from = cards.indexOf(card);
  if (from === -1 || shown.indexOf(card) === slot) { return false; }
  const next = shown.filter((c) => c !== card)[slot];
  cards.splice(from, 1);
  cards.splice(next === undefined ? cards.length : cards.indexOf(next), 0, card);
  return true;
}

/** Puts `cards` back in the order they had `before`. New ones stay on the right, and those that are gone don't matter. */
export function restoreOrder<T>(cards: T[], before: readonly T[]) {
  const place = (card: T) => { const i = before.indexOf(card); return i === -1 ? before.length : i; };
  cards.sort((a, b) => place(a) - place(b));
}

/**
 * Whether a held card is over the table, where it's played, or over the hand, where it's sorted. Below `line` is always the hand.
 * A card that's enlarged reaches above it: taken there, it has to go up or down first, so moving it sideways doesn't play it.
 */
export function overTable(y: number, line: number, from: number, was: boolean): boolean {
  return y <= line && (was || Math.abs(y - from) > LIFT);
}
