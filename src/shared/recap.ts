import { CARDS } from "./cards.js";
import { CHARMS } from "./charms.js";
import { other, powerOf, type GameEvent, type Match, type Monster } from "./rules.js";

export interface RecapSide {
  captures: number;
  /** Showdowns this side won: it was left alone on the moon. */
  showdowns: number;
  /** Enemy monsters this side destroyed. */
  defeated: number;
  best: { card: string; look: string; power: number } | null;
}

export interface Recap {
  /** The scores at the end of each round, the first round first. */
  rounds: [number, number][];
  sides: RecapSide[];
  /** How far behind the winner once was. */
  comeback: { seat: number; by: number } | null;
}

const scoresOf = (match: Match): [number, number] => [match.sides[0].score, match.sides[1].score];
const sideOf = (): RecapSide => ({ captures: 0, showdowns: 0, defeated: 0, best: null });

/** Who did the damage to each monster last, -1 when that can't be told. */
function blameOf(events: GameEvent[], clash: boolean): { blame: Map<number, number>; source: number } {
  const blame = new Map<number, number>();
  if (clash) { return { blame, source: -1 }; }
  let source = -1, pending: number[] = [];
  const flush = (seat: number) => {
    for (const id of pending) { blame.set(id, seat); }
    pending = [];
  };
  for (const e of events) {
    switch (e.type) {
      case "play": case "activate": case "equip": case "echo":
        flush(source);
        source = e.seat;
        break;
      case "resolve":
        flush(source);
        source = e.fizzled ? -1 : e.seat;
        break;
      case "trigger":
        // Effects leave their damage before they name themselves. What dying sets off didn't kill the one dying.
        if (e.trigger === "destroyed" || e.trigger === "mourning" || e.ability) { flush(source); break; }
        flush(e.seat);
        break;
      case "charm": {
        const when = CHARMS[e.charm]?.when;
        flush(when === "destroyed" || when === "felled" ? source : e.seat);
        break;
      }
      case "damage":
        pending.push(e.monster);
        break;
      case "showdown": case "clash": case "standoff": case "capture": case "hold": case "dark":
        flush(source);
        source = -1;
        break;
      default:
        break;
    }
  }
  flush(source);
  return { blame, source };
}

/** Follows a match and remembers what happened in it. */
export class RecapRecorder {
  private rounds: [number, number][] = [];
  private sides: RecapSide[] = [sideOf(), sideOf()];
  private behind = [0, 0];
  private round: number;
  private scores: [number, number];
  private monsters: Monster[];
  /** The moon of the showdown going on, -1 without one. */
  private fighting: number;
  private clashing: boolean;

  constructor(match: Match) {
    this.round = Math.max(1, match.round);
    this.scores = scoresOf(match);
    this.monsters = match.monsters.map((m) => ({ ...m }));
    this.fighting = match.showdown?.moon ?? -1;
    this.clashing = !!match.showdown?.done;
    this.note(this.round, this.scores);
    this.score(this.scores);
    this.strongest(match);
  }

  /** `match` is what it is after `events`. */
  observe(match: Match, events: GameEvent[], wasMonsters?: readonly Monster[]): void {
    const before = new Map<number, Monster>();
    for (const m of wasMonsters ?? this.monsters) { before.set(m.id, m); }
    for (const e of events) {
      if (e.type === "play" && e.monster !== undefined && e.gear === undefined && CARDS[e.card]?.type === "monster" && !before.has(e.monster)) {
        before.set(e.monster, { id: e.monster, owner: e.seat } as Monster);
      }
      if (e.type === "capture" && this.sides[e.seat]) { this.sides[e.seat].captures++; }
      if (e.type === "showdown" || e.type === "clash") { this.fighting = e.moon; }
    }

    const clash = this.clashing || events.some((e) => e.type === "clash" || e.type === "standoff");
    const { blame, source } = blameOf(events, clash);
    const alive = new Set(match.monsters.map((m) => m.id));
    for (const m of before.values()) {
      if (alive.has(m.id)) { continue; }
      const by = blame.get(m.id) ?? source;
      if (by === m.owner) { continue; } // its own side's doing
      const foe = this.sides[other(m.owner)];
      if (foe) { foe.defeated++; }
    }

    if (match.showdown) { this.fighting = match.showdown.moon; }
    else if (this.fighting !== -1) {
      const left = [0, 1].filter((seat) => match.monsters.some((m) => m.zone === this.fighting && m.owner === seat));
      if (left.length === 1) { this.sides[left[0]].showdowns++; }
      this.fighting = -1;
    }
    this.clashing = !!match.showdown && (!!match.showdown.done || clash);
    this.monsters = match.monsters.map((m) => ({ ...m }));

    const scores = scoresOf(match), round = Math.max(this.round, match.round);
    if (round > this.round) {
      const ended: [number, number] = [...scores];
      for (const e of events) {
        if (e.type === "hold") { ended[e.seat]--; }
        if (e.type === "dark") { ended[1] -= e.amount; }
      }
      for (let r = this.round; r < round; r++) { this.note(r, ended); }
      this.score(ended);
    }
    this.round = round;
    this.scores = scores;
    this.note(round, scores);
    this.score(scores);
    this.strongest(match);
  }

  result(match: Match): Recap {
    this.observe(match, []);
    const [a, b] = this.scores;
    const seat = match.winner !== -1 ? match.winner : a > b ? 0 : b > a ? 1 : -1;
    const by = seat === -1 ? 0 : this.behind[seat] ?? 0;
    return {
      rounds: this.rounds.map((r) => [...r] as [number, number]),
      sides: this.sides.map((s) => ({ ...s, best: s.best && { ...s.best } })),
      comeback: by > 0 ? { seat, by } : null,
    };
  }

  private note(round: number, scores: [number, number]) {
    while (this.rounds.length < round) { this.rounds.push([...(this.rounds.at(-1) ?? scores)] as [number, number]); }
    this.rounds[round - 1] = [...scores];
  }

  private score([a, b]: [number, number]) {
    this.behind[0] = Math.max(this.behind[0], b - a);
    this.behind[1] = Math.max(this.behind[1], a - b);
  }

  private strongest(match: Match) {
    for (const m of match.monsters) {
      const side = this.sides[m.owner];
      if (!side || !CARDS[m.card]) { continue; }
      const power = powerOf(match, m);
      if (!side.best || power > side.best.power) { side.best = { card: m.card, look: m.look ?? "", power }; }
    }
  }
}

export const writeRecap = (recap: Recap): string => JSON.stringify(recap);

const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** The recap in `text`, or null when it isn't one. */
export function readRecap(text: string): Recap | null {
  try {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.rounds) || !Array.isArray(data.sides) || data.sides.length !== 2) { return null; }
    const rounds: Recap["rounds"] = [];
    for (const r of data.rounds) {
      if (!Array.isArray(r) || r.length !== 2 || !r.every(isNumber)) { return null; }
      rounds.push([r[0], r[1]]);
    }
    const sides: RecapSide[] = [];
    for (const s of data.sides) {
      if (!s || !isNumber(s.captures) || !isNumber(s.showdowns) || !isNumber(s.defeated)) { return null; }
      let best: RecapSide["best"] = null;
      if (s.best !== null) {
        if (!s.best || typeof s.best.card !== "string" || typeof s.best.look !== "string" || !isNumber(s.best.power)) { return null; }
        best = { card: s.best.card, look: s.best.look, power: s.best.power };
      }
      sides.push({ captures: s.captures, showdowns: s.showdowns, defeated: s.defeated, best });
    }
    let comeback: Recap["comeback"] = null;
    if (data.comeback !== null) {
      if (!data.comeback || !isNumber(data.comeback.seat) || !isNumber(data.comeback.by)) { return null; }
      comeback = { seat: data.comeback.seat, by: data.comeback.by };
    }
    return { rounds, sides, comeback };
  } catch {
    return null;
  }
}
