import { CARDS, CHEAPEST_RESPONSE, PLANETS, baseOf, isDockGear, isDoctor, isEquipment, isMofu, recycled, type Ability, type Aim, type Card, type CardAction, type Cost, type PlanetId, type Trigger } from "./cards.js";
import { CHARMS, type Moment } from "./charms.js";
import { chance, shuffled } from "./chance.js";
import { CHANNEL, DARK_MOON, LAST_ROUND, LOOK_CARDS, MOONS, MOON_SLOTS, OPENING_HAND, PLANET_PILE, WIN_SCORE } from "./constants.js";
import { BORROWED, ENGRAVINGS, HUNGRY, MARK_LIGHT, hasMark, markOf } from "./engravings.js";
import { asksFor, endingFor, gameOf, matching, turnsFor, type Bet, type BetCard, type Call, type Ending } from "./gambles.js";

export type Seat = 0 | 1;
/** Where a monster stands: its owner's dock, or a moon's index (0 is the left one). */
export const DOCK = -1;

/** `look` is the condition of the copy it is, see `lookOf`. It changes nothing in the rules. Without one, a card looks new. */
export interface HandCard { id: number; card: string; look?: string; }

export interface Monster {
  id: number;
  owner: number;
  card: string;
  zone: number;
  /** Arrival order: the lowest takes damage first. */
  order: number;
  /** Boosts, less what it was weakened by. */
  bonus: number;
  grown: number;
  /** Extra Power until the end of this turn. */
  surge: number;
  /** Blocks the next damage. */
  shielded: boolean;
  /** Takes this much damage before the monster does. */
  armor: number;
  /** Deals no damage in clashes until the end of this turn. */
  dazed: boolean;
  /** What happens instead of, or after, being destroyed this turn: see `FATES`. */
  fate: number;
  damage: number;
  /** Just played or exhausted, so it can't move before its owner's next turn. */
  tired: boolean;
  /** Moves made this turn. */
  used: number;
  /** Can't move until its owner's turn ends. */
  pinned: boolean;
  /** How often its Action was used this turn. */
  acts: number;
  /** How many cards the other player draws when it's destroyed. */
  bounty: number;
  /** Quickdraw from Tricks, until the end of this turn: see `quickdrawOf`. */
  quick: number;
  /** It was weakened since the last `cleanup`, which takes this off again. */
  weakened?: boolean;
  /** The condition of its card, see `HandCard`. */
  look?: string;
}

/** A Gear on the table: standing in its owner's dock (`on === DOCK`), or attached to a monster (`on === monster.id`). */
export interface Gear {
  id: number;
  owner: number;
  card: string;
  /** Monster id it is attached to, or `DOCK` (-1) while standing in its owner's dock. */
  on: number;
  /** How often its Action was used this turn. Enters play ready (0). */
  acts: number;
  /** The condition of its card, see `HandCard`. */
  look?: string;
}

export interface Side {
  planets: PlanetId[];
  deck: string[];
  hand: HandCard[];
  /** Cards taken off the deck to pick one from, top first. Only their owner may see them. */
  looking: HandCard[];
  /** The card of the last monster it lost, "" for none. */
  lost: string;
  lostLook?: string;
  /** The last Trick it played, "" for none or if it's gone since. */
  spent: string;
  spentLook?: string;
  /** Tricks played this turn, for Encore. */
  tricks: number;
  /** How much less its next Showdown Trick costs, until its next turn. */
  brewed: number;
  /** Its next Trick this turn happens twice. */
  echo: boolean;
  /** The conditions of the cards still in the deck, by card. Which copy it is shows when it's drawn. */
  looks: Record<string, string[]>;
  /** Its energy deck: a card for each place on the table, sorted by color. */
  energies: string[];
  /** The places still face down in the energy deck, the next to flip first. The others are planets on the table. Clients get them sorted, because the order is a secret. */
  pile: number[];
  /** Refills to one for each planet face up. */
  energy: number;
  score: number;
  /** The points that win it. In The Long Night an enemy needs all the player's Light. */
  goal: number;
  /** Rules that only The Long Night has: see `charms.ts`. */
  charms: string[];
  /** Cards that were polished on the way: all their copies have 1 Power more, or cost 1 energy and 1 Power less. */
  polished: string[];
  /** What else is engraved on its cards, like "cafe-m3 keen": see `engravings.ts`. What only works once is taken off for the rest of the fight. */
  marks: string[];
  /** The charms that worked already this turn, of those that only do so once. */
  fired: string[];
}

export interface Moon {
  /** Seat that holds it, or -1. */
  holder: number;
  /** Who held it when this turn began: retaking that one gives no point. */
  heldAtStart: number;
  /** Bit per seat with Long Shadow here. */
  shadow: number;
  /** How many turns in a row Dr. Mofu has held it. Always 0 on the two that every match has. */
  reign: number;
}

/** A Trick, an Action or Equipment played in a showdown, waiting on the chain. The last one added resolves first. */
export interface ChainItem {
  id: number;
  seat: number;
  card: string;
  monster?: number;
  moon?: number;
  /** For an Action, the monster that uses it, or that wears the Gear. -1 for cards and standalone Dock Gears. */
  source: number;
  /** For a Gear Action, the Gear's id. -1 or omitted otherwise. */
  gear?: number;
  look?: string;
  /** Echo Chamber: it happens twice. */
  twice?: boolean;
  /** Co-op crew member (0 or 1) for seat 0. Omitted outside co-op. */
  crew?: number;
}

/**
 * The fight for one moon, started by moving a monster onto enemies. Whoever has focus may start a chain with a
 * Trick; while there is a chain, priority goes back and forth to respond. Two passes in a row resolve the top
 * of the chain, or, with no chain, end the showdown with the clash. The attacker is always whose turn it is.
 */
export interface Showdown {
  moon: number;
  focus: number;
  priority: number;
  /** Passes in a row. */
  passes: number;
  /** Until the attacker first passes or plays a Trick, more of their monsters can join. */
  opening: boolean;
  /** Both passed: only the clash is left. */
  done: boolean;
  /** Bit per co-op crew member (0 or 1) who passed on seat 0's current window. */
  passed: number;
  chain: ChainItem[];
}

export interface Match {
  round: number;
  turn: number;
  first: number;
  /** Tied on points and on moon Power after the last round: the next capture wins. */
  sudden: boolean;
  winner: number;
  /** Moon that gave the winning capture, or that Dr. Mofu held for long enough, or -1 (including double-hold or round-limit wins). */
  winMoon: number;
  sides: Side[];
  /**
   * The Long Night for two: the cards and energy of whoever waits. They change places with `sides[0]` before each of its turns, and share
   * its points, charms and monsters. Null in all other matches.
   */
  partner: Side | null;
  /** Which of the two plays at `sides[0]` right now, 0 without a partner. */
  lead: number;
  moons: Moon[];
  monsters: Monster[];
  gears: Gear[];
  showdown: Showdown | null;
  /** Bit per seat that played a Showdown Trick this turn, in a showdown or not. */
  cast: number;
  /** The Long Night: from this round on the dark takes Light from seat 0, and there's no last round. 0 in all other matches. */
  dark: number;
  nextId: number;
  /** Gambles that wait to be played, the first one first. Nothing else can be done meanwhile. */
  bets: Bet[];
  /** What the cards of a Gamble are mixed by, so nobody can know them from when they went to the bottom. Clients must never get it. */
  seed: number;
  /** Only in the copies a bot tries things on, never in a match that's played. */
  trial?: Trial;
}

/** What a bot goes by in its copies of a match, where it doesn't know which card comes next. */
export interface Trial {
  /** For each seat the cards left in its deck, sorted so that their order tells nothing, or null when they aren't known. */
  left: (string[] | null)[];
  /** From 0 to 1: each Gamble adds its chance, and is won when that makes 1. So a row of them goes as well as the odds say. */
  luck: number;
  /** How many Gambles there were. */
  gambles: number;
  /** How many cards each seat drew for Bounties. */
  paid: [number, number];
}

export type Action =
  | { type: "play"; card: number; monster?: number; moon?: number }
  | { type: "move"; monster: number; to: number }
  /** Keeps one of the cards being looked at. In a Gamble it turns this card over, or swaps it in a poker hand. */
  | { type: "pick"; card: number }
  /** Makes the call of a Gamble, or keeps a poker hand as it is. */
  | { type: "bet"; call?: Call; keep?: true }
  /** Uses the Action of a monster (pass `monster`), or of a Gear (pass `gear` id, whether attached or in dock). */
  | { type: "activate"; monster?: number; gear?: number; target?: number }
  /** Pays an unattached Equipment's `equip` cost to attach it to 1 of your monsters. */
  | { type: "equip"; gear: number; monster: number }
  | { type: "pass" };

/**
 * What an effect did to a monster, the most important thing first. `new` ones came by it, `blocked` is damage that a Shield or Armor took,
 * `marked` a Bounty, and `held` a Pin or that it has to rest. Each has a look of its own in `effects.ts`.
 */
export const TOUCHES = ["new", "destroyed", "moved", "hurt", "blocked", "weaker", "marked", "dazed", "held", "stronger", "guarded", "healed", "ready"] as const;
export interface Touch { id: number; what: (typeof TOUCHES)[number]; }
/** What an effect gave a player: cards, energy, or a look at the top of their deck. */
export const GAINS = ["cards", "energy", "look"] as const;
export interface Gain { seat: number; what: (typeof GAINS)[number]; amount: number; }
/** Whom an effect was about, and what it gave. `credit()` and `touchedBy()` find out by themselves, for every card. */
export interface Done { touched?: Touch[]; gains?: Gain[]; }

/**
 * Things that happened, for the client to show. The state already has the results. Damage and blocks with `effect` come from an effect, not
 * from a clash: they're shown as it arrives.
 */
export type GameEvent =
  | ({ type: "play"; seat: number; card: string; look?: string; monster?: number; moon?: number; gear?: number; crew?: number } & Done)
  /** `ability` when it was a keyword's doing, not the card's own effect. */
  | ({ type: "trigger"; monster?: number; gear?: number; seat: number; card: string; look?: string; trigger: Trigger; ability?: Ability } & Done)
  | { type: "damage"; monster: number; amount: number; effect?: true }
  /** A Shield took the damage. */
  | { type: "block"; monster: number; effect?: true }
  | { type: "showdown"; moon: number }
  /** `monster` or `gear` uses its Action, the `card`. In a showdown it only goes on the chain. */
  | ({ type: "activate"; seat: number; card: string; look?: string; monster?: number; gear?: number; target?: number; waits: boolean; crew?: number } & Done)
  /** An unattached Equipment in the dock was equipped onto a monster. */
  | { type: "equip"; seat: number; gear: number; card: string; look?: string; monster: number }
  /** A card or an Action (then with its `source` or `gear`) left the chain. `fizzled` when its target was gone. */
  | ({ type: "resolve"; seat: number; card: string; look?: string; fizzled: boolean; monster?: number; moon?: number; source: number; gear?: number; crew?: number } & Done)
  | { type: "clash"; moon: number }
  /** Quickdraw, right before a clash deals its damage. Its own damage comes after it. */
  | { type: "draw"; monster: number; target: number; amount: number }
  /** A Gamble of `source` turned this card over, for everyone to see. */
  | { type: "gamble"; seat: number; source: string; card: string; look?: string; won: boolean }
  /** A Gamble is over, and shows all its cards. They're at the bottom of the deck now, but one that's `kept` is in the hand. */
  | ({ type: "bet"; id: number; seat: number; source: string; call: Call | ""; hits: number; cards: BetCard[]; kept?: true } & Done)
  /** This monster was destroyed and `seat` collected its Bounty of `amount` cards, if the deck had as many. */
  | { type: "bounty"; seat: number; monster: number; card: string; amount: number }
  /** A Trick happens for the second time, thanks to Echo Chamber. */
  | ({ type: "echo"; seat: number; card: string; monster?: number; moon?: number } & Done)
  /** Safety Net caught a monster: it's in its dock instead of destroyed. */
  | { type: "saved"; monster: number }
  /** Both sides survived the clash, so the attackers went back to their dock. */
  | { type: "standoff"; moon: number }
  | { type: "capture"; seat: number; moon: number }
  | { type: "hold"; seat: number; moon: number }
  /** Dr. Mofu raised the dark moon and landed on it. */
  | { type: "moonrise"; seat: number; moon: number; monster: number }
  /** He held it for one more turn: the `count`th in a row, and with `of` it's won. */
  | { type: "reign"; seat: number; moon: number; count: number; of: number }
  /** No Dr. Mofu was left on it, so it fell. */
  | { type: "moonfall"; moon: number }
  /** A charm did something, on its own or to this monster. */
  | ({ type: "charm"; seat: number; charm: string; monster?: number } & Done)
  /** What's engraved on a card did something, on its own or to this monster. */
  | ({ type: "mark"; seat: number; card: string; engraving: string; monster?: number } & Done)
  /** The dark took this much Light. */
  | { type: "dark"; amount: number };

export const other = (seat: number) => 1 - seat;

/** Who can act now: in a showdown that can be the player whose turn it isn't, and whoever Gambles goes first. */
export const activeSeat = (match: Match) => match.bets[0]?.seat ?? (match.showdown ? match.showdown.priority : match.turn);

/** A card that comes off the deck, as one of the copies that are left in it. */
const offDeck = (match: Match, side: Side, card: string): HandCard => ({ id: match.nextId++, card, look: side.looks[card]?.pop() ?? "" });

function toBottom(side: Side, { card, look }: HandCard) {
  side.deck.unshift(card);
  if (look) { (side.looks[card] ??= []).unshift(look); }
}

/**
 * Starts a Gamble of this card, used by `self` if it's a monster. Its player has to answer first, so what it wins happens in `PRIZES`, once
 * what set it off is done. What's sure comes before it, in the card's own effect. With an empty deck there's nothing to win. Bots that only try something are told at once how it goes by the odds, and a forecast knows neither.
 */
function gamble(match: Match, seat: number, source: string, self?: Monster) {
  const side = match.sides[seat], top = side.deck.at(-1);
  if (top === undefined) { return; }
  if (CARDS[top]) {
    match.bets.push({
      id: match.nextId++, seat, ...(seat === 0 && match.partner ? { crew: match.lead } : {}), source, look: self?.look ?? "", monster: self?.id ?? -1, cards: [],
    });
    return;
  }
  const { trial } = match, pool = trial?.left[seat];
  if (!pool) { return; }
  trial.gambles++;
  const { ending, luck } = endingFor(source, pool, trial.luck);
  trial.luck = luck;
  if (ending.hits > 0 && gameOf(source).keep) { side.hand.push(offDeck(match, side, side.deck.pop())); }
  if (ending.hits > 0) { PRIZES[baseOf(source)](match, seat, ending); }
}

/** What Gambles win, on top of what's sure. */
const PRIZES: Record<string, (match: Match, seat: number, ending: Ending) => void> = {
  "vitrix-bartender": (match, seat) => { draw(match, seat); },
  "vitrix-cole": (match, seat, { hits }) => { for (let i = 0; i < hits; i++) { draw(match, seat); } },
  "nocthra-gambler": (match, seat) => { onOne(toughest(match, seat), (m) => weaken(m, 2)); },
  "nocthra-silas": (match, seat) => { onOne(byPower(match, foes(match, seat)).at(-1), (m) => weaken(m, 2)); },
  "nocthra-luckystar": (match, seat) => { match.sides[seat].energy += 1; },
  "nocthra-deadman": (match, seat, { hits }) => { for (let i = 0; i < hits; i++) { onOne(toughest(match, seat), (m) => weaken(m, 2)); } },
  "nocthra-velvet": (match, seat, { call }) => { if (call !== "monster") { onOne(toughest(match, seat), (m) => weaken(m, 2)); } },
};

/** Mixes the cards of a Gamble, always in the same way for the same match. */
const mixed = <T>(match: Match, cards: T[]) => shuffled(cards, chance(match.seed, `gamble ${match.nextId}`));

/** Lays out the cards of the next Gamble, if they aren't yet. One that finds the deck empty is dropped: the one before it took the last card. */
function deal(match: Match, events: GameEvent[]) {
  while (match.bets[0]?.cards.length === 0) {
    const [bet] = match.bets, { seat, source, crew } = bet;
    asCrew(match, seat, crew, () => {
      const side = match.sides[seat], { row, poker = false } = gameOf(source), cards: BetCard[] = [];
      for (const { card, look } of mixed(match, side.deck.slice(-row).map(() => offDeck(match, side, side.deck.pop())))) {
        cards.push({ id: match.nextId++, card, look, turned: poker, hit: false });
      }
      bet.cards = cards;
      if (poker) { markHand(bet); }
      if (cards.length === 0) { match.bets.shift(); }
    });
  }
}
function markHand(bet: Bet) {
  const good = matching(bet.cards);
  for (const c of bet.cards) { c.hit = good.includes(c); }
}

/** Why this can't be done in the Gamble that's being played, or null when it can. */
function whyNotBet(match: Match, bet: Bet, action: Action, crew?: number): string | null {
  if (crew !== undefined && bet.crew !== undefined && crew !== bet.crew) { return "Wait for them to Gamble"; }
  const asks = asksFor(bet.source);
  if (action.type === "pick" && asks !== "call") {
    if (!bet.cards.some((c) => c.id === action.card)) { return "That isn't one of the cards"; }
    return asks === "pick" || asCrew(match, bet.seat, bet.crew, () => match.sides[bet.seat].deck.length) > 0 ? null : "Your deck is empty";
  }
  if (action.type === "bet" && asks === "call" && action.call) { return gameOf(bet.source).calls.includes(action.call) ? null : "You can't call that"; }
  if (action.type === "bet" && asks === "swap" && action.keep) { return null; }
  return asks === "call" ? "Make your call first" : asks === "swap" ? "Swap a card or keep them first" : "Turn over a card first";
}

/** Plays a Gamble: whatever its player does, it's over then. Its cards go back, and it pays. */
function playBet(match: Match, bet: Bet, action: Extract<Action, { type: "pick" | "bet" }>, events: GameEvent[]) {
  const { id, seat, source } = bet, side = match.sides[seat], game = gameOf(source), call = action.type === "bet" ? action.call ?? "" : "";
  if (game.poker) {
    const out = action.type === "pick" && bet.cards.find((c) => c.id === action.card);
    if (out) {
      bet.cards = bet.cards.map((c) => (c === out ? { ...offDeck(match, side, side.deck.pop()), turned: true, hit: false } : c));
      toBottom(side, out);
      markHand(bet);
    }
  } else {
    for (const c of action.type === "pick" ? bet.cards.filter((c) => c.id === action.card) : bet.cards.slice(0, turnsFor(call))) {
      c.turned = true;
      c.hit = game.hits(CARDS[c.card], call);
    }
  }
  const { cards } = bet, turned = cards.filter((c) => c.turned), good = turned.filter((c) => c.hit);
  const hits = game.poker || good.length === turned.length ? good.length : 0;
  const kept = game.keep && hits > 0 ? good[0] : undefined;
  for (const { card, look, hit } of turned) { events.push({ type: "gamble", seat, source, card, look, won: hit }); }
  match.bets.shift();
  for (const c of mixed(match, cards.filter((c) => c !== kept))) { toBottom(side, c); }
  if (kept) { side.hand.push({ id: match.nextId++, card: kept.card, look: kept.look }); }
  const event: GameEvent = { type: "bet", id, seat, source, call, hits, cards, ...(kept ? { kept: true } : {}) };
  events.push(event);
  if (hits > 0) { credit(match, event, events, () => PRIZES[baseOf(source)](match, seat, { hits, call })); }
}

/** What happens in a Gamble when nobody decides: the first call or card, and a poker hand stays. */
function anyBet({ source, cards }: Bet): Extract<Action, { type: "pick" | "bet" }> {
  const asks = asksFor(source);
  return asks === "call" ? { type: "bet", call: gameOf(source).calls[0] } : asks === "swap" ? { type: "bet", keep: true } : { type: "pick", card: cards[0].id };
}
/** Plays the first Gamble for whoever took too long. */
export function rushBet(match: Match): GameEvent[] {
  const [bet] = match.bets;
  return bet ? act(match, bet.seat, anyBet(bet), bet.crew) : [];
}

/** Puts the last monster a side lost in its hand. */
function returnLost(match: Match, side: Side) {
  side.hand.push({ id: match.nextId++, card: side.lost, look: side.lostLook });
  side.lost = "";
}

/** Tricks only come back while they cost this much energy or less, and Leftovers never do: so nothing goes on forever. */
const LEFT_OVER = 3;
/** Why the last Trick a side played can't come back to its hand, or null. */
const whyNotAgain = ({ spent }: Side) => !spent ? "There's no Trick to return" : spent === "nocthra-leftovers" ? "Leftovers can't be returned"
  : CARDS[spent].cost > LEFT_OVER ? `${CARDS[spent].name} costs more than ${LEFT_OVER} energy` : null;
function returnSpent(match: Match, side: Side) {
  side.hand.push({ id: match.nextId++, card: side.spent, look: side.spentLook });
  side.spent = "";
}

function draw(match: Match, seat: number, side = match.sides[seat]): boolean {
  const card = side.deck.pop();
  if (!card) { return false; }
  side.hand.push(offDeck(match, side, card));
  return true;
}

/** An energy deck of commons, half of each color, taking turns. */
const plainEnergies = (planets: PlanetId[]) => Array.from({ length: PLANET_PILE }, (_, i) => `${planets[i % planets.length]}-e1`);

/**
 * Decks and energy decks come in already shuffled: this file has no randomness. The last card is the top, but of energy decks the first.
 * A rematch goes on with the `nextId` of the match before: clients tell cards and monsters apart by their id.
 */
export function createMatch(planets: PlanetId[][], decks: string[][], first: number, shuffled: string[][] = planets.map(plainEnergies), looks: Record<string, string[]>[] = [{}, {}], nextId = 1): Match {
  // each energy card gets a place on the table, by color and with the rarest first
  const places = shuffled.map((cards, seat) => cards.map((_, i) => i)
    .sort((a, b) => planets[seat].indexOf(CARDS[cards[a]].planet) - planets[seat].indexOf(CARDS[cards[b]].planet) || (cards[a] < cards[b] ? 1 : -1)));
  const match: Match = {
    round: 1, turn: first, first, sudden: false, winner: -1, winMoon: -1, nextId, monsters: [], gears: [], showdown: null, bets: [], seed: 0, cast: 0, dark: 0, partner: null, lead: 0,
    sides: decks.map((deck, seat) => ({
      planets: planets[seat], deck: [...deck], hand: [] as HandCard[], looking: [] as HandCard[], lost: "", spent: "", tricks: 0, brewed: 0, echo: false, looks: looks[seat], energy: 0, score: 0, goal: WIN_SCORE,
      charms: [] as string[], polished: [] as string[], marks: [] as string[], fired: [] as string[],
      energies: places[seat].map((i) => shuffled[seat][i]),
      pile: shuffled[seat].map((_, i) => places[seat].indexOf(i)).slice(seat === first ? 0 : 1), // going second is worth one more
    })),
    moons: Array.from({ length: MOONS }, () => ({ holder: -1, heldAtStart: -1, shadow: 0, reign: 0 })),
  };
  for (const seat of [0, 1]) {
    for (let i = 0; i < OPENING_HAND; i++) { draw(match, seat); }
  }
  return match;
}

/** All Equipment currently attached to `m`. */
export const gearsOn = (match: Match, m: Monster): Gear[] => match.gears.filter((g) => g.on === m.id);
/** All Gears standing in `seat`'s dock (both unattached Equipment and standalone Dock Gears). */
export const dockGears = (match: Match, seat: number): Gear[] => match.gears.filter((g) => g.owner === seat && g.on === DOCK);
/** Finds a Gear by its id. */
export const findGear = (match: Match, id: number | undefined): Gear | undefined => id === undefined ? undefined : match.gears.find((g) => g.id === id);
/** Who currently controls a Gear's Action: its wearer's owner while attached, else its own owner. */
export const gearOwner = (match: Match, g: Gear): number => g.on === DOCK ? g.owner : (match.monsters.find((m) => m.id === g.on)?.owner ?? g.owner);

/** The number of a monster's ability, 0 without it. Its own and its Gears' don't add up: the higher one counts. */
export const abilityOf = (match: Match, m: Monster, ability: Ability) =>
  Math.max(CARDS[m.card].abilities?.[ability] ?? 0, ...gearsOn(match, m).map((g) => CARDS[g.card].abilities?.[ability] ?? 0));

/** What a monster deals right before a clash. Unlike other abilities, Quickdraws add up: its own, its Gears' and those from Tricks. */
export const quickdrawOf = (match: Match, m: Monster) =>
  gearsOn(match, m).reduce((sum, g) => sum + (CARDS[g.card].abilities?.quickdraw ?? 0), (CARDS[m.card].abilities?.quickdraw ?? 0) + m.quick);

export const hasCharm = (side: Side, charm: string) => side.charms.includes(charm);
/** Holding a single moon can't take a side past this; holding two at turn start can reach `side.goal`. */
export const holdCap = (side: Side) => side.goal - 1;

/** How many moons a side holds. */
export const heldBy = (match: Match, seat: number) => match.moons.filter(({ holder }) => holder === seat).length;
/** Dr. Mofu, where he holds the dark moon right now: whose he is, how many turns he has and how many he needs. Null without him there. */
export function reignOf(match: Match): { seat: number; count: number; of: number } | null {
  const moon = match.moons[DARK_MOON];
  const doctor = moon && match.monsters.find((m) => m.zone === DARK_MOON && m.owner === moon.holder && isDoctor(m.card));
  return doctor ? { seat: moon.holder, count: moon.reign, of: CARDS[doctor.card].reign } : null;
}
/** Whether the match was won by holding the dark moon long enough. */
export const wonByReign = (match: Match) => match.winner !== -1 && match.winMoon === DARK_MOON && !!reignOf(match) && reignOf(match).count >= reignOf(match).of;

/** From this Power on Old Oak helps. */
const OAK = 7;
export function powerOf(match: Match, m: Monster): number {
  const side = match.sides[m.owner];
  const worn = gearsOn(match, m);
  let power = CARDS[m.card].power + m.bonus + m.grown + m.surge;
  if (side.polished.includes(baseOf(m.card))) { power++; }
  if (hasMark(side, m.card, "hungry")) { power += HUNGRY; }
  if (hasCharm(side, "crown") || hasCharm(side, "foe-far")) { power++; }
  if (hasCharm(side, "foe-strong")) { power++; }
  if (hasCharm(side, "spirit-tide")) { power += 2; }
  if (worn.length > 0 && hasCharm(side, "belt")) { power++; }
  for (const g of worn) {
    power += CARDS[g.card].power;
    if (g.card === "mosshara-cozy" && side.energy >= 2) { power += 2; }
  }
  if (m.zone !== DOCK) {
    if (match.turn !== m.owner) { power += abilityOf(match, m, "shell"); }
    if (match.moons[m.zone].shadow & (1 << m.owner)) { power += 2; }
    const others = match.monsters.filter((o) => o !== m && o.owner === m.owner);
    if (others.some((o) => o.zone !== DOCK && o.zone !== m.zone)) { power += abilityOf(match, m, "resonance"); }
    const beside = others.filter((o) => o.zone === m.zone);
    if (beside.length > 0) {
      power += abilityOf(match, m, "formation");
      power += dockGears(match, m.owner).filter((g) => g.card === "mosshara-trellis").length;
    } else if (hasCharm(side, "anchor")) {
      power++;
    }
    if (match.turn !== m.owner && (hasCharm(side, "umbrella") || hasCharm(side, "foe-walls"))) { power++; }
    power += beside.filter((o) => o.card === "mosshara-marshal").length;
    if (m.card === "mosshara-bear") { power += others.length; }
    if (m.card === "cindra-ruby") { power += Math.min(RIOT, match.gears.filter((g) => gearOwner(match, g) === m.owner).length); }
    const shrines = dockGears(match, other(m.owner)).filter((g) => g.card === "nocthra-shrine").length;
    if (shrines > 0 && power > 1) { power = Math.max(1, power - shrines); }
  }
  if (power >= OAK && hasCharm(side, "oak")) { power += 2; }
  return Math.max(0, power);
}

export function movesLeft(match: Match, m: Monster): number {
  if (m.tired || m.pinned) { return 0; }
  return Math.max(0, 1 + abilityOf(match, m, "drift") - m.used);
}

export const at = (match: Match, zone: number, seat: number) =>
  match.monsters.filter((m) => m.zone === zone && m.owner === seat).sort((a, b) => a.order - b.order);

/** What a side deals in a clash: the Power of all its monsters there but dazed ones. */
export const totalPower = (match: Match, moon: number, seat: number) =>
  at(match, moon, seat).reduce((sum, m) => sum + (m.dazed ? 0 : powerOf(match, m)), 0);

export const isContested = (match: Match, moon: number) =>
  at(match, moon, 0).length > 0 && at(match, moon, 1).length > 0;

/** The color of a planet, by its place on the table. */
export const planetAt = (side: Side, place: number) => CARDS[side.energies[place]].planet;

/** The places of a side's planets that lie face up, of one color or of all. */
export const flippedOf = (side: Side, planet?: PlanetId) =>
  Array.from({ length: PLANET_PILE }, (_, i) => i).filter((i) => !side.pile.includes(i) && (!planet || planetAt(side, i) === planet));

/** Which of them glow: one for each energy left. What color they have doesn't matter, dark ones still pay Power. */
export const glowing = (side: Side) => flippedOf(side).slice(0, side.energy);

/** Flips the next energy cards, or as many as there are. That alone gives no energy. Returns how many it were. */
function flip(side: Side, count: number): number {
  const before = side.pile.length;
  side.pile = side.pile.slice(count);
  return before - side.pile.length;
}

/** What a card costs its player right now. Some things make Tricks and polished cards cheaper, but never below 1 energy. */
export function costOf(match: Match, seat: number, card: Card): number {
  const side = match.sides[seat];
  let less = 0;
  if (card.type !== "monster" && side.polished.includes(baseOf(card.id))) { less++; }
  if (hasMark(side, card.id, "borrowed")) { less += BORROWED; }
  if (hasCharm(side, "spirit-palm")) { less++; }
  if (card.type === "gear" && hasCharm(side, "lamp-tinker") && !side.fired.includes("lamp-tinker")) { less++; }
  if (card.type === "trick" && side.tricks === 0) {
    if (hasCharm(side, "ribbon")) { less++; }
    less += dockGears(match, seat).filter((g) => g.card === "vitrix-beacon").length;
  }
  if (card.type === "trick" && card.showdown) {
    less += side.brewed;
    if (!(match.cast & (1 << seat)) && match.gears.some((g) => g.card === "vitrix-glass" && g.on !== DOCK && gearOwner(match, g) === seat)) { less++; }
  }
  return Math.max(Math.min(1, card.cost), card.cost - less);
}

/** What a card costs its player right now, energy and Power together. Polished Tricks and Gear recycle 1 energy card less, down to none. */
export function priceOf(match: Match, seat: number, card: Card): Cost {
  const cost = costOf(match, seat, card), powers = recycled(card);
  if (!powers.length || card.type === "monster" || !match.sides[seat].polished.includes(baseOf(card.id))) { return { cost, recycle: card.recycle }; }
  // of the color there's most of
  const [most] = powers.reduce((a, b) => (b[1] > a[1] ? b : a));
  const recycle = Object.fromEntries(powers.map(([planet, count]) => [planet, planet === most ? count - 1 : count] as const).filter(([, count]) => count > 0));
  return { cost, recycle: Object.keys(recycle).length ? recycle : undefined };
}

/** Why this side can't pay for a card, or null. Energy and Power are paid apart: the same planet can give both. */
export function whyNotPay(side: Side, card: Cost): string | null {
  for (const [planet, count] of recycled(card)) {
    if (flippedOf(side, planet).length < count) { return `It recycles ${count} ${PLANETS[planet].name} energy card${count > 1 ? "s" : ""}: you don't have enough`; }
  }
  return card.cost <= side.energy ? null : `Not enough energy: it costs ${card.cost}`;
}

/** Pays for a card: its energy, then its Power, which puts planets of that color at the bottom of the energy deck. They cost no energy. */
function pay(side: Side, card: Cost) {
  side.energy -= card.cost;
  for (const [planet, count] of recycled(card)) { side.pile = [...side.pile, ...flippedOf(side, planet).slice(-count)]; }
}

/** Why this card can't be played at all right now, whatever it's aimed at. */
export function whyNotCard(match: Match, seat: number, id: string): string | null {
  const card = CARDS[id];
  if (match.showdown && !card.showdown) { return "Only Showdown Tricks and Equipment can be played now"; }
  if (id === "mosshara-deny" && !(match.cast & (1 << other(seat)))) { return "Your opponent hasn't played a Showdown Trick this turn"; }
  const price = priceOf(match, seat, card);
  if (id === "cindra-tank" && match.sides[seat].energy === price.cost) { return "Keep some energy: that's what deals the damage"; }
  return whyNotPay(match.sides[seat], price);
}

/** The Action printed on a card, or null. */
export const actionOf = (card: string): { id: string; action: CardAction } | null =>
  card && CARDS[card]?.action ? { id: card, action: CARDS[card].action } : null;
const hasAction = (match: Match, m: Monster) => actionOf(m.card) !== null || gearsOn(match, m).some((g) => actionOf(g.card) !== null);

/** Why a monster's own Action can't be used at all right now, whatever it's aimed at. */
export function whyNotUse(match: Match, seat: number, m: Monster): string | null {
  const found = actionOf(m.card);
  if (!found) { return "It has no Action"; }
  const { action } = found;
  if (match.showdown && !action.showdown) { return "Only Showdown Actions can be used now"; }
  if (m.acts >= (action.times ?? 1)) { return "Already used this turn"; }
  const poor = whyNotPay(match.sides[seat], action);
  if (poor) { return poor; }
  if (action.exhaust && movesLeft(match, m) === 0) { return "It has to be able to move, to be exhausted"; }
  if (action.sacrifice === "other" && allOf(match, seat).length < 2) { return "You have no other monster to sacrifice"; }
  return null;
}

/** Why a Gear's Action (attached or in dock) can't be used right now, whatever it's aimed at. */
export function whyNotUseGear(match: Match, seat: number, g: Gear): string | null {
  const card = CARDS[g.card];
  const found = actionOf(g.card);
  if (!found) { return "It has no Action"; }
  if (isEquipment(card) && g.on === DOCK) { return "Attach it to a monster first"; }
  if (gearOwner(match, g) !== seat) { return "That isn't your Gear"; }
  const { action } = found;
  if (match.showdown && !action.showdown) { return "Only Showdown Actions can be used now"; }
  if (g.acts >= (action.times ?? 1)) { return "Already used this turn"; }
  const poor = whyNotPay(match.sides[seat], action);
  if (poor) { return poor; }
  const wearer = g.on !== DOCK ? match.monsters.find((m) => m.id === g.on) : undefined;
  if (action.exhaust && (!wearer || movesLeft(match, wearer) === 0)) { return "It has to be able to move, to be exhausted"; }
  if (action.sacrifice === "other" && allOf(match, seat).length < 2) { return "You have no other monster to sacrifice"; }
  return null;
}

/** Why an unattached Equipment in your dock can't be equipped right now, regardless of target. */
export function whyNotEquip(match: Match, seat: number, g: Gear): string | null {
  if (g.owner !== seat) { return "That isn't your Gear"; }
  if (g.on !== DOCK) { return "It's already attached to a monster"; }
  const { equip } = CARDS[g.card];
  if (!equip) { return "This Gear can't attach to a monster"; }
  if (match.showdown) { return "Can't equip during a showdown"; }
  const poor = whyNotPay(match.sides[seat], equip);
  if (poor) { return poor; }
  if (allOf(match, seat).length === 0) { return "You have no monsters to equip"; }
  return null;
}

/** Stealth: whether a monster is out of reach for what `seat` targets, by hand or not. Only enemies hide, and only in their dock. */
export const hidden = (match: Match, m: Monster, seat: number) => m.owner !== seat && m.zone === DOCK && abilityOf(match, m, "stealth") > 0;

/** Marcus Hale: who stands before this monster on its moon, so that `seat`'s Tricks and Actions can't pick it. */
const guardOf = (match: Match, target: Monster, seat: number) => target.owner === seat || target.zone === DOCK || target.card === "vitrix-marcus" ? undefined
  : at(match, target.zone, target.owner).find(({ card }) => card === "vitrix-marcus");

/** Why a card or an Action can't be aimed at this monster, or null when it can. `self` is who uses the Action. */
function whyNotAim(match: Match, seat: number, aim: Aim, target: Monster | undefined, self?: Monster): string | null {
  if (aim === "table" || aim === "moon") { return null; }
  const mine = aim === "ally" || aim === "other";
  if (!target || (target.owner === seat) !== mine) { return mine ? "Pick one of your monsters" : "Pick an enemy monster"; }
  if (aim === "enemyOnMoon" && target.zone === DOCK) { return "Pick an enemy on a moon"; }
  if (hidden(match, target, seat)) { return "Stealth: it can only be targeted on a moon"; }
  if (aim === "other" && target === self) { return "Pick another of your monsters"; }
  const guard = guardOf(match, target, seat);
  return guard ? `${CARDS[guard.card].name} stands in the way: pick him` : null;
}

/** Every way to use a monster's own Action right now. */
export function usesOf(match: Match, seat: number, m: Monster): Extract<Action, { type: "activate" }>[] {
  const found = actionOf(m.card);
  if (!found || m.owner !== seat || whyNotUse(match, seat, m)) { return []; }
  const use = { type: "activate" as const, monster: m.id };
  return (found.action.aim === "table" ? [use] : match.monsters.map(({ id }) => ({ ...use, target: id }))).filter((action) => whyNot(match, seat, action) === null);
}

/** Every way to use a Gear's Action right now (attached to a monster or standing in the dock). */
export function gearUsesOf(match: Match, seat: number, g: Gear): Extract<Action, { type: "activate" }>[] {
  const found = actionOf(g.card);
  if (!found || whyNotUseGear(match, seat, g)) { return []; }
  const use = { type: "activate" as const, gear: g.id };
  return (found.action.aim === "table" ? [use] : match.monsters.map(({ id }) => ({ ...use, target: id }))).filter((action) => whyNot(match, seat, action) === null);
}

/** Every way to equip an unattached Equipment in the dock right now. */
export function equipUsesOf(match: Match, seat: number, g: Gear): Extract<Action, { type: "equip" }>[] {
  if (whyNotEquip(match, seat, g)) { return []; }
  return allOf(match, seat).map((m) => ({ type: "equip" as const, gear: g.id, monster: m.id })).filter((action) => whyNot(match, seat, action) === null);
}

/** Every way to play a card from the hand right now. */
export function playsOf(match: Match, seat: number, { id, card }: HandCard): Extract<Action, { type: "play" }>[] {
  const play = { type: "play" as const, card: id }, spec = CARDS[card];
  const all: Extract<Action, { type: "play" }>[] = isEquipment(spec) ? [play, ...match.monsters.map((m) => ({ ...play, monster: m.id }))]
    : spec.aim === "table" ? [play]
    : spec.aim === "moon" ? match.moons.map((_, moon) => ({ ...play, moon }))
    : match.monsters.map((m) => ({ ...play, monster: m.id }));
  return all.filter((action) => whyNot(match, seat, action) === null);
}

/** Why this action isn't allowed, in words for the player, or null when it is. */
export function whyNot(match: Match, seat: number, action: Action, crew?: number): string | null {
  if (match.winner !== -1) { return "The match is over"; }
  const { showdown } = match;
  if (showdown?.done) { return "The clash is starting"; }
  const [bet] = match.bets;
  if (activeSeat(match) !== seat) { return bet ? "Wait for them to Gamble" : showdown ? "Wait for them to respond or pass" : "Wait for your turn"; }
  if (bet) { return whyNotBet(match, bet, action, crew); }
  if (action.type === "bet") { return "There's no Gamble"; }
  if (seat === 0 && match.partner && crew !== undefined) {
    if (!showdown && crew !== match.lead) { return "Wait for your turn"; }
    if (showdown && (showdown.passed & (1 << crew))) { return "You already passed"; }
    if (showdown && action.type === "move" && crew !== match.lead) { return "Only the attacker can add monsters"; }
  }
  if (action.type === "pass") { return showdown ? null : "There's no showdown to pass in"; }

  return asCrew(match, seat, crew, () => {
    const side = match.sides[seat];
    if (action.type === "pick") {
      return side.looking.some((c) => c.id === action.card) ? null : "That isn't one of the cards";
    }
    if (side.looking.length > 0) { return "Pick a card to keep first"; }

    if (action.type === "move") {
      const m = match.monsters.find((m) => m.id === action.monster);
      if (!m || m.owner !== seat) { return "That isn't your monster"; }
      if (action.to !== DOCK && !match.moons[action.to]) { return "Drop it on a moon"; }
      if (showdown && seat !== match.turn) { return "Defenders can't move in a showdown"; }
      if (showdown && !showdown.opening) { return "It's too late to join this showdown"; }
      if (showdown && action.to !== showdown.moon) { return "Finish the showdown first"; }
      if (m.pinned) { return "Pinned: it can't move this turn"; }
      if (m.tired) { return "It's resting. It can move next turn"; }
      if (movesLeft(match, m) === 0) { return "It already moved this turn"; }
      if (m.zone === action.to) { return "It's already there"; }
      if (m.zone !== DOCK && action.to !== DOCK && !abilityOf(match, m, "warp")) { return "Monsters go back to the dock before changing moons"; }
      if (action.to !== DOCK && at(match, action.to, seat).length >= MOON_SLOTS) { return "That moon is full"; }
      return null;
    }

    if (action.type === "equip") {
      const g = findGear(match, action.gear);
      if (!g) { return "That Gear isn't on the table"; }
      const reason = whyNotEquip(match, seat, g);
      if (reason) { return reason; }
      const target = match.monsters.find((m) => m.id === action.monster);
      return whyNotAim(match, seat, "ally", target);
    }

    if (action.type === "activate") {
      const target = match.monsters.find((m) => m.id === action.target);
      if (action.gear !== undefined) {
        const g = findGear(match, action.gear);
        if (!g) { return "That Gear isn't on the table"; }
        const reason = whyNotUseGear(match, seat, g);
        if (reason) { return reason; }
        const wearer = g.on !== DOCK ? match.monsters.find((m) => m.id === g.on) : undefined;
        const { id, action: { aim } } = actionOf(g.card);
        return whyNotAim(match, seat, aim, target, wearer) ?? ACTION_NEEDS[baseOf(id)]?.(match, seat, wearer, target) ?? null;
      }
      const m = match.monsters.find((m) => m.id === action.monster);
      if (!m || m.owner !== seat) { return "That isn't your monster"; }
      const reason = whyNotUse(match, seat, m);
      if (reason) { return reason; }
      const { id, action: { aim } } = actionOf(m.card);
      return whyNotAim(match, seat, aim, target, m) ?? ACTION_NEEDS[baseOf(id)]?.(match, seat, m, target) ?? null;
    }

    const held = side.hand.find((c) => c.id === action.card);
    const card = held && CARDS[held.card];
    if (!card) { return "That card isn't in your hand"; }
    const blocked = whyNotCard(match, seat, card.id);
    if (blocked) { return blocked; }

    if (card.aim === "moon") {
      if (!match.moons[action.moon]) { return "Drop it on a moon"; }
      const target = card.friendly ? seat : other(seat);
      if (at(match, action.moon, target).length === 0) {
        return target === seat ? "You have no monsters there" : "There are no enemies there";
      }
      return NEEDS[card.id]?.(match, seat, null, action.moon) ?? null;
    } else if (card.aim !== "table") {
      // Equipment can be dropped onto an ally to attach immediately, OR played unattached into the dock.
      if (isEquipment(card) && action.monster === undefined) { return NEEDS[card.id]?.(match, seat, null) ?? null; }
      const m = match.monsters.find((m) => m.id === action.monster);
      const reason = whyNotAim(match, seat, card.aim, m);
      if (reason) { return reason; }
      return NEEDS[card.id]?.(match, seat, m) ?? null;
    }
    return NEEDS[card.id]?.(match, seat, null) ?? null;
  });
}

const someOnMoons = (match: Match) => match.monsters.some((m) => m.zone !== DOCK) ? null : "There are no monsters on the moons";
const unflipped = (match: Match, seat: number) => match.sides[seat].pile.length === 0 ? "All your energy cards are on the table" : null;

const deckLeft = (match: Match, seat: number) => match.sides[seat].deck.length > 0 ? null : "Your deck is empty";
const someFoe = (match: Match, seat: number) => foes(match, seat).length > 0 ? null : allOf(match, other(seat)).length > 0 ? "All enemies are hidden by Stealth" : "There are no enemies";
const inShowdown = (match: Match) => match.showdown ? null : "It only works in a showdown";
/** For Tricks aimed at someone in the showdown. */
const fighting = (match: Match, target: Monster) => inShowdown(match) ?? (target.zone === match.showdown.moon ? null : "Pick one in this showdown");
/** True when a chain item is a card that was played, rather than a monster or Gear Action. */
const isCardOnChain = (item: ChainItem | undefined) => !!item && item.source === -1 && (item.gear ?? -1) === -1;
/** The same for Tricks only: what stops or turns those can't do anything about Equipment. */
const isTrickOnChain = (item: ChainItem | undefined) => isCardOnChain(item) && CARDS[item.card].type === "trick";
/** The enemy Trick or Action on top of the chain, if there is one to answer. */
const answered = (match: Match, seat: number) => {
  const top = match.showdown?.chain.at(-1);
  return top?.seat === other(seat) && (isTrickOnChain(top) || !isCardOnChain(top)) ? top : undefined;
};

/** What else a Trick needs besides its aim: why it can't be played, or null. Checked again as it leaves the chain. */
const NEEDS: Record<string, (match: Match, seat: number, target: Monster, moon?: number) => string | null> = {
  "nocthra-t2": (_match, _seat, target) => target.pinned ? "It's already pinned" : null,
  "mosshara-t3": unflipped,
  "cafe-lotus": unflipped,
  "cafe-t1": (match, seat) => match.sides[seat].deck.length === 0 ? "Your deck is empty" : null,
  "vitrix-star": someOnMoons,
  "vitrix-swap": someOnMoons,
  "vitrix-zero": (match, seat) => at(match, DOCK, other(seat)).some((m) => !m.pinned) ? null : "There's nobody to pin in their dock",
  "cindra-rain": (match, seat) => match.monsters.some((m) => m.owner !== seat) ? null : "There are no enemies",
  "cindra-bite": (_match, _seat, target) => target.damage > 0 ? null : "It isn't damaged",
  "mosshara-party": (match, seat) => match.monsters.some((m) => m.owner === seat) ? null : "You have no monsters",
  "mosshara-path": (match, seat) => match.monsters.some((m) => m.owner === seat && m.zone !== DOCK) ? null : "You have no monsters on a moon",
  "vitrix-check": (match) => match.showdown ? null : "It only works in a showdown",
  "vitrix-null": (match, seat) => {
    const top = match.showdown?.chain.at(-1);
    return top?.seat === other(seat) && isTrickOnChain(top) ? null : "It has to answer an enemy Trick";
  },
  "vitrix-prints": (match, seat) => allOf(match, seat).some((m) => hasAction(match, m)) ? null : "None of your monsters has an Action",
  "mosshara-feast": (match, seat) => allOf(match, seat).some((m) => hasAction(match, m)) ? null : "None of your monsters has an Action",
  "nocthra-seance": (match, seat) => match.sides[seat].lost ? null : "You haven't lost a monster yet",
  "nocthra-eclipse": (match, seat) => allOf(match, other(seat)).length > 1 ? null : "They need more than one monster",
  "nocthra-echo": (match, seat) => match.sides[seat].lost ? null : "You haven't lost a monster yet",
  "cindra-fan": (match, seat, target) => fighting(match, target) ?? (match.turn === seat ? null : "You aren't attacking"),
  "cindra-spit": inShowdown,
  "cindra-grease": (match, seat, target) => fighting(match, target) ?? (match.turn === seat ? "They aren't attacking" : null),
  "cindra-finale": someFoe,
  "vitrix-plane": (match, seat, target) => crossing(match, seat, target),
  "vitrix-freeze": (match, _seat, target) => fighting(match, target) ?? (target.dazed ? "It's dazed already" : null),
  "vitrix-order": (match, seat) => {
    const top = answered(match, seat);
    if (!top) { return "It has to answer an enemy Trick or Action"; }
    return (isTrickOnChain(top) ? CARDS[top.card] : CARDS[top.card].action).cost <= CHEAP_ORDER ? null : `That costs more than ${CHEAP_ORDER} energy`;
  },
  "vitrix-note": deckLeft,
  "vitrix-whiteout": inShowdown,
  "vitrix-sender": (match, seat, target) => {
    const top = answered(match, seat), aim = isTrickOnChain(top) && CARDS[top.card].aim;
    if ((aim !== "enemy" && aim !== "enemyOnMoon") || match.monsters.find((m) => m.id === top.monster)?.owner !== seat) { return "It has to answer a Trick aimed at one of your monsters"; }
    return aim === "enemyOnMoon" && target.zone === DOCK ? "Pick an enemy on a moon" : NEEDS[top.card]?.(match, top.seat, target) ? "That Trick can't be turned onto it" : null;
  },
  "mosshara-popup": (match, seat, _target, moon) => at(match, moon, seat).length < MOON_SLOTS ? null : "That moon is full",
  "mosshara-behind": (_match, _seat, target) => target.zone === DOCK ? "Pick one on a moon" : null,
  "mosshara-potluck": (match, seat) => allOf(match, seat).length < 2 ? "You need 2 monsters" : deckLeft(match, seat),
  "nocthra-leftovers": (match, seat) => whyNotAgain(match.sides[seat]),
  "nocthra-goat": inShowdown,
  "nocthra-ticket": (_match, _seat, target) => target.fate === FATES.hand ? "It has a ticket already" : null,
  "nocthra-oil": deckLeft,
  "nocthra-shells": (match, seat, target) => fighting(match, target)
    ?? (at(match, target.zone, other(seat)).some((m) => powerOf(match, m) > powerOf(match, target)) ? null : "No enemy there has more Power"),
  "cafe-cookie": deckLeft,
  "cafe-door": (match, seat, target) => {
    if (!match.showdown) { return "It only works in a showdown"; }
    const { moon } = match.showdown;
    if (target.zone === moon) { return null; }
    return target.zone !== DOCK ? "Pick one in your dock or in this showdown" : target.pinned ? "It's pinned" : at(match, moon, seat).length >= MOON_SLOTS ? "That moon is full" : null;
  },
  "cindra-shuriken": (match, seat, target) => at(match, target.zone, seat).length > 0 ? null : "You have no monsters there",
  "cindra-duel": (match, seat) => allOf(match, seat).length > 0 ? null : "You have no monsters",
  "vitrix-vanish": (_match, _seat, target) => target ? null : "Pick one of your monsters",
  "vitrix-torii": (match, seat, _target, moon) => !at(match, moon, seat).some((m) => !m.pinned) ? "None of them can move"
    : at(match, across(match, moon, seat), seat).length >= MOON_SLOTS ? "The other moon is full" : null,
  "vitrix-cranes": (match, seat) => match.monsters.some((m) => m.owner === seat && m.zone !== DOCK) ? null : "You have no monsters on a moon",
  "mosshara-tea": (match, seat) => allOf(match, seat).length > 0 ? null : "You have no monsters",
  "mosshara-doubles": (match, seat, target) => CARDS[target.card].cost > DOUBLED ? `It costs more than ${DOUBLED} energy`
    : at(match, DOCK, seat).length < DOCK_CROWD ? null : "Your dock is full",
  "nocthra-honor": (match, seat) => match.sides[seat].lost ? null : "You haven't lost a monster yet",
  "nocthra-parade": (match, seat) => at(match, DOCK, seat).length < DOCK_CROWD ? null : "Your dock is full",
  "nocthra-bow": (match, seat, target) => someFoe(match, seat) ?? (outmatched(match, seat, powerOf(match, target)) ? null : "All enemies have more Power"),
  "nocthra-invite": (match, _seat, target) => powerOf(match, target) - target.damage <= INVITED ? null : `It has more than ${INVITED} Power`,

  "cindra-draw": (match, seat) => inShowdown(match) ?? (at(match, match.showdown.moon, other(seat)).length > 0 ? null : "There are no enemies in it"),
  "vitrix-warning": (match, _seat, target) => powerOf(match, target) - target.damage <= WARNED ? null : `It has more than ${WARNED} Power`,
  "vitrix-duststorm": (match, seat, target) => fighting(match, target) ?? (backup(match, seat) ? null : "Nobody in your dock can take its place"),
  "mosshara-sunset": (_match, _seat, target) => target.zone === DOCK ? "Pick one on a moon" : null,
  "mosshara-noon": someFoe,
  "nocthra-brawl": (match, seat) => inShowdown(match) ?? (at(match, match.showdown.moon, other(seat)).length > 0 ? null : "There are no enemies in it"),
  "vitrix-meditation": deckLeft,
  "vitrix-withdrawal": (_match, _seat, target) => target.zone === DOCK ? "Pick one on a moon" : null,
  "mosshara-harvest": (match, seat) => occupied(match, seat) ? unflipped(match, seat) : "You have no monsters on a moon",
  "nocthra-fallen": (match, seat) => match.sides[seat].lost ? null : "You have no lost monster",
  "nocthra-awakening": (match, seat) => occupied(match, other(seat)) ? null : "There are no enemies on the moons",
  "nocthra-deadman": (match, seat) => deckLeft(match, seat) ?? someFoe(match, seat),
};
/** Who takes someone's place in Duststorm Ambush. Pinned monsters can't. */
const backup = (match: Match, seat: number): Monster | undefined => byPower(match, at(match, DOCK, seat).filter((m) => !m.pinned))[0];
/** Who falls to Final Bow: the strongest enemy with this much Power or less. */
const outmatched = (match: Match, seat: number, power: number): Monster | undefined => byPower(match, foes(match, seat).filter((m) => powerOf(match, m) <= power))[0];
type Need = (match: Match, seat: number, self: Monster, target: Monster) => string | null;
/** Why this monster can't go straight from its moon to the other one. */
const crossing = (match: Match, seat: number, target: Monster) => target.zone === DOCK ? "Pick one on a moon" : target.pinned ? "It's pinned"
  : at(match, across(match, target.zone, seat), seat).length >= MOON_SLOTS ? "The other moon is full" : null;
const enemiesThere: Need = (match, seat, self) => self.zone !== DOCK && at(match, self.zone, other(seat)).length > 0 ? null : "There are no enemies with it on a moon";
const somethingToDraw: Need = (match, seat) => match.sides[seat].deck.length > 0 ? null : "Your deck is empty";
const unshielded: Need = (_match, _seat, self, target) => (target ?? self).shielded ? "It already has a Shield" : null;
const unmarked: Need = (_match, _seat, _self, target) => target.bounty < MOST_BOUNTY ? null : `A Bounty can't be more than ${MOST_BOUNTY}`;
/** The same for Actions: why not, or null. Checked again as they leave the chain. */
const ACTION_NEEDS: Record<string, Need> = {
  "cindra-excavator": (match, seat) => occupied(match, other(seat)) ? null : "There are no enemies on the moons",
  "cindra-goat": (match, _seat, self) => self.pinned ? "It's pinned" : movesLeft(match, self) > 0 ? "It can move already" : null,
  "cindra-grinder": enemiesThere,
  "cindra-skillet": (_match, _seat, self, target) => target.zone === self.zone ? null : "Pick an enemy on its moon",
  "vitrix-weaver": (match, seat, _self, target) => crossing(match, seat, target),
  "vitrix-caelion": (match, seat) => match.sides[seat].echo ? "Your next Trick already happens twice" : null,
  "nocthra-elyssara": (match, seat) => match.sides[seat].lost ? null : "You have no lost monster",
  "cafe-caravan": (_match, _seat, self) => self.zone === DOCK ? "It has to be on a moon" : null,
  "vitrix-penguin": (match, seat, _self, target) => crossing(match, seat, target),
  "vitrix-walrus": unshielded,
  "vitrix-umbrella": unshielded,
  "vitrix-dolphin": somethingToDraw,
  "vitrix-astrolabe": somethingToDraw,
  "vitrix-puffin": (match, _seat, _self, target) => powerOf(match, target) - target.damage <= PUFFED ? null : `It has more than ${PUFFED} Power`,
  "vitrix-skates": (_match, _seat, self) => self.zone === DOCK ? "It's in your dock already" : null,
  "vitrix-hermit": (_match, _seat, self, target) => target.zone === self.zone ? null : "Pick an enemy on its moon",
  "vitrix-octopus": (match, seat, self) => allOf(match, seat).some((m) => m !== self && !m.pinned && movesLeft(match, m) === 0) ? null : "All your others can move already",
  "vitrix-narwhal": (match, seat) => answered(match, seat) ? null : "It has to answer an enemy Trick or Action",
  "mosshara-rabbit": (match, seat) => at(match, DOCK, seat).length < DOCK_CROWD ? null : "Your dock is full",
  "mosshara-goose": (match, seat, self) => self.zone !== DOCK && at(match, self.zone, seat).length > 1 ? null : "None of your others is with it on a moon",
  "mosshara-hive": (match, seat, self) => self.zone === DOCK ? "It has to be on a moon" : at(match, self.zone, seat).length < MOON_SLOTS ? null : "That moon is full",
  "mosshara-yak": (match, seat) => allOf(match, seat).length > 1 ? null : "You have no other monsters",
  "mosshara-sloth": (match, seat) => at(match, DOCK, seat).length < DOCK_CROWD ? null : "Your dock is full",
  "mosshara-acorn": (_match, _seat, self) => self.bonus > 0 ? null : "It has no Boosts yet",
  "nocthra-rat": somethingToDraw,
  "nocthra-gopher": (match, seat) => match.sides[seat].lost ? null : "You haven't lost a monster yet",
  "nocthra-lantern": enemiesThere,
  "nocthra-sheep": (_match, _seat, _self, target) => target.pinned ? "It's already pinned" : null,
  "nocthra-magpie": (match, seat) => allOf(match, seat).length > 1 ? null : "You have no other monsters",
  "nocthra-mask": enemiesThere,
  "cafe-mug": somethingToDraw,
  "cafe-turret": (_match, _seat, self, target) => target.zone === self.zone ? null : "Pick an enemy on its moon",
  "cafe-golem": unshielded,
  "cindra-wand": (_match, _seat, self) => self.surge > 0 ? null : "It has no Surge yet",
  "cindra-popcorn": (match, seat) => match.sides[seat].tricks > 0 ? null : "You haven't played a Trick this turn",
  "vitrix-glass": (_match, _seat, self, target) => target.zone !== self.zone ? "Pick an enemy on its moon" : target.dazed ? "It's dazed already" : null,
  "vitrix-crane": (_match, _seat, self) => self.zone === DOCK ? "It's in your dock already" : null,
  "nocthra-hat": (match, seat) => unflipped(match, seat),
  "nocthra-worm": (match, seat) => whyNotAgain(match.sides[seat]),
  "nocthra-shogun": enemiesThere,
  "cafe-herder": (match, seat) => allOf(match, seat).some((m) => isMofu(m.card)) ? null : "You have no Mofus",

  "cindra-mustang": (match, _seat, _self, target) => target.pinned ? "It's pinned" : movesLeft(match, target) > 0 ? "It can move already" : null,
  "cindra-sixshooter": enemiesThere,
  "vitrix-leon": (match, seat, self) => inShowdown(match) ?? joining(match, seat, self, match.showdown.moon),
  "vitrix-lasso": (match, seat, _self, target) => inShowdown(match) ?? (target.zone !== DOCK ? "Pick one in their dock"
    : at(match, match.showdown.moon, other(seat)).length >= MOON_SLOTS ? "Their side of that moon is full" : null),
  "vitrix-nyxara": (match, seat, self, target) => self.zone === DOCK ? "It has to be on a moon" : joining(match, seat, target, self.zone),
  "mosshara-ivy": (_match, _seat, _self, target) => CARDS[target.card].cost > SEEDLING ? `It costs more than ${SEEDLING} energy` : null,
  "mosshara-cross": unmarked,
  "nocthra-vincent": unmarked,
  "nocthra-velvet": (match, seat) => deckLeft(match, seat) && someFoe(match, seat),
};
/** Why this monster can't go straight from its owner's dock to a moon, without moving. */
const joining = (match: Match, seat: number, m: Monster, moon: number) => m.zone !== DOCK ? "It isn't in your dock" : m.pinned ? "It's pinned"
  : at(match, moon, seat).length >= MOON_SLOTS ? "That moon is full" : null;
/** The most energy a Trick or an Action may cost to be stopped by Wrong Order. */
const CHEAP_ORDER = 3;
/** What Empty the Tank can use at most. */
const TANK = 5;
/** How often Grand Finale strikes at most. */
const FINALE = 5;
/** The most energy a monster may cost to be copied by Seedling Doubles. */
const DOUBLED = 3;
/** The most Boosts Honor the Fallen gives. */
const HONORED = 4;
/** What Jax Hellborn can use at most as he attacks, and Seraphine Six at the end of a turn, `PINNING` for each enemy. */
const UNLOADED = 4, WINGS = 6, PINNING = 2;
/** The most Power Ruby Riot gets from Gears. */
const RIOT = 3;
/** The most Power a monster can have to be sent home by Warning Shot. */
const WARNED = 4;
/** The most energy a monster may cost to be boosted by Ivy Thorn, and to be copied by Jade Wilder. */
const SEEDLING = 3, TAMED = 5;
/** The most Power a monster can have to be destroyed by Raven Lux. */
const WEAK_SPOT = 4;
/** The most Weaken of Saloon Brawl. */
const BRAWL = 4;
/** Bounties on a monster add up to this. */
const MOST_BOUNTY = 9;
/** What a monster's `fate` can be: Safety Net takes it to its dock instead of being destroyed, Return Ticket to its owner's hand afterwards. */
const FATES = { none: 0, dock: 1, hand: 2 };
/** The most Power a monster can have to be sent home by Propeller Puffin. */
const PUFFED = 3;
/** The most Power a monster can have to be taken by Moonlit Invitation. */
const INVITED = 4;
/** Doubling again and again has to end somewhere: the state sends Boosts in one byte. */
const MOST_BOOSTS = 99;
/** No more new monsters are put into a dock this full. */
const DOCK_CROWD = 8;

/** Returns false when there was nothing to do, so players aren't told about it. */
/** What an effect can change about a monster. */
const traits = (match: Match, m: Monster) => ({
  m, zone: m.zone, owner: m.owner, damage: m.damage, bonus: m.bonus, more: m.surge + m.grown + m.quick + (m.zone !== DOCK && match.moons[m.zone].shadow & (1 << m.owner) ? 2 : 0), armor: m.armor, shielded: m.shielded,
  dazed: m.dazed, pinned: m.pinned, tired: m.tired, used: m.used, acts: m.acts, bounty: m.bounty, fate: m.fate,
});
function touchesOf(match: Match, was: ReturnType<typeof traits>, alive: boolean): Touch["what"][] {
  const is = traits(match, was.m), power = is.bonus + is.more - was.bonus - was.more, hurt = is.damage > was.damage, all: Touch["what"][] = [];
  if (!alive || ((hurt || power < 0) && !standing(match, was.m))) { return ["destroyed"]; }
  const moved = is.owner !== was.owner || is.zone !== was.zone;
  if (moved) { all.push("moved"); }
  if (hurt) { all.push("hurt"); } else if (is.armor < was.armor || (was.shielded && !is.shielded)) { all.push("blocked"); }
  if (power < 0) { all.push("weaker"); }
  if (is.bounty > was.bounty) { all.push("marked"); }
  if (is.dazed && !was.dazed) { all.push("dazed"); }
  if ((is.pinned && !was.pinned) || (is.tired && !was.tired && !moved)) { all.push("held"); }
  if (power > 0) { all.push("stronger"); }
  if (is.armor > was.armor || (is.shielded && !was.shielded) || is.fate > was.fate) { all.push("guarded"); }
  if (is.damage < was.damage) { all.push("healed"); }
  if ((!is.tired && was.tired) || is.used < was.used || (!is.pinned && was.pinned) || is.acts < was.acts) { all.push("ready"); }
  return all;
}
const purses = (match: Match) => [...match.sides, ...(match.partner ? [match.partner] : [])].map((side) => ({ side, cards: side.hand.length, energy: side.energy, look: side.looking.length }));
/** Runs an effect and finds out whom it was about. What others set off by it is left to their own events. Bots that only try something don't need it. */
function touchedBy<T>(match: Match, events: GameEvent[], run: () => T): { done: T } & Done {
  if (match.trial) { return { done: run() }; }
  const before = match.monsters.map((m) => traits(match, m)), had = purses(match), from = events.length, done = run();
  const inner = events.slice(from), told = inner.flatMap((e) => ("gains" in e && e.gains) || []);
  const others = new Set(inner.flatMap((e) => (("touched" in e && e.touched) || []).map(({ id, what }) => `${id} ${what}`)));
  for (const e of inner) { if (e.type === "damage" || e.type === "block") { e.effect = true; } }
  const touched = [
    ...before.flatMap((was) => touchesOf(match, was, match.monsters.includes(was.m)).map((what) => ({ id: was.m.id, what }))),
    ...match.monsters.filter((m) => !before.some((was) => was.m === m)).map((m) => ({ id: m.id, what: "new" as const })),
  ].filter(({ id, what }) => !others.has(`${id} ${what}`));
  const gains = purses(match).flatMap((now, i) => GAINS.flatMap((what) => {
    const seat = i === 1 ? 1 : 0, amount = now[what] - had[i][what] - told.reduce((sum, gain) => sum + (gain.seat === seat && gain.what === what ? gain.amount : 0), 0);
    return amount > 0 ? [{ seat, what, amount }] : [];
  }));
  return { done, ...(touched.length > 0 ? { touched } : {}), ...(gains.length > 0 ? { gains } : {}) };
}
/** Runs the effect of an event that's already told, and writes down whom it touched and what it gave. */
function credit(match: Match, event: Done, events: GameEvent[], run: () => void) {
  const { touched, gains } = touchedBy(match, events, run);
  if (touched) { event.touched = [...event.touched ?? [], ...touched]; }
  if (gains) { event.gains = [...event.gains ?? [], ...gains]; }
}

type MonsterEffect = (match: Match, self: Monster, events: GameEvent[]) => boolean;

// What the keywords in card texts do
const boost = (m: Monster, amount: number) => { m.bonus = Math.min(MOST_BOOSTS, m.bonus + amount); };
const pin = (m: Monster) => { m.pinned = true; };
const ready = (m: Monster) => { m.tired = false; m.used = 0; };
const surge = (m: Monster, amount: number) => { m.surge += amount; };
const weaken = (m: Monster, amount: number) => { m.bonus -= amount; m.weakened = true; };
const armor = (m: Monster, amount: number) => { m.armor = Math.min(MOST_BOOSTS, m.armor + amount); };
const daze = (m: Monster) => { m.dazed = true; };
const mark = (m: Monster, amount: number) => { m.bounty = Math.min(MOST_BOUNTY, m.bounty + amount); };
/** Encore: another Trick was played this turn besides the one that asks. */
const encore = (match: Match, seat: number) => match.sides[seat].tricks > 1;
const actAgain = (match: Match, m: Monster) => {
  m.acts = 0;
  for (const g of gearsOn(match, m)) { g.acts = 0; }
};

const byPower = (match: Match, monsters: Monster[]) => [...monsters].sort((a, b) => powerOf(match, b) - powerOf(match, a) || a.order - b.order);
const allOf = (match: Match, seat: number) => match.monsters.filter((m) => m.owner === seat);
/** The enemies an effect of `seat` can pick one from, "the strongest enemy" for example. What does something to all enemies uses `allOf`. */
const foes = (match: Match, seat: number) => match.monsters.filter((m) => m.owner !== seat && !hidden(match, m, seat));

/** Whether a monster still has Power left. Those without are gone after the next `cleanup`. */
const standing = (match: Match, m: Monster) => m.damage < powerOf(match, m);
/** The strongest enemy that isn't as good as destroyed. */
const toughest = (match: Match, seat: number): Monster | undefined => byPower(match, foes(match, seat).filter((m) => standing(match, m)))[0];
/** The strongest enemy on this monster's moon. */
const facing = (match: Match, self: Monster): Monster | undefined => self.zone === DOCK ? undefined : byPower(match, at(match, self.zone, other(self.owner)))[0];

/** A new monster in its owner's dock. Only its abilities work at once: On Play is for cards played from the hand. */
function summon(match: Match, owner: number, card: string, events: GameEvent[], look = ""): Monster {
  const id = match.nextId++;
  const monster: Monster = {
    id, owner, card, zone: DOCK, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: FATES.none,
    damage: 0, tired: true, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look,
  };
  match.monsters.push(monster);
  fireAbilities(match, "played", monster, events);
  return monster;
}

/** Puts a new monster on the table, a Thornling if nothing else, where there's room. */
function sprout(match: Match, owner: number, events: GameEvent[], card = "mosshara-m1", zone = DOCK): boolean {
  if (at(match, zone, owner).length >= (zone === DOCK ? DOCK_CROWD : MOON_SLOTS)) { return false; }
  summon(match, owner, card, events).zone = zone;
  return true;
}

/** The 2 Mofus that come when they're called: one for each color of the energy deck. `side.planets` can have a planet the deck doesn't play. */
function flock(match: Match, seat: number): string[] {
  const colors = [...new Set(match.sides[seat].energies.map((id) => CARDS[id].planet))];
  return [colors[0], colors[1] ?? colors[0]].map((planet) => `${planet}-mofu`);
}

function look(match: Match, seat: number, count: number): boolean {
  const side = match.sides[seat], { deck, looking } = side;
  for (const all = looking.length + count; looking.length < all && deck.length > 0;) { looking.push(offDeck(match, side, deck.pop())); }
  return looking.length > 0;
}

function take(match: Match, target: Monster, seat: number) {
  target.owner = seat;
  target.tired = true;
  target.fate = FATES.none;
  target.bounty = 0; // it was on its head for the other player
  sendTo(match, target, DOCK);
}

/** How many moons a side occupies, including showdowns. Holding them isn't required. */
const occupied = (match: Match, seat: number) => match.moons.filter((_, i) => match.monsters.some((m) => m.zone === i && m.owner === seat)).length;
/** A side's monsters on all moons but this one, which cards call "the other moon". */
const elsewhere = (match: Match, moon: number, seat: number) => match.moons.flatMap((_, i) => (i === moon ? [] : at(match, i, seat)));
/** The moon on the other side of the table. From the dark one in the middle it's the one where this side has more room. */
const across = (match: Match, moon: number, seat: number) => moon !== DARK_MOON ? 1 - moon : at(match, 1, seat).length < at(match, 0, seat).length ? 1 : 0;
const weakestAt = (match: Match, zone: number, seat: number, except?: Monster) =>
  byPower(match, at(match, zone, seat).filter((m) => m !== except && standing(match, m))).at(-1);

/** For monsters that Gamble by themselves: what's sure, then the rest. */
function wager(match: Match, self: Monster, sure: boolean): boolean {
  if (!sure && match.sides[self.owner].deck.length === 0) { return false; }
  gamble(match, self.owner, self.card, self);
  return true;
}

/** What monsters do when their card's trigger fires. */
const MONSTER_EFFECTS: Record<string, MonsterEffect> = {
  // Like whoever is sent into a fight, it comes without On Move and On Attack, and it can still move this turn if it could before
  "vitrix-moonworm": (match, self) => {
    const { moon } = match.showdown;
    if (self.zone === moon || self.pinned || at(match, moon, self.owner).length >= MOON_SLOTS) { return false; }
    sendTo(match, self, moon);
    return true;
  },
  "cindra-m1": (match, self, events) => {
    const [target] = byPower(match, foes(match, self.owner));
    if (!target) { return false; }
    hit(target, 1, events);
    return true;
  },
  "vitrix-m1": (_match, self) => {
    if (!self.tired && self.used === 0) { return false; }
    ready(self);
    return true;
  },
  "mosshara-m1": (match, self) => {
    const target = byPower(match, allOf(match, self.owner)).at(-1);
    if (!target) { return false; }
    boost(target, 1);
    return true;
  },
  "nocthra-m1": (match, self) => {
    const [target] = byPower(match, foes(match, self.owner).filter((m) => m.zone === DOCK));
    if (!target || target.pinned) { return false; }
    pin(target);
    return true;
  },
  "cafe-m2": (match, self) => {
    const [target] = byPower(match, allOf(match, self.owner).filter((m) => m !== self));
    if (!target) { return false; }
    surge(target, 2);
    return true;
  },
  "cafe-m3": (match, self) => {
    const target = byPower(match, allOf(match, self.owner).filter((m) => m !== self)).at(-1);
    if (!target) { return false; }
    boost(target, 1);
    return true;
  },
  "cafe-m5": (_match, self) => { surge(self, 2); return true; },
  "cafe-m6": (match, self) => {
    const friends = allOf(match, self.owner);
    for (const m of friends) { boost(m, 1); }
    return friends.length > 0;
  },

  "cindra-m4": (match, self, events) => {
    const [first] = at(match, self.zone, other(self.owner));
    if (!first) { return false; }
    hit(first, 2, events);
    return true;
  },
  "vitrix-m4": (match, self) => draw(match, self.owner),
  "mosshara-m4": (_match, self) => { boost(self, 1); return true; },
  "mosshara-m4b": (match, self) => draw(match, self.owner),
  "nocthra-m4": (match, self) => draw(match, self.owner),

  "cindra-match": (_match, self) => { surge(self, 2); return true; },
  "cindra-toad": (match, self, events) => {
    const [target] = self.zone === DOCK ? [] : byPower(match, at(match, self.zone, other(self.owner)));
    if (!target) { return false; }
    hit(target, 2, events);
    return true;
  },
  "cindra-boar": (match, self) => { match.sides[self.owner].energy += 3; return true; },
  "cindra-rooster": (match, self) => { for (const m of allOf(match, self.owner)) { surge(m, 1); } return true; },
  "cindra-bull": (match, self, events) => {
    const [target] = byPower(match, foes(match, self.owner).filter((m) => m.zone === DOCK));
    if (!target) { return false; }
    hit(target, 3, events);
    return true;
  },
  "cindra-phoenix": (match, self) => {
    match.sides[self.owner].hand.push({ id: match.nextId++, card: self.card, look: self.look });
    return true;
  },
  "cindra-rhino": (match, self) => { for (const m of allOf(match, self.owner)) { ready(m); } return true; },

  "vitrix-shrimp": (_match, self) => { boost(self, 1); return true; },
  "vitrix-heron": (match, self) => look(match, self.owner, 2),
  "vitrix-eel": (match, self) => {
    const target = byPower(match, at(match, self.zone, other(self.owner))).at(-1);
    if (!target) { return false; }
    sendTo(match, target, DOCK);
    return true;
  },
  "vitrix-kraken": (match, self) => draw(match, self.owner),
  "vitrix-slime": (match, self) => draw(match, self.owner),

  "mosshara-slug": (match, self) => {
    const [target] = byPower(match, allOf(match, self.owner));
    if (!target) { return false; }
    boost(target, 2);
    return true;
  },
  "mosshara-squirrel": (match, self, events) => {
    if (!sprout(match, self.owner, events)) { return false; }
    boost(match.monsters.at(-1), 1);
    return true;
  },
  "mosshara-newt": (match, self) => {
    const target = byPower(match, allOf(match, self.owner).filter((m) => m !== self)).at(-1);
    if (!target) { return false; }
    boost(target, 1);
    return true;
  },
  "mosshara-ladybug": (match, self) => { match.sides[self.owner].energy += 2; return true; },
  "mosshara-queen": (match, self, events) => sprout(match, self.owner, events),

  "nocthra-moth": (match, self) => {
    const [target] = byPower(match, foes(match, self.owner));
    if (!target) { return false; }
    weaken(target, 2);
    return true;
  },
  "nocthra-cat": (_match, self) => { boost(self, 1); return true; },
  "nocthra-bat": (match, self) => {
    const enemies = at(match, self.zone, other(self.owner));
    for (const m of enemies) { weaken(m, 1); }
    return enemies.length > 0;
  },
  "nocthra-angler": (match, self) => {
    const target = byPower(match, foes(match, self.owner)).at(-1);
    if (!target) { return false; }
    weaken(target, 2);
    return true;
  },
  "nocthra-raccoon": (match, self) => { match.sides[self.owner].energy += 2; return true; },
  "nocthra-ferry": (match, self, events) => {
    const side = match.sides[self.owner];
    if (!side.lost) { return false; }
    summon(match, self.owner, side.lost, events, side.lostLook);
    side.lost = "";
    return true;
  },

  "cindra-ferret": (match, self, events) => {
    const target = byPower(match, at(match, self.zone, other(self.owner))).at(-1);
    if (!target) { return false; }
    hit(target, 2, events);
    return true;
  },
  "cindra-drone": (match, self, events) => {
    const target = byPower(match, foes(match, self.owner)).at(-1);
    if (!target) { return false; }
    hit(target, 2, events);
    return true;
  },
  "cafe-scout": (match, self) => draw(match, self.owner),
  "cafe-wraith": (match, self) => {
    const [target] = byPower(match, at(match, self.zone, other(self.owner)));
    if (!target) { return false; }
    weaken(target, 1);
    return true;
  },
  "cindra-mole": (_match, self) => { surge(self, 2); return true; },
  "cindra-lynx": (_match, self) => { boost(self, 2); return true; },
  "cindra-hyena": (match, self, events) => {
    const target = byPower(match, foes(match, self.owner)).at(-1);
    if (!target) { return false; }
    hit(target, 2, events);
    return true;
  },
  "cindra-newt": (match, self, events) => {
    const enemies = elsewhere(match, self.zone, other(self.owner));
    for (const m of enemies) { hit(m, 3, events); }
    return enemies.length > 0;
  },
  "cindra-wyvern": (match, self, events) => {
    const enemies = at(match, self.zone, other(self.owner));
    for (const m of enemies) { hit(m, 2, events); }
    return enemies.length > 0;
  },

  "cindra-skull": (match, self, events) => {
    const enemies = allOf(match, other(self.owner));
    for (const m of enemies) { hit(m, 1, events); }
    surge(self, enemies.length);
    return enemies.length > 0;
  },

  "mosshara-bee": (match, self) => {
    const [target] = byPower(match, allOf(match, self.owner).filter((m) => m !== self));
    if (!target) { return false; }
    boost(target, 1);
    return true;
  },
  "mosshara-badger": (match, self, events) => sprout(match, self.owner, events),
  "mosshara-keeper": (match, self, events) => sprout(match, self.owner, events),
  "mosshara-elk": (match, self) => {
    const landed = allOf(match, self.owner).filter((m) => m.zone !== DOCK);
    for (const m of landed) { boost(m, 1); }
    return landed.length > 0;
  },
  "mosshara-oak": (match, self, events) => {
    const [target] = byPower(match, allOf(match, self.owner).filter((m) => m !== self));
    return !!target && sprout(match, self.owner, events, target.card);
  },

  "vitrix-turtle": (_match, self) => {
    if (self.shielded) { return false; }
    self.shielded = true;
    return true;
  },
  "vitrix-squid": (match, self) => {
    const target = byPower(match, foes(match, self.owner).filter((m) => m.zone !== DOCK)).at(-1);
    if (!target) { return false; }
    sendTo(match, target, DOCK);
    return true;
  },
  "vitrix-ray": (match, self) => { for (const m of at(match, self.zone, self.owner)) { m.shielded = true; } return true; },
  "vitrix-manta": (match, self) => {
    const [target] = byPower(match, at(match, self.zone, other(self.owner)));
    if (!target) { return false; }
    sendTo(match, target, DOCK);
    pin(target);
    return true;
  },

  "nocthra-slime": (match, self, events) => sprout(match, self.owner, events, "nocthra-m1"),
  "nocthra-hedgehog": (match, self) => {
    const [target] = byPower(match, foes(match, self.owner));
    if (!target) { return false; }
    weaken(target, 1);
    return true;
  },
  "nocthra-jackal": (match, self) => draw(match, self.owner),
  "nocthra-spider": (match, self) => {
    const target = byPower(match, foes(match, self.owner)).at(-1);
    if (!target) { return false; }
    take(match, target, self.owner);
    return true;
  },
  "nocthra-moose": (match, self) => {
    const [target] = byPower(match, foes(match, self.owner));
    if (!target) { return false; }
    weaken(target, 2);
    return true;
  },
  "nocthra-empress": (match, self, events) => sprout(match, self.owner, events, "nocthra-m1"),

  "cindra-wand": (_match, self) => { surge(self, 1); return true; },
  "cindra-popcorn": (match, self, events) => {
    const target = byPower(match, foes(match, self.owner).filter((m) => m.damage < powerOf(match, m))).at(-1);
    if (!target) { return false; }
    hit(target, 1, events);
    return true;
  },
  "vitrix-crane": (match, self) => {
    const friends = at(match, match.showdown.moon, self.owner);
    for (const m of friends) { armor(m, 1); }
    return friends.length > 0;
  },
  "mosshara-elephant": (match, self) => {
    const target = byPower(match, allOf(match, self.owner).filter((m) => m !== self)).at(-1);
    if (!target) { return false; }
    boost(target, 2);
    return true;
  },
  "nocthra-hat": (match, self) => {
    const [target] = self.zone === DOCK ? [] : byPower(match, at(match, self.zone, other(self.owner)));
    if (!target) { return false; }
    weaken(target, 1);
    return true;
  },
  "nocthra-worm": (match, self) => { match.sides[self.owner].energy++; return true; },

  "cindra-hamster": (_match, self) => { surge(self, 2); return true; },
  "cindra-akita": (match, self) => draw(match, self.owner),
  "cindra-macaque": (match, self, events) => {
    const [target] = byPower(match, foes(match, self.owner));
    if (!target) { return false; }
    hit(target, 1, events);
    return true;
  },
  "cindra-ninja": (match, self, events) => strike(match, self, 2, events),
  "cindra-ronin": (match, self, events) => strike(match, self, 4, events),
  "cindra-oni": (match, self) => {
    const friends = at(match, self.zone, self.owner).filter((m) => m !== self);
    for (const m of friends) { surge(m, 2); }
    return friends.length > 0;
  },
  "cindra-naginata": (_match, self) => { ready(self); return true; },
  "vitrix-rabbit": (match, self) => {
    const drew = draw(match, self.owner);
    if (match.gears.some((g) => gearOwner(match, g) === self.owner)) { draw(match, self.owner); }
    return drew;
  },
  "vitrix-minnow": (match, self) => onOne(weakestAt(match, self.zone, other(self.owner)), daze),
  "vitrix-koi": (_match, self) => { armor(self, 1); return true; },
  "vitrix-kappa": (match, self) => {
    const [target] = byPower(match, at(match, match.showdown.moon, other(self.owner)).filter((m) => !m.dazed));
    if (!target) { return false; }
    daze(target);
    return true;
  },
  "vitrix-ninja": (match, self) => {
    const drew = draw(match, self.owner);
    draw(match, self.owner);
    return drew;
  },
  "vitrix-kunoichi": (match, self) => {
    const enemies = at(match, self.zone, other(self.owner));
    for (const m of enemies) { daze(m); }
    return enemies.length > 0;
  },
  "mosshara-panda": (_match, self) => { armor(self, 1); return true; },
  "mosshara-tanuki": (match, self, events) => sprout(match, self.owner, events),
  "mosshara-kodama": (match, self) => {
    const [target] = byPower(match, allOf(match, self.owner).filter((m) => m !== self));
    if (!target) { return false; }
    armor(target, 1);
    return true;
  },
  "mosshara-bonsai": (_match, self) => { boost(self, 1); return true; },
  "mosshara-ryu": (match, self) => {
    const friends = allOf(match, self.owner).filter((m) => m !== self);
    for (const m of friends) {
      boost(m, 1);
      armor(m, 1);
    }
    return friends.length > 0;
  },
  "nocthra-kitten": (match, self) => {
    const target = byPower(match, at(match, self.zone, other(self.owner))).at(-1);
    if (!target) { return false; }
    weaken(target, 1);
    return true;
  },
  "nocthra-yokai": (match, self) => flip(match.sides[self.owner], 1) > 0,
  "nocthra-tengu": (match, self) => {
    const side = match.sides[self.owner];
    if (!side.lost) { return false; }
    returnLost(match, side);
    return true;
  },
  "nocthra-shinobi": (match, self) => {
    const [target] = byPower(match, foes(match, self.owner));
    if (!target) { return false; }
    weaken(target, 3);
    return true;
  },
  "nocthra-kabuto": (_match, self) => { boost(self, 1); return true; },
  "nocthra-shogun": (match, self) => {
    const enemies = allOf(match, other(self.owner));
    for (const m of enemies) { weaken(m, 2); }
    return enemies.length > 0;
  },
  "cindra-mofu": (_match, self) => { boost(self, 2); return true; },
  "vitrix-mofu": (_match, self) => { armor(self, 1); return true; },
  "mosshara-mofu": (match, self, events) => sprout(match, self.owner, events, self.card),
  "nocthra-doctor": raiseMoon,
  "nocthra-mofu": (match, self) => {
    const enemies = self.zone === DOCK ? [] : at(match, self.zone, other(self.owner));
    for (const m of enemies) { weaken(m, 1); }
    return enemies.length > 0;
  },
  "cafe-herder": (match, self, events) => flock(match, self.owner).map((card) => sprout(match, self.owner, events, card)).some(Boolean),
  "cafe-sword": (match, self, events) => {
    const enemies = at(match, self.zone, other(self.owner));
    for (const m of enemies) { destroy(match, m, events); }
    return enemies.length > 0;
  },

  "cindra-raider": (match, self, events) => {
    const enemies = at(match, self.zone, other(self.owner));
    for (const m of enemies) { hit(m, 1, events); }
    return enemies.length > 0;
  },
  "cindra-amber": (match, self) => {
    const enemies = at(match, self.zone, other(self.owner));
    surge(self, enemies.length);
    return enemies.length > 0;
  },
  "cindra-dante": (_match, self) => { ready(self); return true; },
  "cindra-peacemaker": (match, self) => draw(match, self.owner),
  "cindra-scarlett": (match, self, events) => {
    const [target] = self.zone === DOCK ? [] : byPower(match, elsewhere(match, self.zone, other(self.owner)));
    if (!target) { return false; }
    hit(target, 3, events);
    return true;
  },
  "cindra-jax": (match, self, events) => {
    const side = match.sides[self.owner], amount = Math.min(UNLOADED, side.energy), enemies = at(match, self.zone, other(self.owner));
    if (amount === 0 || enemies.length === 0) { return false; }
    side.energy -= amount;
    for (const m of enemies) { hit(m, amount, events); }
    return true;
  },
  "vitrix-deputy": (match, self) => {
    const [target] = byPower(match, foes(match, self.owner).filter((m) => m.zone === DOCK));
    if (!target || target.pinned) { return false; }
    pin(target);
    return true;
  },
  "vitrix-courier": (match, self) => { match.sides[self.owner].brewed += 2; return true; },
  "vitrix-vanish": (match, self) => {
    if (self.zone === DOCK) { return false; }
    const [enemy] = byPower(match, at(match, self.zone, other(self.owner)));
    sendTo(match, self, DOCK);
    if (enemy) { daze(enemy); }
    return true;
  },
  "vitrix-cartridges": (_match, self) => { surge(self, 2); return true; },
  "vitrix-cole": (match, self) => { self.shielded = true; return wager(match, self, true); },
  "vitrix-victoria": (match, self) => {
    const target = byPower(match, at(match, match.showdown.moon, other(self.owner))).at(-1);
    if (!target) { return false; }
    sendTo(match, target, DOCK);
    return true;
  },
  "vitrix-spurs": (_match, self) => { armor(self, 1); return true; },
  "vitrix-seraphine": (match, self) => {
    const side = match.sides[self.owner];
    const targets = byPower(match, foes(match, self.owner).filter((m) => !m.pinned)).slice(0, Math.floor(Math.min(WINGS, side.energy) / PINNING));
    for (const m of targets) {
      side.energy -= PINNING;
      pin(m);
    }
    return targets.length > 0;
  },
  "mosshara-prospector": (match, self) => flip(match.sides[self.owner], 1) > 0,
  "mosshara-huntress": (match, self) => onOne(byPower(match, foes(match, self.owner))[0], (m) => mark(m, 1)),
  "mosshara-raptor": (_match, self) => { boost(self, 1); return true; },
  "mosshara-holster": (_match, self) => { armor(self, 2); return true; },
  "mosshara-kai": (_match, self) => { boost(self, 2); return true; },
  "mosshara-duster": (_match, self) => {
    if (self.armor > 0) { return false; }
    armor(self, 3);
    return true;
  },
  "mosshara-jade": (match, self, events) => {
    const { lost } = match.sides[other(self.owner)];
    return !!lost && CARDS[lost].cost <= TAMED && sprout(match, self.owner, events, lost);
  },
  "mosshara-knox": (match, self) => {
    const enemies = allOf(match, other(self.owner));
    for (const m of enemies) { mark(m, 1); }
    return enemies.length > 0;
  },
  "mosshara-cross": (match, self) => { for (const m of allOf(match, self.owner)) { boost(m, 1); } return true; },
  "mosshara-atlas": (match, self) => {
    for (const m of at(match, self.zone, self.owner)) {
      boost(m, 2);
      armor(m, 2);
    }
    return true;
  },
  "nocthra-enforcer": (_match, self) => { armor(self, 2); return true; },
  "nocthra-gambler": (match, self) => wager(match, self, onOne(toughest(match, self.owner), (m) => weaken(m, 1))),
  "nocthra-drifter": (_match, self) => { mark(self, 1); return true; },
  "nocthra-bandana": (match, self) => onOne(facing(match, self), (m) => weaken(m, 1)),
  "nocthra-silas": (match, self) => wager(match, self, onOne(byPower(match, foes(match, self.owner)).at(-1), (m) => weaken(m, 1))),
  "nocthra-vincent": (match, self) => onOne(toughest(match, self.owner), (m) => {
    weaken(m, 2);
    mark(m, 1);
  }),
  "nocthra-raven": (match, self, events) => {
    const target = byPower(match, at(match, self.zone, other(self.owner))).at(-1);
    if (!target || powerOf(match, target) - target.damage > WEAK_SPOT) { return false; }
    destroy(match, target, events);
    return true;
  },
  "nocthra-lucian": (match, self, events) => {
    const bonus = self.bonus - 2;
    // Return Ticket has him already
    if (self.fate === FATES.hand || CARDS[self.card].power + bonus <= 0 || !sprout(match, self.owner, events, self.card)) { return false; }
    Object.assign(match.monsters.at(-1), { bonus, look: self.look });
    match.sides[self.owner].lost = ""; // who comes back isn't lost
    return true;
  },
  "cafe-express": (match, self) => look(match, self.owner, 2),
  // Echoes of Eternity
  "cindra-standard": (match, self) => {
    const friends = at(match, self.zone, self.owner).filter((m) => m !== self);
    for (const m of friends) { surge(m, 2); }
    return friends.length > 0;
  },
  "cindra-infantry": (match, self, events) => onOne(facing(match, self), (m) => hit(m, 1, events)),
  "cindra-stormglass": (match, self, events) => self.zone !== DOCK
    && onOne(byPower(match, elsewhere(match, self.zone, other(self.owner)))[0], (m) => hit(m, 2, events)),
  "cindra-executioner": (match, self, events) => onOne(weakestAt(match, self.zone, other(self.owner)), (m) => {
    hit(m, 2, events);
    if (!standing(match, m)) { surge(self, 2); }
  }),
  "cindra-seraphon": (_match, self) => {
    boost(self, 1);
    armor(self, 1);
    return true;
  },
  "cindra-aurelia": (match, self, events) => {
    let lit = false;
    match.moons.forEach((_, moon) => {
      if (onOne(byPower(match, at(match, moon, self.owner))[0], (m) => surge(m, 2))) { lit = true; }
      if (onOne(byPower(match, at(match, moon, other(self.owner)))[0], (m) => hit(m, 2, events))) { lit = true; }
    });
    return lit;
  },
  "cindra-cathedral": (match, self, events) => {
    const enemies = at(match, self.zone, other(self.owner));
    for (const m of enemies) { hit(m, 1, events); }
    onOne(byPower(match, enemies.filter((m) => standing(match, m)))[0], (m) => hit(m, 3, events));
    return enemies.length > 0;
  },

  "vitrix-attendant": (match, self) => look(match, self.owner, 2),
  "vitrix-lantern": (match, self) => self.zone === DOCK && draw(match, self.owner),
  "vitrix-ambassador": (match, self) => onOne(weakestAt(match, match.showdown.moon, other(self.owner)), (m) => sendTo(match, m, DOCK)),
  "vitrix-archive": (match, self) => self.zone !== DOCK && draw(match, self.owner),
  "vitrix-vaelor": (_match, self) => {
    ready(self);
    surge(self, 1);
    return true;
  },
  "vitrix-leviathan": (match, self) => self.zone !== DOCK && at(match, self.zone, self.owner).length < MOON_SLOTS
    && onOne(backup(match, self.owner), (m) => sendTo(match, m, self.zone)),
  "vitrix-ancestral": (match, self) => {
    draw(match, self.owner);
    surge(self, 2);
    return true;
  },
  "vitrix-nymara": (match, self) => {
    const enemy = weakestAt(match, self.zone, other(self.owner));
    return !!enemy && powerOf(match, enemy) <= 4 && onOne(enemy, (m) => sendTo(match, m, DOCK));
  },

  "mosshara-pathfinder": (match, self) => occupied(match, self.owner) >= 2 && flip(match.sides[self.owner], 1) > 0,
  "mosshara-beastkeeper": (match, self) => self.zone !== DOCK && onOne(weakestAt(match, self.zone, self.owner, self), (m) => armor(m, 1)),
  "mosshara-transport": (match, self) => onOne(byPower(match, elsewhere(match, self.zone, self.owner).filter((m) => standing(match, m))).at(-1), (m) => boost(m, 1)),
  "mosshara-mantle": (_match, self) => { armor(self, 2); return true; },
  "mosshara-maeryn": (match, self) => self.zone !== DOCK && onOne(weakestAt(match, self.zone, self.owner, self), (m) => boost(m, 1)),
  "mosshara-monastery": (match, self) => {
    const count = match.gears.filter((g) => gearOwner(match, g) === self.owner).length;
    armor(self, count);
    return count > 0;
  },
  "mosshara-rhakar": (match, self, events) => sprout(match, self.owner, events, "mosshara-glasshorn"),
  "mosshara-horizon": (match, self) => {
    if (self.zone === DOCK) { return false; }
    for (const m of at(match, self.zone, self.owner)) { boost(m, 1); armor(m, 1); }
    return true;
  },

  "nocthra-initiate": (match, self) => { for (const m of allOf(match, self.owner)) { armor(m, 1); } return true; },
  "nocthra-acolyte": (match, self) => {
    const hurt = onOne(byPower(match, foes(match, self.owner))[0], (m) => weaken(m, 1));
    return draw(match, self.owner) || hurt;
  },
  "nocthra-orbital": (match, self) => !!match.sides[self.owner].lost && draw(match, self.owner),
  "nocthra-bloodline": (match, self) => onOne(byPower(match, allOf(match, self.owner).filter((m) => m.zone !== DOCK)).at(-1), (m) => boost(m, 1)),
  "nocthra-sentinel": (match, self) => onOne(facing(match, self), pin),
  "nocthra-carrier": (match, self) => {
    const side = match.sides[self.owner];
    if (!side.lost || CARDS[side.lost].cost > 3) { return false; }
    returnLost(match, side);
    return true;
  },
  "nocthra-pilgrim": (match, self) => !!match.sides[self.owner].lost && onOne(facing(match, self), (m) => weaken(m, 2)),
  "nocthra-veyra": (match, self) => {
    boost(self, 1);
    onOne(toughest(match, self.owner), (m) => weaken(m, 1));
    return true;
  },
  "nocthra-architect": (match, self) => {
    let fired = false;
    match.moons.forEach((_, i) => {
      const [enemy] = byPower(match, at(match, i, other(self.owner)));
      if (enemy) { weaken(enemy, 2); pin(enemy); fired = true; }
    });
    return fired;
  },

  "cafe-cartographer": (match, self) => look(match, self.owner, 3),
  "cafe-aeternum": (match, self) => {
    // Select both survivors before anyone leaves. Leaving can change the Power of others.
    const retreat = [0, 1].flatMap((seat) => byPower(match, at(match, self.zone, seat)).slice(1));
    for (const m of retreat) { sendTo(match, m, DOCK); }
    return retreat.length > 0;
  },

  "cafe-stranger": (match, self) => {
    const best = facing(match, self), others = match.monsters.filter((m) => m.zone === self.zone && m !== self && m !== best);
    for (const m of others) { daze(m); }
    return others.length > 0;
  },
};

/** Damage to the strongest enemy on this monster's moon. */
function strike(match: Match, self: Monster, amount: number, events: GameEvent[]): boolean {
  const [target] = byPower(match, at(match, self.zone, other(self.owner)));
  if (!target) { return false; }
  hit(target, amount, events);
  return true;
}

/** Abilities that happen at a moment. Drift, Shell and Formation last, so `movesLeft` and `powerOf` handle them. */
const ABILITY_EFFECTS: { ability: Ability; trigger: Trigger; run: (self: Monster, value: number, match: Match) => boolean }[] = [
  {
    ability: "legacy", trigger: "destroyed",
    run: (self, value, match) => onOne(weakestAt(match, self.zone, self.owner), (m) => boost(m, value)),
  },
  {
    ability: "ambush", trigger: "played",
    run: (self) => {
      if (!self.tired) { return false; }
      self.tired = false;
      return true;
    },
  },
  {
    ability: "shield", trigger: "played",
    run: (self) => {
      if (self.shielded) { return false; }
      self.shielded = true;
      return true;
    },
  },
  {
    ability: "grow", trigger: "turnStart",
    run: (self, value) => {
      if (self.grown >= value) { return false; }
      self.grown++;
      return true;
    },
  },
];

function hit(m: Monster, amount: number, events: GameEvent[]) {
  if (m.shielded) {
    m.shielded = false;
    events.push({ type: "block", monster: m.id });
    return;
  }
  if (m.armor > 0) {
    const taken = Math.min(m.armor, amount);
    m.armor -= taken;
    amount -= taken;
    if (amount === 0) { events.push({ type: "block", monster: m.id }); return; }
  }
  m.damage += amount;
  events.push({ type: "damage", monster: m.id, amount });
}

/** Takes all the Power a monster has left. Shields and Armor don't help. */
function destroy(match: Match, m: Monster, events: GameEvent[]) {
  m.shielded = false;
  m.armor = 0;
  hit(m, powerOf(match, m) - m.damage, events);
}

/** Runs everything a monster does at this moment: its card's own effect, and its abilities, from Gear too. */
function fire(match: Match, trigger: Trigger, self: Monster, events: GameEvent[]) {
  fireOwn(match, trigger, self, events);
  fireAbilities(match, trigger, self, events);
}

function fireOwn(match: Match, trigger: Trigger, self: Monster, events: GameEvent[]) {
  if (CARDS[self.card].trigger === trigger) {
    const { done, ...what } = touchedBy(match, events, () => MONSTER_EFFECTS[baseOf(self.card)]?.(match, self, events));
    if (done) { events.push({ type: "trigger", monster: self.id, seat: self.owner, card: self.card, look: self.look, trigger, ...what }); }
  }
  for (const g of gearsOn(match, self)) {
    if (CARDS[g.card].trigger !== trigger) { continue; }
    const { done, ...what } = touchedBy(match, events, () => MONSTER_EFFECTS[baseOf(g.card)]?.(match, self, events));
    if (done) { events.push({ type: "trigger", monster: self.id, gear: g.id, seat: self.owner, card: g.card, look: g.look, trigger, ...what }); }
  }
}

/** `from` is Gear just put on: then only what it brings counts. */
function fireAbilities(match: Match, trigger: Trigger, self: Monster, events: GameEvent[], from = "") {
  for (const { ability, trigger: when, run } of ABILITY_EFFECTS) {
    const value = from ? CARDS[from].abilities?.[ability] ?? 0 : abilityOf(match, self, ability);
    if (when !== trigger || value <= 0) { continue; }
    const { done, ...what } = touchedBy(match, events, () => run(self, value, match));
    if (done) { events.push({ type: "trigger", monster: self.id, seat: self.owner, card: self.card, look: self.look, trigger, ability, ...what }); }
  }
}

/** What standalone Dock Gears do when their trigger fires. Returns false when nothing happened. */
const DOCK_GEAR_EFFECTS: Record<string, (match: Match, seat: number, events: GameEvent[], self?: Monster) => boolean> = {
  "mosshara-mountain": (match, seat) => {
    let grew = false;
    match.moons.forEach((_, moon) => {
      if (onOne(weakestAt(match, moon, seat), (m) => boost(m, 1))) { grew = true; }
    });
    return grew;
  },
  "cindra-brazier": (_match, _seat, _events, self) => onOne(self, (m) => surge(m, 1)),
  "cindra-furnace": (match, seat, events) => {
    const [foe] = byPower(match, foes(match, seat));
    if (foe) { hit(foe, 1, events); }
    const landed = allOf(match, seat).filter((m) => m.zone !== DOCK);
    for (const m of landed) { surge(m, 1); }
    return Boolean(foe || landed.length > 0);
  },
  "vitrix-orrery": (match, seat) => {
    const drew = draw(match, seat);
    const moon = match.showdown?.moon;
    let shielded = false;
    if (moon !== undefined) {
      const mine = byPower(match, at(match, moon, seat));
      const target = mine.filter((m) => !m.shielded).at(-1) ?? mine.at(-1);
      if (target && !target.shielded) { target.shielded = true; shielded = true; }
    }
    return drew || shielded;
  },
  "mosshara-watering": (match, seat) => onOne(byPower(match, allOf(match, seat)).at(-1), (m) => boost(m, 1)),
  "mosshara-greenhouse": (match, seat, events) => {
    if (at(match, DOCK, seat).length >= DOCK_CROWD) { return false; }
    const m = summon(match, seat, "mosshara-m1", events);
    armor(m, 1);
    return true;
  },
  "nocthra-chime": (match, seat) => onOne(byPower(match, foes(match, seat))[0], (m) => weaken(m, 2)),
  "nocthra-luckystar": (match, seat) => {
    match.sides[seat].energy += 1;
    gamble(match, seat, "nocthra-luckystar");
    return true;
  },
};

/** Fires triggered effects on standalone Dock Gears standing in `seat`'s dock. Unattached Equipment is inactive. */
function fireDockGears(match: Match, seat: number, trigger: Trigger, events: GameEvent[], self?: Monster) {
  for (const g of dockGears(match, seat)) {
    const card = CARDS[g.card];
    if (!isDockGear(card) || card.trigger !== trigger) { continue; }
    const { done, ...what } = touchedBy(match, events, () => DOCK_GEAR_EFFECTS[baseOf(g.card)]?.(match, seat, events, self));
    if (done) { events.push({ type: "trigger", gear: g.id, monster: self?.id, seat, card: g.card, look: g.look, trigger, ...what }); }
  }
}

/** What charms do when their moment comes. `self` is the monster it's about, if there's one. Returns false when there was nothing to do. */
const CHARM_EFFECTS: Record<string, (match: Match, seat: number, events: GameEvent[], self?: Monster) => boolean> = {
  ember: (match, seat, events) => charmHit(match, seat, 1, events, byPower(match, foes(match, seat)).at(-1)),
  cup: (match, seat) => [draw(match, seat), draw(match, seat)].some(Boolean),
  battery: (match, seat) => flip(match.sides[seat], 1) > 0,
  needle: (match, seat) => draw(match, seat),
  thorn: (match, seat, events) => charmHit(match, seat, 1, events),
  seed: (match, seat, events) => sprout(match, seat, events),
  shell: (match, seat, events) => sprout(match, seat, events, "nocthra-m2"),
  scarf: (match, seat) => onOne(byPower(match, allOf(match, seat)).at(-1), (m) => armor(m, 1)),
  drum: (_match, _seat, _events, self) => onOne(self, (m) => surge(m, 1)),
  mitten: (_match, _seat, _events, self) => onOne(self, (m) => armor(m, 2)),
  moth: (match, seat) => draw(match, seat),
  feather: (_match, _seat, _events, self) => onOne(self, (m) => armor(m, 1)),
  whistle: (_match, _seat, _events, self) => onOne(self, ready),
  bell: (match, seat) => { match.sides[seat].energy += 2; return true; },
  fang: (match, seat) => onOne(byPower(match, allOf(match, seat))[0], (m) => boost(m, 1)),
  ink: (match, seat, _events, self) => onOne(byPower(match, at(match, self.zone, other(seat)))[0], (m) => weaken(m, 1)),
  kettle: (match, seat, events) => charmHit(match, seat, 1, events),
  spring: (match, seat) => onOne(byPower(match, allOf(match, seat)).at(-1), ready),
  heart: (match, seat) => { match.sides[seat].energy += 2; return true; },
  ledger: (match, seat) => draw(match, seat),
  key: (match, seat) => { match.sides[seat].score++; return true; },
  hourglass: (_match, _seat, _events, self) => onOne(self, ready),
  radio: (match, seat) => match.sides[seat].echo = true,
  screws: (match, seat) => draw(match, seat),
  mask: (_match, _seat, events, self) => onOne(self, (m) => hit(m, 2, events)),
  poison: (match, seat) => {
    const weak = allOf(match, other(seat)).filter((m) => m.bonus < 0);
    for (const m of weak) { weaken(m, 1); }
    return weak.length > 0;
  },
  photo: (match, seat) => onOne(byPower(match, allOf(match, seat)).at(-1), (m) => boost(m, 1)),
  compost: (match, seat, events) => at(match, DOCK, seat).length === 0 && sprout(match, seat, events),
  fan: (match, seat) => draw(match, seat),
  storm: (match, seat, events) => {
    const enemies = allOf(match, other(seat));
    for (const m of enemies) { hit(m, 1, events); }
    return enemies.length > 0;
  },
  gloves: (match, seat) => onOne(byPower(match, at(match, DOCK, seat))[0], (m) => boost(m, 1)),
  skates: (match, seat) => draw(match, seat),
  vane: (match, seat) => { for (const m of allOf(match, seat)) { ready(m); } return true; },
  greenhouse: (match, seat, events) => !allOf(match, seat).some(({ zone }) => zone === DOCK) && sprout(match, seat, events),
  "spirit-rise": (match, seat) => [draw(match, seat), draw(match, seat)].some(Boolean),
  "spirit-pack": (match, seat) => [draw(match, seat), draw(match, seat)].some(Boolean),
  "spirit-guest": (match, seat, events) => sprout(match, seat, events, "cafe-m5"),
  "spirit-glass": (match, seat) => { match.sides[seat].energy += 3; return true; },
  "spirit-sworn": (match, seat) => { match.sides[seat].score += 2; return true; },
  "lamp-tinker": () => true, // costOf asks whether it's used up
  "lamp-paper": (_match, _seat, _events, self) => onOne(self, (m) => surge(m, 2)),
  "lamp-hollow": (match, seat) => draw(match, seat),

  "foe-furnace": (match, seat, events) => {
    const enemies = allOf(match, other(seat)).filter((m) => m.zone !== DOCK);
    for (const m of enemies) { hit(m, 1, events); }
    return enemies.length > 0;
  },
  "foe-feathers": (match, seat, _events, self) => onOne(byPower(match, at(match, self.zone, other(seat)))[0], daze),
  "foe-bloom": (match, seat) => onOne(byPower(match, allOf(match, seat)).at(-1), (m) => boost(m, 1)),
  "foe-curse": (match, seat) => onOne(byPower(match, foes(match, seat))[0], (m) => weaken(m, 1)),
  "foe-swarm": (match, seat, events) => charmHit(match, seat, 2, events),
  "foe-refill": (match, seat) => { match.sides[seat].energy += 2; draw(match, seat); return true; },
  "foe-bite": (match, seat) => { match.sides[seat].score++; return true; },
  "foe-ambush": (_match, _seat, _events, self) => onOne(self, ready),
  "foe-spores": (match, seat, events) => charmHit(match, seat, 1, events),
  "foe-plates": (_match, _seat, _events, self) => onOne(self, (m) => armor(m, 1)),
  "foe-feast": (match, seat) => onOne(byPower(match, allOf(match, seat))[0], (m) => boost(m, 1)),
  "foe-battery": (match, seat) => { match.sides[seat].energy++; return true; },
  "foe-tide": (match, seat) => onOne(byPower(match, foes(match, seat).filter((m) => m.zone !== DOCK)).at(-1), (m) => sendTo(match, m, DOCK)),
};
/** Damage to the strongest enemy, unless another one is picked. */
function charmHit(match: Match, seat: number, amount: number, events: GameEvent[], target = byPower(match, foes(match, seat))[0]): boolean {
  if (target) { hit(target, amount, events); }
  return !!target;
}
function onOne(target: Monster | undefined, change: (m: Monster) => void): boolean {
  if (target) { change(target); }
  return !!target;
}

/** The charms of a side at this moment, in the order it got them. */
function fireCharms(match: Match, seat: number, when: Moment, events: GameEvent[], self?: Monster) {
  const side = match.sides[seat];
  for (const id of side.charms) {
    const charm = CHARMS[id];
    if (charm?.when !== when || (charm.once && side.fired.includes(id))) { continue; }
    if (charm.nth) {
      // each time counts, up to the one it's for
      if (side.fired.filter((one) => one === id).length >= charm.nth) { continue; }
      side.fired = [...side.fired, id];
      if (side.fired.filter((one) => one === id).length < charm.nth) { continue; }
    }
    const { done, ...what } = touchedBy(match, events, () => CHARM_EFFECTS[id](match, seat, events, self));
    if (!done) { continue; }
    if (charm.once) { side.fired = [...side.fired, id]; } // the bot's trial copies share the old list
    events.push({ type: "charm", seat, charm: id, monster: self?.id, ...what });
  }
}

/** Something engraved works once each fight: from then on the card is as printed. The bot's trial copies share the old list. */
function useUp(side: Side, card: string, engraving: string) { side.marks = side.marks.filter((mark) => mark !== `${baseOf(card)} ${engraving}`); }
/** What's engraved on a card that's just played, or on a monster that attacks. */
function fireMarks(match: Match, seat: number, when: "played" | "attacking", card: string, events: GameEvent[], self?: Monster) {
  const side = match.sides[seat], foe = match.sides[other(seat)], engraving = side.marks.length ? markOf(side, card) : "";
  const { done, ...what } = touchedBy(match, events, () => when === "attacking" ? engraving === "keen" && onOne(self, (m) => surge(m, 2))
    : engraving === "sturdy" ? onOne(self, (m) => armor(m, 2))
    : engraving === "bright" ? draw(match, seat)
    // it never takes the last Light
    : !!ENGRAVINGS[engraving]?.costly && ENGRAVINGS[engraving].fits(CARDS[card]) && foe.score < foe.goal - 1 && (foe.score = Math.min(foe.goal - 1, foe.score + MARK_LIGHT)) > 0);
  if (done) { events.push({ type: "mark", seat, card, engraving, monster: self?.id, ...what }); }
}

/** The other player draws what was on this monster's head, whoever destroyed it. */
function collect(match: Match, m: Monster, events: GameEvent[]) {
  const seat = other(m.owner);
  for (let i = m.bounty; i > 0 && draw(match, seat); i--) { if (match.trial) { match.trial.paid[seat]++; } }
  events.push({ type: "bounty", seat, monster: m.id, card: m.card, amount: m.bounty });
  for (const friend of allOf(match, seat)) { fire(match, "collecting", friend, events); }
  fireDockGears(match, seat, "collecting", events);
}

/** Removes what died, and frees moons nobody of the holder's stands on. */
function cleanup(match: Match, events: GameEvent[]) {
  // what's just been weakened, before it's gone
  for (const m of match.monsters) {
    if (!m.weakened) { continue; }
    delete m.weakened;
    fireCharms(match, other(m.owner), "weakened", events, m);
    delete m.weakened;
  }
  // what one does as it dies can destroy others
  for (let dead: Monster[]; (dead = match.monsters.filter((m) => m.damage >= powerOf(match, m))).length > 0;) {
    // whoever is caught only counts as dead if there's nothing left of its Power, and is caught once
    for (const m of dead.filter((m) => m.fate === FATES.dock && powerOf(match, m) > 0)) {
      dead = dead.filter((o) => o !== m);
      m.fate = FATES.none;
      m.damage = 0;
      sendTo(match, m, DOCK);
      events.push({ type: "saved", monster: m.id });
    }
    match.monsters = match.monsters.filter((m) => !dead.includes(m));
    for (const m of dead) {
      const loyal = m.fate !== FATES.hand && hasMark(match.sides[m.owner], m.card, "loyal");
      if (loyal) {
        useUp(match.sides[m.owner], m.card, "loyal");
        events.push({ type: "mark", seat: m.owner, card: m.card, engraving: "loyal", monster: m.id });
      }
      const back = loyal || (m.fate === FATES.hand && m.card !== "cindra-phoenix"); // that one comes back by itself
      match.sides[m.owner].lost = back || m.card === "cindra-phoenix" ? "" : m.card; // what comes back isn't lost
      match.sides[m.owner].lostLook = m.look;
      if (back) { match.sides[m.owner].hand.push({ id: match.nextId++, card: m.card, look: m.look }); }
      fire(match, "destroyed", m, events);
      // who comes back by it can't do so twice
      if (hasCharm(match.sides[m.owner], "lamp-moth") && !["cindra-phoenix", "nocthra-lucian"].includes(baseOf(m.card))) { fireOwn(match, "destroyed", m, events); }
      // Attached Equipment detaches and returns to its own owner's dock (even if the monster was stolen).
      for (const g of gearsOn(match, m)) { g.on = DOCK; }
      if (m.bounty > 0 && !back) { collect(match, m, events); }
      for (const friend of allOf(match, m.owner)) { fire(match, "mourning", friend, events); }
      fireDockGears(match, m.owner, "mourning", events);
      fireCharms(match, m.owner, "destroyed", events);
      fireCharms(match, other(m.owner), "felled", events);
    }
  }
  match.moons.forEach((moon, i) => {
    if (moon.holder !== -1 && at(match, i, moon.holder).length === 0) { moon.holder = -1; }
  });
  if (match.moons[DARK_MOON] && !reignOf(match)) { match.moons[DARK_MOON].reign = 0; }
}

/** Dr. Mofu's moon rises with him on it, unless there's one already. */
function raiseMoon(match: Match, self: Monster, events: GameEvent[]): boolean {
  if (match.moons[DARK_MOON]) { return false; }
  match.moons.push({ holder: -1, heldAtStart: -1, shadow: 0, reign: 0 });
  sendTo(match, self, DARK_MOON);
  events.push({ type: "moonrise", seat: self.owner, moon: DARK_MOON, monster: self.id });
  return true;
}

/** Without a Dr. Mofu on it the dark moon falls, and who's left there is back in the dock. A showdown there ends first. */
function dropMoon(match: Match, events: GameEvent[]) {
  const there = match.monsters.filter((m) => m.zone === DARK_MOON);
  if (!match.moons[DARK_MOON] || match.showdown?.moon === DARK_MOON || there.some((m) => isDoctor(m.card))) { return; }
  for (const m of there.sort((a, b) => a.order - b.order)) { sendTo(match, m, DOCK); }
  match.moons.pop();
  events.push({ type: "moonfall", moon: DARK_MOON });
  cleanup(match, events); // Power that only counted on a moon may have been all that kept one going
}

function sendTo(match: Match, m: Monster, zone: number) {
  m.zone = zone;
  m.order = match.nextId++;
}

/** Keeps one of the cards being looked at. The others go to the bottom of the deck. */
function pick(side: Side, id: number) {
  side.hand.push(side.looking.find((c) => c.id === id));
  for (const { id: other, card, look } of side.looking) {
    if (other !== id) { toBottom(side, { id: other, card, look }); }
  }
  side.looking = [];
}

/** What Tricks do when played. */
const TRICKS: Record<string, (match: Match, seat: number, target: Monster, moon: number, events: GameEvent[]) => void> = {
  "cindra-t2": (_match, _seat, target, _moon, events) => hit(target, 3, events),
  "cindra-t3": (match, seat, _target, moon, events) => {
    for (const m of at(match, moon, other(seat))) { hit(m, 2, events); }
  },
  "vitrix-t2": (match, _seat, target) => sendTo(match, target, DOCK),
  "vitrix-t3": (match, seat, target) => {
    const second = match.monsters
      .filter((m) => m.owner === seat && m !== target && !m.pinned && movesLeft(match, m) === 0)
      .sort((a, b) => powerOf(match, b) - powerOf(match, a))[0];
    for (const m of [target, second]) {
      if (m) { ready(m); }
    }
  },
  "vitrix-star": (match, _seat, _target, _moon, events) => {
    for (const m of match.monsters) {
      if (m.zone !== DOCK) { destroy(match, m, events); }
    }
  },
  "mosshara-t2": (_match, _seat, target) => boost(target, 2),
  "mosshara-t3": (match, seat) => {
    match.sides[seat].energy += flip(match.sides[seat], 2);
  },
  "cafe-lotus": (match, seat) => { flip(match.sides[seat], 2); }, // its energy comes next turn
  "nocthra-t2": (match, seat, target) => {
    pin(target);
    draw(match, seat);
  },
  "cafe-t1": (match, seat) => { look(match, seat, LOOK_CARDS); },
  "nocthra-t3": (match, seat, _target, moon) => { match.moons[moon].shadow |= 1 << seat; },

  "cindra-heat": (_match, _seat, target) => surge(target, 5),
  "cindra-rain": (match, seat, _target, _moon, events) => { for (const m of allOf(match, other(seat))) { hit(m, 1, events); } },
  "cindra-bite": (match, _seat, target, _moon, events) => destroy(match, target, events),
  "vitrix-slip": (match, _seat, target) => {
    if (target.zone !== DOCK) { sendTo(match, target, DOCK); }
    ready(target);
  },
  "vitrix-wrap": (match, seat, target) => {
    target.shielded = true;
    draw(match, seat);
  },
  "vitrix-zero": (match, seat) => { for (const m of at(match, DOCK, other(seat))) { pin(m); } },
  "vitrix-swap": (match) => {
    for (const m of match.monsters) {
      if (m.zone !== DOCK && m.zone !== DARK_MOON) { m.zone = 1 - m.zone; } // the dark moon crosses no orbit
    }
  },
  "mosshara-party": (match, seat) => { for (const m of allOf(match, seat)) { boost(m, 1); } },
  "mosshara-seeds": (match, seat, _target, _moon, events) => {
    sprout(match, seat, events);
    sprout(match, seat, events);
  },
  "nocthra-roast": (match, seat, target, _moon, events) => {
    destroy(match, target, events);
    for (let i = 0; i < 3; i++) { draw(match, seat); }
  },
  "nocthra-dim": (_match, _seat, target) => weaken(target, 3),
  "nocthra-echo": (match, seat) => {
    returnLost(match, match.sides[seat]);
    draw(match, seat);
  },
  "nocthra-invite": (match, seat, target) => take(match, target, seat),

  "cindra-meteor": (_match, _seat, target, _moon, events) => hit(target, 4, events),
  "cindra-flash": (match, seat, _target, moon) => { for (const m of at(match, moon, seat)) { surge(m, 2); } },
  "cindra-back": (match, _seat, _target, moon, events) => { for (const m of match.monsters) { if (m.zone === moon) { hit(m, 4, events); } } },
  "cindra-chain": (match, seat, target, _moon, events) => {
    const standing = (m: Monster) => m.damage < powerOf(match, m);
    for (let next = target; next;) {
      hit(next, 4, events);
      next = standing(next) ? undefined : byPower(match, foes(match, seat).filter(standing))[0];
    }
  },
  "mosshara-regrow": (match, seat, _target, moon) => {
    for (const m of at(match, moon, seat)) {
      m.damage = 0;
      boost(m, 1);
    }
  },
  "mosshara-path": (match, seat, _target, _moon, events) => {
    match.moons.forEach((_, i) => { if (at(match, i, seat).length > 0) { sprout(match, seat, events, undefined, i); } });
  },
  "mosshara-bloom": (match, _seat, target) => boost(target, powerOf(match, target)),
  "vitrix-check": (match) => { for (const m of at(match, match.showdown.moon, match.turn)) { sendTo(match, m, DOCK); } },
  "vitrix-charts": (match, seat) => {
    draw(match, seat);
    draw(match, seat);
  },
  "vitrix-tide": (match, seat, _target, moon) => { for (const m of at(match, moon, other(seat))) { sendTo(match, m, DOCK); } },
  "vitrix-null": (match, seat) => {
    const { card, look, crew } = match.showdown.chain.pop();
    asCrew(match, other(seat), crew, () => { match.sides[other(seat)].spent = ""; });
    match.sides[seat].hand.push({ id: match.nextId++, card, look });
  },
  "nocthra-bargain": (match, seat, target) => {
    weaken(target, 2);
    onOne(byPower(match, allOf(match, seat)).at(-1), (m) => boost(m, 2));
  },
  "cindra-double": (match, _seat, target) => {
    surge(target, 2);
    actAgain(match, target);
  },
  "cafe-dose": (match, seat, target) => {
    surge(target, 4);
    weaken(target, 1);
    ready(target);
    draw(match, seat);
  },
  "vitrix-prints": (match, seat) => { for (const _ of allOf(match, seat).filter((m) => hasAction(match, m)).slice(0, 3)) { draw(match, seat); } },
  "mosshara-feast": (match, seat) => { for (const m of allOf(match, seat).filter((m) => hasAction(match, m))) { boost(m, 2); } },
  "mosshara-deny": (match, _seat, target, _moon, events) => destroy(match, target, events),
  "nocthra-seance": (match, seat, _target, _moon, events) => {
    const side = match.sides[seat];
    ready(summon(match, seat, side.lost, events, side.lostLook));
    side.lost = "";
  },
  "nocthra-creep": (match, seat, _target, moon) => { for (const m of at(match, moon, other(seat))) { weaken(m, 2); } },
  "nocthra-pact": (match, seat, target, _moon, events) => {
    const power = powerOf(match, target);
    destroy(match, target, events);
    match.sides[seat].energy += power;
    draw(match, seat);
    draw(match, seat);
  },
  "nocthra-eclipse": (match, seat, _target, _moon, events) => {
    for (const m of byPower(match, allOf(match, other(seat))).slice(1)) { destroy(match, m, events); }
  },

  "cindra-sauce": (match, seat, target, _moon, events) => hit(target, encore(match, seat) ? 4 : 2, events),
  "cindra-fry": (match, seat, target, _moon, events) => {
    hit(target, 1, events);
    draw(match, seat);
  },
  "cindra-fan": (_match, _seat, target) => surge(target, 3),
  "cindra-spit": (match, seat, _target, _moon, events) => { for (const m of at(match, match.showdown.moon, other(seat))) { hit(m, encore(match, seat) ? 2 : 1, events); } },
  "cindra-grease": (_match, _seat, target, _moon, events) => hit(target, 3, events),
  "cindra-call": (match, seat, target) => {
    ready(target);
    surge(target, encore(match, seat) ? 5 : 3);
  },
  "cindra-tank": (match, seat, target, _moon, events) => {
    const side = match.sides[seat], amount = Math.min(TANK, side.energy);
    side.energy -= amount;
    if (amount > 0) { hit(target, amount, events); }
  },
  "cindra-finale": (match, seat, _target, _moon, events) => {
    for (let i = Math.min(FINALE, match.sides[seat].tricks); i > 0; i--) {
      const target = byPower(match, foes(match, seat).filter((m) => m.damage < powerOf(match, m))).at(-1);
      if (target) { hit(target, 2, events); }
    }
  },
  "vitrix-plane": (match, seat, target, _moon, events) => {
    draw(match, seat);
    travel(match, target, across(match, target.zone, target.owner), events);
  },
  "vitrix-brew": (match, seat) => {
    draw(match, seat);
    match.sides[seat].brewed += 2;
  },
  "vitrix-freeze": (_match, _seat, target) => daze(target),
  "vitrix-order": (match) => { match.showdown.chain.pop(); },
  "vitrix-note": (match, seat) => {
    draw(match, seat);
    if (encore(match, seat)) { draw(match, seat); }
  },
  "vitrix-whiteout": (match, seat) => { for (const m of at(match, match.showdown.moon, other(seat))) { daze(m); } },
  "vitrix-sender": (match, _seat, target) => { match.showdown.chain.at(-1).monster = target.id; },
  "vitrix-echo": (match, seat) => { match.sides[seat].echo = true; },
  "mosshara-walnut": (_match, _seat, target) => armor(target, 3),
  "mosshara-hug": (match, seat, _target, moon) => { for (const m of at(match, moon, seat)) { armor(m, 2); } },
  "mosshara-compost": (match, seat) => {
    flip(match.sides[seat], 1);
    draw(match, seat);
  },
  "mosshara-spurt": (match, seat, target) => boost(target, encore(match, seat) ? 3 : 1),
  "mosshara-popup": (match, seat, _target, moon, events) => { sprout(match, seat, events, undefined, moon); },
  "mosshara-behind": (match, seat, target) => {
    armor(target, 3);
    // the same places in line, given out again with this one first
    const line = at(match, target.zone, seat), places = line.map((m) => m.order);
    [target, ...line.filter((m) => m !== target)].forEach((m, i) => { m.order = places[i]; });
  },
  "mosshara-potluck": (match, seat) => { for (let i = Math.min(3, Math.floor(allOf(match, seat).length / 2)); i > 0; i--) { draw(match, seat); } },
  "mosshara-net": (match, seat, _target, moon) => { for (const m of at(match, moon, seat)) { m.fate = FATES.dock; } },
  "nocthra-leftovers": (match, seat) => {
    returnSpent(match, match.sides[seat]);
    match.sides[seat].spent = "nocthra-leftovers";
  },
  "nocthra-borrow": (match, seat, target) => {
    surge(target, 3);
    if (encore(match, seat)) { draw(match, seat); }
  },
  "nocthra-fright": (match, seat, target) => weaken(target, encore(match, seat) ? 3 : 1),
  "nocthra-loan": (match, seat) => {
    match.sides[seat].energy += 4;
    draw(match, seat);
  },
  "nocthra-goat": (match, seat) => {
    const enemies = byPower(match, at(match, match.showdown.moon, other(seat)));
    onOne(enemies.find((m) => !m.dazed) ?? enemies[0], (m) => {
      daze(m);
      weaken(m, 1);
    });
  },
  "nocthra-ticket": (_match, _seat, target) => {
    surge(target, 2);
    target.fate = FATES.hand;
  },
  "nocthra-oil": (match, seat) => { for (let i = encore(match, seat) ? 3 : 2; i > 0; i--) { draw(match, seat); } },
  "nocthra-shells": (match, seat, target) => {
    const [enemy] = byPower(match, at(match, match.showdown.moon, other(seat)));
    if (!enemy) { return; }
    const more = powerOf(match, enemy) - powerOf(match, target);
    surge(target, more);
    surge(enemy, -more);
  },
  "cafe-tray": (match, seat, target) => {
    armor(target, 3);
    draw(match, seat);
  },
  "cafe-cookie": (match, seat) => {
    look(match, seat, 2);
    if (encore(match, seat)) { draw(match, seat); }
  },
  "cafe-door": (match, _seat, target) => sendTo(match, target, target.zone === DOCK ? match.showdown.moon : DOCK),

  "cindra-shuriken": (match, seat, target, _moon, events) => hit(target, at(match, target.zone, seat).length, events),
  "cafe-thunder": (match, _seat, target, _moon, events) => destroy(match, target, events),
  "cindra-kiai": (match, seat, target) => {
    surge(target, 2);
    draw(match, seat);
  },
  "cindra-duel": (match, seat, target, _moon, events) => {
    const [mine] = byPower(match, allOf(match, seat)), theirs = powerOf(match, target);
    hit(target, powerOf(match, mine), events);
    hit(mine, theirs, events);
  },
  "vitrix-parry": (match, seat, target) => {
    armor(target, 2);
    if (encore(match, seat)) { draw(match, seat); }
  },
  "vitrix-torii": (match, seat, _target, moon, events) => {
    const to = across(match, moon, seat);
    for (const m of at(match, moon, seat)) {
      if (!m.pinned && at(match, to, seat).length < MOON_SLOTS) { travel(match, m, to, events); }
    }
  },
  "vitrix-cranes": (match, seat) => {
    const landed = allOf(match, seat).filter((m) => m.zone !== DOCK);
    for (const m of landed) { m.shielded = true; }
    for (const _ of landed.slice(0, 3)) { draw(match, seat); }
  },
  "mosshara-tea": (match, seat) => {
    for (const m of allOf(match, seat)) {
      m.damage = 0;
      armor(m, 1);
    }
  },
  "mosshara-bamboo": (_match, _seat, target) => {
    boost(target, 1);
    armor(target, 2);
  },
  "mosshara-petals": (match, seat, _target, moon) => {
    const friends = at(match, moon, seat);
    for (const m of friends) { boost(m, friends.length >= 3 ? 2 : 1); }
  },
  "mosshara-doubles": (match, seat, target, _moon, events) => {
    sprout(match, seat, events, target.card);
    sprout(match, seat, events, target.card);
  },
  "nocthra-needle": (_match, _seat, target) => {
    weaken(target, 1);
    pin(target);
  },
  "nocthra-honor": (match, seat, target) => boost(target, Math.min(HONORED, CARDS[match.sides[seat].lost].power)),
  "nocthra-parade": (match, seat, _target, _moon, events) => {
    for (let i = encore(match, seat) ? 3 : 2; i > 0; i--) { sprout(match, seat, events, "nocthra-m1"); }
  },
  "nocthra-bow": (match, seat, target, _moon, events) => {
    const enemy = outmatched(match, seat, powerOf(match, target));
    destroy(match, target, events);
    if (enemy) { destroy(match, enemy, events); }
    draw(match, seat);
  },

  "cindra-reload": (_match, _seat, target) => { target.quick += 2; },
  "cindra-draw": (match, seat, _target, _moon, events) => {
    const { moon } = match.showdown, [theirs] = byPower(match, at(match, moon, other(seat))), [mine] = byPower(match, at(match, moon, seat));
    const outdrawn = mine && powerOf(match, theirs) > powerOf(match, mine);
    hit(theirs, 3, events);
    if (outdrawn) { hit(mine, 3, events); }
  },
  "cindra-ricochet": (match, seat, target, _moon, events) => {
    const struck = [target];
    hit(target, 3, events);
    for (const amount of [2, 1]) {
      const [next] = byPower(match, foes(match, seat).filter((m) => !struck.includes(m)));
      if (!next) { return; }
      struck.push(next);
      hit(next, amount, events);
    }
  },
  "vitrix-warning": (match, seat, target) => {
    sendTo(match, target, DOCK);
    draw(match, seat);
  },
  "vitrix-escape": (match, seat, _target, moon) => {
    for (const m of at(match, moon, seat)) {
      sendTo(match, m, DOCK);
      ready(m);
    }
  },
  "vitrix-duststorm": (match, seat, target) => {
    const next = backup(match, seat);
    sendTo(match, target, DOCK);
    sendTo(match, next, match.showdown.moon);
  },
  "mosshara-covering": (match, seat, _target, moon, events) => {
    for (const m of at(match, moon, seat)) { armor(m, 1); }
    for (const m of at(match, moon, other(seat))) { hit(m, 1, events); }
  },
  "mosshara-sunset": (match, _seat, target) => {
    sendTo(match, target, DOCK);
    boost(target, 2);
  },
  "mosshara-stampede": (match, seat, _target, moon) => {
    const herd = at(match, moon, seat);
    for (const m of herd) { surge(m, herd.length); }
  },
  "mosshara-noon": (match, seat, target) => {
    const [best] = byPower(match, foes(match, seat));
    while (best && target.bonus < MOST_BOOSTS && powerOf(match, target) < powerOf(match, best)) { boost(target, 1); }
    surge(target, 1);
  },
  "nocthra-collected": (match, seat, target) => {
    weaken(target, 2);
    // caught by Safety Net it isn't destroyed
    if (standing(match, target) || (target.fate === FATES.dock && powerOf(match, target) > 0)) { return; }
    draw(match, seat);
    draw(match, seat);
  },
  "nocthra-brawl": (match, seat) => {
    const { moon } = match.showdown, others = match.monsters.filter((m) => m.zone === moon).length - 1;
    onOne(byPower(match, at(match, moon, other(seat)))[0], (m) => weaken(m, Math.min(BRAWL, others)));
  },
  "nocthra-wanted": (_match, _seat, target) => {
    mark(target, 2);
    weaken(target, 1);
  },
  "cindra-storm": (match, seat, _target, moon, events) => {
    const damage = elsewhere(match, moon, seat).length ? 2 : 1;
    for (const m of at(match, moon, other(seat))) { hit(m, damage, events); }
  },
  "cindra-decree": (_match, _seat, target) => { ready(target); surge(target, 2); },
  "cindra-coronation": (match, seat, target) => {
    target.quick += 2;
    surge(target, allOf(match, seat).length - 1);
  },
  "vitrix-meditation": (match, seat) => {
    for (let i = 0; i <= occupied(match, seat); i++) { draw(match, seat); }
  },
  "vitrix-withdrawal": (match, seat, target) => {
    sendTo(match, target, DOCK);
    target.damage = 0;
    draw(match, seat);
  },
  "mosshara-harvest": (match, seat) => {
    const side = match.sides[seat];
    draw(match, seat);
    side.energy += flip(side, occupied(match, seat));
  },
  "nocthra-fallen": (match, seat, target) => surge(target, Math.min(5, CARDS[match.sides[seat].lost].power)),
  "nocthra-treaty": (match, seat, target) => {
    weaken(target, 2);
    if (at(match, target.zone, other(seat)).length === 1) { pin(target); }
  },
  "nocthra-awakening": (match, seat) => {
    const amount = match.sides[seat].lost ? 2 : 1;
    for (const m of allOf(match, other(seat))) { if (m.zone !== DOCK) { weaken(m, amount); } }
  },
  "nocthra-deadman": (match, seat) => {
    onOne(toughest(match, seat), (m) => weaken(m, 2));
    gamble(match, seat, "nocthra-deadman");
  },
};

/** Gear that was played arrives: on `target` with what it does then, or in the dock without one. `event` tells whom that was about. */
function arrive(match: Match, seat: number, card: string, look: string | undefined, target: Monster | undefined, event: Done, events: GameEvent[]): Gear {
  const item: Gear = { id: match.nextId++, owner: seat, card, on: target ? target.id : DOCK, acts: 0, look };
  match.gears.push(item);
  if (!target) { return item; }
  fireAbilities(match, "played", target, events, card);
  if (CARDS[card].trigger === "played") { credit(match, event, events, () => { MONSTER_EFFECTS[baseOf(card)]?.(match, target, events); }); }
  return item;
}

/** A Trick happens, or happens twice. The second time only if it still could be played like that. */
function perform(match: Match, seat: number, id: string, target: Monster | undefined, moon: number, twice: boolean, event: Done, events: GameEvent[]) {
  const { showdown } = match;
  credit(match, event, events, () => TRICKS[id](match, seat, target, moon, events));
  if (!twice) { return; }
  cleanup(match, events);
  const { aim } = CARDS[id];
  if (match.showdown !== showdown || (target && (!match.monsters.includes(target) || whyNotAim(match, seat, aim, target))) || NEEDS[id]?.(match, seat, target, moon)) { return; }
  const again: GameEvent = { type: "echo", seat, card: id, monster: target?.id, moon };
  events.push(again);
  credit(match, again, events, () => TRICKS[id](match, seat, target, moon, events));
}

/**
 * What Actions do once they're paid for. `self` is the monster that uses it, or wears the Gear (undefined for standalone Dock Gear),
 * gone if it was sacrificed itself. `worth` is the Power that a sacrificed one had.
 */
const ACTIONS: Record<string, (match: Match, self: Monster | undefined, target: Monster | undefined, events: GameEvent[], worth: number, seat: number) => void> = {
  "cindra-excavator": (match, self, _target, events) => { for (const m of allOf(match, other(self.owner))) { if (m.zone !== DOCK) { hit(m, 1, events); } } },
  "cindra-mordek": (match, _self, target, events) => {
    hit(target, 2, events);
    if (gearsOn(match, target).length) { hit(target, 1, events); }
  },
  "vitrix-weaver": (match, _self, target, events) => travel(match, target, across(match, target.zone, target.owner), events),
  "vitrix-caelion": (match, self) => { match.sides[self.owner].echo = true; },
  "mosshara-shepherd": (_match, _self, target) => { boost(target, 1); armor(target, 1); },
  "nocthra-elyssara": (match, self) => returnLost(match, match.sides[self.owner]),
  "cafe-caravan": (match, self) => { match.sides[self.owner].energy += 2; },
  "cindra-gecko": (_match, _self, target, events) => hit(target, 1, events),
  "cindra-wombat": (_match, self) => surge(self, 2),
  "cindra-crab": (_match, _self, target, events) => hit(target, 4, events),
  "cindra-goat": (_match, self) => ready(self),
  "cindra-grinder": (match, self, _target, events) => { for (const m of at(match, self.zone, other(self.owner))) { hit(m, 1, events); } },
  "cindra-stoat": (_match, _self, target, events) => hit(target, 2, events),
  "cindra-buffalo": (match, self) => { for (const m of allOf(match, self.owner)) { surge(m, 1); } },
  "cindra-hydra": (_match, _self, target, events) => hit(target, 2, events),
  "cindra-skillet": (match, self, target, events) => hit(target, powerOf(match, self), events),

  "vitrix-penguin": (match, _self, target, events) => travel(match, target, across(match, target.zone, target.owner), events),
  "vitrix-walrus": (_match, _self, target) => { target.shielded = true; },
  "vitrix-dolphin": (match, self) => { look(match, self.owner, 2); },
  "vitrix-puffin": (match, _self, target) => sendTo(match, target, DOCK),
  "vitrix-skates": (match, self) => {
    sendTo(match, self, DOCK);
    ready(self);
  },
  "vitrix-hermit": (match, _self, target) => sendTo(match, target, DOCK),
  "vitrix-umbrella": (_match, self) => { self.shielded = true; },
  "vitrix-octopus": (match, self) => { for (const m of allOf(match, self.owner)) { if (m !== self) { ready(m); } } },
  "vitrix-narwhal": (match) => { match.showdown.chain.pop(); },

  "mosshara-wren": (_match, _self, target) => boost(target, 1),
  "mosshara-capybara": (_match, _self, target) => {
    target.damage = 0;
    boost(target, 1);
  },
  "mosshara-rabbit": (match, self, _target, events) => { sprout(match, self.owner, events); },
  "mosshara-goose": (match, self) => { for (const m of at(match, self.zone, self.owner)) { if (m !== self) { boost(m, 1); } } },
  "mosshara-pot": (_match, self) => boost(self, 2),
  "mosshara-hive": (match, self, _target, events) => { sprout(match, self.owner, events, undefined, self.zone); },
  "mosshara-yak": (match, self) => surge(self, allOf(match, self.owner).length - 1),
  "mosshara-sloth": (match, self, target, events) => { sprout(match, self.owner, events, target.card); },
  "mosshara-acorn": (_match, self) => boost(self, self.bonus),

  "nocthra-rat": (match, self) => { draw(match, self.owner); },
  "nocthra-possum": (match, self) => {
    match.sides[self.owner].energy += 3;
    draw(match, self.owner);
  },
  "nocthra-hen": (_match, _self, target) => weaken(target, 1),
  "nocthra-gopher": (match, self) => {
    returnLost(match, match.sides[self.owner]);
  },
  "nocthra-lantern": (match, self) => {
    weaken(byPower(match, at(match, self.zone, other(self.owner)))[0], 1);
    boost(self, 1);
  },
  "nocthra-sheep": (_match, _self, target) => pin(target),
  "nocthra-vole": (match, self, _target, _events, worth) => {
    boost(self, worth);
    draw(match, self.owner);
  },
  "nocthra-magpie": (match, self, target) => {
    const seat = self.owner;
    const given = byPower(match, allOf(match, seat).filter((m) => m !== self)).at(-1);
    if (!given) { return; }
    take(match, target, seat);
    take(match, given, other(seat));
  },
  "nocthra-mask": (match, self) => { for (const m of at(match, self.zone, other(self.owner))) { weaken(m, 2); } },

  "vitrix-drone": (_match, _self, target, events) => hit(target, 1, events),
  "cafe-turret": (_match, _self, target, events) => hit(target, 1, events),
  "cafe-golem": (_match, self) => { self.shielded = true; },
  "cafe-mug": (match, self) => { draw(match, self.owner); },
  "cafe-barista": (match, _self, target) => {
    ready(target);
    actAgain(match, target);
  },

  "cindra-cannon": (_match, _self, target, events) => hit(target, 1, events),
  "vitrix-astrolabe": (match, _self, _target, _events, _worth, seat) => { look(match, seat, 2); },
  "nocthra-censer": (match, _self, target, events, _worth, seat) => {
    destroy(match, target, events);
    match.sides[seat].energy += 3;
    draw(match, seat);
    draw(match, seat);
  },

  "cindra-wand": (_match, self) => surge(self, self.surge),
  "cindra-popcorn": (match, self) => surge(self, match.sides[self.owner].tricks),
  "vitrix-glass": (_match, _self, target) => daze(target),
  "vitrix-crane": (match, self) => sendTo(match, self, DOCK),
  "mosshara-cozy": (_match, self) => armor(self, 2),
  "mosshara-elephant": (_match, _self, target) => armor(target, 2),
  "nocthra-hat": (match, self) => { flip(match.sides[self.owner], 1); },
  "nocthra-worm": (match, self) => returnSpent(match, match.sides[self.owner]),
  "cindra-ronin": (_match, self) => surge(self, 3),
  "nocthra-shogun": (match, self) => weaken(byPower(match, at(match, self.zone, other(self.owner)))[0], 2),
  "cafe-herder": (match, self) => {
    for (const m of allOf(match, self.owner).filter(({ card }) => isMofu(card))) {
      ready(m);
      surge(m, 1);
    }
  },

  "cindra-mustang": (_match, _self, target) => ready(target),
  "cindra-sixshooter": (match, self, _target, events) => { strike(match, self, 1, events); },
  "cindra-cherry": (match, self, target, events) => {
    const others = at(match, target.zone, other(self.owner)).filter((m) => m !== target);
    hit(target, 3, events);
    for (const m of others) { hit(m, 1, events); }
  },
  "vitrix-bartender": (match, self) => {
    armor(self, 1);
    gamble(match, self.owner, self.card, self);
  },
  // Moved into a fight, or to a moon, without On Move and On Attack: they come through the back door
  "vitrix-leon": (match, self) => sendTo(match, self, match.showdown.moon),
  "vitrix-lasso": (match, _self, target) => sendTo(match, target, match.showdown.moon),
  "vitrix-nyxara": (match, self, target) => sendTo(match, target, self.zone),
  "mosshara-ivy": (_match, _self, target) => boost(target, 2),
  "mosshara-cross": (_match, _self, target) => mark(target, 1),
  "nocthra-sierra": (_match, _self, target) => weaken(target, target.bounty > 0 ? 3 : 1),
  "nocthra-vincent": (_match, _self, target) => mark(target, 1),
  "nocthra-velvet": (match, self) => {
    onOne(toughest(match, self.owner), (m) => weaken(m, 1));
    gamble(match, self.owner, self.card, self);
  },
  "cafe-whiskey": (_match, _self, target) => {
    target.damage = 0;
    surge(target, 1);
    armor(target, 1);
  },
};

/** Pays for an Action and uses it, or puts it on the chain of a showdown. The price is gone even if it then does nothing. */
function activate(match: Match, seat: number, self: Monster | undefined, gear: Gear | undefined, target: Monster | undefined, events: GameEvent[]) {
  const { id, action } = actionOf(gear ? gear.card : self.card);
  const { showdown } = match, look = gear ? gear.look : self.look;
  const crew = seat === 0 && match.partner ? match.lead : undefined;
  const event: GameEvent = { type: "activate", seat, card: id, look, monster: self?.id, gear: gear?.id, target: target?.id, waits: showdown !== null, ...(crew !== undefined ? { crew } : {}) };
  events.push(event);
  if (gear) { gear.acts++; } else { self.acts++; }
  pay(match.sides[seat], action);
  if (action.exhaust && self) { self.tired = true; }
  if (action.recycle) {
    for (const m of allOf(match, seat)) { if (m !== self) { fire(match, "recycling", m, events); } }
    fireDockGears(match, seat, "recycling", events);
  }
  const victim = action.sacrifice && (action.sacrifice === "self" ? self : target);
  const worth = victim ? powerOf(match, victim) : 0;
  if (victim) {
    credit(match, event, events, () => destroy(match, victim, events));
    cleanup(match, events);
  }
  if (showdown) {
    showdown.chain.push({ id: match.nextId++, seat, card: id, monster: victim === target ? undefined : target?.id, source: self?.id ?? -1, gear: gear?.id ?? -1, look, ...(crew !== undefined ? { crew } : {}) });
    respond(match, seat);
  } else if (!self || action.sacrifice === "self" || match.monsters.includes(self)) {
    credit(match, event, events, () => ACTIONS[baseOf(id)](match, self, target, events, worth, seat));
  }
}

/** Something new is on the chain: the other player may answer it. */
function respond({ showdown }: Match, seat: number) {
  showdown.opening = false;
  showdown.priority = other(seat);
  showdown.passes = 1; // playing it counts as being fine with it resolving
  showdown.passed = 0;
}

/** Its owner, or their Action, moves a monster. Onto enemies that's an attack. */
function travel(match: Match, m: Monster, to: number, events: GameEvent[]) {
  sendTo(match, m, to);
  fire(match, "moving", m, events);
  fireDockGears(match, m.owner, "moving", events, m);
  fireCharms(match, m.owner, "moving", events, m);
  if (to === DOCK || !isContested(match, to)) { return; }
  if (!match.showdown) {
    match.showdown = { moon: to, focus: m.owner, priority: m.owner, passes: 0, opening: true, done: false, passed: 0, chain: [] };
    events.push({ type: "showdown", moon: to });
    for (const seat of [m.owner, other(m.owner)]) { for (const one of allOf(match, seat)) { fire(match, "opening", one, events); } }
  }
  fire(match, "attacking", m, events);
  fireDockGears(match, m.owner, "attacking", events, m);
  fireCharms(match, m.owner, "attacking", events, m);
  fireMarks(match, m.owner, "attacking", m.card, events, m);
}

/** Whether the active player could do more than pass in this showdown, as far as anyone at the table can tell. */
export function mayRespond(match: Match): boolean {
  const { hand, energy } = match.sides[activeSeat(match)];
  return (hand.length > 0 && energy >= CHEAPEST_RESPONSE) || canRespond(match);
}

/** Whether the active player, or `crew` of two, really can do more than pass in this showdown. Passing for who can't tells something about their hand. */
export function canRespond(match: Match, crew?: number): boolean {
  if (match.bets.length > 0) { return true; }
  const seat = activeSeat(match), to = match.showdown.moon;
  // outside `asCrew()`, which also changes who leads: only they can add monsters
  if (match.monsters.some((m) => whyNot(match, seat, { type: "move", monster: m.id, to }, crew) === null)) { return true; }
  return asCrew(match, seat, crew, () => {
    const { hand, looking } = match.sides[seat];
    return looking.length > 0 // Black Market Express brought cards to pick from
      || hand.some((held) => playsOf(match, seat, held).length > 0)
      || match.monsters.some((m) => usesOf(match, seat, m).length > 0)
      || match.gears.some((g) => gearUsesOf(match, seat, g).length > 0);
  });
}

function resolveTop(match: Match, events: GameEvent[]) {
  const { seat, card, look, monster, moon, source, gear = -1, twice = false, crew } = match.showdown.chain.pop();
  asCrew(match, seat, crew, () => {
    const target = match.monsters.find((m) => m.id === monster);
    if (source !== -1 || gear !== -1) {
      const { action } = CARDS[card];
      const self = source !== -1 ? match.monsters.find((m) => m.id === source) : undefined;
      const item = gear !== -1 ? findGear(match, gear) : undefined;
      // what was sacrificed is gone already; attached Equipment must still be on its wearer
      const lostSource = (source !== -1 && !self && action.sacrifice !== "self") || (gear !== -1 && (!item || (source !== -1 && item.on !== source)));
      const fizzled = lostSource || (action.sacrifice !== "other" && whyNotAim(match, seat, action.aim, target, self) !== null)
        || !!ACTION_NEEDS[baseOf(card)]?.(match, seat, self, target);
      const event: GameEvent = { type: "resolve", seat, card, look, fizzled, monster, moon, source, gear, ...(crew !== undefined ? { crew } : {}) };
      events.push(event);
      if (!fizzled) { credit(match, event, events, () => ACTIONS[baseOf(card)](match, self, target, events, 0, seat)); }
      cleanup(match, events);
      return;
    }
    const { aim, type } = CARDS[card];
    if (type === "gear") {
      // without its monster it isn't lost, it only stands in the dock
      const fizzled = whyNotAim(match, seat, aim, target) !== null;
      const event: GameEvent = { type: "resolve", seat, card, look, fizzled, monster, moon, source, gear, ...(crew !== undefined ? { crew } : {}) };
      events.push(event);
      arrive(match, seat, card, look, fizzled ? undefined : target, event, events);
      cleanup(match, events);
      return;
    }
    const gone = aim !== "moon" && aim !== "table" && (!target || (aim === "enemyOnMoon" && target.zone === DOCK) || hidden(match, target, seat) || !!guardOf(match, target, seat));
    const fizzled = gone || (aim === "moon" && !match.moons[moon]) || !!NEEDS[card]?.(match, seat, target, moon);
    const event: GameEvent = { type: "resolve", seat, card, look, fizzled, monster, moon, source, gear, ...(crew !== undefined ? { crew } : {}) };
    events.push(event);
    if (!fizzled) { perform(match, seat, card, target, moon, twice, event, events); }
    cleanup(match, events);
  });
}

function pass(match: Match, events: GameEvent[]) {
  const { showdown } = match;
  showdown.opening = false;
  showdown.passed = 0;
  showdown.passes++;
  if (showdown.passes < 2) {
    showdown.priority = other(showdown.priority);
    if (showdown.chain.length === 0) { showdown.focus = showdown.priority; }
    return;
  }
  if (showdown.chain.length === 0) { showdown.done = true; return; }
  resolveTop(match, events);
  showdown.passes = 0;
  if (showdown.chain.length > 0) {
    showdown.priority = showdown.chain.at(-1).seat;
  } else {
    showdown.focus = showdown.priority = other(showdown.focus);
  }
}

/** Applies an action that `whyNot` allows. When it leaves a showdown `done`, `clash` comes next. */
export function act(match: Match, seat: number, action: Action, crew?: number): GameEvent[] {
  const events: GameEvent[] = [];
  if (action.type === "pass") {
    if (seat === 0 && match.partner && crew !== undefined) {
      match.showdown.passed |= 1 << crew;
      if (match.showdown.passed !== 3) { return events; }
      match.showdown.passed = 0;
    }
    pass(match, events);
    settle(match, events);
    return events;
  }
  const [bet] = match.bets;
  if (action.type === "bet" || (bet && action.type === "pick")) {
    asCrew(match, seat, bet.crew, () => {
      playBet(match, bet, action, events);
      settle(match, events);
    });
    return events;
  }
  asCrew(match, seat, crew, () => {
    if (action.type === "pick") {
      pick(match.sides[seat], action.card);
      return;
    }
    const actor = seat === 0 && match.partner ? match.lead : undefined;
    const target = match.monsters.find((m) => m.id === action.monster);
    if (action.type === "move") {
      if (match.showdown) { match.showdown.passed = 0; }
      target.used++;
      travel(match, target, action.to, events);
    } else if (action.type === "equip") {
      const g = findGear(match, action.gear);
      const { equip } = CARDS[g.card];
      pay(match.sides[seat], equip);
      const fires: GameEvent[] = [];
      if (equip.recycle) {
        for (const m of allOf(match, seat)) { fire(match, "recycling", m, fires); }
        fireDockGears(match, seat, "recycling", fires);
      }
      g.on = target.id;
      events.push({ type: "equip", seat, gear: g.id, card: g.card, look: g.look, monster: target.id }, ...fires);
      fireAbilities(match, "played", target, events, g.card);
    } else if (action.type === "activate") {
      const gear = findGear(match, action.gear);
      const self = gear ? (gear.on !== DOCK ? match.monsters.find((m) => m.id === gear.on) : undefined) : target;
      activate(match, seat, self, gear, match.monsters.find((m) => m.id === action.target), events);
    } else {
      const side = match.sides[seat];
      const index = side.hand.findIndex((c) => c.id === action.card);
      const [{ card: id, look }] = side.hand.splice(index, 1);
      const card = CARDS[id];
      const price = priceOf(match, seat, card);
      pay(side, price);
      const fires: GameEvent[] = [];
      if (price.recycle) {
        for (const m of allOf(match, seat)) { fire(match, "recycling", m, fires); }
        fireDockGears(match, seat, "recycling", fires);
      }
      if (card.type === "monster") {
        const abilities: GameEvent[] = [];
        const monster = summon(match, seat, id, abilities, look);
        events.push({ type: "play", seat, card: id, look, monster: monster.id, ...(actor !== undefined ? { crew: actor } : {}) }, ...fires, ...abilities);
        fireOwn(match, "played", monster, events);
        fireDockGears(match, seat, "played", events, monster);
        fireCharms(match, seat, "played", events, monster);
        fireMarks(match, seat, "played", id, events, monster);
      } else if (card.type === "gear") {
        const wearer = isEquipment(card) ? target : undefined, { showdown } = match;
        const event: Extract<GameEvent, { type: "play" }> = { type: "play", seat, card: id, look, monster: wearer?.id, ...(actor !== undefined ? { crew: actor } : {}) };
        events.push(event, ...fires);
        if (showdown) { // it isn't on the table before it leaves the chain
          showdown.chain.push({ id: action.card, seat, card: id, monster: wearer?.id, source: -1, gear: -1, look, ...(actor !== undefined ? { crew: actor } : {}) });
          respond(match, seat);
        } else {
          event.gear = arrive(match, seat, id, look, wearer, event, events).id;
        }
        fireCharms(match, seat, "geared", events);
        fireMarks(match, seat, "played", id, events);
      } else {
        const event: GameEvent = { type: "play", seat, card: id, look, monster: target?.id, moon: action.moon, ...(actor !== undefined ? { crew: actor } : {}) };
        events.push(event, ...fires);
        if (card.showdown) {
          match.cast |= 1 << seat;
          side.brewed = 0;
        }
        side.tricks++;
        if (id !== "nocthra-leftovers") {
          side.spent = id;
          side.spentLook = look;
        }
        // one that would happen twice anyway keeps its echo
        const echoing = !side.echo && hasMark(side, id, "echoing"), twice = side.echo || echoing;
        side.echo = false;
        if (echoing) { useUp(side, id, "echoing"); }
        fireMarks(match, seat, "played", id, events);
        for (const m of allOf(match, seat)) { fire(match, "casting", m, events); }
        fireDockGears(match, seat, "casting", events);
        fireCharms(match, seat, "casting", events);
        const { showdown } = match;
        if (showdown) {
          for (const m of allOf(match, seat)) { fire(match, "reacting", m, events); }
          fireDockGears(match, seat, "reacting", events);
        }
        if (showdown) {
          showdown.chain.push({ id: action.card, seat, card: id, monster: target?.id, moon: card.aim === "moon" ? action.moon : undefined, source: -1, gear: -1, look, twice, ...(actor !== undefined ? { crew: actor } : {}) });
          respond(match, seat);
        } else {
          perform(match, seat, id, target, action.moon, twice && id !== "vitrix-echo", event, events);
        }
      }
    }
    settle(match, events);
  });
  return events;
}

/** Cleans up, lays out the next Gamble, and calls the showdown off once the chain is empty and only one side is left on the moon. */
function settle(match: Match, events: GameEvent[]) {
  cleanup(match, events);
  deal(match, events);
  const { showdown } = match;
  if (showdown && showdown.chain.length === 0 && !isContested(match, showdown.moon)) { match.showdown = null; }
  dropMoon(match, events);
}

function takeHits(match: Match, monsters: Monster[], total: number, events: GameEvent[]) {
  for (const m of monsters) {
    if (total <= 0) { break; }
    const amount = Math.min(total, powerOf(match, m) - m.damage + m.armor);
    hit(m, amount, events);
    total -= amount;
  }
}

/** Quickdraw: the first part of a clash. Both sides pick the strongest enemy there, and only then all of them shoot, at the same moment. */
export function drawFirst(match: Match, moon: number, events: GameEvent[]) {
  const shots = [match.turn, other(match.turn)].flatMap((seat) => {
    const [target] = byPower(match, at(match, moon, other(seat)));
    return target ? at(match, moon, seat).filter((m) => !m.dazed && quickdrawOf(match, m) > 0).map((m) => ({ monster: m.id, target, amount: quickdrawOf(match, m) })) : [];
  });
  for (const { monster, target, amount } of shots) {
    events.push({ type: "draw", monster, target: target.id, amount });
    hit(target, amount, events);
  }
  if (shots.length > 0) { cleanup(match, events); }
}

/**
 * Ends the showdown on this moon. Quickdraws come first. Power is both the damage a monster deals and what it takes to destroy it,
 * so the side with less in total is always wiped out, and equal sides both are. Only Shield, Armor and Daze can leave
 * both standing: then the attackers go back to their dock.
 */
export function clash(match: Match, moon: number): GameEvent[] {
  const events: GameEvent[] = [];
  const attackers = at(match, moon, match.turn);
  const defenders = at(match, moon, other(match.turn));
  drawFirst(match, moon, events);
  // who fell to a Quickdraw deals nothing any more
  const front = at(match, moon, match.turn), back = at(match, moon, other(match.turn));
  const offense = totalPower(match, moon, match.turn);
  const defense = totalPower(match, moon, other(match.turn));
  takeHits(match, back, offense, events);
  takeHits(match, front, defense, events);
  cleanup(match, events);
  for (const [side, enemies] of [[attackers, defenders], [defenders, attackers]]) {
    if (enemies.every((m) => match.monsters.includes(m))) { continue; }
    for (const m of side) {
      if (match.monsters.includes(m)) { fire(match, "killing", m, events); }
    }
  }
  cleanup(match, events);
  if (isContested(match, moon)) {
    for (const m of at(match, moon, match.turn)) { sendTo(match, m, DOCK); }
    events.push({ type: "standoff", moon });
    cleanup(match, events); // Power that only counted on the moon may have been all that kept one going
  }
  match.showdown = null;
  dropMoon(match, events);
  return events;
}

/** Ends the turn: captures, healing, and the win. */
export function finishTurn(match: Match): GameEvent[] {
  const events: GameEvent[] = [];
  while (match.bets.length > 0) { events.push(...rushBet(match)); }
  const seat = match.turn;
  const side = match.sides[seat];
  if (side.looking.length > 0) { pick(side, side.looking[0].id); } // time ran out before they picked
  match.moons.forEach((moon, i) => {
    if (match.winner !== -1 || at(match, i, seat).length === 0) { return; }
    if (moon.holder !== seat) { moon.reign = 0; }
    moon.holder = seat;
    if (moon.heldAtStart === seat) { return; }
    side.score++;
    events.push({ type: "capture", seat, moon: i });
    for (const m of at(match, i, seat)) { fire(match, "capturing", m, events); }
    fireDockGears(match, seat, "capturing", events);
    fireCharms(match, seat, "capturing", events);
    side.score = Math.min(side.goal, side.score);
    if (side.score >= side.goal || match.sudden) {
      match.winner = seat;
      match.winMoon = i;
    }
  });
  cleanup(match, events); // damage done by capturing, before survivors heal
  if (match.winner === -1) {
    for (const m of allOf(match, seat)) { fire(match, "turnEnd", m, events); }
    fireDockGears(match, seat, "turnEnd", events);
    fireCharms(match, seat, "turnEnd", events);
  }
  for (const m of match.monsters) {
    m.damage = 0;
    m.surge = 0;
    m.quick = 0;
    m.dazed = false;
    m.fate = FATES.none;
    if (m.owner === seat) { m.pinned = false; }
  }
  cleanup(match, events); // a Surge may have been all that kept a weakened monster going
  dropMoon(match, events);
  if (match.winner === -1 && !match.dark && match.round >= LAST_ROUND && seat !== match.first) {
    // A 7-7 standoff with a moon each is safe for both to sit on forever, so Power on the moons breaks ties.
    const strength = (s: number) => match.moons.reduce((sum, _, i) => sum + totalPower(match, i, s), 0);
    const lead = match.sides[0].score - match.sides[1].score || strength(0) - strength(1);
    if (lead === 0) { match.sudden = true; } else { match.winner = lead > 0 ? 0 : 1; }
  }
  if (match.winner === -1) {
    match.turn = other(seat);
    if (match.turn === match.first) { match.round++; }
  }
  return events;
}

/** What two who play together share. Whose turn it is has it. */
const SHARED = ["score", "goal", "charms", "polished", "marks", "lost", "lostLook", "fired"] as const;
function changePlaces(match: Match) {
  const { partner, sides: [side] } = match;
  for (const key of SHARED) { (partner as any)[key] = side[key]; }
  match.sides[0] = partner;
  match.partner = side;
  match.lead = 1 - match.lead;
}
/** Runs `job` with `crew` temporarily in `sides[0]` during a co-op showdown, keeping `lead` unchanged afterwards. */
function asCrew<T>(match: Match, seat: number, crew: number | undefined, job: () => T): T {
  const swap = seat === 0 && match.partner !== null && crew !== undefined && crew !== match.lead;
  if (swap) { changePlaces(match); }
  try { return job(); } finally { if (swap) { changePlaces(match); } }
}
/** One of two leaves in the middle of a match: the other goes on with everything that's theirs together, right now if it was the leaver's turn. */
export function leavePartner(match: Match, who: number) {
  if (!match.partner) { return; }
  if (match.lead === who) { changePlaces(match); }
  match.partner = null;
  match.lead = 0;
  match.bets = match.bets.filter((bet) => bet.crew !== who);
  for (const bet of match.bets) { delete bet.crew; }
  deal(match, []);
  if (match.showdown) {
    match.showdown.passed = 0;
    for (const item of match.showdown.chain) { delete item.crew; }
  }
}
/** The charms that also give the one who waits something as a fight begins: what's drawn and flipped is everyone's own. */
const FOR_BOTH = ["cup", "battery", "lamp-hollow", "spirit-pack"];

export function startTurn(match: Match): GameEvent[] {
  const events: GameEvent[] = [];
  const seat = match.turn;
  if (match.partner && seat === 0 && match.round > 1) { changePlaces(match); }
  const side = match.sides[seat];
  match.cast = 0;
  for (const s of match.partner ? [...match.sides, match.partner] : match.sides) {
    s.tricks = 0;
    s.echo = false;
    s.fired = [];
  }
  side.brewed = 0;
  if (match.dark && seat === 0 && match.round >= match.dark) {
    const foe = match.sides[1], amount = Math.min(foe.goal - foe.score, match.round - match.dark + 1);
    foe.score += amount;
    events.push({ type: "dark", amount });
    if (foe.score >= foe.goal) { match.winner = 1; return events; }
  }
  if (match.round === 1 && seat === match.first) { for (const s of [seat, other(seat)]) { fireCharms(match, s, "begin", events); } }
  if (match.partner && match.round === 1 && seat === 0) {
    changePlaces(match);
    for (const id of FOR_BOTH) { if (hasCharm(match.sides[0], id)) { CHARM_EFFECTS[id](match, 0, events); } }
    changePlaces(match);
  }
  const cap = heldBy(match, seat) >= 2 ? side.goal : holdCap(side);
  match.moons.forEach((moon, i) => {
    moon.heldAtStart = moon.holder;
    moon.shadow &= ~(1 << seat);
    if (moon.holder === seat && side.score < cap && !match.sudden) {
      side.score++;
      events.push({ type: "hold", seat, moon: i });
    }
  });
  const reign = reignOf(match);
  if (reign?.seat === seat) {
    const count = ++match.moons[DARK_MOON].reign;
    events.push({ type: "reign", seat, moon: DARK_MOON, count, of: reign.of });
    if (count >= reign.of) { match.winner = seat; match.winMoon = DARK_MOON; return events; }
  }
  if (side.score >= side.goal) { match.winner = seat; return events; }
  flip(side, CHANNEL);
  side.energy = flippedOf(side).length;
  for (const g of match.gears) { g.acts = 0; }
  for (const m of match.monsters) {
    actAgain(match, m); // on either player's turn, so a showdown Action works once in each
    if (m.owner !== seat) { continue; }
    m.tired = false;
    m.used = 0;
    fire(match, "turnStart", m, events);
  }
  fireDockGears(match, seat, "turnStart", events);
  draw(match, seat);
  if (match.partner && seat === 0) {
    flip(match.partner, CHANNEL);
    match.partner.energy = flippedOf(match.partner).length;
    draw(match, 0, match.partner);
  }
  fireCharms(match, seat, "turnStart", events);
  cleanup(match, events); // the same for Shell and Long Shadow
  dropMoon(match, events);
  deal(match, events);
  return events;
}

/** Plays out a showdown as if nobody did anything but pass. */
export function passThrough(match: Match) {
  while (match.showdown) {
    if (match.bets.length > 0) { rushBet(match); continue; }
    if (match.showdown.done) { clash(match, match.showdown.moon); } else { act(match, match.showdown.priority, { type: "pass" }); }
  }
}
