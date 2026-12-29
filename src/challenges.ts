import { PLAY_ASK_SECONDS, PLAY_NO_SECONDS } from "./shared/together.js";

interface Floor {
  player(guest: string): string | undefined;
  name(guest: string): string;
  /** Why this guest can't sit down for a match now, or null. */
  busy(guest: string): string | null;
  /** Why there is nowhere to play at all here, or null. */
  noTable(): string | null;
  send(guest: string, type: string, data: unknown): void;
  after(seconds: number, job: () => void): void;
}

/** Guests asking each other for a match on one floor. Nothing of it is saved. */
export class Challenges {
  /** By who asked. */
  private asks = new Map<string, { to: string; player: string; other: string }>();
  private refused = new Map<string, number>();
  seconds = PLAY_ASK_SECONDS;
  constructor(private floor: Floor) {}

  private tell(guest: string, other: string, reason: string) { this.floor.send(guest, "playRefused", { guest: other, reason }); }

  /** Asks someone. Answers the ask that was accepted when they had asked the same. */
  ask(from: string, to: unknown, now = Date.now()): [string, string] | null {
    const { floor } = this;
    if (typeof to !== "string" || from === to || !floor.player(from)) { return null; }
    if (!floor.player(to)) { this.tell(from, to, "They just left"); return null; }
    if (floor.player(from) === floor.player(to)) { this.tell(from, to, "That's you, in another window"); return null; }
    const back = this.asks.get(to);
    if (back?.to === from) { return this.answer(from, to, true, now); }
    const why = floor.noTable() ?? floor.busy(from) ?? (floor.busy(to) ? `${floor.name(to)} is busy right now` : null);
    if (why) { this.tell(from, to, why); return null; }
    if ((this.refused.get(`${from} ${to}`) ?? 0) > now) { this.tell(from, to, `${floor.name(to)} isn't up for a match right now. Ask again in a bit`); return null; }
    for (const [asker, ask] of this.asks) {
      if (ask.to === to && asker !== from) { this.tell(from, to, `${floor.name(to)} is being asked by someone else`); return null; }
      if (asker === from && ask.to !== to) { this.cancel(from); }
    }
    const ask = { to, player: floor.player(from)!, other: floor.player(to)! };
    this.asks.set(from, ask);
    floor.send(to, "playAsk", { guest: from, name: floor.name(from) });
    floor.after(this.seconds, () => {
      if (this.asks.get(from) !== ask) { return; }
      this.asks.delete(from);
      floor.send(to, "playAskOver", { guest: from });
      this.tell(from, to, `${floor.name(to)} didn't answer`);
    });
    return null;
  }

  /** Returns who plays whom, when they said yes. */
  answer(guest: string, from: unknown, yes: boolean, now = Date.now()): [string, string] | null {
    if (typeof from !== "string") { return null; }
    const { floor } = this, ask = this.asks.get(from);
    if (ask?.to !== guest || floor.player(from) !== ask.player || floor.player(guest) !== ask.other) {
      if (yes) { this.tell(guest, from, "That was too long ago. Ask them yourself"); }
      return null;
    }
    this.asks.delete(from);
    floor.send(guest, "playAskOver", { guest: from });
    if (yes) { return [from, guest]; }
    this.refused.set(`${from} ${guest}`, now + PLAY_NO_SECONDS * 1000);
    this.tell(from, guest, `${floor.name(guest)} doesn't want to play now`);
    return null;
  }

  /** Ends every ask from or to this guest. */
  cancel(guest: string) {
    for (const [from, { to }] of this.asks) {
      if (from !== guest && to !== guest) { continue; }
      this.asks.delete(from);
      if (from === guest) { this.floor.send(to, "playAskOver", { guest }); }
      else { this.floor.send(guest, "playAskOver", { guest: from }); this.tell(from, guest, `${this.floor.name(guest)} is busy right now`); }
    }
  }

  forget(guest: string) {
    this.cancel(guest);
    for (const pair of this.refused.keys()) { if (pair.split(" ").includes(guest)) { this.refused.delete(pair); } }
  }
}
