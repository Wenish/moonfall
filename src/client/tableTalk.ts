import { Container, Graphics } from "pixi.js";
import { TABLE_TALK, type TableTalk } from "../shared/emotes.js";
import { COLORS, frame, label, sideColor } from "./theme.js";
import { Button, panel, type Tooltip } from "./widgets.js";

const HIDDEN = "moonhold-talk-hidden";
const LINES = Object.keys(TABLE_TALK) as TableTalk[];
const WIDTH = 330, HEIGHT = 226;

/** Friendly lines at the table, and the bubbles that say them under the score. */
export function createTableTalk(tooltip: Tooltip, send: (line: TableTalk) => void) {
  let hidden = false;
  try { hidden = localStorage.getItem(HIDDEN) === "1"; } catch { /* blocked */ }
  const button = new Button("", 44, 44, "quiet", () => { menu.visible = !menu.visible; tooltip.hide(); });
  button.addChild(new Graphics({ x: 22, y: 21 }).roundRect(-12, -9, 24, 16, 6).fill(COLORS.text).poly([-6, 5, -7, 13, 1, 6]).fill(COLORS.text)
    .circle(-6, -1, 1.8).circle(0, -1, 1.8).circle(6, -1, 1.8).fill(COLORS.panel));
  tooltip.attach(button, () => (menu.visible ? null : { title: "Say something", text: "A friendly line to the table. The keys 1 to 6 do the same." }));
  const menu = new Container({ visible: false, eventMode: "static" });
  menu.on("pointerdown", (e) => e.stopPropagation());
  const say = (line: TableTalk) => { menu.visible = false; send(line); };
  const toggle = new Button("", WIDTH - 24, 40, "quiet", () => {
    hidden = !hidden;
    try { localStorage.setItem(HIDDEN, hidden ? "1" : "0"); } catch { /* blocked */ }
    showToggle();
  });
  const showToggle = () => toggle.set(hidden ? "Show what others say" : "Hide what others say");
  showToggle();
  toggle.position.set(12, HEIGHT - 52);
  menu.addChild(panel(WIDTH, HEIGHT), toggle, ...LINES.map((line, i) => {
    const one = new Button(TABLE_TALK[line], 149, 44, "quiet", () => say(line));
    one.position.set(12 + (i % 2) * 157, 12 + Math.floor(i / 2) * 52);
    return one;
  }));
  const bubbles = new Container({ eventMode: "none" });
  const shown = [0, 1, 2].map(() => {
    const node = new Container({ visible: false }), back = new Graphics();
    const text = label("", 17, { fontWeight: "800", wordWrap: true, wordWrapWidth: 230, align: "center" });
    text.anchor.set(0.5, 0);
    text.y = 8;
    node.addChild(back, text);
    bubbles.addChild(node);
    return { node, back, text, left: 0 };
  });

  let hanging = 0;
  function arrange() {
    shown[0].node.position.set(120, hanging);
    shown[1].node.position.set(420, hanging);
    shown[2].node.position.set(120, hanging + (shown[0].node.visible ? shown[0].text.height + 26 : 0));
  }

  return {
    button, menu, bubbles,
    press(number: number) { const line = LINES[number - 1]; if (line && button.visible) { say(line); } },
    close() { const was = menu.visible; menu.visible = false; return was; },
    clear() { menu.visible = false; for (const bubble of shown) { bubble.node.visible = false; } },
    /** `place`: 0 under your name, 1 under theirs, 2 for your partner. */
    hear(place: 0 | 1 | 2, text: string, own: boolean, name = "") {
      if (hidden && !own) { return; }
      const bubble = shown[place];
      bubble.text.text = name ? `${name}: ${text}` : text;
      const w = bubble.text.width + 24, h = bubble.text.height + 16;
      frame(bubble.back.clear(), -w / 2, 0, w, h, 14, { alpha: 0.97, line: sideColor(place !== 1) });
      bubble.back.poly([-7, 1, 0, -7, 7, 1]).fill(sideColor(place !== 1));
      bubble.left = 3.4;
      bubble.node.visible = true;
    },
    /** All in the units of the score board. */
    hang(below: number) {
      hanging = below;
      arrange();
    },
    layout(w: number, zoom: number) {
      const wide = WIDTH * zoom;
      menu.scale.set(zoom);
      menu.position.set(Math.max(8, Math.min(w - wide - 8, button.x + 44 - wide)), button.y + 52);
    },
    show(on: boolean) { button.visible = on; if (!on) { menu.visible = false; } },
    tick(dt: number) {
      arrange();
      for (const bubble of shown) {
        if (!bubble.node.visible) { continue; }
        bubble.left -= dt;
        bubble.node.alpha = Math.max(0, Math.min(1, bubble.left * 3));
        if (bubble.left <= 0) { bubble.node.visible = false; }
      }
    },
  };
}
