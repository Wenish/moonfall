import { randomUUID } from "node:crypto";
import { Room, matchMaker, type Client } from "colyseus";
import type { CafeRoom } from "./CafeRoom.js";
import { GuestState, LitterState, createLobbyState, type LobbyState } from "./schema/LobbyState.js";
import { AccountError, discordName, loadProfile, login, logout, playerOf, register, signInWithDiscord, updateProfile } from "../profiles.js";
import { canUseDiscord } from "../discord.js";
import { DECK_MAX, MAX_DECKS, addCopy, boosterPrice, buyPrice, cleanDeckName, finishStep, fitEnergy, freeFor, isCard, isFree, isPlanet, openBooster, openEnergyBooster, putDeck, sellPrice, sellable, starterDeck, takeCopy, whyNotSave, type Profile, type Pull } from "../shared/collection.js";
import { GRADING_FEE, gradeAt, newCopy, newId, readWare, wareKey } from "../shared/grading.js";
import { loadStock, opened, restock, stock } from "../shop.js";
import { settled, whatFailed, type Saving } from "../storage.js";
import { Trades } from "../trades.js";
import { CARDS } from "../shared/cards.js";
import { PLANET_PILE } from "../shared/constants.js";
import { activeSeat } from "../shared/rules.js";
import { COFFEE, COFFEE_TIMES, CUP_IN_HAND, GUEST_NAMES, LITTER, LITTER_SECONDS, LOBBY_CLIENTS, PRIZE_SECONDS, REACH, ROBOT, SIPS, SIP_SECONDS, SPOUTS, TABLES, atBin, chairSpot, cleanChat, clearSpot, distance, isBrewing, isNameOf, showPull, step, uniqueName, writePreview, type Drink, type Walker } from "../shared/lobby.js";

/** The browser closed or reloaded the page: that guest isn't coming back under the same session. */
const PAGE_GONE = 1001;
const RECONNECT_SECONDS = 20;
/** How often the miniature matches on the tables are redrawn. */
const PREVIEW_MS = 2000;
/** A guest can say one thing this often, and a few at once after a pause. */
const CHAT_MS = 1500, CHAT_BURST = 4;

/** What pages from before cards had a condition are told when they trade. */
const OLD_PAGE = "Cards have grades now! Reload the page to trade";

const isNumber = (value: unknown): value is number => Number.isFinite(value);
const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/** Changes a profile, or returns why not. */
type Change = (profile: Profile, saving: Saving) => string | void | Promise<string | void>;

/** The café floor. Guests walk around, and each table is where one CafeRoom is played. */
export class LobbyRoom extends Room<{ state: LobbyState }> {
  maxClients = LOBBY_CLIENTS;
  maxMessagesPerSecond = 40;
  seatReservationTimeout = 30;
  state = createLobbyState();

  private walkers = new Map<string, Walker>();
  /** Whose profile each guest has, by session. Never in the state: it works like a password. */
  private players = new Map<string, string>();
  /** The dessert each guest goes by without Discord. */
  private desserts = new Map<string, string>();
  /** Guests waiting for an answer about their account. */
  private atDoor = new Set<string>();
  /** Until when each guest has used up what they may say. */
  private chatted = new Map<string, number>();
  /** The CafeRoom at each table, "" when free. */
  private matches = TABLES.map(() => "");
  /** The cup each guest has or waits for, and from when they can take the next sip. */
  private cups = new Map<string, { sipAt: number }>();
  /** The cups on the floor, oldest first, and when they fell. */
  private litter: { id: string; at: number }[] = [];
  /** Until when guests hold up the super rare they pulled. */
  private prizes = new Map<string, number>();
  prizeSeconds = PRIZE_SECONDS;
  private littered = 0;
  litterSeconds = LITTER_SECONDS;
  private robot: Walker = { x: ROBOT.x, z: ROBOT.z, dx: 0, dz: 0, goal: null };
  /** Seconds the robot still chews. */
  private chewing = 0;
  /** The boosters guests are opening, and what's in them. The others only get to see a card once it's turned over. */
  private opening = new Map<string, { pulls: Pull[]; turned: Set<number> }>();
  private trades = new Trades({
    player: (guest) => this.players.get(guest),
    name: (guest) => this.state.guests.get(guest)?.name ?? "Someone",
    free: (guest) => { const g = this.state.guests.get(guest); return !!g && g.table === -1 && !g.away && !g.pack && !this.atDoor.has(guest); },
    send: (guest, type, data) => this.clients.getById(guest)?.send(type, data),
    show: (guest, trading) => { const g = this.state.guests.get(guest); if (g) { g.trading = trading; } },
    refresh: async (guest) => { const client = this.clients.getById(guest); if (client) { await this.sendProfile(client); } },
  });
  /** Sitting down waits for the matchmaker, so guests are served one at a time. */
  private queue: Promise<void> = Promise.resolve();
  /** The database takes a moment, so what a guest does with their cards happens one after the other, in the order they asked. */
  private turns = new Map<string, Promise<void>>();

  messages = {
    /** A direction to walk in, or a spot to walk to. */
    walk: (client: Client, data: any) => {
      const walker = this.walkers.get(client.sessionId);
      if (!walker) { return; }
      if (isNumber(data?.dx) && isNumber(data.dz)) {
        Object.assign(walker, { dx: Math.sign(data.dx), dz: Math.sign(data.dz), goal: null });
      } else if (isNumber(data?.x) && isNumber(data.z)) {
        Object.assign(walker, { dx: 0, dz: 0, goal: clearSpot({ x: data.x, z: data.z }) });
      }
    },
    /** Sit down at a table, or at whichever suits when none is given. Answers "seat" or "refused". */
    sit: (client: Client, data: any) => {
      const { ticket } = data ?? {};
      const table = Number.isInteger(data?.table) && data.table in TABLES ? data.table as number : null;
      this.enqueue(client, async () => {
        const guest = this.state.guests.get(client.sessionId);
        if (!guest || guest.table !== -1 || guest.away) { return; }
        if (isBrewing(guest.coffee)) { client.send("refused", { ticket, reason: "Your coffee is almost ready" }); return; }
        this.putAway(client.sessionId, guest);
        try {
          client.send("seat", { ticket, reservation: await this.seat(client.sessionId, guest, table) });
        } catch {
          this.stand(client.sessionId);
          client.send("refused", { ticket, reason: "That table was just taken" });
        }
      });
    },
    /** Take the lesson at the tutorial table, or with `advanced` those at the table next to it. Everyone gets a round of their own. Answers like "sit". */
    learn: (client: Client, data: any) => {
      this.enqueue(client, async () => {
        const guest = this.state.guests.get(client.sessionId);
        if (!guest || guest.table !== -1 || guest.away) { return; }
        const { ticket, advanced } = data ?? {};
        if (isBrewing(guest.coffee)) { client.send("refused", { ticket, reason: "Your coffee is almost ready" }); return; }
        this.putAway(client.sessionId, guest);
        guest.away = true;
        try {
          client.send("seat", { ticket, reservation: await matchMaker.create(advanced === true ? "tactics" : "lesson", { name: guest.name, player: this.players.get(client.sessionId) }) });
        } catch {
          this.stand(client.sessionId);
          client.send("refused", { ticket, reason: "The bot is on a break. Try again" });
        }
      });
    },
    /** Watch the match at a table, without sitting down. Answers like "sit". */
    watch: (client: Client, data: any) => {
      this.enqueue(client, async () => {
        const guest = this.state.guests.get(client.sessionId);
        if (!guest || guest.table !== -1 || guest.away) { return; }
        const { ticket, table } = data ?? {};
        this.putAway(client.sessionId, guest);
        try {
          client.send("seat", { ticket, reservation: await this.watch(table) });
        } catch {
          client.send("refused", { ticket, reason: "That match can't be watched right now" });
        }
      });
    },
    /** A free coffee from the machine, an espresso unless `drink` is "cappuccino". They stand there until the cup is in their hand. */
    coffee: (client: Client, data: any) => {
      const guest = this.state.guests.get(client.sessionId);
      const walker = this.walkers.get(client.sessionId);
      // a page can be a few steps ahead of the server
      if (!guest || guest.table !== -1 || guest.away || guest.coffee || distance(walker, COFFEE) > REACH) { return; }
      const others = [...this.state.guests.values()];
      const spout = SPOUTS.findIndex((_, i) => !others.some((g) => g.coffee === i + 1));
      if (spout === -1) { client.send("denied", "Both spouts are taken. One moment"); return; }
      Object.assign(walker, { x: COFFEE.x + SPOUTS[spout], z: COFFEE.z, goal: null });
      guest.x = walker.x;
      guest.z = walker.z;
      const drink: Drink = data?.drink === "cappuccino" ? "cappuccino" : "espresso";
      Object.assign(guest, { coffee: spout + 1, drink, sips: SIPS[drink] });
      const cup = { sipAt: 0 };
      this.cups.set(client.sessionId, cup);
      const player = this.players.get(client.sessionId);
      this.inTurn(client, async () => { if (!(await loadProfile(player)).guide.done.includes("coffee")) { await this.save(client, player, (profile) => { finishStep(profile, "coffee"); }); } });
      const after = (seconds: number, act: () => void) =>
        this.clock.setTimeout(() => { if (this.cups.get(client.sessionId) === cup) { act(); } }, seconds * 1000);
      after(COFFEE_TIMES.taken, () => { guest.coffee = CUP_IN_HAND; });
      if (drink === "espresso") {
        for (let i = 0; i < SIPS.espresso; i++) { after(COFFEE_TIMES.sip + i * SIP_SECONDS.espresso, () => { guest.sips--; }); }
      }
    },
    /** One sip of a cappuccino. */
    sip: (client: Client) => {
      const guest = this.state.guests.get(client.sessionId);
      const cup = this.cups.get(client.sessionId);
      const now = Date.now();
      if (!guest || !cup || guest.coffee !== CUP_IN_HAND || guest.drink !== "cappuccino" || !guest.sips || now < cup.sipAt) { return; }
      cup.sipAt = now + SIP_SECONDS.cappuccino * 1000;
      guest.sips--;
    },
    /** Lets go of the cup: into the trash can when they stand at it, else on the floor. */
    drop: (client: Client) => {
      const guest = this.state.guests.get(client.sessionId);
      const walker = this.walkers.get(client.sessionId);
      if (!guest || guest.table !== -1 || guest.away || guest.coffee !== CUP_IN_HAND) { return; }
      if (!atBin(walker)) {
        if (this.litter.length >= LITTER.full) { client.send("denied", "The floor is full of cups. Use the trash can"); return; }
        const angle = Math.random() * Math.PI * 2;
        const spot = clearSpot({ x: walker.x + Math.cos(angle) * 0.4, z: walker.z + Math.sin(angle) * 0.4 });
        const id = String(this.littered++);
        this.litter.push({ id, at: Date.now() });
        this.state.litter.set(id, new LitterState({ ...spot, drink: guest.drink, spilled: guest.sips > 0 }));
      }
      this.cups.delete(client.sessionId);
      guest.coffee = 0;
      guest.sips = 0;
    },
    /** Says something to everyone on the floor. It isn't kept anywhere. */
    chat: (client: Client, data: any) => {
      const guest = this.state.guests.get(client.sessionId);
      const text = cleanChat(data);
      if (!guest || !text) { return; }
      const now = Date.now();
      const until = Math.max(now, this.chatted.get(client.sessionId) ?? 0) + CHAT_MS;
      if (until - now > CHAT_MS * CHAT_BURST) { client.send("chatRefused", "One sip at a time! Wait a moment"); return; }
      this.chatted.set(client.sessionId, until);
      guest.typing = false;
      this.broadcast("chat", { id: client.sessionId, text });
    },
    typing: (client: Client, on: any) => {
      const guest = this.state.guests.get(client.sessionId);
      if (guest) { guest.typing = on === true; }
    },
    stand: (client: Client) => this.enqueue(client, () => { this.stand(client.sessionId); return this.rename(client.sessionId); }),

    /** Asked for once the client listens to messages. */
    profile: (client: Client) => this.inTurn(client, () => this.sendProfile(client)),
    /** Puts the list of first steps away, or takes it out again. */
    guide: (client: Client, data: any) => this.change(client, (profile) => { profile.guide.hidden = data?.hidden === true; }),
    /** The free cards for two planets, once. */
    starter: (client: Client, data: any) => {
      const planets = Array.isArray(data?.planets) ? [...new Set(data.planets)].filter(isPlanet) : [];
      if (planets.length !== 2) { return; }
      this.change(client, (profile) => {
        if (profile.starter) { return "You already have your starter deck"; }
        profile.starter = true;
        finishStep(profile, "starter");
        const cards = starterDeck(planets);
        for (const id of cards) { addCopy(profile, id, newCopy(Math.random)); }
        putDeck(profile, { id: 1, name: "Starter deck", cards, energy: [] });
      });
    },
    /**
     * Gets a planet's booster, a free one if there is one, or an "energy" one, always for coins. It's in the profile as `unopened` until the
     * client says "opened", so it can't get lost on the way. Until then asking again costs nothing and brings the same one.
     * `known` is every card the client has: a page from before an update couldn't show the new ones.
     */
    booster: (client: Client, data: any) => {
      const planet = data?.planet;
      if (!isPlanet(planet) && planet !== "energy") { return; }
      const known = new Set(Array.isArray(data.known) ? data.known : []);
      this.change(client, (profile) => {
        if (!Object.keys(CARDS).every((id) => known.has(id))) { return "The café has new cards! Reload the page to get boosters"; }
        if (!profile.starter) { return "Take your free starter deck first"; }
        if (profile.unopened) { return; }
        const price = boosterPrice(planet);
        if (isFree(planet, profile)) { profile.packs--; } else if (profile.coins >= price) { profile.coins -= price; } else { return "Not enough coins"; }
        const pulls = planet === "energy" ? openEnergyBooster(profile, Math.random) : openBooster(planet, profile, Math.random);
        profile.unopened = { id: randomUUID(), planet, pulls };
        finishStep(profile, "booster");
      });
    },
    /** Has their booster in their hands: from here on it's for the others to watch, and changes nothing about the cards. */
    holdPack: (client: Client, data: any) => this.inTurn(client, async () => {
      const guest = this.state.guests.get(client.sessionId);
      const { unopened } = guest ? await loadProfile(this.players.get(client.sessionId)) : {};
      if (!unopened || unopened.id !== data?.id || guest.table !== -1 || guest.away || !this.players.has(client.sessionId)) { return; }
      this.trades.leave(client.sessionId);
      this.finishPack(client.sessionId, guest);
      this.opening.set(client.sessionId, { pulls: unopened.pulls, turned: new Set() });
      guest.pack = unopened.planet;
    }),
    ripPack: (client: Client) => this.inTurn(client, () => {
      const guest = this.state.guests.get(client.sessionId);
      if (guest && this.opening.has(client.sessionId)) { guest.ripped = true; }
    }),
    /** One of its cards is turned over, by its place in the booster. */
    turnCard: (client: Client, data: any) => this.inTurn(client, () => {
      const guest = this.state.guests.get(client.sessionId);
      const booster = this.opening.get(client.sessionId);
      const index = data?.index, pull = booster && Number.isInteger(index) ? booster.pulls[index] : null;
      if (!guest?.ripped || !pull || booster.turned.has(index)) { return; }
      booster.turned.add(index);
      guest.pulled.push(showPull(pull));
      if (CARDS[pull.card].rarity === "super") { guest.prize = showPull(pull); this.prizes.delete(client.sessionId); }
    }),
    putPackAway: (client: Client) => this.inTurn(client, () => {
      const guest = this.state.guests.get(client.sessionId);
      if (guest) { this.finishPack(client.sessionId, guest); }
    }),
    /** All cards of a booster are turned over. */
    opened: (client: Client, data: any) => {
      this.change(client, (profile) => {
        if (profile.unopened?.id === data?.id) { profile.unopened = null; }
      });
    },
    /** Asks the guest of that session to trade cards. They answer with "tradeAnswer", or by asking back. */
    tradeAsk: (client: Client, data: any) => this.trade(client, (id, now) => this.trades.ask(id, data?.guest, now)),
    tradeAnswer: (client: Client, data: any) => this.trade(client, (id, now) => this.trades.answer(id, data?.guest, data?.yes === true, now)),
    /** All cards this side puts in. */
    tradeOffer: (client: Client, data: any) => this.trade(client, (id, now) => this.trades.offer(id, data?.cards, now)),
    tradeReady: (client: Client, data: any) => this.trade(client, (id, now) => this.trades.ready(id, data, now)),
    tradeLeave: (client: Client) => this.trade(client, (id) => this.trades.leave(id)),
    /** Buys one of the cards that players sold, by its `wareKey`. */
    buy: async (client: Client, data: any) => {
      const key = data?.ware;
      const ware = typeof key === "string" ? readWare(key) : null;
      await this.change(client, async (profile, saving) => {
        if (!ware || !isCard(ware.card)) { return OLD_PAGE; }
        if (!profile.starter) { return "Take your free starter deck first"; }
        const soldOut = "The cashier has none of it. Someone has to sell one first";
        if (!stock.get(key)) { return soldOut; }
        const price = buyPrice(ware.card, ware.copy);
        if (profile.coins < price) { return "Not enough coins"; }
        if (!await restock(saving, key, -1)) { return soldOut; } // someone was faster
        profile.coins -= price;
        addCopy(profile, ware.card, { ...ware.copy, id: newId(Math.random) });
      });
      this.showStock();
    },
    /** Sells copies of a card to the cashier, who sells them on. Enough for all decks have to stay. */
    sell: async (client: Client, data: any) => {
      const card = data?.card;
      const ids: unknown[] = Array.isArray(data?.ids) ? [...new Set(data.ids)] : [];
      await this.change(client, async (profile, saving) => {
        if (!isCard(card) || !ids.length) { return OLD_PAGE; }
        if (ids.length > sellable(profile, card)) { return "You can only sell cards that aren't in your decks"; }
        const sold = ids.map((id) => takeCopy(profile, card, id as number));
        if (!sold.every((copy) => copy)) { return "You don't have that card anymore"; }
        const wares = new Map<string, number>();
        for (const copy of sold) {
          const key = wareKey(card, copy);
          profile.coins += sellPrice(card, copy);
          wares.set(key, (wares.get(key) ?? 0) + 1);
        }
        // always in the same order, so two who sell at once never wait for each other
        for (const key of [...wares.keys()].sort()) { await restock(saving, key, wares.get(key)); }
      });
      this.showStock();
    },
    /** Has a copy graded, for good. Answers "graded" with what it was and what it became. */
    grade: async (client: Client, data: any) => {
      const { card, id } = data ?? {};
      if (!isCard(card)) { return; }
      let result: { card: string; id: number; from: number; grade: number };
      await this.change(client, (profile, { afterwards }) => {
        const copy = profile.copies[card]?.find((other) => other.id === id);
        if (!copy) { return "You don't have that card anymore"; }
        if (copy.graded) { return "It has its grade already, and keeps it"; }
        const fee = GRADING_FEE[CARDS[card].rarity];
        if (profile.coins < fee) { return "Not enough coins"; }
        profile.coins -= fee;
        const from = copy.grade;
        copy.grade = gradeAt(from, Math.random);
        copy.graded = true;
        finishStep(profile, "grade");
        afterwards(() => { result = { card, id, from, grade: copy.grade }; });
      });
      if (result) { client.send("graded", result); }
    },
    /** Saves a deck in its place, a new one or in place of the one there. Energy cards that don't go with it, or aren't free, are replaced. */
    deck: (client: Client, data: any) => {
      const { id, name, cards, energy } = data ?? {};
      if (!Number.isInteger(id) || id < 1 || id > MAX_DECKS) { return; }
      if (!Array.isArray(cards) || cards.length > DECK_MAX || !cards.every(isCard)) { return; }
      if (!Array.isArray(energy) || energy.length > PLANET_PILE || !energy.every(isCard)) { return; }
      this.change(client, (profile) => {
        if (!profile.starter) { return "Take your free starter deck first"; }
        const free = freeFor(profile, id), reason = whyNotSave(cards, free);
        if (reason) { return reason; }
        putDeck(profile, { id, name: cleanDeckName(name, id), cards, energy: fitEnergy(energy, cards, free) });
        finishStep(profile, "deck");
      });
    },
    /** Takes a deck apart. Its cards can go in others then. */
    deleteDeck: (client: Client, data: any) => this.change(client, (profile) => { profile.decks = profile.decks.filter(({ id }) => id !== data?.id); }),
    register: (client: Client, data: any) => this.account(client, async () => {
      const player = this.players.get(client.sessionId);
      return { player, key: await register(player, data ?? {}) };
    }),
    login: (client: Client, data: any) => this.account(client, () => login(data ?? {})),
    /** `code` is from Discord, `web` says from its window, `key` is the login this browser has. */
    discord: (client: Client, data: any) => this.account(client, () => signInWithDiscord(this.players.get(client.sessionId), data ?? {})),
    /** `key` is the login to end, `guest` who to be from now on. */
    logout: (client: Client, data: any) => this.account(client, async () => {
      await logout(data?.key);
      return { player: await playerOf(data?.guest), key: null };
    }),
  };

  async onCreate() {
    await opened;
    this.setTimestep((ms) => { this.walk(ms / 1000); this.clean(ms / 1000); }, 50);
    this.showStock();
    this.state.discord = canUseDiscord();
    this.clock.setInterval(() => { this.watchTables(); this.showStock(); }, 250);
    this.clock.setInterval(() => this.drawPreviews(), PREVIEW_MS);
  }

  /** What guests asked for just before still gets saved. */
  async onDispose() {
    await Promise.all(this.turns.values());
    await settled();
  }

  async onJoin(client: Client, options: any) {
    const player = await playerOf(options?.key);
    const own = await discordName(player);
    const taken = this.names();
    if (GUEST_NAMES.includes(options?.name)) { this.desserts.set(client.sessionId, options.name); }
    const guest = new GuestState({
      name: this.nameFor(client.sessionId, own, taken), x: Math.random() - 0.5, z: 0.4 + Math.random() * 2.4,
    });
    this.walkers.set(client.sessionId, { x: guest.x, z: guest.z, dx: 0, dz: 0, goal: null });
    if (typeof options?.match === "string") { this.returnToTable(guest, options.match, taken, player); }
    this.state.guests.set(client.sessionId, guest);
    this.players.set(client.sessionId, player);
  }

  private names() { return new Set([...this.state.guests.values()].map((g) => g.name)); }

  /** What to call a guest: `own`, their Discord name, if they signed in with it, else a dessert. */
  private nameFor(sessionId: string, own: string | null, taken: Set<string>): string {
    if (own) { return uniqueName(own, taken); }
    const free = GUEST_NAMES.filter((name) => !taken.has(name));
    const dessert = this.desserts.get(sessionId);
    return free.includes(dessert) ? dessert : pick(free);
  }

  /** Gives a guest the right name after signing in or out. At a table they keep the one they play with. */
  private async rename(sessionId: string) {
    const player = this.players.get(sessionId);
    if (!player) { return; }
    const own = await discordName(player);
    const guest = this.state.guests.get(sessionId);
    // they can have left, sat down or signed in as someone else while the database answered
    if (!guest || guest.table !== -1 || guest.away || this.players.get(sessionId) !== player) { return; }
    if (own ? isNameOf(own, guest.name) : GUEST_NAMES.includes(guest.name)) { return; }
    guest.name = this.nameFor(sessionId, own, this.names());
  }

  onDrop(client: Client, code?: number) {
    const walker = this.walkers.get(client.sessionId);
    if (walker) { Object.assign(walker, { dx: 0, dz: 0, goal: null }); }
    const guest = this.state.guests.get(client.sessionId);
    if (guest) { guest.typing = false; }
    this.trades.leave(client.sessionId, `${guest?.name ?? "The other guest"} lost the connection`);
    if (code !== PAGE_GONE) { this.allowReconnection(client, RECONNECT_SECONDS).catch(() => {}); }
  }

  /** Tells them what they have: something can have changed while they were gone. */
  onReconnect(client: Client) { this.inTurn(client, () => this.sendProfile(client)); }

  onLeave(client: Client) {
    this.trades.forget(client.sessionId, `${this.state.guests.get(client.sessionId)?.name ?? "The other guest"} left`);
    this.opening.delete(client.sessionId);
    this.prizes.delete(client.sessionId);
    this.walkers.delete(client.sessionId);
    this.cups.delete(client.sessionId);
    this.chatted.delete(client.sessionId);
    this.players.delete(client.sessionId);
    this.desserts.delete(client.sessionId);
    this.state.guests.delete(client.sessionId);
  }

  /** The booster is gone from their hands. A super rare from it is held up for a while longer. */
  private finishPack(sessionId: string, guest: GuestState) {
    this.opening.delete(sessionId);
    Object.assign(guest, { pack: "", ripped: false });
    guest.pulled.clear();
    if (!guest.prize || this.prizes.has(sessionId)) { return; }
    const until = Date.now() + this.prizeSeconds * 1000;
    this.prizes.set(sessionId, until);
    this.clock.setTimeout(() => {
      // another one can have come within that time
      if (this.prizes.get(sessionId) === until) { this.prizes.delete(sessionId); guest.prize = ""; }
    }, this.prizeSeconds * 1000);
  }

  /** Ends what a guest does with cards on the floor. Nothing gets lost: a booster stays `unopened` until it's through. */
  private putAway(sessionId: string, guest: GuestState) {
    this.trades.leave(sessionId);
    this.finishPack(sessionId, guest);
    this.prizes.delete(sessionId);
    guest.prize = "";
  }

  /** What the cashier has, which guests of other floors change too. */
  private showStock() {
    for (const id of [...this.state.stock.keys()]) { if (!stock.has(id)) { this.state.stock.delete(id); } }
    for (const [id, count] of stock) { if (this.state.stock.get(id) !== count) { this.state.stock.set(id, count); } }
  }

  private async sendProfile(client: Client) {
    const player = this.players.get(client.sessionId);
    if (!player) { return; }
    const profile = await loadProfile(player);
    // they can have logged in as someone else meanwhile
    if (this.players.get(client.sessionId) === player) { client.send("profile", profile); }
  }

  /** Does this once everything the guest asked for before is done. */
  private inTurn(client: Client, job: () => void | Promise<void>): Promise<void> {
    const id = client.sessionId;
    const turn = (this.turns.get(id) ?? Promise.resolve()).then(job)
      .catch((e) => console.error("guest:", whatFailed(e)))
      .finally(() => { if (this.turns.get(id) === turn) { this.turns.delete(id); } });
    this.turns.set(id, turn);
    return turn;
  }

  /** For messages about trades. They count from when they came in. */
  private trade(client: Client, job: (guest: string, now: number) => Promise<void>) {
    const now = Date.now();
    return this.inTurn(client, () => job(client.sessionId, now));
  }

  /** Changes a guest's profile, unless `change` returns why not. Either way they're told what they have now. */
  private change(client: Client, change: Change): Promise<void> {
    const player = this.players.get(client.sessionId); // it's theirs, even when they leave or log in before it's their turn
    return player ? this.inTurn(client, () => this.save(client, player, change)) : Promise.resolve();
  }

  private async save(client: Client, player: string, change: Change) {
    let reason: string | void;
    try {
      await updateProfile(player, async (profile, saving) => {
        reason = await change(profile, saving);
        if (reason) { throw reason; } // nothing gets saved
      });
    } catch (e) {
      if (e !== reason || !reason) {
        client.send("denied", "The café couldn't write that down. Try again");
        await loadStock(); // the connection can have broken just after it was saved
        throw e;
      }
    }
    if (reason) { client.send("denied", reason); }
    await this.sendProfile(client);
  }

  /** Changes who a guest is. Answers "account" with their new key, or with what went wrong. */
  private async account(client: Client, enter: () => Promise<{ player: string; key: string | null; claimed?: boolean }>) {
    const id = client.sessionId;
    if (!this.players.has(id) || this.atDoor.has(id)) { return; }
    this.atDoor.add(id);
    await this.inTurn(client, () => this.enter(client, enter));
  }

  private async enter(client: Client, enter: () => Promise<{ player: string; key: string | null; claimed?: boolean }>) {
    const id = client.sessionId;
    await this.trades.leave(id);
    try {
      const { player, key, claimed } = await enter();
      if (this.players.has(id)) { this.players.set(id, player); }
      await this.rename(id);
      client.send("account", { key, claimed, profile: await loadProfile(player) });
    } catch (e) {
      if (!(e instanceof AccountError)) { console.error("account:", whatFailed(e)); }
      client.send("account", { error: e instanceof AccountError ? e.message : "That didn't work. Try again" });
    } finally {
      this.atDoor.delete(id);
    }
  }

  private enqueue(client: Client, job: () => void | Promise<void>) {
    this.inTurn(client, () => this.queue = this.queue.then(job).catch((e) => console.error(whatFailed(e))));
  }

  private walk(dt: number) {
    for (const [id, walker] of this.walkers) {
      const guest = this.state.guests.get(id);
      if (!guest || guest.table !== -1 || guest.away || isBrewing(guest.coffee)) { continue; }
      step(walker, dt);
      guest.x = walker.x;
      guest.z = walker.z;
    }
  }

  /** The robot drives to cups that lay around for too long and eats them, then goes back to its place. */
  private clean(dt: number) {
    const { robot } = this;
    this.chewing = Math.max(0, this.chewing - dt);
    if (this.chewing) { return; }
    const [oldest] = this.litter;
    const due = oldest && (Date.now() - oldest.at >= this.litterSeconds * 1000 || this.litter.length > LITTER.crowded);
    const { x, z } = due ? this.state.litter.get(oldest.id) : ROBOT;
    if (due && distance(robot, { x, z }) <= ROBOT.reach) {
      this.litter.shift();
      this.state.litter.delete(oldest.id);
      this.chewing = ROBOT.chew;
      return;
    }
    robot.goal = { x, z };
    step(robot, dt * ROBOT.pace);
    this.state.robot.x = robot.x;
    this.state.robot.z = robot.z;
  }

  private match(table: number) {
    return matchMaker.getLocalRoomById(this.matches[table]) as unknown as CafeRoom | undefined;
  }

  private sitters(table: number) {
    return [...this.state.guests.values()].filter((g) => g.table === table);
  }

  private takeChair(guest: GuestState, table: number) {
    guest.chair = this.sitters(table).some((g) => g.chair === 0) ? 1 : 0;
    guest.table = table;
    Object.assign(guest, chairSpot(table, guest.chair));
  }

  private async seat(sessionId: string, guest: GuestState, wanted: number | null) {
    this.watchTables();
    const find = (status: string) => this.state.tables.findIndex((t, i) => t.status === status && this.sitters(i).length < 2);
    let table = wanted ?? find("waiting");
    if (table === -1) { table = find("free"); }
    const options = { name: guest.name, player: this.players.get(sessionId) };
    if (table === -1) {
      guest.away = true;
      return matchMaker.joinOrCreate("cafe", options);
    }
    if (!this.match(table)) { this.matches[table] = (await matchMaker.createRoom("cafe", {})).roomId; }
    const reservation = await matchMaker.joinById(this.matches[table], options);
    this.takeChair(guest, table);
    this.watchTables();
    return reservation;
  }

  /** Matches are locked once they start, so only the floor can let someone in to watch. */
  private async watch(table: unknown) {
    const match = Number.isInteger(table) && this.match(table as number);
    if (!match || !match.match) { throw new Error("no match there"); }
    const [listing] = await matchMaker.query({ roomId: match.roomId });
    return matchMaker.reserveSeatFor(listing, { spectate: true });
  }

  /** Which chair a player of the match sits on. A bot has the one that's left. */
  private chairOf(table: number, seat: number): number {
    const { sides } = this.match(table).state;
    const sitters = this.sitters(table);
    const chair = (s: number) => sitters.find((g) => g.name === sides[s].name)?.chair;
    return chair(seat) ?? 1 - (chair(1 - seat) ?? 1 - seat);
  }

  private drawPreviews() {
    this.state.tables.forEach((table, i) => {
      const match = this.match(i)?.match;
      if (match) { table.preview = writePreview(match, (seat) => this.chairOf(i, seat)); }
    });
  }

  /** Someone reloaded the page during a match: puts them back on their chair, under the name they play with. */
  private returnToTable(guest: GuestState, roomId: string, taken: Set<string>, player: string) {
    const match = matchMaker.getLocalRoomById(roomId) as unknown as CafeRoom | undefined;
    if (match?.roomName === "lesson" || match?.roomName === "tactics") { guest.away = true; }
    if (match?.roomName !== "cafe") { return; }
    const side = match.state.sides[match.seatOf(player)]
      ?? match.state.sides.find((s) => GUEST_NAMES.includes(s.name) && !taken.has(s.name));
    if (!side || taken.has(side.name)) { return; }
    guest.name = side.name;
    let table = this.matches.indexOf(roomId);
    if (table === -1) { table = this.state.tables.findIndex((_, i) => !this.match(i) && this.sitters(i).length === 0); }
    if (table === -1 || this.sitters(table).length > 1) { guest.away = true; return; }
    this.matches[table] = roomId;
    this.takeChair(guest, table);
  }

  private stand(sessionId: string) {
    const guest = this.state.guests.get(sessionId);
    const walker = this.walkers.get(sessionId);
    if (!guest || !walker) { return; }
    if (guest.table !== -1) {
      Object.assign(walker, clearSpot(chairSpot(guest.table, guest.chair)), { dx: 0, dz: 0, goal: null });
    }
    guest.table = -1;
    guest.away = false;
    guest.x = walker.x;
    guest.z = walker.z;
  }

  /** Shows what goes on at each table to everyone on the floor. */
  private watchTables() {
    this.state.tables.forEach((table, i) => {
      const match = this.match(i);
      if (!match) {
        this.matches[i] = "";
        Object.assign(table, { status: "free", bot: false, text: "", turn: -1, preview: "" });
        return;
      }
      const { phase, sides } = match.state;
      const [a, b] = sides;
      const waiting = phase === "waiting";
      table.status = waiting && !match.locked ? "waiting" : "playing";
      table.bot = !waiting && (a.bot || b.bot);
      table.turn = match.match && phase !== "finisher" && phase !== "over" ? this.chairOf(i, activeSeat(match.match)) : -1;
      table.text = phase === "choosing" ? "Choosing their decks" : waiting ? (match.state.patient ? "Waiting for a player" : "Waiting for an opponent") : `${a.name} ${a.score} : ${b.score} ${b.name}`;
    });
  }
}
