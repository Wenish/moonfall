import { Container, Graphics, Sprite, type Texture } from "pixi.js";
import { CALL_NAMES, asksFor, gameOf, prizeOf, type Bet, type BetCard } from "../shared/gambles.js";
import { readLook } from "../shared/grading.js";
import type { Action, GameEvent } from "../shared/rules.js";
import { cardBack } from "./booster.js";
import { CARD_HEIGHT, CARD_WIDTH, type CardArt } from "./cardArt.js";
import { audio } from "./sound.js";
import { COLORS, label } from "./theme.js";
import { caseFit } from "./wear.js";
import { Button } from "./widgets.js";

/** How large the cards are for whoever Gambles, and for everyone else. */
const MINE = 0.6, THEIRS = 0.4;
/** What the HUD needs at both sides of a wide window. */
const SIDE = 222;
const GAP = 18, BUTTON = { width: 168, height: 50, gap: 14 };
/** Seconds a card takes to turn over, until the others follow at the end, and how long all of them stay then, or if another Gamble waits. */
const TURN = 0.32, BEAT = 0.5, STAY = 2.6, HURRY = 1.5;
/** Seconds without an answer until something can be pressed again. */
const PATIENCE = 1.5;

interface Shown {
  id: number;
  root: Container;
  glow: Graphics;
  back: Sprite;
  front: Container | null;
  word: Container;
  /** What it is once it's turned over, and how far that is, from 0 to 1. */
  card: BetCard;
  wait: number;
  turned: number;
  hovered: boolean;
}
type Ended = Extract<GameEvent, { type: "bet" }>;
/** Whose Gamble it is: what to call them, their color, whether this player plays it, and how many cards are left to swap for. */
export interface Gambler { who: string; color: number; mine: boolean; left: number; }

/** The Gamble that's being played, over the table for everyone to see. Whoever plays it clicks a card or makes their call here: one thing, then it's over. */
export function createGambles(art: CardArt, act: (action: Extract<Action, { type: "pick" | "bet" }>) => void) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = new Container({ visible: false }), dim = new Graphics({ eventMode: "none", visible: false }), row = new Container(), buttons = new Container();
  const title = label("", 30, { fontWeight: "900", stroke: { color: COLORS.space, width: 8 } });
  const note = label("", 18, { fontWeight: "700", stroke: { color: COLORS.space, width: 6 } });
  for (const text of [title, note]) { text.anchor.set(0.5); text.eventMode = "none"; }
  root.addChild(row, title, note, buttons);
  const backs = new Map<number, Texture>();
  let bet: Bet | null = null, by: Gambler | null = null, cards: Shown[] = [], ended: Ended | null = null, life = 0;
  /** The one after it, until this one's cards were seen. */
  let next: { bet: Bet; by: Gambler } | null = null;
  const over = new Set<number>();
  let sent = 0, flipped = -1, time = 0;

  const backOf = (color: number) => {
    if (!backs.has(color)) { backs.set(color, art.photo(cardBack(color), CARD_WIDTH, CARD_HEIGHT, 1)); }
    return backs.get(color);
  };
  const say = (action: Extract<Action, { type: "pick" | "bet" }>) => {
    if (sent > 0) { return; }
    sent = PATIENCE;
    act(action);
  };
  const asks = () => (bet && !ended && by.mine ? asksFor(bet.source) : null);

  function addCard(card: BetCard): Shown {
    const node = new Container({ eventMode: "static", cursor: "pointer" });
    const glow = new Graphics(), back = new Sprite({ texture: backOf(by.color), anchor: 0.5 }), word = new Container();
    node.addChild(glow, back, word);
    row.addChild(node);
    const shown: Shown = { id: card.id, root: node, glow, back, front: null, word, card: { ...card, turned: false }, wait: 0, turned: 0, hovered: false };
    node.on("pointerover", () => { shown.hovered = true; if (playable()) { audio.play("cardHover"); } });
    node.on("pointerout", () => { shown.hovered = false; });
    node.on("pointerdown", (e) => e.stopPropagation());
    node.on("pointertap", () => { if (playable()) { say({ type: "pick", card: shown.id }); } });
    return shown;
  }
  /** Whether the cards can be clicked. */
  const playable = () => asks() === "pick" || (asks() === "swap" && by.left > 0);

  function turnOver(shown: Shown, card: BetCard, wait = 0) {
    if (shown.front) { shown.card = { ...card }; return; }
    const copy = readLook(card.look), face = art.view(card.card, copy);
    face.scale.set(caseFit(copy));
    shown.front = new Container({ visible: false });
    shown.front.addChild(face);
    shown.root.addChildAt(shown.front, 2);
    shown.card = { ...card };
    shown.wait = wait;
  }
  /** Shows these cards, each in its place. One that was swapped is new, and turns over. */
  function put(list: readonly BetCard[], wait: (card: BetCard, place: number) => number) {
    cards = list.map((card, i) => {
      let shown = cards[i];
      if (shown?.id !== card.id) {
        shown?.root.destroy({ children: true });
        shown = addCard(card);
      }
      if (card.card) { turnOver(shown, card, wait(card, i)); }
      return shown;
    });
  }

  function clearCards() {
    for (const { root: node } of cards) { node.destroy({ children: true }); }
    cards = [];
  }
  function clear() {
    clearCards();
    bet = ended = by = null;
    showButtons();
    root.visible = dim.visible = false;
  }

  function start(new_: Bet, whose: Gambler) {
    if (bet?.id !== new_.id) { clear(); life = STAY; }
    bet = new_;
    by = whose;
    root.visible = true;
    root.eventMode = by.mine ? "passive" : "none";
    put(new_.cards.map((c) => (c.turned ? c : { ...c, card: "" })), (_, i) => (gameOf(new_.source).poker ? i * 0.09 : 0));
    tell();
    showButtons();
  }

  function tell() {
    const game = gameOf(bet.source), { mine, who, color } = by;
    if (ended) {
      const won = ended.hits > 0, prize = prizeOf(bet.source, ended.hits, ended.call);
      title.text = game.poker ? (won ? `${ended.hits} cards match` : "No match") : won ? "Won!" : "No luck";
      // something is sure, also without luck
      note.text = ended.call ? `${game.row > 1 ? "Bet on" : "Called"} ${CALL_NAMES[ended.call]}: ${prize}` : prize;
      title.style.fill = won ? COLORS.lamp : COLORS.text;
      return;
    }
    title.text = mine ? game.title : `${who} gambles`;
    note.text = mine ? (game.poker && by.left === 0 ? "Same energy cost counts. Your deck is empty" : game.note) : game.poker ? "Same energy cost counts" : game.calls ? "Making a call" : game.title;
    title.style.fill = mine ? COLORS.text : color;
  }

  function showButtons() {
    for (const child of buttons.removeChildren()) { child.destroy({ children: true }); }
    const add = (text: string, action: Extract<Action, { type: "bet" }>) => {
      const button = new Button(text, BUTTON.width, BUTTON.height, "primary", () => say(action));
      button.x = buttons.children.length * (BUTTON.width + BUTTON.gap);
      buttons.addChild(button);
    };
    if (asks() === "call") { for (const call of gameOf(bet.source).calls) { add(CALL_NAMES[call], { type: "bet", call }); } }
    if (asks() === "swap") { add("Keep all", { type: "bet", keep: true }); }
  }

  return {
    root,
    /** Behind it: this goes below the clock and the hand's cards, which can't be used meanwhile. */
    dim,
    isOn: () => root.visible,
    /** Whether this player has one open. */
    isMine: () => root.visible && by?.mine === true,
    /** The Gamble as it stands, or null without one. */
    show(now: Bet | null, whose: Gambler | null) {
      if (!now) {
        next = null;
        if (bet && !ended) { clear(); }
        return;
      }
      if (over.has(now.id) || now.cards.length === 0) { return; }
      if (bet?.id === now.id && !ended && by.mine === whose.mine) { return; }
      sent = 0;
      if (ended) { next = { bet: now, by: whose }; life = Math.min(life, HURRY); return; }
      start(now, whose);
    },
    /** It's over: first the card that was picked turns, then the others. */
    end(event: Ended, whose: Gambler) {
      over.add(event.id);
      if (bet?.id !== event.id) { start({ ...event, monster: -1, cards: event.cards.map((c) => ({ ...c })) }, whose); }
      ended = event;
      next = null;
      sent = 0;
      life = STAY;
      put(event.cards, (card, i) => (gameOf(event.source).poker ? i * 0.09 : card.turned ? 0 : BEAT));
      tell();
      showButtons();
    },
    clear() { clear(); next = null; over.clear(); },
    tick(dt: number, { width, height }: { width: number; height: number }) {
      if (!root.visible) { return; }
      time += dt;
      sent = Math.max(0, sent - dt);
      if (ended && (life -= dt) <= 0) {
        const after = next;
        clear();
        next = null;
        if (after) { start(after.bet, after.by); }
        return;
      }
      const { mine } = by, tall = height > width, flat = !tall && height < 560, free = width - (tall ? 40 : 2 * SIDE), rows = tall && cards.length > 3 ? 2 : 1, columns = Math.ceil(cards.length / rows);
      const tools = buttons.children.length > 0;
      const room = height * (mine ? (flat ? 0.44 : 0.52) : 0.3) / rows;
      const scale = Math.min(mine ? MINE : THEIRS, (free - (columns - 1) * GAP) / (columns * CARD_WIDTH), room / CARD_HEIGHT);
      const w = CARD_WIDTH * scale + GAP, h = CARD_HEIGHT * scale + GAP, whole = h * rows - GAP;
      const y = mine ? height * (flat ? 0.42 : 0.44) : Math.max(150 + whole / 2, height * 0.3);
      dim.visible = mine;
      if (mine) { dim.clear().rect(0, 0, width, height).fill({ color: COLORS.space, alpha: 0.62 }); }
      cards.forEach((c, i) => {
        const line = Math.floor(i / columns), inLine = Math.min(columns, cards.length - line * columns);
        if (c.front && c.turned < 1) {
          c.wait -= dt;
          if (c.wait <= 0) {
            if (c.turned === 0 && time - flipped > 0.07) { audio.play("cardFlip"); flipped = time; }
            c.turned = calm ? 1 : Math.min(1, c.turned + dt / TURN);
          }
        }
        const lift = playable() && c.hovered ? 1.07 : 1, { hit, turned } = c.card, faded = ended !== null && c.turned === 1 && !hit;
        c.root.cursor = playable() ? "pointer" : "default";
        c.root.position.set(width / 2 + (i - line * columns - (inLine - 1) / 2) * w, y - whole / 2 + (h - GAP) / 2 + line * h);
        c.root.scale.set(scale * lift);
        c.root.tint = faded ? (turned ? 0xa79fb8 : 0x6d6680) : 0xffffff;
        c.back.visible = c.turned < 0.5;
        if (c.front) { c.front.visible = c.turned >= 0.5; c.front.scale.x = Math.max(0.02, Math.abs(1 - c.turned * 2)); }
        c.back.scale.x = Math.max(0.02, c.turned < 0.5 ? 1 - c.turned * 2 : 0) * (CARD_WIDTH / c.back.texture.width);
        c.back.scale.y = CARD_HEIGHT / c.back.texture.height;
        c.glow.clear();
        const lit = c.turned === 1 && hit && turned;
        if (lit || lift > 1) { c.glow.roundRect(-CARD_WIDTH / 2 - 9, -CARD_HEIGHT / 2 - 9, CARD_WIDTH + 18, CARD_HEIGHT + 18, 32).fill(lit ? COLORS.lamp : by.color); }
      });
      const above = y - whole / 2;
      for (const text of [title, note]) { text.scale.set(1); text.scale.set(Math.min(1, (width - 32) / text.width)); }
      title.position.set(width / 2, above - 54);
      note.position.set(width / 2, above - 24);
      buttons.visible = tools;
      if (tools) {
        buttons.alpha = sent > 0 ? 0.5 : 1;
        const wide = buttons.children.length * (BUTTON.width + BUTTON.gap) - BUTTON.gap;
        buttons.scale.set(Math.min(1, (width - 24) / wide));
        buttons.position.set((width - wide * buttons.scale.x) / 2, y + whole / 2 + 24);
      }
      root.alpha = ended ? Math.min(1, life * 4) : 1;
    },
  };
}
