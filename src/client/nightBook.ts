import { Container, Graphics, Rectangle } from "pixi.js";
import { CARDS, effectText } from "../shared/cards.js";
import { CHARMS } from "../shared/charms.js";
import { ENCOUNTERS } from "../shared/encounters.js";
import { ENGRAVINGS } from "../shared/engravings.js";
import { FOES } from "../shared/foes.js";
import { LANTERNS } from "../shared/lanterns.js";
import { BOOK, BOOK_SIZE, metOf, type NightBook } from "../shared/nightBook.js";
import { SPIRITS } from "../shared/spirits.js";
import type { CardArt } from "./cardArt.js";
import { charmBadge, rimOf } from "./charmIcons.js";
import { engravingSign } from "./engravingSigns.js";
import { drawPlace, foePortrait, roundPortrait } from "./nightMap.js";
import { audio } from "./sound.js";
import { COLORS, label, term, termTags } from "./theme.js";
import { tile } from "./widgets.js";

/** What a lantern does. The first one has no rule. */
export const lanternText = (id: string, mark?: (name: string) => string) => (CHARMS[id] ? effectText(CHARMS[id].text, mark) : "The night as it is, without a rule of its own.");

const SPOT = 54, GAP = 8;
/** What an entry is called, and what there is to know about it. */
function about(entry: string, felled: NightBook["felled"]): { name: string; text: string } {
  const [kind, id] = entry.split(":"), times = felled[id] ?? 0;
  if (kind === "charm") { return { name: CHARMS[id].name, text: effectText(CHARMS[id].text, term) }; }
  if (kind === "engraving") { return { name: ENGRAVINGS[id].name, text: effectText(ENGRAVINGS[id].text, term) }; }
  if (kind === "spirit") { return { name: SPIRITS[id].name, text: `“${SPIRITS[id].line}”` }; }
  if (kind === "foe") { return { name: FOES[id].name, text: `“${FOES[id].line}”\n${times ? `Beaten ${times === 1 ? "once" : `${times} times`}` : "Not beaten yet"}` }; }
  if (kind === "lantern") { return { name: LANTERNS[id].name, text: lanternText(id, term) }; }
  return { name: ENCOUNTERS[id].name, text: ENCOUNTERS[id].text };
}

/** One of the things in the book that can be picked. */
interface Pick { node: Container; paint(): void; }

/**
 * The Night book at the airlock: chapters, and in each a sign for everything there is. What they haven't met is only a dark shape.
 * It stays as it is while they turn the pages: a click only repaints, so nothing they're about to press is ever taken away.
 */
export function createNightBook(art: CardArt) {
  const root = new Container(), leaves = new Container(), note = new Container();
  let chapter = BOOK[0].id, chosen = "", built = "", book: NightBook = { seen: [], felled: {} }, seen = new Set<string>(), width = 0, height = 0, top = 0, below = 0;
  /** What was drawn of each chapter so far: what's picked in it, and portraits that are still to come. */
  const open = new Map<string, { leaf: Container; picks: Map<string, Pick>; coming: (() => void)[] }>(), tabs: Pick[] = [];
  /** Portraits to draw before anyone asks for them. */
  let early: string[] = [];

  const portraitOf = (entry: string) => { const [kind, id] = entry.split(":"); return kind === "foe" ? FOES[id].portrait : kind === "spirit" ? SPIRITS[id].portrait : ""; };
  /** Its first time a portrait takes a while, because the whole card is drawn for it. */
  const slow = (portrait: string) => portrait in CARDS && !art.has(portrait);
  const empty = (each: Container) => { for (const child of each.removeChildren()) { child.destroy({ children: true }); } };
  function words(parent: Container, text: string, size: number, y: number, options: object = {}) {
    const node = label(text, size, { fontWeight: "600", tagStyles: termTags(0xd9b8ff), ...options });
    node.y = y;
    parent.addChild(node);
    return node;
  }

  function sign(entry: string): Container {
    const [kind, id] = entry.split(":");
    if (kind === "charm" || kind === "lantern") { return charmBadge(id, SPOT - 12); }
    if (kind === "engraving") { return engravingSign(id, SPOT - 10); }
    if (kind === "spirit") { return roundPortrait(art, SPIRITS[id].portrait, SPOT / 2 - 5, rimOf("spirit-tide")); }
    if (kind === "foe") { return foePortrait(art, id, SPOT / 2 - 5, FOES[id].kind === "fight" ? COLORS.lamp : COLORS.pink); }
    const node = new Container();
    node.addChild(drawPlace(new Graphics(), "encounter"));
    node.scale.set(1.2);
    return node;
  }

  /** A tile to pick, lit while `lit()`. The gap around it belongs to it too, and 1 more, so no click falls in between. */
  function pick(parent: Container, x: number, y: number, w: number, h: number, lit: () => boolean, act: () => void): Pick {
    const node = new Container({ x, y, eventMode: "static", cursor: "pointer", hitArea: new Rectangle(-GAP / 2, -GAP / 2, w + GAP + 1, h + GAP + 1) }), back = new Graphics();
    let hovered = false;
    const paint = () => { tile(back.clear(), 0, 0, w, h, 12, lit() ? COLORS.lamp : null, hovered); };
    node.addChild(back);
    node.on("pointerover", () => { hovered = true; paint(); audio.play("hover"); });
    node.on("pointerout", () => { hovered = false; paint(); });
    node.on("pointertap", () => { audio.play("click"); act(); });
    parent.addChild(node);
    paint();
    return { node, paint };
  }

  const entriesOf = (id: string) => BOOK.find((one) => one.id === id).entries;
  /** The entry they read. The first one they've met is open already. */
  const shown = () => chosen || entriesOf(chapter).find((entry) => seen.has(entry)) || entriesOf(chapter)[0];

  function openChapter(id: string) {
    const leaf = new Container({ y: top }), picks = new Map<string, Pick>(), coming: (() => void)[] = [], columns = Math.floor((width + GAP) / (SPOT + GAP)), step = (width + GAP) / columns, w = step - GAP;
    entriesOf(id).forEach((entry, i) => {
      const one = pick(leaf, (i % columns) * step, Math.floor(i / columns) * (SPOT + GAP), w, SPOT, () => chapter === id && entry === shown(), () => read(entry));
      const draw = () => {
        const picture = sign(entry);
        picture.position.set(w / 2, SPOT / 2);
        if (!seen.has(entry)) { picture.tint = 0x3a3158; picture.alpha = 0.55; }
        one.node.addChild(picture);
      };
      if (slow(portraitOf(entry))) { coming.push(draw); } else { draw(); }
      picks.set(entry, one);
    });
    leaves.addChild(leaf);
    open.set(id, { leaf, picks, coming });
  }

  function describe() {
    empty(note);
    const entry = shown(), met = seen.has(entry), { name, text } = met ? about(entry, book.felled) : { name: "Not met yet", text: "It's out there somewhere." };
    words(note, name, 20, below, { fontWeight: "800", fill: met ? COLORS.text : COLORS.muted });
    const more = words(note, text, 15, below + 28, { wordWrap: true, wordWrapWidth: width, lineHeight: 21, fill: COLORS.muted });
    more.scale.set(Math.min(1, 64 / more.height));
  }
  function read(entry: string) {
    const before = shown();
    chosen = entry;
    const { picks } = open.get(chapter);
    picks.get(before).paint();
    picks.get(entry).paint();
    describe();
  }
  function turn(id: string) {
    chapter = id;
    chosen = "";
    if (!open.has(id)) { openChapter(id); }
    for (const [other, { leaf }] of open) { leaf.visible = other === id; }
    for (const { paint } of [...tabs, ...open.get(id).picks.values()]) { paint(); }
    describe();
  }

  function build() {
    empty(root);
    for (const each of [leaves, note]) { empty(each); }
    open.clear();
    tabs.length = 0;
    const wrap = { wordWrap: true, wordWrapWidth: width };
    let y = words(root, "All that a run shows you is written down here when it ends, also when your light goes out.", 16, 0, { ...wrap, lineHeight: 22, fill: COLORS.muted }).height + 6;
    y += words(root, `${metOf(book)} of ${BOOK_SIZE} met`, 18, y, { fontWeight: "800", fill: COLORS.lamp }).height + 12;

    // the chapters, three in a row where it's narrow
    const across = width < 600 ? 3 : BOOK.length, wide = (width - GAP * (across - 1)) / across;
    BOOK.forEach(({ id, name, entries }, i) => {
      const have = entries.filter((entry) => seen.has(entry)).length, one = pick(root, (i % across) * (wide + GAP), y + Math.floor(i / across) * 48, wide, 40, () => id === chapter, () => turn(id));
      const text = label(`${name} ${have}/${entries.length}`, 14, { fontWeight: "800", fill: have === entries.length ? COLORS.teal : COLORS.text });
      text.anchor.set(0.5);
      text.scale.set(Math.min(1, (wide - 14) / text.width));
      text.position.set(wide / 2, 20);
      one.node.addChild(text);
      tabs.push(one);
    });
    top = y + Math.ceil(BOOK.length / across) * 48 + 8;
    // as tall as the longest chapter, so nothing jumps when they turn to another
    below = top + Math.ceil(Math.max(...BOOK.map((one) => one.entries.length)) / Math.floor((width + GAP) / (SPOT + GAP))) * (SPOT + GAP) + 6;
    height = below + 28 + 64;
    root.addChild(leaves, note);
    early = BOOK.flatMap(({ entries }) => entries.map(portraitOf)).filter(slow);
    const entry = chosen;
    turn(chapter);
    if (entry) { read(entry); }
  }

  return {
    root,
    /** Shows it `wide`, and returns how tall it is. Only drawn anew when there's something new in it. */
    show(next: NightBook, wide: number): number {
      const key = JSON.stringify([wide, next.seen, next.felled]);
      if (key !== built) {
        built = key;
        book = next;
        seen = new Set(next.seen);
        width = wide;
        build();
      }
      return height;
    },
    /** Draws one more portrait each frame: all at once would hold everything up. */
    tick() {
      const next = open.get(chapter)?.coming.shift();
      if (next) { return next(); }
      while (early.length) {
        const portrait = early.shift();
        if (slow(portrait)) { art.window(portrait, SPOT).destroy(); return; }
      }
    },
    /** Back to its first page. */
    reset() { chapter = BOOK[0].id; chosen = ""; if (built) { turn(chapter); } },
  };
}
