import { Container, Graphics } from "pixi.js";
import { CARDS, actionPrice, effectText, equipPrice } from "../shared/cards.js";
import { COLORS, frame, label, term, termTags } from "./theme.js";
import { Button } from "./widgets.js";

/** An Action or Equip option to show: of a monster, an attached Gear, or a Dock Gear. */
export interface ActionRow { gearId: number | null; kind: "action" | "equip"; id: string; problem: string | null; }
const WIDTH = 300;

/** What a monster or Gear can do, next to it, each with a button that names its price. */
export function createActionPanel(onUse: (row: ActionRow) => void) {
  const root = new Container({ visible: false, eventMode: "static" });
  // a press in here isn't one on the table
  root.on("pointerdown", (e) => e.stopPropagation());
  let drawn = "", height = 0, rows: ActionRow[] = [], over: ActionRow | null = null;
  return {
    root,
    /** The row under the mouse, or the only one. */
    reading: () => (root.visible ? over ?? (rows.length === 1 ? rows[0] : null) : null),
    show(next: ActionRow[]) {
      const key = JSON.stringify(next);
      if (key === drawn) { return; }
      drawn = key;
      rows = next;
      over = null;
      for (const node of root.removeChildren()) { node.destroy({ children: true }); }
      const back = new Graphics();
      root.addChild(back);
      let y = 14;
      for (const row of rows) {
        const { kind, id, problem } = row;
        const { action, equip, name } = CARDS[id];
        const desc = kind === "equip" ? `<t>${name}:</t> Attach to 1 of your monsters.` : `<t>${name}:</t> ${effectText(action.effect, term)}`;
        const caption = kind === "equip" ? `Equip: ${equipPrice(equip)}` : `Use: ${actionPrice(action)}`;
        const text = label(desc, 17, {
          fontWeight: "600", wordWrap: true, wordWrapWidth: WIDTH - 32, lineHeight: 22,
          tagStyles: { ...termTags(COLORS.lamp), t: { fill: COLORS.lamp, fontWeight: "800" } },
        });
        text.position.set(16, y);
        y += text.height + 8;
        const button = new Button(caption, WIDTH - 32, 46, "quiet", () => onUse(row));
        button.set(caption, problem === null);
        button.position.set(16, y);
        button.on("pointerover", () => { over = row; });
        button.on("pointerout", () => { if (over === row) { over = null; } });
        y += 54;
        root.addChild(text, button);
        if (problem) {
          const why = label(problem, 15, { fill: COLORS.danger, wordWrap: true, wordWrapWidth: WIDTH - 32 });
          why.position.set(16, y);
          y += why.height + 8;
          root.addChild(why);
        }
      }
      height = y + 6;
      frame(back, 0, 0, WIDTH, height, 18, { alpha: 0.97, line: COLORS.lamp });
    },
    /** Beside a point, inside the screen. */
    place(at: { x: number; y: number }, size: { width: number; height: number }) {
      const right = at.x + 50 + WIDTH < size.width - 12;
      root.position.set(right ? at.x + 50 : Math.max(12, at.x - 50 - WIDTH), Math.max(12, Math.min(size.height - height - 12, at.y - height / 2)));
    },
  };
}
