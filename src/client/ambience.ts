import { AMBIENT_QUIET, CAFE_CHATTER, CAFE_COUNTER, SOUNDS, type Sound, type SoundId } from "./soundConfig.js";

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Spatial mix for behind-the-counter sounds based on where the listener stands in the café. */
export function counterMix(listener: { x: number; z: number }): { gain: number; pan: number; cutoff: number } {
  const { bar, near, falloff, minGain, maxPan, cutoffNear, cutoffFar } = CAFE_COUNTER;
  const cx = clamp(listener.x, bar.minX, bar.maxX);
  const dx = cx - listener.x, dz = bar.z - listener.z;
  const dist = Math.hypot(dx, dz);
  const away = Math.max(0, dist - near);
  const proximity = 1 / (1 + (away / falloff) ** 1.6);
  const gain = minGain + (1 - minGain) * proximity;
  const pan = clamp((dx / Math.max(dist, 2.2)) * maxPan, -maxPan, maxPan);
  const cutoff = cutoffFar + (cutoffNear - cutoffFar) * proximity;
  return { gain, pan, cutoff };
}

/** Cozy conversation level for `players` guests on the floor: silent when alone, smoothly rising and capped at `capPlayers`. */
export function chatterLevel(players: number): number {
  const { capPlayers, maxGain } = CAFE_CHATTER;
  const others = Math.max(0, players - 1);
  if (others <= 0) { return 0; }
  const t = Math.min(1, others / Math.max(1, capPlayers - 1));
  return maxGain * (1 - (1 - t) ** 1.6);
}

/**
 * Decides when the background sounds of `soundConfig.ts` play, those with `every`: one at a time, with quiet after each.
 * Ships keep their time, since they're seen as well. The others wait for a gap that's long enough.
 */
export function createAmbience(seconds: (id: SoundId) => number, random = Math.random) {
  const sounds = (Object.entries(SOUNDS) as [SoundId, Sound][]).filter(([, { every }]) => every)
    .map(([id, { every: [min, max] }]) => ({ id, min, max, wait: random() * max }));
  const ship = sounds.find(({ id }) => id === "spaceship");
  let busy = 0;

  return {
    /** What starts now, if anything. */
    tick(dt: number): SoundId | null {
      busy -= dt;
      for (const sound of sounds) { sound.wait -= dt; }
      const fits = (id: SoundId) => busy <= 0 && seconds(id) + AMBIENT_QUIET <= ship.wait;
      const next = ship.wait <= 0 ? ship : sounds.filter(({ id, wait }) => wait <= 0 && fits(id)).sort((a, b) => a.wait - b.wait)[0];
      if (!next) { return null; }
      next.wait = next.min + random() * (next.max - next.min);
      busy = seconds(next.id) + AMBIENT_QUIET;
      return next.id;
    },
  };
}
