import { Container, Graphics } from "pixi.js";
import type { RunView } from "../shared/night.js";
import { callOf, doing } from "./nightWords.js";
import { COLORS, label } from "./theme.js";

const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const GAP = 10;

/** For two between fights: what each of them does. Whoever it waits for has a light on. */
export function createNightCrew() {
  const root = new Container({ visible: false });
  let lights: Graphics[] = [], drawn = "", time = 0;
  return {
    root,
    /** In the middle of `width`, and `height` high. */
    set(view: RunView, width: number, height: number) {
      root.visible = height > 0;
      const crew = height > 0 ? view.crew.map((_, who) => ({ name: callOf(view, who), ...doing(view, who), own: who === view.seat })) : [], key = JSON.stringify([crew, width, height]);
      if (key === drawn) { return; }
      drawn = key;
      for (const child of root.removeChildren()) { child.destroy({ children: true }); }
      lights = [];
      const w = Math.min(430, (width - 24 - GAP) / 2), h = height - 8, from = (width - w * 2 - GAP) / 2;
      crew.forEach(({ name, text, state, own }, i) => {
        const chip = new Container({ x: from + i * (w + GAP), y: 4 }), lit = state === "busy", color = own ? COLORS.teal : COLORS.lamp;
        const back = new Graphics().roundRect(0, 0, w, h, h / 2).fill({ color: lit ? COLORS.hover : COLORS.panel, alpha: 0.96 }).stroke({ width: lit ? 2.5 : 1.5, color: lit ? color : COLORS.line });
        const light = new Graphics().circle(0, 0, 10).fill({ color, alpha: lit ? 0.25 : 0 }).circle(0, 0, 5.5).fill(lit ? color : state === "away" ? COLORS.danger : COLORS.off);
        light.position.set(h / 2 + 1, h / 2);
        const line = new Container({ x: h / 2 + 18, y: h / 2 }), called = label(name, 17, { fontWeight: "900", fill: lit ? color : COLORS.muted }), words = label(text, 17, { fontWeight: "700", fill: lit ? COLORS.text : state === "away" ? COLORS.danger : COLORS.muted });
        // a long name makes room for what they do
        const room = w - h / 2 - 32;
        called.anchor.set(0, 0.5);
        words.anchor.set(0, 0.5);
        called.scale.set(Math.min(1, (room * 0.42) / called.width));
        words.x = called.width + 6;
        words.scale.set(Math.min(1, (room - words.x) / words.width));
        line.addChild(called, words);
        chip.addChild(back, light, line);
        root.addChild(chip);
        if (lit) { lights.push(light); }
      });
    },
    tick(dt: number) {
      time += dt;
      if (!CALM) { for (const light of lights) { light.alpha = 0.7 + 0.3 * Math.sin(time * 4.5); } }
    },
  };
}
