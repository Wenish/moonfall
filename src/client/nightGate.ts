import { Container, Graphics } from "pixi.js";
import { CARDS, PLANETS, PLANET_IDS, effectText, type PlanetId } from "../shared/cards.js";
import type { OwnProfile } from "../shared/collection.js";
import { lookOf, readLook, type Copy } from "../shared/grading.js";
import { BOARD, LENT, LEVELS, LEVEL_RULES, canBring, type Going, type NightNews, type NightOrder, type Scored } from "../shared/night.js";
import { CARD_HEIGHT, CARD_WIDTH, type CardArt } from "./cardArt.js";
import { drawLight } from "./night.js";
import { drawPlanet } from "./menu.js";
import { createSheet } from "./sheet.js";
import { audio } from "./sound.js";
import { COLORS, explainText, label, term, termTags } from "./theme.js";
import { Button, tile, type Tooltip } from "./widgets.js";

/** What someone began their last run with. */
export interface NightChoice { planet: PlanetId; level: number; card?: string; copy?: number; }
export interface GateActions {
  /** Asks the server what's going on here. */
  ask(): void;
  go(order: NightOrder): void;
  giveUp(daily: boolean): void;
  remember(choice: NightChoice): void;
}

const COLUMN = 420, GAP = 28, EDGE = 24, TOP = 66;
const RARITIES = ["super", "rare", "uncommon", "common"];
const STOPS = ["First stop", "Second stop", "The Far Moon"];

/** What opens at the airlock: how to set out into The Long Night, the run that waits there, and the daily run with its board. */
export function createNightGate(art: CardArt, tooltip: Tooltip, saved: NightChoice | undefined, actions: GateActions) {
  const sheet = createSheet(() => { tooltip.hide(); page = "start"; }), start = new Container(), cards = new Container();
  sheet.box.addChild(start, cards);
  let page: "start" | "cards" = "start", news: NightNews | null = null, profile: OwnProfile | null = null, main: Button | null = null, begin = () => {}, turned = 0;
  const choice: NightChoice = saved && saved.planet in PLANETS ? { ...saved } : { planet: PLANET_IDS[Math.floor(Math.random() * PLANET_IDS.length)], level: 0 };
  /** Which run is about to be given up, and for how long that button asks again. */
  let armed: "" | "run" | "daily" = "", waits = 0;

  const empty = (each: Container) => { for (const child of each.removeChildren()) { child.destroy({ children: true }); } };
  function write(parent: Container, text: string, size: number, x: number, y: number, { most = 0, wrap = 0, fill = COLORS.text as number, anchor = 0, bold = size > 17 } = {}) {
    const node = label(text, size, { fill, fontWeight: bold ? "800" : "600", tagStyles: termTags(0xd9b8ff), ...(wrap ? { wordWrap: true, wordWrapWidth: wrap, lineHeight: size * 1.36 } : {}) });
    node.anchor.set(anchor, wrap ? 0 : 0.5);
    if (most) { node.scale.set(Math.min(1, most / node.width)); }
    node.position.set(x, y);
    parent.addChild(node);
    return node;
  }
  function press(parent: Container, x: number, y: number, w: number, h: number, on: number | null, act: () => void) {
    const node = new Container({ x, y, eventMode: "static", cursor: "pointer" }), back = new Graphics(), paint = (hovered: boolean) => tile(back.clear(), 0, 0, w, h, 14, on, hovered);
    paint(false);
    node.addChild(back);
    node.on("pointerover", () => { paint(true); audio.play("hover"); });
    node.on("pointerout", () => paint(false));
    node.on("pointertap", () => { audio.play("click"); act(); });
    parent.addChild(node);
    return node;
  }

  /** Their cards that can come along, the rarest first, each with its best copy. */
  function choices(planet: PlanetId): { card: string; copy: Copy }[] {
    return Object.entries(profile?.copies ?? {}).filter(([card, copies]) => copies.length && canBring(card, planet))
      .map(([card, copies]) => ({ card, copy: [...copies].sort((a, b) => Number(b.graded) - Number(a.graded) || b.grade - a.grade)[0] }))
      .sort((a, b) => RARITIES.indexOf(CARDS[a.card].rarity) - RARITIES.indexOf(CARDS[b.card].rarity) || CARDS[a.card].cost - CARDS[b.card].cost || a.card.localeCompare(b.card));
  }
  /** The card that comes along: the one picked, or the best for this planet, or a borrowed one. */
  function bring(): { card: string; copy: Copy | null } {
    const all = choices(choice.planet);
    return all.find(({ card, copy }) => card === choice.card && (choice.copy === undefined || copy.id === choice.copy)) ?? all.find(({ card }) => card === choice.card) ?? all[0] ?? { card: LENT[choice.planet], copy: null };
  }
  const highest = () => Math.min(LEVELS, profile?.night.level ?? 0);
  const set = (change: Partial<NightChoice>) => { Object.assign(choice, change); actions.remember({ ...choice }); draw(); };

  function giveUp(parent: Container, kind: "run" | "daily", x: number, y: number) {
    const button = new Button(armed === kind ? "Sure?" : "Give up", 122, 54, "quiet", () => {
      if (armed === kind) { armed = ""; actions.giveUp(kind === "daily"); } else { armed = kind; waits = 3; }
      draw();
    });
    button.position.set(x, y);
    parent.addChild(button);
  }
  /** A run that waits: how far it is and what's left of its Light. */
  function going(parent: Container, run: Going, y: number) {
    const node = new Container({ y }), signs = new Graphics();
    tile(signs, 0, 0, COLUMN, 92, 14, COLORS.lamp);
    node.addChild(signs);
    const light = new Graphics({ x: 46, y: 46 });
    drawLight(light, run.light, run.most, 0).scale.set(1.35);
    node.addChild(light);
    write(node, STOPS[run.stop] ?? "", 20, 92, 28, { most: 200 });
    write(node, `${run.light} of ${run.most} Light, ${run.charms} ${run.charms === 1 ? "charm" : "charms"}${run.level ? `, level ${run.level}` : ""}`, 16, 92, 60, { most: 230, fill: COLORS.muted });
    run.planets.forEach((id, i) => drawPlanet(signs, id, COLUMN - 34 - i * 42, 46, 14, 2));
    parent.addChild(node);
  }

  function drawStart() {
    empty(start);
    const stacked = sheet.shape() === "tall", left = new Container({ x: EDGE, y: TOP }), right = new Container();
    start.addChild(left, right);
    let y = write(left, "Fight your way through three stops to the Far Moon. Every point an enemy scores costs you Light, and when it's gone, the run is over. Every fight you win brings coins. A run takes about 40 minutes and is saved after every step.", 16, 0, 0, { wrap: COLUMN, fill: COLORS.muted }).height + 14;
    if (news?.run) {
      write(left, "Your run waits for you", 18, 0, y + 10);
      going(left, news.run, y + 28);
      y += 136;
      giveUp(left, "run", 0, y);
      begin = () => actions.go({ goOn: true });
      main = new Button("Go on", COLUMN - 134, 58, "primary", begin);
      main.position.set(134, y - 2);
      left.addChild(main);
      y += 60;
    } else {
      const wide = (COLUMN - 10) / 2, { card, copy } = bring();
      PLANET_IDS.forEach((id, i) => {
        const node = press(left, (i % 2) * (wide + 10), y + Math.floor(i / 2) * 82, wide, 72, id === choice.planet ? PLANETS[id].color : null, () => set({ planet: id }));
        const ball = new Graphics();
        drawPlanet(ball, id, 28, 36, 13, 2.2);
        node.addChild(ball);
        write(node, PLANETS[id].name, 18, 54, 18, { most: wide - 64 });
        write(node, PLANETS[id].style, 13, 54, 30, { wrap: wide - 58, fill: COLORS.muted });
      });
      y += 172;
      // the one card of their own
      const own = press(left, 0, y, COLUMN, 138, null, () => { if (choices(choice.planet).length) { page = "cards"; turned = 0; draw(); } });
      const view = art.view(card, copy ? readLook(lookOf(copy)) : undefined), scale = (copy?.graded ? 104 : 120) / CARD_HEIGHT;
      view.scale.set(scale);
      view.position.set(58, 69);
      own.addChild(view);
      write(own, copy ? "Your card comes along" : "You can borrow this one", 14, 116, 20, { fill: COLORS.lamp });
      write(own, CARDS[card].name, 19, 116, 42, { most: COLUMN - 230 });
      const words = write(own, CARDS[card].effect ? effectText(CARDS[card].effect, term) : explainText(CARDS[card]), 14, 116, 56, { wrap: COLUMN - 132, fill: COLORS.muted });
      if (words.height > 74) { words.scale.set(74 / words.height); }
      if (copy) { write(own, "Change", 15, COLUMN - 16, 30, { fill: COLORS.violet, anchor: 1, bold: true }); }
      y += 148;
      const open = highest(), level = choice.level = Math.min(choice.level, open);
      if (open) {
        const down = new Button("‹", 46, 46, "quiet", () => set({ level: choice.level - 1 })), up = new Button("›", 46, 46, "quiet", () => set({ level: choice.level + 1 }));
        down.set("‹", level > 0);
        up.set("›", level < open);
        up.position.set(150, y);
        down.y = y;
        left.addChild(down, up);
        const name = write(left, `Level ${level}`, 18, 98, y + 23, { anchor: 0.5 });
        tooltip.attach(name, () => level ? { title: `Level ${level}`, text: LEVEL_RULES.slice(0, level).map((rule) => `• ${rule}`).join("\n"), width: 420 } : { title: "Level 0", text: "The night as it is." }, true);
        const beaten = profile?.night.beaten.includes(level);
        const about = write(left, `${level ? LEVEL_RULES[level - 1] : "The night as it is"}${beaten ? "" : "\nThe first win brings a free booster"}`, 14, 210, y + 4, { wrap: COLUMN - 210, fill: COLORS.muted });
        about.scale.set(Math.min(1, 46 / about.height));
      } else {
        write(left, "The first run you win brings a free booster and opens level 1: a darker night, with a rule of its own.", 14, 0, y + 4, { wrap: COLUMN, fill: COLORS.muted });
      }
      y += 58;
      begin = () => actions.go({ planet: choice.planet, card, copy: copy?.id ?? -1, level: choice.level });
      main = new Button("", COLUMN, 58, "primary", begin);
      main.set(news ? "Into the night" : "One moment…", news !== null);
      main.y = y;
      left.addChild(main);
      y += 58;
    }

    // the daily run
    right.position.set(stacked ? EDGE : EDGE + COLUMN + GAP, stacked ? TOP + y + 26 : TOP);
    if (!stacked) { right.addChild(new Graphics().rect(-GAP / 2 - 0.75, 0, 1.5, 560).fill(COLORS.line)); } else { right.addChild(new Graphics().rect(0, -14, COLUMN, 1.5).fill(COLORS.line)); }
    write(right, "Daily run", 21, 0, 12, { fill: COLORS.lamp });
    const hours = Math.max(1, Math.ceil((Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + 1) - Date.now()) / 3_600_000));
    write(right, `A new one in ${hours} h`, 15, COLUMN, 12, { fill: COLORS.muted, anchor: 1 });
    let at = 30 + write(right, `The same night for everyone, starting with ${news ? PLANETS[news.planet].name : "one planet"} and without a card of your own. Only your first try of the day counts.`, 15, 0, 30, { wrap: COLUMN, fill: COLORS.muted }).height + 12;
    const { best = [], own = null, tries = 0 } = news?.board ?? {}, shown = best.slice(0, stacked ? 5 : BOARD);
    const line = (row: Scored, place: number, mine: boolean) => {
      const node = new Container({ y: at });
      node.addChild(new Graphics().roundRect(0, 0, COLUMN, 27, 7).fill({ color: mine ? COLORS.teal : COLORS.inset, alpha: mine ? 0.24 : place % 2 ? 0.9 : 0.45 }));
      write(node, `${place}`, 15, 26, 14, { anchor: 1, fill: place <= 3 ? COLORS.lamp : COLORS.muted, bold: true });
      write(node, row.name, 16, 42, 14, { most: 230, bold: true });
      if (row.won) { const sun = new Graphics({ x: COLUMN - 86, y: 13.5 }); sun.star(0, 0, 8, 8, 5).fill(COLORS.lamp); node.addChild(sun); tooltip.attach(sun, () => ({ title: "Made it to the morning", text: "They won the run." }), true); }
      write(node, String(row.score), 16, COLUMN - 12, 14, { anchor: 1, bold: true });
      right.addChild(node);
      at += 30;
    };
    const from = at;
    shown.forEach((row, i) => line(row, i + 1, own?.place === i + 1));
    if (news && !shown.length) { write(right, "Nobody has been out there today.\nBe the first!", 17, COLUMN / 2, at + 70, { fill: COLORS.muted, anchor: 0.5 }).style.align = "center"; }
    if (own && own.place > shown.length) { at += 6; line(own, own.place, true); }
    at = Math.max(at, from + (stacked ? 5 : BOARD) * 30 + (stacked ? 0 : 36)) + 8;
    write(right, tries ? `${tries} ${tries === 1 ? "guest has" : "guests have"} played it today` : " ", 14, 0, at + 6, { fill: COLORS.muted });
    at += 24;
    if (!stacked) { at = Math.max(at, y - 56); }
    if (news?.daily) { giveUp(right, "daily", 0, at); }
    const daily = new Button("", news?.daily ? COLUMN - 134 : COLUMN, 54, "quiet", () => actions.go(news?.daily ? { goOn: true, daily: true } : { daily: true }));
    daily.set(news?.daily ? "Go on with it" : own ? "Play it again, just for fun" : "Play the daily run", news !== null);
    daily.position.set(news?.daily ? 134 : 0, at);
    right.addChild(daily);
    at += 54;
    sheet.resize(EDGE * 2 + (stacked ? COLUMN : COLUMN * 2 + GAP), stacked ? right.y + at + 24 : TOP + Math.max(y, at) + 24);
    sheet.title("The Long Night");
  }

  function drawCards() {
    empty(cards);
    const stacked = sheet.shape() === "tall", across = stacked ? 3 : 6, down = stacked ? 3 : 2, w = stacked ? 132 : 136, h = (w / CARD_WIDTH) * CARD_HEIGHT, width = across * (w + 12) - 12;
    const all = choices(choice.planet), pages = Math.max(1, Math.ceil(all.length / (across * down))), picked = bring().card;
    turned = Math.max(0, Math.min(pages - 1, turned));
    write(cards, `${PLANETS[choice.planet].name} or café cards you own. It stays yours, whatever happens out there.`, 16, EDGE, TOP + 8, { most: width, fill: COLORS.muted });
    all.slice(turned * across * down, (turned + 1) * across * down).forEach(({ card, copy }, i) => {
      const node = new Container({ x: EDGE + (i % across) * (w + 12) + w / 2, y: TOP + 32 + Math.floor(i / across) * (h + 14) + h / 2, eventMode: "static", cursor: "pointer" }), view = art.view(card, readLook(lookOf(copy)));
      if (card === picked) { node.addChild(new Graphics().roundRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 12).fill(COLORS.lamp)); }
      view.scale.set((w / CARD_WIDTH) * (copy.graded ? 0.86 : 1));
      node.addChild(view);
      node.on("pointerover", () => { node.scale.set(1.05); audio.play("hover"); });
      node.on("pointerout", () => node.scale.set(1));
      node.on("pointertap", () => { audio.play("cardFlip"); page = "start"; set({ card, copy: copy.id }); });
      cards.addChild(node);
    });
    const y = TOP + 32 + down * (h + 14) + 6, back = new Button("Back", 130, 50, "quiet", () => { page = "start"; draw(); });
    back.position.set(EDGE, y);
    cards.addChild(back);
    if (pages > 1) {
      const before = new Button("‹", 50, 50, "quiet", () => { turned--; draw(); }), after = new Button("›", 50, 50, "quiet", () => { turned++; draw(); });
      before.set("‹", turned > 0);
      after.set("›", turned < pages - 1);
      before.position.set(EDGE + width - 190, y);
      after.position.set(EDGE + width - 50, y);
      write(cards, `${turned + 1} of ${pages}`, 16, EDGE + width - 95, y + 25, { anchor: 0.5, fill: COLORS.muted });
      cards.addChild(before, after);
    }
    sheet.resize(EDGE * 2 + width, y + 50 + 22);
    sheet.title("Which card comes along?");
  }

  function draw() {
    if (!sheet.isOpen()) { return; }
    tooltip.hide();
    main = null;
    start.visible = page === "start";
    cards.visible = page === "cards";
    if (page === "start") { empty(cards); drawStart(); } else { empty(start); drawCards(); }
  }

  return {
    root: sheet.root, isOpen: sheet.isOpen, close: sheet.close,
    open() { page = "start"; armed = ""; news = null; actions.ask(); sheet.open(); draw(); },
    set(next: NightNews) { news = next; draw(); },
    setProfile(next: OwnProfile) { profile = next; draw(); },
    /** The main button, for Space. */
    press() { if (main?.enabled) { audio.play("click"); begin(); } },
    /** Back from the cards, or away. */
    escape() { if (page === "cards") { page = "start"; draw(); } else { sheet.close(); } },
    layout(w: number, h: number, scale: number) { const before = sheet.shape(); sheet.layout(w, h, scale); if (before !== sheet.shape()) { draw(); } },
    tick(dt: number) { if (armed && (waits -= dt) <= 0) { armed = ""; draw(); } },
  };
}
