/** Where things in a dock stand along it, and how far toward the players' edge (+) or the moons (-). */
export interface Spot { x: number; off: number; }

/** Between the energy on one side and the deck on the other, for the middles of what stands there. */
const FROM = -1.3, TO = 1.36;
const MONSTER_GAP = 0.46, GEAR_GAP = 0.34, BETWEEN = 0.42;
/** Gears closer than this stand in a zigzag, so each can still be pointed at. */
const TIGHT = 0.28, ZIGZAG = 0.09;

/**
 * One row for everything in a dock: the monsters, and the Gears to the right of them. In a second row, the Gears were
 * behind the cards in the hand. `near` is 1 for your dock and -1 for theirs, where deck and energy are the other way around.
 */
export function dockRow(monsters: number, gears: number, near: number): { monsters: Spot[]; gears: Spot[] } {
  const wide = Math.max(0, monsters - 1) * MONSTER_GAP + (monsters && gears ? BETWEEN : 0) + Math.max(0, gears - 1) * GEAR_GAP;
  const squeeze = Math.min(1, (TO - FROM) / Math.max(wide, 0.01));
  const [from, to] = near > 0 ? [FROM, TO] : [-TO, -FROM];
  const half = (wide * squeeze) / 2, middle = Math.min(to - half, Math.max(from + half, 0));
  const first = middle - half, firstGear = first + (monsters ? ((monsters - 1) * MONSTER_GAP + BETWEEN) * squeeze : 0);
  const zigzag = GEAR_GAP * squeeze < TIGHT ? ZIGZAG : 0;
  return {
    monsters: Array.from({ length: monsters }, (_, i) => ({ x: first + i * MONSTER_GAP * squeeze, off: 0 })),
    gears: Array.from({ length: gears }, (_, i) => ({ x: firstGear + i * GEAR_GAP * squeeze, off: i % 2 ? zigzag : -zigzag })),
  };
}
