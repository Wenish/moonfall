import type { Client } from "colyseus";
import { FloorRoom } from "./FloorRoom.js";
import { arriveAt } from "./HomeRoom.js";
import { HomeState, PieceState } from "./schema/HomeState.js";
import { canUseDiscord } from "../discord.js";
import { buyFurniture } from "../homes.js";
import { playerOf } from "../profiles.js";
import { STORE, STORE_PIECES, createHomePlace, doorOf, limitsOf } from "../shared/home.js";
import type { Spot } from "../shared/lobby.js";
import { opened } from "../shop.js";
import { INVITE_PASS } from "../invites.js";

/** The furniture store: one of everything to look at, and the only place that sells it. */
export class StoreRoom extends FloorRoom<HomeState> {
  maxClients = limitsOf(STORE).guests;
  state = new HomeState();
  protected place = createHomePlace(STORE, STORE_PIECES);

  messages = {
    ...this.floorMessages,
    /** Buys furniture. It's in the inventory then. */
    buyPiece: (client: Client, data: any) => this.change(client, (profile) => buyFurniture(profile, data?.kind)),
  };

  async onCreate() {
    await opened;
    Object.assign(this.state, { name: STORE.name, discord: canUseDiscord() });
    for (const { id, kind, x, z, turn, on } of STORE_PIECES) { this.state.pieces.set(id, new PieceState({ kind, x, z, turn, on })); }
    this.open();
  }

  async onJoin(client: Client, options: any) {
    const player = options?.pass === INVITE_PASS ? options.player as string : await playerOf(options?.key);
    await this.welcome(client, player, options, arriveAt(doorOf(STORE)));
  }

  whereIs() { return { where: "store" as const, home: "", closed: false }; }

  /** Its tables are only to look at. */
  protected chairAt(): Spot { return doorOf(STORE); }
}
