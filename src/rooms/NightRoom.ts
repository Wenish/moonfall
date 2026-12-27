import type { Client } from "colyseus";
import { CafeRoom } from "./CafeRoom.js";
import { GoesOnElsewhere, openNight, saveNight } from "../nights.js";
import { loadProfile } from "../profiles.js";
import { SPECTATORS } from "../shared/constants.js";
import { FOES } from "../shared/foes.js";
import { dealFight, decide, endFight, travel, viewOf, type Run, type Won } from "../shared/night.js";
import { whatFailed } from "../storage.js";

const SAVE_AGAIN_MS = 3000;

/** All that are being played, for the airlock. */
export const nights = new Set<NightRoom>();

/**
 * A run of The Long Night, for as long as its player is there: the map and what's to decide in the phase `travelling`, and one match
 * after the other. The run is saved after every step, so it goes on from there the next time. A fight they leave begins again.
 *
 * What clients get to know of a run is `viewOf()`, in a "run" message. Spectators get it too, and can't change anything.
 */
export class NightRoom extends CafeRoom {
  maxClients = 1 + SPECTATORS;
  protected timed = false;

  run: Run | null = null;
  /** The step of the run when it was saved last, see `src/nights.ts`. */
  private step = 0;
  /** Fights that aren't paid yet. */
  private won: Won[] = [];
  /** The last save didn't work. */
  private unsaved = false;
  /** Saves happen one after the other. */
  private saving: Promise<void> = Promise.resolve();

  messages = {
    ...this.matchMessages,
    ready: (client: Client) => { this.matchMessages.ready(client); this.sendRun(client); },
    /** Goes on to a place of the map, by its lane. */
    travel: (client: Client, data: any) => this.change(client, (run) => {
      const reason = travel(run, data?.lane);
      if (!reason && run.foe) { this.fight(); }
      return reason;
    }),
    /** About what's in front of them: `pick` is the place of what they take, -1 for nothing, and `what` a shelf of the trader. */
    decide: (client: Client, data: any) => this.change(client, (run, seat) => decide(run, seat, { pick: data?.pick, what: data?.what })),
  };

  onCreate() {
    super.onCreate();
    this.state.night = true;
    this.state.phase = "travelling";
    // only the café sends someone here: it can let them into a locked room
    this.setPrivate(true);
    this.lock();
  }

  async onJoin(client: Client, options: any) {
    if (options?.spectate) {
      if (!this.run) { throw new Error("no run"); }
      return;
    }
    const { player, day } = options ?? {};
    const open = !this.run && typeof player === "string" && player && typeof day === "string" ? await openNight(player, day) : null;
    if (!open) { throw new Error("no run"); }
    await super.onJoin(client, options);
    this.run = open.run;
    this.step = open.step;
    this.seatBot(1);
    nights.add(this);
    if (this.run.foe) {
      this.run.restarts++;
      this.store();
      this.fight();
    }
  }

  onLeave(client: Client) {
    if (this.seats.includes(client.sessionId)) { this.disconnect(); }
  }

  async onDispose() {
    nights.delete(this);
    await this.saving;
    if (this.unsaved) { this.store(); await this.saving; }
    await super.onDispose();
  }

  /** Matches begin on the way here, not by asking for another. */
  protected async startMatch() {}

  /** Lets a player change the run, unless `job` returns why not. */
  private change(client: Client, job: (run: Run, seat: number) => string | void) {
    const seat = this.seats.indexOf(client.sessionId);
    if (seat === -1 || !this.run || this.state.phase !== "travelling") { return; }
    const reason = job(this.run, seat);
    if (reason) { client.send("refused", reason); } else { this.store(); }
    this.showRun();
  }

  private fight() {
    const { run } = this, foe = FOES[run.foe], match = dealFight(run, this.match?.nextId);
    this.state.sides[1].name = foe.name;
    this.decks = match.sides.map(({ deck, hand }) => [...deck, ...hand.map(({ card }) => card)]);
    this.begin(match);
  }

  /** The run knows how the fight went right away, but it's shown once the end of the match has been. */
  protected pay() {
    const won = endFight(this.run, this.match.winner === 0, this.match.sides[1].score);
    if (won) { this.won.push(won); }
    this.store();
  }

  protected afterMatch() {
    this.state.phase = this.run.over ? "over" : "travelling";
    this.showRun();
  }

  private store() {
    const run = structuredClone(this.run), name = this.state.sides[0].name, players = this.players.filter(Boolean);
    this.saving = this.saving.then(async () => {
      const { won } = this;
      this.won = [];
      this.unsaved = false;
      try {
        const rewards = await saveNight(players, name, run, this.step, won);
        this.step++;
        for (const [i, player] of players.entries()) {
          if (!won.length) { break; }
          const profile = await loadProfile(player);
          this.clients.getById(this.seats[this.players.indexOf(player)])?.send("paid", { rewards: rewards[i], profile });
        }
      } catch (e) {
        if (e instanceof GoesOnElsewhere) {
          for (const client of this.clients) { if (this.seats.includes(client.sessionId)) { client.send("elsewhere"); } }
          this.clock.setTimeout(() => this.disconnect(), 200);
          return;
        }
        console.error("night:", whatFailed(e));
        this.won.unshift(...won);
        this.unsaved = true;
        this.clock.setTimeout(() => { if (this.unsaved) { this.store(); } }, SAVE_AGAIN_MS);
      }
    });
  }

  private showRun() { for (const client of this.clients) { this.sendRun(client); } }

  private sendRun(client: Client) {
    if (this.run) { client.send("run", viewOf(this.run, this.seats.indexOf(client.sessionId), [this.state.sides[0].name])); }
  }

  onReconnect(client: Client) {
    super.onReconnect(client);
    this.sendRun(client);
  }
}
