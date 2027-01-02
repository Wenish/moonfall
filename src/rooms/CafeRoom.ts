import { CloseCode, Room, type Client, type Delayed } from "colyseus";
import { BetCardState, CafeState, ChainState, GearState, MonsterState, MoonState, PlayState, SideState, type BetState, type Phase } from "./schema/CafeState.js";
import { nextAction } from "../shared/bot.js";
import { loadProfile, publicName, updateProfile } from "../profiles.js";
import { askFriend, blocksChanged, bondsOf, bondChanged, keepingApart, onBondChange, related } from "../friends.js";
import { TABLE_TALK, isTableTalk, type TableTalk } from "../shared/emotes.js";
import { pointingOf, readPointing, type SeenPointing } from "../shared/pointing.js";
import { RecapRecorder, writeRecap, type Recap } from "../shared/recap.js";
import { REGULARS, isRegular, pickRegular, type RegularId } from "../shared/regulars.js";
import { settled, whatFailed } from "../storage.js";
import { CARDS, PLANET_IDS, type PlanetId } from "../shared/cards.js";
import { MIN_ACTIONS, autoEnergy, deckLooks, deckToPlay, finishStep, payMatch, planetsOf, starterDeck, type Profile } from "../shared/collection.js";
import { BOT_WAIT_SECONDS, CHOOSE_SECONDS, FINISHER_SECONDS, GAMBLE_SECONDS, MOONS, RECONNECT_SECONDS, SHOWDOWN_SECONDS, SPECTATORS, TURN_SECONDS } from "../shared/constants.js";
import { CALLS, type Bet } from "../shared/gambles.js";
import { fillOrders, freshCount, matchTally, tally, type Count } from "../shared/orders.js";
import { BOT_NAME, GUEST_NAMES, isNameOf, uniqueName } from "../shared/lobby.js";
import {
  act, activeSeat, clash, createMatch, finishTurn, mayRespond, rushBet, startTurn, whyNot,
  type Action, type ChainItem, type GameEvent, type Match, type Side,
} from "../shared/rules.js";

/** A showdown never leaves less than this to finish the turn. */
const MIN_SECONDS_AFTER = 10;
/** A bot shows what it aims at after the first of these, and does it after the second. */
const BOT_THINKS = 700, BOT_AIMS = 600;
/** Players say one thing at the table this often. */
const TALK_MS = 2500;
/** What a regular answers to what a player says. */
const ANSWERS: Partial<Record<TableTalk, TableTalk>> = { luck: "luck", nice: "thanks", wow: "thanks", thanks: "nice", gg: "gg", oops: "nice" };

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Fills whatever wasn't picked, or wasn't valid, with random planets. */
function choosePlanets(picked: unknown): PlanetId[] {
  const valid = PLANET_IDS.filter((id) => Array.isArray(picked) && picked.includes(id));
  return [...valid, ...shuffle(PLANET_IDS.filter((id) => !valid.includes(id)))].slice(0, 2);
}

const isId = (value: unknown): value is number => Number.isInteger(value);

/** What someone is called: anyone can ask for a dessert, but a Discord name, `own`, only for its owner. */
export function allowedName(name: unknown, own: string | null, taken = ""): string {
  const names = GUEST_NAMES.filter((other) => other !== taken);
  const allowed = names.includes(name as string) || (own && typeof name === "string" && name !== taken && isNameOf(own, name));
  return allowed ? name as string : own ? uniqueName(own, [taken]) : shuffle(names)[0];
}

/** Copies only the known fields of an action, or returns null when it isn't one. */
function readAction(data: any): Action | null {
  if (data?.type === "move" && isId(data.monster) && isId(data.to)) {
    return { type: "move", monster: data.monster, to: data.to };
  }
  if (data?.type === "pass") { return { type: "pass" }; }
  if (data?.type === "pick" && isId(data.card)) { return { type: "pick", card: data.card }; }
  if (data?.type === "bet") {
    if (CALLS.includes(data.call)) { return { type: "bet", call: data.call }; }
    if (data.keep === true) { return { type: "bet", keep: true }; }
  }
  if (data?.type === "equip" && isId(data.gear) && isId(data.monster)) {
    return { type: "equip", gear: data.gear, monster: data.monster };
  }
  if (data?.type === "activate" && (isId(data.monster) || isId(data.gear))) {
    return {
      type: "activate",
      monster: isId(data.monster) ? data.monster : undefined,
      gear: isId(data.gear) ? data.gear : undefined,
      target: isId(data.target) ? data.target : undefined,
    };
  }
  if (data?.type === "play" && isId(data.card)) {
    return {
      type: "play", card: data.card,
      monster: isId(data.monster) ? data.monster : undefined,
      moon: isId(data.moon) ? data.moon : undefined,
    };
  }
  return null;
}

/** Copies what everyone may know of a side. */
function showSide(state: SideState, side: Side) {
  const { energy, score, goal, lost, spent, tricks, brewed, echo } = side, lists = { planets: side.planets, energies: side.energies, pile: [...side.pile].sort((a, b) => a - b), charms: side.charms, polished: side.polished, marks: side.marks, fired: side.fired };
  for (const [key, now] of Object.entries(lists)) {
    const list = state[key as "charms"];
    if (list.join() !== now.join()) { list.clear(); list.push(...now as string[]); }
  }
  Object.assign(state, { energy, score, goal, lost, spent, tricks, brewed, echo, hand: side.hand.length, deck: side.deck.length });
}

/** What's face down goes to nobody. */
function showBet(state: BetState, bet: Bet | undefined) {
  if (!bet) {
    if (state.seat !== -1) { state.cards.clear(); state.seat = -1; }
    return;
  }
  const { id, seat, crew = -1, source, look = "", monster, cards } = bet;
  Object.assign(state, { id, seat, crew, source, look, monster });
  if (state.cards.map((c) => c.id).join() !== cards.map((c) => c.id).join()) {
    state.cards.clear();
    for (const c of cards) { state.cards.push(new BetCardState({ id: c.id })); }
  }
  cards.forEach(({ card, look: worn = "", turned, hit }, i) => { Object.assign(state.cards[i], turned ? { card, look: worn, turned, hit } : { card: "", look: "", turned, hit: false }); });
}

/**
 * One match. Whoever is in the room without a seat is a spectator: they get the same patches as the players,
 * which are encoded once for everyone. That only works while no field of the state uses `.view()`.
 */
export class CafeRoom extends Room<{ state: CafeState }> {
  /** Goes up once the match starts, so spectators can't take a player's place. */
  maxClients = 2;
  maxMessagesPerSecond = 30;
  /** Seconds to connect after getting a seat. A slow computer needs 10 or more. */
  seatReservationTimeout = 30;
  state = new CafeState();

  /** Multiplies every pause between steps. Tests lower it. */
  pace = 1;

  match: Match | null = null;
  /** Session id per seat, "" for a free seat or a bot. */
  protected seats = ["", ""];
  /** Whose profile each seat plays with and earns for. "" for a bot. Never in the state: it works like a password. */
  protected players = ["", ""];
  /** The id of the deck each picked at the table, or 0. Nobody else is told. */
  private picked = [0, 0];
  /** Who chose to wait for a player, or -1. */
  private patientSeat = -1;
  /** Counts down until the match of two players starts. */
  private countdown: Delayed | null = null;
  protected decks: string[][] = [[], []];
  /** The energy deck that goes with each. */
  protected energies: string[][] = [[], []];
  /** The conditions of the cards in each deck. Borrowed and bots' cards have none, so they look new. */
  private looks: Record<string, string[]>[] = [{}, {}];
  /** Cards and moves made in this match, per seat. */
  private actions = [0, 0];
  /** What each seat did in this match that counts for their orders, and then what the partner at seat 0 did. */
  protected counts: Count[] = [];
  /** How the match went, once it's over. */
  protected result: Recap | null = null;
  /** This match began with a bot, so it pays less. */
  private againstBot = false;
  /** The bot's next action, or an automatic pass. */
  private nextStep: Delayed | null = null;
  /** What was left of the turn when a showdown stopped its clock. */
  private turnSeconds = 0;
  private first = Math.random() < 0.5 ? 0 : 1;
  /** Who the match that's about to start is for, while their decks are read. "" when none is. */
  private starting = "";
  /** The regular asked for, or "". */
  private regular: RegularId | "" = "";
  /** The next one is to be someone else. */
  private nextRegular = false;
  private seed = 0;
  private recap: RecapRecorder | null = null;
  private talked = new Map<string, number>();
  /** Things the regular said by itself in this match. */
  private said = 0;
  /** Who played the last match, also after one of them left it. */
  private lastPlayers = ["", ""];

  protected matchMessages = {
    /** Sent once the client listens to messages, so it can't miss its first hand. */
    ready: (client: Client) => { this.sendDeck(client); this.sendHand(client); if (this.state.phase === "finisher" || this.state.phase === "over") { this.tellFriend(); } },
    /** While waiting alone: `browse` holds the bot back while they choose, and `id` calls that regular over. */
    regular: (client: Client, data: any) => {
      if (this.state.phase !== "waiting" || !this.seats.includes(client.sessionId) || this.starting) { return; }
      if (isRegular(data?.id)) {
        this.regular = data.id;
        this.state.browsing = false;
        this.state.patient = false;
        this.callBot();
      } else if (typeof data?.browse === "boolean") {
        this.state.browsing = data.browse;
        if (!data.browse && this.state.seconds < 3) { this.state.seconds = 3; }
      }
    },
    /** After a match against a regular: another one for the next. */
    nextRegular: (client: Client) => {
      const seat = this.seats.indexOf(client.sessionId);
      if (this.state.phase !== "over" || seat === -1 || !this.state.sides[1 - seat].regular || this.state.sides[seat].rematch) { return; }
      this.nextRegular = true;
      this.state.sides[seat].rematch = true;
      this.tryRematch();
    },
    /** One of the fixed friendly lines at the table. */
    talk: (client: Client, data: any) => {
      const who = this.talkerFor(client), now = Date.now();
      if (!who || !isTableTalk(data?.line) || !this.match || this.state.lesson || now < (this.talked.get(client.sessionId) ?? 0)) { return; }
      this.talked.set(client.sessionId, now + TALK_MS);
      this.say(who.from, data.line, who.player);
      const bot = this.state.sides.findIndex((side) => side.regular && side.bot), answer = ANSWERS[data.line as TableTalk];
      if (bot !== -1 && answer && Math.random() < 0.6) { this.regularSays(bot, answer); }
    },
    /** Asks the other player of the match that just ended to be friends. */
    friendAfter: async (client: Client) => {
      const seat = this.seats.indexOf(client.sessionId);
      if (this.state.phase !== "over" || seat === -1 || !this.friendly()) { return; }
      const me = this.players[seat], other = this.lastPlayers[1 - seat];
      if (!me || !other || me === other || this.lastPlayers[seat] !== me) { return; }
      try {
        const reason = await askFriend(me, other);
        client.send("friendAfter", { relation: await this.relation(me, other), reason: reason ?? "" });
        if (!reason) {
          const bond = (await bondsOf(other)).find((one) => one.other === me), name = this.state.sides[seat].name;
          bondChanged(me, other, bond && { to: other, type: "friendNews", data: bond.kind === "friend" ? { kind: "made", name } : { kind: "ask", id: bond.id, name } });
        }
      } catch (e) { console.error("friends:", whatFailed(e)); client.send("friendAfter", { relation: "", reason: "That didn't work. Try again" }); }
    },
    act: (client: Client, data: unknown) => {
      const action = readAction(data);
      const seat = this.seatFor(client);
      const crew = this.crewFor(client);
      if (!action || !this.canAct(seat)) { return; }
      const reason = whyNot(this.match, seat, action, crew);
      if (reason) { return client.send("refused", reason); }
      if (action.type !== "pass") { this.actions[seat]++; }
      this.perform(seat, action, crew);
    },
    /** What they aim at, for everyone else to follow. Nothing comes of it, so it's only passed on, and never with which card. Without anything they stopped. */
    aim: (client: Client, data: any) => {
      const seat = this.seatFor(client), crew = this.crewFor(client);
      if (seat === -1 || !this.match) { return; }
      const may = this.canAct(seat) && (crew === undefined || this.match.showdown !== null || crew === this.match.lead);
      const pointing = data && may ? readPointing(data, this.match, seat) : null;
      if (data && !pointing) { return; }
      this.broadcast("aim", { seat, ...(crew !== undefined ? { crew } : {}), ...pointing } satisfies SeenPointing, { except: client });
    },
    endTurn: (client: Client) => {
      if (this.canAct(this.seatFor(client)) && !this.match.showdown && !this.match.bets.length) { this.resolveTurn(); }
    },
    /** While waiting for an opponent: `bot: false` keeps bots away until a player comes, `bot: true` asks one over right now. */
    wait: (client: Client, data: any) => {
      if (this.state.phase !== "waiting" || !this.seats.includes(client.sessionId) || typeof data?.bot !== "boolean") { return; }
      this.state.patient = !data.bot;
      this.patientSeat = this.seats.indexOf(client.sessionId);
      if (data.bot) { this.callBot(); }
    },
    /** Which of their decks to play with, as often as they like until the match starts. */
    pickDeck: (client: Client, data: any) => {
      const seat = this.seats.indexOf(client.sessionId);
      if (seat !== -1 && Number.isInteger(data?.id) && (this.state.phase === "waiting" || this.state.phase === "choosing" || (this.state.phase === "over" && !this.starting))) { this.picked[seat] = data.id; this.state.sides[seat].rematch = this.state.phase === "over" ? false : this.state.sides[seat].rematch; }
    },
    rematch: (client: Client) => {
      const side = this.state.sides[this.seats.indexOf(client.sessionId)];
      if (this.state.phase !== "over" || !side) { return; }
      side.rematch = true;
      this.tryRematch();
    },
  };
  messages = this.matchMessages;

  /** The seat someone can act for, or -1. */
  protected seatFor(client: Client) { return this.seats.indexOf(client.sessionId); }
  /** In co-op, which of the two crew members (0 or 1) this client is, or undefined outside co-op. */
  protected crewFor(_client: Client): number | undefined { return undefined; }
  /** Where a player's table talk shows: 0 or 1 for a side, 2 for the partner waiting in The Long Night. */
  protected talkerFor(client: Client): { from: number; player: string } | null {
    const seat = this.seats.indexOf(client.sessionId);
    return seat === -1 ? null : { from: seat, player: this.players[seat] };
  }
  /** Whose ears a client's are, to know whom they blocked. */
  protected listener(client: Client): string { return this.players[this.seats.indexOf(client.sessionId)] ?? ""; }

  private say(from: number, line: TableTalk, player: string) {
    const regular = this.state.sides[from]?.regular ?? "";
    const text = (isRegular(regular) && REGULARS[regular].lines[line]) || TABLE_TALK[line];
    for (const client of this.clients) {
      if (player && keepingApart(player, this.listener(client))) { continue; }
      client.send("talk", { from, line, text });
    }
  }

  private regularSays(seat: number, line: TableTalk) {
    const { match } = this, regular = this.state.sides[seat].regular;
    this.wait(900, () => { if (this.match === match && this.state.sides[seat].regular === regular) { this.say(seat, line, ""); } });
  }

  /** A regular has a word now and then. */
  private react(events: GameEvent[]) {
    const bot = this.state.sides.findIndex((side) => side.regular && side.bot);
    if (bot === -1 || this.said >= 4) { return; }
    for (const event of events) {
      const line: TableTalk | null = event.type === "capture" && event.seat !== bot ? "nice"
        : event.type === "play" && event.seat !== bot && ["rare", "super"].includes(CARDS[event.card]?.rarity) ? "wow" : null;
      if (line && Math.random() < 0.35) { this.said++; this.regularSays(bot, line); return; }
    }
  }

  /** Whether this is an ordinary match between two people. */
  private friendly() {
    const [a, b] = this.lastPlayers;
    return this.timed && !this.againstBot && !!a && !!b && a !== b;
  }
  private async relation(me: string, other: string) {
    const relation = await related(me, other);
    return relation === "blockedBy" ? "none" : relation;
  }
  /** Tells both players of a finished match whether they can add each other. */
  private tellFriend() {
    if (!this.friendly()) { return; }
    this.lastPlayers.forEach(async (player, seat) => {
      const id = this.seats[seat], other = this.lastPlayers[1 - seat];
      if (!id || this.players[seat] !== player) { return; }
      try {
        const relation = await this.relation(player, other);
        if (this.players[seat] === player) { this.clients.getById(id)?.send("friendAfter", { relation, reason: "" }); }
      } catch (e) { console.error("friends:", whatFailed(e)); }
    });
  }

  /** Played at a table in someone's room, not in the café. */
  atHome = false;

  onCreate(options?: any) {
    // nobody is sent to a stranger's room who just wants to play
    if (options?.atHome) { this.atHome = true; this.setPrivate(true); }
    // two guests who asked each other, with all tables taken
    if (options?.offFloor === true) { this.setPrivate(true); }
    for (let i = 0; i < 2; i++) { this.state.sides.push(new SideState()); }
    this.unlisten = onBondChange((a, b) => { if (this.lastPlayers.includes(a) && this.lastPlayers.includes(b) && ["finisher", "over"].includes(this.state.phase)) { this.tellFriend(); } });
    for (let i = 0; i < MOONS; i++) { this.state.moons.push(new MoonState()); }
    this.state.seconds = BOT_WAIT_SECONDS;
    this.clock.setInterval(() => this.everySecond(), 1000);
  }

  async onJoin(client: Client, options: any) {
    if (options?.spectate && this.match) { return; }
    const player = typeof options?.player === "string" ? options.player : "";
    const own = player ? await publicName(player) : null;
    if (player && !this.players.includes(player)) { await blocksChanged(player).catch((e) => console.error("friends:", whatFailed(e))); }
    // someone else can have sat down while that was read
    const seat = this.seats.indexOf("");
    this.seats[seat] = client.sessionId;
    this.players[seat] = player;
    const side = this.state.sides[seat];
    side.name = allowedName(options?.name, own, this.state.sides[1 - seat].name);
    side.bot = false;
    side.regular = "";
    side.connected = true;
    side.planets.clear();
    side.planets.push(...choosePlanets(options?.planets));
    if (!this.seats.includes("")) { this.chooseDecks(); }
  }

  /** Both players are there: a moment to switch decks, then the match starts. */
  private chooseDecks() {
    this.state.browsing = false;
    this.state.phase = "choosing";
    this.state.seconds = CHOOSE_SECONDS;
    this.countdown = this.clock.setInterval(() => { if (--this.state.seconds === 0) { this.startMatch(); } }, 1000 * this.pace);
  }

  onDrop(client: Client) {
    // Before and after a match there's nothing to come back to: free the seat at once.
    if (["waiting", "choosing", "over"].includes(this.state.phase)) { return; }
    const seat = this.seats.indexOf(client.sessionId);
    if (seat !== -1) { this.state.sides[seat].connected = false; }
    this.allowReconnection(client, RECONNECT_SECONDS).catch(() => {});
  }

  onReconnect(client: Client) {
    const seat = this.seats.indexOf(client.sessionId);
    if (seat === -1) { return; }
    this.state.sides[seat].connected = true;
    this.sendHand(client);
  }

  onLeave(client: Client) {
    const seat = this.seats.indexOf(client.sessionId);
    if (seat === -1) { return; }
    this.seats[seat] = "";
    this.players[seat] = "";
    this.picked[seat] = 0;
    this.talked.delete(client.sessionId);
    if (this.state.phase === "waiting" || this.state.phase === "choosing") {
      this.countdown?.clear();
      if (this.state.phase === "choosing") { this.state.phase = "waiting"; this.state.seconds = BOT_WAIT_SECONDS; }
      this.state.sides[seat].name = "";
      if (this.patientSeat === seat) { this.state.patient = false; }
      this.state.browsing = false;
      this.regular = "";
    } else {
      this.seatBot(seat);
      if (this.state.phase === "over") { this.tryRematch(); }
      if (this.state.phase === "playing" && activeSeat(this.match) === seat) { this.schedule(); }
    }
    // no bots playing each other for whoever still watches
    if (this.clients.length > 0 && !this.seats.some(Boolean)) { this.disconnect(); }
  }

  /** Puts a player out who still waits for the match to start. One that's on goes on. */
  sendOut(player: string) {
    const seat = this.seatOf(player);
    if (seat !== -1 && ["waiting", "choosing"].includes(this.state.phase)) { this.clients.getById(this.seats[seat])?.leave(CloseCode.CONSENTED); }
  }

  /** What was just earned still gets saved. */
  async onDispose() { this.unlisten(); await settled(); }
  private unlisten = () => {};

  /** Where a player sits in this match, or -1. */
  seatOf(player: string) { return this.players.indexOf(player); }

  /** Whether turns and showdowns run out of time, and the game passes for who, as everyone can see, has nothing to respond with. */
  protected timed = true;

  /** Whether this match has a clock: only between two players, never against a bot, in lessons or in The Long Night. */
  private hasClock() { return this.timed && !this.state.sides.some((side) => side.bot); }

  private canAct(seat: number) {
    return this.match !== null && seat !== -1 && this.state.phase === "playing" && activeSeat(this.match) === seat;
  }

  protected seatBot(seat: number) {
    const side = this.state.sides[seat];
    side.name = BOT_NAME;
    side.bot = true;
    side.regular = "";
    side.connected = true;
    if (side.planets.length === 0) { side.planets.push(...choosePlanets(null)); }
  }

  /** Nobody came: a bot takes the free seat, and the match starts. */
  private callBot() {
    this.seatBot(this.seats.indexOf(""));
    this.startMatch();
  }

  private everySecond() {
    const { state } = this;
    if (state.phase === "waiting" && this.clients.length === 1) {
      if (state.patient || state.browsing) { return; }
      if (state.seconds > 0) { state.seconds--; }
      if (state.seconds === 0) { this.callBot(); }
    } else if (state.phase === "playing" && this.hasClock()) {
      if (state.seconds > 0) { state.seconds--; }
      if (state.seconds > 0) { return; }
      if (this.match.bets.length > 0) { this.follow(() => rushBet(this.match)); } else if (this.match.showdown) { this.perform(activeSeat(this.match), { type: "pass" }); } else { this.resolveTurn(); }
    }
  }

  /** Who sits where, which can change while decks are read. */
  private sitting() { return this.seats.map((id, seat) => `${id} ${this.state.sides[seat].bot}`).join(); }

  /** Reads the players' decks, then starts the match, unless someone came or left meanwhile. */
  protected async startMatch() {
    const who = this.sitting();
    if (this.starting === who) { return; }
    this.starting = who;
    this.countdown?.clear();
    const profiles = await this.readProfiles();
    if (this.starting !== who) { return; }
    this.starting = "";
    if (this.sitting() !== who) { return; }
    if (this.match) { this.first = 1 - this.first; } // a rematch
    this.lock();
    this.maxClients = 2 + SPECTATORS;
    for (const side of this.state.sides) { side.rematch = false; }
    this.againstBot = this.state.sides.some((side) => side.bot);
    this.lastPlayers = [...this.players];
    this.seed = Math.floor(Math.random() * 2 ** 31);
    this.begin(this.deal(profiles));
    const bot = this.state.sides.findIndex((side) => side.regular && side.bot);
    if (bot !== -1) { this.regularSays(bot, "luck"); }
  }

  /** Puts a match on the table, and starts its first turn. */
  protected begin(match: Match) {
    this.actions = [0, 0];
    this.counts = [freshCount(), freshCount(), freshCount()];
    this.result = null;
    this.state.plays.clear();
    this.state.recap = "";
    this.recap = new RecapRecorder(match);
    this.said = 0;
    this.match = match;
    for (const client of this.clients) { this.sendDeck(client); }
    this.beginTurn();
  }

  /** Both players' profiles, null for bots. When one can't be read they play with a borrowed deck. */
  protected readProfiles(): Promise<(Profile | null)[]> {
    return Promise.all(this.players.map((player) => player ? loadProfile(player).catch((e): null => { console.error("deck:", whatFailed(e)); return null; }) : null));
  }

  /** A new match with both players' decks. */
  protected deal(profiles: (Profile | null)[]): Match {
    this.seats.forEach((_, seat) => { [this.decks[seat], this.energies[seat], this.looks[seat]] = this.personalDecks(seat, profiles[seat]); });
    this.state.sides.forEach((side, seat) => {
      if (side.bot) {
        // a new player's starter deck meets a gentle regular, a real collection meets a stronger one
        const strong = this.decks[1 - seat].filter((id) => ["rare", "super"].includes(CARDS[id].rarity)).length > 2;
        const beaten = profiles[1 - seat]?.regulars ?? [];
        const before = isRegular(side.regular) ? side.regular : "";
        const id = this.nextRegular ? pickRegular(strong || REGULARS[before || "pip"].level !== "easy", beaten, Math.random, before)
          : this.regular || before || pickRegular(strong, beaten, Math.random);
        this.regular = "";
        this.nextRegular = false;
        side.regular = id;
        side.name = REGULARS[id].name;
        this.decks[seat] = [...REGULARS[id].deck];
        this.energies[seat] = autoEnergy(this.decks[seat], {});
      }
    });
    const planets = this.decks.map((deck) => { const [one, two = one] = planetsOf(deck); return [one, two]; });
    const match = createMatch(planets, this.decks.map((deck) => shuffle([...deck])), this.first, this.energies.map((cards) => shuffle([...cards])),
      this.looks.map((looks) => Object.fromEntries(Object.entries(looks).map(([card, copies]) => [card, shuffle([...copies])]))), this.match?.nextId);
    match.seed = Math.floor(Math.random() * 2 ** 31);
    return match;
  }

  /** Whether it's over without a winner, as a turn ends. Only lessons can be missed. */
  protected isMissed() { return false; }

  /** What a bot does next, or null to end its turn. */
  protected think(seat: number): Action | null {
    const { regular } = this.state.sides[seat];
    return isRegular(regular) && this.againstBot ? nextAction(this.match, seat, REGULARS[regular].style, this.seed) : nextAction(this.match, seat);
  }

  /** The deck a player picked or played last, its energy deck and how its cards look, or borrowed ones when they have none. */
  private personalDecks(seat: number, profile: Profile | null): [deck: string[], energy: string[], looks: Record<string, string[]>] {
    if (profile) {
      const deck = deckToPlay(profile, this.picked[seat]);
      if (deck) {
        if (profile.current !== deck.id) { this.save(updateProfile(this.players[seat], (saved) => { saved.current = deck.id; })); }
        return [deck.cards, deck.energy, deckLooks(profile, deck.cards)];
      }
    }
    const deck = starterDeck(choosePlanets([...this.state.sides[seat].planets]));
    return [deck, autoEnergy(deck, {}), {}];
  }

  /** The match goes on while this is saved. */
  protected save(saving: Promise<unknown>) { saving.catch((e) => console.error("match:", whatFailed(e))); }

  /** Which of the `counts` something at this seat is for. Only two in The Long Night share one. */
  protected countsFor(seat: number, _crew?: number): number[] { return [seat]; }

  /** Coins and a stamp for who stayed until the end and took part. */
  protected pay() {
    // two windows of the same player
    if (this.players[0] === this.players[1]) { return; }
    this.players.forEach((player, seat) => {
      if (!player || this.actions[seat] < MIN_ACTIONS) { return; }
      const today = new Date().toISOString().slice(0, 10);
      // a rematch can change these before it's saved
      const won = this.match.winner === seat, { againstBot } = this, id = this.seats[seat];
      const { sides, comeback } = this.result ?? {};
      const done = matchTally(this.counts[seat], won, sides?.[seat], comeback?.seat === seat ? comeback.by : 0);
      const regular = won && againstBot ? this.state.sides[1 - seat].regular : "";
      this.save((async () => {
        const { reward, orders } = await updateProfile(player, (profile) => {
          finishStep(profile, "match");
          if (isRegular(regular) && !profile.regulars.includes(regular)) { profile.regulars.push(regular); }
          return { reward: payMatch(profile, won, againstBot, today), orders: fillOrders(profile, done) };
        });
        const profile = await loadProfile(player);
        this.clients.getById(id)?.send("reward", { reward, orders, profile });
      })());
    });
  }

  private tryRematch() {
    const { sides } = this.state;
    if (sides.every((side) => side.bot || side.rematch) && sides.some((side) => side.rematch)) {
      this.startMatch();
    }
  }

  private beginTurn() {
    const events = startTurn(this.match);
    if (this.match.winner !== -1) { return this.end(events); } // the dark took the last Light, or both moons were held for the win
    this.state.phase = "playing";
    this.state.seconds = this.turnSeconds = TURN_SECONDS;
    if (this.match.bets.length > 0) { this.state.seconds = GAMBLE_SECONDS; }
    this.publish(events);
    this.schedule();
  }

  /** Someone won. */
  private end(events: GameEvent[]) {
    this.state.phase = "finisher";
    this.publish(events);
    if (this.recap && !this.state.lesson) {
      this.result = this.recap.result(this.match);
      this.state.recap = writeRecap(this.result);
    }
    const bot = this.state.sides.findIndex((side) => side.regular && side.bot);
    if (bot !== -1) { this.regularSays(bot, "gg"); }
    this.tellFriend();
    this.pay();
    this.wait(FINISHER_SECONDS * 1000, () => this.afterMatch());
  }

  /** The end of a match has been shown. */
  protected afterMatch() { this.state.phase = "over"; }

  /** Applies an allowed action, then moves the match along: into, through or out of a showdown. */
  private perform(seat: number, action: Action, crew?: number) { this.follow(() => act(this.match, seat, action, crew)); }

  private follow(what: () => GameEvent[]) {
    const { match, state } = this, before = match.showdown !== null || match.bets.length > 0;
    if (!before) { this.turnSeconds = state.seconds; }
    this.publish(what());
    if (match.showdown?.done) { return this.resolveClash(); }
    if (match.bets.length > 0) { state.seconds = GAMBLE_SECONDS; } else if (match.showdown) { state.seconds = SHOWDOWN_SECONDS; } else if (before) { this.resumeTurn(); }
    this.schedule();
  }

  private resumeTurn() {
    this.state.seconds = Math.max(this.turnSeconds, MIN_SECONDS_AFTER);
  }

  /** Whom the game passes for in this showdown, as `crew`: a player who, as everyone can see, has nothing to respond with. */
  protected idle(): (number | undefined)[] { return this.timed && !mayRespond(this.match) ? [undefined] : []; }

  /** Lets a bot act, or passes for who has nothing to respond with. */
  protected schedule() {
    this.nextStep?.clear();
    const { match, state } = this;
    const seat = activeSeat(match);
    if (state.sides[seat].bot) {
      this.nextStep = this.wait(BOT_THINKS, () => {
        const action = this.think(seat), pointing = action && pointingOf(action);
        if (pointing) { this.broadcast("aim", { seat, ...pointing } satisfies SeenPointing); }
        this.nextStep = this.wait(BOT_AIMS, () => {
          if (pointing) { this.broadcast("aim", { seat } satisfies SeenPointing); }
          if (action && whyNot(match, seat, action) !== null) { return this.schedule(); } // someone left meanwhile
          if (action) { this.perform(seat, action); } else { this.resolveTurn(); }
        });
      });
    } else if (match.showdown) {
      const idle = this.idle();
      if (idle.length > 0) { this.nextStep = this.wait(1000, () => { for (const crew of idle) { this.perform(seat, { type: "pass" }, crew); } }); }
    }
  }

  private wait(ms: number, next: () => void) {
    return this.clock.setTimeout(next, ms * this.pace);
  }

  /** Both passed: the clash, with pauses so players can follow it. Then the turn goes on. */
  private resolveClash() {
    this.nextStep?.clear();
    this.state.phase = "resolving";
    const { moon } = this.match.showdown;
    this.wait(400, () => {
      this.broadcast("events", [{ type: "clash", moon }] satisfies GameEvent[]);
      this.wait(500, () => {
        this.publish(clash(this.match, moon));
        this.wait(900, () => {
          this.state.phase = "playing";
          this.resumeTurn();
          this.schedule();
        });
      });
    });
  }

  private resolveTurn() {
    this.nextStep?.clear();
    const events = finishTurn(this.match);
    if (this.match.winner !== -1) { return this.end(events); }
    this.state.phase = "resolving";
    this.publish(events);
    if (this.isMissed()) {
      this.wait(1200, () => { this.state.phase = "over"; });
    } else {
      this.wait(events.length > 0 ? 900 : 200, () => this.beginTurn());
    }
  }

  /** In order, so it doesn't tell what comes next. */
  protected sendDeck(client: Client) {
    const seat = this.seats.indexOf(client.sessionId);
    if (seat !== -1 && this.match) { client.send("deck", [...this.decks[seat]].sort()); }
  }

  protected sendHand(client: Client) {
    const seat = this.seats.indexOf(client.sessionId);
    if (seat === -1) { return; }
    const side = this.match?.sides[seat];
    client.send("hand", { seat, cards: side?.hand ?? [], looking: side?.looking ?? [] });
  }

  /** Writes down what was played. The state still has the monsters from before, also those it destroyed. */
  private log(events: GameEvent[]) {
    const { plays, monsters } = this.state;
    for (const event of events) {
      if (event.type === "play" || event.type === "activate" || event.type === "equip") {
        const { type, seat, card, look = "" } = event, target = type === "activate" ? event.target : event.monster;
        const crew = type === "equip" ? undefined : event.crew;
        const by = this.match.partner && seat === 0 ? (crew === undefined || crew === this.match.lead ? this.state.sides[0].name : this.state.partner.name) : "";
        plays.push(new PlayState({ seat, card, look, round: this.match.round, action: type !== "play", onto: monsters.get(String(target))?.card ?? "", by }));
      } else if (event.type === "resolve" && event.fizzled) {
        const play = [...plays].reverse().find(({ seat, card, lost }) => seat === event.seat && card === event.card && !lost);
        if (play) { play.lost = true; }
      } else if (event.type === "gamble" || event.type === "bounty") {
        const { seat, card } = event, news = event.type === "bounty" ? "bounty" : event.won ? "won" : "lost";
        plays.push(new PlayState({ seat, card, look: (event.type === "gamble" && event.look) || "", round: this.match.round, news }));
      }
    }
  }

  /** Copies the match into the synchronized state, and tells clients what happened. */
  protected publish(events: GameEvent[]) {
    const { match, state } = this;
    this.log(events);
    tally(this.counts, events, (seat, crew) => this.countsFor(seat, crew));
    this.recap?.observe(match, events);
    if (state.phase !== "finisher") { this.react(events); }
    state.round = match.round;
    state.turn = match.turn;
    state.first = match.first;
    state.sudden = match.sudden;
    state.winner = match.winner;
    state.winMoon = match.winMoon;
    state.cast = match.cast;
    state.dark = match.dark;
    match.sides.forEach((side, seat) => showSide(state.sides[seat], side));
    if (match.partner) { showSide(state.partner, match.partner); }
    match.moons.forEach((moon, i) => Object.assign(state.moons[i], moon));
    const alive = new Set(match.monsters.map((m) => String(m.id)));
    for (const id of [...state.monsters.keys()]) {
      if (!alive.has(id)) { state.monsters.delete(id); }
    }
    for (const m of match.monsters) {
      const id = String(m.id);
      const known = state.monsters.get(id);
      if (known) { Object.assign(known, m); } else { state.monsters.set(id, new MonsterState(m)); }
    }
    const gearIds = new Set(match.gears.map((g) => String(g.id)));
    for (const id of [...state.gears.keys()]) {
      if (!gearIds.has(id)) { state.gears.delete(id); }
    }
    for (const g of match.gears) {
      const id = String(g.id);
      const known = state.gears.get(id);
      if (known) { Object.assign(known, g); } else { state.gears.set(id, new GearState(g)); }
    }
    const { chain, ...showdown } = match.showdown ?? { moon: -1, opening: false, done: false, passed: 0, chain: [] as ChainItem[] };
    Object.assign(state.showdown, showdown);
    // Tricks and Actions are only ever added to and taken from the end
    while (state.showdown.chain.length > chain.length) { state.showdown.chain.pop(); }
    for (const { id, seat, card, monster = -1, moon = -1, source, gear = -1, look = "", crew = -1, twice = false } of chain.slice(state.showdown.chain.length)) {
      state.showdown.chain.push(new ChainState({ id, seat, card, monster, moon, source, gear, look, crew, twice }));
    }
    showBet(state.bet, match.bets[0]);
    if (events.length > 0) { this.broadcast("events", events); }
    for (const client of this.clients) { this.sendHand(client); }
  }
}

export type { Phase };
