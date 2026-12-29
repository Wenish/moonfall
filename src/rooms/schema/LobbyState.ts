import { schema, t, type ArraySchema, type MapSchema, type SchemaType } from "@colyseus/schema";
import type { BoosterKind } from "../../shared/collection.js";
import type { Emote } from "../../shared/emotes.js";
import { ROBOT, TABLES, type Drink } from "../../shared/lobby.js";

export const GuestState = schema({
  name: t.string(),
  x: t.float32(),
  z: t.float32(),
  /** The table they sit at, or -1, and on which of its two chairs. */
  table: t.int8().default(-1),
  chair: t.uint8().default(0),
  /** The piece of furniture they sit on, "" for none, and on which of its seats. Chairs at a game table are `table` and `chair`. */
  seat: t.string().default(""),
  spot: t.uint8().default(0),
  /** This room is theirs. */
  host: t.boolean().default(false),
  /** In a match that isn't at one of these tables, because all were taken. */
  away: t.boolean().default(false),
  /** Writing something to say. */
  typing: t.boolean().default(false),
  /** Their coffee: 0 for none, 1 or 2 while it's made at that spout, 3 with the cup in hand. */
  coffee: t.uint8().default(0),
  /** What's in their cup, and how many sips are left: 0 is an empty cup. One is taken off as a sip starts. */
  drink: t.string<Drink>().default("espresso"),
  sips: t.uint8().default(0),
  /** Is trading cards with another guest. What's in the trade only the two of them see. */
  trading: t.boolean().default(false),
  /** The kind of booster in their hands, "" for none, and once it's ripped the cards they turned over: see `showPull`. */
  pack: t.string<BoosterKind | "">().default(""),
  ripped: t.boolean().default(false),
  pulled: t.array("string"),
  /** The super rare they just pulled and hold up, as in `pulled`. "" for none. */
  prize: t.string().default(""),
  /** What they look like, as a short text: see `packLook`. */
  look: t.string().default(""),
  /** What they're doing to say something without words, "" for nothing, and how many times they did something: it starts again when that changes. */
  emote: t.string<Emote | "">().default(""),
  emotes: t.uint8().default(0),
}, "GuestState");
export type GuestState = SchemaType<typeof GuestState>;

/** A cup someone dropped on the floor. */
export const LitterState = schema({
  x: t.float32(),
  z: t.float32(),
  drink: t.string<Drink>(),
  /** It wasn't empty. */
  spilled: t.boolean().default(false),
}, "LitterState");
export type LitterState = SchemaType<typeof LitterState>;

/** The robot that eats cups off the floor. */
export const RobotState = schema({
  x: t.float32().default(ROBOT.x),
  z: t.float32().default(ROBOT.z),
}, "RobotState");
export type RobotState = SchemaType<typeof RobotState>;

/** A run of The Long Night that's being played, for who wants to watch it. */
export const NightState = schema({
  name: t.string().default(""),
  level: t.uint8().default(0),
  daily: t.boolean().default(false),
  stop: t.uint8().default(0),
  light: t.uint8().default(0),
  most: t.uint8().default(0),
  /** Who they fight right now, "" between fights. */
  foe: t.string().default(""),
}, "NightState");
export type NightState = SchemaType<typeof NightState>;

/** Someone who looks for a partner for The Long Night, by their session id. */
export const SeekerState = schema({
  name: t.string().default(""),
  planet: t.string().default(""),
  level: t.uint8().default(0),
}, "SeekerState");
export type SeekerState = SchemaType<typeof SeekerState>;

export type TableStatus = "free" | "waiting" | "playing";

export const TableState = schema({
  status: t.string<TableStatus>().default("free"),
  /** A bot sits on the chair no guest is on. */
  bot: t.boolean().default(false),
  /** Which café regular that bot is, or "". */
  regular: t.string().default(""),
  /** What to write above it: who waits, or the score. */
  text: t.string().default(""),
  /** The chair whose move it is, or -1. */
  turn: t.int8().default(-1),
  /** The match in miniature, every few seconds: see `writePreview`. */
  preview: t.string().default(""),
}, "TableState");
export type TableState = SchemaType<typeof TableState>;

/** What every place guests walk around in has. */
export interface FloorState { guests: MapSchema<GuestState>; tables: ArraySchema<TableState>; }

export const LobbyState = schema({
  guests: t.map(GuestState),
  tables: t.array(TableState),
  /** How many of each single card the cashier has, by card and condition: see `wareKey`. */
  stock: t.map("uint32"),
  litter: t.map(LitterState),
  /** By the id of the room. */
  nights: t.map(NightState),
  seekers: t.map(SeekerState),
  robot: t.ref(RobotState),
  /** This server can sign people in with Discord. */
  discord: t.boolean().default(false),
}, "LobbyState");
export type LobbyState = SchemaType<typeof LobbyState>;

export function createLobbyState() {
  const state = new LobbyState();
  state.robot = new RobotState();
  for (const _ of TABLES) { state.tables.push(new TableState()); }
  return state;
}
