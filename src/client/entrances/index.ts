import type { Vector3 } from "@pixi/3d";
import { CARDS, baseOf } from "../../shared/cards.js";
import { pool, ring } from "../spellBlocks.js";
import type { SoundId } from "../soundConfig.js";
import type { Show } from "../spellStage.js";
import { ENTRANCES, type Entrance, type Place, type Stance } from "./scenes.js";

/** Its entrance, or null if this card just appears. */
export const entranceOf = (card: string): Entrance | null => (ENTRANCES as Record<string, Entrance>)[CARDS[card] ? baseOf(card) : card] ?? null;
/** With less motion, it fades in over this time in a pool of its color. */
const QUIET = 0.7;

export interface Actor {
  /** What to add to how the monster stands, or null once it's just standing there. */
  stance: Stance | null;
  /** Cuts it short: it's attacking or being destroyed. */
  hurry: () => void;
}

type Open = (at: Vector3, stage: (show: Show) => void, follow: () => Vector3 | null) => { end: () => void };
/** `open` starts an effect on the stage of the spells, so an entrance leaves nothing behind, as those don't. */
export function createEntrances(open: Open, quake: (force: number) => void, heard: (sound: SoundId) => void, calm: boolean) {
  const playing = new Set<{ actor: Actor; entrance: Entrance; place: Place; time: number; started: boolean; begin: () => void; end: () => void; ready: () => boolean; waited: number }>();
  const fresh = (): Stance => ({ seen: true, x: 0, y: 0, z: 0, turn: 0, lean: 0, size: 1, shade: null });

  return {
    /** `ready` says when its model is here: until then only its place on the table glows. `foot` is where it stands, null once it's gone. */
    start(card: string, color: number, place: Omit<Place, "quake">, ready: () => boolean, foot: () => Vector3 | null): Actor {
      const entrance = entranceOf(card), actor: Actor = { stance: { ...fresh(), seen: false }, hurry: () => {} };
      const show = { actor, entrance, place: { ...place, quake }, time: 0, started: false, ready, waited: 0, end: () => {}, begin: () => {
        const at = foot();
        if (!at) { return; }
        heard(calm ? "creatureSpawn" : entrance.sound);
        show.end = open(at, (s) => { if (calm) { pool(s, color, 1.2, 0, QUIET); ring(s, color, 1.1, 0, QUIET); } else { entrance.stage(s, show.place); } }, foot).end;
      } };
      actor.hurry = () => { if (playing.delete(show)) { actor.stance = null; } };
      playing.add(show);
      return actor;
    },
    stop() { for (const { actor } of [...playing]) { actor.hurry(); } },
    update(dt: number) {
      for (const show of [...playing]) {
        const { actor, entrance, place } = show;
        if (!show.started) {
          // a model that takes too long just appears
          if (!show.ready() && (show.waited += dt) < 1.5) { continue; }
          show.started = true;
          show.begin();
        }
        const t = show.time += dt;
        if (t >= (calm ? QUIET : entrance.seconds)) { playing.delete(show); actor.stance = null; continue; }
        const stance = Object.assign(actor.stance, fresh());
        if (calm) { stance.size = 0.9 + 0.1 * Math.min(1, t / QUIET); } else { entrance.stance(t, stance, place); }
      }
    },
  };
}
export type Entrances = ReturnType<typeof createEntrances>;
