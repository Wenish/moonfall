import { Container3D, Vector3, View3D } from "@pixi/3d";
import { Container, Graphics, RenderTexture, Sprite, Texture, type Application, type Point } from "pixi.js";
import { FURNITURE, GAME_TABLE_SCALE, TILE } from "../shared/furniture.js";
import { FLAP_HINGE, flapParts } from "./furniture/barriers.js";
import { HOME_PROPS, LAMP_LIGHTS, heightOf } from "./homeParts.js";
import { light, SHOWCASE } from "./lights.js";
import { build, buildModel } from "./models.js";
import { audio } from "./sound.js";
import { COLORS, label } from "./theme.js";
import { tile as surface } from "./widgets.js";

const PIXELS = 224;

/** Where a gate's two leaves hang. */
const HINGE = 0.34;

/** A piece of furniture as it stands in a room, what shines on it if it's a lamp, and a gate's leaves. */
export function buildPiece(kind: string): { node: Container3D; model: Container3D; lamp: Container3D | null; swing: ((open: number) => void) | null } {
  const node = new Container3D(), { table, gate, barrier } = FURNITURE[kind];
  // barriers are drawn just as the store draws its walls
  const model = barrier ? build(HOME_PROPS[`home-${kind}`]) : buildModel(table ? "room-table" : `home-${kind}`), lamp = LAMP_LIGHTS[kind] ? build(LAMP_LIGHTS[kind]) : null;
  if (table) { model.scale.set(GAME_TABLE_SCALE, GAME_TABLE_SCALE, GAME_TABLE_SCALE); }
  node.addChild(model);
  if (lamp) { node.addChild(lamp); }
  let swing: ((open: number) => void) | null = null;
  if (gate === true) {
    const leaves = [-1, 1].map((side) => {
      const leaf = buildModel(`home-${kind}-leaf`);
      leaf.position.x = side * HINGE;
      node.addChild(leaf);
      return leaf;
    });
    swing = (open) => { leaves[0].rotation.y = -open * (Math.PI / 2); leaves[1].rotation.y = Math.PI + open * (Math.PI / 2); };
    swing(0);
  } else if (gate === "flap") {
    const parts = flapParts(kind), top = build(parts.top), panel = build(parts.panel);
    top.position.set(-FLAP_HINGE, 0.59, 0);
    // flush with the front of the barrier, so its line of light goes on
    panel.position.set(-FLAP_HINGE, 0, 0.15);
    node.addChild(top, panel);
    swing = (open) => { top.rotation.z = open * (Math.PI * 0.38); panel.rotation.y = -open * (Math.PI / 2); };
    swing(0);
  }
  return { node, model, lamp, swing };
}

/** Pictures of the furniture, taken of the real models the first time each is needed. */
export function createFurniturePictures(app: Application) {
  const taken = new Map<string, Texture>();
  let studio: { view: View3D; holder: Container } | null = null;
  function take(kind: string): Texture {
    if (!studio) {
      const view = new View3D({ autoResize: false, width: PIXELS, height: PIXELS, eventMode: "none", ...SHOWCASE.view });
      light(view.root, SHOWCASE);
      view.camera.fov = 24;
      const holder = new Container();
      holder.addChild(view);
      studio = { view, holder };
    }
    const { view, holder } = studio, { size: [across, deep], flat } = FURNITURE[kind], { node: model } = buildPiece(kind);
    model.rotation.y = flat ? 0 : -0.45;
    view.root.addChild(model);
    const wide = Math.max(across, deep) * TILE, tall = flat ? 0.05 : Math.max(0.75, heightOf(kind)), middle = tall * 0.45, pitch = flat ? 0.95 : 0.5;
    const back = Math.max(wide * 1.16, tall * 1.5) / (2 * Math.tan((12 * Math.PI) / 180)) + deep * TILE * 0.35;
    view.camera.position.set(0, middle + Math.sin(pitch) * back, Math.cos(pitch) * back);
    view.camera.lookAt(new Vector3(0, middle, 0));
    const texture = RenderTexture.create({ width: PIXELS, height: PIXELS, resolution: 1, antialias: true });
    app.renderer.render({ container: holder, target: texture, clearColor: [0, 0, 0, 0] });
    model.destroy({ children: true });
    return texture;
  }
  return (kind: string): Texture => {
    if (!taken.has(kind)) { taken.set(kind, take(kind)); }
    return taken.get(kind);
  };
}
export type FurniturePictures = ReturnType<typeof createFurniturePictures>;

/** The sign for furniture, its middle at 0. */
export const drawSofa = (g: Graphics) => g.roundRect(-10, -9, 20, 12, 4).fill(COLORS.pink).roundRect(-13, -3, 26, 9, 3).fill(COLORS.pink).rect(-10, 6, 3, 3).rect(7, 6, 3, 3).fill(COLORS.text);

/** A coin and what something costs, its middle at 0. */
export function priceTag(price: number, short: boolean): Container {
  const node = new Container(), text = label(String(price), 17, { fontWeight: "900", fill: short ? COLORS.muted : COLORS.lamp }), x = -text.width / 2 - 3;
  text.anchor.set(0.5);
  text.x = 9;
  node.addChild(new Graphics().circle(x, 1, 8).fill(COLORS.lampDeep).circle(x, 0, 7).fill(short ? COLORS.muted : COLORS.lamp).star(x, 0, 5, 4, 2).fill(COLORS.lampDeep), text);
  return node;
}

/** One kind of furniture to pick, with its picture. `note` is what goes below it, or on a `large` one over its lower edge. */
export function createFurnitureTile(pictures: FurniturePictures, kind: string, width: number, height: number, pick: () => void, hold?: (at: Point) => void, large = false) {
  const node = new Container({ eventMode: "static", cursor: "pointer" }), back = new Graphics(), below = new Container({ x: width / 2, y: height - 16 }), size = Math.min(width - 6, height - (large ? 6 : 26));
  const picture = new Sprite({ texture: pictures(kind), anchor: 0.5, width: size, height: size, x: width / 2, y: large ? height / 2 : (height - 22) / 2 + 2 });
  node.addChild(back, picture, below);
  let on: boolean | null = null, hovered = false;
  const draw = () => surface(back.clear(), 0, 0, width, height, 14, on ? COLORS.lamp : null, hovered);
  node.on("pointerdown", (e) => { e.stopPropagation(); hold?.(e.global); });
  node.on("pointerover", () => { hovered = true; draw(); audio.play("hover"); });
  node.on("pointerout", () => { hovered = false; draw(); });
  node.on("pointertap", () => { audio.play("click"); pick(); });
  return {
    node, kind,
    set(picked: boolean) { if (on !== picked) { on = picked; draw(); } },
    note(content: Container) { for (const child of below.removeChildren()) { child.destroy({ children: true }); } below.addChild(content); },
  };
}
export type FurnitureTile = ReturnType<typeof createFurnitureTile>;
/** How many there are, as a note on a tile. */
export function countTag(count: number): Container { const text = label(`×${count}`, 16, { fontWeight: "900", fill: COLORS.teal }); text.anchor.set(0.5); return text; }
