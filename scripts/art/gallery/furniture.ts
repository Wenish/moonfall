/**
 * Everything the furniture store sells, the lift and the store's counter, in the café's light and seen from its camera's angle.
 * `node scripts/art/gallery/furniture.mjs` opens it and takes the pictures, with the two functions this puts on the page.
 */
import { Container3D, Material3D, Mesh3D, PlaneGeometry, View3D } from "@pixi/3d";
import { BloomEffect } from "@pixi/3d/extras";
import { Application, Assets } from "pixi.js";
import { LAMP_LIGHTS, heightOf } from "../../../src/client/homeParts.js";
import { CAFE, light } from "../../../src/client/lights.js";
import { build, buildModel, loadModels, type Part } from "../../../src/client/models.js";
import { buildPiece } from "../../../src/client/furnitureTiles.js";
import { FURNITURE, GAME_TABLE_SCALE, SETS, TILE, dividersOf, kindsOf as ofSet } from "../../../src/shared/furniture.js";
import { PALETTE } from "../../../src/client/style.js";

const app = new Application();
await app.init({ resizeTo: window, antialias: true, background: PALETTE.space, resolution: devicePixelRatio, autoDensity: true });
document.getElementById("game").appendChild(app.canvas);
await loadModels(new URLSearchParams(location.search).get("models") ?? undefined);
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
const kindsOf = (id: string) => (id === "dividers" ? SETS.flatMap((set) => dividersOf(set.id)) : ofSet(id));
function put(id: string, x: number, z: number, turn: number, on: boolean, seated: boolean) {
  const piece = new Container3D({ parent: stage }), table = id === "game-table";
  if (FURNITURE[id]?.gate === true || FURNITURE[id]?.gate === "flap") { const { node, swing } = buildPiece(id); swing(on ? 1 : 0); piece.addChild(node); piece.position.set(x, 0, z); piece.rotation.y = (turn * Math.PI) / 2; return; }
  const model = FURNITURE[id]?.barrier ? buildPiece(id).node : buildModel(table ? "room-table" : `home-${id}`);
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
const TALL: Record<string, number> = { lift: 2, counter: 1.1 };
const clear = () => { for (const child of [...stage.children]) { child.destroy({ children: true }); } };

Object.assign(globalThis, {
  ids: [...Object.keys(FURNITURE), "lift", "counter"],
  kindsOf,
  /** One set together, in rows. */
  set(id: string, on: boolean) {
    clear();
    if (id === "dividers") {
      // each set's divider, closed gate and open gate in a row
      SETS.forEach((set, i) => {
        const [divider, gate] = dividersOf(set.id), x = (i % 4 - 1.5) * 3.5, z = i < 4 ? -1.6 : 1.6;
        put(divider, x - TILE, z, 0, false, false); put(gate, x, z, 0, false, false); put(gate, x + TILE, z, 0, true, false);
      });
      return look(0, 0, 0.4, 12.5);
    }
    const rows: string[][] = [[]];
    let used = 0;
    for (const kind of kindsOf(id).sort((a, b) => heightOf(b) - heightOf(a))) {
      const w = FURNITURE[kind].size[0] * TILE + 0.3;
      if (used + w > 14) { rows.push([]); used = 0; }
      rows.at(-1).push(kind); used += w;
    }
    rows.forEach((row, i) => {
      const widths = row.map((kind) => FURNITURE[kind].size[0] * TILE), total = widths.reduce((a, b) => a + b) + 0.3 * (row.length - 1);
      let at = -total / 2;
      row.forEach((kind, n) => { put(kind, at + widths[n] / 2, (i - (rows.length - 1) / 2) * 2.3, 0, on, false); at += widths[n] + 0.3; });
    });
    look(0, 0, 0.3, 13);
  },
  /** One piece from close by, turned by so many quarters. `tiles` shows what space it has. */
  one(id: string, turn: number, on: boolean, seated: boolean, tiles: boolean) {
    clear();
    const [w, d] = FURNITURE[id]?.size ?? [id === "lift" ? 1.6 : 3, 1], x = 2.2, z = -0.4, wide = Math.max(w, d) * TILE, tall = TALL[id] ?? Math.max(0.8, heightOf(id)), high = tall * 0.45;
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
