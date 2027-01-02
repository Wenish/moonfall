import { DOCK, findGear, gearOwner, type Action, type Match } from "./rules.js";

/**
 * What a player aims at right now, for everyone else at the table. `monster` or `gear` is what they aim with, neither is a card of their hand:
 * which one stays their secret. `target` is a monster, `moon` a moon.
 */
export interface Pointing { monster?: number; gear?: number; target?: number; moon?: number; }
/** With who does it. Without a target or a moon they stopped. */
export interface SeenPointing extends Pointing { seat: number; crew?: number; }

const isId = (value: unknown): value is number => Number.isInteger(value);

/** Reads what a client says its player aims at, and leaves out everything else. Null if it makes no sense. */
export function readPointing(data: any, match: Match, seat: number): Pointing | null {
  const { monster, gear, target, moon } = data ?? {}, from = isId(gear) ? { gear } : isId(monster) ? { monster } : {};
  if (isId(gear)) { const g = findGear(match, gear); if (!g || gearOwner(match, g) !== seat) { return null; } }
  else if (isId(monster) && match.monsters.find((m) => m.id === monster)?.owner !== seat) { return null; }
  if (isId(target)) { return match.monsters.some((m) => m.id === target) ? { ...from, target } : null; }
  return isId(moon) && match.moons[moon] ? { ...from, moon } : null;
}

/** What somebody about to do this would aim at, or null if it takes no aim. */
export function pointingOf(action: Action): Pointing | null {
  if (action.type === "move") { return action.to === DOCK ? null : { monster: action.monster, moon: action.to }; }
  if (action.type === "play") { return action.monster !== undefined ? { target: action.monster } : action.moon !== undefined ? { moon: action.moon } : null; }
  if (action.type === "equip") { return { gear: action.gear, target: action.monster }; }
  if (action.type !== "activate" || action.target === undefined) { return null; }
  return { ...(action.gear !== undefined ? { gear: action.gear } : { monster: action.monster }), target: action.target };
}
