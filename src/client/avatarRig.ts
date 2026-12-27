/** Written by `npm run avatars body` from scripts/avatars/kit: the bones of every guest and the lists its files count in. Sizes are the café's. */
export const BONES: readonly (readonly [name: string, parent: number, at: readonly [number, number, number]])[] = [
  ["hips", -1, [0, 0.2716, 0]],
  ["chest", 0, [0, 0.3534, 0]],
  ["head", 1, [0, 0.5254, 0]],
  ["armL", 1, [0.1042, 0.452, 0]],
  ["foreL", 3, [0.1469, 0.3748, 0.0044]],
  ["handL", 4, [0.1906, 0.296, 0.0089]],
  ["thighL", 0, [0.0763, 0.2716, 0]],
  ["shinL", 6, [0.0763, 0.1786, 0]],
  ["footL", 7, [0.0763, 0.093, 0]],
  ["eyeL", 2, [0.0837, 0.6538, 0.186]],
  ["armR", 1, [-0.1042, 0.452, 0]],
  ["foreR", 10, [-0.1469, 0.3748, 0.0044]],
  ["handR", 11, [-0.1906, 0.296, 0.0089]],
  ["thighR", 0, [-0.0763, 0.2716, 0]],
  ["shinR", 13, [-0.0763, 0.1786, 0]],
  ["footR", 14, [-0.0763, 0.093, 0]],
  ["eyeR", 2, [-0.0837, 0.6538, 0.186]],
  ["tail", 2, [0, 0.744, -0.1767]],
  ["back", 1, [0, 0.465, -0.1116]],
  ["hem", 0, [0, 0.2511, 0]],
];
/** The way an arm hangs, down from its shoulder, on the side of +x. */
export const ARM = [0.4842, -0.8735, 0.0499] as const;
/** How far from the shoulder the wrist and the middle of the hand are. */
export const WRIST = 0.1442, HAND = 0.1786;
export const REGIONS = ["head", "neck", "torso", "upperArm", "foreArm", "hand", "hip", "thigh", "shin", "foot"] as const;
export const PAINTS = ["skin", "primary", "secondary", "accent", "detail", "ink", "white", "mouth", "tongue", "gold", "silver", "glass", "cyan", "warm", "brow", "leaf", "wood", "dark"] as const;
export const FINISHES = ["skin", "hair", "cloth", "rubber", "vinyl", "metal", "eye", "glass", "glow"] as const;
