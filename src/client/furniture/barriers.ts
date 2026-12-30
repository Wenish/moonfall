/** The low walls of the furniture store. The store and the barriers it sells are drawn from these same parts. */
import { SETS, TILE } from "../../shared/furniture.js";
import type { Part, SetModels } from "./kit.js";

export const BARRIER_DARK = 0x2a1f3d;
/** The color of each barrier and of its line of light. */
export const BARRIER_LOOKS: Record<string, { wall: number; light: number }> = {
  "cafe-barrier": { wall: 0x3a2850, light: 0xffb45e },
  "legends-barrier": { wall: 0x2e1a38, light: 0xffd166 },
  "pop-barrier": { wall: 0x8a4a2a, light: 0xff9a3c },
  "loft-barrier": { wall: 0x2c2c3c, light: 0x40e5d0 },
  "cabin-barrier": { wall: 0x3e2c24, light: 0xb4ff6a },
  "frost-barrier": { wall: 0x3a5480, light: 0x5ff0ff },
  "manor-barrier": { wall: 0x3a1c22, light: 0xff8a3c },
  "castle-barrier": { wall: 0x2a2244, light: 0xc070ff },
  "store-barrier": { wall: BARRIER_DARK, light: 0xa66bff },
};

/** A stretch of barrier along X, its middle at `x` and `z`. `sides` are the faces with a line of light. */
export function barrierParts(kind: string, x: number, z: number, long: number, cap = 0, sides = [1]): Part[] {
  const { wall, light } = BARRIER_LOOKS[kind];
  return [
    ["box", wall, [x, 0.3, z], [long, 0.6, 0.4]], ["box", BARRIER_DARK, [x, 0.63, z], [long + cap, 0.08, 0.48]],
    ...sides.flatMap((s): Part[] => [["box", light, [x, 0.54, z + s * 0.21], [long, 0.03, 0.03], undefined, 1.3], ["box", BARRIER_DARK, [x, 0.06, z + s * 0.21], [long, 0.12, 0.04]]]),
  ];
}

const KINDS = [...SETS.map(({ id }) => `${id}-barrier`), "store-barrier"];
/** Where a barrier gate's posts end and its top and panel are hinged. */
export const FLAP_HINGE = 0.3;
const POST = TILE / 2 - FLAP_HINGE, SPAN = FLAP_HINGE * 2 - 0.01;

/** A barrier gate's top, hinged at x = 0 and y = 0, and the panel under it, hinged at x = 0 and z = 0. */
export function flapParts(gate: string): { top: Part[]; panel: Part[] } {
  const { wall, light } = BARRIER_LOOKS[gate.replace(/-gate$/, "")];
  return {
    top: [
      ["box", BARRIER_DARK, [SPAN / 2, 0.04, 0], [SPAN, 0.08, 0.48]], ["box", 0xc08a4a, [0.01, 0.04, 0], [0.04, 0.1, 0.3], undefined, undefined, "metal"],
      ...[1, -1].map((s): Part => ["box", light, [SPAN / 2, 0.04, s * 0.245], [SPAN, 0.025, 0.015], undefined, 1.3]),
    ],
    panel: [
      ["box", wall, [SPAN / 2, 0.3, 0], [SPAN, 0.58, 0.1]],
      ...[1, -1].flatMap((s): Part[] => [["box", light, [SPAN / 2, 0.54, s * 0.06], [SPAN, 0.03, 0.03], undefined, 1.3], ["box", BARRIER_DARK, [SPAN / 2, 0.07, s * 0.06], [SPAN, 0.12, 0.04]]]),
    ],
  };
}

export const BARRIERS: SetModels = {
  models: Object.fromEntries(KINDS.flatMap((kind) => [
    [kind, barrierParts(kind, 0, 0, TILE, 0, [1, -1])],
    [`${kind}-gate`, [-1, 1].flatMap((s) => barrierParts(kind, s * (FLAP_HINGE + POST / 2), 0, POST, 0, [1, -1]))],
  ])),
};
