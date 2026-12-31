import { Container, Graphics } from "pixi.js";
import { effectText } from "../shared/cards.js";
import { ENGRAVINGS, engravingText } from "../shared/engravings.js";
import { CARD_HEIGHT, CARD_WIDTH } from "./cardArt.js";
import { PALETTE, mixColor as mix } from "./style.js";
import { COLORS, term } from "./theme.js";

/*
 * What's engraved on a card in The Long Night, as a small round sign. Unlike charms they're one color, cut into the card: light for what's
 * free, pink for what's paid in Light. Around (0, 0), about 20 wide.
 */
const SIGNS: Record<string, (g: Graphics, color: number, shade: number) => void> = {
  polished: (g, c) => { g.star(0, 0, 4, 11, 3.8).fill(c); },
  keen: (g, c, d) => { g.poly([-9, 9, 5, -10, 9, -10, 9, -6, -5, 9]).fill(d).poly([-9, 9, 5, -10, 9, -10]).fill(c); g.poly([-9, 3, -3, 9, -5, 11, -11, 5]).fill(c); },
  sturdy: (g, c, d) => { g.poly([0, -11, 9, -7, 8, 3, 0, 11, -8, 3, -9, -7]).fill(d).poly([0, -11, 0, 11, -8, 3, -9, -7]).fill(c); },
  loyal: (g, c) => { g.moveTo(8, -1).arc(0, 0, 8, -0.1, 4.1).stroke({ width: 3.4, color: c, cap: "round" }); g.poly([-9, -11, 1, -8.5, -6, -1]).fill(c); },
  hungry: (g, c, d) => { g.poly([-11, -9, 11, -9, 9, -4, 7, 4, 4, -3, 0, 2, -4, -3, -7, 4, -9, -4]).fill(c); g.poly([-8, 10, 8, 10, 5, 5, 2, 8, 0, 5, -2, 8, -5, 5]).fill(d); },
  bright: (g, c) => { g.circle(0, 0, 4.6).fill(c); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); g.moveTo(x * 7.4, y * 7.4).lineTo(x * 10.8, y * 10.8); } g.stroke({ width: 2.6, color: c, cap: "round" }); },
  echoing: (g, c, d) => { g.circle(-7, 0, 3.2).fill(c); for (const [r, color] of [[8, c], [14, d]]) { g.moveTo(-7 + r * Math.cos(-0.8), r * Math.sin(-0.8)).arc(-7, 0, r, -0.8, 0.8).stroke({ width: 3, color, cap: "round" }); } },
  borrowed: (g, c) => { g.poly([3, -12, -8, 2, -1, 2, -3, 12, 8, -3, 1, -3]).fill(c); },
};
export const hasEngravingSign = (id: string) => id in SIGNS;

/** One of them on its dark disc, `size` wide and around its middle. */
export function engravingSign(id: string, size: number): Container {
  const root = new Container({ scale: size / 36 }), color = ENGRAVINGS[id].costly ? COLORS.pink : COLORS.lampLight, sign = new Graphics();
  root.addChild(new Graphics().circle(0, 0, 17).fill(mix(color, PALETTE.void, 0.86)).stroke({ width: 1.6, color }), sign);
  SIGNS[id](sign, color, mix(color, PALETTE.void, 0.4));
  return root;
}
/** The same at the lower corner of a card, around the card's middle. `scale` is the card's. */
export function engravingMark(id: string, scale: number): Container {
  const sign = engravingSign(id, 58 * scale);
  sign.position.set((CARD_WIDTH / 2 - 34) * scale, (CARD_HEIGHT / 2 - 34) * scale);
  return sign;
}
/** The same as `engravingWords` without anything marked, for the note of a monster. */
export const plainWords = (id: string, card: string) => `${ENGRAVINGS[id].name}: ${effectText(engravingText(id, card))}`;
/** What it does for this card, with its name before it. */
export const engravingWords = (id: string, card: string) => `${term(`${ENGRAVINGS[id].name}:`)} ${effectText(engravingText(id, card), term)}`;
