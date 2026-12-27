import { Container, Graphics, Rectangle } from "pixi.js";
import { shapeOf, touchZoom, type Shape } from "./screen.js";
import { COLORS, frame, label } from "./theme.js";
import { Button } from "./widgets.js";

/** A panel over the floor with a title and a button to close it, like the lift's and the furniture store's. `closed` is called when its button or the dark around it is pressed. */
export function createSheet(closed: () => void) {
  const root = new Container({ visible: false, eventMode: "static" }), dim = new Graphics(), box = new Container({ eventMode: "static" }), back = new Graphics();
  for (const type of ["pointerdown", "pointerup", "wheel"] as const) { root.on(type, (e) => e.stopPropagation()); }
  dim.eventMode = "static";
  dim.on("pointertap", () => close());
  const title = label("", 24, { fontWeight: "900" });
  title.anchor.set(0, 0.5);
  title.position.set(26, 34);
  const shut = new Button("Close", 90, 36, "quiet", () => close());
  shut.hitArea = new Rectangle(-12, -14, 114, 62);
  box.addChild(back, title, shut);
  root.addChild(dim, box);
  let size = { width: 1280, height: 720, scale: 1 }, width = 400, height = 300;
  function close() { if (!root.visible) { return; } root.visible = false; closed(); }
  function place() {
    dim.clear().rect(0, 0, size.width, size.height).fill({ color: COLORS.space, alpha: 0.6 });
    const zoom = Math.min(touchZoom(size.width, size.height, size.scale), (size.width - 16) / width, (size.height - 16) / height);
    box.scale.set(zoom);
    box.position.set((size.width - width * zoom) / 2, (size.height - height * zoom) / 2);
  }
  return {
    root, box, close,
    isOpen: () => root.visible,
    open() { root.visible = true; place(); },
    title(text: string) {
      title.text = text;
      title.scale.set(1);
      title.scale.set(Math.min(1, (width - 150) / title.width));
    },
    /** How large it is, in its own units. It's drawn smaller where that doesn't fit. */
    resize(w: number, h: number) {
      width = w;
      height = h;
      frame(back.clear(), 0, 0, w, h, 24, { alpha: 0.98 });
      shut.position.set(w - 108, 16);
      place();
    },
    layout(w: number, h: number, scale: number) { size = { width: w, height: h, scale }; place(); },
    shape: (): Shape => shapeOf(size.width, size.height, size.scale),
    /** Puts a page element over a rectangle of the box, in CSS pixels. */
    cover(field: { place(x: number, y: number, width: number, height: number): void }, x: number, y: number, w: number, h: number) {
      const a = box.toGlobal({ x, y }), b = box.toGlobal({ x: x + w, y: y + h });
      field.place(a.x, a.y, b.x - a.x, b.y - a.y);
    },
  };
}
