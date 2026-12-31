import { CloseCode, Room, matchMaker, type Client } from "colyseus";
import type { CafeRoom } from "./CafeRoom.js";
import type { LobbyRoom } from "./LobbyRoom.js";
import { Challenges } from "../challenges.js";
import { INVITE_PASS, endInvites, findInvite, inviteOf, mayTry, wrongTry } from "../invites.js";
import { GuestState, type FloorState } from "./schema/LobbyState.js";
import { wearLook } from "../closet.js";
import { createHome, loadHome } from "../homes.js";
import { LiftError, liftFor, rideTo, ringAt, whyKeptOut } from "../lift.js";
import { answerFriend, arrivals, arrive, arrivedFor, askFriend, blockPlayer, blocksChanged, bondChanged, bondsOf, friendsHere, keepingApart, knows, leave, otherOf, presenceOf, rememberBonds, removeFriend, related, travelTo, unblock, type PresentFloor } from "../friends.js";
import type { BondRelation, FriendsView } from "../shared/friends.js";
import { knownGuests, publicName, setNickname } from "../profiles.js";
import { AccountError, loadLook, loadPlayerCard, loadProfile, login, logout, playerOf, register, signInWithDiscord, updateProfile } from "../profiles.js";
import { DECK_MAX, MAX_DECKS, cleanDeckName, finishStep, fitEnergy, freeFor, isCard, putDeck, whyNotSave, type Profile, type Pull } from "../shared/collection.js";
import { today } from "../nights.js";
import { claimMilestone, wearTitle } from "../shared/milestones.js";
import { swapOrder } from "../shared/orders.js";
import { loadStock } from "../shop.js";
import { settled, whatFailed, type Saving } from "../storage.js";
import { Trades } from "../trades.js";
import { CARDS } from "../shared/cards.js";
import { PLANET_PILE } from "../shared/constants.js";
import { EMOTES, isEmote } from "../shared/emotes.js";
import { packLook } from "../shared/look.js";
import { activeSeat } from "../shared/rules.js";
import { GUEST_NAMES, PRIZE_SECONDS, cleanChat, isNameOf, showPull, uniqueName, writePreview, type Place, type Spot, type Walker } from "../shared/lobby.js";

/** The browser closed or reloaded the page: that guest isn't coming back under the same session. */
const PAGE_GONE = 1001;
const RECONNECT_SECONDS = 20;
/** How often the miniature matches on the tables are redrawn. */
const PREVIEW_MS = 2000;
/** A guest can say one thing this often, and a few at once after a pause. */
const CHAT_MS = 1500, CHAT_BURST = 4;
/** They can wave and dance this often. */
const EMOTE_MS = 800;

/** Ends the wait for a dropped guest of some floor, by their session. */
const waitsFor = new Map<string, () => Promise<void>>();

export const isNumber = (value: unknown): value is number => Number.isFinite(value);
const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/** Changes a profile, or returns why not. */
export type Change = (profile: Profile, saving: Saving) => string | void | Promise<string | void>;

/**
 * Somewhere guests walk around: the café, the furniture store or a player's room. What they can do in all of them is here: talk, trade,
 * open boosters, change their decks and account, and play or watch at tables, where each match is a CafeRoom.
 */
export abstract class FloorRoom<S extends FloorState = FloorState> extends Room<{ state: S }> implements PresentFloor {
  maxMessagesPerSecond = 40;
  seatReservationTimeout = 30;

  /** What they walk around in. */
  protected abstract place: Place;
  protected walkers = new Map<string, Walker>();
  /** Whose profile each guest has, by session. Never in the state: it works like a password. */
  protected players = new Map<string, string>();
  /** The dessert each guest goes by without Discord. */
  private desserts = new Map<string, string>();
  /** Guests waiting for an answer about their account. */
  private atDoor = new Set<string>();
  /** Until when each guest has used up what they may say. */
  private chatted = new Map<string, number>();
  /** When each guest can do the next emote. */
  private emoted = new Map<string, number>();
  /** The CafeRoom at each table, "" when free. */
  protected matches: string[] = [];
  /** Until when guests hold up the super rare they pulled. */
  private prizes = new Map<string, number>();
  prizeSeconds = PRIZE_SECONDS;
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
  private challenges = new Challenges({
    player: (guest) => this.players.get(guest),
    name: (guest) => this.state.guests.get(guest)?.name ?? "Someone",
    busy: (guest) => this.busyFor(guest),
    noTable: () => this.noTable(),
    send: (guest, type, data) => this.clients.getById(guest)?.send(type, data),
    after: (seconds, job) => { this.clock.setTimeout(job, seconds * 1000); },
  });
  /** Guests whose connection is lost for now. */
  private dropped = new Set<string>();
  /** Whether friends can be invited to this floor. */
  protected invites = false;
  /** Stops ringing at the door of a room, by guest. */
  private rings = new Map<string, () => void>();
  /** A match off the floor takes two when all tables are taken. */
  protected playsElsewhere = false;
  /** Sitting down waits for the matchmaker, so guests are served one at a time. */
  private queue: Promise<void> = Promise.resolve();
  /** The database takes a moment, so what a guest does with their cards happens one after the other, in the order they asked. */
  private turns = new Map<string, Promise<void>>();

  protected floorMessages = {
    /** A direction to walk in, or a spot to walk to. */
    walk: (client: Client, data: any) => {
      const walker = this.walkers.get(client.sessionId);
      if (!walker) { return; }
      if (isNumber(data?.dx) && isNumber(data.dz)) {
        if (data.dx || data.dz) { this.getUp(client.sessionId); this.stopEmote(client.sessionId); }
        Object.assign(walker, { dx: Math.sign(data.dx), dz: Math.sign(data.dz), goal: null });
      } else if (isNumber(data?.x) && isNumber(data.z)) {
        this.getUp(client.sessionId);
        this.stopEmote(client.sessionId);
        Object.assign(walker, { dx: 0, dz: 0, goal: this.place.clear({ x: data.x, z: data.z }) });
      }
    },
    /** Sit down at a table, or at whichever suits when none is given. Answers "seat" or "refused". */
    sit: (client: Client, data: any) => {
      const { ticket } = data ?? {};
      const table = Number.isInteger(data?.table) && this.hasTable(data.table) ? data.table as number : null;
      this.enqueue(client, async () => {
        const guest = this.state.guests.get(client.sessionId);
        if (!guest || guest.table !== -1 || guest.away) { return; }
        const reason = this.whyNotSit(guest);
        if (reason) { client.send("refused", { ticket, reason }); return; }
        this.putAway(client.sessionId, guest);
        this.getUp(client.sessionId);
        try {
          client.send("seat", { ticket, reservation: await this.seat(client.sessionId, guest, table) });
        } catch {
          this.stand(client.sessionId);
          client.send("refused", { ticket, reason: "That table was just taken" });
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
      const player = this.players.get(client.sessionId) ?? "";
      for (const other of this.clients) {
        if (!keepingApart(player, this.players.get(other.sessionId) ?? "")) { other.send("chat", { id: client.sessionId, text }); }
      }
    },
    typing: (client: Client, on: any) => {
      const guest = this.state.guests.get(client.sessionId);
      if (guest) { guest.typing = on === true; }
    },
    /** Waves, dances and so on. It stops when they walk away. */
    emote: (client: Client, data: any) => {
      const guest = this.state.guests.get(client.sessionId), now = Date.now();
      if (!guest || !isEmote(data) || guest.table !== -1 || guest.away || now < (this.emoted.get(client.sessionId) ?? 0)) { return; }
      this.emoted.set(client.sessionId, now + EMOTE_MS);
      const count = guest.emotes = (guest.emotes + 1) % 256;
      guest.emote = data;
      this.clock.setTimeout(() => { if (guest.emotes === count) { guest.emote = ""; } }, EMOTES[data] * 1000);
    },
    /** Puts on a look, and with `buy` pays for what of it isn't theirs yet. Answers with their profile like everything that changes it. */
    look: (client: Client, data: any) => this.change(client, (profile, saving) => {
      const reason = wearLook(profile, data);
      if (!reason) { saving.afterwards(() => this.showLook(client.sessionId, packLook(profile.look))); }
      return reason;
    }),
    stand: (client: Client) => this.enqueue(client, () => { this.stand(client.sessionId); return this.rename(client.sessionId); }),

    /** What the lift goes to: their own rooms and a page of others', by `search`. Answers "lift". */
    lift: (client: Client, data: any) => {
      this.inTurn(client, async () => {
        const player = this.players.get(client.sessionId);
        if (player) { client.send("lift", await liftFor(player, data?.search, data?.page)); }
      });
    },
    /** Takes the lift to a player's room. Answers "ride" with a seat there, why not, or that the bell rings. */
    ride: (client: Client, data: any) => { this.inTurn(client, () => this.ride(client, data?.home, data?.ticket)); },
    /** Doesn't wait at the door anymore. */
    stopRinging: (client: Client) => { this.inTurn(client, () => this.stopRinging(client.sessionId)); },
    /** Buys a room and goes there. Answers like "ride". */
    newHome: async (client: Client, data: any) => {
      let made: string;
      const { ticket } = data ?? {}, player = this.players.get(client.sessionId), host = this.state.guests.get(client.sessionId)?.name ?? "";
      await this.change(client, async (profile, saving) => {
        const home = await createHome(saving, player, profile, host, data ?? {});
        if (typeof home === "string") { return home; }
        finishStep(profile, "home");
        saving.afterwards(() => { made = home.id; });
      });
      if (made) { this.inTurn(client, () => this.ride(client, made, ticket)); } else { client.send("ride", { ticket, reason: "" }); }
    },

    /** Asked for once the client listens to messages. */
    profile: (client: Client) => this.inTurn(client, async () => { await this.sendProfile(client); this.listening(client); await this.joined(client); }),
    /** Their friends list as it is now. */
    friends: (client: Client) => this.showFriends(client.sessionId),
    friendAsk: (client: Client, data: any) => this.bond(client, async (me) => {
      const other = typeof data?.guest === "string" ? this.players.get(data.guest) : undefined;
      if (!other) { return "They just left"; }
      const already = await related(me, other) === "incoming";
      const reason = await askFriend(me, other);
      if (reason) { return reason; }
      await Promise.all([this.remember(me), this.remember(other)]);
      const them = this.state.guests.get(client.sessionId);
      const bond = (await bondsOf(other)).find((one) => one.other === me);
      const name = them?.name ?? "Someone";
      bondChanged(me, other, already ? { to: other, type: "friendNews", data: { kind: "made", name } }
        : bond ? { to: other, type: "friendNews", data: { kind: "ask", id: bond.id, name } } : undefined);
      client.send("friendNews", { kind: already ? "made" : "asked", name: this.state.guests.get(data.guest)?.name ?? "them" });
    }),
    friendAnswer: (client: Client, data: any) => this.bond(client, async (me) => {
      const other = await otherOf(me, data?.id);
      const reason = await answerFriend(me, data?.id, data?.yes);
      if (reason) { return reason; }
      if (data.yes) { await this.remember(me); }
      bondChanged(me, other, data.yes ? { to: other, type: "friendNews", data: { kind: "made", name: this.state.guests.get(client.sessionId)?.name ?? "Someone" } } : undefined);
    }),
    friendRemove: (client: Client, data: any) => this.bond(client, async (me) => {
      const other = await otherOf(me, data?.id), reason = await removeFriend(me, data?.id);
      if (!reason) { bondChanged(me, other); }
      return reason ?? undefined;
    }),
    /** Blocks a guest here, or someone on their list by `id`. */
    block: (client: Client, data: any) => this.bond(client, async (me) => {
      const other = typeof data?.guest === "string" ? this.players.get(data.guest) : await otherOf(me, data?.id);
      if (!other) { return "They just left"; }
      const reason = await blockPlayer(me, other);
      if (reason) { return reason; }
      await blocksChanged(me);
      await this.remember(other);
      for (const [session, player] of this.players) {
        if (player === other) { this.challenges.cancel(session); await this.trades.leave(session, "That trade was called off"); }
      }
      bondChanged(me, other);
    }),
    unblock: (client: Client, data: any) => this.bond(client, async (me) => {
      const other = await otherOf(me, data?.id), reason = await unblock(me, data?.id);
      if (!reason) { await blocksChanged(me); bondChanged(me, other); }
      return reason ?? undefined;
    }),
    /** Goes where a friend is. With `play`, asks them for a match once there. */
    goToFriend: (client: Client, data: any) => this.inTurn(client, () => this.goToFriend(client, data?.id, data?.play === true, data?.ticket)),
    nickname: async (client: Client, data: any) => {
      await this.change(client, (profile) => setNickname(profile, data?.name));
      await this.rename(client.sessionId);
      const player = this.players.get(client.sessionId);
      if (player) { if ((await bondsOf(player)).length) { await this.remember(player); } for (const one of friendsHere(player)) { one.floor.showFriends(one.session); } }
    },
    /** Asks the guest of that session for a match. They answer with "playAnswer", or by asking back. */
    playAsk: (client: Client, data: any) => this.enqueue(client, async () => {
      if (this.apart(client.sessionId, data?.guest)) { client.send("playRefused", { guest: data.guest, reason: "They can't be asked right now" }); return; }
      const both = this.challenges.ask(client.sessionId, data?.guest);
      if (both) { await this.seatBoth(...both); }
    }),
    playAnswer: (client: Client, data: any) => this.enqueue(client, async () => {
      const both = this.challenges.answer(client.sessionId, data?.guest, data?.yes === true);
      if (both) { await this.seatBoth(...both); }
    }),
    /** A code for a friend to find their café. Answers "invite". */
    invite: (client: Client) => {
      const player = this.players.get(client.sessionId);
      if (!player) { return; }
      if (!this.invites) { client.send("invite", { reason: "Invite a friend from the café" }); return; }
      const { code, until } = inviteOf(this.roomId, client.sessionId, player);
      client.send("invite", { code, seconds: Math.ceil((until - Date.now()) / 1000) });
    },
    /** Goes to the café of a friend's code. Answers "invited" with a seat there, why not, or that they're here already. */
    joinFriend: (client: Client, data: any) => this.inTurn(client, () => this.joinFriend(client, data?.code)),
    /** Public stats and showcase card of any guest on this floor, including yourself. */
    playerCard: (client: Client, data: any) => {
      const guestId = typeof data?.guest === "string" ? data.guest : "";
      if (!guestId) { return; }
      this.inTurn(client, async () => {
        const target = this.state.guests.get(guestId), player = this.players.get(guestId);
        if (!target || !player) { return; }
        const card = await loadPlayerCard(player, { guest: guestId, name: target.name, look: target.look });
        const still = this.state.guests.get(guestId);
        if (!this.players.has(client.sessionId) || !still || this.players.get(guestId) !== player) { return; }
        client.send("playerCard", { ...card, name: still.name, look: still.look });
      });
    },
    /** Swaps one of today's orders for another, once a day. */
    swapOrder: (client: Client, data: any) => this.change(client, (profile) => swapOrder(profile, today(), data?.id)),
    /** Claims what a milestone brings. */
    claimMilestone: (client: Client, data: any) => this.change(client, (profile) => claimMilestone(profile, data?.id)),
    /** Wears the title of a claimed milestone, or with "" the automatic one. */
    wearTitle: (client: Client, data: any) => this.change(client, (profile) => wearTitle(profile, data?.id)),
    /** Puts the list of first steps away, or takes it out again. */
    guide: (client: Client, data: any) => this.change(client, (profile) => { profile.guide.hidden = data?.hidden === true; }),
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
        // a page can say it twice: only the first one counts
        if (!profile.unopened || profile.unopened.id !== data?.id) { return; }
        profile.unopened = null;
        profile.stats.boosters++;
      });
    },
    /** Asks the guest of that session to trade. They answer with "tradeAnswer", or by asking back. */
    tradeAsk: (client: Client, data: any) => {
      if (this.apart(client.sessionId, data?.guest)) { client.send("denied", "They can't be asked for a trade right now"); return; }
      return this.trade(client, (id, now) => this.trades.ask(id, data?.guest, now));
    },
    tradeAnswer: (client: Client, data: any) => this.trade(client, (id, now) => this.trades.answer(id, data?.guest, data?.yes === true, now)),
    /** All this side puts in: `cards`, and `furniture` from the inventory. */
    tradeOffer: (client: Client, data: any) => this.trade(client, (id, now) => this.trades.offer(id, data, now)),
    tradeReady: (client: Client, data: any) => this.trade(client, (id, now) => this.trades.ready(id, data, now)),
    tradeLeave: (client: Client) => this.trade(client, (id) => this.trades.leave(id)),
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
  messages = this.floorMessages;

  /** Call it once the state is there. */
  protected open() {
    this.matches = [...this.state.tables].map(() => "");
    this.setTimestep((ms) => this.tick(ms / 1000), 50);
    this.clock.setInterval(() => this.watchTables(), 250);
    this.clock.setInterval(() => this.drawPreviews(), PREVIEW_MS);
    this.clock.setInterval(() => this.watchPlaying(), 2000);
  }

  protected tick(dt: number) { this.walk(dt); }

  /** Whether there's a table with this number right now. */
  protected hasTable(table: number) { return table in this.state.tables; }
  /** Where someone sits at a table. */
  protected abstract chairAt(table: number, chair: number): Spot;
  /** Where they go when they get up from it. */
  protected besideChair(table: number, chair: number): Spot { return this.place.clear(this.chairAt(table, chair)); }
  /** Why a guest can't sit down right now, in words for them. */
  protected whyNotSit(_guest: GuestState): string | null { return null; }
  /** A guest who can't walk, for a moment. */
  protected isHeld(_guest: GuestState) { return false; }
  /** A guest became someone else, by signing in or out. */
  protected isNow(_sessionId: string, _player: string) {}
  /** They leave what they sit on, when it isn't at a table. */
  protected getUp(_sessionId: string) {}
  /** A match for someone who just wants to play when all tables are taken. */
  protected async playElsewhere(_guest: GuestState, _options: object): Promise<unknown> { throw new Error("no table"); }

  /** A client listens to messages now. */
  protected listening(_client: Client) {}

  // ---------------------------------------------------------------- friends

  whereIs(_viewer: string): ReturnType<PresentFloor["whereIs"]> { return { where: "cafe", home: "", closed: false }; }
  seen(session: string) {
    const guest = this.state.guests.get(session);
    return guest && !this.dropped.has(session) ? { name: guest.name, look: guest.look, playing: guest.table !== -1 || guest.away } : null;
  }
  sendTo(session: string, type: string, data: unknown) { this.clients.getById(session)?.send(type, data); }
  /** Lists being made, so many changes at once make one. */
  private listing = new Set<string>();
  showFriends(session: string) {
    const client = this.clients.getById(session);
    if (!client || this.listing.has(session)) { return; }
    this.listing.add(session);
    this.inTurn(client, async () => { this.listing.delete(session); await this.sendFriends(client); })
      .finally(() => this.listing.delete(session));
  }
  private remembered = new Map<string, string>();
  private apart(a: string, b: unknown) { return typeof b === "string" && keepingApart(this.players.get(a) ?? "", this.players.get(b) ?? ""); }

  private bond(client: Client, job: (me: string) => Promise<string | void | null>) {
    return this.inTurn(client, async () => {
      const me = this.players.get(client.sessionId);
      if (!me) { return; }
      const reason = await job(me);
      if (reason) { client.send("friendNews", { kind: "refused", text: reason }); }
    });
  }

  /** Keeps the name a player goes by for their friends while they're away. */
  private async remember(player: string) {
    const here = presenceOf(player), name = here?.floor.seen(here.session)?.name;
    if (!name || (await loadProfile(player)).knownAs === name) { return; }
    await updateProfile(player, (profile) => { profile.knownAs = name; });
  }

  private async sendFriends(client: Client) {
    const player = this.players.get(client.sessionId);
    if (!player) { return; }
    const bonds = await bondsOf(player);
    rememberBonds(player, bonds);
    const shown = this.state.guests.get(client.sessionId)?.name;
    if (bonds.some(({ kind }) => kind !== "blocked") && shown && this.remembered.get(player) !== shown) { this.remembered.set(player, shown); await this.remember(player); }
    const away = bonds.filter(({ other }) => { const at = presenceOf(other); return !at?.floor.seen(at.session); }).map(({ other }) => other);
    const known = await knownGuests(away);
    if (this.players.get(client.sessionId) !== player) { return; }
    const view: FriendsView = { friends: [], incoming: [], blocked: [], here: {} };
    const byOther = new Map(bonds.map((bond) => [bond.other, bond]));
    for (const [session, other] of this.players) {
      const bond = session !== client.sessionId ? byOther.get(other) : undefined;
      if (bond) { view.here[session] = { relation: bond.kind as BondRelation, id: bond.id }; }
    }
    for (const { id, other, kind } of bonds) {
      if (kind === "outgoing") { continue; }
      const there = arrivals(other).find((one) => one.floor === this) ?? presenceOf(other);
      const seen = there?.floor.seen(there.session) ?? null, was = known.get(other);
      const one = { id, name: seen?.name ?? was?.name ?? "A café guest", look: seen?.look ?? (was ? packLook(was.look) : "") };
      if (kind === "incoming") { view.incoming.push(one); continue; }
      if (kind === "blocked") { view.blocked.push(one); continue; }
      const place = seen ? there.floor.whereIs(player) : null;
      const here = there?.floor === this && seen ? there.session : "";
      view.friends.push({ ...one, where: !place ? "offline" : seen.playing ? "match" : place.where, here, home: place && !place.closed ? place.home : "", reachable: !!place && (!!here || !place.closed) });
    }
    view.friends.sort((a, b) => Number(a.where === "offline") - Number(b.where === "offline") || a.name.localeCompare(b.name));
    client.send("friends", view);
  }

  /** Whether each guest was in a match when their friends last heard. */
  private playing = new Map<string, string>();
  private watchPlaying() {
    for (const id of this.playing.keys()) { if (!this.players.has(id)) { this.playing.delete(id); } }
    for (const [id, player] of this.players) {
      const seen = this.seen(id), now = seen ? `${seen.playing}/${seen.name}` : "";
      const was = this.playing.get(id);
      this.playing.set(id, now);
      if (was !== undefined && was !== now) { for (const { session, floor } of friendsHere(player)) { floor.showFriends(session); } }
    }
  }

  /** Players who just came online, until their page listens. */
  private cameOnline = new Set<string>();
  private async joined(client: Client) {
    const id = client.sessionId, player = this.players.get(id);
    if (!player) { return; }
    await this.sendFriends(client);
    if (this.players.get(id) !== player) { return; }
    const news = this.cameOnline.delete(id), name = this.state.guests.get(id)?.name ?? "";
    const friends = friendsHere(player);
    for (const [session, other] of this.players) { if (session !== id && knows(other, player) && !friends.some((one) => one.session === session && one.floor === this)) { this.showFriends(session); } }
    for (const { session, floor } of friends) {
      floor.showFriends(session);
      if (news && name) { floor.sendTo(session, "friendNews", { kind: "online", name }); }
    }
    const host = arrivedFor(player, this);
    if (host) {
      this.clock.setTimeout(() => this.enqueue(client, async () => {
        if (this.players.get(id) !== player || this.apart(id, host)) { return; }
        const both = this.challenges.ask(id, host);
        if (both) { await this.seatBoth(...both); }
      }), 1500);
    }
  }

  private async goToFriend(client: Client, bond: unknown, play: boolean, ticket: unknown) {
    const id = client.sessionId, player = this.players.get(id), guest = this.state.guests.get(id);
    if (!player || !guest) { return; }
    const no = (reason: string) => client.send("wentToFriend", { reason });
    if (guest.table !== -1 || guest.away) { return no("Finish your match first"); }
    const other = await otherOf(player, bond);
    if (!other || await related(player, other) !== "friend") { return no("That's no longer on your list"); }
    if (this.players.get(id) !== player) { return; }
    const local = arrivals(other).find((one) => one.floor === this);
    if (local) {
      if (!play) { client.send("wentToFriend", { guest: local.session }); return; }
      client.send("wentToFriend", {});
      this.enqueue(client, async () => { const both = this.challenges.ask(id, local.session); if (both) { await this.seatBoth(...both); } });
      return;
    }
    const there = presenceOf(other);
    if (!there || !there.floor.seen(there.session)) { return no("They aren't here right now"); }
    const place = there.floor.whereIs(player);
    if (place.closed) { return no("They're in a closed room"); }
    const room = matchMaker.getLocalRoomById(there.floor.roomId) as unknown as FloorRoom | undefined;
    if (!room) { return no("They aren't here right now"); }
    if (play && place.where === "store") { return no("There's no table to play at in the furniture store"); }
    if (place.where !== "home" && room.clients.length >= room.maxClients) { return no(place.where === "store" ? "The furniture store is full" : "Your friend's café is full"); }
    travelTo(player, play ? other : "");
    if (place.where === "home") { client.send("wentToFriend", { ride: true }); await this.ride(client, place.home, ticket); return; }
    const invite = place.where === "cafe" ? inviteOf(room.roomId, there.session, other) : null;
    try {
      const reservation = await matchMaker.joinById(room.roomId, { pass: INVITE_PASS, player, name: this.desserts.get(id) ?? guest.name, invite: invite?.code });
      if (this.players.get(id) === player) { client.send("wentToFriend", { reservation, where: place.where }); } else if (play) { travelTo(player, ""); }
    } catch { if (play) { travelTo(player, ""); } no("There's no room there right now"); }
  }
  private busyFor(id: string): string | null {
    const guest = this.state.guests.get(id);
    if (!guest || this.dropped.has(id)) { return "They just left"; }
    if (guest.table !== -1 || guest.away) { return "Finish your match first"; }
    if (guest.pack || guest.trading || this.atDoor.has(id)) { return "Finish this first"; }
    return this.whyNotSit(guest);
  }

  private tablesFree() { return this.state.tables.findIndex((table, i) => table.status === "free" && this.hasTable(i) && this.sitters(i).length === 0); }
  private anyTable() { return this.state.tables.some((_, i) => this.hasTable(i)); }
  private noTable(): string | null {
    if (this.playsElsewhere) { return null; }
    if (!this.anyTable()) { return "There's no table to play at here"; }
    return this.tablesFree() === -1 ? "All tables here are taken" : null;
  }

  /** Seats two guests who agreed to a match at one table. Runs in the seating queue. */
  private async seatBoth(a: string, b: string) {
    const ids = [a, b], players = ids.map((id) => this.players.get(id));
    const no = (reason: (i: number) => string) => ids.forEach((id, i) => this.clients.getById(id)?.send("playRefused", { guest: ids[1 - i], reason: reason(i) }));
    for (const [i, id] of ids.entries()) {
      const why = players[i] ? this.busyFor(id) : "They just left";
      if (why) { no((j) => j === i ? why : `${this.state.guests.get(id)?.name ?? "They"} can't play right now`); return; }
    }
    this.watchTables();
    const table = this.tablesFree();
    if (table === -1 && !this.playsElsewhere) { const why = this.noTable() ?? "All tables here are taken"; no(() => why); return; }
    const names = ids.map((id) => this.state.guests.get(id)!.name);
    ids.forEach((id) => { this.putAway(id, this.state.guests.get(id)!); this.getUp(id); });
    let room: CafeRoom | undefined;
    try {
      const { roomId } = await matchMaker.createRoom("cafe", table === -1 ? { offFloor: true } : this.matchOptions);
      room = matchMaker.getLocalRoomById(roomId) as unknown as CafeRoom;
      if (table !== -1) { this.matches[table] = room.roomId; }
      const seats: unknown[] = [];
      for (const i of [0, 1]) { seats.push(await matchMaker.joinById(room.roomId, { name: names[i], player: players[i] })); }
      // someone can have left or become someone else meanwhile
      const gone = ids.findIndex((id, i) => !this.state.guests.has(id) || this.players.get(id) !== players[i] || !this.clients.getById(id) || this.busyFor(id) !== null);
      if (gone !== -1) {
        room.disconnect();
        this.clients.getById(ids[1 - gone])?.send("playRefused", { guest: ids[gone], reason: `${names[gone]} isn't there anymore` });
        return;
      }
      ids.forEach((id, i) => {
        const guest = this.state.guests.get(id)!;
        if (table === -1) { guest.away = true; } else { this.takeChair(guest, table); }
        this.clients.getById(id)!.send("playSeat", { reservation: seats[i], name: names[1 - i] });
      });
      this.watchTables();
    } catch (e) {
      console.error("together:", whatFailed(e));
      room?.disconnect();
      no(() => "That table couldn't be set. Try again");
    }
  }

  private async joinFriend(client: Client, code: unknown) {
    const id = client.sessionId, player = this.players.get(id), guest = this.state.guests.get(id);
    if (!player || !guest) { return; }
    const answer = (data: object) => { if (this.players.get(id) === player) { client.send("invited", data); } };
    if (guest.table !== -1 || guest.away) { return answer({ reason: "Finish your match first" }); }
    if (!mayTry(player)) { return answer({ reason: "Too many tries. Wait a minute" }); }
    const invite = findInvite(code);
    const room = invite && matchMaker.getLocalRoomById(invite.room) as unknown as LobbyRoom | undefined;
    if (!invite || !room?.hosts(invite)) {
      if (invite) { endInvites(invite.room, invite.session); }
      wrongTry(player);
      return answer({ reason: "Nobody waits for that code" });
    }
    if (invite.player === player) { return answer({ reason: "That's your own code" }); }
    if (room.roomId === this.roomId) {
      room.meet(invite, id);
      return answer({ guest: invite.session });
    }
    if (room.clients.length >= room.maxClients) { return answer({ reason: "Your friend's café is full" }); }
    try {
      const reservation = await matchMaker.joinById(room.roomId, { pass: INVITE_PASS, player, name: guest.name, invite: invite.code });
      answer({ reservation });
    } catch {
      answer({ reason: "Your friend's café is full" });
    }
  }

  private stopEmote(sessionId: string) {
    const guest = this.state.guests.get(sessionId);
    if (guest?.emote) { guest.emote = ""; }
  }

  private showLook(sessionId: string, look: string) {
    const guest = this.state.guests.get(sessionId);
    if (guest) { guest.look = look; }
  }

  private stopRinging(sessionId: string) {
    this.rings.get(sessionId)?.();
    this.rings.delete(sessionId);
  }

  private async ride(client: Client, id: unknown, ticket: unknown) {
    const { sessionId } = client, guest = this.state.guests.get(sessionId), player = this.players.get(sessionId);
    this.stopRinging(sessionId);
    if (!guest || !player) { return; }
    const no = (reason: string) => client.send("ride", { ticket, reason });
    if (guest.table !== -1 || guest.away) { return no("Finish your match first"); }
    const options = { name: guest.name, player };
    const go = async () => {
      try { client.send("ride", { ticket, reservation: await rideTo(id as string, options) }); } catch (e) { no(e instanceof LiftError ? e.message : "The lift is stuck. Try again"); }
    };
    const home = await loadHome(id);
    if (!home || (home.access === "closed" && home.player !== player)) { return no("This room is closed"); }
    const out = whyKeptOut(home.id, player);
    if (out) { return no(out); }
    if (home.access === "open" || home.player === player) { return go(); }
    const rung = ringAt(home.id, { name: guest.name, player }, (reason) => {
      this.rings.delete(sessionId);
      if (reason) { no(reason); } else { this.inTurn(client, go); }
    });
    if (typeof rung === "string") { return no(rung); }
    this.rings.set(sessionId, rung);
    client.send("ride", { ticket, ringing: home.name });
  }

  /** What guests asked for just before still gets saved. */
  async onDispose() {
    for (const [session, player] of this.players) { leave(player, session); }
    await Promise.all(this.turns.values());
    await settled();
  }

  /** Lets someone in, once it's clear who they are. */
  protected async welcome(client: Client, player: string, options: any, at: Spot): Promise<GuestState> {
    const [own, look] = await Promise.all([publicName(player), loadLook(player), blocksChanged(player)]);
    // whoever of theirs is still waiting to reconnect was them: they're back another way
    const before = arrivals(player).filter(({ session }) => session !== client.sessionId && waitsFor.has(session));
    const taken = this.names(), left = before.filter(({ floor }) => floor === this).map(({ session }) => this.state.guests.get(session)?.name);
    for (const name of left) { taken.delete(name); }
    const dessert = left.find((name) => GUEST_NAMES.includes(name)) ?? options?.name;
    if (GUEST_NAMES.includes(dessert)) { this.desserts.set(client.sessionId, dessert); }
    const guest = new GuestState({ name: this.nameFor(client.sessionId, own, taken), look: packLook(look), ...at });
    this.walkers.set(client.sessionId, { ...at, dx: 0, dz: 0, goal: null });
    this.state.guests.set(client.sessionId, guest);
    this.players.set(client.sessionId, player);
    if (arrive(player, { session: client.sessionId, floor: this })) { this.cameOnline.add(client.sessionId); }
    // the new guest is here first, so a room's owner never counts as gone meanwhile
    await Promise.all(before.map(({ session }) => waitsFor.get(session)?.()));
    return guest;
  }

  /** The names that are taken, but for one guest's own. */
  protected names(but = "") { return new Set([...this.state.guests].filter(([id]) => id !== but).map(([, { name }]) => name)); }

  /** What to call a guest: `own`, their Discord name, if they signed in with it, else a dessert. */
  protected nameFor(sessionId: string, own: string | null, taken: Set<string>): string {
    if (own) { return uniqueName(own, taken); }
    const free = GUEST_NAMES.filter((name) => !taken.has(name));
    const dessert = this.desserts.get(sessionId);
    return free.includes(dessert) ? dessert : pick(free);
  }

  /** Gives a guest the right name after signing in or out. At a table they keep the one they play with. */
  private async rename(sessionId: string) {
    const player = this.players.get(sessionId);
    if (!player) { return; }
    const own = await publicName(player);
    const guest = this.state.guests.get(sessionId);
    // they can have left, sat down or signed in as someone else while the database answered
    if (!guest || guest.table !== -1 || guest.away || this.players.get(sessionId) !== player) { return; }
    if (own ? isNameOf(own, guest.name) : GUEST_NAMES.includes(guest.name)) { return; }
    guest.name = this.nameFor(sessionId, own, this.names());
  }

  onDrop(client: Client, code?: number) {
    this.challenges.cancel(client.sessionId);
    this.dropped.add(client.sessionId);
    const walker = this.walkers.get(client.sessionId);
    if (walker) { Object.assign(walker, { dx: 0, dz: 0, goal: null }); }
    const guest = this.state.guests.get(client.sessionId);
    if (guest) { guest.typing = false; }
    this.trades.leave(client.sessionId, `${guest?.name ?? "The other guest"} lost the connection`);
    const id = client.sessionId;
    // a client closed for an error doesn't come back, unless it's already on its way back
    if (code !== PAGE_GONE && (code !== CloseCode.WITH_ERROR || this.takingOver.has(id))) {
      const wait = this.allowReconnection(client, RECONNECT_SECONDS);
      if ("reject" in wait) {
        waitsFor.set(id, () => {
          waitsFor.delete(id);
          wait.reject(false);
          // the room removes them right after this, so `welcome()` waits a turn for their name and seat
          return new Promise<void>((done) => setImmediate(done));
        });
      }
      wait.then(() => { waitsFor.delete(id); }, () => { waitsFor.delete(id); });
    }
  }

  /** Guests whose stale connection is closed to let them reconnect. */
  private takingOver = new Set<string>();
  override checkReconnectionToken(token: string) {
    const id = this.clients.find((client) => client.reconnectionToken === token)?.sessionId;
    if (!id) { return super.checkReconnectionToken(token); }
    this.takingOver.add(id);
    try { return super.checkReconnectionToken(token); } finally { this.takingOver.delete(id); }
  }

  /** Tells them what they have: something can have changed while they were gone. */
  onReconnect(client: Client) { this.dropped.delete(client.sessionId); this.inTurn(client, () => this.sendProfile(client)); }

  onLeave(client: Client) {
    waitsFor.delete(client.sessionId);
    const gone = this.players.get(client.sessionId);
    if (gone) {
      const friends = friendsHere(gone);
      leave(gone, client.sessionId);
      for (const { session, floor } of friends) { floor.showFriends(session); }
    }
    this.cameOnline.delete(client.sessionId);
    this.challenges.forget(client.sessionId);
    this.dropped.delete(client.sessionId);
    endInvites(this.roomId, client.sessionId);
    this.trades.forget(client.sessionId, `${this.state.guests.get(client.sessionId)?.name ?? "The other guest"} left`);
    this.stopRinging(client.sessionId);
    this.opening.delete(client.sessionId);
    this.prizes.delete(client.sessionId);
    this.walkers.delete(client.sessionId);
    this.chatted.delete(client.sessionId);
    this.emoted.delete(client.sessionId);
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
  protected putAway(sessionId: string, guest: GuestState) {
    this.trades.leave(sessionId);
    this.challenges.cancel(sessionId);
    this.finishPack(sessionId, guest);
    this.prizes.delete(sessionId);
    guest.prize = "";
  }

  protected async sendProfile(client: Client) {
    const player = this.players.get(client.sessionId);
    if (!player) { return; }
    const profile = await loadProfile(player);
    // they can have logged in as someone else meanwhile
    if (this.players.get(client.sessionId) === player) { client.send("profile", profile); }
  }

  /** Does this once everything the guest asked for before is done. */
  protected inTurn(client: Client, job: () => void | Promise<void>): Promise<void> {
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
  protected change(client: Client, change: Change): Promise<void> {
    const player = this.players.get(client.sessionId); // it's theirs, even when they leave or log in before it's their turn
    return player ? this.inTurn(client, () => this.save(client, player, change)) : Promise.resolve();
  }

  protected async save(client: Client, player: string, change: Change) {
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
    this.challenges.cancel(id);
    try {
      const { player, key, claimed } = await enter();
      const [look] = await Promise.all([loadLook(player), blocksChanged(player)]);
      const before = this.players.get(id);
      if (before) {
        endInvites(this.roomId, id);
        const was = friendsHere(before);
        leave(before, id);
        this.players.set(id, player);
        if (arrive(player, { session: id, floor: this })) { this.cameOnline.add(id); }
        if (before !== player) { for (const one of was) { one.floor.showFriends(one.session); } }
        this.isNow(id, player); this.showLook(id, packLook(look));
      }
      await this.rename(id);
      this.inTurn(client, () => this.joined(client));
      client.send("account", { key, claimed, profile: await loadProfile(player) });
    } catch (e) {
      if (!(e instanceof AccountError)) { console.error("account:", whatFailed(e)); }
      client.send("account", { error: e instanceof AccountError ? e.message : "That didn't work. Try again" });
    } finally {
      this.atDoor.delete(id);
    }
  }

  protected enqueue(client: Client, job: () => void | Promise<void>) {
    this.inTurn(client, () => this.queue = this.queue.then(job).catch((e) => console.error(whatFailed(e))));
  }

  private walk(dt: number) {
    for (const [id, walker] of this.walkers) {
      const guest = this.state.guests.get(id);
      if (!guest || guest.table !== -1 || guest.away || this.isHeld(guest)) { continue; }
      this.place.step(walker, dt);
      guest.x = walker.x;
      guest.z = walker.z;
    }
  }

  protected match(table: number) {
    return matchMaker.getLocalRoomById(this.matches[table]) as unknown as CafeRoom | undefined;
  }

  protected sitters(table: number) {
    return [...this.state.guests.values()].filter((g) => g.table === table);
  }

  protected takeChair(guest: GuestState, table: number) {
    guest.chair = this.sitters(table).some((g) => g.chair === 0) ? 1 : 0;
    guest.table = table;
    guest.emote = "";
    Object.assign(guest, this.chairAt(table, guest.chair));
  }

  /** What a match at these tables is made with. */
  protected matchOptions = {};

  private async seat(sessionId: string, guest: GuestState, wanted: number | null) {
    this.watchTables();
    const find = (status: string) => this.state.tables.findIndex((t, i) => t.status === status && this.hasTable(i) && this.sitters(i).length < 2);
    let table = wanted ?? find("waiting");
    if (table === -1) { table = find("free"); }
    const options = { name: guest.name, player: this.players.get(sessionId) };
    if (table === -1) { return this.playElsewhere(guest, options); }
    if (!this.match(table)) { this.matches[table] = (await matchMaker.createRoom("cafe", this.matchOptions)).roomId; }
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

  protected stand(sessionId: string) {
    const guest = this.state.guests.get(sessionId);
    const walker = this.walkers.get(sessionId);
    if (!guest || !walker) { return; }
    if (guest.table !== -1) {
      Object.assign(walker, this.besideChair(guest.table, guest.chair), { dx: 0, dz: 0, goal: null });
    }
    guest.table = -1;
    guest.away = false;
    guest.x = walker.x;
    guest.z = walker.z;
  }

  /** Shows what goes on at each table to everyone on the floor. */
  protected watchTables() {
    this.state.tables.forEach((table, i) => {
      const match = this.match(i);
      if (!match) {
        this.matches[i] = "";
        Object.assign(table, { status: "free", bot: false, regular: "", text: "", turn: -1, preview: "" });
        return;
      }
      const { phase, sides } = match.state;
      const [a, b] = sides;
      const waiting = phase === "waiting";
      table.status = waiting && !match.locked ? "waiting" : "playing";
      table.bot = !waiting && (a.bot || b.bot);
      table.regular = table.bot ? (a.bot ? a.regular : "") || (b.bot ? b.regular : "") : "";
      table.turn = match.match && phase !== "finisher" && phase !== "over" ? this.chairOf(i, activeSeat(match.match)) : -1;
      table.text = phase === "choosing" ? "Choosing their decks" : waiting ? (match.state.patient ? "Waiting for a player" : "Waiting for an opponent") : `${a.name} ${a.score} : ${b.score} ${b.name}`;
    });
  }
}
