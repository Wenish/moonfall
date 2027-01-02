import { Container, Graphics } from "pixi.js";
import { readLook } from "../shared/grading.js";
import type { Showdown } from "../shared/rules.js";
import { CARD_HEIGHT, CARD_WIDTH, type CardArt } from "./cardArt.js";
import { COLORS, frame, label, sideColor } from "./theme.js";
import { caseFit } from "./wear.js";
import type { Tooltip } from "./widgets.js";

const WIDTH = 212;
const SCALE = 0.52;
/** How much of an older Trick shows behind the next one. */
const STEP = 34;

/** Who has focus and priority in a showdown, and the Tricks waiting on the chain, the next to resolve in front. */
export function createShowdownPanel(tooltip: Tooltip, art: CardArt) {
  const root = new Container({ visible: false });
  const back = new Graphics();
  const title = label("Showdown", 26, { fontWeight: "900", fill: COLORS.lamp });
  title.position.set(16, 10);
  const rows = ["Focus", "Priority"].map((name, i) => {
    const key = label(name, 16, { fill: COLORS.muted });
    const value = label("", 16, { fontWeight: "800" });
    key.position.set(16, 46 + i * 23);
    value.position.set(90, 46 + i * 23);
    root.addChild(key, value);
    return { key, value };
  });
  const note = label("", 14, { fontWeight: "700", fill: COLORS.teal });
  note.position.set(16, 92);
  note.visible = false;
  const outlook = new Container({ x: 12, y: 100, visible: false }), outlookBack = new Graphics();
  const outlookTitle = label("If nobody does more", 13, { fill: COLORS.muted, fontWeight: "700" }), outlookText = label("", 16, { fontWeight: "800" });
  outlookTitle.position.set(10, 6);
  outlookText.position.set(10, 24);
  frame(outlookBack, 0, 0, WIDTH - 24, 52, 12, { fill: COLORS.inset });
  outlook.addChild(outlookBack, outlookTitle, outlookText);
  const cards = new Container();
  root.addChildAt(back, 0);
  root.addChild(title, note, outlook, cards);
  tooltip.attach(root, () => ({
    title: "Showdown",
    text: "Focus: you may play a Showdown Trick, or pass. Passing hands focus over.\nPriority: once a Trick is played, the other player may respond first. When both pass, the front Trick happens, then the next.\nWhen both pass with no Tricks waiting, the monsters clash.\nThe forecast plays out what waits now. A cross marks a monster that would fall.",
  }));
  let drawn = "", height = 0, front = 0;

  return {
    root,
    /** Its lower edge, 0 while it's hidden. */
    bottom: () => root.visible ? root.y + height : 0,
    /** The edge towards the table of the card that happens next, or null. */
    front: () => root.visible && cards.children.length > 0 ? { x: root.x + (WIDTH + CARD_WIDTH * SCALE) / 2 + 4, y: root.y + front } : null,
    show(showdown: Showdown | null, seat: number, me: string, opponent: string, passedBy = "", forecast: { who: string; power: string; color: number } | null = null) {
      root.visible = showdown !== null;
      if (!showdown) { return; }
      const { chain, focus, priority } = showdown;
      const key = [chain.map((item) => item.id).join(), focus, priority, seat, me, opponent, passedBy, forecast?.who, forecast?.power, forecast?.color].join("/");
      if (key === drawn) { return; }
      drawn = key;
      [focus, priority].forEach((who, i) => {
        const { value } = rows[i];
        value.text = who === seat ? me : opponent;
        value.style.fill = sideColor(who === seat);
        value.scale.set(1);
        value.scale.set(Math.min(1, (WIDTH - 106) / Math.max(1, value.width)));
      });
      note.visible = passedBy !== "";
      if (passedBy) {
        note.text = `${passedBy} passed`;
        note.scale.set(1);
        note.scale.set(Math.min(1, (WIDTH - 32) / Math.max(1, note.width)));
      }
      for (const node of cards.removeChildren()) { node.destroy({ children: true }); }
      const from = passedBy ? 118 : 100;
    outlook.visible = forecast !== null;
    if (forecast) {
      const { who, power } = forecast;
      outlookTitle.text = power ? `If nobody does more (${power})` : "If nobody does more";
      outlookText.text = who;
      outlookText.style.fill = forecast.color;
      for (const text of [outlookTitle, outlookText]) { text.scale.set(1); text.scale.set(Math.min(1, (WIDTH - 44) / Math.max(1, text.width))); }
      outlook.y = from - 4;
    }
    const end = from + (forecast ? 60 : 0), top = end + 2;
      chain.forEach((item, i) => {
        const card = new Container({ scale: SCALE, x: (WIDTH - CARD_WIDTH * SCALE) / 2, y: top + i * STEP });
        const copy = readLook(item.look), face = art.view(item.card, copy);
        face.scale.set(caseFit(copy));
        face.position.set(CARD_WIDTH / 2, CARD_HEIGHT / 2);
        card.addChild(
          new Graphics().roundRect(-8, -8, CARD_WIDTH + 16, CARD_HEIGHT + 16, 30).fill(sideColor(item.seat === seat)),
          face,
        );
        if (item.source !== -1 || (item.gear ?? -1) !== -1) {
          const tag = label("Action", 34, { fontWeight: "900", fill: COLORS.lamp, stroke: { color: COLORS.space, width: 9 } });
          tag.position.set(82, 14);
          card.addChild(tag);
        }
        cards.addChild(card);
      });
      front = top + (chain.length - 1) * STEP + CARD_HEIGHT * SCALE / 2;
      height = chain.length === 0 ? end : top + (chain.length - 1) * STEP + CARD_HEIGHT * SCALE + 16;
      frame(back.clear(), 0, 0, WIDTH, height, 24, { line: COLORS.lamp });
    },
  };
}
