import { View3D } from "@pixi/3d";
import { Container, Graphics, Rectangle, RenderTexture, Sprite, type Application, type Texture } from "pixi.js";
import type { HomeState } from "../rooms/schema/HomeState.js";
import { freshProfile, type OwnProfile } from "../shared/collection.js";
import { FLOORS, KINDS, LAYOUTS, WALLS, buildPrice, type Layout, type Paint, type RoomPart } from "../shared/home.js";
import { drawFloor } from "./floors.js";
import { priceTag } from "./furnitureTiles.js";
import type { HomeFloor } from "./home.js";
import { CAFE, light } from "./lights.js";
import { touchZoom } from "./screen.js";
import { audio } from "./sound.js";
import { COLORS, frame, label } from "./theme.js";
import { buildWall } from "./walls.js";
import { Button, tile as surface } from "./widgets.js";

export interface RebuildActions {
  build(part: RoomPart, kind: string, buy: boolean): void;
  color(part: RoomPart, id: string): void;
  closed(): void;
}

const COLORS_OF: Record<RoomPart, Record<string, Paint>> = { floor: FLOORS, wall: WALLS }, PARTS: RoomPart[] = ["floor", "wall"];
const EDGE = 14, GAP = 8, HEAD = 62, ROW = 44, DOT = 48, /** Seconds until an answer isn't coming anymore. */ PATIENCE = 4;
/** What's seen of a floor on its tile, and pixels of a wall's picture. */
const PATCH: Layout = { name: "", size: "S", map: ["...", "..."] }, SHOT = { width: 288, height: 192 };

/** Pictures of all floors and walls in one color. A wall's are taken of the real one. */
function createSamples(app: Application) {
  let studio: { view: View3D; holder: Container } | null = null;
  function wall(kind: string, color: number): Texture {
    if (!studio) {
      const view = new View3D({ autoResize: false, ...SHOT, eventMode: "none", ...CAFE.view }), holder = new Container();
      light(view.root, { ...CAFE, neon: [{ color: COLORS.lamp, intensity: 14, range: 8, at: { x: 0.6, y: 2.6, z: 0.4 } }] });
      view.camera.fov = 24;
      view.camera.position.set(0.5, 1.75, 5.2);
      view.camera.lookAt({ x: 0.5, y: 1.5, z: -2.7 });
      holder.addChild(view);
      studio = { view, holder };
    }
    const built = buildWall(kind, LAYOUTS.studio, color), texture = RenderTexture.create({ ...SHOT, resolution: 1, antialias: true });
    studio.view.root.addChild(built.node);
    app.renderer.render({ container: studio.holder, target: texture, clearColor: [0.13, 0.08, 0.27, 1] });
    built.destroy();
    return texture;
  }
  return (part: RoomPart, kind: string, color: number) => (part === "wall" ? wall(kind, color) : drawFloor(kind, PATCH, color));
}

/**
 * Another floor or wall for a room of your own, along the lower edge while the room behind shows what's picked. Only you see it
 * until it's built: the server has the last word on that, and on what it costs.
 */
export function createRebuild(app: Application, room: HomeFloor["building"], actions: RebuildActions) {
  const root = new Container({ visible: false }), panel = new Container({ eventMode: "static" }), back = new Graphics(), shelf = new Container({ x: EDGE, y: HEAD });
  for (const type of ["pointerdown", "pointerup", "wheel"] as const) { panel.on(type, (e) => e.stopPropagation()); }
  const name = label("", 20, { fontWeight: "900" }), about = label("", 15, { fill: COLORS.muted }), paint = label("", 16, { fill: COLORS.muted }), dots = new Graphics(), purse = new Container();
  const tabs = PARTS.map((each) => new Button(each === "floor" ? "Floor" : "Wall", 86, 40, "quiet", () => turnTo(each)));
  const leave = new Button("Back", 86, 40, "quiet", () => close()), order = new Button("", 270, ROW + 4, "primary", () => build());
  panel.addChild(back, ...tabs, name, about, leave, purse, shelf, paint, dots, order);
  root.addChild(panel);
  const samples = createSamples(app), pictures = new Map<string, Texture>();
  let part: RoomPart = "floor", picked: Record<RoomPart, string> = { floor: "tiles", wall: "panorama" }, coins = freshProfile().coins, over = -1, shown = "", waiting = 0, width = 900, height = 240, zoom = 1, screen = 720;
  let tiles: { kind: string; node: Container; draw(): void }[] = [];

  const state = () => room.state() as HomeState;
  const now = (of: RoomPart) => (of === "floor" ? state().floorKind : state().wallKind);
  const colorNow = () => (part === "floor" ? state().floor : state().wall);
  const owned = (kind: string) => KINDS[part][kind].cost === 0 || state().built.includes(kind);
  const price = (kind: string) => (owned(kind) ? 0 : buildPrice(part, kind, room.layout().size));

  function turnTo(next: RoomPart) { part = next; arrange(); }
  function pick(kind: string) { picked[part] = kind; room.try({ ...picked }); draw(); }
  function build() {
    const kind = picked[part];
    if (waiting > 0 || kind === now(part) || price(kind) > coins) { return; }
    waiting = PATIENCE;
    actions.build(part, kind, !owned(kind));
    draw();
  }
  function close() {
    if (!root.visible) { return; }
    root.visible = false;
    waiting = 0;
    room.try({});
    room.view(null, 0);
    actions.closed();
  }

  /** A picture is kept while its color is, so only the first look at a color takes a moment. */
  function pictureOf(kind: string): Texture {
    const color = colorNow(), key = `${part}/${kind}/${color}`;
    if (!pictures.has(key)) { pictures.set(key, samples(part, kind, COLORS_OF[part][color].color)); }
    return pictures.get(key);
  }
  function forget() {
    const colors = [`floor/${state().floor}`, `wall/${state().wall}`];
    for (const [key, texture] of pictures) { const [of, , color] = key.split("/"); if (!colors.includes(`${of}/${color}`)) { pictures.delete(key); texture.destroy(true); } }
  }
  /** Puts everything where it goes, with new tiles. */
  function arrange() {
    const narrow = width < 700, across = narrow ? 3 : 6, kinds = Object.keys(KINDS[part]), wide = Math.min(156, (width - EDGE * 2 - GAP * (across - 1)) / across), tall = Math.round((wide - 10) / 1.5) + 34, left = (width - EDGE * 2 - across * wide - (across - 1) * GAP) / 2;
    for (const child of shelf.removeChildren()) { child.destroy({ children: true }); }
    forget();
    tiles = kinds.map((kind, i) => {
      const node = new Container({ eventMode: "static", cursor: "pointer", x: left + (i % across) * (wide + GAP), y: Math.floor(i / across) * (tall + GAP) }), box = new Graphics(), note = new Container({ x: wide / 2, y: tall - 15 });
      node.addChild(box, new Sprite({ texture: pictureOf(kind), x: 5, y: 5, width: wide - 10, height: tall - 34 }), note);
      let hovered = false;
      const redraw = () => {
        surface(box.clear(), 0, 0, wide, tall, 12, picked[part] === kind ? COLORS.lamp : null, hovered);
        for (const child of note.removeChildren()) { child.destroy({ children: true }); }
        if (!owned(kind)) { note.addChild(priceTag(price(kind), price(kind) > coins)); return; }
        const text = label(kind === now(part) ? "In your room" : "Yours", 15, { fontWeight: "800", fill: kind === now(part) ? COLORS.teal : COLORS.muted });
        text.anchor.set(0.5);
        note.addChild(text);
      };
      node.on("pointerover", () => { hovered = true; redraw(); audio.play("hover"); });
      node.on("pointerout", () => { hovered = false; redraw(); });
      node.on("pointertap", () => { audio.play("click"); pick(kind); });
      shelf.addChild(node);
      return { kind, node, draw: redraw };
    });
    const rows = Math.ceil(kinds.length / across), low = HEAD + rows * (tall + GAP) + 6;
    tabs.forEach((tab, i) => tab.position.set(EDGE + i * 92, 12));
    leave.position.set(width - EDGE - 86, 12);
    purse.position.set(width - EDGE - 86 - 48, 32);
    name.position.set(EDGE + 200, narrow ? 21 : 10);
    about.position.set(EDGE + 200, 34);
    about.visible = !narrow;
    dots.position.set(EDGE + 92, low + 4);
    paint.position.set(EDGE + 4, low + 13);
    order.resize(narrow ? width - EDGE * 2 : 270);
    order.position.set(narrow ? EDGE : width - EDGE - 270, narrow ? low + ROW + 10 : low - 2);
    height = low + ROW + 12 + (narrow ? ROW + 14 : 0);
    zoom = Math.min(touchZoom(size.width, size.height, size.scale), (screen * 0.58) / height);
    frame(back.clear(), 0, 0, width, height, 22, { alpha: 0.95 });
    panel.scale.set(zoom);
    panel.position.set((size.width - width * zoom) / 2, screen - (height + 8) * zoom);
    room.view(part, ((height + 12) * zoom) / screen);
    draw();
  }
  function draw() {
    const kind = picked[part], { name: title, about: text } = KINDS[part][kind], cost = price(kind), colors = COLORS_OF[part], ids = Object.keys(colors), color = colorNow();
    name.text = title;
    name.scale.set(1);
    name.scale.set(Math.min(1, (width - EDGE * 2 - 200 - 180) / name.width));
    about.text = text;
    for (const child of purse.removeChildren()) { child.destroy({ children: true }); }
    purse.addChild(priceTag(coins, false));
    tabs.forEach((tab, i) => { tab.alpha = PARTS[i] === part ? 1 : 0.6; tab.set(tab === tabs[0] ? "Floor" : "Wall", true, PARTS[i] === part ? "primary" : "quiet"); });
    for (const each of tiles) { each.draw(); }
    paint.text = colors[ids[over]]?.name ?? colors[color]?.name ?? "";
    dots.clear();
    ids.forEach((id, i) => dots.roundRect(i * DOT, 0, DOT - 8, 34, 10).fill(colors[id].color).stroke({ width: id === color ? 3.5 : 1.5, color: id === color ? COLORS.teal : COLORS.text, alpha: id === color ? 1 : i === over ? 0.8 : 0.3 }));
    if (waiting > 0) { order.set("Building…", false); }
    else if (kind === now(part)) { order.set("In your room", false); }
    else if (cost > coins) { order.set(`${cost - coins} coins short`, false); }
    else { order.set(cost ? `Build it for ${cost} coins` : "Use it", true); }
    shown = key();
  }
  /** What can change while it's open: what's built, in another window too, and coins. */
  const key = () => { const { floor, wall, floorKind, wallKind, built } = state(); return [floor, wall, floorKind, wallKind, built.length, coins].join(); };
  const dotAt = (x: number) => Math.max(0, Math.min(7, Math.floor(x / DOT)));
  Object.assign(dots, { eventMode: "static", cursor: "pointer", hitArea: new Rectangle(0, -6, DOT * 8, 46) });
  dots.on("pointermove", (e) => { const next = e.pointerType === "touch" ? -1 : dotAt(e.getLocalPosition(dots).x); if (next !== over) { over = next; draw(); } });
  dots.on("pointerout", () => { over = -1; draw(); });
  dots.on("pointertap", (e) => { const id = Object.keys(COLORS_OF[part])[dotAt(e.getLocalPosition(dots).x)]; audio.play("click"); if (id !== colorNow()) { actions.color(part, id); } });

  let size = { width: 1280, height: 720, scale: 1 };
  function place() { width = Math.min(1040, (size.width - 16) / touchZoom(size.width, size.height, size.scale)); screen = size.height; if (root.visible) { arrange(); } }
  return {
    root, close, press: build,
    isOpen: () => root.visible,
    /** Units from the bottom that it covers. */
    height: () => (height + 12) * zoom,
    open() {
      if (!state()) { return; }
      picked = { floor: now("floor"), wall: now("wall") };
      part = "floor";
      waiting = 0;
      root.visible = true;
      place();
    },
    /** The server said no. */
    denied() { waiting = 0; if (root.visible) { draw(); } },
    setProfile(next: OwnProfile) { coins = next.coins; },
    layout(w: number, h: number, scale: number) { size = { width: w, height: h, scale }; place(); },
    tick(dt: number) {
      if (!root.visible) { return; }
      if (!state()) { return close(); }
      const [floor, wall] = shown.split(",");
      if (waiting > 0) {
        waiting -= dt;
        if (picked[part] === now(part)) { waiting = 0; audio.play("creatureMove"); draw(); } else if (waiting <= 0) { draw(); }
      }
      if (floor !== state().floor || wall !== state().wall) { arrange(); } else if (key() !== shown) { draw(); }
    },
  };
}
