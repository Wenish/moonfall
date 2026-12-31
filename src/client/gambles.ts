import { Container, Graphics } from "pixi.js";
import { readLook } from "../shared/grading.js";
import { CARD_HEIGHT, CARD_WIDTH, type CardArt } from "./cardArt.js";
import { COLORS, label } from "./theme.js";
import { caseFit } from "./wear.js";

const SCALE = 0.44;
const WIDTH = CARD_WIDTH * SCALE, HEIGHT = CARD_HEIGHT * SCALE;
const GAP = 14;
/** The most at once: Dead Man's Hand turns over five. */
const MOST = 5;
/** Seconds a card stays, how long it takes to turn over, and how long after the one before it that begins. */
const LIFE = 2.8, TURN = 0.3, BEAT = 0.4;

export interface Turned { card: string; look?: string; won: boolean; kept: boolean; }
interface Entry { root: Container; back: Graphics; front: Container; word: Container; wait: number; life: number; }

/** The cards that Gambles turn over, side by side above the table for everyone to see, one after the other, each with how it ended. */
export function createGambles(art: CardArt) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = new Container({ eventMode: "none" }), row = new Container();
  const title = label("", 22, { fontWeight: "900", stroke: { color: COLORS.space, width: 7 } });
  title.anchor.set(0.5, 1);
  root.addChild(row, title);
  let entries: Entry[] = [];
  const drop = (entry: Entry) => {
    entries = entries.filter((e) => e !== entry);
    entry.root.destroy({ children: true });
  };

  return {
    root,
    /** `who` is said above the cards. */
    show({ card, look, won, kept }: Turned, who: string, color: number) {
      const color2 = won ? COLORS.lamp : COLORS.muted, copy = readLook(look), face = art.view(card, copy);
      const node = new Container(), front = new Container({ visible: false }), rim = new Graphics();
      face.scale.set(SCALE * caseFit(copy));
      rim.roundRect(-WIDTH / 2 - 5, -HEIGHT / 2 - 5, WIDTH + 10, HEIGHT + 10, 16).fill(color2);
      front.addChild(rim, face);
      const back = new Graphics().roundRect(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT, 13).fill(COLORS.panel).stroke({ width: 3, color: COLORS.line });
      const word = label(kept ? "Won, kept" : won ? "Won" : "Lost", 20, { fontWeight: "900", fill: color2, stroke: { color: COLORS.space, width: 6 } });
      word.anchor.set(0.5, 0);
      word.y = HEIGHT / 2 + 9;
      word.visible = false;
      node.addChild(back, front, word);
      row.addChild(node);
      const wait = entries.length ? Math.max(0, entries.at(-1).wait + BEAT) : 0;
      entries.push({ root: node, back, front, word, wait, life: LIFE });
      if (entries.length > MOST) { drop(entries[0]); }
      title.text = who;
      title.style.fill = color;
    },
    clear() { for (const entry of entries) { drop(entry); } },
    tick(dt: number, { width, height }: { width: number; height: number }) {
      for (const entry of entries) {
        entry.wait -= dt;
        if (entry.wait <= 0) { entry.life -= dt; }
        // they leave together, so a row can be read as one
        if (entry.life <= 0 && entries.every(({ life }) => life <= 0.3)) { drop(entry); }
      }
      root.visible = entries.length > 0;
      if (!root.visible) { return; }
      const whole = entries.length * (WIDTH + GAP) - GAP;
      root.scale.set(Math.min(1, (width - 32) / whole));
      root.position.set(width / 2, Math.max(150, height * 0.3));
      entries.forEach((entry, i) => {
        const turned = entry.wait > 0 ? 0 : calm ? 1 : Math.min(1, (LIFE - entry.life) / TURN);
        entry.root.x = -whole / 2 + WIDTH / 2 + i * (WIDTH + GAP);
        entry.back.visible = turned < 0.5;
        entry.front.visible = turned >= 0.5;
        entry.back.scale.x = entry.front.scale.x = Math.max(0.02, Math.abs(1 - turned * 2));
        entry.word.visible = turned === 1;
      });
      const last = Math.max(...entries.map(({ life }) => life));
      root.alpha = Math.min(1, Math.max(0, last) * 4);
      title.position.set(0, -HEIGHT / 2 - 12);
    },
  };
}
