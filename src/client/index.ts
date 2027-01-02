import { ColyseusSDK, type Room } from "@colyseus/sdk";
import { Container, Graphics, Point, Rectangle, Sprite, type Text } from "pixi.js";
import type { default as server } from "../app.config.js";
import type { CafeState, SideState } from "../rooms/schema/CafeState.js";
import type { HomeState } from "../rooms/schema/HomeState.js";
import type { LobbyState } from "../rooms/schema/LobbyState.js";
import { CARDS, KEYWORDS, PLANETS, PLANET_IDS, TRIGGERS, isEquipment, recycled, type Card, type Cost, type PlanetId } from "../shared/cards.js";
import { MOONS } from "../shared/constants.js";
import {
  DOCK, at, movesLeft, powerOf, quickdrawOf, totalPower, activeSeat, actionOf, usesOf, gearUsesOf, equipUsesOf, playsOf, gearsOn, findGear, whyNot, whyNotCard, whyNotUse, whyNotUseGear, whyNotEquip, costOf, priceOf,
  type Action, type GameEvent, type Gear, type HandCard, type Match, type Touch, type Monster, type Showdown, hidden,
} from "../shared/rules.js";
import { CHARMS } from "../shared/charms.js";
import { LANTERNS } from "../shared/lanterns.js";
import { ENGRAVINGS, MARK_LIGHT, markOf } from "../shared/engravings.js";
import type { NightNews, NightOrder, NightReward, RunView } from "../shared/night.js";
import { STAMPS, deckToPlay, isCard, playable as playableDecks, type BoosterKind, type OwnProfile, type Reward, type Step } from "../shared/collection.js";
import { readLook, readWare } from "../shared/grading.js";
import { lessonHint, type Hint } from "../shared/lesson.js";
import { TACTICS, tacticHint } from "../shared/tactics.js";
import { FURNITURE, isOpen } from "../shared/furniture.js";
import { RING_SECONDS } from "../shared/home.js";
import { GUEST_NAMES, SIPS, type Drink } from "../shared/lobby.js";
import type { LiftView } from "../lift.js";
import { createAccount } from "./account.js";
import { createActionPanel, type ActionRow } from "./actions.js";
import { createBooster } from "./booster.js";
import { CARD_HEIGHT, CARD_WIDTH, createCardArt, type CardView } from "./cardArt.js";
import { CASE_EDGE } from "./wear.js";
import { createChat } from "./chat.js";
import { createChoice } from "./choice.js";
import { createCoach } from "./coach.js";
import { moveCard, overTable, restoreOrder, slotAt } from "./handOrder.js";
import { endpoint, inDiscord, markConnected } from "./endpoint.js";
import { preload } from "./creatures.js";
import { createDeckView } from "./deckView.js";
import { createFurnish, createRoomSettings } from "./furnish.js";
import { createRebuild } from "./rebuild.js";
import { createFurniturePictures } from "./furnitureTiles.js";
import { createGrading, type Graded } from "./grading.js";
import { createInventory } from "./inventory.js";
import { EMOTES } from "../shared/emotes.js";
import { createWardrobe } from "./wardrobe.js";
import { createGuide } from "./guide.js";
import { ordersLine, type OrdersNews } from "../shared/orders.js";
import { createPlayerCard } from "./playerCard.js";
import { createPortraits } from "./portraits.js";
import { createFriends, type FriendsTab } from "./friends.js";
import { createRegulars } from "./regulars.js";
import { createForecast, tellOf } from "./forecast.js";
import { isMuted, setBlocked, silenced, toggleMute } from "./silence.js";
import type { FriendsView } from "../shared/friends.js";
import { readRecap, type Recap } from "../shared/recap.js";
import { createMilestones } from "./milestones.js";
import { createInvite } from "./invite.js";
import { PLAY_ASK_SECONDS } from "../shared/together.js";
import type { PlayerCard } from "../shared/playerCard.js";
import { createHud } from "./hud.js";
import { createNight } from "./night.js";
import { createNightGate, type NightChoice } from "./nightGate.js";
import { createDoors, createLiftPanel, type Stop } from "./liftPanel.js";
import { createLoading } from "./loading.js";
import type { Target } from "./guests.js";
import { createMenu } from "./menu.js";
import { createGambles, type Gambler } from "./gambles.js";
import type { Bet } from "../shared/gambles.js";
import { createPlayedCards } from "./played.js";
import { RING, createReach, type Place, type Touched, type XY } from "./reach.js";
import { pointingOf, type Pointing, type SeenPointing } from "../shared/pointing.js";
import { createPlayLog } from "./playLog.js";
import { createEnemyHand } from "./enemyHand.js";
import { createScene, HOLD_Y } from "./scene.js";
import { audio } from "./sound.js";
import { THEIRS, TIMER_SECONDS } from "./soundConfig.js";
import { createSoundPanel } from "./soundPanel.js";
import { createCatalog } from "./store.js";
import { createUnpacking } from "./unpacking.js";
import { createShowdownPanel } from "./showdown.js";
import { castOf, spellIn } from "./spellLooks.js";
import { engravingMark, engravingWords, plainWords } from "./engravingSigns.js";
import { ALARM_SECONDS, COLORS, HURRY_SECONDS, frame, label, sideColor, explainGear, explainText, loadFont, termTags } from "./theme.js";
import { shapeOf, touchZoom } from "./screen.js";
import { createTrade, createTradeAsk } from "./trade.js";
import { TRADE_ASK_SECONDS, type TradeEnd, type TradeView } from "../shared/trading.js";
import { Button, createTooltip } from "./widgets.js";

const client = new ColyseusSDK<typeof server>(endpoint);
const loading = createLoading();
audio.allow();
const TOKEN = "moonhold-seat";
/** Hand cards on screen, before the window's own scale. */
const CARD_SCALE = 0.42;
/** A cost that's lower than printed. */
const CHEAPER = 0xa8f0a0;
/** The sign of monsters in Stealth. */
const STEALTH = 0x8f9cff;
/** What a damaged monster has left: a paler, yellower light than the amber of what can be used. */
const LIFE = 0xffec80;
/** The largest a card gets under a held finger. */
const TOUCH_SCALE = 1.6;
/** What a finger hides around its tip, in screen pixels. */
const FINGER = 60;
/** How far a finger can be from the middle of a small card over someone's head, in pixels. */
const PULL_REACH = 26;
/** The large one is on the left, where the café has no panels, unless the mouse is there: this wide it gets with its explanations. */
const PULL_LEFT = 540;

/** Storage can be blocked where the game is embedded; then a reload just loses the seat. */
function remember(token: string | null) {
  try {
    if (token) { sessionStorage.setItem(TOKEN, token); } else { sessionStorage.removeItem(TOKEN); }
  } catch { /* blocked */ }
}
function recall(): string | null {
  try { return sessionStorage.getItem(TOKEN); } catch { return null; }
}

/** What this browser keeps besides its key: the name in the café. Older versions kept two planets too. */
interface Regular { name?: string; planets?: PlanetId[]; night?: NightChoice; }
const REGULAR = "moonhold-regular";
function loadRegular(): Regular {
  try { return JSON.parse(localStorage.getItem(REGULAR)) ?? {}; } catch { return {}; }
}
function saveRegular(regular: Regular) {
  try { localStorage.setItem(REGULAR, JSON.stringify(regular)); } catch { /* blocked */ }
}

/** The Gamble that's being played, with "" for the cards that are face down. */
function betOf({ bet }: CafeState): Bet[] {
  if (!bet || bet.seat === -1) { return []; }
  const { crew, ...rest } = bet.toJSON() as Required<Bet>;
  return [{ ...rest, ...(crew === -1 ? {} : { crew }) }];
}

/** The shared rules work on plain data: this is the match as this player may see it. */
/** `waits` is for one of two in The Long Night while the other plays: at the bottom are always their own cards and energy, with the points of both. */
function readMatch(state: CafeState, seat: number, hand: HandCard[], looking: HandCard[], waits = false): Match {
  const own = ({ planets, energies, pile, energy, deck, spent, tricks, brewed, echo }: SideState) => ({ planets, energies, pile, energy, deck, spent, tricks, brewed, echo });
  return {
    round: state.round, turn: state.turn, first: state.first, sudden: state.sudden,
    winner: state.winner, winMoon: state.winMoon, cast: state.cast, dark: state.dark, nextId: 0, partner: null, lead: 0, bets: betOf(state), seed: 0,
    sides: [...state.sides].map((side, i) => (waits && i === seat ? { ...own(state.partner), fired: side.fired, score: side.score, goal: side.goal, lost: side.lost, charms: side.charms, polished: side.polished, marks: side.marks } : side)).map((side, i) => ({
      planets: [...side.planets] as PlanetId[],
      deck: Array.from({ length: side.deck }, () => ""),
      hand: i === seat ? hand : [],
      looking: i === seat ? looking : [],
      energies: [...side.energies], pile: [...side.pile], energy: side.energy, score: side.score, lost: side.lost, spent: side.spent, tricks: side.tricks, brewed: side.brewed, echo: side.echo, looks: {},
      goal: side.goal, charms: [...side.charms], polished: [...side.polished], marks: [...side.marks], fired: [...(side as SideState).fired ?? []],
    })),
    moons: [...state.moons].map(({ holder, heldAtStart, shadow }) => ({ holder, heldAtStart, shadow })),
    monsters: [...state.monsters.values()].map((m) => m.toJSON() as Monster),
    gears: [...state.gears.values()].map((g) => g.toJSON() as Gear),
    showdown: state.showdown.moon === -1 ? null : state.showdown.toJSON() as Showdown,
  };
}

/** The same match in the order of the rules, for forecasts. For two in The Long Night the one who plays comes first. */
function trueMatch(state: CafeState, seen: Match, seat: number, hand: HandCard[], looking: HandCard[], crew: number): Match {
  if (!state.night || !state.partner.name) { return seen; }
  const lead = crew !== state.lead, other = state.partner;
  const first = readMatch(state, seat, lead ? [] : hand, lead ? [] : looking);
  const both = first.sides[0];
  const partner = {
    ...both, planets: [...other.planets] as PlanetId[], deck: Array.from({ length: other.deck }, () => ""),
    hand: lead ? hand : [], looking: lead ? looking : [], energies: [...other.energies], pile: [...other.pile], energy: other.energy,
    spent: other.spent, tricks: other.tricks, brewed: other.brewed, echo: other.echo, fired: [...other.fired ?? []],
  };
  return { ...seen, sides: first.sides, partner, lead: state.lead };
}

interface HandSprite { id: number; card: string; look?: string; sprite: CardView; x: number; y: number; scale: number; price: { key: string; node: Container } | null; /** What's engraved on it. */ mark: { id: string; node: Container } | null; }
type PlayAction = Extract<Action, { type: "play" }>;
/** `side` is how fast it flies sideways. Damage numbers do, and land with a pop. */
interface Floater { text: Text; life: number; side: number; pop: number; }
/**
 * A held card. `x` and `y` are where it was taken, in UI units, and `off` is how far its middle was from there, so it keeps its place until it's moved.
 * `out` is over the table, not over the hand. `before` is the order the hand had.
 */
interface HeldCard { kind: "card"; card: HandSprite; x: number; y: number; off: number; out: boolean; before: HandSprite[]; }
type Drag = HeldCard | { kind: "monster"; id: number } | { kind: "gear"; id: number };

async function main() {
  await loading.step("Switching on the neon…", 0.5);
  await loadFont();
  const scene = await createScene((sound) => audio.play(sound));
  const { app } = scene;
  const art = createCardArt(app);

  // The UI is laid out in units that keep one size on any window
  const ui = new Container();
  const labels = new Container({ eventMode: "none" });
  const lines = new Graphics({ eventMode: "none" });
  const aim = new Graphics({ eventMode: "none" });
  /** Lines, rings and signs for who does something to whom. */
  const reach = createReach(aim, ({ monster, gear, moon }) => (monster !== undefined ? scene.pieceOnScreen(monster, 0.3) : gear !== undefined ? scene.gearOnScreen(gear, 0.1) : scene.moonOnScreen(moon)), () => ui.scale.x);
  const handLayer = new Container({ eventMode: "none" });
  const preview = new Container({ eventMode: "none", visible: false });
  const previewCard = art.view();
  /** How far the case of a graded card sticks out on each side, 0 without one. */
  const caseEdge = (look: string | undefined, scale: number) => (readLook(look)?.graded ? CASE_EDGE * scale : 0);
  const showPreview = (id: string, look: string | undefined, scale: number) => {
    previewCard.show(id, readLook(look));
    previewCard.scale.set(scale);
    previewCard.position.set((CARD_WIDTH * scale) / 2, (CARD_HEIGHT * scale) / 2);
    previewPrice.visible = false;
  };
  /** What the Gears of the enlarged monster give it, stacked cleanly under its card. */
  let slips: ReturnType<typeof art.gearSlip>[] = [], slipsKey = "";
  /** Shows them, or none for []. Returns how far they reach below a card of this scale. */
  function showSlips(gears: Gear[], look: string | undefined, scale: number): number {
    const key = gears.map((g) => g.card).join("|");
    if (key !== slipsKey) {
      for (const s of slips) { s.destroy({ children: true }); }
      slips = gears.map((g) => art.gearSlip(g.card));
      slipsKey = key;
      for (const s of slips) { preview.addChildAt(s, 0); }
    }
    if (!slips.length) { return 0; }
    let offset = 0;
    const base = CARD_HEIGHT * scale + caseEdge(look, scale);
    for (const s of slips) {
      s.scale.set(scale);
      s.position.set(0, base + offset);
      offset += s.tall * scale;
    }
    return offset;
  }
  const previewNote = label("", 17, { fontWeight: "700", wordWrap: true, wordWrapWidth: 230, lineHeight: 23, stroke: { color: COLORS.space, width: 6 } });
  /** What a card of the hand costs right now, over the preview's printed cost. */
  const previewPrice = new Container();
  let previewPriceKey = "";
  preview.addChild(previewCard, previewPrice, previewNote);
  /** Next to an enlarged card: what its trigger and keyword mean. */
  const terms = new Container({ eventMode: "none", visible: false });
  const termsBack = new Graphics();
  const termsText = label("", 16, { fontWeight: "600", wordWrap: true, wordWrapWidth: 220, lineHeight: 21, tagStyles: termTags(COLORS.lamp) });
  termsText.position.set(14, 11);
  terms.addChild(termsBack, termsText);
  const played = createPlayedCards(art);
  const gambles = createGambles(art, (action) => send(action));
  const playLog = createPlayLog(art), enemyHand = createEnemyHand(art);
  const over = new Container();
  let size = { width: 1280, height: 720 };
  const tooltip = createTooltip(over, () => size);

  let room: Room<any, CafeState> | null = null;
  let seat = 0;
  let hand: HandCard[] = [];
  let looking: HandCard[] = [];
  let match: Match | null = null;
  let connecting = false;
  /** In the room, or on the way there, as a spectator. `seat` is then whoever is shown at the bottom. */
  let watching = false;
  /** At the tutorial table: the next step. */
  let hint: Hint | null = null;
  /** The floor you're on: the café, the furniture store or a player's room. It stays connected during a match, so others see who sits where. */
  let floor: Room<any, LobbyState | HomeState> | null = null;
  let here: Stop = { to: "cafe" };
  /** In the lift, and what to do once you're out of it. */
  let riding = false, afterRide: (() => void) | null = null;
  /** Counts what the lift was asked for, like `ticket`. */
  let rideTicket = 0;
  /** Counts requests for a seat, so the answer to a cancelled one is recognized. */
  let ticket = 0;
  /** A table, null for whichever is free, while waiting for the floor to be connected. */
  let wanted: { table: number | null } | null = null;
  /** What to do on arriving somewhere. */
  let errand: Target | null = null;
  /** The way to the lift that goes on to the furniture store. */
  let toStore: Target | null = null;
  /** A pointer held on the floor keeps leading the way. */
  let leading = false, ledAt = 0;
  let hasWalked = false;
  /** What this player owns, as the server last told. */
  let profile: OwnProfile | null = null;
  /** The deck of this match. */
  let matchDeck: string[] = [];
  /** The deck chosen for the next match. */
  let nextDeck = 0;
  /** Asked for a booster, and waiting for it. */
  let opening = false;
  /** The booster on screen, or the last one that was, and whether all its cards are turned over. */
  let shownBooster = "", turnedOver = false;
  /** Just served at the cashier: what's next is playing, until you walk off. */
  let ordered = false;
  const keys = new Set<string>();
  const regular = loadRegular();
  let drag: Drag | null = null;
  let hovered: { card?: HandSprite; monster?: number; gear?: number } = {};
  let touch = matchMedia("(pointer: coarse)").matches;
  /** A card over the head of someone who opens a booster, that's shown large. A finger taps it, and it stays until the next tap. */
  let pull: { card: string; look: string; at: Point } | null = null;
  /** A finger that is down but not dragging yet, and where it landed (or slid onto another card). */
  let press: Point | null = null;
  /** The monster or Dock Gear whose Actions/Equip are open beside it, or, once `aiming`, whose target is being picked. */
  let acting: { monster?: number; gear?: number; row?: ActionRow; aiming: boolean } | null = null;
  /** The monster or Dock Gear a press began on, which is a click if it ends there. */
  let clicked: { monster?: number; gear?: number; x: number; y: number; time: number } | null = null;
  let lastPhase = "", lastTurn = -1, lastSeconds = -1;
  let time = 0;
  let dirty = false;
  /** Sent a pick, and waiting for the hand it brings. */
  let picked = false;
  /** When the last showdown ended: a late press of Pass must not end the turn. */
  let showdownEnd = -1;
  const pointer = new Point(-1, -1);
  const handSprites: HandSprite[] = [];
  /** What letting go or clicking here would do, worked out every frame. */
  let aimed: Action | null = null;
  /** What the others aim at right now. */
  let pointed: SeenPointing | null = null;
  /** What was last told about the own aim, and when. */
  let told = "", toldAt = 0;
  /** Cards and moves sent but not confirmed yet, so nothing snaps back while the server answers. */
  const pendingCards = new Map<number, number>();
  const pendingMoves = new Map<number, { to: number; from: number; until: number }>();
  const floaters: Floater[] = [];
  interface Wounds { root: Container; bar: Graphics; left: Text; }
  /** `jolt` is 1 just after taking damage: the number jumps. */
  const powers = new Map<number, { root: Container; text: Text; wounds: Wounds; trend: Graphics; note: Text; bolt: Graphics; armor: Container; bounty: Container; quick: Container; sign: Graphics; jolt: number }>();
  const gearBolts = new Map<number, Graphics>();
  /** Monsters a swarm is on its way to: their numbers don't change before it lands. */
  const struck = new Set<number>();
  const moonLabels = Array.from({ length: MOONS }, () => {
    const root = new Container({ visible: false });
    const back = new Graphics();
    const text = label("", 19, { fontWeight: "900" });
    text.anchor.set(0.5);
    root.addChild(back, text);
    labels.addChild(root);
    return { root, back, text, jolt: 0 };
  });
  /** The moon where monsters are clashing, until the damage arrives. */
  let clashing = -1;
  /** Who won the last clash, held back until the destroyed monsters have burst. */
  let verdict: { text: string; color: number; wait: number } | null = null;

  const sounds = createSoundPanel();
  const openSounds = () => { halt(); tooltip.hide(); sounds.open(); };
  const portraits = createPortraits(app);
  const forecast = createForecast();
  labels.addChild(forecast.root);
  let recapText = "", recapNow: Recap | null = null, talkAt = 0;
  const hud = createHud(tooltip, art, portraits, {
    nextRegular: () => room?.send("nextRegular"),
    friend: () => room?.send("friendAfter"),
    pickDeck: (id) => { room?.send("pickDeck", { id }); nextDeck = id; },
    talk(line) {
      if (!room || watching || time < talkAt) { return; }
      talkAt = time + 2.6;
      room.send("talk", { line });
    },
    sound: openSounds,
    endTurn: () => { tooltip.hide(); if (watching) { leaveTable(); } else { endTurn(); } },
    leave: leaveTable,
    rematch: () => room?.send("rematch"),
    browse: () => {
      if (!match) { return; }
      if (room.state.night) { drag = null; hovered = {}; tooltip.hide(); return night.browse(match.sides[seat].deck.length); }
      browse({ deck: matchDeck, left: match.sides[seat].deck.length, energy: match.sides[seat].energies });
      showTurn();
    },
  });
  const night = createNight(art, tooltip, {
    travel: (lane) => room?.send("travel", { lane }),
    decide: (pick, what) => room?.send("decide", { pick, what }),
    look: (key) => room?.send("eyes", { key }),
    tell: (text) => say(text, COLORS.lamp),
    leave: leaveTable,
    sound: openSounds,
    begin: () => { dirty = true; if (match && canAct()) { say("Your turn", sideColor(true)); } },
  });
  const gate = createNightGate(art, tooltip, regular.night, {
    ask: () => floor?.send("night"),
    go: goNight,
    seek: (start) => floor?.send("nightSeek", start ?? { stop: true }),
    join: (partner, start) => goNight({ ...start, partner } as NightOrder, "nightJoin"),
    together: (wait) => floor?.send("nightTogether", wait ? {} : { stop: true }),
    watch: (id) => follow("nightWatch", { id }),
    giveUp: (which) => floor?.send("nightOver", { [which]: true }),
    remember: (choice) => { regular.night = choice; saveRegular(regular); },
  });
  const saved = Array.isArray(regular.planets) ? regular.planets.filter((id) => PLANET_IDS.includes(id)).slice(0, 2) : [];
  const menu = createMenu(tooltip, saved, {
    act: () => use(usable()),
    second: () => (here.to === "cafe" ? order("cappuccino") : startFurnishing()),
    sip: () => floor?.send("sip"),
    drop: () => floor?.send("drop"),
    browse: () => browse(null),
    inventory: () => openInventory(),
    milestones: () => openMilestones(),
    wardrobe: () => openWardrobe(),
    emote: (emote) => floor?.send("emote", emote),
    trade: (view) => browse(null, "trade", view),
    starter: (planets) => {
      floor?.send("starter", { planets });
      scene.lobby.remark(`${planets.map((id) => PLANETS[id].name).join(" and ")}, enjoy!`);
    },
    booster: openBooster,
    account: () => { halt(); tooltip.hide(); account.open(); },
    sound: openSounds,
    cancel: leaveTable,
    wait: (bot) => { tooltip.hide(); room?.send("wait", { bot }); },
    pickDeck: (id) => { nextDeck = id; room?.send("pickDeck", { id }); },
    regulars() {
      if (room?.state.phase !== "waiting") { return; }
      tooltip.hide();
      room.send("regular", { browse: true });
      regulars.open(profile?.regulars ?? []);
    },
    friends: () => openFriends(),
  });
  const guide = createGuide(tooltip, {
    go: followStep,
    swap: (id) => floor?.send("swapOrder", { id }),
    hide: (hidden) => {
      if (!profile) { return; }
      setProfile({ ...profile, guide: { ...profile.guide, hidden } });
      floor?.send("guide", { hidden });
    },
  });
  const coach = createCoach(leaveTable);
  hud.root.addChild(coach.root);
  const chat = createChat(app.canvas, {
    say: (text) => { floor?.send("chat", text); return floor !== null; },
    typing: (on) => floor?.send("typing", on),
    opened: () => { if (keys.size) { halt(); } tooltip.hide(); },
    stay: () => menu.root.visible,
  });
  /** Something else is open over the café or the match. */
  const covered = () => deckView.isOpen() || booster.isOpen() || grading.isOpen() || account.isOpen() || sounds.isOpen() || trade.isOpen() || lift.isOpen() || catalog.isOpen() || unpacking.isOpen() || inventory.isOpen() || milestones.isOpen() || invite.isOpen() || friends.isOpen() || regulars.isOpen() || wardrobe.isOpen() || settings.isOpen() || rebuild.isOpen() || night.isOpen() || gate.isOpen() || riding;
  /** Always there, but under the screens that cover everything it only shows while you write. */
  function placeChat() {
    if (chat.isOpen() && account.isOpen()) { chat.close(); }
    const scale = ui.scale.x, playing = hud.root.visible;
    if (trade.isOpen() && !account.isOpen() && !sounds.isOpen()) {
      // you can talk about it meanwhile
      const { left, bottom, width, logHeight } = trade.chatSpot();
      chat.place({ left: left * scale, width: width * scale, bottom: touch && chat.isOpen() ? null : bottom * scale, logHeight: logHeight * scale, font: Math.max(13, 15 * scale), faint: false });
      return chat.show(true);
    }
    const left = 16 * scale, width = Math.min(app.screen.width - left * 2, playing ? Math.max(170, 212 * scale) : Math.max(240, 320 * scale));
    const bottom = playing ? hud.chatBottom(size.height) : rebuild.isOpen() ? rebuild.height() + 12 : furnish.isOn() ? furnish.height() + 12 : menu.chatBottom((left + width) / scale);
    chat.place({
      left, width,
      bottom: touch && chat.isOpen() ? null : bottom * scale,
      logHeight: playing ? Math.max(52, 104 * scale) : Math.max(100, 170 * scale),
      font: playing ? Math.max(13, 15 * scale) : Math.max(14, 16 * scale),
      faint: playing, // your planets lie behind it
    });
    // a card shown large goes before it
    const box = chat.bounds();
    const behind = (playing ? [preview, terms, played.root, hud.after] : [preview, terms]).some((card) => {
      if (!card.visible) { return false; }
      const { left, right, top, bottom } = card.getBounds();
      return left < box.right && right > box.left && top < box.bottom && bottom > box.top;
    });
    let under = false;
    if (!playing && playerCard.root.visible) {
      const { left, right, top, bottom } = playerCard.root.getBounds();
      under = left < box.right && right > box.left && top < box.bottom && bottom > box.top;
    }
    chat.show(!riding && (chat.isOpen() || (!covered() && !behind && !under)));
  }
  /** In the units of the interface. */
  const chatArea = () => {
    const { top, right } = chat.bounds();
    return { top: top / ui.scale.y, right: right / ui.scale.x, writes: chat.isOpen() };
  };
  function leaveTable() { const old = room; backToMenu(); old?.leave(); }
  const choice = createChoice(art, (card) => {
    send({ type: "pick", card });
  });
  const actionPanel = createActionPanel((row) => {
    const current = acting;
    acting = null;
    dirty = true;
    hovered = {};
    if (!current || !match) { return; }
    if (row.kind === "equip") {
      if (row.gearId !== null) { acting = { gear: row.gearId, row, aiming: true }; }
      return;
    }
    const card = CARDS[row.id];
    if (!card?.action) { return; }
    if (row.gearId !== null) {
      if (card.action.aim === "table") { send({ type: "activate", gear: row.gearId }); }
      else { acting = { monster: current.monster, gear: row.gearId, row, aiming: true }; }
    } else if (current.monster !== undefined) {
      if (card.action.aim === "table") { send({ type: "activate", monster: current.monster }); }
      else { acting = { monster: current.monster, row, aiming: true }; }
    }
  });
  /** Returns whether the server is there to hear it. */
  function tellFloor(type: "deck" | "deleteDeck", data: object): boolean {
    if (!floor) { say("Reconnecting… Try again in a moment", COLORS.danger); }
    floor?.send(type, data);
    return floor !== null;
  }
  const deckView = createDeckView(art, {
    save: (deck) => tellFloor("deck", deck),
    remove: (id) => tellFloor("deleteDeck", { id }),
    buy: (ware) => floor?.send("buy", { ware }),
    sell: (card, ids) => floor?.send("sell", { card, ids }),
    grade: (card, id) => floor?.send("grade", { card, id }),
    say: (text, color) => say(text, color),
  });
  const grading = createGrading(art);
  const booster = createBooster(art, {
    ripped: () => floor?.send("ripPack"),
    shown: (index) => floor?.send("turnCard", { index }),
    closed: () => floor?.send("putPackAway"),
    again: openBooster,
    turned: () => { turnedOver = true; floor?.send("opened", { id: shownBooster }); },
    done: () => { ordered = true; menu.showFloor(); say("Put your new cards in your deck", COLORS.teal); },
  });
  const pictures = createFurniturePictures(app);
  const trade = createTrade(art, pictures, {
    offer: (offer) => floor?.send("tradeOffer", offer),
    ready: (rev, ready) => floor?.send("tradeReady", { rev, ready }),
    leave: () => { if (floor) { floor.send("tradeLeave"); } else { trade.close(); } },
  });
  const tradeAsk = createTradeAsk({
    answer(guest, yes) {
      if (yes) { deckView.hide(); if (menu.ordering()) { menu.showFloor(); } halt(); }
      floor?.send("tradeAnswer", { guest, yes });
    },
  });
  /** The guest that was clicked, or null: then it's whoever stands next to you. And who was asked last, until when they can answer. */
  let tapped: string | null = null, asked: { guest: string; until: number } | null = null;
  /** The guest whose player card is open or requested, or null. */
  let inspected: string | null = null;
  const guestName = (guest: string) => floor?.state?.guests?.get(guest)?.name ?? "";
  const playerCard = createPlayerCard(portraits, art, tooltip, {
    name: () => openFriends("name"),
    bond: (guest) => ({ relation: friends.view().here[guest]?.relation ?? "", muted: isMuted(guestName(guest)) }),
    friend(guest) {
      const bond = friends.view().here[guest];
      if (bond?.relation === "incoming") { floor?.send("friendAnswer", { id: bond.id, yes: true }); } else if (!bond) { floor?.send("friendAsk", { guest }); }
    },
    mute(guest) { const name = guestName(guest); if (name) { toggleMute(name); say(isMuted(name) ? `${name} is muted` : `${name} can be heard again`, COLORS.muted); } },
    block(guest) {
      const bond = friends.view().here[guest];
      if (bond?.relation === "blocked") { floor?.send("unblock", { id: bond.id }); } else { floor?.send("block", { guest }); }
    },
    close() { inspected = null; },
    visit(homeId) {
      inspected = null;
      tapped = null;
      floor?.send("ride", { home: homeId, ticket: ++rideTicket });
    },
    milestones: () => openMilestones(),
    invite() {
      if (!floor) { return say("Reconnecting… Try again in a moment", COLORS.danger); }
      halt();
      errand = null;
      tooltip.hide();
      invite.open();
    },
    play(guest) {
      if (!floor?.state.guests.get(guest)) { return; }
      say(`Asked ${floor.state.guests.get(guest).name} for a match`, COLORS.teal);
      floor.send("playAsk", { guest });
    },
  });
  const milestones = createMilestones({ claim: (id) => floor?.send("claimMilestone", { id }), wear: (id) => floor?.send("wearTitle", { id }) });
  function openMilestones() {
    if (!profile?.starter) { return say("Get your free cards from the cashier first", COLORS.lamp); }
    halt();
    errand = null;
    tooltip.hide();
    closePlayerCard();
    milestones.open();
  }
  const invite = createInvite({ code: () => floor?.send("invite"), join: (code) => { if (floor) { floor.send("joinFriend", { code }); } else { invite.refused("Reconnecting…"); } } });
  const playAsk = createTradeAsk({ answer: (guest, yes) => { if (yes) { halt(); } floor?.send("playAnswer", { guest, yes }); } }, { asks: "wants to play a match", yes: "Play", no: "Not now", seconds: PLAY_ASK_SECONDS });
  const regulars = createRegulars(portraits, { play: (id) => room?.send("regular", { id }), closed: () => room?.send("regular", { browse: false }) });
  const friends = createFriends(portraits, {
    goTo(id, play) {
      if (!floor) { return say("Reconnecting… Try again in a moment", COLORS.danger); }
      const friend = friends.view().friends.find((one) => one.id === id);
      friends.close();
      goingTo = play ? friend?.name ?? "" : "";
      floor.send("goToFriend", { id, play, ticket: ++rideTicket });
    },
    answer: (id, yes) => { friendAsk.remove(id); floor?.send("friendAnswer", { id, yes }); },
    remove: (id) => floor?.send("friendRemove", { id }),
    block: (id) => floor?.send("block", { id }),
    unblock: (id) => floor?.send("unblock", { id }),
    rename: (name) => floor?.send("nickname", { name }),
    invite: () => invite.open(),
  });
  /** The friend a match is to be asked of once you're there. */
  let goingTo = "";
  function openFriends(tab?: FriendsTab) {
    if (!floor) { return say("Reconnecting… Try again in a moment", COLORS.danger); }
    halt();
    errand = null;
    tooltip.hide();
    closePlayerCard();
    friends.setName(profile?.nickname ?? "", guestName(floor.sessionId));
    floor.send("friends");
    friends.open(tab);
  }
  const friendAsk = createTradeAsk({ answer: (id, yes) => { if (yes) { floor?.send("friendAnswer", { id, yes }); } } }, { asks: "wants to be your friend", yes: "Yes", no: "Later", seconds: 20 });
  function setFriends(next: FriendsView) {
    const before = friends.view();
    friends.set(next);
    menu.setRequests(next.incoming.length);
    for (const { id } of before.incoming) { if (!next.incoming.some((one) => one.id === id)) { friendAsk.remove(id); } }
    setBlocked(Object.entries(next.here).filter(([, { relation }]) => relation === "blocked").map(([guest]) => guestName(guest)).filter(Boolean));
    playerCard.refresh();
  }
  /** A friend whose player card opens once you're off the ride. */
  let friendDue: string | null = null;
  function inspectGuest(guest: string) {
    inspected = guest;
    floor?.send("playerCard", { guest });
  }
  function closePlayerCard() {
    inspected = null;
    playerCard.hide();
  }
  const tradeButton = new Button("", 178, 44, "primary", () => askToTrade());
  tradeButton.visible = false;
  const partner = () => (tapped && scene.floor().free(tapped) ? tapped : scene.floor().neighbor());
  function askToTrade() {
    const guest = walking() && scene.floor().free() ? partner() : null;
    if (!guest || asked) { return; }
    if (!profile?.starter) { return say("Get your free cards from the cashier first", COLORS.lamp); }
    asked = { guest, until: time + TRADE_ASK_SECONDS };
    floor?.send("tradeAsk", { guest });
  }
  /** The button over the head of someone you could trade with. */
  function placeTradeButton() {
    if (asked && time > asked.until) { say(`${scene.floor().speaker(asked.guest)?.name ?? "They"} didn't answer`, COLORS.muted); asked = null; }
    const guest = walking() && scene.floor().free() ? asked?.guest ?? partner() : null, at = guest && scene.floor().overHead(guest);
    tradeButton.visible = !!at;
    if (!at) { return; }
    tradeButton.set(asked ? "Asked them…" : touch ? "Trade" : "Trade (F)", !asked);
    const zoom = touchZoom(size.width, size.height, ui.scale.x);
    tradeButton.scale.set(zoom);
    tradeButton.position.set(Math.max(8, Math.min(size.width - 186 * zoom, at.x - 89 * zoom)), Math.max(8, at.y - 48 * zoom));
  }
  /** Sends the guest out that you clicked, in a room of your own. It asks once more. */
  const outButton = new Button("", 124, 40, "quiet", () => {
    if (!tapped) { return; }
    if (sure !== tapped) { sure = tapped; return; }
    floor?.send("sendOut", { guest: tapped });
    tapped = null;
  });
  outButton.visible = false;
  let sure: string | null = null;
  function placeOutButton() {
    const at = tapped && isHost() && walking() && !furnish.isOn() ? scene.floor().overHead(tapped) : null;
    outButton.visible = !!at;
    if (!at) { sure = null; return; }
    if (sure !== tapped) { sure = null; }
    outButton.set(sure ? "Sure?" : "Send out");
    const zoom = touchZoom(size.width, size.height, ui.scale.x), above = tradeButton.visible && scene.floor().free(tapped) ? tradeButton.y : at.y - 4 * zoom;
    outButton.scale.set(zoom);
    outButton.position.set(Math.max(8, Math.min(size.width - 132 * zoom, at.x - 62 * zoom)), Math.max(8, above - 46 * zoom));
  }
  function openBooster(planet: BoosterKind) {
    if (opening) { return; }
    if (!floor) { say("Reconnecting…", COLORS.danger); return; }
    opening = true;
    floor.send("booster", { planet, known: Object.keys(CARDS) });
  }
  /** Shows a booster that's paid for as soon as nothing is in the way: right away, or after a lost connection, a reload or a match. */
  function showUnopened() {
    const next = profile?.unopened;
    if (!next || next.id === shownBooster || !floor || room || connecting || loading.isOpen()) { return; }
    if (deckView.isOpen() || account.isOpen() || trade.isOpen() || furnish.isOn() || unpacking.isOpen() || riding || (booster.isOpen() && !turnedOver)) { return; }
    if (booster.isOpen() && !opening) { return; } // bought elsewhere: it comes after "Done"
    if (!next.pulls.every(({ card }) => isCard(card))) { return; } // this page is older than the card
    halt();
    errand = null;
    tooltip.hide();
    if (opening) { audio.play("register"); }
    opening = false;
    turnedOver = false;
    shownBooster = next.id;
    floor.send("holdPack", { id: next.id }); // so the others can watch
    booster.show(next.planet, next.pulls, profile.cards, menu.canOpen(next.planet));
  }
  /** The lift goes where you like, and opens a panel for that. */
  const lift = createLiftPanel({
    ask: (search, page) => floor?.send("lift", { search, page }),
    go(stop) {
      if (stop.to === "home") { floor?.send("ride", { home: stop.home, ticket: ++rideTicket }); return; }
      ride(stop);
    },
    make: (layout, name) => floor?.send("newHome", { layout, name, ticket: ++rideTicket }),
    stopRinging: () => { rideTicket++; floor?.send("stopRinging"); },
  });
  const doors = createDoors();
  /** Furniture that's ordered, how many of it there were before, and when to stop waiting for it. */
  let ordering: { kind: string; had: number; until: number } | null = null;
  function buyPiece(kind: string) {
    if (ordering) { return; }
    if (!floor || !profile) { say("Reconnecting…", COLORS.danger); unpacking.ready(); return; }
    ordering = { kind, had: profile.furniture[kind] ?? 0, until: time + 8 };
    catalog.wait(true);
    floor.send("buyPiece", { kind });
  }
  /** It isn't coming, or it's here. */
  function endOrder() { ordering = null; catalog.wait(false); unpacking.ready(); }
  /** Once the server has written it down, the parcel is here. */
  function deliver() {
    if (!ordering || (profile.furniture[ordering.kind] ?? 0) <= ordering.had) { return; }
    const { kind } = ordering;
    endOrder();
    audio.play("register");
    scene.home.remark(`${FURNITURE[kind].name}, enjoy!`);
    // closed it meanwhile: it's in the inventory all the same
    if (catalog.isOpen()) { tooltip.hide(); unpacking.show(kind, profile.furniture[kind], profile.coins); }
  }
  const catalog = createCatalog(pictures, buyPiece);
  const unpacking = createUnpacking(app, { again: buyPiece, done() {} });
  const inventory = createInventory(pictures, (kind) => { startFurnishing(); if (furnish.isOn()) { furnish.take(kind); } });
  const wardrobe = createWardrobe(app, { save: (look) => floor?.send("look", { ...look, buy: true }), closed() {} });
  const furnish = createFurnish(scene.home.grid, pictures, {
    send: (type, data) => floor?.send(type, data),
    say: (text, color) => say(text, color),
    settings() { const now = floor?.state as HomeState; if (now?.name) { settings.open(now); } },
    done: () => stopFurnishing(),
  });
  const settings = createRoomSettings({
    change: (data) => floor?.send("changeHome", data),
    rebuild() { furnish.cancel(); furnish.hide(true); rebuild.open(); },
    remove: () => floor?.send("deleteHome"),
  });
  const rebuild = createRebuild(app, scene.home.building, {
    build: (part, kind, buy) => floor?.send("rebuild", { part, kind, buy }),
    color: (part, id) => floor?.send("changeHome", { [part]: id }),
    closed: () => furnish.hide(false),
  });
  /** Someone rings at your room. */
  const bell = createTradeAsk({ answer: (ring, yes) => floor?.send("letIn", { ring, yes }) }, { asks: "is at the door", yes: "Let them in", no: "Not now", seconds: RING_SECONDS });
  function startFurnishing() {
    if (furnish.isOn() || !isHost()) { return; }
    halt();
    errand = null;
    tooltip.hide();
    menu.showNothing();
    furnish.start(touch);
  }
  function openInventory() {
    halt();
    errand = null;
    tooltip.hide();
    inventory.open(isHost());
  }
  function openWardrobe() {
    if (!profile) { return; }
    halt();
    errand = null;
    tooltip.hide();
    wardrobe.open();
  }
  function stopFurnishing() {
    if (!furnish.isOn()) { return; }
    settings.close();
    rebuild.close();
    furnish.stop();
    if (!room && !connecting) { menu.showFloor(); }
  }
  const account = createAccount((type, data) => {
    // who plays can't change during a match
    if (type === "discord" && (!floor || room || connecting)) { signInDue = inDiscord; return false; }
    floor?.send(type, data);
    return floor !== null;
  });
  /** Inside Discord, sign in as soon as you're on the floor. The loading screen waits a while for it. */
  let signInDue = inDiscord;
  let signingIn = signInDue;
  async function signInAlone() {
    signInDue = false;
    if (!account.signsInAlone()) { signingIn = false; return; }
    if (loading.isOpen()) { loading.step("Signing in with Discord…", 0.95); }
    // the first time Discord asks a question, which may be left open
    setTimeout(() => { signingIn = false; }, 10_000);
    const problem = await account.signIn();
    if (problem && !signInDue) { signingIn = false; say(`${problem}. You're a guest for now`, COLORS.danger); }
  }
  /** The stock last shown, to notice when it changes. */
  let stockShown = "";
  function showStock(state: LobbyState) {
    const stock: Record<string, number> = {};
    state.stock?.forEach((count, id) => { if (isCard(readWare(id)?.card)) { stock[id] = count; } });
    const key = JSON.stringify(stock);
    if (key === stockShown) { return; }
    stockShown = key;
    scene.lobby.setStock(stock);
    deckView.setStock(stock);
  }
  function setProfile(next: OwnProfile) {
    profile = next;
    menu.setProfile(next);
    guide.set(next);
    deckView.setProfile(next);
    trade.setProfile(next);
    account.set(next);
    lift.setProfile(next);
    catalog.setProfile(next);
    deliver();
    inventory.setProfile(next);
    milestones.setProfile(next);
    friends.setName(next.nickname ?? "", floor ? guestName(floor.sessionId) : "");
    if (room?.state?.phase === "over") { dirty = true; }
    wardrobe.setProfile(next);
    furnish.setProfile(next);
    rebuild.setProfile(next);
    gate.setProfile(next);
    if (inspected && inspected === floor?.sessionId && walking()) { floor.send("playerCard", { guest: inspected }); }
    // the server missed that it was opened
    if (turnedOver && next.unopened?.id === shownBooster) { floor?.send("opened", { id: shownBooster }); }
  }
  function browse(...deck: Parameters<typeof deckView.show>) {
    halt();
    errand = null;
    drag = null;
    press = null;
    hovered = {};
    tooltip.hide();
    noticeTime = 0;
    deckView.show(...deck);
  }
  const isTimed = (state: CafeState) => !state.lesson && !state.night && ![...state.sides].some((side) => side.bot);
  function showTurn() {
    const mine = canAct(), clocked = isTimed(room.state);
    deckView.setStatus(clocked ? `${mine ? "Your move" : "Their move"}, ${room.state.seconds}s` : (mine ? "Your move" : "Their move"), clocked && room.state.seconds < ALARM_SECONDS ? COLORS.danger : sideColor(mine));
  }
  scene.lobby.furnish(art);
  scene.home.setPictures(scene.lobby.pictures);
  scene.layBacks(art);
  const showdownPanel = createShowdownPanel(tooltip, art);
  hud.root.addChildAt(showdownPanel.root, 0);
  ui.addChild(scene.lobby.labels, scene.home.labels, tradeButton, outButton, labels, choice.root, gambles.dim, enemyHand.root, hud.root, playLog.root, hud.talk.menu, handLayer, played.root, gambles.root, playLog.reader, menu.root, guide.root, playerCard.root, preview, terms, actionPanel.root, night.root, deckView.root, grading.root, booster.root, trade.root, furnish.root, lift.root, catalog.root, unpacking.root, inventory.root, milestones.root, friends.root, regulars.root, invite.root, wardrobe.root, wardrobe.dialog, settings.root, rebuild.root, gate.root, tradeAsk.root, playAsk.root, friendAsk.root, bell.root, over, doors.root);
  app.stage.addChild(lines, ui, aim, forecast.front);

  function layout() {
    const { width, height } = app.screen;
    const scale = Math.max(0.5, Math.min(1.7, Math.min(width / 1180, height / 720)));
    ui.scale.set(scale);
    forecast.front.scale.set(scale);
    size = { width: width / scale, height: height / scale };
    app.stage.hitArea = new Rectangle(0, 0, width, height);
    menu.layout(size.width, size.height, scale);
    scene.lobby.layout(size.width, size.height, scale);
    scene.home.layout(size.width, size.height, scale);
    hud.layout(size.width, size.height, scale);
    night.layout(size.width, size.height, scale);
    deckView.layout(size.width, size.height, scale);
    booster.layout(size.width, size.height, scale);
    grading.layout(size.width, size.height, scale);
    trade.layout(size.width, size.height, scale);
    for (const ask of [tradeAsk, playAsk, friendAsk, bell]) { ask.place(size.width, size.height, scale); }
    for (const each of [furnish, rebuild, lift, catalog, unpacking, inventory, milestones, invite, friends, regulars, wardrobe, settings, gate]) { each.layout(size.width, size.height, scale); }
    doors.layout(size.width, size.height);
    showdownPanel.root.position.set(16, size.width < 960 ? 192 + hud.below() : 112); // below the score on phones
    // the log goes between the buttons and the turn, the enemy's cards beside their name
    const zoom = touchZoom(size.width, size.height, scale), narrow = size.width < 960, spot = hud.handSpot(size.width), top = narrow ? spot.y + 70 : size.width < 1270 && !watching ? 122 : size.width < 1160 ? 122 : 74;
    playLog.layout(size.width - 20, top, (narrow ? size.height * 0.56 : size.height * 0.5) - 106 - top, zoom, size.width, size.height);
    enemyHand.root.position.copyFrom(spot);
    enemyHand.root.scale.set(narrow ? 1.35 : Math.min(1, (size.width - 1010) / 190));
  }
  layout();
  app.renderer.on("resize", layout);

  // ---------------------------------------------------------------- connection

  /** What's open on a floor goes when you leave it. */
  function leaveFloor() {
    leaveOpen();
    bell.clear();
    playAsk.clear();
    friendAsk.clear();
    friends.set({ friends: [], incoming: [], blocked: [], here: {} });
    menu.setRequests(0);
    setBlocked([]);
    friendDue = null;
    tapped = asked = null;
    closePlayerCard();
    scene.lobby.sync(null, "");
    scene.home.sync(null, "");
  }
  function leaveOpen() {
    stopFurnishing();
    closePlayerCard();
    lift.done();
    endOrder();
    unpacking.hide();
    catalog.close();
    inventory.close();
    milestones.close();
    invite.close();
    friends.close();
    wardrobe.close();
    settings.close();
    gate.close();
  }

  /** Everything over the café goes, for something that can't wait. */
  function closeAll() {
    halt();
    errand = null;
    leading = false;
    tooltip.hide();
    leaveOpen();
    trade.close();
    tradeAsk.clear();
    playAsk.clear();
    rebuild.close();
    deckView.hide();
    if (booster.isOpen()) { booster.hide(); }
    grading.hide();
    account.close();
    sounds.close();
  }

  /** From now on you're there. */
  function arrive(joined: Room<any, any>, stop: Stop) {
    const old = floor;
    floor = joined;
    if (old) { trade.close(); tradeAsk.clear(); leaveFloor(); old.leave(); }
    here = stop;
    scene.goTo(stop.to === "cafe");
    audio.setMusic(stop.to === "home" ? "home" : "cafe");
    if (stop.to === "cafe") { menu.setTitle("Moonfall"); }
    const current = () => floor === joined;
    joined.reconnection.minUptime = 0;
    joined.onStateChange((state: LobbyState | HomeState) => {
      if (!current()) { return; }
      account.offerDiscord(state.discord);
      if ("pieces" in state) {
        scene.home.sync(state, joined.sessionId);
        menu.setTitle(state.name);
        if (here.to === "home") { here = { to: "home", home: state.id }; }
      } else {
        scene.lobby.sync(state, joined.sessionId);
        showStock(state);
        gate.setUnderway([...state.nights?.entries() ?? []].map(([id, { name, level, daily, stop, light, most, foe }]) => ({ id, name, level, daily, stop, light, most, foe })));
        gate.setSeekers([...state.seekers?.entries() ?? []].map(([id, { name, planet, level }]) => ({ id, name, planet, level, own: id === joined.sessionId })));
      }
      const { name } = state.guests.get(joined.sessionId) ?? {};
      if (GUEST_NAMES.includes(name) && name !== regular.name) { regular.name = name; saveRegular(regular); }
      if (friends.isOpen() && name) { friends.setName(profile?.nickname ?? "", name); }
      if (inspected) {
        const target = state.guests.get(inspected);
        if (!target) { closePlayerCard(); } else { playerCard.syncGuest(target); }
      }
    });
    joined.onMessage("profile", (next: OwnProfile) => { if (current()) { setProfile(next); } });
    joined.onMessage("playerCard", (card: PlayerCard) => {
      if (!current() || card.guest !== inspected || !walking()) { return; }
      const homeId = here.to === "home" ? (joined.state as HomeState)?.id ?? "" : "";
      playerCard.show(card, { self: card.guest === joined.sessionId, homeId });
    });
    joined.onMessage("denied", (reason: string) => { if (friends.isOpen() && friends.refused(reason)) { return; } opening = false; endOrder(); furnish.denied(); rebuild.denied(); if (!room) { say(reason, COLORS.danger); } });
    joined.onMessage("graded", (graded: Graded) => { if (!room && !connecting) { grading.show(graded); } });
    joined.onMessage("tradeAsk", ({ guest, name }: { guest: string; name: string }) => { if (!room && !connecting) { tradeAsk.add(guest, name); } });
    joined.onMessage("tradeAskOver", ({ guest }: { guest: string }) => tradeAsk.remove(guest));
    joined.onMessage("tradeRefused", ({ guest, reason }: { guest: string; reason: string }) => {
      if (asked?.guest === guest) { asked = null; }
      tradeAsk.remove(guest);
      if (!room) { say(reason, COLORS.lamp); }
    });
    joined.onMessage("trade", (view: TradeView) => {
      asked = null;
      tapped = null;
      closePlayerCard();
      tradeAsk.clear();
      if (room || connecting) { joined.send("tradeLeave"); return; }
      if (!trade.isOpen()) { stopFurnishing(); lift.close(); unpacking.hide(); catalog.close(); inventory.close(); milestones.close(); invite.close(); friends.close(); friendAsk.clear(); wardrobe.close(); halt(); errand = null; tooltip.hide(); deckView.hide(); if (menu.ordering()) { menu.showFloor(); } }
      trade.show(view);
    });
    joined.onMessage("tradeEnd", (end: TradeEnd) => { const reason = trade.end(end); if (reason && !room) { say(reason, COLORS.lamp); } });
    joined.onDrop(() => { trade.close(); tradeAsk.clear(); playAsk.clear(); asked = null; }); // the server ends it too
    joined.onMessage("account", (answer: { key?: string | null; profile?: OwnProfile; error?: string }) => {
      const text = account.answer(answer);
      signingIn = false;
      if (!text) {
        if (!account.isOpen() && !room) { say(answer.error, COLORS.danger); }
        return;
      }
      setProfile(answer.profile);
      if (!room) { say(text, COLORS.teal); }
    });
    joined.send("profile");
    joined.onMessage("seat", async (seat: { ticket: number; reservation: any }) => {
      try {
        const match = await client.consumeSeatReservation<CafeState>(seat.reservation);
        if (seat.ticket !== ticket || !connecting) { match.leave(); return; }
        connecting = false;
        enter(match);
      } catch (e) {
        console.warn(e);
        if (seat.ticket === ticket && connecting) { turnedAway("Couldn't sit down. Try again"); }
      }
    });
    joined.onMessage("friends", (next: FriendsView) => { if (current()) { setFriends(next); } });
    joined.onMessage("friendNews", (news: { kind: "ask" | "made" | "asked" | "online" | "refused"; id?: string; name?: string; text?: string }) => {
      if (!current()) { return; }
      const { kind, id, name = "Someone", text = "" } = news;
      if (kind === "ask") {
        if (id && !covered() && !room && !connecting) { friendAsk.add(id, name); } else if (!room) { say(`${name} wants to be your friend`, COLORS.lamp); }
      } else if (kind === "made") { say(`You and ${name} are friends now`, COLORS.teal); }
      else if (kind === "asked") { say(`Asked ${name} to be friends`, COLORS.teal); }
      else if (kind === "online") { if (!room) { say(`${name} is online`, COLORS.teal); } }
      else if (!friends.isOpen() || !friends.refused(text)) { say(text, COLORS.danger); }
    });
    joined.onMessage("wentToFriend", ({ reservation, guest, reason, ride: byLift, where }: { reservation?: any; guest?: string; reason?: string; ride?: boolean; where?: "cafe" | "store" }) => {
      if (!current()) { return; }
      const host = goingTo;
      goingTo = "";
      if (reason) { return say(reason, COLORS.lamp); }
      if (guest) { friendDue = guest; return; }
      if (host) { say(`Asking ${host} for a match`, COLORS.teal); }
      if (byLift) { return; }
      if (reservation) { void ride(where === "store" ? { to: "store" } : { to: "cafe" }, () => client.consumeSeatReservation(reservation)); }
    });
    joined.onMessage("playAsk", ({ guest, name }: { guest: string; name: string }) => { if (current() && !room && !connecting) { playAsk.add(guest, name); } });
    joined.onMessage("playAskOver", ({ guest }: { guest: string }) => playAsk.remove(guest));
    joined.onMessage("playRefused", ({ guest, reason }: { guest: string; reason: string }) => {
      playAsk.remove(guest);
      if (current() && !room) { say(reason, COLORS.lamp); }
    });
    // both said yes to a match
    joined.onMessage("playSeat", async ({ reservation, name }: { reservation: any; name: string }) => {
      if (!current() || room || connecting || riding) { return void joined.send("stand"); }
      connecting = true;
      const own = ++ticket;
      closeAll();
      if (keys.size) { halt(); }
      menu.showWaiting(`Playing ${name}…`, "");
      try {
        const match = await client.consumeSeatReservation<CafeState>(reservation);
        if (own !== ticket || !connecting) { match.leave(); return; }
        connecting = false;
        enter(match);
      } catch (e) {
        console.warn(e);
        if (own === ticket && connecting) { turnedAway("Couldn't sit down. Try again"); }
      }
    });
    joined.onMessage("invite", (answer: { code?: string; seconds?: number; reason?: string }) => { if (current()) { invite.set(answer); } });
    joined.onMessage("invited", ({ reservation, guest, reason }: { reservation?: any; guest?: string; reason?: string }) => {
      if (!current()) { return; }
      if (reason) { return invite.refused(reason); }
      invite.close();
      if (guest) { friendDue = guest; say("Your friend is already here", COLORS.teal); return; }
      if (reservation) { void ride({ to: "cafe" }, () => client.consumeSeatReservation(reservation)); }
    });
    joined.onMessage("friendCame", ({ name }: { name: string }) => { if (current()) { say(`${name} came to your café`, COLORS.teal); } });
    joined.onMessage("friendHere", ({ guest, name }: { guest: string; name: string }) => {
      if (!current()) { return; }
      say(`You're in ${name}'s café`, COLORS.teal);
      friendDue = guest;
    });
    // someone wants to come along into The Long Night
    joined.onMessage("nightSeat", async ({ reservation, text }: { reservation: any; text?: string }) => {
      if (!current() || room || connecting || riding) { return void joined.send("stand"); }
      connecting = true;
      const own = ++ticket;
      closeAll();
      say(text ?? "You have a partner!", COLORS.teal);
      menu.showWaiting("Through the airlock…", "");
      try {
        const match = await client.consumeSeatReservation<CafeState>(reservation);
        if (own !== ticket || !connecting) { match.leave(); return; }
        connecting = false;
        enter(match);
      } catch (e) {
        console.warn(e);
        if (own === ticket && connecting) { turnedAway("The airlock is stuck. Try again"); }
      }
    });
    joined.onMessage("nightPartner", ({ name }: { name: string }) => {
      if (current() && !room && !connecting) { say(`${name} waits at the airlock to go on with your run`, COLORS.teal); }
    });
    joined.onMessage("refused", (refusal: { ticket: number; reason: string }) => {
      if (refusal.ticket === ticket && connecting) { turnedAway(refusal.reason); }
    });
    joined.onMessage("chat", ({ id, text }: { id: string; text: string }) => {
      const speaker = scene.floor().speaker(id);
      if (speaker && id !== joined.sessionId && silenced(speaker.name)) { return; }
      if (speaker) { chat.add(speaker.name, speaker.color, text); }
      scene.floor().say(id, text);
    });
    joined.onMessage("night", (news: NightNews) => { if (current()) { gate.set(news); } });
    joined.onMessage("chatRefused", (reason: string) => say(reason, COLORS.danger));
    joined.onReconnect(() => {
      sendSteering();
      // an answer may have been lost
      opening = false;
      joined.send("profile");
    });
    joined.onMessage("lift", (view: LiftView) => { if (current()) { lift.set(view); } });
    joined.onMessage("ride", ({ ticket: asked, reservation, reason, ringing }: { ticket: number; reservation?: any; reason?: string; ringing?: string }) => {
      if (asked !== rideTicket || !current()) { return; }
      if (ringing) { return lift.ring(ringing); }
      if (reservation) { return void ride({ to: "home", home: "" }, () => client.consumeSeatReservation(reservation)); }
      if (reason) { audio.play("error"); say(reason, COLORS.danger); }
      lift.refused();
    });
    // also while you wait at your table: it may be who you wait for
    joined.onMessage("ring", ({ ring, name }: { ring: string; name: string }) => {
      if (!current()) { return; }
      // their text fields would lie over it
      lift.close();
      settings.close();
      invite.close();
      friends.close();
      bell.add(ring, name);
    });
    joined.onMessage("ringOver", ({ ring }: { ring: string }) => bell.remove(ring));
    joined.onMessage("sentOut", () => { if (current()) { say("The owner sent you out. You're back in the café", COLORS.lamp); } });
    joined.onMessage("homeGone", () => { if (current()) { say(isHost() ? "Your furniture is in your inventory again" : "This room was given up. You're back in the café", COLORS.lamp); } });
    joined.onLeave(() => {
      if (!current()) { return; }
      floor = null;
      opening = false;
      trade.close();
      tradeAsk.clear();
      asked = null;
      if (account.giveUp()) { signInDue = inDiscord; }
      leaveFloor();
      if (connecting) { turnedAway("Connection lost"); }
      // while the lift is on its way, `ride()` sees to it
      if (!riding || leaving >= 0) { joinFloor(watching ? undefined : room?.roomId); }
    });
    sendSteering();
    if (wanted) { requestSeat(); }
  }

  /** Joins the café floor, and again whenever the connection to a floor is lost for good. */
  async function joinFloor(matchId?: string) {
    for (;;) {
      try {
        const joined = await client.joinOrCreate("lobby", { name: regular.name, match: matchId, key: account.key() }) as Room<any, any>;
        if (loading.isOpen()) { loading.step("Saving you a seat…", 0.9); }
        return arrive(joined, { to: "cafe" });
      } catch (e) {
        console.warn(e);
        if (loading.isOpen()) { loading.say("The café is closed. Trying again…"); }
        else if (!room) { say("The café is closed. Trying again…", COLORS.danger); }
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }
  }

  /** Takes the lift: its doors close here and open there. `then` is what to do on getting out. */
  async function ride(stop: Stop, join?: () => Promise<Room<any, any>>, then?: () => void) {
    if (riding || connecting || room) { return; }
    const enter = join ?? (() => client.joinOrCreate(stop.to === "store" ? "store" : "lobby", { name: regular.name, key: account.key(), lift: true }) as Promise<Room<any, any>>);
    riding = true;
    afterRide = null;
    halt();
    errand = null;
    tooltip.hide();
    stopFurnishing();
    lift.done();
    chat.close();
    await doors.shut();
    try {
      arrive(await enter(), stop);
      afterRide = then ?? null;
    } catch (e) {
      console.warn(e);
      say("The lift is stuck. Try again", COLORS.danger);
    }
    // the way back was lost meanwhile
    if (!floor) { joinFloor(); }
    leaving = 0;
  }
  /** Seconds since the lift arrived, or -1. Its doors open once there's something to see. */
  let leaving = -1;
  function updateRide(dt: number) {
    if (leaving < 0) { return; }
    leaving += dt;
    if (leaving < 0.15 || (!scene.floor().joined() && leaving < 8)) { return; }
    leaving = -1;
    doors.open();
    riding = false;
    const then = afterRide;
    afterRide = null;
    then?.();
  }

  /** Sits down at a table, or at whichever is free. */
  function play(table: number | null) {
    if (connecting || room) { return; }
    connecting = true;
    errand = null;
    leading = false;
    ticket++;
    wanted = { table };
    menu.showWaiting("Finding a table…", "");
    if (floor) { requestSeat(); }
  }
  /** Follows the match at a table. Nothing of it is sent to anyone who doesn't. */
  function watch(table: number) { follow("watch", { table }); }
  function follow(how: string, what: object) {
    if (connecting || room || !floor) { return; }
    connecting = watching = true;
    errand = null;
    leading = false;
    ticket++;
    gate.close();
    if (keys.size) { halt(); }
    menu.showWaiting("Taking a look…", "");
    floor.send(how, { ...what, ticket });
  }
  /** A round at the tutorial table, or the lessons at the advanced one. */
  function learn(advanced = false) {
    if (connecting || room || !floor) { return; }
    connecting = true;
    errand = null;
    leading = false;
    ticket++;
    if (keys.size) { halt(); }
    menu.showWaiting("Taking a seat…", "");
    floor.send("learn", { ticket, advanced });
  }
  /** Through the airlock: a new run, the daily one, or the one you're on. */
  function goNight(order: NightOrder, how = "nightGo") {
    if (connecting || room || !floor) { return; }
    connecting = true;
    errand = null;
    leading = false;
    ticket++;
    gate.close();
    if (keys.size) { halt(); }
    menu.showWaiting("Through the airlock…", "");
    floor.send(how, { ticket, ...order });
  }
  function requestSeat() {
    floor.send("sit", { ...wanted, ticket });
    wanted = null;
  }
  function turnedAway(reason: string) {
    backToMenu();
    say(reason, COLORS.danger);
  }

  function enter(joined: Room<any, any>) {
    room = joined;
    friends.close();
    friendAsk.clear();
    const current = () => room === joined;
    joined.reconnection.minUptime = 0;
    joined.onMessage("hand", (data: { seat: number; cards: HandCard[]; looking: HandCard[] }) => {
      if (!current()) { return; }
      seat = data.seat;
      hand = data.cards;
      looking = data.looking;
      picked = false;
      dirty = true;
    });
    joined.onMessage("deck", (cards: string[]) => { if (current()) { matchDeck = cards; preload(cards); hud.setReward(""); if (joined.state?.phase !== "over" && joined.state?.phase !== "finisher") { hud.clearResult(); } } });
    joined.onMessage("friendAfter", ({ relation, reason }: { relation: string; reason: string }) => {
      if (!current()) { return; }
      hud.setFriend(relation);
      if (reason) { hud.refuse(reason); }
      dirty = true;
    });
    joined.onMessage("talk", ({ from, text }: { from: number; text: string }) => {
      if (!current() || !joined.state?.sides) { return; }
      const state = joined.state as CafeState;
      if (inPair()) {
        const crew = myCrew(), mine = from === (crew === state.lead ? 0 : 2) && !watching;
        if (from === 1) { return hud.talk.hear(1, text, false); }
        const name = from === 2 ? state.partner.name : state.sides[0].name;
        if (!mine && silenced(name)) { return; }
        return hud.talk.hear(mine || (watching && from === 0) ? 0 : 2, text, mine, mine ? "" : name);
      }
      const own = from === seat && !watching;
      if (!own && silenced(state.sides[from]?.name ?? "")) { return; }
      hud.talk.hear(from === seat ? 0 : 1, text, own);
    });
    joined.onMessage("reward", ({ reward, orders, profile }: { reward: Reward; orders?: OrdersNews; profile: OwnProfile }) => {
      setProfile(profile);
      if (!current()) { return; }
      const { coins, firstWin, stamps, booster } = reward, order = ordersLine(orders);
      const paid = coins + firstWin;
      hud.setReward(`${paid ? `+${paid} coins` : "No coins this time"}${firstWin ? `, ${firstWin} of them for today's first win` : ""}\n${booster ? "Stamp card full: a free booster!" : `Stamp ${stamps} of ${STAMPS} for a free booster`}${order ? `\n${order}` : ""}`, paid, booster ? STAMPS : stamps);
    });
    joined.onMessage("events", (events: GameEvent[]) => { if (current()) { showSpells(events); showSevering(showDenial(showSwarm(events))).forEach(showEvent); showCauses(events); showTouched(events); showClashResult(events); } });
    joined.onMessage("aim", (aim: SeenPointing) => {
      if (!current()) { return; }
      if (aim.target !== undefined || aim.moon !== undefined) { pointed = aim; } else if (pointed?.seat === aim.seat && pointed.crew === aim.crew) { pointed = null; }
    });
    joined.onMessage("run", (view: RunView) => { if (current()) { night.set(view); preload(view.crew.flatMap(({ deck }) => deck)); dirty = true; } });
    joined.onMessage("eyes", ({ who, key }: { who: number; key: string }) => { if (current()) { night.eyes(who, key); } });
    joined.onMessage("paid", ({ rewards, orders, profile: next }: { rewards: NightReward[]; orders?: OrdersNews; profile: OwnProfile }) => {
      const before = profile?.night.lanterns ?? next.night.lanterns, opened = next.night.lanterns.filter((id) => !before.includes(id) && LANTERNS[id]).map((id) => `The ${LANTERNS[id].name} is yours now`);
      const pages = next.night.seen.length - (profile?.night.seen ?? next.night.seen).length;
      if (pages > 0) { opened.push(`${pages} new ${pages === 1 ? "thing" : "things"} in your Night book`); }
      setProfile(next);
      if (current()) { night.paid(rewards, [ordersLine(orders), ...opened].filter(Boolean).join(". ")); }
    });
    joined.onMessage("parted", (name: string) => { if (current()) { say(watching ? `${name} went back to the café` : `${name} left. You go on alone`, COLORS.lamp); dirty = true; } });
    joined.onMessage("elsewhere", () => { if (current()) { leaveTable(); say("Your run goes on in another window", COLORS.lamp); } });
    joined.onMessage("refused", (reason: string) => {
      pendingCards.clear();
      pendingMoves.clear();
      picked = false;
      if (hud.root.visible) { audio.play("error"); hud.refuse(reason); } else { say(reason, COLORS.danger); }
      dirty = true;
    });
    joined.onStateChange(() => { dirty = true; markConnected(); if (current()) { alertTurn(); } });
    joined.onDrop(() => say("Reconnecting…", COLORS.danger));
    joined.onReconnect(() => { say("You're back", COLORS.teal); if (!watching) { remember(joined.reconnectionToken); } });
    joined.onLeave(() => {
      if (!current()) { return; }
      const [text, color] = watching ? [joined.state.night ? "They went back to the café" : "They left the table", COLORS.lamp] : ["Connection lost", COLORS.danger];
      backToMenu();
      say(text, color);
    });
    joined.send("ready");
    if (watching) { return; }
    audio.play("chair");
    remember(joined.reconnectionToken);
  }

  function backToMenu() {
    if (room || connecting) { floor?.send("stand"); }
    if (room && !watching) { audio.play("chair"); }
    if (room && !watching) { floor?.send("profile"); } // a step done, or another deck played last
    audio.setScene("cafe");
    room = null;
    connecting = false;
    nextDeck = 0;
    document.title = TITLE;
    watching = false;
    wanted = null;
    clearTable();
    night.clear();
    remember(null);
    scene.setMode("lobby");
    menu.root.visible = true;
    menu.showFloor();
    halt();
    tooltip.hide();
  }

  /** Takes everything of a match off the screen. */
  function clearTable() {
    match = null;
    hint = null;
    aim.clear(); // only drawn again in a match
    coach.show(null);
    hand = [];
    looking = [];
    choice.show([]);
    gambles.clear();
    deckView.hide();
    hud.setReward("");
    hud.clearResult();
    regulars.close();
    forecast.set(null, 0, -1);
    reach.clear();
    pointed = aimed = null;
    told = "";
    recapText = "";
    recapNow = null;
    drag = null;
    acting = null;
    clicked = null;
    clashing = -1;
    verdict = null;
    lastPhase = "";
    lastTurn = -1;
    scene.clear();
    for (const { root } of powers.values()) { root.destroy({ children: true }); }
    powers.clear();
    for (const bolt of gearBolts.values()) { bolt.destroy({ children: true }); }
    gearBolts.clear();
    for (const { root } of moonLabels) { root.visible = false; }
    for (const { sprite } of handSprites) { sprite.destroy(); }
    handSprites.length = 0;
    pendingCards.clear();
    pendingMoves.clear();
    hovered = {};
    press = null;
    played.clear();
    playLog.clear();
    enemyHand.clear();
    enemyHand.root.visible = false;
    showdownPanel.show(null, seat, "", "");
    hud.root.visible = false;
  }

  // ---------------------------------------------------------------- the café floor

  const walking = () => menu.walking() && !covered() && !room && !connecting;

  /** What the primary button is about. */
  function usable(): Target | null {
    const near = scene.floor().near();
    if (near?.kind !== "cashier" && near?.kind !== "grader") { ordered = false; }
    return ordered ? null : near;
  }

  function order(drink: Drink) {
    errand = null;
    if (!scene.lobby.cup()) { floor?.send("coffee", { drink }); }
  }

  const isHost = () => here.to === "home" && !!floor?.state?.guests?.get(floor.sessionId)?.host;

  /** Does what the primary button says: sit down here, order here, or find any table. */
  function use(target: Target | null) {
    errand = null;
    if (target?.kind === "lift" || (!target && here.to !== "cafe" && !isHost())) { halt(); return lift.open(here); }
    if (!target && here.to !== "cafe") { return startFurnishing(); }
    if (target?.kind === "seat") { floor?.send("rest", { piece: target.piece }); return; }
    if (target?.kind === "lamp") { audio.play("click"); floor?.send("switchLamp", { id: target.piece }); return; }
    if (target?.kind === "up") { return walkTo(scene.floor().approach(target)); }
    if (target?.kind === "ware" || target?.kind === "counter") {
      halt();
      return catalog.open(target.kind === "ware" ? scene.home.piece(target.piece)?.kind ?? null : null);
    }
    if (here.to !== "cafe") { if (target?.kind === "table") { play(target.table); } return; }
    if (target?.kind === "coffee" || scene.lobby.cup()?.brewing) { return order("espresso"); }
    if (target?.kind === "bin") { floor?.send("drop"); return; }
    if (target?.kind === "cashier") {
      halt();
      return menu.showPicker();
    }
    if (target?.kind === "grader") {
      if (!profile?.starter) { return say("Get your free cards from the cashier first", COLORS.lamp); }
      ordered = true;
      return browse(null, "grade");
    }
    if (target?.kind === "lesson") { return learn(); }
    if (target?.kind === "tactics") { return learn(true); }
    if (target?.kind === "gate") { halt(); return gate.open(); }
    play(target?.kind === "table" ? target.table : null);
  }
  /** Leads to where one of the first steps happens. */
  function followStep(step: Step) {
    if (!walking()) { return; }
    if (step === "deck") { return browse(null); }
    if (step === "look") { return openWardrobe(); }
    if (step === "furniture" && here.to === "store") { return goTo({ kind: "counter" }); }
    if (here.to !== "cafe") { return void ride({ to: "cafe" }, undefined, () => followStep(step)); }
    if (step === "match") { return play(null); }
    if (step === "home") { return goTo({ kind: "lift" }); }
    if (step === "furniture") { toStore = { kind: "lift" }; return goTo(toStore); }
    goTo({ kind: step === "lesson" || step === "tactics" ? step : step === "grade" ? "grader" : step === "coffee" ? "coffee" : step === "night" ? "gate" : "cashier" });
  }

  function walkTo(spot: { x: number; z: number }) {
    hasWalked = true;
    floor?.send("walk", scene.floor().walkTo(spot));
  }
  function goTo(target: Target) {
    walkTo(scene.floor().approach(target));
    errand = target;
  }
  const direction = () => ({
    dx: (keys.has("right") ? 1 : 0) - (keys.has("left") ? 1 : 0),
    dz: (keys.has("down") ? 1 : 0) - (keys.has("up") ? 1 : 0),
  });
  function sendSteering() {
    const { dx, dz } = direction();
    scene.floor().steer(dx, dz);
    floor?.send("walk", { dx, dz });
  }
  function halt() {
    keys.clear();
    leading = false;
    sendSteering();
  }

  function lead() {
    const found = scene.floor().under(pointer);
    if (found) { errand = null; ledAt = time; walkTo(found.spot); }
  }

  /** The same in the furniture store and in players' rooms. */
  function updateRoom() {
    const { home } = scene;
    if (errand && home.arrived()) {
      const target = errand;
      errand = null;
      if (home.reaches(target)) { return use(target); }
    }
    const near = usable(), host = isHost(), piece = near && "piece" in near ? home.piece(near.piece) : null, kind = piece && FURNITURE[piece.kind], walk = touch ? "Tap where you want to go" : "Walk with WASD, the arrow keys or a click";
    const sitter = near?.kind === "table" && home.sitter(near.table), eye = !near && home.watchable() !== -1, pieces = (floor?.state as HomeState)?.pieces?.size ?? 0;
    menu.serve(host && near ? "Furnish" : null, null);
    const [action, text] = near?.kind === "lift" ? ["Take the lift", "To the café, the furniture store and all other rooms"]
      : near?.kind === "table" ? (sitter ? [`Play ${sitter}`, `${sitter} is waiting for an opponent`] : ["Sit here", "Sit down and someone can join you, or a bot"])
      : near?.kind === "seat" ? ["Sit down", kind.name]
      : near?.kind === "up" ? ["Get up", "Or just walk off"]
      : near?.kind === "lamp" ? [kind.gate ? (isOpen(piece.kind, piece.on) ? "Close gate" : "Open gate") : piece.on ? "Switch off" : "Switch on", kind.name]
      : near?.kind === "ware" ? ["Buy this", `${kind.name}, ${kind.price} coins\n${kind.about}`]
      : near?.kind === "counter" ? ["Catalog", "Everything we sell, set by set"]
      : host ? ["Furnish", pieces ? "Your room. Set it up the way you like it" : "Your room is empty. The lift takes you to the furniture store"]
      : ["Take the lift", eye ? `${touch ? "Tap" : "Click"} the eye to watch this match` : here.to === "store" ? `Follow the arrows past the showrooms, or ask at the counter for the catalog\n${walk}` : `You're a guest here. ${walk}`];
    menu.advise(action, text);
  }

  function updateFloor() {
    if (furnish.isOn() && !isHost()) { stopFurnishing(); }
    if (!walking()) { return; }
    if (leading && time - ledAt > 0.15) { lead(); }
    if (here.to !== "cafe") { return updateRoom(); }
    const { lobby } = scene;
    if (errand) { ordered = false; }
    const near = usable();
    if (errand && lobby.arrived()) {
      const target = errand;
      errand = null;
      if (target === toStore) {
        toStore = null;
        if (near?.kind === "lift") { void ride({ to: "store" }, undefined, () => followStep("furniture")); return; }
      }
      // at the coffee machine there's a choice to make first
      if (near?.kind === target.kind && near.kind !== "coffee" && (near.kind !== "table" || (target.kind === "table" && near.table === target.table))) { return use(near); }
    }
    const sitter = near?.kind === "table" && lobby.sitter(near.table);
    const eye = !near && lobby.watchable() !== -1;
    const cup = lobby.cup();
    menu.serve(near?.kind === "coffee" && !cup ? "Cappuccino" : null, cup && !cup.brewing ? { sips: cup.drink === "cappuccino" ? cup.sips : null, keys: !touch } : null);
    if (cup?.brewing) { return menu.advise("Brewing…", `Your ${cup.drink} is on its way`); }
    if (near?.kind === "lift") { return menu.advise("Take the lift", "To the furniture store, your own rooms and those of other guests"); }
    if (near?.kind === "gate") {
      const seeker = [...(floor?.state as LobbyState)?.seekers?.entries() ?? []].find(([id]) => id !== floor.sessionId)?.[1];
      return menu.advise("The Long Night", seeker ? `${seeker.name} looks for a partner. Set out together, or alone` : "Set out against what lives out there. Every run is different");
    }
    if (near?.kind === "bin") { return menu.advise("Throw my cup away", cup?.sips ? "There's still coffee in it" : "Thanks for keeping the café tidy"); }
    if (near?.kind === "coffee") {
      return menu.advise(
        !cup ? "Espresso" : cup.sips ? "Enjoy!" : "Cup in hand",
        !cup ? (touch ? `An espresso is gone in ${SIPS.espresso} sips. A cappuccino has ${SIPS.cappuccino}, and you take them yourself` : "Space for an espresso, E for a cappuccino you sip yourself")
          : cup.sips ? (cup.drink === "cappuccino" ? `${touch ? "Tap Sip" : "Press E"} to drink your cappuccino, here or on a walk` : "You can walk around with it") : "Throw your cup away before you get another. The trash can is on the left",
      );
    }
    menu.advise(
      near?.kind === "cashier" ? (menu.offer() === "starter" ? "Get my starter deck" : "Shop") : near?.kind === "grader" ? "Grade my cards" : near?.kind === "lesson" ? "Learn to play" : near?.kind === "tactics" ? "Advanced lessons" : near ? (sitter ? `Play ${sitter}` : "Sit here") : "Play",
      !hasWalked ? `${guide.fresh() ? "Capture moons with monster cards. First to 8 points wins\n" : ""}${touch ? "Tap where you want to go" : "Walk with WASD, the arrow keys or a click"}`
        : eye ? `${touch ? "Tap" : "Click"} the eye to watch this match`
        : near?.kind === "cashier" ? (menu.offer() === "starter" ? "It's free, and you have coins for two boosters" : "Boosters, and single cards to buy and sell")
        : near?.kind === "grader" ? "Cards that look good are worth more with a grade"
        : near?.kind === "lesson" ? "A short round with Barista Bot, who explains it. Stop whenever you like"
        : near?.kind === "tactics" ? (profile?.tactics ? `${profile.tactics} of ${TACTICS.length} done. You go on where you stopped` : `${TACTICS.length} situations, each won by one good idea. For when you know how to play`)
        : near ? (sitter ? `${sitter} is waiting for an opponent` : "Sit down and someone can join you")
        : cup?.sips === 0 ? "Your cup is empty. The trash can is left of the coffee machine, or just drop it"
        : cup?.drink === "cappuccino" ? `${touch ? "Tap Sip" : "Press E"} to drink your cappuccino`
        : guide.fresh() ? "New here? Barista Bot teaches you to play, at the table in the back on the right"
        : menu.offer() === "starter" ? "Your free starter deck is waiting at the counter in the back"
        : menu.offer() === "free" ? "You have a free booster at the counter"
        : menu.offer() ? "You have enough coins for a booster at the counter"
        : "Sit at a table to play. Every match brings coins and a stamp",
    );
  }

  const KEYS: Record<string, string> = {
    KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  };
  addEventListener("keydown", (e) => {
    if (loading.isOpen()) { return; }
    if ((e.key === "Enter" || e.code === "KeyT") && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !account.isOpen() && !sounds.isOpen()) {
      e.preventDefault(); // or the field starts with a "t"
      return chat.open();
    }
    if (e.code === "KeyF" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && walking()) { return askToTrade(); }
    if (e.code === "KeyI" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (inventory.isOpen() || walking())) { if (inventory.isOpen()) { inventory.close(); } else { openInventory(); } return; }
    if (e.code === "KeyG" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (friends.isOpen() || walking())) { if (friends.isOpen()) { friends.close(); } else { openFriends(); } return; }
    if (/^Digit[1-6]$/.test(e.code) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && match && hud.root.visible && !covered()) { hud.talk.press(Number(e.code[5])); return; }
    const emote = /^Digit[1-6]$/.test(e.code) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && walking() ? Object.keys(EMOTES)[Number(e.code[5]) - 1] : null;
    if (emote) { floor?.send("emote", emote); return; }
    if (e.code === "KeyC" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (wardrobe.isOpen() || walking())) { if (wardrobe.isOpen()) { wardrobe.leave(); } else { openWardrobe(); } return; }
    if ((e.code === "KeyE" || e.code === "KeyQ") && here.to === "cafe" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && walking()) {
      if (e.code === "KeyQ") { floor?.send("drop"); } else if (scene.lobby.cup()) { floor?.send("sip"); } else if (usable()?.kind === "coffee") { order("cappuccino"); }
      return;
    }
    const key = KEYS[e.code];
    if (!key || e.ctrlKey || e.metaKey || e.altKey) { return; }
    e.preventDefault();
    if (e.repeat) { return; }
    if (booster.isOpen() || grading.isOpen() || account.isOpen() || sounds.isOpen() || trade.isOpen() || lift.isOpen() || catalog.isOpen() || unpacking.isOpen() || inventory.isOpen() || milestones.isOpen() || invite.isOpen() || friends.isOpen() || regulars.isOpen() || wardrobe.isOpen() || settings.isOpen() || rebuild.isOpen() || night.isOpen() || gate.isOpen() || riding) { return; }
    if (deckView.isOpen()) {
      if (key === "left" || key === "right") { deckView.turnPage(key === "left" ? -1 : 1); } else { deckView.turnGroup(key === "up" ? -1 : 1); }
      return;
    }
    if (menu.ordering()) { menu.showFloor(); }
    if (!walking()) { return; }
    hasWalked = true;
    errand = null;
    leading = false;
    keys.add(key);
    sendSteering();
  });
  addEventListener("keyup", (e) => { if (keys.delete(KEYS[e.code])) { sendSteering(); } });
  addEventListener("blur", () => { if (keys.size) { halt(); } });

  // ---------------------------------------------------------------- state

  const nameOf = (seat: number) => room.state.sides[seat].name;
  const inPair = () => !!room?.state.night && !!room.state.partner.name;
  const myCrew = () => night.view()?.seat ?? 0;
  /** For two in The Long Night: the other one plays the main turn, and what's at the bottom of the screen is still your own hand and energy. */
  const waits = () => !watching && inPair() && myCrew() !== room.state.lead;
  const hasPassed = () => !watching && inPair() && !!match?.showdown && activeSeat(match) === seat && (match.showdown.passed & (1 << myCrew())) !== 0;
  const partnerPassed = () => !watching && inPair() && !!match?.showdown && activeSeat(match) === seat && (match.showdown.passed & (1 << (1 - myCrew()))) !== 0;
  /** Whether this player plays that Gamble: for two in The Long Night it's one of them. */
  const myBet = (bet: Pick<Bet, "seat" | "crew">) => !watching && bet.seat === seat && (bet.crew === undefined || !inPair() || bet.crew === myCrew());
  const canAct = () => !watching && !night.isOpen() && match !== null && room !== null && room.state.phase === "playing" && activeSeat(match) === seat
    && (match.bets.length ? myBet(match.bets[0]) : match.showdown ? !match.showdown.done && !hasPassed() : !waits());

  const movable = (m: Monster) => canAct() && !waits() && m.owner === seat
    && [DOCK, 0, 1].some((to) => whyNot(match, seat, { type: "move", monster: m.id, to }) === null);

  /** Stacked Coffee is waiting for a pick, or a Gamble for its player: nothing else can be done. */
  const choosing = () => canAct() && (looking.length > 0 || match.bets.length > 0);
  const chooseFirst = () => match.bets.length > 0 ? "Finish your Gamble first" : "Pick a card to keep first";
  /** Who plays a Gamble, for everyone at the table. */
  function gambler(bet: Pick<Bet, "seat" | "crew">): Gambler {
    const mine = myBet(bet), partner = !mine && bet.seat === seat && bet.crew !== undefined ? night.view()?.names[bet.crew] : undefined;
    return { who: partner ?? nameOf(bet.seat), color: sideColor(bet.seat === seat), mine, left: match?.sides[bet.seat].deck.length ?? 0 };
  }

  /** In The Long Night, between two fights or at its end. */
  function refreshNight() {
    const { phase } = room.state;
    if (phase !== lastPhase) {
      if (match && lastPhase === "finisher") { audio.play(match.winner === seat ? "victory" : "defeat"); }
      if (match || !lastPhase) { hand = []; clearTable(); scene.setMode("match"); audio.setScene("match"); tooltip.hide(); }
      menu.root.visible = false;
      lastPhase = phase;
    }
    night.countdown(room.state.seconds);
    night.show(false);
  }

  function refresh() {
    const { state } = room;
    if (state.sides?.length !== 2) { return; } // the hand can arrive before the first state
    if (state.phase !== "waiting") { regulars.close(); }
    if (state.phase === "waiting") {
      if (state.patient) { menu.showWaiting("Waiting for a player…", "Your chair is saved, and no bot will come", true); }
      else { menu.showWaiting("Finding an opponent…", `A café regular sits down in ${state.seconds}s`, false); }
      return;
    }
    if (state.phase === "choosing") {
      menu.showWaiting("Choose your deck", `You play ${nameOf(1 - seat)}`, null, state.seconds);
      if (state.seconds !== lastSeconds) { lastSeconds = state.seconds; audio.play("timer"); }
      return;
    }
    if (state.night && (state.phase === "travelling" || state.phase === "over")) { return refreshNight(); }
    // someone who plays a bot is the one to follow
    if (watching && !match) { seat = state.sides[0].bot && !state.sides[1].bot ? 1 : 0; }
    if (match?.showdown && state.showdown.moon === -1) { showdownEnd = time; }
    const before = match;
    match = readMatch(state, seat, hand, looking, waits());
    for (const [id, move] of pendingMoves) {
      const m = match.monsters.find((m) => m.id === id);
      if (!m || m.zone !== move.from || time > move.until) { pendingMoves.delete(id); } else { m.zone = move.to; m.order = 60_000; m.used++; }
    }
    if (before && lastPhase !== "over") {
      const zones = new Map(before.monsters.map((m) => [m.id, m.zone]));
      if (match.monsters.some((m) => !zones.has(m.id))) {
        if (!entering) { audio.play("creatureSpawn", { delay: 0.12 }); }
        entering = false;
      }
      if (match.monsters.some((m) => zones.has(m.id) && zones.get(m.id) !== m.zone)) { audio.play("creatureMove"); }
    }
    if (hud.setNight(state.night ? { most: night.view()?.most ?? state.sides[1].goal } : null)) { layout(); }
    if (!hud.root.visible) {
      menu.root.visible = false;
      hud.root.visible = true;
      scene.setMode("match");
      audio.setScene("match");
      tooltip.hide();
    }
    if (state.night) { night.show(true); }
    if (state.phase !== lastPhase || state.turn !== lastTurn) {
      if (state.phase === "playing") {
        if (lastPhase === "over") { scene.clear(); scene.setMode("match"); }
        if ((state.turn !== lastTurn || lastPhase === "over") && !night.isOpen()) {
          say(state.turn === seat && !watching && !waits() ? "Your turn" : `${nameOf(state.turn)}'s turn`, sideColor(state.turn === seat));
          audio.play("turn", { volume: state.turn === seat ? 1 : THEIRS });
        }
      }
      if (state.phase === "over" && lastPhase) { audio.play(watching || match.winner === seat ? "victory" : "defeat"); }
      if (state.phase !== "playing") { drag = null; press = null; clicked = null; if (touch) { hovered = {}; } }
    }
    if (!canAct()) { pendingCards.clear(); }
    scene.sync(match, seat, movable, dockGearReady);
    const pair = pairInfo();
    const passedBy = pair && match.showdown && match.showdown.priority === seat && match.showdown.passed
      ? watching ? night.view()?.names[match.showdown.passed === 2 ? 1 : 0] ?? "" : hasPassed() ? "You" : pair.name
      : "";
    const live = state.phase !== "finisher" && state.phase !== "over";
    const crew = watching || !inPair() ? undefined : myCrew();
    forecast.set(live && !state.lesson ? trueMatch(state, match, seat, hand, looking, crew ?? state.lead) : null, seat, watching ? -1 : seat, crew);
    const us = pair ? (watching ? pair.both : "You two") : watching ? nameOf(seat) : "You";
    const clash = live ? forecast.clash() : null;
    showdownPanel.show(live ? match.showdown : null, seat, us, nameOf(1 - seat), passedBy, clash && clash.moon >= 0 ? tellOf(clash, seat, [us, nameOf(1 - seat)], watching) : null);
    if ((state.recap ?? "") !== recapText) { recapText = state.recap ?? ""; recapNow = recapText ? readRecap(recapText) : null; }
    if (state.phase === "finisher" && lastPhase !== "finisher") { scene.startFinisher(match); }
    lastPhase = state.phase;
    lastTurn = state.turn;
    if (state.seconds !== lastSeconds) {
      lastSeconds = state.seconds;
      if (state.phase === "playing" && isTimed(state) && lastSeconds > 0 && lastSeconds <= (match.bets.length ? HURRY_SECONDS : TIMER_SECONDS)) { audio.play("timer", { volume: activeSeat(match) === seat ? 1 : THEIRS }); }
    }

    updateActing();
    const tactic = state.tactic ? TACTICS[state.tactic - 1] : null;
    const options = canAct() ? choices() : { cards: false, moves: false, uses: false };
    hud.update(match, {
      seat, names: [...state.sides].map((side) => side.name), seconds: state.seconds, phase: state.phase,
      connected: [...state.sides].map((side) => side.connected), hands: [...state.sides].map((side) => side.hand),
      regular: state.sides[1 - seat].regular ?? "", recap: recapNow,
      scores: state.phase === "playing" && canAct() && !match.showdown && !choosing() ? forecast.end() : 0,
      decks: { list: state.phase === "over" && profile ? playableDecks(profile) : [], current: (profile && !live ? deckToPlay(profile, nextDeck)?.id : 0) ?? 0 },
      choosing: choosing(), gambling: match.bets.length > 0, watching, timed: isTimed(state), night: state.night ? { most: night.view()?.most ?? state.sides[1].goal } : null, pair: pairInfo(), lesson: state.lesson, tactic: tactic && { number: state.tactic, of: TACTICS.length, name: tactic.name, learned: tactic.learned, missed: tactic.missed },
    }, state.lesson ? "" : advise(options));
    // the hand comes a moment after the state
    if (state.lesson && state.phase === "playing" && (hand.length > 0 || state.sides[seat].hand === 0)) { hint = (tactic ? tacticHint(tactic, match) : lessonHint(match, seat)) ?? hint; }
    coach.show(state.lesson && state.phase !== "finisher" && state.phase !== "over" ? hint?.text ?? null : null);
    if (!tactic) { hud.setRematch(state.sides[seat].rematch ? state.sides[1 - seat].name : null); }
    choice.show(choosing() && !picked && match.bets.length === 0 ? looking : []);
    const [bet = null] = live ? match.bets : [];
    gambles.show(bet, bet && gambler(bet));
    if (choosing() || state.phase === "finisher" || state.phase === "over") { deckView.hide(); }
    if (deckView.isOpen()) { showTurn(); }
    syncHand();
    syncLabels();
    const running = state.phase !== "finisher" && state.phase !== "over", local = (x: number, y: number, z: number) => { const at = scene.pointOnScreen(x, y, z); return at && ui.toLocal(at); };
    enemyHand.root.visible = running;
    playLog.root.visible = running && !state.lesson && !gambles.isMine(); // the coach is there, and on phones the cards of a Gamble
    enemyHand.set(state.sides[1 - seat].hand, local(-1.74, 0.15, -1), local(0, 0.3, -1.02));
    playLog.set([...state.plays ?? []], seat, [...state.sides].map((side) => side.name), watching, night.view()?.names[night.view().seat] ?? "");
    if (!running) { playLog.close(); }
  }

  /** What the HUD says about the other one of two, or about both to a spectator. */
  function pairInfo() {
    const { state } = room, waiting = waits(), other = waiting ? state.sides[0] : state.partner;
    if (!state.night || !state.partner.name) { return null; }
    return { name: other.name, both: night.view()?.names.join(" & ") ?? "", waits: waiting, iPassed: hasPassed(), partnerPassed: partnerPassed(), cards: other.hand, energy: other.energy, planets: other.energies.length - other.pile.length, connected: other.connected };
  }

  const usesOfMonster = (m: Monster) => [...usesOf(match, seat, m), ...gearsOn(match, m).flatMap((g) => gearUsesOf(match, seat, g))];
  const acts = (m: Monster) => actionOf(m.card) !== null || gearsOn(match, m).some((g) => actionOf(g.card) !== null);
  const dockGearInteractable = (g: Gear) => g.owner === seat && g.on === DOCK && (isEquipment(CARDS[g.card]) || actionOf(g.card) !== null);
  const dockGearReady = (g: Gear) => g.owner === seat && g.on === DOCK && canAct()
    && (equipUsesOf(match, seat, g).length > 0 || gearUsesOf(match, seat, g).length > 0);

  function aimingTargets(): Action[] {
    if (!acting?.aiming || !acting.row || !match) { return []; }
    const { row } = acting;
    if (row.kind === "equip") {
      const g = row.gearId !== null ? findGear(match, row.gearId) : null;
      return g ? equipUsesOf(match, seat, g) : [];
    }
    if (row.gearId !== null) {
      const g = findGear(match, row.gearId);
      return g ? gearUsesOf(match, seat, g) : [];
    }
    const m = acting.monster !== undefined ? match.monsters.find((m) => m.id === acting.monster) : null;
    return m ? usesOf(match, seat, m) : [];
  }

  /** Keeps the open Actions/Equip panel up to date, and closes it when it makes no sense any more. */
  function updateActing() {
    if (!acting || choosing() || lastPhase === "finisher" || lastPhase === "over") { acting = null; return; }
    if (acting.aiming) {
      if (!canAct() || aimingTargets().length === 0) { acting = null; }
      return;
    }
    const actionProblem = (aim: string, base: { type: "activate"; monster?: number; gear?: number }, self?: Monster) => {
      if (aim === "table") { return whyNot(match, seat, base); }
      const mine = aim === "ally" || aim === "other";
      const sample = match.monsters.find((t) => (t.owner === seat) === mine && !(aim === "other" && t === self) && !(aim === "enemyOnMoon" && t.zone === DOCK) && !hidden(match, t, seat));
      return sample ? whyNot(match, seat, { ...base, target: sample.id }) : "There's no target for it right now";
    };
    if (acting.monster !== undefined) {
      const m = match.monsters.find((m) => m.id === acting.monster);
      if (!m || m.owner !== seat || !acts(m)) { acting = null; return; }
      const rows: ActionRow[] = [];
      const selfAct = actionOf(m.card);
      if (selfAct) {
        const problem = !canAct() ? waitReason() : whyNotUse(match, seat, m) ?? (usesOf(match, seat, m).length > 0 ? null
          : actionProblem(selfAct.action.aim, { type: "activate", monster: m.id }, m));
        rows.push({ gearId: null, kind: "action", id: selfAct.id, problem });
      }
      for (const g of gearsOn(match, m)) {
        const gearAct = actionOf(g.card);
        if (!gearAct) { continue; }
        const problem = !canAct() ? waitReason() : whyNotUseGear(match, seat, g) ?? (gearUsesOf(match, seat, g).length > 0 ? null
          : actionProblem(gearAct.action.aim, { type: "activate", gear: g.id }, m));
        rows.push({ gearId: g.id, kind: "action", id: gearAct.id, problem });
      }
      if (!rows.length) { acting = null; return; }
      actionPanel.show(rows);
      return;
    }
    if (acting.gear !== undefined) {
      const g = findGear(match, acting.gear);
      if (!g || !dockGearInteractable(g)) { acting = null; return; }
      const card = CARDS[g.card];
      const rows: ActionRow[] = [];
      if (isEquipment(card)) {
        const problem = !canAct() ? waitReason() : whyNotEquip(match, seat, g) ?? (equipUsesOf(match, seat, g).length > 0 ? null : "You have no monster to equip it to");
        rows.push({ gearId: g.id, kind: "equip", id: g.card, problem });
      } else if (actionOf(g.card)) {
        const gearAct = actionOf(g.card);
        const problem = !canAct() ? waitReason() : whyNotUseGear(match, seat, g) ?? (gearUsesOf(match, seat, g).length > 0 ? null
          : actionProblem(gearAct.action.aim, { type: "activate", gear: g.id }));
        rows.push({ gearId: g.id, kind: "action", id: gearAct.id, problem });
      }
      if (!rows.length) { acting = null; return; }
      actionPanel.show(rows);
    }
  }

  function choices() {
    const moves = match.monsters.some((m) => m.zone === DOCK && movable(m));
    const cards = hand.some((c) => !pendingCards.has(c.id) && playable(c));
    const uses = match.monsters.some((m) => usesOfMonster(m).length > 0) || match.gears.some(dockGearReady);
    return { cards, moves, uses };
  }

  /** One short line about what to do next. */
  function advise({ cards, moves, uses }: { cards: boolean; moves: boolean; uses: boolean }): string {
    if (watching) { return room.state.phase === "playing" ? `${nameOf(activeSeat(match))}'s move` : ""; }
    if (hasPassed()) { return `Waiting for ${pairInfo()?.name ?? "your partner"} to pass`; }
    if (waits() && room.state.phase === "playing" && !match.showdown) { return match.turn === seat ? "You're next, after the enemy" : "It's your turn next"; }
    if (!canAct() || choosing()) { return ""; }
    if (acting?.aiming) { return acting.row?.kind === "equip" ? "Pick one of your monsters to equip" : "Pick a target for the Action"; }
    if (match.showdown) {
      const note = partnerPassed() ? `${pairInfo()?.name ?? "Partner"} passed. ` : "";
      if (moves) { return `${note}Drag in more monsters, or pass`; }
      if (uses) { return `${note}${cards ? "Play a Showdown Trick, use an Action, or pass" : "Click a monster or Gear for its Action, or pass"}`; }
      return cards ? `${note}Play a Showdown Trick, or pass` : note ? `${note}Pass to continue` : "No Trick to play. Pass";
    }
    if (moves) { return "Drag a glowing monster to a moon"; }
    if (cards) { return "Drag a card onto the table"; }
    if (uses) { return "Click a monster or Gear to use it"; }
    if (hand.length > 0 && hand.every(({ card }) => costOf(match, seat, CARDS[card]) > match.sides[seat].energy)) { return "Your cards cost more energy than you have. End your turn"; }
    return "Nothing left to do. End your turn";
  }

  /** Every way this card could be played right now. */
  const targets = (card: HandCard): PlayAction[] => playsOf(match, seat, card);
  const playable = (card: HandCard) => canAct() && targets(card).length > 0;

  /** Why a card can't be played right now, or null when it can. If it has nothing to be aimed at, it says so unless every try fails the same way. */
  function problemWith(card: HandCard): string | null {
    if (!canAct()) { return !match.showdown && CARDS[card.card].showdown ? "Wait for your turn, or for a showdown" : waitReason(); }
    const reason = whyNotCard(match, seat, card.card);
    if (reason || targets(card).length > 0) { return reason; }
    const play = { type: "play" as const, card: card.id };
    const { aim } = CARDS[card.card];
    if (aim === "table") { return whyNot(match, seat, play); }
    const tries = aim === "moon" ? match.moons.map((_, moon) => whyNot(match, seat, { ...play, moon }))
      : match.monsters.filter((m) => (m.owner === seat) === (aim === "ally")).map((m) => whyNot(match, seat, { ...play, monster: m.id }));
    return new Set(tries).size === 1 ? tries[0] : "There's no target for it right now";
  }

  /** Says why something can't be done. */
  function refuse(reason: string) { hud.refuse(reason); audio.play("error"); }

  function send(action: Action) {
    const reason = whyNot(match, seat, action);
    if (reason) { return refuse(reason); }
    if (action.type === "pick") {
      picked = match.bets.length === 0;
    } else if (action.type === "play") {
      pendingCards.set(action.card, time + 1);
    } else if (action.type === "move") {
      pendingMoves.set(action.monster, { to: action.to, from: match.monsters.find((m) => m.id === action.monster).zone, until: time + 1 });
    }
    room.send("act", action);
    dirty = true;
  }

  function endTurn() {
    if (choosing()) { return refuse(chooseFirst()); }
    if (!canAct()) { return; }
    if (match.showdown) { return send({ type: "pass" }); }
    if (time - showdownEnd > 1) { room.send("endTurn"); }
  }

  const say = (text: string, color: number) => {
    if (color === COLORS.danger) { audio.play("error"); }
    if (hud.root.visible) { return hud.say(text, color); }
    notice.text = text;
    notice.style.fill = color;
    noticeTime = 3;
  };
  const notice = label("", 22, { stroke: { color: COLORS.space, width: 6 } });
  notice.anchor.set(0.5);
  notice.eventMode = "none"; // it lies over every panel, also once it has faded
  let noticeTime = 0;
  over.addChild(notice);

  // ---------------------------------------------------------------- events

  function float(text: string, at: Point | null, color: number, fontSize = 34, hit = false) {
    if (!at) { return; }
    const node = label(text, fontSize, { fontWeight: "900", fill: color, stroke: { color: COLORS.space, width: 7 } });
    node.anchor.set(0.5);
    ui.toLocal(at, undefined, node.position);
    labels.addChild(node);
    floaters.push({ text: node, life: 1.3, side: hit ? (Math.random() - 0.5) * 90 : 0, pop: hit ? 1 : 0 });
  }

  function showDamage(id: number, amount: number) {
    const m = match.monsters.find((m) => m.id === id);
    if (m) { strike(m, amount, m.damage + amount >= powerOf(match, m)); }
  }

  function strike(m: Monster, amount: number, lethal: boolean) {
    const { id } = m;
    scene.hit(id, amount, lethal);
    float(`-${amount}`, scene.pieceOnScreen(id, 0.8), lethal ? COLORS.lamp : COLORS.danger, Math.min(62, 34 + amount * 3) + (lethal ? 6 : 0), true);
    if (powers.has(id)) { powers.get(id).jolt = 1; }
    if (m.zone !== DOCK) { moonLabels[m.zone].jolt = 1; }
  }

  /** As Deathskull in Space Wood is played, damage waits until its swarm lands. Returns the events to show at once. */
  function showSwarm(events: GameEvent[]): GameEvent[] {
    const play = events.find((e) => e.type === "play" && e.card === "cindra-skull");
    if (!match || play?.type !== "play") { return events; }
    const blows = new Map<number, (() => void)[]>(), taken = new Map<number, number>();
    for (const event of events) {
      const m = (event.type === "damage" || event.type === "block") && match.monsters.find((m) => m.id === event.monster);
      if (!m) { continue; }
      const all = blows.get(m.id) ?? [];
      if (event.type === "damage") {
        const damage = (taken.get(m.id) ?? m.damage) + event.amount, lethal = damage >= powerOf(match, m);
        taken.set(m.id, damage);
        all.push(() => strike(m, event.amount, lethal));
      } else {
        all.push(() => showEvent(event));
      }
      blows.set(m.id, all);
    }
    audio.play("swarm");
    scene.swarm(play.monster, [...blows].map(([id, all]) => {
      struck.add(id);
      return { id, land: () => { struck.delete(id); dirty = true; if (match) { for (const blow of all) { blow(); } } } };
    }));
    return events.filter((e) => e.type !== "damage" && e.type !== "block");
  }

  /** As Deny or Thunder Bolt destroys a monster, that waits until it's struck. Returns the events to show at once. */
  function showDenial(events: GameEvent[]): GameEvent[] {
    const deny = events.find((e) => ((e.type === "play" && !match?.showdown) || (e.type === "resolve" && !e.fizzled)) && (e.card === "mosshara-deny" || e.card === "cafe-thunder"));
    if (!match || (deny?.type !== "play" && deny?.type !== "resolve")) { return events; }
    const m = match.monsters.find((m) => m.id === deny.monster);
    if (!m) { return events; }
    const blows = events.filter((e) => e.type === "damage").filter((e) => e.monster === m.id);
    struck.add(m.id);
    const land = () => {
      struck.delete(m.id);
      dirty = true;
      if (match) { for (const blow of blows) { strike(m, blow.amount, true); } }
    };
    const thunder = deny.card === "cafe-thunder";
    audio.play(thunder ? "thunder" : "deny");
    if (thunder) { scene.thunder(m.id, land); } else { scene.deny(m.id, deny.seat, land); }
    return events.filter((e) => e.type !== "damage" || e.monster !== m.id);
  }

  /** As Horizon's Edge destroys monsters, that waits until its cut goes through. Returns the events to show at once. */
  function showSevering(events: GameEvent[]): GameEvent[] {
    const cut = events.findIndex((e) => e.type === "trigger" && e.card === "cafe-sword");
    if (cut === -1 || !match) { return events; }
    // the server says who it hit just before
    const blows = events.slice(events.slice(0, cut).findLastIndex((e) => e.type !== "damage") + 1, cut).filter((e) => e.type === "damage");
    const { monsters } = match, hit = blows.flatMap(({ monster, amount }) => { const m = monsters.find((m) => m.id === monster); return m ? [{ m, amount }] : []; });
    if (!hit.length) { return events; }
    audio.play("sever");
    for (const { m } of hit) { struck.add(m.id); }
    scene.sever(hit.map(({ m }) => m.id), () => {
      for (const { m } of hit) { struck.delete(m.id); }
      dirty = true;
      if (match) { for (const { m, amount } of hit) { strike(m, amount, true); } }
    });
    return events.filter((e) => e.type !== "damage" || !blows.includes(e));
  }

  /** Says who won the clash, and lets the winners cheer. The match still shows both sides as they went in. */
  function showClashResult(events: GameEvent[]) {
    if (clashing === -1 || !match || !events.some((e) => e.type === "damage" || e.type === "block")) { return; }
    // by who is left standing: Shields, Armor and Daze can turn it against the higher total
    const left = (who: number) => at(match, clashing, who).filter((m) => m.damage < powerOf(match, m)
      - events.reduce((sum, e) => sum + (e.type === "damage" && e.monster === m.id ? e.amount : 0), 0)).length > 0;
    const mine = left(seat), theirs = left(1 - seat);
    if (mine && theirs) {
      verdict = { text: "Both sides held! Attackers go home", color: COLORS.lamp, wait: 0.5 };
    } else if (!mine && !theirs) {
      verdict = { text: "Everyone's down!", color: COLORS.lamp, wait: 0.5 };
    } else {
      verdict = { text: watching ? `${nameOf(mine ? seat : 1 - seat)} wins the clash!` : mine ? "Clash won!" : "Clash lost", color: sideColor(mine), wait: 0.5 };
      for (const m of at(match, clashing, mine ? seat : 1 - seat)) { scene.cheer(m.id); }
    }
    clashing = -1;
  }

  /** Someone with an entrance of their own was just played: it has its own sound. */
  let entering = false;
  /** What Tricks and Gear look like as they take effect. A Trick that happens twice is seen twice. */
  function showSpells(events: GameEvent[]) {
    if (!match) { return; }
    for (const event of events) {
      if (event.type === "play" && scene.announce(event.card, event.seat)) { entering = true; }
      const look = spellIn(event, match.showdown !== null);
      if (look && "seat" in event) { scene.spell(look, castOf(look, event, events, match), event.type === "echo" ? 0.5 : 0); }
    }
  }

  function showEvent(event: GameEvent) {
    if (!match) { return; }
    if (event.type === "play" || event.type === "equip") { audio.play("cardPlay"); }
    const whereOf = (monster?: number, gear?: number, moon?: number) => {
      if (monster !== undefined) { return scene.pieceOnScreen(monster, 1.6); }
      if (gear !== undefined) { return scene.gearOnScreen(gear, 0.5); }
      return scene.moonOnScreen(moon ?? match.showdown?.moon ?? 0);
    };
    if (event.type === "showdown") {
      hud.say("Showdown!", COLORS.lamp);
    } else if (event.type === "equip") {
      float("Equipped", scene.pieceOnScreen(event.monster, 1.6), sideColor(event.seat === seat), 24);
    } else if (event.type === "resolve") {
      const about = event.monster ?? (event.source !== -1 ? event.source : undefined);
      const gearAt = about === undefined && event.gear !== undefined && event.gear !== -1 ? event.gear : undefined;
      const where = about !== undefined ? scene.pieceOnScreen(about, 2) : gearAt !== undefined ? scene.gearOnScreen(gearAt, 0.55) : scene.moonOnScreen(event.moon ?? match.showdown?.moon ?? 0);
      float(CARDS[event.card].name, where, sideColor(event.seat === seat), 26);
      if (event.fizzled) { hud.refuse(`${CARDS[event.card].name} lost its target`); }
    } else if (event.type === "activate") {
      float("Action", whereOf(event.monster, event.gear), COLORS.lamp, 24);
    } else if (event.type === "clash") {
      clashing = event.moon;
      scene.lunge(match, event.moon);
    } else if (event.type === "trigger") {
      if (event.trigger === "attacking" && event.monster !== undefined) { scene.jab(event.monster); }
      float((event.ability ? KEYWORDS[event.ability] : TRIGGERS[event.trigger]).name, whereOf(event.monster, event.gear), COLORS.lamp, 22);
    } else if (event.type === "damage") {
      showDamage(event.monster, event.amount);
    } else if (event.type === "block") {
      scene.block(event.monster);
      float("Blocked", scene.pieceOnScreen(event.monster, 0.8), COLORS.shield, 28);
    } else if (event.type === "echo") {
      float(`${CARDS[event.card].name} again`, event.monster !== undefined ? scene.pieceOnScreen(event.monster, 1.6) : scene.moonOnScreen(event.moon ?? match.showdown?.moon ?? 0), sideColor(event.seat === seat), 24);
    } else if (event.type === "draw") {
      scene.jab(event.monster);
      float(`Quickdraw ${event.amount}`, scene.pieceOnScreen(event.monster, 1.6), COLORS.lamp, 24);
    } else if (event.type === "bet") {
      gambles.end(event, gambler({ seat: event.seat, crew: match.bets[0]?.id === event.id ? match.bets[0].crew : undefined }));
    } else if (event.type === "bounty") {
      float(`Bounty: ${event.amount} card${event.amount === 1 ? "" : "s"}`, scene.pieceOnScreen(event.monster, 1.4), sideColor(event.seat === seat), 26);
    } else if (event.type === "saved") {
      float("Saved", scene.pieceOnScreen(event.monster, 1.2), COLORS.shield, 26);
    } else if (event.type === "capture") {
      scene.celebrate(event.moon, sideColor(event.seat === seat));
      float("Captured +1", scene.moonOnScreen(event.moon), sideColor(event.seat === seat));
    } else if (event.type === "hold") {
      float("Held +1", scene.moonOnScreen(event.moon), sideColor(event.seat === seat), 28);
    } else if (event.type === "charm") {
      hud.jolt(event.seat === seat, event.charm);
      if (event.monster !== undefined) { float(CHARMS[event.charm].name, scene.pieceOnScreen(event.monster, 1.6), sideColor(event.seat === seat), 22); }
    } else if (event.type === "mark") {
      if (event.monster !== undefined) { float(ENGRAVINGS[event.engraving].name, scene.pieceOnScreen(event.monster, 1.4), sideColor(event.seat === seat), 22); }
      else { float(`${CARDS[event.card].name}: ${ENGRAVINGS[event.engraving].name}`, scene.moonOnScreen(match.showdown?.moon ?? 0), sideColor(event.seat === seat), 22); }
      if (ENGRAVINGS[event.engraving].costly) { hud.say(`${ENGRAVINGS[event.engraving].name}: -${MARK_LIGHT} Light`, COLORS.danger); }
    } else if (event.type === "dark") {
      hud.say(`The dark takes ${event.amount} Light`, COLORS.danger);
    }
  }

  /** Whether somebody else did it, so it needs showing. */
  const theirs = (who: number, crew?: number) => who !== seat || watching || (inPair() ? (crew !== undefined ? crew !== myCrew() : waits()) : false);

  /** Shows the enemy's cards behind these events: what they played, and monsters whose effect went off. */
  function showCauses(events: GameEvent[]) {
    if (!match) { return; }
    const actorName = (who: number, crew?: number) => who === 0 && inPair() ? (crew === undefined || crew === room.state.lead ? nameOf(0) : room.state.partner.name) : nameOf(who);
    const show = (event: { seat: number; card: string; look?: string; monster?: number; gear?: number; moon?: number }, caption: string, touched?: Touch[]) => {
      const { monster, gear, moon } = event;
      const spot = monster === undefined && gear === undefined && moon === undefined ? null : placeOf(monster !== undefined ? { monster } : gear !== undefined ? { gear } : { moon });
      played.show({ card: event.card, look: event.look, caption, color: sideColor(event.seat === seat), spot, touched: touched && touchedAt(touched) });
    };
    const reacted = new Set<string>();
    for (const event of events) {
      // keywords only change the monster itself, and "On Play" comes with the card that was played
      if (event.type !== "trigger" || event.ability || event.trigger === "played" || !theirs(event.seat)) { continue; }
      const key = `${event.seat}/${event.card}/${event.trigger}`;
      if (!reacted.has(key)) { show(event, TRIGGERS[event.trigger].name); }
      reacted.add(key);
    }
    // last, so it's in front of the monsters that reacted to it
    for (const event of events) {
      if (event.type === "resolve" && theirs(event.seat, event.crew)) {
        const action = event.source !== -1 || (event.gear ?? -1) !== -1;
        // an Action leads to who uses it, and from there to whom it touches
        const user: Omit<Place, "last"> = event.source !== -1 ? { monster: event.source, gear: undefined, moon: undefined } : { monster: undefined, gear: event.gear, moon: undefined };
        show(action ? { ...event, ...user } : { ...event, gear: undefined }, event.fizzled ? "Lost its target" : `${actorName(event.seat, event.crew)}'s ${action ? "Action" : "Trick"}`, action ? undefined : event.touched);
      } else if (event.type === "activate" && theirs(event.seat, event.crew) && !event.waits) {
        show(event, `${actorName(event.seat, event.crew)}'s Action`);
      } else if (event.type === "equip" && theirs(event.seat)) {
        show(event, `${nameOf(event.seat)} equips`);
      } else if (event.type === "play" && theirs(event.seat, event.crew) && !match.showdown) { // the chain shows the others
        show(event, `${actorName(event.seat, event.crew)} plays`, event.touched);
      }
    }
  }

  /** Where something on the table is, and where it was once it's gone. */
  function placeOf(what: Omit<Place, "last">): Place {
    const place: Place = { ...what, last: null };
    reach.spot(place);
    return place;
  }
  const touchedAt = (touched: Touch[]): Touched[] => touched.map(({ id, what }) => ({ what, at: placeOf({ monster: id }) }));

  /** Lines from whoever did something to everyone it touched. What a card of theirs does comes from the card, in `showCauses`. */
  function showTouched(events: GameEvent[]) {
    if (!match) { return; }
    for (const event of events) {
      if (event.type === "draw") {
        const shooter = match.monsters.find((m) => m.id === event.monster);
        reach.trace(placeOf({ monster: event.monster }), touchedAt([{ id: event.target, what: "hurt" }]), sideColor(shooter?.owner === seat));
      }
      if (!("touched" in event) || !event.touched) { continue; }
      let from: Omit<Place, "last"> | null = null;
      if (event.type === "trigger") { from = event.gear !== undefined && (event.monster === undefined || findGear(match, event.gear)?.on === DOCK) ? { gear: event.gear } : { monster: event.monster }; }
      else if (event.type === "activate") { from = event.monster !== undefined ? { monster: event.monster } : { gear: event.gear }; }
      else if (event.type === "resolve" && event.source !== -1) { from = { monster: event.source }; }
      else if (event.type === "resolve" && (event.gear ?? -1) !== -1) { from = { gear: event.gear }; }
      else if (event.type === "bet" && (match.bets[0]?.monster ?? -1) !== -1) { from = { monster: match.bets[0].monster }; }
      else if ((event.type === "charm" || event.type === "mark") && event.monster !== undefined) { from = { monster: event.monster }; }
      else if ((event.type === "play" || event.type === "resolve") && theirs(event.seat, event.crew)) { continue; }
      reach.trace(from && placeOf(from), touchedAt(event.touched), sideColor(event.seat === seat));
    }
  }

  // ---------------------------------------------------------------- hand, labels and preview

  function syncHand() {
    const ids = new Set(hand.map((c) => c.id));
    for (const id of pendingCards.keys()) { if (!ids.has(id)) { pendingCards.delete(id); } }
    for (let i = handSprites.length - 1; i >= 0; i--) {
      if (!ids.has(handSprites[i].id)) {
        const [gone] = handSprites.splice(i, 1);
        if (hovered.card === gone) { hovered = {}; }
        if (drag?.kind === "card" && drag.card === gone) { drag = null; }
        gone.sprite.destroy();
      }
    }
    let drawn = 0;
    for (const { id, card, look } of hand) {
      if (handSprites.some((h) => h.id === id)) { continue; }
      audio.play("cardDraw", { delay: drawn++ * 0.12 });
      const sprite = art.view(card, readLook(look));
      sprite.position.set(size.width + 120, size.height);
      handLayer.addChild(sprite);
      handSprites.push({ id, card, look, sprite, x: 0, y: 0, scale: CARD_SCALE, price: null, mark: null });
    }
    for (const h of handSprites) {
      h.sprite.tint = playable(h) ? 0xffffff : 0x8a8098;
      const mark = markOf(match.sides[seat], h.card);
      if ((h.mark?.id ?? "") !== mark) {
        h.mark?.node.destroy({ children: true });
        h.mark = mark ? { id: mark, node: engravingMark(mark, 1) } : null;
        // on the left, where the next card doesn't cover it
        if (h.mark) { h.mark.node.position.set(36 - CARD_WIDTH / 2, CARD_HEIGHT * -0.02); h.sprite.addChild(h.mark.node); }
      }
      // a Trick that's cheaper right now shows that over its printed cost
      const card = CARDS[h.card], price: Cost = watching ? card : priceOf(match, seat, card), key = priceKey(card, price);
      if ((h.price?.key ?? "") === key) { continue; }
      h.price?.node.destroy({ children: true });
      h.price = null;
      if (!key) { continue; }
      const node = cheaperPrice(card, price);
      h.sprite.addChild(node);
      h.price = { key, node };
    }
  }

  /** Which planet of a card's printed Power cost it doesn't have to pay right now: its place in the column, or -1. */
  function sparedOf(card: Card, price: Cost): number {
    let place = 0;
    for (const [planet, count] of recycled(card)) {
      place += count;
      if ((price.recycle?.[planet] ?? 0) < count) { return place - 1; }
    }
    return -1;
  }
  /** What's different about a price from the printed one, "" for nothing. */
  const priceKey = (card: Card, price: Cost) => {
    const spared = sparedOf(card, price);
    return price.cost === card.cost && spared < 0 ? "" : `${price.cost}/${spared}`;
  };
  /** Around the middle of a card: its cheaper energy, and the Power it doesn't cost anymore crossed out. */
  function cheaperPrice(card: Card, price: Cost): Container {
    const node = new Container({ x: 42 - CARD_WIDTH / 2, y: 42 - CARD_HEIGHT / 2 }), g = new Graphics();
    node.addChild(g);
    const spared = sparedOf(card, price);
    if (spared >= 0) {
      const y = 52 + spared * 37;
      g.circle(0, y, 18).fill({ color: COLORS.panel, alpha: 0.72 }).circle(0, y, 16).stroke({ width: 3, color: CHEAPER })
        .moveTo(-12, y + 12).lineTo(12, y - 12).stroke({ width: 4.5, color: CHEAPER, cap: "round" });
    }
    if (price.cost !== card.cost) {
      const text = label(String(price.cost), 38, { fontWeight: "900", fill: COLORS.ink });
      text.anchor.set(0.5);
      g.circle(0, 0, 32).fill(COLORS.panel).circle(0, 0, 28).fill(CHEAPER);
      node.addChild(text);
    }
    return node;
  }

  /** Under the Power of who is damaged: a piece for each Power and how much is left. The lost ones are red and only a thin line, so it doesn't take colors to see them. The large number stays, since that's what it still deals. */
  function drawWounds({ root, bar, left }: Wounds, power: number, damage: number) {
    const width = 46, height = 7, rest = Math.max(0, power - damage), pieces = power <= 10 ? power : 1, gap = 2, thin = 2;
    const piece = (width - gap * (pieces - 1)) / pieces;
    left.text = String(rest);
    left.position.set(width + 5, height / 2);
    const whole = width + 5 + left.width;
    root.x = -whole / 2;
    bar.clear().roundRect(-3, -3, width + 6, height + 6, 5).roundRect(width - 6, height / 2 - 9, left.width + 15, 18, 6).fill(COLORS.space);
    if (pieces === 1) { // too many to tell apart, or only one
      const kept = width * (power > 0 ? rest / power : 0);
      bar.rect(0, 0, kept, height).fill(LIFE).rect(kept, (height - thin) / 2, width - kept, thin).fill(COLORS.danger);
      return;
    }
    for (let i = 0; i < pieces; i++) {
      if (i < rest) { bar.rect(i * (piece + gap), 0, piece, height).fill(LIFE); } else { bar.rect(i * (piece + gap), (height - thin) / 2, piece, thin).fill(COLORS.danger); }
    }
  }

  function syncLabels() {
    const alive = new Set(match.monsters.map((m) => m.id));
    for (const [id, { root }] of powers) {
      if (!alive.has(id) && !struck.has(id)) { root.destroy({ children: true }); powers.delete(id); }
    }
    for (const m of match.monsters) {
      let entry = powers.get(m.id);
      if (!entry) {
        const root = new Container();
        const text = label("", 32, { fontWeight: "900", stroke: { color: COLORS.space, width: 7 } });
        const note = label("", 14, { fill: COLORS.muted, stroke: { color: COLORS.space, width: 5 } });
        text.anchor.set(0.5);
        note.anchor.set(0.5);
        note.position.y = -24;
        const wounds: Wounds = { root: new Container({ y: 18 }), bar: new Graphics(), left: label("", 15, { fontWeight: "900", fill: LIFE }) };
        wounds.left.anchor.set(0, 0.5);
        wounds.root.addChild(wounds.bar, wounds.left);
        const trend = new Graphics({ y: -1 });
        const bolt = new Graphics({ y: -6 });
        const armor = new Container({ x: -32, y: -2 });
        const plates = label("", 17, { fontWeight: "900", fill: COLORS.ink });
        plates.anchor.set(0.5);
        armor.addChild(new Graphics().poly([-14, -13, 0, -17, 14, -13, 13, 4, 0, 17, -13, 4]).fill(COLORS.shield).stroke({ width: 3, color: COLORS.space }), plates);
        const counted = (shape: Graphics) => {
          const mark = new Container({ y: -2 }), count = label("", 17, { fontWeight: "900", fill: COLORS.ink });
          count.anchor.set(0.5);
          mark.addChild(shape, count);
          return mark;
        };
        // a price on its head: a sheriff's star
        const bounty = counted(new Graphics().star(0, 0, 5, 19, 11.5).fill(COLORS.lamp).stroke({ width: 3, color: COLORS.space, join: "round" }));
        // Quickdraw: a sight
        const sight = new Graphics().circle(0, 0, 12).fill(COLORS.danger).stroke({ width: 3, color: COLORS.space });
        for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { sight.moveTo(x * 11, y * 11).lineTo(x * 17, y * 17).stroke({ width: 3.5, color: COLORS.danger }); }
        const quick = counted(sight);
        // the hood of someone in Stealth
        const sign = new Graphics({ y: -4 }).circle(0, 0, 14).fill(COLORS.space).circle(0, 0, 12).fill(STEALTH).poly([9, 3, 17, 0, 15, 8]).fill(STEALTH)
          .roundRect(-9, -5, 18, 8, 4).fill(COLORS.text).circle(-4, -1, 2.2).circle(4, -1, 2.2).fill(COLORS.space);
        root.addChild(wounds.root, text, trend, note, bolt, armor, bounty, quick, sign);
        labels.addChild(root);
        entry = { root, text, wounds, trend, note, bolt, armor, bounty, quick, sign, jolt: 0 };
        powers.set(m.id, entry);
      }
      if (struck.has(m.id)) { continue; }
      const power = powerOf(match, m);
      entry.text.text = String(power);
      entry.wounds.root.visible = m.damage > 0;
      if (entry.wounds.root.visible) { drawWounds(entry.wounds, power, m.damage); }
      // stronger or weaker than on its card: a color, and an arrow for whoever can't tell the colors apart
      const change = Math.sign(power - CARDS[m.card].power), color = change > 0 ? 0xa8f0a0 : change < 0 ? 0xc9a6ff : COLORS.text;
      entry.text.style.fill = color;
      entry.trend.visible = change !== 0;
      const digits = 9 * entry.text.text.length;
      if (change) { entry.trend.clear().poly([-5, change * 4, 5, change * 4, 0, change * -5]).stroke({ width: 5, color: COLORS.space, join: "round" }).fill(color).x = digits + 6; }
      entry.bolt.x = change ? Math.max(30, digits + 25) : 30;
      // a spark for who has an Action, lit while it can be used
      entry.bolt.visible = acts(m);
      if (entry.bolt.visible) {
        const lit = m.owner === seat && canAct() && usesOfMonster(m).length > 0;
        entry.bolt.clear().circle(0, 0, 12).fill(lit ? COLORS.lamp : COLORS.panel).stroke({ width: 2, color: lit ? COLORS.text : COLORS.line })
          .poly([2, -9, -6, 2, -1, 2, -2, 9, 6, -2, 1, -2]).fill(lit ? COLORS.ink : COLORS.muted);
      }
      entry.note.text = m.dazed ? "dazed" : m.pinned ? "pinned" : m.tired ? "zzz" : "";
      entry.armor.visible = m.armor > 0;
      if (entry.armor.visible) { (entry.armor.children[1] as Text).text = String(m.armor); }
      const draws = quickdrawOf(match, m);
      for (const [mark, count] of [[entry.bounty, m.bounty], [entry.quick, draws]] as const) {
        mark.visible = count > 0;
        if (mark.visible) { (mark.children[1] as Text).text = String(count); }
      }
      entry.sign.visible = hidden(match, m, 1 - m.owner);
      // side by side, left of the number
      let left = -2;
      for (const mark of [entry.armor, entry.quick, entry.bounty, entry.sign]) { if (mark.visible) { left -= 32; mark.x = left; } }
    }
    const dockedGearIds = new Set<number>();
    for (const g of match.gears) {
      if (g.on !== DOCK) { continue; }
      const showBolt = g.owner === seat && (isEquipment(CARDS[g.card]) || actionOf(g.card) !== null);
      if (!showBolt) { continue; }
      dockedGearIds.add(g.id);
      let bolt = gearBolts.get(g.id);
      if (!bolt) {
        bolt = new Graphics();
        labels.addChild(bolt);
        gearBolts.set(g.id, bolt);
      }
      const lit = dockGearReady(g);
      bolt.clear().circle(0, 0, 10).fill(lit ? COLORS.lamp : COLORS.panel).stroke({ width: 2, color: lit ? COLORS.text : COLORS.line })
        .poly([2, -7, -5, 1.5, -1, 1.5, -2, 7, 5, -1.5, 1, -1.5]).fill(lit ? COLORS.ink : COLORS.muted);
    }
    for (const [id, bolt] of gearBolts) {
      if (!dockedGearIds.has(id)) { bolt.destroy({ children: true }); gearBolts.delete(id); }
    }
    match.moons.forEach((moon, i) => {
      const { root, back, text } = moonLabels[i];
      const mine = totalPower(match, i, seat), theirs = totalPower(match, i, 1 - seat);
      const contested = at(match, i, 0).length > 0 && at(match, i, 1).length > 0;
      root.visible = room.state.phase !== "finisher" && room.state.phase !== "over";
      const owner = moon.holder === -1 ? "" : watching ? nameOf(moon.holder) : moon.holder === seat ? "Yours" : "Theirs";
      text.text = contested ? `${mine} vs ${theirs}` : owner ? owner : at(match, i, seat).length || (watching && at(match, i, 1 - seat).length) ? "Capturing" : "Free";
      const color = contested ? (mine > theirs ? COLORS.teal : mine < theirs ? COLORS.pink : COLORS.lamp)
        : moon.holder !== -1 ? sideColor(moon.holder === seat) : COLORS.muted;
      text.style.fill = color;
      const width = text.width + 24;
      back.clear().roundRect(-width / 2, -15, width, 30, 15).fill({ color: COLORS.panel, alpha: 0.9 }).stroke({ width: 2, color });
    });
  }

  function describe(m: Monster): string {
    const notes: string[] = m.owner === seat && stateNote(m.card) ? [stateNote(m.card)] : [], engraved = markOf(match.sides[m.owner], m.card);
    if (engraved) { notes.push(plainWords(engraved, m.card)); }
    if (m.damage > 0) {
      const power = powerOf(match, m);
      notes.push(`Damaged: ${m.damage} of ${power}, heals at end of turn`);
      if (!m.dazed) { notes.push(`Still deals ${power} in a clash`); }
    }
    if (m.grown) { notes.push(`Grow: +${m.grown} so far`); }
    if (m.bonus) { notes.push(m.bonus > 0 ? `Boost: +${m.bonus}` : `Weaken: ${m.bonus}`); }
    if (m.surge) { notes.push(`${m.surge > 0 ? "Surge: +" : ""}${m.surge} ${m.surge > 0 ? "" : "Power "}this turn`); }
    if (m.armor) { notes.push(`Armor: takes the next ${m.armor} damage`); }
    if (m.dazed) { notes.push("Dazed: deals no clash damage this turn"); }
    if (m.fate) { notes.push(m.fate === 1 ? "Safety Net: goes to its dock instead of being destroyed" : "Return Ticket: goes back to its owner's hand if it's destroyed"); }
    if (m.shielded) { notes.push("Shield: blocks the next damage"); }
    if (m.bounty) { notes.push(`Bounty: ${watching ? "the other player draws" : m.owner === seat ? "the enemy draws" : "you draw"} ${m.bounty} card${m.bounty === 1 ? "" : "s"} when it's destroyed`); }
    const draws = quickdrawOf(match, m);
    if (draws) { notes.push(`Quickdraw: deals ${draws} damage to the strongest enemy there, right before a clash${m.quick ? `. ${m.quick} of it only this turn` : ""}`); }
    if (m.zone !== DOCK && match.moons[m.zone].shadow & (1 << m.owner)) { notes.push("Long Shadow +2"); }
    if (hidden(match, m, 1 - m.owner)) { notes.push(m.owner === seat ? "In Stealth: the enemy can't target it until it's on a moon. You can" : "In Stealth: you can't target it until it's on a moon"); }
    if (m.pinned) { notes.push("Pinned: can't move on its next turn"); }
    else if (m.owner === seat && match.turn === seat && !match.showdown) {
      notes.push(m.tired ? "Resting. Ready next turn" : movesLeft(match, m) > 0 ? "Ready to move" : "Already moved");
    }
    return notes.join("\n");
  }

  function describeGear(g: Gear): string {
    const card = CARDS[g.card];
    const notes: string[] = [];
    if (isEquipment(card)) {
      notes.push(g.owner === seat ? "Unattached in your dock. Click or drag onto one of your monsters to Equip" : "Unattached Equipment in their dock");
    } else {
      notes.push(g.owner === seat ? "Standing in your dock" : "Standing in their dock");
      if (card.action && g.acts > 0) { notes.push("Action used this turn"); }
    }
    return notes.join("\n");
  }

  // ---------------------------------------------------------------- pointer

  function cardUnder(p: Point): HandSprite | undefined {
    const at = ui.toLocal(p);
    const inside = (h: HandSprite, scale: number) =>
      Math.abs(at.x - h.sprite.x) < (CARD_WIDTH * scale) / 2 && at.y > h.sprite.y - (CARD_HEIGHT * scale) / 2;
    if (hovered.card && inside(hovered.card, hovered.card.sprite.scale.x) && Math.abs(at.x - hovered.card.x) < CARD_WIDTH * CARD_SCALE * 0.55) { return hovered.card; }
    return handSprites.findLast((h) => !pendingCards.has(h.id) && inside(h, CARD_SCALE));
  }

  /** The closest of these to a point, if it's within `reach` UI pixels. */
  function nearest(p: Point, ids: Iterable<number>, spot: (id: number) => Point | null, reach: number): { id: number; distance: number } | undefined {
    let best: { id: number; distance: number } | undefined;
    for (const id of ids) {
      const at = spot(id), distance = at ? Math.hypot(at.x - p.x, at.y - p.y) : Infinity;
      if (distance < (best?.distance ?? reach * ui.scale.x)) { best = { id, distance }; }
    }
    return best;
  }

  const monsterUnder = (p: Point, accept: (id: number) => boolean = () => true) => nearest(p, scene.pieces.keys(), (id) => (accept(id) ? scene.pieceOnScreen(id, 0.45) : null), 46)?.id;

  /** The monster or dock Gear at a point: they stand side by side, so the closer one. */
  function pieceUnder(p: Point): { monster?: number; gear?: number } {
    const monster = nearest(p, scene.pieces.keys(), (id) => scene.pieceOnScreen(id, 0.45), 46), gear = nearest(p, scene.gearPieces.keys(), (id) => scene.gearOnScreen(id, 0.22), 38);
    if (gear && !(monster && monster.distance <= gear.distance)) { return { gear: gear.id }; }
    return monster ? { monster: monster.id } : {};
  }

  /** UI pixels the mouse must move on a monster or dock Gear before a click turns into a drag. */
  const MOUSE_DRAG = 16;

  function boltUnder(p: Point): { monster?: number; gear?: number } | null {
    if (!match || watching || choosing() || lastPhase === "over" || lastPhase === "finisher") { return null; }
    const at = ui.toLocal(p);
    let best: { monster?: number; gear?: number } | null = null;
    let bestDistance = Infinity;
    for (const [id, entry] of powers) {
      if (!entry.root.visible || !entry.bolt.visible) { continue; }
      const m = match.monsters.find((m) => m.id === id);
      if (!m || m.owner !== seat || !acts(m)) { continue; }
      const distance = Math.hypot(at.x - (entry.root.x + entry.bolt.x), at.y - (entry.root.y + entry.bolt.y));
      if (distance < 18 && distance < bestDistance) { best = { monster: id }; bestDistance = distance; }
    }
    for (const [id, bolt] of gearBolts) {
      if (!bolt.visible) { continue; }
      const g = findGear(match, id);
      if (!g || !dockGearInteractable(g)) { continue; }
      const distance = Math.hypot(at.x - bolt.x, at.y - bolt.y);
      if (distance < 16 && distance < bestDistance) { best = { gear: id }; bestDistance = distance; }
    }
    return best;
  }

  function moveRefusal(m: Monster): string | null {
    const reason = waits() && match.showdown?.opening ? "Only the attacker can add monsters"
      : whyNot(match, seat, { type: "move", monster: m.id, to: match.showdown?.moon ?? (m.zone === DOCK ? 0 : DOCK) });
    // a full left moon is no reason to refuse picking the monster up
    return reason && (!canAct() || match.showdown || movesLeft(match, m) === 0) ? reason : null;
  }

  app.stage.eventMode = "static";
  app.stage.on("globalpointermove", (e) => {
    if (!e.isPrimary) { return; }
    pointer.copyFrom(e.global);
    if (furnish.isOn() && !covered()) { furnish.move(pointer, e.buttons > 0); }
    if (!match || deckView.isOpen()) { return; }
    if (e.pointerType === "touch") { return slide(); }
    touch = false;
    if (clicked && !drag) {
      if ((e.buttons & 1) === 0) {
        clicked = null;
      } else {
        if (Math.hypot(pointer.x - clicked.x, pointer.y - clicked.y) / ui.scale.x > MOUSE_DRAG) {
          clicked = null;
          startDrag();
        }
        return;
      }
    }
    if (!drag && match && !(acting && !acting.aiming)) { hovered = pick(); }
  });
  /** A held finger reads cards: sideways goes to the next card, up picks it up. */
  function slide() {
    if (!press || !match) { return; }
    const up = (press.y - pointer.y) / ui.scale.x, side = Math.abs(pointer.x - press.x) / ui.scale.x;
    if (hovered.card) {
      if (up > 50) { const from = press; press = null; return startDrag(from); }
      const next = side > up && cardUnder(pointer);
      if (next && next !== hovered.card) { hovered = { card: next }; press.copyFrom(pointer); }
    } else if ((hovered.monster !== undefined || hovered.gear !== undefined) && Math.hypot(up, side) > 24) {
      press = null;
      clicked = null;
      startDrag();
    }
  }
  const pick = () => {
    if (lastPhase === "over" || lastPhase === "finisher") { return {}; }
    const card = cardUnder(pointer);
    if (card) { return { card }; }
    if (choosing()) { return {}; }
    const bolt = boltUnder(pointer);
    return bolt ?? pieceUnder(pointer);
  };
  app.stage.on("pointerdown", (e) => {
    playLog.close();
    hud.talk.close();
    if (e.button !== 0 || !e.isPrimary) { return; }
    pointer.copyFrom(e.global);
    touch = e.pointerType === "touch";
    if (!match) {
      if (furnish.isOn() && !covered()) { return furnish.down(pointer, touch); }
      if (!walking()) { return; }
      // reading a card from a booster: nobody walks off for it, nor for the tap that puts it away
      const face = scene.floor().pullUnder(pointer, touch ? PULL_REACH : 0), read = pull;
      if (face || (touch && read)) {
        if (touch) { pull = face && !(read?.card === face.card && read.look === face.look) ? { card: face.card, look: face.look, at: pointer.clone() } : null; }
        if (touch && pull) { audio.play("cardHover"); }
        return;
      }
      const eye = scene.floor().eyeUnder(pointer);
      if (eye !== -1) { return watch(eye); }
      const someone = scene.floor().guestUnder(pointer, true, true);
      if (someone) {
        audio.play("click");
        inspectGuest(someone);
        tapped = someone !== floor?.sessionId && (isHost() || scene.floor().free(someone)) ? someone : null;
        return;
      }
      tapped = null;
      closePlayerCard();
      const target = scene.floor().under(pointer)?.target;
      if (target) { goTo(target); } else { leading = true; lead(); }
      return;
    }
    if (acting?.aiming) {
      const uses = aimingTargets();
      const targetOf = (u: Action) => (u.type === "equip" ? u.monster : u.type === "activate" ? u.target : undefined);
      const target = monsterUnder(pointer, (id) => uses.some((use) => targetOf(use) === id));
      const use = target !== undefined && uses.find((use) => targetOf(use) === target);
      acting = null;
      dirty = true;
      if (use) { send(use); }
      return;
    }
    const bolt = !cardUnder(pointer) ? boltUnder(pointer) : null;
    if (bolt) {
      const same = !acting?.aiming && acting?.monster === bolt.monster && acting?.gear === bolt.gear;
      acting = same ? null : { ...bolt, aiming: false };
      if (!touch) { hovered = bolt; }
      clicked = null;
      press = null;
      dirty = true;
      return;
    }
    acting = null;
    hovered = pick();
    clicked = hovered.monster !== undefined ? { monster: hovered.monster, x: pointer.x, y: pointer.y, time }
      : hovered.gear !== undefined ? { gear: hovered.gear, x: pointer.x, y: pointer.y, time } : null;
    if (touch && (hovered.card || hovered.monster !== undefined || hovered.gear !== undefined)) { press = pointer.clone(); return; }
    if (hovered.card) { startDrag(); }
  });
  /** `from` is where a finger came down, before it picked the card up. */
  function startDrag(from = pointer) {
    if (watching) { return; }
    if (choosing()) { return refuse(chooseFirst()); }
    if (hovered.card) {
      // any card, at any time: it can also be put somewhere else in the hand
      const { x, y } = ui.toLocal(from);
      drag = { kind: "card", card: hovered.card, x, y, off: hovered.card.x - ui.toLocal(pointer).x, out: false, before: [...handSprites] };
      audio.play("cardDraw", { volume: 0.6 });
    } else if (hovered.monster !== undefined) {
      const m = match.monsters.find((m) => m.id === hovered.monster);
      if (!m || m.owner !== seat) { return; }
      const reason = moveRefusal(m);
      if (reason) {
        refuse(reason);
        return;
      }
      drag = { kind: "monster", id: m.id };
    } else if (hovered.gear !== undefined) {
      const g = findGear(match, hovered.gear);
      if (!g || g.owner !== seat || g.on !== DOCK || !isEquipment(CARDS[g.card])) { return; }
      if (canAct() && equipUsesOf(match, seat, g).length > 0) { drag = { kind: "gear", id: g.id }; }
    }
  }
  const waitReason = () => match?.showdown
    ? (match.showdown.done ? "The clash is starting" : hasPassed() ? `Waiting for ${pairInfo()?.name ?? "your partner"} to pass` : "Wait for them to respond or pass")
    : waits() ? (match.turn === seat ? `It's ${nameOf(seat)}'s turn` : "Wait for your turn") : "Wait for your turn";
  const drop = () => {
    if (!drag || !match) { return; }
    carry();
    const dropped = drag;
    drag = null;
    hovered = {};
    if (dropped.kind === "monster") {
      const to = scene.zoneAt(pointer, HOLD_Y);
      const m = match.monsters.find((m) => m.id === dropped.id);
      if (m && to !== null && to !== m.zone) { send({ type: "move", monster: m.id, to }); }
      return;
    }
    if (dropped.kind === "gear") {
      const g = findGear(match, dropped.id);
      const uses = g ? equipUsesOf(match, seat, g) : [];
      const target = monsterUnder(pointer, (id) => uses.some((u) => u.monster === id));
      if (g && target !== undefined) { send({ type: "equip", gear: g.id, monster: target }); }
      return;
    }
    const problem = problemWith(dropped.card);
    if (!dropped.out) { // sorted, or only clicked
      const at = ui.toLocal(pointer);
      if (problem && !touch && Math.hypot(at.x - dropped.x, at.y - dropped.y) < MOUSE_DRAG) { refuse(problem); }
      return;
    }
    const action = aimAt(dropped);
    if (action) { send(action); } else {
      const { aim } = CARDS[dropped.card.card];
      refuse(problem ?? (aim === "moon" ? "Drop it on a moon" : aim === "ally" ? "Drop it on one of your monsters" : aim === "enemyOnMoon" ? "Drop it on an enemy on a moon" : "Drop it on an enemy"));
    }
  };
  const release = (e: { isPrimary: boolean }) => {
    if (!e.isPrimary) { return; }
    if (furnish.isOn()) { furnish.up(); }
    drop();
    letGo();
    const start = clicked;
    clicked = null;
    if (!start || !match || watching || Math.hypot(pointer.x - start.x, pointer.y - start.y) / ui.scale.x > (touch ? 24 : MOUSE_DRAG) || (touch && time - start.time > 0.6)) { return; }
    if (start.monster !== undefined) {
      const m = match.monsters.find((m) => m.id === start.monster);
      if (!m || m.owner !== seat) { return; }
      if (!acts(m)) {
        const reason = moveRefusal(m);
        if (reason) { refuse(reason); }
        return;
      }
      acting = { monster: m.id, aiming: false };
      if (!touch) { hovered = { monster: m.id }; }
      dirty = true;
    } else if (start.gear !== undefined) {
      const g = findGear(match, start.gear);
      if (!g || !dockGearInteractable(g)) { return; }
      acting = { gear: g.id, aiming: false };
      if (!touch) { hovered = { gear: g.id }; }
      dirty = true;
    }
  };
  const letGo = () => {
    press = null;
    leading = false;
    if (touch) { hovered = {}; }
  };
  app.stage.on("pointerup", release);
  app.stage.on("pointerupoutside", release);
  // The phone took the touch away (a call, a system gesture): nothing gets played
  addEventListener("pointercancel", (e) => {
    if (!e.isPrimary) { return; }
    drag = null;
    clicked = null;
    choice.release();
    letGo();
  });
  app.canvas.addEventListener("contextmenu", (e) => { if (touch) { e.preventDefault(); } });

  const TITLE = document.title;
  /** In a hidden tab, the title says it's your move. Frames don't run there, so this reads the state itself. */
  function alertTurn() {
    const state = room?.state;
    if (!document.hidden || watching || state?.phase !== "playing" || state.sides?.length !== 2 || state.lesson) { if (document.title !== TITLE) { document.title = TITLE; } return; }
    const show = state.showdown, mover = show.moon === -1 ? state.turn : show.done ? -1 : show.priority;
    const mine = mover === seat && !(inPair() && show.moon === -1 && myCrew() !== state.lead);
    const title = mine ? `Your move in ${TITLE}` : TITLE;
    if (document.title !== title) { document.title = title; }
  }
  document.addEventListener("visibilitychange", alertTurn);

  function placeForecast() {
    const owner = (id: number) => match.monsters.find((m) => m.id === id)?.owner ?? -1;
    const names: [string, string] = [inPair() ? (watching ? pairInfo()!.both : "You two") : watching ? nameOf(seat) : "You", nameOf(1 - seat)];
    const lines: { moon: number; text: string; color: number }[] = [];
    let outcome = match.showdown && !match.showdown.done ? forecast.clash() : null, changes = false;
    aimed = null;
    const line = (o: ReturnType<typeof forecast.clash>) => { if (o && o.moon >= 0) { lines.push({ moon: o.moon, ...tellOf(o, seat, names, watching) }); } };
    if (drag?.kind === "monster" && canAct()) {
      const over = scene.zoneAt(pointer, HOLD_Y), { id } = drag;
      if (over !== null && match.monsters.some((m) => m.id === id && m.zone !== over) && whyNot(match, seat, { type: "move", monster: id, to: over }) === null) { aimed = { type: "move", monster: id, to: over }; }
      for (let to = 0; to < MOONS; to++) {
        const m = match.monsters.find(({ id }) => id === (drag as { id: number }).id);
        if (!m || m.zone === to) { continue; }
        const o = forecast.action({ type: "move", monster: m.id, to });
        if (!o) { continue; }
        const enemy = at(match, to, 1 - seat).length > 0;
        if (enemy || match.showdown) { lines.push({ moon: to, ...tellOf(o, seat, names, watching) }); }
        else { lines.push({ moon: to, text: `${o.power[seat]} Power there`, color: sideColor(true) }); }
        if (over === to) { outcome = o; }
      }
    } else if (canAct() && (drag || acting?.aiming)) {
      let action: Action | null = null;
      if (drag?.kind === "card") {
        const type = CARDS[drag.card.card].type;
        aimed = aimAt(drag);
        if (type !== "monster" || match.showdown) { action = aimed; }
      } else {
        const uses: Action[] = drag?.kind === "gear" ? (findGear(match, drag.id) ? equipUsesOf(match, seat, findGear(match, drag.id)!) : []) : aimingTargets();
        const targetOf = (u: Action) => (u.type === "equip" ? u.monster : u.type === "activate" ? u.target : undefined);
        const over = monsterUnder(pointer, (id) => uses.some((u) => targetOf(u) === id));
        action = aimed = over === undefined ? null : uses.find((u) => targetOf(u) === over) ?? null;
      }
      const o = action && forecast.action(action);
      if (o) {
        outcome = o;
        changes = !match.showdown;
        if (o.moon >= 0 && (match.showdown || at(match, o.moon, 1 - seat).length > 0 && at(match, o.moon, seat).length > 0)) { line(o); }
      }
    }
    forecast.show(lines, outcome, changes, owner);
    forecast.place((i) => (moonLabels[i].root.visible ? moonLabels[i].root : null), (id) => {
      const entry = powers.get(id);
      return entry?.root.visible ? { x: entry.root.x, y: entry.root.y + (entry.wounds.root.visible ? 12 : 0) } : null;
    });
  }

  /** What dropping the card here would do, or null. */
  function aimAt({ card, out }: HeldCard): PlayAction | null {
    if (!out || !canAct()) { return null; }
    const options = targets(card);
    const spec = CARDS[card.card];
    if (isEquipment(spec)) {
      const id = monsterUnder(pointer, (id) => options.some((o) => o.monster === id));
      if (id !== undefined) { return options.find((o) => o.monster === id) ?? null; }
      return options.find((o) => o.monster === undefined) ?? null;
    }
    const { aim } = spec;
    if (aim === "table") { return options[0] ?? null; }
    if (aim === "moon") {
      const zone = scene.zoneAt(pointer);
      return options.find((o) => o.moon === zone) ?? null;
    }
    const id = monsterUnder(pointer, (id) => options.some((o) => o.monster === id));
    return options.find((o) => o.monster === id) ?? null;
  }

  addEventListener("keydown", (e) => {
    if (loading.isOpen()) { return; }
    if (sounds.isOpen()) { if (e.code === "Escape") { sounds.close(); } return; }
    if (e.code === "Escape") {
      if (watching) { if (!night.escape()) { leaveTable(); } return; }
      if (acting) { acting = null; dirty = true; return; }
      if (night.isOpen()) { night.escape(); return; }
      if (gate.isOpen()) { return gate.escape(); }
      if (grading.isOpen()) { return grading.press(); }
      if (trade.isOpen()) { return trade.escape(); }
      if (menu.ordering() && !covered()) { return menu.showFloor(); }
      if (settings.isOpen()) { return settings.close(); }
      if (rebuild.isOpen()) { return rebuild.close(); }
      if (lift.isOpen()) { return lift.close(); }
      if (unpacking.isOpen()) { return unpacking.hide(); }
      if (catalog.isOpen()) { return catalog.close(); }
      if (inventory.isOpen()) { return inventory.close(); }
      if (milestones.isOpen()) { return milestones.close(); }
      if (invite.isOpen()) { return invite.close(); }
      if (friends.isOpen()) { return friends.close(); }
      if (regulars.isOpen()) { return regulars.escape(); }
      if (hud.talk.close()) { return; }
      if (wardrobe.isOpen()) { return wardrobe.leave(); }
      if (furnish.isOn() && !covered()) { if (!furnish.escape()) { stopFurnishing(); } return; }
      if (playerCard.isOpen() && !covered()) { return closePlayerCard(); }
      if (account.isOpen()) { account.close(); } else { deckView.leave(); }
    }
    if (furnish.isOn() && !covered() && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.code === "KeyR") { return furnish.turn(); }
      if (e.code === "KeyX" || e.code === "Delete") { return furnish.packUp(); }
    }
    if (e.repeat || e.code !== "Space") { return; }
    e.preventDefault();
    if (account.isOpen() || settings.isOpen() || riding) { return; }
    if (night.isOpen()) { return night.press(); }
    if (gate.isOpen()) { return gate.press(); }
    if (lift.isOpen()) { return lift.press(); }
    if (rebuild.isOpen()) { return rebuild.press(); }
    if (unpacking.isOpen()) { return unpacking.press(); }
    if (catalog.isOpen()) { return catalog.press(); }
    if (inventory.isOpen()) { return inventory.press(); }
    if (milestones.isOpen()) { return milestones.press(); }
    if (invite.isOpen()) { return invite.press(); }
    if (friends.isOpen() || regulars.isOpen()) { return; }
    if (wardrobe.isOpen()) { return; }
    if (furnish.isOn()) { return; }
    if (grading.isOpen()) { grading.press(); }
    else if (trade.isOpen()) { trade.press(); }
    else if (booster.isOpen()) { booster.press(); }
    else if (deckView.isOpen()) { deckView.leave(); }
    else if (menu.root.visible) { audio.play("click"); menu.press(); }
    else if (lastPhase !== "over") { endTurn(); }
  });

  // ---------------------------------------------------------------- every frame

  const ownAim = () => match !== null && (drag !== null || !!acting?.aiming);

  /** Rings the moon being fought for, and whom everything that waits will touch. What happens next has lines. */
  function drawShowdown() {
    if (!match?.showdown || lastPhase === "finisher" || lastPhase === "over") { return; }
    const { chain, moon: fought } = match.showdown, shine = 0.85 + 0.15 * Math.sin(time * 5), seen = new Set<number>(), will = forecast.chain();
    reach.ring(scene.moonOnScreen(fought), 128, COLORS.lamp, shine);
    for (let i = chain.length - 1; i >= 0; i--) {
      const { id, seat: owner, monster: target, moon, source, gear = -1 } = chain[i], color = sideColor(owner === seat), next = i === chain.length - 1 && !ownAim();
      const touched = (will.get(id) ?? []).filter((touch) => !seen.has(touch.id));
      for (const touch of touched) { seen.add(touch.id); }
      const user = source >= 0 ? placeOf({ monster: source }).last : gear >= 0 ? placeOf({ gear }).last : null, from = next ? user ?? panelFront() : null;
      if (touched.length > 0) { reach.show(from, touchedAt(touched), color, { alpha: shine, tells: forecast.tells }); continue; }
      // it does nothing to anyone, or can't any more: then only what it's aimed at
      const at = target >= 0 ? { monster: target } : source >= 0 ? { monster: source } : gear >= 0 ? { gear } : { moon: moon >= 0 ? moon : fought };
      if (at.monster === undefined || !seen.has(at.monster)) { reach.ring(placeOf(at).last, at.monster !== undefined ? RING.monster : at.gear !== undefined ? RING.gear : RING.moon, color, shine); }
    }
  }
  function panelFront(): XY | null {
    const front = showdownPanel.front();
    return front && ui.toGlobal(front);
  }

  /** Leads from the enemy's card to everyone it's about. */
  function drawCause() {
    const front = played.front();
    if (!front || deckView.isOpen()) { return; }
    const from = ui.toGlobal({ x: front.x, y: front.y }), { color, alpha, spot } = front;
    if (front.touched.length > 0) { return reach.show(from, front.touched, color, { alpha }); }
    const to = spot && reach.spot(spot);
    if (!to) { return; }
    const radius = spot.monster !== undefined ? RING.monster : spot.gear !== undefined ? RING.gear : RING.moon;
    reach.line(from, to, radius, color, 0.85 * alpha);
    reach.ring(to, radius, color, alpha);
  }

  /** What somebody else aims at: from their hand, or what they use, to where they're pointing. */
  function drawPointed() {
    if (!pointed || !match) { return; }
    const { seat: who, monster, gear, target, moon } = pointed;
    if (activeSeat(match) !== who || room.state.phase !== "playing") { pointed = null; return; }
    const to = placeOf(target !== undefined ? { monster: target } : { moon }).last, color = sideColor(who === seat);
    const hand = who === seat ? { x: size.width / 2, y: size.height - 70 } : { x: enemyHand.root.x, y: enemyHand.root.y + 66 * enemyHand.root.scale.y };
    const from = monster !== undefined ? placeOf({ monster }).last : gear !== undefined ? placeOf({ gear }).last : ui.toGlobal(hand);
    if (!from || !to) { return; }
    const radius = target !== undefined ? RING.monster : RING.moon;
    reach.line(from, to, radius, color);
    reach.ring(to, radius, color, 0.88 + 0.12 * Math.sin(time * 5));
  }

  /** Tells the others what this player aims at, when it changes and a few times each second at most. */
  function pointOut() {
    if (!room || watching) { return; }
    const pointing: Pointing | null = aimed && ownAim() && canAct() ? pointingOf(aimed) : null, now = pointing ? JSON.stringify(pointing) : "";
    if (now === told || (now !== "" && time - toldAt < 0.125)) { return; }
    told = now;
    toldAt = time;
    room.send("aim", pointing);
  }

  /** In the lesson: dots run from what to take to where it goes, or a frame pulsates around the main button. */
  function drawHint() {
    if (!hint?.action || !match || drag || acting || !canAct() || deckView.isOpen() || pendingCards.size || pendingMoves.size) { return; }
    const scale = ui.scale.x, pulse = 0.65 + 0.35 * Math.sin(time * 5), { action } = hint;
    if (action === "end") {
      const { x, y, width, height } = hud.endBounds(), out = (5 + pulse * 5) * scale;
      aim.roundRect(x - out, y - out, width + out * 2, height + out * 2, 22 * scale).stroke({ width: 4 * scale, color: COLORS.teal, alpha: pulse });
      return;
    }
    const home = scene.pointOnScreen(0, 0, 1.02)?.clone();
    let from: { x: number; y: number }, to: Point, radius: number;
    if (action.type === "move") {
      from = scene.pieceOnScreen(action.monster, 0.5)?.clone();
      to = action.to === DOCK ? home : scene.moonOnScreen(action.to)?.clone();
      radius = action.to === DOCK ? 200 : 118;
    } else if (action.type === "play") {
      const card = handSprites.find((h) => h.id === action.card);
      if (hovered.card || !card) { return; } // reading it
      from = ui.toGlobal({ x: card.sprite.x, y: card.sprite.y - CARD_HEIGHT * CARD_SCALE * 0.4 });
      to = action.monster === undefined ? home : scene.pieceOnScreen(action.monster, 0.3)?.clone();
      radius = action.monster === undefined ? 90 : 46;
    }
    if (!from || !to) { return; }
    reach.ring(to, radius, COLORS.teal, pulse);
    reach.dots(from, to, COLORS.teal, time);
  }

  const mark = (p: Point | null, radius: number, on: boolean) => reach.ring(p, radius, on ? COLORS.lamp : COLORS.text, on ? 1 : 0.45, on ? 5 : 3);

  /** Whom what's aimed at here would touch, with lines from what does it. */
  function drawReach() {
    if (!match || !ownAim()) { return; }
    const user = drag?.kind === "card" ? null : drag?.kind === "monster" ? placeOf({ monster: drag.id }).last : drag ? placeOf({ gear: drag.id }).last : acting.monster !== undefined ? placeOf({ monster: acting.monster }).last : acting.gear !== undefined ? placeOf({ gear: acting.gear }).last : null;
    const from = { ...(user ?? { x: pointer.x, y: pointer.y }) };
    if (!aimed) {
      if (user && !drag && !touch) { reach.line(from, pointer, 4, COLORS.teal, 0.6); }
      return;
    }
    const target = pointingOf(aimed)?.target, touched = forecast.reach(aimed);
    if (target !== undefined && !touched.some(({ id }) => id === target)) { const at = placeOf({ monster: target }).last; if (at) { reach.line(from, at, RING.monster, COLORS.teal); } }
    reach.show(from, touchedAt(touched), COLORS.teal, { tells: forecast.tells });
  }

  /** What a card of the hand or an Action would be about, while it's only being read: where it can go, or whom it touches. */
  function drawRead() {
    if (!match || drag || acting?.aiming || deckView.isOpen() || !canAct() || choosing()) { return; }
    const row = acting ? actionPanel.reading() : null, card = !acting && !touch ? hovered.card : undefined;
    let options: Action[] = [];
    if (row && !row.problem) {
      const gear = row.gearId !== null ? findGear(match, row.gearId) : undefined, m = match.monsters.find(({ id }) => id === acting.monster);
      options = gear ? (row.kind === "equip" ? equipUsesOf(match, seat, gear) : gearUsesOf(match, seat, gear)) : m ? usesOf(match, seat, m) : [];
    } else if (card && playable(card)) { options = targets(card); }
    // what's read lies over the table: nothing is drawn on it
    const covers = [card?.sprite, card && terms.visible ? terms : undefined, acting ? actionPanel.root : undefined].flatMap((node) => (node ? [node.getBounds()] : []));
    const open = (p: XY | null): boolean => p !== null && !covers.some((box) => p.x > box.minX - 30 && p.x < box.maxX + 30 && p.y > box.minY - 24 && p.y < box.maxY + 24);
    for (const option of options) {
      const to = pointingOf(option), at = to && placeOf(to.target !== undefined ? { monster: to.target } : { moon: to.moon }).last;
      if (to) { if (open(at)) { reach.ring(at, to.target !== undefined ? 42 : 118, COLORS.text, 0.45, 3); } continue; }
      reach.show(null, touchedAt(forecast.reach(option)).filter((one) => open(one.at.last)), COLORS.teal, { alpha: 0.75 });
    }
  }

  function drawAim(dt: number) {
    aim.clear();
    pointOut();
    const hide = tooltip.covers() || hud.talk.menu.visible || gambles.isOn() || deckView.isOpen();
    if (hide) { return reach.tick(dt, true); }
    drawShowdown();
    drawCause();
    reach.tick(dt);
    drawPointed();
    drawHint();
    drawRead();
    drawTargets();
    drawReach();
  }

  /** Where what's held, or an Action, can go. */
  function drawTargets() {
    if (!match || !ownAim()) { return; }
    if (!drag) {
      const uses = aimingTargets();
      const targetOf = (u: Action) => (u.type === "equip" ? u.monster : u.type === "activate" ? u.target : undefined);
      const over = monsterUnder(pointer, (id) => uses.some((u) => targetOf(u) === id));
      for (const u of uses) { const t = targetOf(u); if (t !== undefined) { mark(scene.pieceOnScreen(t, 0.3), 42, t === over); } }
      return;
    }
    if (drag.kind === "gear") {
      const g = findGear(match, drag.id);
      const uses = g ? equipUsesOf(match, seat, g) : [];
      const over = monsterUnder(pointer, (id) => uses.some((u) => u.monster === id));
      for (const u of uses) { mark(scene.pieceOnScreen(u.monster, 0.3), 42, u.monster === over); }
      return;
    }
    if (drag.kind === "monster") {
      const over = scene.zoneAt(pointer, HOLD_Y);
      const { id } = drag;
      for (const to of [0, 1]) {
        if (whyNot(match, seat, { type: "move", monster: id, to }) === null) { mark(scene.moonOnScreen(to), 118, over === to); }
      }
      if (whyNot(match, seat, { type: "move", monster: id, to: DOCK }) === null) { mark(scene.pointOnScreen(0, 0, 1.02), 200, over === DOCK); }
      return;
    }
    if (!playable(drag.card)) { return; } // only being sorted
    const chosen = aimAt(drag);
    const spec = CARDS[drag.card.card];
    if (spec.aim === "table") { return mark(scene.pointOnScreen(0, 0, 1.02), 230, chosen !== null); }
    for (const option of targets(drag.card)) {
      if (option.moon !== undefined) { mark(scene.moonOnScreen(option.moon), 118, chosen?.moon === option.moon); }
      else if (option.monster !== undefined) { mark(scene.pieceOnScreen(option.monster, 0.3), 42, chosen?.monster === option.monster); }
      else if (isEquipment(spec)) { mark(scene.pointOnScreen(0, 0, 1.24), 210, chosen !== null && chosen.monster === undefined); }
    }
  }

  function drawFinisher() {
    lines.clear();
    const strength = scene.finisherFreeze();
    if (strength === 0) { return; }
    const { width, height } = app.screen;
    const reach = Math.hypot(width, height);
    for (let i = 0; i < 64; i++) {
      const angle = (i / 64) * Math.PI * 2 + Math.sin(i * 12.9) * 0.05;
      const inner = reach * (0.25 + 0.09 * Math.sin(i * 7.7 + Math.floor(time * 18) * 1.7));
      const spread = 0.008 + 0.014 * Math.abs(Math.sin(i * 3.3));
      const x = width / 2, y = height * 0.5;
      lines.poly([
        x + Math.cos(angle) * inner, y + Math.sin(angle) * inner,
        x + Math.cos(angle - spread) * reach, y + Math.sin(angle - spread) * reach,
        x + Math.cos(angle + spread) * reach, y + Math.sin(angle + spread) * reach,
      ]).fill({ color: i % 3 ? COLORS.text : COLORS.lamp, alpha: 0.75 * strength });
    }
  }

  const shownCards = () => handSprites.filter((h) => !pendingCards.has(h.id));
  /** Where the middle of the hand is, and how far apart its cards are. */
  function handRow(count: number): { center: number; gap: number } {
    const cardWidth = CARD_WIDTH * CARD_SCALE;
    // on an upright phone it starts beside the energy, or the cards would be slivers
    const narrow = size.width < 960, room = narrow ? size.width - 256 : Math.max(200, size.width - 500);
    return { center: narrow ? 240 + room / 2 : size.width / 2, gap: Math.min(cardWidth + 8, (room - cardWidth) / Math.max(1, count - 1)) };
  }

  /** A card held over the hand takes the place it's at. Over the table, its old place waits for it. */
  function carry() {
    if (drag?.kind !== "card") { return; }
    const at = ui.toLocal(pointer);
    drag.out = overTable(at.y, size.height - 190, drag.y, drag.out);
    if (drag.out) { return restoreOrder(handSprites, drag.before); }
    const shown = shownCards(), { center, gap } = handRow(shown.length);
    if (moveCard(handSprites, drag.card, slotAt(at.x + drag.off, center, gap, shown.length), shown)) { audio.play("cardHover"); }
  }

  function placeHand(dt: number) {
    const ease = 1 - Math.exp(-14 * dt);
    carry();
    const visible = shownCards(), { center, gap } = handRow(visible.length);
    const hide = lastPhase === "finisher" || lastPhase === "over";
    for (const h of handSprites) {
      const i = visible.indexOf(h);
      h.sprite.visible = i !== -1;
      if (i === -1) { continue; }
      const middle = i - (visible.length - 1) / 2;
      h.x = center + middle * gap;
      h.y = size.height - 88 + Math.abs(middle) * 3 + (hide ? 260 : 0);
      h.scale = CARD_SCALE;
      let angle = middle * 0.02;
      const held = drag?.kind === "card" && drag.card === h ? drag : null;
      if (held) {
        const at = ui.toLocal(pointer);
        if (held.out) { held.off -= held.off * ease; } // over the table the pointer is in its middle
        h.x = at.x + held.off;
        h.scale = held.out ? 0.34 : CARD_SCALE;
        h.y = touch ? at.y - (CARD_HEIGHT * h.scale) / 2 - FINGER / 2 / ui.scale.x : at.y;
        angle = 0;
      } else if (hovered.card === h && !drag && touch) {
        h.y -= 36; // the readable one is next to the finger
      } else if (hovered.card === h && !drag) {
        h.scale = 0.84;
        h.y = size.height - (CARD_HEIGHT * h.scale) / 2 - 10 - caseEdge(h.look, h.scale) / 2;
        angle = 0;
      }
      h.sprite.zIndex = held || hovered.card === h ? 100 : i;
      const speed = held ? 1 : ease;
      h.sprite.x += (h.x - h.sprite.x) * speed;
      h.sprite.y += (h.y - h.sprite.y) * speed;
      h.sprite.rotation += (angle - h.sprite.rotation) * ease;
      h.sprite.scale.set(h.sprite.scale.x + (h.scale - h.sprite.scale.x) * ease);
      h.sprite.alpha = held?.out ? 0.85 : 1;
    }
  }
  handLayer.sortableChildren = true;

  /** `inHand` is for a card of your own hand: it says what its Power costs right now. */
  function placeTerms(id: string | null, left: number, right: number, bottom: number, note = "", gears: Gear[] = [], inHand = false) {
    const printed = id !== null && CARDS[id];
    const card = printed && inHand && !watching ? { ...printed, recycle: priceOf(match, seat, printed).recycle } : printed;
    const text = [note, card ? explainText(card) : "", card && gears.length ? explainGear(gears.map((g) => CARDS[g.card]), card) : ""].filter(Boolean).join("\n");
    terms.visible = text !== "" && !actionPanel.root.visible; // the panel needs the room
    if (!terms.visible) { return; }
    if (termsText.text !== text) {
      termsText.text = text;
      frame(termsBack.clear(), 0, 0, 248, termsText.height + 22, 14, { alpha: 0.97 });
    }
    const tall = termsText.height + 22;
    terms.position.set(right + 258 < size.width ? right + 10 : left - 258, Math.max(16, Math.min(size.height - tall - 16, bottom - tall)));
  }

  /** A card as large as fits above, below or beside the finger, whichever is largest. */
  function placeTouchPreview(id: string, look: string | undefined, note: string, finger: { x: number; y: number }, gears: Gear[] = [], inHand = false) {
    const { width, height } = size;
    const at = ui.toLocal(finger);
    const rim = caseEdge(look, 1), gap = FINGER / ui.scale.x + rim, edge = 16 + rim;
    previewNote.visible = false; // it goes in the box beside the card
    const tall = CARD_HEIGHT + (gears.length ? rim : 0) + showSlips(gears, look, 1);
    const fit = (w: number, h: number) => Math.max(0.32, Math.min(TOUCH_SCALE, w / CARD_WIDTH, h / tall));
    const right = at.x < width / 2;
    const above = fit(width - edge * 2, at.y - gap - edge);
    const below = fit(width - edge * 2, height - at.y - gap - edge);
    const beside = fit((right ? width - at.x : at.x) - gap - edge, height - edge * 2);
    const scale = Math.max(above, below, beside);
    const w = CARD_WIDTH * scale, h = tall * scale;
    let x = right ? width - edge - w : edge;
    let y = Math.max(edge, Math.min(height - edge - h, at.y - h / 2));
    if (scale === above || scale === below) {
      // room for the explanation on its right
      x = Math.max(edge, Math.min(width - 262 - rim - w, at.x - w / 2));
      y = scale === above ? at.y - gap - h : at.y + gap;
    }
    preview.visible = true;
    preview.position.set(x, y);
    showPreview(id, look, scale);
    if (inHand && !watching) {
      const card = CARDS[id], price = priceOf(match, seat, card), key = priceKey(card, price) && `${id}/${priceKey(card, price)}`;
      if (key !== previewPriceKey) {
        for (const child of previewPrice.removeChildren()) { child.destroy({ children: true }); }
        if (key) { previewPrice.addChild(cheaperPrice(card, price)); }
        previewPriceKey = key;
      }
      previewPrice.visible = !!key;
      previewPrice.position.copyFrom(previewCard.position);
      previewPrice.scale.set(scale);
    }
    showSlips(gears, look, scale);
    placeTerms(id, x - rim, x + w + rim, y, note, gears, inHand);
    terms.y = Math.max(16, Math.min(height - (termsText.height + 22) - 16, y));
  }

  /** What a card on the table or in your hand depends on right now: the last monster you lost, or the last Trick you played. */
  function stateNote(id: string): string {
    const { lost, spent, tricks } = match.sides[seat];
    if (["nocthra-echo", "nocthra-ferry", "nocthra-orbital", "nocthra-fallen", "nocthra-carrier", "nocthra-elyssara", "nocthra-pilgrim", "nocthra-awakening"].includes(id)) {
      return `The last one you lost: ${lost ? CARDS[lost].name : "none yet"}`;
    }
    if (id === "mosshara-jade") { const theirs = match.sides[1 - seat].lost; return `The last one they lost: ${theirs ? CARDS[theirs].name : "none yet"}`; }
    if (id === "nocthra-leftovers" || id === "nocthra-worm") { return `Your last Trick: ${spent ? CARDS[spent].name : "none yet"}`; }
    if (CARDS[id].type === "trick" && CARDS[id].effect.includes("{encore}")) { return tricks > 0 ? "Encore is on" : ""; }
    if (id === "cindra-finale" || id === "cindra-popcorn") { return `Tricks you've played this turn: ${tricks}`; }
    return "";
  }

  /** The same for a card in your hand, after why it can't be played. */
  function handNote(card: HandCard): string {
    const problem = watching ? null : problemWith(card), engraved = markOf(match.sides[seat], card.card);
    return [problem && `<no>${problem}</no>`, engraved && engravingWords(engraved, card.card), stateNote(card.card)].filter(Boolean).join("\n");
  }

  /** With the mouse, the card from a booster it's on. A tapped one stays, even once whoever pulled it is done, but not under other screens. */
  function updatePull() {
    if (!walking() || furnish.isOn()) { pull = null; return; }
    if (touch) { return; }
    const face = scene.floor().pullUnder(pointer);
    if (face && (face.card !== pull?.card || face.look !== pull.look)) { audio.play("cardHover"); }
    pull = face && { card: face.card, look: face.look, at: pointer };
  }

  function placePreview() {
    const reading = choice.reading();
    if (reading) { return placeTouchPreview(reading.card, reading.look, "", reading); }
    if (pull) { return touch ? placeTouchPreview(pull.card, pull.look, "", pull.at) : placeSidePreview(pull.card, pull.look, "", [], ui.toLocal(pointer).x > PULL_LEFT); }
    if (touch) {
      const m = match?.monsters.find((m) => m.id === hovered.monster);
      const g = !m && hovered.gear !== undefined && match ? findGear(match, hovered.gear) : null;
      const id = hovered.card?.card ?? m?.card ?? g?.card;
      if (press && id) {
        const look = hovered.card ? hovered.card.look : m ? m.look : g.look;
        const note = m ? describe(m) : g ? describeGear(g) : hovered.card ? handNote(hovered.card) : "";
        return placeTouchPreview(id, look, note, press, m ? gearsOn(match, m) : [], !!hovered.card);
      }
      preview.visible = terms.visible = false;
      return;
    }
    const card = !drag && hovered.card;
    const m = !drag && !hovered.card && hovered.monster !== undefined && match?.monsters.find((m) => m.id === hovered.monster);
    const g = !drag && !hovered.card && !m && hovered.gear !== undefined && match ? findGear(match, hovered.gear) : null;
    preview.visible = Boolean(m || g);
    if (!m && !g) {
      const half = (CARD_WIDTH * 0.84) / 2 + (card ? caseEdge(card.look, 0.84) : 0);
      return placeTerms(card ? card.card : null, card ? card.x - half : 0, card ? card.x + half : 0, size.height - 24, card ? handNote(card) : "", [], true);
    }
    if (m) { placeSidePreview(m.card, m.look, describe(m), gearsOn(match, m)); } else { placeSidePreview(g.card, g.look, describeGear(g), []); }
  }

  /** A card at the side of the screen, where the mouse isn't unless `left` says so, with a note below it. */
  function placeSidePreview(shownId: string, shownLook: string | undefined, note: string, worn: Gear[], left = ui.toLocal(pointer).x > size.width / 2 || !!room?.state?.lesson) {
    preview.visible = true;
    const baseRim = caseEdge(shownLook, 1);
    const slipsTall = showSlips(worn, shownLook, 1);
    const unscaled = CARD_HEIGHT + baseRim + slipsTall;
    previewNote.visible = true;
    previewNote.text = note;
    const fitScale = (noteGap: number) => {
      const maxH = size.height - 32 - noteGap;
      return (unscaled + baseRim) * 0.76 <= maxH ? 0.76 : Math.max(0.32, Math.min(0.76, Math.max(120, maxH) / (unscaled + baseRim)));
    };
    previewNote.style.wordWrapWidth = Math.round(CARD_WIDTH * 0.76);
    let scale = fitScale(previewNote.text ? 10 + previewNote.height : 0);
    const wrapW = Math.max(160, Math.round(CARD_WIDTH * scale));
    previewNote.style.wordWrapWidth = wrapW;
    scale = fitScale(previewNote.text ? 10 + previewNote.height : 0);
    showPreview(shownId, shownLook, scale);
    const rim = caseEdge(shownLook, scale), below = showSlips(worn, shownLook, scale);
    const cardW = CARD_WIDTH * scale, cardH = CARD_HEIGHT * scale;
    previewNote.position.set(left ? 0 : Math.min(0, cardW - wrapW), cardH + 10 + rim + below);
    const totalH = cardH + rim + below + (previewNote.text ? 10 + previewNote.height : 0);
    const top = Math.max(16 + rim, Math.min(112, size.height - 16 - totalH));
    preview.position.set(left ? 24 + rim : size.width - 24 - cardW - rim, top);
    placeTerms(shownId, preview.x - rim, preview.x + cardW + rim, top + cardH, "", worn);
  }

  /** Shakes and swells a label that was just hit. */
  function jump(entry: { root: Container; jolt: number }, dt: number) {
    entry.jolt = Math.max(0, entry.jolt - dt * 2.2);
    const force = entry.jolt ** 2;
    entry.root.x += Math.sin(time * 75) * force * 7;
    entry.root.scale.set(1 + force * 0.5);
  }

  /** In a room with everything it shows: the match, or the café with your guest in it and what you own. */
  const arrived = () => match !== null || (room !== null && night.isOpen())
    || (!connecting && (!signingIn || room) && scene.floor().joined() && scene.floor().dressed() && profile !== null && (!room || room.state?.phase === "waiting" || room.state?.phase === "choosing"));
  /** The first frames are slow, so they pass behind the loading screen. */
  let framesLeft = 3;
  let lastHovered: HandSprite | undefined;
  function updateLoading() {
    if (!loading.isOpen() || !arrived() || framesLeft-- > 0) { return; }
    loading.finish();
    scene.arrive();
    document.documentElement.dataset.ready = "true";
  }

  app.ticker.add((ticker) => {
    updateLoading();
    const dt = Math.min(0.1, ticker.deltaMS / 1000);
    time += dt;
    for (const [id, until] of pendingCards) { if (time > until) { pendingCards.delete(id); dirty = true; } }
    for (const move of pendingMoves.values()) { if (time > move.until) { dirty = true; } }
    if (dirty && room) { dirty = false; refresh(); }
    if (signInDue && floor && scene.floor().joined() && !room && !connecting) { signInAlone(); }
    showUnopened();
    updateFloor();
    const inNight = Boolean(room?.state?.night);
    audio.setAmbience({
      counter: here.to === "cafe" && !inNight ? scene.lobby.listener() : null,
      players: inNight ? 0 : scene.floor().guestCount(),
    });
    updateRide(dt);

    const held = drag?.kind === "monster" ? drag.id : null;
    const heldGear = drag?.kind === "gear" ? drag.id : null;
    if (hovered.card !== lastHovered) { lastHovered = hovered.card; if (lastHovered) { audio.play("cardHover"); } }
    if (held !== null) { scene.hold(held, pointer); }
    if (heldGear !== null) { scene.holdGear(heldGear, pointer); }
    scene.update(dt, held, heldGear);
    wardrobe.update(dt);
    app.canvas.style.cursor = drag ? "grabbing" : "";
    updatePull();
    const ware = scene.floor().wareUnder(walking() && !touch && !pull ? pointer : null);
    const overBolt = !drag && !watching && !acting?.aiming && !deckView.isOpen() && !hovered.card && boltUnder(pointer) !== null;
    app.stage.cursor = ware || (pull && !touch) || overBolt || (walking() && (scene.floor().eyeUnder(pointer) !== -1 || scene.floor().guestUnder(pointer, true, true) !== null)) ? "pointer" : drag ? "grabbing" : watching ? "default" : hovered.card || hovered.monster !== undefined || hovered.gear !== undefined ? "grab" : "default";

    const user = acting && !acting.aiming && match
      ? (acting.monster !== undefined ? scene.pieceOnScreen(acting.monster, 0.6) : acting.gear !== undefined ? scene.gearOnScreen(acting.gear, 0.35) : null) : null;
    actionPanel.root.visible = user !== null;
    if (user) { actionPanel.place(ui.toLocal(user), size); }
    if (match) {
      const quiet = lastPhase === "finisher" || lastPhase === "over";
      for (const [id, entry] of powers) {
        const { root } = entry;
        const p = quiet ? null : scene.pieceOnScreen(id, 1.18);
        root.visible = p !== null;
        if (p) { ui.toLocal(p, undefined, root.position); }
        jump(entry, dt);
      }
      for (const [id, bolt] of gearBolts) {
        const p = quiet ? null : scene.gearOnScreen(id, 0.48);
        bolt.visible = p !== null;
        if (p) { ui.toLocal(p, undefined, bolt.position); }
      }
      moonLabels.forEach((entry, i) => {
        ui.toLocal(scene.pointOnScreen(i ? 0.95 : -0.95, 0.3, 0), undefined, entry.root.position);
        jump(entry, dt);
      });
      placeForecast();
      placeHand(dt);
      if (quiet) { played.clear(); }
      played.tick(dt, size, showdownPanel.bottom(), match.showdown?.moon ?? -1, chatArea());
      choice.tick(dt, size);
      gambles.tick(dt, size);
      playLog.tick(dt);
      enemyHand.tick(dt);
      drawAim(dt);
    }
    deckView.tick(dt, grading.isOpen() || booster.isOpen() || account.isOpen() || sounds.isOpen());
    booster.tick(dt);
    unpacking.tick(dt);
    if (catalog.isOpen()) { unpacking.prepare(); }
    if (ordering && time > ordering.until) { endOrder(); }
    grading.tick(dt);
    trade.tick(dt);
    tradeAsk.tick(dt);
    playAsk.tick(dt);
    friendAsk.tick(dt);
    if (friends.isOpen() && (playAsk.root.visible || tradeAsk.root.visible)) { friends.close(); }
    // their text field would lie over it
    if (invite.isOpen() && playAsk.root.visible) { invite.close(); }
    if (friendDue && walking() && floor?.state.guests?.get(friendDue)) { inspectGuest(friendDue); friendDue = null; }
    bell.tick(dt);
    furnish.tick(dt);
    rebuild.tick(dt);
    lift.tick(dt);
    settings.tick();
    doors.tick(dt);
    placeTradeButton();
    placeOutButton();
    drawFinisher();
    placePreview();
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      f.text.y -= (40 + f.pop * 130) * dt;
      f.text.x += f.side * dt;
      f.pop = Math.max(0, f.pop - dt * 5);
      f.text.scale.set(1 + f.pop ** 2 * 0.9);
      f.text.alpha = Math.min(1, f.life * 2);
      if (f.life <= 0) { f.text.destroy(); floaters.splice(i, 1); }
    }
    noticeTime = Math.max(0, noticeTime - dt);
    notice.alpha = Math.min(1, noticeTime * 2);
    notice.position.set(size.width / 2, size.height * 0.34);
    if (verdict && (verdict.wait -= dt) <= 0) { hud.say(verdict.text, verdict.color); verdict = null; }
    hud.tick(dt);
    night.tick(dt);
    gate.tick(dt);
    coach.place(size, ...hud.coachSpot());
    coach.tick(dt);
    const tall = shapeOf(size.width, size.height, ui.scale.x) === "tall";
    portraits.tick();
    playerCard.place(size.width, size.height, ui.scale.x, !walking() || (touch && chat.isOpen()));
    guide.root.visible = walking() && profile !== null && here.to === "cafe" && scene.lobby.near()?.kind !== "gate" && !(tall && playerCard.isOpen()); // it would cover the airlock or phone player card
    menu.hush(tall && (playerCard.isOpen() || playAsk.root.visible || tradeAsk.root.visible || friendAsk.root.visible));
    guide.place(menu.guideArea());
    placeChat();
  });

  // Back to the same seat after a page reload
  const token = recall();
  await loading.step(token ? "Finding your seat…" : "Walking in…", 0.75);
  if (token) {
    connecting = true;
    menu.showWaiting("Finding your seat…", "");
    try { enter(await client.reconnect(token)); connecting = false; } catch { backToMenu(); }
  }
  joinFloor(room?.roomId);
}

main().catch((e) => {
  console.error(e);
  loading.fail();
});
