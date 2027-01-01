import { schema, t, type SchemaType } from "@colyseus/schema";
import { WIN_SCORE } from "../../shared/constants.js";

export const MonsterState = schema({
  id: t.uint16(),
  owner: t.uint8(),
  card: t.string(),
  zone: t.int8(),
  order: t.uint16(),
  bonus: t.int8(),
  grown: t.uint8(),
  /** Below 0 after a bad trade in Shell Game. */
  surge: t.int16(),
  shielded: t.boolean(),
  armor: t.uint8().default(0),
  dazed: t.boolean().default(false),
  fate: t.uint8().default(0),
  damage: t.uint8(),
  tired: t.boolean(),
  used: t.uint8(),
  pinned: t.boolean(),
  acts: t.uint8().default(0),
  /** The condition of its card, see `lookOf` in `src/shared/grading.ts`. */
  look: t.string().default(""),
  /** How many cards the other player draws when it's destroyed, and Quickdraw from Tricks this turn: see `Monster` in the rules. */
  bounty: t.uint8().default(0),
  quick: t.uint8().default(0),
}, "MonsterState");
export type MonsterState = SchemaType<typeof MonsterState>;

/** A Gear standing in its owner's dock (`on === -1`) or attached to a monster (`on === monster.id`). */
export const GearState = schema({
  id: t.uint16(),
  owner: t.uint8(),
  card: t.string(),
  on: t.int32().default(-1),
  acts: t.uint8().default(0),
  look: t.string().default(""),
}, "GearState");
export type GearState = SchemaType<typeof GearState>;

export const MoonState = schema({
  holder: t.int8().default(-1),
  heldAtStart: t.int8().default(-1),
  shadow: t.uint8().default(0),
}, "MoonState");
export type MoonState = SchemaType<typeof MoonState>;

export const ChainState = schema({
  id: t.uint16(),
  seat: t.uint8(),
  card: t.string(),
  /** What it's aimed at, or -1. */
  monster: t.int32().default(-1),
  moon: t.int8().default(-1),
  /** Who uses it, when it's an Action. -1 for Tricks and standalone Dock Gears. */
  source: t.int32().default(-1),
  /** Which Gear uses it, when it's a Gear Action. -1 otherwise. */
  gear: t.int32().default(-1),
  look: t.string().default(""),
  /** Co-op crew member (0 or 1) for seat 0, or -1 outside co-op. */
  crew: t.int8().default(-1),
  twice: t.boolean().default(false),
}, "ChainState");
export type ChainState = SchemaType<typeof ChainState>;

/** A card that was played, or an Action that was used, for the log of the match. */
export const PlayState = schema({
  seat: t.uint8(),
  card: t.string(),
  look: t.string().default(""),
  round: t.uint8(),
  action: t.boolean().default(false),
  /** Who of two it was in The Long Night, or "". */
  by: t.string().default(""),
  /** The card of the monster it was aimed at, or "". */
  onto: t.string().default(""),
  /** Its target was gone when it was its turn on the chain. */
  lost: t.boolean().default(false),
  /** For a line that isn't about something played: a card a Gamble turned over was "won" or "lost", or a "bounty" was paid for this monster. */
  news: t.string<"" | "won" | "lost" | "bounty">().default(""),
}, "PlayState");
export type PlayState = SchemaType<typeof PlayState>;

/** `Showdown` in the rules. There is one while `moon` isn't -1. */
export const ShowdownState = schema({
  moon: t.int8().default(-1),
  focus: t.uint8().default(0),
  priority: t.uint8().default(0),
  passes: t.uint8().default(0),
  opening: t.boolean().default(false),
  done: t.boolean().default(false),
  /** Bit per co-op crew member who passed on seat 0's current window. */
  passed: t.uint8().default(0),
  chain: t.array(ChainState),
}, "ShowdownState");
export type ShowdownState = SchemaType<typeof ShowdownState>;

/** A card of a Gamble. What's face down is "" here: nobody may know it, not even whoever turns it over. */
export const BetCardState = schema({
  id: t.uint16(),
  card: t.string().default(""),
  look: t.string().default(""),
  turned: t.boolean().default(false),
  hit: t.boolean().default(false),
}, "BetCardState");
export type BetCardState = SchemaType<typeof BetCardState>;

/** The Gamble that's being played, see `Bet` in `src/shared/gambles.ts`. There is one while `seat` isn't -1. */
export const BetState = schema({
  id: t.uint16().default(0),
  seat: t.int8().default(-1),
  /** Who of two in The Long Night, or -1. */
  crew: t.int8().default(-1),
  source: t.string().default(""),
  look: t.string().default(""),
  monster: t.int32().default(-1),
  call: t.string().default(""),
  cards: t.array(BetCardState),
}, "BetState");
export type BetState = SchemaType<typeof BetState>;

/** One player, as everyone sees them. What's in a hand goes to its owner in a "hand" message. */
export const SideState = schema({
  name: t.string().default(""),
  bot: t.boolean().default(false),
  /** Which café regular plays here, or "". See `regulars.ts`. */
  regular: t.string().default(""),
  connected: t.boolean().default(true),
  rematch: t.boolean().default(false),
  planets: t.array("string"),
  hand: t.uint8().default(0),
  deck: t.uint8().default(0),
  /** The energy deck and what of it is face down, see `Side` in `src/shared/rules.ts`. The order is left out: nobody may know what flips next. */
  energies: t.array("string"),
  pile: t.array("uint8"),
  energy: t.uint8().default(0),
  score: t.uint8().default(0),
  /** The points that win it, and what only The Long Night has: see `Side` in the rules. */
  goal: t.uint8().default(WIN_SCORE),
  charms: t.array("string"),
  polished: t.array("string"),
  marks: t.array("string"),
  fired: t.array("string"),
  lost: t.string().default(""),
  /** The last Trick played, how many there were this turn, and what waits for the next one: see `Side` in the rules. */
  spent: t.string().default(""),
  tricks: t.uint8().default(0),
  brewed: t.uint8().default(0),
  echo: t.boolean().default(false),
}, "SideState");
export type SideState = SchemaType<typeof SideState>;

/** `choosing` is while both players sit there and can still switch their deck, `travelling` between two fights of The Long Night. */
export type Phase = "waiting" | "choosing" | "travelling" | "playing" | "resolving" | "finisher" | "over";

export const CafeState = schema({
  phase: t.string<Phase>().default("waiting"),
  /** Seconds left in the turn, to respond in a showdown, until a bot sits down, or until the match starts. */
  seconds: t.uint8().default(0),
  round: t.uint8().default(1),
  turn: t.uint8().default(0),
  first: t.uint8().default(0),
  sudden: t.boolean().default(false),
  winner: t.int8().default(-1),
  winMoon: t.int8().default(-1),
  sides: t.array(SideState),
  /** The Long Night for two: who waits, with a name of "" when there's nobody, and which of them is at `sides[0]`. See `Match.partner`. */
  partner: SideState,
  lead: t.uint8().default(0),
  moons: t.array(MoonState),
  monsters: t.map(MonsterState),
  gears: t.map(GearState),
  showdown: ShowdownState,
  bet: BetState,
  /** Everything played so far, the latest last. */
  plays: t.array(PlayState),
  /** Bit per seat that played a Showdown Trick this turn. */
  cast: t.uint8().default(0),
  /** The round the dark begins in The Long Night, or 0. */
  dark: t.uint8().default(0),
  /** The lesson at the tutorial table: no clock, and the bot explains. */
  lesson: t.boolean().default(false),
  /** The advanced table's lesson, from 1, or 0 for the first one. See `TACTICS` in `src/shared/tactics.ts`. */
  tactic: t.uint8().default(0),
  /** A run of The Long Night. How it stands comes as a "run" message. */
  night: t.boolean().default(false),
  /** Whoever waits here wants a player: no bot sits down. */
  patient: t.boolean().default(false),
  /** Whoever waits here is choosing a regular, so no bot sits down meanwhile. */
  browsing: t.boolean().default(false),
  /** How the match went, once it's over: see `readRecap`. */
  recap: t.string().default(""),
}, "CafeState");
export type CafeState = SchemaType<typeof CafeState>;
