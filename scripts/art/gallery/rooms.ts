/**
 * The floors and walls of players' rooms, in the light and from the camera of the game, with a guest and some furniture for size.
 * `node scripts/art/gallery/rooms.mjs` opens it and takes the pictures, with the function this puts on the page.
 */
import { Container3D, Material3D, Mesh3D, PlaneGeometry, View3D } from "@pixi/3d";
import { BloomEffect } from "@pixi/3d/extras";
import { Application, type Texture } from "pixi.js";
import { ROUGHNESS, drawFloor } from "../../../src/client/floors.js";
import { buildPiece } from "../../../src/client/furnitureTiles.js";
import { buildShell } from "../../../src/client/home.js";
import { CAFE } from "../../../src/client/lights.js";
import { build, loadModels } from "../../../src/client/models.js";
import { PALETTE } from "../../../src/client/style.js";
import { buildWall } from "../../../src/client/walls.js";
import { FLOORS, FLOOR_KINDS, LAYOUTS, WALLS, WALL_KINDS, middleOf, reachOf } from "../../../src/shared/home.js";

const app = new Application();
await app.init({ resizeTo: window, antialias: true, background: PALETTE.space, resolution: devicePixelRatio, autoDensity: true });
document.getElementById("game").appendChild(app.canvas);
await loadModels();
const view = new View3D({ autoResize: true, shadowQuality: "medium", eventMode: "none", passes: [new BloomEffect({ intensity: 0.7, radius: 0.62 })], ...CAFE.view });
app.stage.addChild(view);
view.camera.fov = 40; view.camera.near = 0.2; view.camera.far = 60;
const root = new Container3D({ parent: view.root });
let last: (() => void) | null = null;

Object.assign(globalThis, {
  lists: { floors: Object.keys(FLOOR_KINDS), walls: Object.keys(WALL_KINDS), floorColors: Object.keys(FLOORS), wallColors: Object.keys(WALLS), layouts: Object.keys(LAYOUTS) },
  /** One room. `from` is "game" for the camera as it follows a guest, "wall" for the whole wall and "top" for the floor. */
  room({ layout: id, floor, wall, floorColor = "plum", wallColor = "night", from = "game" }: Record<string, string>) {
    last?.();
    const layout = LAYOUTS[id], { x, z } = reachOf(layout), shell = buildShell(layout), back = buildWall(wall, layout, WALLS[wallColor].color), picture: Texture = drawFloor(floor, layout, FLOORS[floorColor].color);
    const ground = new Mesh3D({ geometry: new PlaneGeometry({ width: x * 2, height: z * 2, flipV: true }), material: new Material3D({ baseColorTexture: picture, alphaMode: "mask", roughness: ROUGHNESS[floor] ?? 0.42 }), castShadow: false });
    ground.rotation.x = -Math.PI / 2; ground.position.y = 0.002;
    root.addChild(shell, back.node, ground);
    const things = [["sofa", 4, 3, 0], ["moon-tree", 7, 1, 0], ["side-table", 3, 3, 0], ["armchair", 1, 3, 1]].map(([kind, a, b, turn]) => { const { node } = buildPiece(kind as string), at = middleOf(layout, { kind: kind as string, x: a as number, z: b as number, turn: turn as number }); node.position.set(at.x, 0, at.z); node.rotation.y = (turn as number) * Math.PI / 2; return node; });
    const guest = build([["tube", 0x3a78d8, [0, 0.26, 0], [0.34, 0.34, 0.3], undefined, undefined, "cloth"], ["ball", 0xf2c8a4, [0, 0.66, 0], [0.44, 0.44, 0.4], undefined, undefined, "skin"]]);
    guest.position.set(0, 0, -z + 1.6);
    root.addChild(guest, ...(from === "game" ? things : []));
    const aspect = innerWidth / innerHeight, { camera } = view, half = Math.tan((20 * Math.PI) / 180);
    if (from === "game") { const at = Math.max(Math.min(0, 3.6 - z), -z + 1.6); camera.position.set(0, 5.6, at + 6.9); camera.lookAt({ x: 0, y: 0.3, z: at - 0.9 }); }
    if (from === "wall") { const far = (x + 0.3) / (half * aspect); camera.position.set(0, 2.1, far - z); camera.lookAt({ x: 0, y: 1.55, z: -z }); }
    if (from === "top") { const far = Math.max(z / half, x / (half * aspect)) * 1.02; camera.position.set(0, far, 0.01); camera.lookAt({ x: 0, y: 0, z: 0 }); }
    app.render();
    last = () => { back.destroy(); for (const node of [shell, ground, guest, ...things]) { node.destroy({ children: true }); } picture.destroy(true); };
  },
});
app.ticker.stop();
document.documentElement.dataset.ready = "true";
