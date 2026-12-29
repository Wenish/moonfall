import { Container, Graphics, Rectangle, type Text } from "pixi.js";
import { CARDS } from "../shared/cards.js";
import { STAMPS, planetsOf, type Deck } from "../shared/collection.js";
import { readLook } from "../shared/grading.js";
import type { Recap } from "../shared/recap.js";
import { CARD_HEIGHT, CARD_WIDTH, type CardArt } from "./cardArt.js";
import { drawPlanet } from "./menu.js";
import type { Shape } from "./screen.js";
import { audio } from "./sound.js";
import { COLORS, frame, label, sideColor } from "./theme.js";
import { caseFit } from "./wear.js";
import { Button, tile } from "./widgets.js";

const fit = (text: Text, width: number) => { text.scale.set(1); text.scale.set(Math.min(1, width / Math.max(1, text.width))); };

export interface RecapActions {
  nextRegular(): void;
  friend(): void;
  pickDeck(id: number): void;
}

/** How a match went, beside its verdict. */
export function createRecap(art: CardArt, actions: RecapActions) {
  const root = new Container(), stamps = new Graphics(), picker = new Container({ visible: false, eventMode: "static" });
  picker.on("pointerdown", (e) => e.stopPropagation());
  const other = new Button("Next regular", 200, 44, "quiet", () => { if (who === "regular") { actions.nextRegular(); } else { actions.friend(); } });
  const deck = new Button("Switch deck", 200, 44, "quiet", () => { picking = !picking; drawnPicker = ""; drawPicker(); });
  let recap: Recap | null = null, seat = 0, names = ["You", "Them"], drawn = "";
  let area = { width: 400, height: 400, shape: "wide" as Shape };
  let who = "", decks: Deck[] = [], picked = 0, picking = false, drawnPicker = "", pickerAt = { width: 460, height: 344 };

  function graph(x: number, y: number, w: number, h: number) {
    const rounds: [number, number][] = [[0, 0], ...recap!.rounds];
    const most = Math.max(2, ...rounds.flat()), g = new Graphics({ x, y });
    frame(g, 0, 0, w, h, 16, { fill: COLORS.inset, alpha: 0.9 });
    const left = 30, right = w - 14, top = 34, bottom = h - 16;
    for (const part of [0, 0.5, 1]) {
      const at = bottom - part * (bottom - top);
      g.moveTo(left, at).lineTo(right, at).stroke({ width: 1, color: COLORS.line, alpha: part ? 0.5 : 1 });
    }
    const px = (i: number) => left + (i / Math.max(1, rounds.length - 1)) * (right - left);
    const py = (score: number) => bottom - (score / most) * (bottom - top);
    for (const own of [false, true]) {
      const side = own ? seat : 1 - seat, color = sideColor(own);
      rounds.forEach((scores, i) => { if (i) { g.lineTo(px(i), py(scores[side])); } else { g.moveTo(px(i), py(scores[side])); } });
      g.stroke({ width: 3, color, join: "round", cap: "round" });
      const last = rounds.length - 1;
      g.circle(px(last), py(rounds[last][side]), 5).fill(color);
    }
    const title = label("Score over the rounds", 14, { fontWeight: "800", fill: COLORS.muted });
    title.position.set(x + 12, y + 8);
    fit(title, w * 0.7);
    const high = label(String(most), 12, { fill: COLORS.muted }), length = label(`${recap!.rounds.length} ${recap!.rounds.length === 1 ? "round" : "rounds"}`, 12, { fill: COLORS.muted });
    high.anchor.set(1, 0.5);
    high.position.set(x + left - 6, y + top);
    length.anchor.set(1, 0);
    length.position.set(x + w - 12, y + 9);
    root.addChild(g, title, high, length);
  }

  function highlights(x: number, y: number, w: number, h: number) {
    const mine = recap!.sides[seat], theirs = recap!.sides[1 - seat], comeback = recap!.comeback;
    root.addChild(frame(new Graphics(), x, y, w, h, 16, { fill: COLORS.inset, alpha: 0.9 }));
    const rows: [string, number, number][] = [["Captures", mine.captures, theirs.captures], ["Showdowns won", mine.showdowns, theirs.showdowns], ["Monsters defeated", mine.defeated, theirs.defeated]];
    const step = Math.min(42, (h - 12) / (comeback ? 4 : 3));
    let at = y + (h - step * (comeback ? 4 : 3)) / 2 + step / 2;
    for (const [name, a, b] of rows) {
      const text = label(name, 16, { fontWeight: "700" });
      text.anchor.set(0.5);
      text.position.set(x + w / 2, at);
      fit(text, w - 110);
      for (const [value, own] of [[a, true], [b, false]] as const) {
        const number = label(String(value), 20, { fontWeight: "900", fill: sideColor(own) });
        number.anchor.set(0.5);
        number.position.set(own ? x + 28 : x + w - 28, at);
        root.addChild(number);
      }
      root.addChild(text);
      at += step;
    }
    if (comeback) {
      const own = comeback.seat === seat, name = names[own ? 0 : 1];
      const text = label(`${name} came back from ${comeback.by} behind`, 15, { fontWeight: "800", fill: COLORS.lamp });
      text.anchor.set(0.5);
      text.position.set(x + w / 2, at);
      fit(text, w - 24);
      root.addChild(text);
    }
  }

  function legends(x: number, y: number, w: number, h: number) {
    const half = (w - 12) / 2;
    [seat, 1 - seat].forEach((side, i) => {
      const best = recap!.sides[side].best, left = x + i * (half + 12), color = sideColor(i === 0);
      root.addChild(frame(new Graphics(), left, y, half, h, 16, { fill: COLORS.inset, alpha: 0.9, line: color }));
      const text = label(`${names[i] === "You" ? "Your" : `${names[i]}'s`} strongest`, 13, { fontWeight: "800", fill: color });
      text.anchor.set(0.5);
      text.position.set(left + half / 2, y + 16);
      fit(text, half - 20);
      root.addChild(text);
      if (!best || !CARDS[best.card]) {
        const none = label("No monsters played", 14, { fill: COLORS.muted });
        none.anchor.set(0.5);
        none.position.set(left + half / 2, y + h / 2);
        fit(none, half - 20);
        root.addChild(none);
        return;
      }
      const copy = readLook(best.look), card = art.view(best.card, copy), scale = Math.min((half - 24) / CARD_WIDTH, (h - 72) / CARD_HEIGHT) * caseFit(copy);
      card.scale.set(scale);
      card.position.set(left + half / 2, y + 30 + (h - 64) / 2);
      const power = label(`${best.power} Power`, 16, { fontWeight: "900" });
      power.anchor.set(0.5);
      power.position.set(left + half / 2, y + h - 17);
      fit(power, half - 20);
      root.addChild(card, power);
    });
  }

  function draw() {
    const now = JSON.stringify([recap, seat, names, area]);
    if (now === drawn) { return; }
    drawn = now;
    for (const child of root.removeChildren()) { child.destroy({ children: true }); }
    if (!recap) { return; }
    const { width: w, height: h, shape } = area;
    if (shape === "tall") {
      const first = Math.round(h * 0.22), second = Math.round(h * 0.28);
      graph(0, 0, w, first - 10);
      highlights(0, first, w, second - 10);
      legends(0, first + second, w, h - first - second);
      return;
    }
    const top = Math.round(h * (shape === "flat" ? 0.36 : 0.32));
    graph(0, 0, w, top - 10);
    const left = Math.round(w * 0.4);
    highlights(0, top, left - 10, h - top);
    legends(left, top, w - left, h - top);
  }

  function drawPicker() {
    picker.visible = picking && decks.length > 1;
    if (!picker.visible) { return; }
    const now = JSON.stringify([decks.map(({ id, name }) => [id, name]), picked, pickerAt]);
    if (now === drawnPicker) { return; }
    drawnPicker = now;
    for (const child of picker.removeChildren()) { child.destroy({ children: true }); }
    const { width, height } = pickerAt;
    const row = Math.min(46, (height - 110) / decks.length - 6), panelH = 96 + decks.length * (row + 6);
    const back = frame(new Graphics(), 0, 0, width, panelH, 20, { alpha: 1, line: COLORS.teal });
    picker.y = Math.max(0, height - panelH);
    picker.hitArea = new Rectangle(0, 0, width, panelH);
    const title = label("Your deck for the next match", 17, { fontWeight: "800", fill: COLORS.teal });
    title.anchor.set(0.5);
    title.position.set(width / 2, 22);
    picker.addChild(back, title);
    decks.forEach(({ id, name, cards }, i) => {
      const w = width - 32, node = new Container({ x: 16, y: 42 + i * (row + 6), eventMode: "static", cursor: "pointer", hitArea: new Rectangle(0, 0, w, row) });
      const behind = new Graphics(), on = id === picked ? COLORS.teal : null;
      const paint = (hovered: boolean) => tile(behind.clear(), 0, 0, w, row, 12, on, hovered);
      paint(false);
      const text = label(name, 17, { fontWeight: "800" }), dots = new Graphics();
      text.anchor.set(0, 0.5);
      text.position.set(14, row / 2);
      fit(text, w - 100);
      planetsOf(cards).forEach((planet, n) => drawPlanet(dots, planet, w - 22 - n * 26, row / 2, 9, 1.5));
      node.addChild(behind, text, dots);
      node.on("pointerover", () => paint(true)).on("pointerout", () => paint(false)).on("pointertap", () => {
        audio.play("cardFlip");
        picked = id;
        actions.pickDeck(id);
        picking = false;
        deck.set(`Deck: ${name}`);
        drawPicker();
      });
      picker.addChild(node);
    });
    const shut = new Button("Done", 140, 38, "quiet", () => { picking = false; drawPicker(); });
    shut.position.set((width - 140) / 2, panelH - 48);
    picker.addChild(shut);
  }

  return {
    root, stamps, picker, other, deck,
    /** `shown` are the names at the bottom and top of the screen. */
    show(next: Recap | null, bottom: number, shown: [string, string]) { recap = next; seat = bottom; names = shown; root.visible = !!next; draw(); },
    inArea(width: number, height: number) { pickerAt = { width, height }; },
    lay(x: number, y: number, width: number, height: number, shape: Shape) {
      root.position.set(x, y);
      area = { width, height, shape };
      draw();
      drawPicker();
    },
    /** Next to Rematch: another regular, or a friend request. */
    offer(kind: "regular" | "friend" | "", text = "", enabled = true) {
      who = kind;
      other.visible = kind !== "";
      if (kind) { other.set(text, enabled); }
    },
    setDecks(list: Deck[], current: number) {
      decks = list;
      if (!list.some(({ id }) => id === picked)) { picked = current; }
      deck.visible = list.length > 1;
      deck.set(`Deck: ${list.find(({ id }) => id === picked)?.name ?? ""}`);
      drawPicker();
    },
    setStamps(count: number | null) {
      stamps.clear();
      stamps.visible = count !== null;
      if (count === null) { return; }
      for (let i = 0; i < STAMPS; i++) {
        const x = (i - (STAMPS - 1) / 2) * 26, color = i < count ? COLORS.teal : COLORS.off;
        stamps.circle(x + 7, 0, 4).stroke({ width: 2.5, color }).roundRect(x - 8, -8, 15, 16, 4).fill(color);
      }
    },
    reset() { picking = false; picked = 0; drawPicker(); this.setStamps(null); this.offer(""); },
  };
}
