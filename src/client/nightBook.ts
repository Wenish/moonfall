import { Container, Graphics } from "pixi.js";
import { effectText } from "../shared/cards.js";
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

/** The Night book at the airlock: chapters, and in each a sign for everything there is. What they haven't met is only a dark shape. */
export function createNightBook(art: CardArt, redraw: () => void) {
  let chapter = BOOK[0].id, chosen = "";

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

  return {
    /** Draws it into `parent`, `width` wide, and returns how tall it is. */
    draw(parent: Container, book: NightBook, width: number): number {
      const words = (text: string, size: number, x: number, y: number, options: object = {}) => { const node = label(text, size, { fontWeight: "600", tagStyles: termTags(0xd9b8ff), ...options }); node.position.set(x, y); parent.addChild(node); return node; };
      const wrap = { wordWrap: true, wordWrapWidth: width }, seen = new Set(book.seen);
      let y = words("All that a run shows you is written down here when it ends, also when your light goes out.", 16, 0, 0, { ...wrap, lineHeight: 22, fill: COLORS.muted }).height + 6;
      y += words(`${metOf(book)} of ${BOOK_SIZE} met`, 18, 0, y, { fontWeight: "800", fill: COLORS.lamp }).height + 12;

      // the chapters, three in a row where it's narrow
      const across = width < 600 ? 3 : BOOK.length, wide = (width - GAP * (across - 1)) / across;
      BOOK.forEach(({ id, name, entries }, i) => {
        const node = new Container({ x: (i % across) * (wide + GAP), y: y + Math.floor(i / across) * 48, eventMode: "static", cursor: "pointer" }), have = entries.filter((entry) => seen.has(entry)).length;
        const text = label(`${name} ${have}/${entries.length}`, 14, { fontWeight: "800", fill: have === entries.length ? COLORS.teal : COLORS.text });
        text.anchor.set(0.5);
        text.scale.set(Math.min(1, (wide - 14) / text.width));
        text.position.set(wide / 2, 20);
        node.addChild(tile(new Graphics(), 0, 0, wide, 40, 12, id === chapter ? COLORS.lamp : null), text);
        node.on("pointertap", () => { audio.play("click"); chapter = id; chosen = ""; redraw(); });
        parent.addChild(node);
      });
      y += Math.ceil(BOOK.length / across) * 48 + 8;

      const { entries } = BOOK.find(({ id }) => id === chapter), columns = Math.floor((width + GAP) / (SPOT + GAP)), step = (width + GAP) / columns;
      // the first one they've met is open already
      const shown = chosen || entries.find((entry) => seen.has(entry)) || entries[0];
      entries.forEach((entry, i) => {
        const met = seen.has(entry), node = new Container({ x: (i % columns) * step, y: y + Math.floor(i / columns) * (SPOT + GAP), eventMode: "static", cursor: "pointer" }), picture = sign(entry), w = step - GAP;
        picture.position.set(w / 2, SPOT / 2);
        if (!met) { picture.tint = 0x3a3158; picture.alpha = 0.55; }
        node.addChild(tile(new Graphics(), 0, 0, w, SPOT, 12, entry === shown ? COLORS.lamp : null), picture);
        node.on("pointertap", () => { audio.play("click"); chosen = entry; redraw(); });
        parent.addChild(node);
      });
      // as tall as the longest chapter, so nothing jumps when they turn to another
      y += Math.ceil(Math.max(...BOOK.map((one) => one.entries.length)) / columns) * (SPOT + GAP) + 6;

      const { name, text } = seen.has(shown) ? about(shown, book.felled) : { name: "Not met yet", text: "It's out there somewhere." };
      words(name, 20, 0, y, { fontWeight: "800", fill: seen.has(shown) ? COLORS.text : COLORS.muted });
      const more = words(text, 15, 0, y + 28, { ...wrap, lineHeight: 21, fill: COLORS.muted });
      more.scale.set(Math.min(1, 64 / more.height));
      return y + 28 + 64;
    },
    reset() { chapter = BOOK[0].id; chosen = ""; },
  };
}
