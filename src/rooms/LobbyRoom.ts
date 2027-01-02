import { randomUUID } from "node:crypto";
import { matchMaker, type Client } from "colyseus";
import type { CafeRoom } from "./CafeRoom.js";
import { FloorRoom, isNumber } from "./FloorRoom.js";
import { nights, type NightRoom } from "./NightRoom.js";
import { LitterState, NightState, SeekerState, createLobbyState, type GuestState, type LobbyState } from "./schema/LobbyState.js";
import { boardOf, giveUp, loadNight, loadPair, mayPair, dailyStart, reopenPair, startNight, startPair, today, type Start } from "../nights.js";
import { playerOf } from "../profiles.js";
import { canUseDiscord } from "../discord.js";
import { INVITE_PASS, endInvites, findInvite, type Invite } from "../invites.js";
import { addCopy, boosterPrice, buyPrice, finishStep, isCard, isFree, isPlanet, openBooster, openEnergyBooster, putDeck, sellPrice, sellable, starterDeck, takeCopy } from "../shared/collection.js";
import { GRADING_FEE, PRIZED, gradeAt, newCopy, newId, readWare, wareKey } from "../shared/grading.js";
import { ordersOf } from "../shared/orders.js";
import { opened, restock, stock } from "../shop.js";
import { CARDS } from "../shared/cards.js";
import { PAIR, type Going, type NightNews, type Run } from "../shared/night.js";
import { whatFailed } from "../storage.js";
import { CAFE_LIFT, CAFE_PLACE, COFFEE, COFFEE_TIMES, CUP_IN_HAND, GUEST_NAMES, LITTER, LITTER_SECONDS, LOBBY_CLIENTS, REACH, ROBOT, SIPS, SIP_SECONDS, SPOUTS, TABLES, atBin, chairSpot, clearSpot, distance, isBrewing, step, type Drink, type Walker } from "../shared/lobby.js";

/** What pages from before cards had a condition are told when they trade. */
const OLD_PAGE = "Cards have grades now! Reload the page to trade";

/** Which of their runs someone means: alone, today's or the one that began for two. */
const slotIn = (data: any) => (data?.daily === true ? today() : data?.two === true ? PAIR : "");

/** The café floor: the counters, the coffee machine and what's left of the coffee, and the tables. */
export class LobbyRoom extends FloorRoom<LobbyState> {
  maxClients = LOBBY_CLIENTS;
  state = createLobbyState();
  protected place = CAFE_PLACE;

  /** The cup each guest has or waits for, and from when they can take the next sip. */
  private cups = new Map<string, { sipAt: number }>();
  /** The cups on the floor, oldest first, and when they fell. */
  private litter: { id: string; at: number }[] = [];
  private littered = 0;
  litterSeconds = LITTER_SECONDS;
  private robot: Walker = { x: ROBOT.x, z: ROBOT.z, dx: 0, dz: 0, goal: null };
  /** What each who looks for a partner for The Long Night wants to set out with, by session id. */
  private seekers = new Map<string, Start>();
  /** Guests waiting at the airlock to continue a saved run for two with their partner, by session id. Never in the state. */
  private reunions = new Map<string, { player: string; partner: string; pairId: string }>();
  /** Seconds the robot still chews. */
  private chewing = 0;
  /** Whether the robot is out collecting cups and hasn't returned to its mat yet. */
  private sweeping = false;
  /** The cup on the floor the robot is heading for right now. */
  private litterTarget: string | null = null;

  messages = {
    ...this.floorMessages,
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
    /** What the airlock shows: their runs that aren't over, today's planet and its board. Answers "night". */
    night: (client: Client) => { this.sendNight(client); },
    /** Goes through the airlock: begins a run, see `Start` in `src/nights.ts`, or with `goOn` returns to the one they're on. Answers like "sit". */
    nightGo: (client: Client, data: any) => {
      this.enqueue(client, async () => {
        const guest = this.state.guests.get(client.sessionId), player = this.players.get(client.sessionId);
        if (!guest || !player || guest.table !== -1 || guest.away) { return; }
        const { ticket } = data ?? {}, no = (reason: string) => client.send("refused", { ticket, reason });
        if (isBrewing(guest.coffee)) { return no("Your coffee is almost ready"); }
        const day = slotIn(data);
        try {
          if (data?.goOn === true) {
            if (!await loadNight(player, day)) { return no("That run is over"); }
          } else {
            const { reason } = await startNight(player, data ?? {});
            if (reason) { return no(reason); }
          }
          // they can have left while the database answered
          if (!this.state.guests.has(client.sessionId)) { return; }
          if (day === PAIR) { this.dropPairReunions(player); }
          this.putAway(client.sessionId, guest);
          guest.away = true;
          client.send("seat", { ticket, reservation: await matchMaker.create("night", { name: guest.name, player, day }) });
        } catch (e) {
          console.error("night:", whatFailed(e));
          this.stand(client.sessionId);
          no("The airlock is stuck. Try again");
        }
      });
    },
    /** Looks for a partner, with the same choices as a run alone, or with `stop` not any more. They can do other things meanwhile. */
    nightSeek: (client: Client, data: any) => {
      this.inTurn(client, async () => {
        const { sessionId } = client, guest = this.state.guests.get(sessionId), player = this.players.get(sessionId);
        if (!guest || !player) { return; }
        if (data?.stop === true) { this.stopSeeking(sessionId); return; }
        const { planet, card, copy, level, lantern } = data ?? {}, start: Start = { planet, card, copy, level, lantern }, reason = await mayPair(player, start);
        if (reason) { client.send("denied", reason); return; }
        if (!this.state.guests.has(sessionId)) { return; }
        this.seekers.set(sessionId, start);
        this.state.seekers.set(sessionId, new SeekerState({ name: guest.name, planet, level: level ?? 0 }));
      });
    },
    /** Sets out with who looks for a partner, on the level they picked. Answers like "sit", and gives the other one a "nightSeat". */
    nightJoin: (client: Client, data: any) => {
      this.enqueue(client, async () => {
        const { sessionId } = client, guest = this.state.guests.get(sessionId), player = this.players.get(sessionId);
        if (!guest || !player || guest.table !== -1 || guest.away) { return; }
        const { ticket, partner, planet, card, copy, lantern } = data ?? {}, no = (reason: string) => client.send("refused", { ticket, reason });
        const start = this.seekers.get(partner), other = this.state.guests.get(partner), host = this.players.get(partner), theirs = this.clients.getById(partner);
        if (!start || !other || !host || !theirs || other.away || other.table !== -1 || partner === sessionId) { return no("They don't look for a partner anymore"); }
        if (host === player) { return no("That's you, in another window"); }
        if (isBrewing(guest.coffee)) { return no("Your coffee is almost ready"); }
        // nobody else can join them from here on
        this.stopSeeking(partner);
        this.stopSeeking(sessionId);
        try {
          const { run, savers, reason, who } = await startPair([host, player], [start, { planet, card, copy, lantern }], [other.name, guest.name]);
          if (!run) { return no(who ? reason : "They can't set out right now"); }
          const { roomId } = await matchMaker.createRoom("night", {}), room = matchMaker.getLocalRoomById(roomId) as unknown as NightRoom;
          room.expect({ run, savers, names: [other.name, guest.name] });
          const [listing] = await matchMaker.query({ roomId });
          for (const [each, id, who, told] of [[client, sessionId, player, "seat"], [theirs, partner, host, "nightSeat"]] as const) {
            const one = this.state.guests.get(id);
            if (!one) { continue; } // they left while it was made: the other goes alone
            this.putAway(id, one);
            one.away = true;
            each.send(told, { ticket, reservation: await matchMaker.reserveSeatFor(listing, { player: who }) });
          }
        } catch (e) {
          console.error("night:", whatFailed(e));
          this.stand(sessionId);
          no("The airlock is stuck. Try again");
        }
      });
    },
    /** Waits at the airlock to continue a saved run for two with the same partner, or sets out right away if they're already waiting. */
    nightTogether: (client: Client, data: any) => {
      this.enqueue(client, async () => {
        const { sessionId } = client, guest = this.state.guests.get(sessionId), player = this.players.get(sessionId);
        if (!guest || !player) { return; }
        if (data?.stop === true) {
          this.stopReunion(sessionId);
          this.sendNight(client);
          return;
        }
        if (guest.table !== -1 || guest.away) { return; }
        if (isBrewing(guest.coffee)) { client.send("denied", "Your coffee is almost ready"); return; }
        const pair = await loadPair(player);
        if (this.players.get(sessionId) !== player || !this.state.guests.has(sessionId)) { return; }
        if (!pair?.together) {
          this.stopReunion(sessionId);
          this.sendNight(client);
          client.send("denied", "That run can't be continued together anymore");
          return;
        }
        const { pairId, mates, partner } = pair.together;
        const waiting = this.reunionFor(partner, pairId);
        if (waiting) {
          const [otherId] = waiting, other = this.state.guests.get(otherId), theirs = this.clients.getById(otherId);
          if (!other || !theirs || other.away || other.table !== -1 || otherId === sessionId) {
            this.stopReunion(otherId, false);
          } else if (isBrewing(other.coffee)) {
            client.send("denied", `${other.name}'s coffee is almost ready`);
            return;
          } else {
            // nobody else can start this while the room is made
            this.stopReunion(otherId, false);
            this.stopReunion(sessionId, false);
            this.stopSeeking(otherId);
            this.stopSeeking(sessionId);
            const names: [string, string] = mates[0] === player ? [guest.name, other.name] : [other.name, guest.name];
            try {
              const reopened = await reopenPair(mates, pairId, names);
              if (!reopened) {
                this.sendNight(client);
                this.refreshPlayerNight(partner);
                client.send("denied", "That run can't be continued together anymore");
                return;
              }
              const { roomId } = await matchMaker.createRoom("night", {}), room = matchMaker.getLocalRoomById(roomId) as unknown as NightRoom;
              room.expect({ run: reopened.run, savers: reopened.savers, names });
              const [listing] = await matchMaker.query({ roomId });
              const seats = mates[0] === player
                ? [[client, sessionId, player], [theirs, otherId, partner]] as const
                : [[theirs, otherId, partner], [client, sessionId, player]] as const;
              for (const [each, id, who] of seats) {
                const one = this.state.guests.get(id);
                if (!one) { continue; }
                this.putAway(id, one);
                one.away = true;
                each.send("nightSeat", { reservation: await matchMaker.reserveSeatFor(listing, { player: who }), text: "Back into the night!" });
              }
              return;
            } catch (e) {
              console.error("night:", whatFailed(e));
              this.stand(sessionId);
              this.stand(otherId);
              client.send("denied", "The airlock is stuck. Try again");
              return;
            }
          }
        }
        // wait for the partner to come along
        for (const [id, entry] of [...this.reunions.entries()]) { if (entry.player === player) { this.reunions.delete(id); } }
        this.reunions.set(sessionId, { player, partner, pairId });
        this.sendNight(client);
        for (const id of this.sessionsOf(partner)) {
          const otherClient = this.clients.getById(id), otherGuest = this.state.guests.get(id);
          if (!otherClient || !otherGuest) { continue; }
          if (!otherGuest.away) { otherClient.send("nightPartner", { name: guest.name }); }
          this.sendNight(otherClient);
        }
      });
    },
    /** Follows someone else's run, by the id in `nights`. Answers like "sit". */
    nightWatch: (client: Client, data: any) => {
      this.enqueue(client, async () => {
        const guest = this.state.guests.get(client.sessionId);
        if (!guest || guest.table !== -1 || guest.away) { return; }
        const { ticket, id } = data ?? {}, room = [...nights].find(({ roomId }) => roomId === id);
        this.putAway(client.sessionId, guest);
        try {
          const [listing] = room?.run && !room.run.over ? await matchMaker.query({ roomId: room.roomId }) : [];
          client.send("seat", { ticket, reservation: await matchMaker.reserveSeatFor(listing, { spectate: true }) });
        } catch {
          client.send("refused", { ticket, reason: "That run can't be watched right now" });
        }
      });
    },
    /** Ends the run they're on, or with `daily` that of today. Answers "night" once it's done. */
    nightOver: (client: Client, data: any) => {
      this.inTurn(client, async () => {
        const player = this.players.get(client.sessionId), name = this.state.guests.get(client.sessionId)?.name ?? "", slot = slotIn(data);
        if (player && await giveUp(player, slot, name) && slot === PAIR) { this.dropPairReunions(player); }
        if (player) { await this.sendProfile(client); } // it can have opened a lantern
      });
      this.sendNight(client);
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
      this.change(client, (profile) => { finishStep(profile, "coffee"); profile.stats.coffees++; });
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
        profile.orders = ordersOf(profile);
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
        if (copy.grade >= PRIZED) { profile.stats.highGrades++; }
        finishStep(profile, "grade");
        afterwards(() => { result = { card, id, from, grade: copy.grade }; });
      });
      if (result) { client.send("graded", result); }
    },
  };

  async onCreate() {
    await opened;
    this.open();
    this.showStock();
    this.state.discord = canUseDiscord();
    this.clock.setInterval(() => { this.showStock(); this.showNights(); }, 250);
  }

  protected tick(dt: number) { super.tick(dt); this.clean(dt); }

  protected chairAt(table: number, chair: number) { return chairSpot(table, chair); }
  protected whyNotSit(guest: GuestState) { return isBrewing(guest.coffee) ? "Your coffee is almost ready" : null; }
  protected isHeld(guest: GuestState) { return isBrewing(guest.coffee); }
  protected playsElsewhere = true;
  protected invites = true;
  /** Friends who came by an invite, and whose, until their page listens. */
  private guestsOf = new Map<string, string>();
  hosts(invite: Invite) { return invite.room === this.roomId && this.players.get(invite.session) === invite.player; }
  /** Tells a host their friend is here. */
  meet(invite: Invite, friend: string) {
    const name = this.state.guests.get(friend)?.name;
    if (name) { this.clients.getById(invite.session)?.send("friendCame", { name }); }
  }
  protected listening(client: Client) {
    const code = this.guestsOf.get(client.sessionId);
    if (!code) { return; }
    this.guestsOf.delete(client.sessionId);
    const invite = findInvite(code);
    if (!invite || !this.hosts(invite)) { return; }
    this.meet(invite, client.sessionId);
    client.send("friendHere", { guest: invite.session, name: this.state.guests.get(invite.session)!.name });
  }
  async onDispose() { endInvites(this.roomId); await super.onDispose(); }
  protected playElsewhere(guest: GuestState, options: object) {
    guest.away = true;
    return matchMaker.joinOrCreate("cafe", options);
  }

  async onJoin(client: Client, options: any) {
    const invited = options?.pass === INVITE_PASS;
    const player = invited ? options.player as string : await playerOf(options?.key);
    const invite = invited ? findInvite(options.invite) : null, friend = invite && this.hosts(invite) ? this.state.guests.get(invite.session) : undefined;
    const spot = friend ? clearSpot({ x: friend.x + 0.8, z: friend.z }) : null;
    const guest = await this.welcome(client, player, options, spot ?? (options?.lift ? { x: CAFE_LIFT.x + 0.2 + Math.random() * 0.4, z: CAFE_LIFT.z + Math.random() * 0.6 - 0.3 } : { x: Math.random() - 0.5, z: 0.4 + Math.random() * 2.4 }));
    if (friend && invite) { this.guestsOf.set(client.sessionId, invite.code); }
    if (typeof options?.match === "string") { this.returnToTable(client.sessionId, guest, options.match, player); }
    if (!guest.away) { this.notifyWaitingPartner(client.sessionId, player); }
  }

  onLeave(client: Client) {
    this.guestsOf.delete(client.sessionId);
    this.stopSeeking(client.sessionId);
    this.stopReunion(client.sessionId);
    super.onLeave(client);
    this.cups.delete(client.sessionId);
  }

  protected putAway(sessionId: string, guest: GuestState) {
    super.putAway(sessionId, guest);
    this.stopSeeking(sessionId);
    this.stopReunion(sessionId);
  }

  protected isNow(sessionId: string, player: string) {
    this.stopSeeking(sessionId);
    this.stopReunion(sessionId);
    this.notifyWaitingPartner(sessionId, player);
  }

  /** What the cashier has, which guests of other floors change too. */
  private showStock() {
    for (const id of [...this.state.stock.keys()]) { if (!stock.has(id)) { this.state.stock.delete(id); } }
    for (const [id, count] of stock) { if (this.state.stock.get(id) !== count) { this.state.stock.set(id, count); } }
  }

  private stopSeeking(sessionId: string) {
    this.seekers.delete(sessionId);
    this.state.seekers.delete(sessionId);
  }

  private sessionsOf(player: string) {
    return [...this.players.entries()].filter(([, id]) => id === player).map(([sessionId]) => sessionId);
  }

  private reunionFor(player: string, pairId: string) {
    for (const [id, entry] of this.reunions) {
      const guest = this.state.guests.get(id);
      if (entry.player === player && entry.pairId === pairId && this.players.get(id) === player && guest && !guest.away && guest.table === -1) { return [id, entry] as const; }
    }
    return null;
  }

  private partnerWaiting(player: string) {
    for (const [id, entry] of this.reunions) {
      const guest = this.state.guests.get(id);
      if (entry.partner === player && this.players.get(id) === entry.player && guest && !guest.away && guest.table === -1) { return [id, entry] as const; }
    }
    return null;
  }

  private notifyWaitingPartner(sessionId: string, player: string) {
    const waiting = this.partnerWaiting(player);
    if (!waiting) { return; }
    const [otherId] = waiting, name = this.state.guests.get(otherId)?.name;
    if (name) { this.clients.getById(sessionId)?.send("nightPartner", { name }); }
  }

  private stopReunion(sessionId: string, notify = true) {
    const entry = this.reunions.get(sessionId);
    if (!entry) { return; }
    this.reunions.delete(sessionId);
    if (notify) { this.refreshPlayerNight(entry.partner); }
  }

  private dropPairReunions(player: string) {
    const partners = new Set<string>();
    for (const [id, entry] of [...this.reunions.entries()]) {
      if (entry.player === player || entry.partner === player) {
        this.reunions.delete(id);
        partners.add(entry.player === player ? entry.partner : entry.player);
      }
    }
    for (const other of partners) { this.refreshPlayerNight(other); }
  }

  private refreshPlayerNight(player: string) {
    for (const id of this.sessionsOf(player)) {
      const client = this.clients.getById(id);
      if (client) { this.sendNight(client); }
    }
  }

  private sendNight(client: Client) {
    this.inTurn(client, async () => {
      const player = this.players.get(client.sessionId), day = today();
      if (!player) { return; }
      const [run, daily, pair, { planet, lantern }, board] = await Promise.all([loadNight(player, ""), loadNight(player, day), loadPair(player), dailyStart(), boardOf(day, player)]);
      if (this.players.get(client.sessionId) !== player) { return; }
      const tell = (going: Run | null): Going | null => going && { level: going.level, stop: going.stop, light: going.light, most: going.most, planets: going.crew[going.self ?? 0].planets, charms: going.charms.length };
      let two = tell(pair?.run ?? null);
      if (two && pair?.together) {
        const { pairId, partner, partnerName } = pair.together;
        const online = this.sessionsOf(partner).map((id) => this.state.guests.get(id)?.name).find(Boolean);
        const waiting = this.reunionFor(player, pairId) ? "self" : this.reunionFor(partner, pairId) ? "partner" : undefined;
        two = { ...two, partner: online ?? partnerName, ...(waiting ? { waiting } : {}) };
      }
      client.send("night", { run: tell(run), daily: tell(daily), two, day, planet, lantern, board } satisfies NightNews);
    });
  }

  /** The runs that are being played, wherever their players came from. */
  private showNights() {
    const list = this.state.nights, on = [...nights].filter(({ run }) => run && !run.over);
    for (const id of [...list.keys()]) { if (!on.some(({ roomId }) => roomId === id)) { list.delete(id); } }
    // whoever left or plays something else doesn't look for a partner anymore
    for (const id of [...this.seekers.keys()]) { const guest = this.state.guests.get(id); if (!guest || guest.away || guest.table !== -1) { this.stopSeeking(id); } }
    for (const [id, entry] of [...this.reunions.entries()]) {
      const guest = this.state.guests.get(id);
      if (!guest || guest.away || guest.table !== -1 || this.players.get(id) !== entry.player) { this.stopReunion(id); }
    }
    for (const { roomId, run, travellers } of on) {
      if (!list.has(roomId)) { list.set(roomId, new NightState()); }
      Object.assign(list.get(roomId), { name: travellers.map(({ name }) => name).join(" & "), level: run.level, daily: !!run.day, stop: run.stop, light: run.light, most: run.most, foe: run.foe });
    }
  }

  /** Once a cup has waited too long (or the floor is crowded), the robot sets out and eats every cup until it's back on its mat. */
  private clean(dt: number) {
    const { robot } = this;
    this.chewing = Math.max(0, this.chewing - dt);
    if (this.chewing) { return; }
    if (!this.sweeping) {
      const [oldest] = this.litter;
      if (!oldest || (Date.now() - oldest.at < this.litterSeconds * 1000 && this.litter.length <= LITTER.crowded)) { return; }
      this.sweeping = true;
    }
    const hit = this.litter.findIndex(({ id }) => distance(robot, this.state.litter.get(id)) <= ROBOT.reach);
    if (hit !== -1) {
      const [{ id }] = this.litter.splice(hit, 1);
      this.state.litter.delete(id);
      this.litterTarget = null;
      this.chewing = ROBOT.chew;
      return;
    }
    if (this.litter.length) {
      if (!this.litterTarget || !this.state.litter.has(this.litterTarget)) {
        let best = this.litter[0].id, bestDist = distance(robot, this.state.litter.get(best));
        for (let i = 1; i < this.litter.length; i++) {
          const id = this.litter[i].id, d = distance(robot, this.state.litter.get(id));
          if (d < bestDist) { best = id; bestDist = d; }
        }
        this.litterTarget = best;
      }
      const { x, z } = this.state.litter.get(this.litterTarget);
      robot.goal = { x, z };
    } else {
      this.litterTarget = null;
      robot.goal = { x: ROBOT.x, z: ROBOT.z };
    }
    step(robot, dt * ROBOT.pace);
    this.state.robot.x = robot.x;
    this.state.robot.z = robot.z;
    if (!this.litter.length && !robot.goal) { this.sweeping = false; }
  }

  /** Someone reloaded the page during a match: puts them back on their chair, under the name they play with. */
  private returnToTable(sessionId: string, guest: GuestState, roomId: string, player: string) {
    const taken = this.names(sessionId);
    const match = matchMaker.getLocalRoomById(roomId) as unknown as CafeRoom | undefined;
    if (["lesson", "tactics", "night"].includes(match?.roomName)) { guest.away = true; }
    if (match?.roomName !== "cafe") { return; }
    if (match.atHome) { guest.away = true; }
    const side = match.state.sides[match.seatOf(player)]
      ?? match.state.sides.find((s) => GUEST_NAMES.includes(s.name) && !taken.has(s.name));
    if (!side || taken.has(side.name)) { return; }
    guest.name = side.name;
    if (match.atHome) { return; }
    let table = this.matches.indexOf(roomId);
    if (table === -1) { table = this.state.tables.findIndex((_, i) => !this.match(i) && this.sitters(i).length === 0); }
    if (table === -1 || this.sitters(table).length > 1) { guest.away = true; return; }
    this.matches[table] = roomId;
    this.takeChair(guest, table);
  }
}
