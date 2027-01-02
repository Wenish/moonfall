import { CloseCode, type Client, type Delayed } from "colyseus";
import { CafeRoom, allowedName } from "./CafeRoom.js";
import { addTally, fightTally, type OrdersNews, type Tally } from "../shared/orders.js";
import { GoesOnElsewhere, openNight, saveNight, type Saver } from "../nights.js";
import { loadProfile, publicName } from "../profiles.js";
import { RECONNECT_SECONDS, SPECTATORS } from "../shared/constants.js";
import { FOES } from "../shared/foes.js";
import { VOTE_SECONDS, dealFight, decide, endFight, leaveRun, roads, travel, viewOf, type Run, type Won } from "../shared/night.js";
import { canRespond, leavePartner, type GameEvent } from "../shared/rules.js";
import { whatFailed } from "../storage.js";

const SAVE_AGAIN_MS = 3000;
/** Seconds the second of two has to come, a bit more than their seat is kept. */
const COME_SECONDS = 35;
/** The longest name a thing to pick has on the screen. */
const KEY_LENGTH = 60;

/** All that are being played, for the airlock. */
export const nights = new Set<NightRoom>();

/** A run that was just made for two, before anyone is here. */
interface Pair { run: Run; savers: Saver[]; names: string[]; }
interface Traveller extends Saver { /** Session id, "" until they come. */ id: string; name: string; connected: boolean; /** What they did in fights that aren't saved yet, for their orders. */ played: Tally; }

/**
 * A run of The Long Night, for as long as its player is there: the map and what's to decide in the phase `travelling`, and one match
 * after the other. The run is saved after every step, so it goes on from there the next time. A fight they leave begins again.
 *
 * For two there are two `travellers`, in the order of the run's `crew`. Both are at seat 0 of the match: whose turn it is plays, and the
 * other waits in `match.partner`. When one leaves, the other goes on alone.
 *
 * What clients get to know of a run is `viewOf()`, in a "run" message. Spectators get it too, and can't change anything.
 */
export class NightRoom extends CafeRoom {
  maxClients = 2 + SPECTATORS;
  protected timed = false;

  run: Run | null = null;
  travellers: Traveller[] = [];
  /** Fights that aren't paid yet. */
  private won: Won[] = [];
  /** The last save didn't work. */
  private unsaved = false;
  /** Saves happen one after the other. */
  private saving: Promise<void> = Promise.resolve();
  /** Where each of two wants to go, or -1, and until when they can agree. */
  private votes: number[] = [];
  private voting: Delayed | null = null;

  messages = {
    ...this.matchMessages,
    ready: (client: Client) => { this.matchMessages.ready(client); this.sendRun(client); },
    /** Goes on to a place of the map, by its lane. Two have to agree. */
    travel: (client: Client, data: any) => this.change(client, (run, who) => this.vote(run, who, data?.lane)),
    /** About what's in front of them: `pick` is the place of what they take, -1 for nothing, and `what` a shelf of the trader. */
    decide: (client: Client, data: any) => this.change(client, (run, who) => {
      const reason = decide(run, who, { pick: data?.pick, what: data?.what });
      if (!reason && run.foe) { this.fight(); } // that was about a dare
      return reason;
    }),
    /** What they have picked on their screen and not taken yet, for whoever looks on. Nothing comes of it, so it's only passed on. */
    eyes: (client: Client, data: any) => {
      const who = this.whoIs(client), key = data?.key;
      if (who === -1 || this.state.phase !== "travelling" || typeof key !== "string" || key.length > KEY_LENGTH) { return; }
      this.broadcast("eyes", { who, key }, { except: client });
    },
  };

  onCreate() {
    super.onCreate();
    this.state.night = true;
    this.state.phase = "travelling";
    // only the café sends someone here: it can let them into a locked room
    this.setPrivate(true);
    this.lock();
  }

  /** For a run of two, right after the room is there: both will come, or one goes on alone. */
  expect({ run, savers, names }: Pair) {
    this.travellers = savers.map((saver, i) => ({ ...saver, id: "", name: names[i], connected: true, played: {} }));
    this.begins(run);
    this.clock.setTimeout(() => { for (const one of this.travellers.filter(({ id }) => !id)) { this.goes(one); } }, COME_SECONDS * 1000);
  }

  async onJoin(client: Client, options: any) {
    if (options?.spectate) {
      if (!this.run) { throw new Error("no run"); }
      return;
    }
    const { player, day, name } = options ?? {};
    const expected = this.travellers.find((one) => one.player === player && !one.id);
    if (expected) {
      expected.id = client.sessionId;
      return;
    }
    const open = !this.run && typeof player === "string" && player && typeof day === "string" ? await openNight(player, day) : null;
    if (!open || this.run) { throw new Error("no run"); }
    const called = allowedName(name, await publicName(player));
    this.travellers = [{ player, step: open.step, id: client.sessionId, name: called, connected: true, played: {} }];
    this.begins(open.run);
  }

  private begins(run: Run) {
    this.run = run;
    this.votes = run.crew.map(() => -1);
    this.seatBot(1);
    this.nameThem();
    nights.add(this);
    if (run.foe) {
      run.restarts++;
      this.store();
      this.fight();
    }
  }

  private whoIs(client: Client) { return this.travellers.findIndex(({ id }) => id === client.sessionId); }
  /** Outside showdowns only who's playing right now can act; in showdowns both share seat 0, and in a Gamble the rules know who it is. */
  protected seatFor(client: Client) {
    const who = this.whoIs(client);
    if (who === -1) { return -1; }
    return this.match?.showdown || this.match?.bets.length || who === (this.match?.lead ?? 0) ? 0 : -1;
  }
  protected talkerFor(client: Client) {
    const who = this.whoIs(client);
    return who === -1 ? null : { from: who === (this.match?.lead ?? 0) ? 0 : 2, player: this.travellers[who].player };
  }
  protected listener(client: Client) { return this.travellers[this.whoIs(client)]?.player ?? ""; }
  protected crewFor(client: Client) {
    const who = this.whoIs(client);
    return who !== -1 && this.match?.partner ? who : undefined;
  }

  /** Only bots play against them, so their hand is no secret: whoever can't do anything passes, each of two on their own. */
  protected idle() {
    const { match } = this, crews = match.partner ? [0, 1].filter((who) => !(match.showdown.passed & (1 << who))) : [undefined];
    return crews.filter((who) => !canRespond(match, who));
  }

  onDrop(client: Client) {
    const one = this.travellers[this.whoIs(client)];
    if (one && this.run.over) { return; } // there's nothing to come back to
    if (one) { one.connected = false; this.nameThem(); this.showRun(); }
    this.allowReconnection(client, RECONNECT_SECONDS).catch(() => {});
  }
  onReconnect(client: Client) {
    const one = this.travellers[this.whoIs(client)];
    if (one) { one.connected = true; this.nameThem(); }
    this.sendHand(client);
    this.showRun();
  }
  onLeave(client: Client) {
    const one = this.travellers[this.whoIs(client)];
    if (one) { this.goes(one); }
  }

  /** Someone is gone for good. Their copy of a run for two stays as it was saved last. */
  private goes(one: Traveller) {
    const who = this.travellers.indexOf(one);
    if (who === -1) { return; }
    if (this.travellers.length === 1) { this.disconnect(); return; }
    this.travellers.splice(who, 1);
    if (who === 0) { this.counts.splice(0, 1, this.counts.pop()); }
    leaveRun(this.run, who);
    this.votes = [-1];
    this.voting?.clear();
    this.broadcast("parted", one.name);
    if (this.match) {
      leavePartner(this.match, who);
      if (this.match.winner === -1) { this.match.sides[0].goal = Math.max(this.match.sides[0].score + 1, this.match.sides[0].goal - 1); }
      this.publish([]);
      if (this.state.phase === "playing") { this.schedule(); } // who passes by themselves has changed
    }
    this.nameThem();
    if (!this.run.over && (this.won.length || this.unsaved)) { this.store(); }
    this.showRun();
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
  private change(client: Client, job: (run: Run, who: number) => string | void) {
    const who = this.whoIs(client);
    if (who === -1 || !this.run || this.state.phase !== "travelling") { return; }
    const { way } = this.run, before = way.length, reason = job(this.run, who);
    if (reason) { client.send("refused", reason); } else if (way.length !== before || !this.votes.some((lane) => lane !== -1)) { this.store(); }
    this.showRun();
  }

  /** Two go where both want to. If they don't agree in time, it's where the first of them wants to go, or whoever said something. */
  private vote(run: Run, who: number, lane: unknown): string | void {
    if (run.crew.length === 1) { return this.go(run, lane); }
    if (!roads(run).includes(lane as number)) { return "There's no way there"; }
    this.votes[who] = lane as number;
    if (this.votes[0] === this.votes[1]) { return this.go(run, lane); }
    if (this.voting) { return; }
    this.state.seconds = VOTE_SECONDS;
    this.voting = this.clock.setInterval(() => {
      if (--this.state.seconds > 0) { return; }
      const lane = this.votes.find((lane) => lane !== -1);
      if (!this.go(this.run, lane)) { this.store(); }
      this.showRun();
    }, 1000 * this.pace);
  }
  private go(run: Run, lane: unknown): string | void {
    this.voting?.clear();
    this.voting = null;
    this.votes = run.crew.map(() => -1);
    this.state.seconds = 0;
    const reason = travel(run, lane);
    if (!reason && run.foe) { this.fight(); }
    return reason;
  }

  private fight() {
    const { run } = this, foe = FOES[run.foe], match = dealFight(run, this.match?.nextId);
    this.state.sides[1].name = foe.name;
    this.begin(match);
  }

  /** Who's shown at seat 0, and who waits. */
  private nameThem() {
    const { lead = 0 } = this.match ?? {}, [one, other] = lead ? [this.travellers[1], this.travellers[0]] : this.travellers;
    if (one) { Object.assign(this.state.sides[0], { name: one.name, connected: one.connected }); }
    Object.assign(this.state.partner, { name: other?.name ?? "", connected: other?.connected ?? true });
    this.state.lead = lead;
  }
  protected publish(events: GameEvent[]) {
    this.nameThem();
    super.publish(events);
  }

  /** Each of two has their own cards. Moons and showdowns are for both. */
  protected countsFor(seat: number, crew?: number) {
    return seat !== 0 || !this.match.partner ? [seat] : crew === undefined ? [0, 2] : [crew ? 2 : 0];
  }

  /** The run knows how the fight went right away, but it's shown once the end of the match has been. */
  protected pay() {
    this.travellers.forEach(({ played }, who) => addTally(played, fightTally(this.counts[who ? 2 : 0], this.result?.sides[0])));
    const won = endFight(this.run, this.match.winner === 0, this.match.sides[1].score, this.match.round);
    if (won) { this.won.push(won); }
    this.store();
  }

  protected afterMatch() {
    this.state.phase = this.run.over ? "over" : "travelling";
    this.showRun();
  }

  private store() {
    const run = structuredClone(this.run), travellers = [...this.travellers];
    this.saving = this.saving.then(async () => {
      // only the end of a fight is paid: what's saved in between leaves it for then
      const { won } = this, paying = won.length > 0 || !!run.over, played = travellers.map((one) => (paying ? one.played : {}));
      this.won = [];
      if (paying) { for (const one of travellers) { one.played = {}; } }
      this.unsaved = false;
      try {
        const orders: OrdersNews[] = [];
        const rewards = await saveNight(travellers, travellers[0].name, run, won, orders, played);
        for (const [i, { player, id }] of travellers.entries()) {
          if (won.length || run.over) { this.clients.getById(id)?.send("paid", { rewards: rewards[i] ?? [], orders: orders[i], profile: await loadProfile(player) }); }
        }
      } catch (e) {
        this.won.unshift(...won);
        travellers.forEach((one, i) => addTally(one.played, played[i]));
        if (e instanceof GoesOnElsewhere) {
          if (this.travellers.length > 1) { this.unsaved = true; }
          return this.sendAway(this.travellers.find(({ player }) => player === e.player));
        }
        console.error("night:", whatFailed(e));
        this.unsaved = true;
        this.clock.setTimeout(() => { if (this.unsaved) { this.store(); } }, SAVE_AGAIN_MS);
      }
    });
  }
  /** Their run goes on in another window. Who's with them goes on here. */
  private sendAway(one: Traveller | undefined) {
    if (!one) { this.store(); return; } // they left meanwhile
    const client = this.clients.getById(one.id);
    client?.send("elsewhere");
    this.clock.setTimeout(() => { if (client) { client.leave(CloseCode.CONSENTED); } else { this.goes(one); } }, 200);
  }

  private showRun() { for (const client of this.clients) { this.sendRun(client); } }

  private sendRun(client: Client) {
    if (this.run) { client.send("run", viewOf(this.run, this.whoIs(client), this.travellers.map(({ name }) => name), this.votes, this.travellers.map(({ connected }) => !connected))); }
  }

  protected sendDeck() {}
  /** Everyone gets their own, also while they wait. */
  protected sendHand(client: Client) {
    const who = this.whoIs(client);
    if (who === -1) { return; }
    const side = who === this.match?.lead ? this.match.sides[0] : this.match?.partner;
    client.send("hand", { seat: 0, cards: side?.hand ?? [], looking: side?.looking ?? [] });
  }
}
