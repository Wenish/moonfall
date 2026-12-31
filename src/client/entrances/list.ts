import { ECHOES } from "./echoes.js";
import { CAFE } from "./cafe.js";
import { CINDRA } from "./cindra.js";
import type { Entrance } from "./craft.js";
import { MOSSHARA } from "./mosshara.js";
import { NOCTHRA } from "./nocthra.js";
import { OUTLAWS } from "./scenes.js";
import { VITRIX } from "./vitrix.js";

/** Everyone who has an entrance of their own, by card. Another picture of a card has the same one. */
export const ENTRANCES: Record<string, Entrance> = { ...CINDRA, ...VITRIX, ...MOSSHARA, ...NOCTHRA, ...CAFE, ...OUTLAWS, ...ECHOES };
