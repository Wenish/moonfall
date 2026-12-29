import { randomUUID } from "node:crypto";
import { CloseCode, ServerError, type Client } from "colyseus";
import { FloorRoom } from "./FloorRoom.js";
import { HomeState, PieceState } from "./schema/HomeState.js";
import { TableState, type GuestState } from "./schema/LobbyState.js";
import { canUseDiscord } from "../discord.js";
import { changeHome, deleteHome, loadHome, movePiece, packPiece, placePiece, rebuildHome, switchLamp, type Home } from "../homes.js";
import { PASS, keepOut, leftEmpty, openHomes, whyKeptOut } from "../lift.js";
import { updateProfile } from "../profiles.js";
import type { Profile } from "../shared/collection.js";
import { FURNITURE } from "../shared/furniture.js";
import { LAYOUTS, MAX_TABLES, PIECE_REACH, RING_SECONDS, SIZES, awayFrom, chairOn, createHomePlace, doorOf, seatOn, type HomePlace } from "../shared/home.js";
import { distance, type Spot } from "../shared/lobby.js";
import type { Saving } from "../storage.js";

/** Where a guest stands who comes out of the lift: not all on one spot. */
export const arriveAt = (door: Spot): Spot => ({ x: door.x + (Math.random() - 0.5) * 0.4, z: door.z + (Math.random() - 0.5) * 0.4 });

/** A player's room. Everyone inside can walk, sit and play, and its owner can furnish it. `src/homes.ts` saves what changes. */
export class HomeRoom extends FloorRoom<HomeState> {
  state = new HomeState();
  home: Home | null = null;
  protected place: HomePlace;
  protected matchOptions = { atHome: true };
  /** Game tables that are being moved or packed up, so nobody sits down at them meanwhile. */
  private held = new Set<string>();
  /** Who waits at the door, by ring. */
  private visitors = new Map<string, { player: string; answer: (reason: string | null) => void }>();
  /** Until when someone who wasn't let in can't ring again. */
  private refused = new Map<string, number>();
  ringSeconds = RING_SECONDS;

  messages = {
    ...this.floorMessages,
    /** Sits down on a piece, on its seat that's nearest. */
    rest: (client: Client, data: any) => {
      const id = data?.piece, guest = this.state.guests.get(client.sessionId), walker = this.walkers.get(client.sessionId);
      const piece = typeof id === "string" ? this.state.pieces.get(id) : null;
      if (!guest || !piece || guest.table !== -1 || guest.away || guest.seat === id || awayFrom(this.layout, piece, walker) > PIECE_REACH) { return; }
      const taken = [...this.state.guests.values()].filter((other) => other.seat === id).map(({ spot }) => spot);
      const seats = (FURNITURE[piece.kind].seats ?? []).map((_, spot) => ({ spot, at: seatOn(this.layout, piece, spot) })).filter(({ spot }) => !taken.includes(spot));
      if (!seats.length) { if (taken.length) { client.send("denied", "Someone sits there already"); } return; }
      const { spot, at } = seats.reduce((best, seat) => (distance(seat.at, walker) < distance(best.at, walker) ? seat : best));
      this.getUp(client.sessionId);
      Object.assign(guest, { seat: id, spot, x: at.x, z: at.z });
      Object.assign(walker, { x: at.x, z: at.z, dx: 0, dz: 0, goal: null });
    },
    placePiece: (client: Client, data: any) => this.furnish(client, (saving, player, profile, id) => placePiece(saving, player, profile, id, data)),
    movePiece: (client: Client, data: any) => this.handle(client, data?.id, (saving, player, _, id) => movePiece(saving, player, id, data.id, data)),
    packPiece: (client: Client, data: any) => this.handle(client, data?.id, (saving, player, profile, id) => packPiece(saving, player, profile, id, data.id)),
    switchLamp: (client: Client, data: any) => this.furnish(client, (saving, player, _, id) => switchLamp(saving, player, id, data?.id)),
    /** A new `name`, who may come in, `access`, or a color for the `floor` or the `wall`. */
    changeHome: (client: Client, data: any) => this.furnish(client, (saving, player, _, id) => changeHome(saving, player, id, { name: data?.name, access: data?.access, floor: data?.floor, wall: data?.wall })),
    /** Another floor or wall: a `kind` for the `part`, and `buy` to pay for it if it wasn't built here before. */
    rebuild: (client: Client, data: any) => this.furnish(client, (saving, player, profile, id) => rebuildHome(saving, player, profile, id, { part: data?.part, kind: data?.kind, buy: data?.buy })),
    /** Gives the room up. Everyone in it goes back to the café. */
    deleteHome: async (client: Client) => {
      if (this.isPlaying()) { client.send("denied", "Wait until the match at your table is over"); return; }
      let gone = false;
      await this.change(client, async (profile, saving) => {
        const result = await deleteHome(saving, this.players.get(client.sessionId), profile, this.home.id);
        if (typeof result === "string") { return result; }
        saving.afterwards(() => { gone = true; });
      });
      if (gone) { this.broadcast("homeGone"); this.disconnect(); }
    },
    /** The owner sends a guest out, in every window they have open here. A match they're in goes on. */
    sendOut: (client: Client, data: any) => {
      const player = typeof data?.guest === "string" ? this.players.get(data.guest) : undefined;
      if (this.players.get(client.sessionId) !== this.home.player || !player || player === this.home.player) { return; }
      keepOut(this.home.id, player);
      for (const [id] of [...this.players].filter(([, other]) => other === player)) {
        const { table } = this.state.guests.get(id);
        if (table !== -1) { this.match(table)?.sendOut(player); }
        const guest = this.clients.getById(id);
        guest?.send("sentOut");
        guest?.leave(CloseCode.CONSENTED);
      }
    },
    /** The owner's answer to someone at the door. */
    letIn: (client: Client, data: any) => {
      if (this.players.get(client.sessionId) !== this.home.player || typeof data?.ring !== "string") { return; }
      const visitor = this.visitors.get(data.ring);
      if (!visitor) { return; }
      if (data.yes !== true) { this.refused.set(visitor.player, Date.now() + this.ringSeconds * 1000); }
      this.answer(data.ring, data.yes === true ? null : "The owner doesn't want visitors right now");
    },
  };

  private get layout() { return LAYOUTS[this.home.layout]; }

  async onCreate(options: any) {
    if (options?.pass !== PASS) { throw new ServerError(403, "Take the lift"); }
    await this.setPrivate(true);
    this.home = await loadHome(options.home);
    if (!this.home) { throw new ServerError(404, "This room isn't there anymore"); }
    // its owner always fits in
    this.maxClients = SIZES[this.layout.size].guests + 1;
    for (let i = 0; i < MAX_TABLES; i++) { this.state.tables.push(new TableState()); }
    Object.assign(this.state, { id: this.home.id, layout: this.home.layout, discord: canUseDiscord() });
    this.show(this.home);
    this.open();
    openHomes.set(this.roomId, this);
  }

  async onDispose() {
    openHomes.delete(this.roomId);
    if (this.home) { for (const ring of [...this.visitors.keys()]) { this.answer(ring, "Nobody is home to open the door"); } await leftEmpty(this.home.id, this.roomId); }
    await super.onDispose();
  }

  whereIs(viewer: string) { return { where: "home" as const, home: this.home.id, closed: this.home.access === "closed" && this.home.player !== viewer }; }

  isFull(player: string) { return this.clients.length >= this.maxClients - (player === this.home.player ? 0 : 1); }

  async onJoin(client: Client, options: any) {
    if (options?.pass !== PASS) { throw new ServerError(403, "Take the lift"); }
    // sent out while they were on their way
    if (whyKeptOut(this.home.id, options.player)) { throw new ServerError(403, "The owner sent you out"); }
    const { player } = options, guest = await this.welcome(client, player, options, arriveAt(doorOf(this.layout)));
    this.isNow(client.sessionId, player);
    // the lift shows what the owner is called now, and who was home last comes first
    if (guest.host) { this.inTurn(client, async () => { await updateProfile(player, (_, saving) => changeHome(saving, player, this.home.id, { host: guest.name })); }); }
  }

  onLeave(client: Client) {
    super.onLeave(client);
    if (!this.owners().length) { for (const ring of [...this.visitors.keys()]) { this.answer(ring, "The owner just left"); } }
  }

  /** Whoever was sent out while their connection was gone. */
  onReconnect(client: Client) {
    if (whyKeptOut(this.home.id, this.players.get(client.sessionId))) { client.send("sentOut"); client.leave(CloseCode.CONSENTED); return; }
    super.onReconnect(client);
  }

  protected isNow(sessionId: string, player: string) { this.state.guests.get(sessionId).host = player === this.home.player; }

  // ---------------------------------------------------------------- the door

  /** The owner, in every window they have open here. */
  private owners() { return this.clients.filter(({ sessionId }) => this.players.get(sessionId) === this.home.player); }

  /** Someone rings: see `ringAt`. */
  ring({ name, player }: { name: string; player: string }, answer: (reason: string | null) => void): string | (() => void) {
    const owners = this.owners(); // also at a table: it can be the friend they're waiting for
    if (!owners.length) { return "Nobody is home to open the door"; }
    if ((this.refused.get(player) ?? 0) > Date.now()) { return "The owner doesn't want visitors right now"; }
    if (this.isFull(player)) { return "This room is full"; }
    const ring = randomUUID();
    this.visitors.set(ring, { player, answer });
    for (const client of owners) { client.send("ring", { ring, name }); }
    this.clock.setTimeout(() => this.answer(ring, "Nobody opened the door"), this.ringSeconds * 1000);
    return () => { this.visitors.delete(ring); this.ringOver(ring); };
  }
  private answer(ring: string, reason: string | null) {
    const visitor = this.visitors.get(ring);
    if (!visitor) { return; }
    this.visitors.delete(ring);
    this.ringOver(ring);
    visitor.answer(reason);
  }
  private ringOver(ring: string) { for (const client of this.owners()) { client.send("ringOver", { ring }); } }

  // ---------------------------------------------------------------- furniture

  /** Changes the room, which only works for its owner, and shows everyone what it is now. */
  private furnish(client: Client, change: (saving: Saving, player: string, profile: Profile, id: string) => Promise<string | Home>) {
    const player = this.players.get(client.sessionId);
    return this.change(client, async (profile, saving) => {
      const result = await change(saving, player, profile, this.home.id);
      if (typeof result === "string") { return result; }
      saving.afterwards(() => this.show(result));
    });
  }

  /** The same for a piece that isn't where it was afterwards. A table where someone sits stays where it is. */
  private async handle(client: Client, piece: unknown, change: Parameters<HomeRoom["furnish"]>[1]) {
    const id = typeof piece === "string" ? piece : "", table = this.state.pieces.get(id)?.table ?? -1;
    if (this.players.get(client.sessionId) !== this.home.player) { return; }
    if (table !== -1 && this.inUse(table)) { client.send("denied", "Someone is at that table"); return; }
    this.held.add(id);
    try { await this.furnish(client, change); } finally { this.held.delete(id); }
  }

  private inUse(table: number) { return this.sitters(table).length > 0 || !!this.match(table); }
  private isPlaying() { return [...this.state.tables].some((_, table) => this.inUse(table)); }

  /** Shows the room as it's saved now. */
  private show(home: Home) {
    this.home = home;
    const { state } = this, pieces = new Map(home.pieces.map((piece) => [piece.id, piece]));
    Object.assign(state, { name: home.name, access: home.access, floor: home.floor, wall: home.wall, floorKind: home.floorKind, wallKind: home.wallKind });
    state.built.push(...home.built.filter((kind) => !state.built.includes(kind)));
    for (const id of [...state.pieces.keys()]) { if (!pieces.has(id)) { state.pieces.delete(id); } }
    for (const { id, kind, x, z, turn, on } of home.pieces) {
      const shown = state.pieces.get(id);
      if (shown) { Object.assign(shown, { x, z, turn, on }); continue; }
      const used = [...state.pieces.values()].map(({ table }) => table);
      const table = FURNITURE[kind].table ? [...state.tables.keys()].find((i) => !used.includes(i)) ?? -1 : -1;
      state.pieces.set(id, new PieceState({ kind, x, z, turn, on, table }));
    }
    this.place = createHomePlace(this.layout, home.pieces);
    for (const [id, guest] of state.guests) { this.makeWay(id, guest); }
  }

  /** What a guest sits on can have moved, and something can stand where they are. */
  private makeWay(id: string, guest: GuestState) {
    const walker = this.walkers.get(id);
    if (guest.table !== -1 || !walker) { return; }
    const seat = guest.seat ? this.state.pieces.get(guest.seat) : null;
    if (!seat) { guest.seat = ""; }
    const { x, z } = seat ? seatOn(this.layout, seat, guest.spot) : this.place.settle(walker);
    Object.assign(walker, { x, z });
    Object.assign(guest, { x, z });
  }

  // ---------------------------------------------------------------- sitting

  protected getUp(sessionId: string) {
    const guest = this.state.guests.get(sessionId), walker = this.walkers.get(sessionId);
    if (!guest?.seat || !walker) { return; }
    guest.seat = "";
    Object.assign(walker, this.place.settle(walker));
    guest.x = walker.x;
    guest.z = walker.z;
  }
  protected isHeld(guest: GuestState) { return guest.seat !== ""; }

  private tablePiece(table: number) { return [...this.state.pieces].find(([, piece]) => piece.table === table); }
  protected hasTable(table: number) { const found = this.tablePiece(table); return !!found && !this.held.has(found[0]); }
  protected chairAt(table: number, chair: number): Spot {
    const [, piece] = this.tablePiece(table), { x, z } = chairOn(this.layout, piece, chair);
    return { x, z };
  }
  protected besideChair(table: number, chair: number) { return this.place.settle(this.chairAt(table, chair)); }
}
