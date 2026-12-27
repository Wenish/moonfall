import { schema, t, type SchemaType } from "@colyseus/schema";
import type { Access } from "../../shared/home.js";
import { GuestState, TableState } from "./LobbyState.js";

/** A `Piece` of furniture, by its id. */
export const PieceState = schema({
  kind: t.string(),
  x: t.int8(),
  z: t.int8(),
  turn: t.uint8().default(0),
  on: t.boolean().default(true),
  /** For a game table: which of `tables` it is. */
  table: t.int8().default(-1),
}, "PieceState");
export type PieceState = SchemaType<typeof PieceState>;

/** A player's room, or the furniture store, whose `layout` is "store" and whose furniture is always the same. */
export const HomeState = schema({
  guests: t.map(GuestState),
  /** Places for game tables. Those no piece has are free and empty. */
  tables: t.array(TableState),
  pieces: t.map(PieceState),
  id: t.string().default(""),
  name: t.string().default(""),
  layout: t.string().default("store"),
  access: t.string<Access>().default("open"),
  /** Keys of `FLOORS` and `WALLS`. */
  floor: t.string().default("plum"),
  wall: t.string().default("night"),
  /** Keys of `FLOOR_KINDS` and `WALL_KINDS`, and those that were paid for in this room. */
  floorKind: t.string().default("tiles"),
  wallKind: t.string().default("panorama"),
  built: t.array("string"),
  /** This server can sign people in with Discord. */
  discord: t.boolean().default(false),
}, "HomeState");
export type HomeState = SchemaType<typeof HomeState>;
