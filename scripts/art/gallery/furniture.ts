/**
 * Everything the furniture store sells, the lift and the store's counter, in the café's light and seen from its camera's angle.
 * `node scripts/art/gallery/furniture.mjs` opens it and takes the pictures, with the two functions this puts on the page.
 */
import { Container3D, Material3D, Mesh3D, PlaneGeometry, View3D } from "@pixi/3d";
import { BloomEffect } from "@pixi/3d/extras";
import { Application, Assets } from "pixi.js";
import { LAMP_LIGHTS } from "../../../src/client/homeParts.js";
import { CAFE, light } from "../../../src/client/lights.js";
import { build, buildModel, loadModels, type Part } from "../../../src/client/models.js";
import { FURNITURE, GAME_TABLE_SCALE, TILE } from "../../../src/shared/furniture.js";
import { PALETTE } from "../../../src/client/style.js";

const app = new Application();
await app.init({ resizeTo: window, antialias: true, background: PALETTE.space, resolution: devicePixelRatio, autoDensity: true });
document.getElementById("game").appendChild(app.canvas);
await loadModels();
const view = new View3D({ autoResize: true, shadowQuality: "medium", eventMode: "none", passes: [new BloomEffect({ intensity: 0.7, radius: 0.62 })], ...CAFE.view });
app.stage.addChild(view);
light(view.root, CAFE);
view.camera.fov = 40; view.camera.near = 0.2; view.camera.far = 40;
const floor = new Mesh3D({ geometry: new PlaneGeometry({ width: 14.8, height: 9.2 }), material: new Material3D({ baseColorTexture: await Assets.load("assets/cafe-floor.webp"), roughness: 0.8 }), parent: view.root });
floor.rotation.x = -Math.PI / 2; floor.position.z = 0.1;
const stage = new Container3D({ parent: view.root });

/** As large as a guest: a body and a head, 1 tall. Standing if there's no seat. */
const guest = (x: number, y: number, z: number): Container3D => {
  const parts: Part[] = [["tube", 0x3a78d8, [0, 0.26, 0], [0.34, 0.34, 0.3], undefined, undefined, "cloth"], ["ball", 0xf2c8a4, [0, 0.66, 0], [0.44, 0.44, 0.4], undefined, undefined, "skin"]], model = build(parts);
  // a seated guest's lowest point is on the seat
  model.position.set(x, y - (y ? 0.09 : 0), z);
  return model;
};
function put(id: string, x: number, z: number, turn: number, on: boolean, seated: boolean) {
  const piece = new Container3D({ parent: stage }), table = id === "game-table", model = buildModel(table ? "room-table" : `home-${id}`);
  if (table) { model.scale.set(GAME_TABLE_SCALE); }
  piece.addChild(model);
  if (on && LAMP_LIGHTS[id]) { piece.addChild(build(LAMP_LIGHTS[id])); }
  if (seated) { for (const seat of FURNITURE[id]?.seats ?? []) { piece.addChild(guest(seat.x, seat.height, seat.z)); } }
  piece.position.set(x, 0, z); piece.rotation.y = (turn * Math.PI) / 2;
}
function look(x: number, z: number, high: number, far: number) {
  const pitch = (40 * Math.PI) / 180;
  view.camera.position.set(x, high + Math.sin(pitch) * far, z + Math.cos(pitch) * far);
  view.camera.lookAt({ x, y: high, z });
  app.render();
}
/** How high they are, where it's more than a guest's shoulders. */
const TALL: Record<string, number> = { bookshelf: 1.5, cabinet: 1.25, "coffee-bar": 1.2, "floor-lamp": 1.3, "neon-sign": 1.25, aquarium: 1.3, "moon-tree": 1.35, lift: 2, counter: 1.1, fern: 1 };
const clear = () => { for (const child of [...stage.children]) { child.destroy({ children: true }); } };

Object.assign(globalThis, {
  ids: [...Object.keys(FURNITURE), "lift", "counter"],
  /** One piece from close by, turned by so many quarters. `tiles` shows what space it has. */
  one(id: string, turn: number, on: boolean, seated: boolean, tiles: boolean) {
    clear();
    const [w, d] = FURNITURE[id]?.size ?? [id === "lift" ? 1.6 : 3, 1], x = 2.2, z = -0.4, wide = Math.max(w, d) * TILE, tall = TALL[id] ?? 0.8, high = tall * 0.45;
    put(id, x, z, turn, on, seated);
    if (tiles) { const [a, b] = turn % 2 ? [d, w] : [w, d]; for (const s of [-1, 1]) { stage.addChild(...build([["box", 0xffffff, [x + (s * a * TILE) / 2, 0.01, z], [0.01, 0.02, b * TILE], undefined, 0.8], ["box", 0xffffff, [x, 0.01, z + (s * b * TILE) / 2], [a * TILE, 0.02, 0.01], undefined, 0.8]]).children); } }
    look(x, z, high, Math.max(tall * 1.55 + (tall > 1 ? 0.7 : 0.4), wide * 1.2 + 0.5));
  },
  /** All of them on the café's floor, with a guest between them. `far` is the camera's distance. */
  all(on: boolean, seated: boolean, turn: number, x = 0, z = 0.1, far = 11.5) {
    clear();
    const rows = [["bookshelf", "cabinet", "coffee-bar", "lift", "aquarium", "neon-sign", "moon-tree"], ["stool", "chair", "donut", "armchair", "sofa", "bench", "fern", "floor-lamp"], ["side-table", "cafe-table", "long-table", "game-table", "moon-lamp", "mushrooms", "counter"], ["runner", "round-rug", "star-rug", "bed"]];
    rows.forEach((row, i) => {
      const widths = row.map((id) => (FURNITURE[id]?.size[0] ?? (id === "lift" ? 1.6 : 3)) * TILE), gap = Math.min(0.7, (14 - widths.reduce((a, b) => a + b)) / (row.length - 1)), total = widths.reduce((a, b) => a + b) + gap * (row.length - 1);
      let at = -total / 2;
      row.forEach((id, n) => { put(id, at + widths[n] / 2, [-3.2, -1.3, 0.7, 3][i], turn, on, seated); at += widths[n] + gap; });
    });
    stage.addChild(guest(2.9, 0, 3.3), guest(-5.6, 0, 3));
    look(x, z, 0.3, far);
  },
});
app.ticker.stop();
document.documentElement.dataset.ready = "true";
