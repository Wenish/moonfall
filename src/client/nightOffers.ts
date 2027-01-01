import { Container, Graphics, type Text } from "pixi.js";
import { CARDS, PLANETS, effectText, type PlanetId } from "../shared/cards.js";
import { CHARMS } from "../shared/charms.js";
import { readLook } from "../shared/grading.js";
import { CARD_HEIGHT, CARD_WIDTH, type CardArt } from "./cardArt.js";
import { charmBadge } from "./charmIcons.js";
import { engravingMark, engravingWords } from "./engravingSigns.js";
import { drawPlanet } from "./menu.js";
import { audio } from "./sound.js";
import { COLORS, explainText, frame, label, term, termTags } from "./theme.js";
import { Button, tile } from "./widgets.js";

/** Something to take, buy or do. */
export interface Item {
  key: string;
  card?: string;
  look?: string;
  charm?: string;
  planet?: PlanetId;
  /** Another picture, around (0, 0) and about 90 wide. */
  sign?: () => Container;
  title?: string;
  text?: string;
  /** A price, or how many there are. */
  tag?: string;
  /** What's engraved on the card. */
  mark?: string;
  /** Why it can't be had right now. */
  blocked?: string | null;
  /** What the button says once it's picked, and what that does. */
  take: string;
  pick(): void;
}
export interface Choice { text: string; note: string; blocked: string | null; pick(): void; }
export interface Offer {
  title: string;
  note?: string;
  /** Side by side to pick one of, or many on shelves beside a large picture of the one that's picked. */
  items?: Item[];
  shelves?: boolean;
  /** Lines of a story, with a picture above them. */
  picture?: { make(): Container; height: number };
  story?: string;
  rows?: { badge(): Container; title: string; text: string }[];
  choices?: Choice[];
  /** The button while nothing is picked, or when there's nothing to pick. */
  main?: { text: string; press?(): void };
  /** The way out. */
  none?: { text: string; press(): void };
  /** Something else to pick from, for a price. */
  again?: { text: string; press(): void; enabled: boolean };
  /** Someone else decides: everything can be looked at, nothing taken. Says who. */
  look?: string;
}
export type Form = "wide" | "tall" | "flat";

const EDGE = 26, GAP = 14;

/** The panel of The Long Night: whatever there is to decide is one offer in it. */
export function createNightOffers(art: CardArt, looked: (key: string) => void) {
  const root = new Container({ visible: false }), dim = new Graphics({ eventMode: "static" }), box = new Container({ eventMode: "static" });
  for (const type of ["pointerdown", "pointerup", "wheel"] as const) { root.on(type, (e) => e.stopPropagation()); }
  root.addChild(dim, box);
  let offer: Offer | null = null, chosen = "", form: Form = "wide", area = { width: 1280, height: 640, top: 0 }, main: Button | null = null, sent = -9, time = 0;
  let redraw: () => void = () => {};
  /** The choice under the mouse, what was last told about it or about what's picked, and since when. */
  let over = "", told = "", toldAt = -9;
  /** What someone else has picked in an offer that's only looked at, and where its flag goes. What's picked here follows, until something is picked by hand. */
  let theirs = { key: "", name: "" }, byHand = false;
  const spots = new Map<string, { x: number; y: number }>(), flag = new Container();
  const showFlag = () => {
    for (const child of flag.removeChildren()) { child.destroy({ children: true }); }
    const at = offer?.look ? spots.get(theirs.key) : null;
    if (!at) { return; }
    const words = label(theirs.name, 15, { fontWeight: "800", fill: COLORS.space }), half = Math.min(70, words.width / 2);
    words.scale.set(Math.min(1, 140 / words.width));
    words.anchor.set(0.5);
    flag.addChild(new Graphics().roundRect(-half - 10, -12, half * 2 + 20, 24, 12).fill(COLORS.lamp).stroke({ width: 2, color: COLORS.space }), words);
    flag.position.set(at.x, at.y + 5);
  };

  const keyword = 0xd9b8ff;
  const wrapped = (text: string, size: number, width: number, options: object = {}) => label(text, size, { wordWrap: true, wordWrapWidth: width, lineHeight: size * 1.42, fontWeight: "600", tagStyles: termTags(keyword), ...options });
  const charmText = (id: string) => effectText(CHARMS[id].text, term);
  const wordsOf = (item: Item) => item.card ? [...(item.mark ? [engravingWords(item.mark, item.card)] : []), explainText(CARDS[item.card])].join("\n") : item.charm ? charmText(item.charm) : item.text ?? "";
  const titleOf = (item: Item) => item.title ?? (item.card ? CARDS[item.card].name : item.charm ? CHARMS[item.charm].name : item.planet ? PLANETS[item.planet].name : "");
  /** Its picture, around its middle, at most this large. */
  function pictureOf(item: Item, width: number, height: number): Container {
    if (item.card) {
      const view = art.view(item.card, readLook(item.look)), node = new Container();
      view.scale.set(Math.min(width / CARD_WIDTH, height / CARD_HEIGHT) * (readLook(item.look)?.graded ? 0.86 : 1));
      node.addChild(view);
      if (item.mark) { node.addChild(engravingMark(item.mark, view.scale.x)); }
      return node;
    }
    if (item.charm) { return charmBadge(item.charm, Math.min(width, height)); }
    if (item.planet) { const g = new Graphics(); drawPlanet(g, item.planet, 0, 0, Math.min(width, height) * 0.36); return g; }
    const node = item.sign?.() ?? new Container();
    node.scale.set(Math.min(width, height) / 90);
    return node;
  }
  /** Picks something. A second press on the same thing takes it. */
  function choose(item: Item) {
    if (chosen === item.key) { return press(); }
    byHand = true;
    chosen = item.key;
    audio.play("cardFlip");
    redraw();
  }
  function once(act?: () => void) { if (act && time - sent > 0.6) { sent = time; act(); } }
  function press() {
    if (offer?.look) { return; }
    const item = offer?.items?.find(({ key }) => key === chosen);
    if (item) { if (!item.blocked) { once(() => item.pick()); } } else { once(offer?.main?.press); }
  }
  function pressable(node: Container, act: () => void, draw?: (hovered: boolean) => void) {
    node.eventMode = "static";
    node.cursor = "pointer";
    node.on("pointerover", () => { draw?.(true); audio.play("hover"); });
    node.on("pointerout", () => draw?.(false));
    node.on("pointertap", act);
    return node;
  }

  /** Lays everything out from the top. Returns how large it became. */
  function build(): { width: number; height: number } {
    const { items = [], shelves } = offer, cards = items.some(({ card }) => card), narrow = form === "tall";
    const row = items.length > 0 && !shelves && !(cards && form !== "wide"), shelf = items.length > 0 && !row;
    const inner = narrow ? 476 : row ? Math.max(560, items.length * ((cards ? 212 : 236) + GAP) - GAP) : shelf ? 900 : 560, width = inner + EDGE * 2;
    let y = 24;
    const add = <T extends Container>(node: T, x: number, at: number): T => { node.position.set(x, at); box.addChild(node); return node; };
    if (offer.picture) { add(offer.picture.make(), width / 2, y + offer.picture.height / 2 + 4); y += offer.picture.height + 16; }
    const title = add(label(offer.title, 28, { fontWeight: "900" }), width / 2, y);
    title.anchor.set(0.5, 0);
    title.scale.set(Math.min(1, inner / title.width));
    y += 42;
    if (offer.note) { const note = add(wrapped(offer.note, 17, inner, { fill: COLORS.lamp, align: "center", fontWeight: "700" }), width / 2, y); note.anchor.set(0.5, 0); y += note.height + 8; }
    if (offer.story) { const story = add(wrapped(offer.story, 19, inner, { align: "center" }), width / 2, y + 2); story.anchor.set(0.5, 0); y += story.height + 16; }
    for (const { badge, title: name, text } of offer.rows ?? []) {
      const head = add(label(name, 18, { fontWeight: "800" }), EDGE + 62, y + 4), words = add(wrapped(text, 16, inner - 70, { fill: COLORS.muted }), EDGE + 62, y + 27);
      add(badge(), EDGE + 24, y + 30);
      y += Math.max(58, 27 + words.height + 12, head.height);
    }
    for (const [i, choice] of (offer.choices ?? []).entries()) {
      const node = new Container(), back = new Graphics(), words = label(choice.text, 19, { fontWeight: "800", fill: choice.blocked ? COLORS.muted : COLORS.text }), note = label(choice.blocked ?? choice.note, 16, { fill: choice.blocked ? COLORS.danger : COLORS.lamp, fontWeight: "700" });
      const stacked = words.width + note.width + 54 > inner, height = stacked ? 72 : 56, draw = (hovered: boolean) => tile(back.clear(), 0, 0, inner, height, 16, null, hovered && !choice.blocked);
      draw(false);
      words.anchor.set(0, 0.5);
      note.anchor.set(stacked ? 0 : 1, 0.5);
      words.position.set(18, stacked ? 24 : height / 2);
      note.position.set(stacked ? 18 : inner - 18, stacked ? 49 : height / 2);
      node.addChild(back, words, note);
      if (!choice.blocked && !offer.look) { pressable(node, () => { audio.play("click"); once(() => choice.pick()); }, (hovered) => { draw(hovered); over = hovered ? `choice ${i}` : ""; }); }
      add(node, EDGE, y);
      spots.set(`choice ${i}`, { x: width / 2, y });
      y += height + 10;
    }

    const details = new Container(), glow: ((on: string) => void)[] = [];
    let explain: Text | null = null, blockedAt = 0, room = { w: inner - 20, h: 108 };
    if (row) {
      const w = narrow ? inner : cards ? 212 : 236;
      const tall = narrow ? 0 : cards ? (w / CARD_WIDTH) * CARD_HEIGHT : Math.max(...items.map((item) => 158 + wrapped(wordsOf(item), 16, w - 32).height)) + (items.some(({ tag }) => tag) ? 28 : 0);
      const total = items.length * (w + GAP) - GAP;
      items.forEach((item, i) => {
        const node = new Container(), back = new Graphics();
        if (cards) {
          back.roundRect(-w / 2 - 7, -tall / 2 - 7, w + 14, tall + 14, 24).fill(COLORS.lamp);
          node.addChild(back, pictureOf(item, w, tall));
          add(node, EDGE + (inner - total) / 2 + w / 2 + i * (w + GAP), y + tall / 2 + 6);
          spots.set(item.key, { x: node.x, y: y + 2 });
          glow.push((on) => { back.alpha = on === item.key ? 1 : 0; });
          pressable(node, () => choose(item), (hovered) => { node.scale.set(hovered ? 1.05 : 1); node.zIndex = hovered ? 1 : 0; });
          return;
        }
        const name = label(titleOf(item), 20, { fontWeight: "900" }), words = wrapped(wordsOf(item), 16, narrow ? inner - 118 : w - 32, { fill: COLORS.muted, align: narrow ? "left" : "center" });
        const height = narrow ? Math.max(96, words.height + 56) : tall;
        const draw = (hovered: boolean) => tile(back.clear(), 0, 0, w, height, 18, chosen === item.key ? (item.planet ? PLANETS[item.planet].color : COLORS.lamp) : null, hovered);
        const picture = pictureOf(item, narrow ? 72 : 88, narrow ? 72 : 88);
        if (narrow) { picture.position.set(54, height / 2); name.position.set(104, 14); words.position.set(104, 42); } else {
          name.anchor.set(0.5, 0);
          words.anchor.set(0.5, 0);
          name.scale.set(Math.min(1, (w - 20) / name.width));
          picture.position.set(w / 2, 62);
          name.position.set(w / 2, 114);
          words.position.set(w / 2, 144);
        }
        node.addChild(back, picture, name, words);
        glow.push(() => draw(false));
        pressable(node, () => choose(item), draw);
        add(node, narrow ? EDGE : EDGE + (inner - total) / 2 + i * (w + GAP), y);
        spots.set(item.key, { x: node.x + w / 2, y });
        if (narrow) { y += height + 10; }
      });
      if (!narrow) { y += tall + (cards ? 22 : 16); }
      if (cards) { explain = add(wrapped("", 16, inner - 20, { fill: COLORS.muted, align: "center" }), width / 2, y); explain.anchor.set(0.5, 0); y += 108; }
    } else if (shelf) {
      // the one that's picked, large, and the others on shelves
      const large = narrow ? { w: 210, h: 292 } : { w: 236, h: 327 }, shelfX = narrow ? EDGE : EDGE + large.w + 26, shelfW = narrow ? inner : inner - large.w - 26, from = narrow ? y + large.h + 18 : y;
      const plain = items.filter(({ card }) => !card), pictures = items.filter(({ card }) => card), tags = items.some(({ tag }) => tag);
      const max = (narrow ? 330 : 440) - (plain.length ? 104 : 0);
      let cw = narrow ? 92 : 100;
      const rows = (cell: number) => Math.ceil(pictures.length / Math.floor((shelfW + 10) / (cell + 10))), cellH = (cell: number) => (cell / CARD_WIDTH) * CARD_HEIGHT + (tags ? 26 : 8);
      while (cw > 44 && rows(cw) * cellH(cw) > max) { cw -= 4; }
      const across = Math.floor((shelfW + 10) / (cw + 10));
      let at = from;
      const small = (item: Item, w: number, h: number, x: number, top: number) => {
        const node = new Container(), back = new Graphics(), tag = item.tag ? label(item.tag, 15, { fontWeight: "800", fill: item.blocked ? COLORS.danger : COLORS.lamp }) : null;
        back.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 9).fill(COLORS.lamp);
        node.addChild(back, pictureOf(item, w, h));
        if (tag) { tag.anchor.set(0.5); tag.position.set(0, h / 2 + 13); node.addChild(tag); }
        glow.push((on) => { back.alpha = on === item.key ? 1 : 0; });
        add(pressable(node, () => choose(item), (hovered) => node.scale.set(hovered ? 1.06 : 1)), x + w / 2, top + h / 2);
        spots.set(item.key, { x: x + w / 2, y: top });
      };
      pictures.forEach((item, i) => small(item, cw, (cw / CARD_WIDTH) * CARD_HEIGHT, shelfX + (i % across) * (cw + 10), at + Math.floor(i / across) * cellH(cw)));
      if (pictures.length) { at += rows(cw) * cellH(cw) + 8; }
      plain.forEach((item, i) => small(item, 68, 68, shelfX + i * 96 + 8, at));
      if (plain.length) { at += 104; }
      add(details, EDGE + large.w / 2, y + large.h / 2);
      // what its words mean goes where there's more room: beside the large card, or below everything
      const under = y + large.h - at - 6;
      if (narrow) { room = { w: inner - large.w - 22, h: large.h }; explain = add(wrapped("", 16, room.w, { fill: COLORS.muted }), EDGE + large.w + 22, y + 4); y = at; }
      else if (under > 150) { room = { w: shelfW, h: under }; explain = add(wrapped("", 16, room.w, { fill: COLORS.muted }), shelfX, at + 6); y += large.h + 14; }
      else {
        room = { w: inner, h: 104 };
        explain = add(wrapped("", 16, inner, { fill: COLORS.muted }), EDGE, Math.max(at, y + large.h) + 10);
        y = Math.max(at, y + large.h) + 118;
      }
      blockedAt = Math.min(large.w, large.h);
    }

    // buttons at the bottom: the way out on the left, what to do on the right
    y += 6;
    if (offer.again && !offer.look) {
      // between the others where there's room, else above them
      const { text, press: swap, enabled } = offer.again, beside = !narrow && inner >= 180 + 300 + 216, w = beside ? Math.min(240, inner - 480 - 24) : inner;
      const other = new Button("", w, 54, "quiet", () => once(swap));
      other.set(text, enabled);
      add(other, beside ? EDGE + 180 + (inner - 480 - w) / 2 : EDGE, beside ? y + 2 : y);
      if (!beside) { y += 64; }
    }
    const none = offer.none && new Button(offer.none.text, narrow ? 170 : 180, 54, "quiet", () => once(offer.none.press));
    main = offer.main || items.length || offer.look ? new Button("", narrow ? inner - (none ? 184 : 0) : 300, 58, "primary", press) : null;
    if (none) { add(none, EDGE, y + 2); }
    if (main) { add(main, none ? width - EDGE - (narrow ? inner - 184 : 300) : (width - (narrow ? inner : 300)) / 2, y); }
    const height = y + (none || main ? 58 : -6) + 24;
    redraw = () => {
      const item = items.find(({ key }) => key === chosen);
      glow.forEach((show) => show(chosen));
      if (offer.look) { main.set(offer.look, false); } else if (main) { main.set(item ? item.blocked ?? item.take : offer.main?.text ?? "Pick one", item ? !item.blocked : !!offer.main?.press); }
      if (explain && item) {
        const text = item.card ? wordsOf(item) : `${term(titleOf(item))}\n${wordsOf(item)}`;
        explain.text = text;
        // smaller only as far as needed, and still as wide as there's room
        for (let scale = 1; scale > 0.4; scale -= 0.05) {
          explain.style.wordWrapWidth = room.w / scale;
          explain.scale.set(scale);
          if (explain.height <= room.h) { break; }
        }
      } else if (explain) { explain.text = ""; }
      if (shelf) {
        for (const child of details.removeChildren()) { child.destroy({ children: true }); }
        if (item) { details.addChild(item.card ? pictureOf(item, narrow ? 210 : 236, narrow ? 292 : 327) : pictureOf(item, blockedAt * 0.7, blockedAt * 0.7)); }
      }
    };
    box.addChildAt(frame(new Graphics(), 0, 0, width, height, 26, { alpha: 0.97 }), 0);
    return { width, height };
  }
  let measured = { width: 100, height: 100 };
  function place() {
    if (!root.visible) { return; }
    dim.clear().rect(0, 0, area.width, area.top + area.height).fill({ color: COLORS.space, alpha: 0.62 });
    const scale = Math.min(1.12, (area.width - 20) / measured.width, (area.height - 20) / measured.height);
    box.scale.set(scale);
    box.position.set((area.width - measured.width * scale) / 2, area.top + (area.height - measured.height * scale) / 2);
  }
  function rebuild() {
    flag.removeFromParent();
    spots.clear();
    over = "";
    for (const child of box.removeChildren()) { child.destroy({ children: true }); }
    main = null;
    box.sortableChildren = false;
    measured = build();
    box.addChild(flag);
    redraw();
    showFlag();
    place();
  }

  return {
    root,
    isOpen: () => root.visible,
    /** Shows an offer. The same thing stays picked if it's still there. */
    show(next: Offer) {
      // a second press that was meant for the last one doesn't decide this one, but nobody has to wait for it
      if (next.title !== offer?.title) { sent = time - 0.35; byHand = false; }
      if (!next.look !== !offer?.look) { byHand = false; }
      offer = next;
      if (next.look && !byHand && next.items?.some(({ key }) => key === theirs.key)) { chosen = theirs.key; }
      if (!next.items?.some(({ key }) => key === chosen)) { chosen = next.shelves || (form !== "wide" && next.items?.some(({ card }) => card)) ? next.items?.[0]?.key ?? "" : ""; }
      root.visible = true;
      rebuild();
    },
    /** What the one who decides has picked, in an offer that's only looked at. */
    mark(key: string, name: string) {
      if (key === theirs.key && name === theirs.name) { return; }
      theirs = { key, name };
      if (!offer?.look) { return; }
      if (!byHand && chosen !== key && offer.items?.some((item) => item.key === key)) { chosen = key; redraw(); }
      showFlag();
    },
    /** There's something new to decide: tell what's picked again. */
    forget() { told = ""; },
    hide() { if (!root.visible) { return; } root.visible = false; offer = null; chosen = over = ""; flag.removeFromParent(); for (const child of box.removeChildren()) { child.destroy({ children: true }); } main = null; },
    /** The main button, for Space. */
    press() { if (main?.enabled) { audio.play("click"); press(); } },
    layout(width: number, height: number, top: number, next: Form) {
      const changed = next !== form;
      form = next;
      area = { width, height: height - top, top };
      if (offer && changed) { rebuild(); } else { place(); }
    },
    tick(dt: number) {
      time += dt;
      const key = over || chosen;
      if (!offer || offer.look || key === told || time - toldAt < 0.2) { return; }
      told = key;
      toldAt = time;
      looked(key);
    },
  };
}
