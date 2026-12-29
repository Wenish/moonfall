/**
 * The review room for guests and what they wear. `node scripts/art/gallery/avatars.mjs` opens it and says what to draw: a sheet of
 * pictures, each of one look in one pose, light and view, drawn by the same code as in the game.
 */
import { Container3D, Material3D, Mesh3D, PlaneGeometry, View3D } from "@pixi/3d";
import { BloomEffect } from "@pixi/3d/extras";
import { Application, Assets, Container, RenderTexture, Sprite, type Texture } from "pixi.js";
import { applyPose, createPose, poseAt, type Moment } from "../../../src/client/avatarMotion.js";
import { createAvatar, restOf, type Avatar } from "../../../src/client/avatars.js";
import { CAFE, light, NEUTRAL, SHOWCASE, type LightPreset } from "../../../src/client/lights.js";
import { buildModel, loadModels } from "../../../src/client/models.js";
import { PALETTE } from "../../../src/client/style.js";
import { label, loadFont } from "../../../src/client/theme.js";
import { cleanLook, readLook, type Look } from "../../../src/shared/look.js";

export interface Shot {
  look: Look | string;
  /** Degrees the guest is turned, 0 looks at you. */
  turn?: number;
  /** Degrees the camera looks down. */
  down?: number;
  /** What's in the picture. `game` is as large as in the café. */
  frame?: "all" | "head" | "body" | "feet" | "game" | "wide";
  light?: "neutral" | "showcase" | "cafe" | "pink" | "cyan" | "dark";
  pose?: Partial<Moment>;
  /** On a stool of the café. */
  stool?: boolean;
  text?: string;
}
const app = new Application();
await app.init({ width: 800, height: 600, antialias: true, background: 0x15101f, resolution: 1 });
document.getElementById("game").appendChild(app.canvas);
await Promise.all([loadModels(), loadFont()]);
const floorPicture: Texture = await Assets.load("assets/cafe-floor.webp");

/** One room for each light. */
const rooms = new Map<string, { view: View3D; holder: Container; stand: Container3D }>();
function room(kind: Shot["light"], size: [number, number]) {
  const cafe = kind !== "neutral" && kind !== "showcase", key = `${cafe ? "cafe" : kind}/${size}`;
  if (!rooms.has(key)) {
    const preset: LightPreset = cafe ? CAFE : kind === "neutral" ? { ...NEUTRAL, sun: { color: 0xffffff, intensity: 0.7, pitch: -0.9, yaw: -0.5, across: 4 } } : SHOWCASE;
    const view = new View3D({ autoResize: false, width: size[0], height: size[1], shadowQuality: "medium", eventMode: "none", ...(cafe && { passes: [new BloomEffect({ intensity: 0.7, radius: 0.62 })] }), ...preset.view });
    light(view.root, preset);
    if (cafe) {
      const floor = new Mesh3D({ geometry: new PlaneGeometry({ width: 14.8, height: 9.2 }), material: new Material3D({ baseColorTexture: floorPicture, roughness: 0.8 }), parent: view.root });
      floor.rotation.x = -Math.PI / 2; floor.position.z = 0.1;
    } else {
      const floor = new Mesh3D({ geometry: new PlaneGeometry({ width: 30, height: 30 }), material: new Material3D({ baseColor: kind === "neutral" ? 0xa9a6b2 : 0x211b35, roughness: 0.95 }), parent: view.root });
      floor.rotation.x = -Math.PI / 2;
    }
    const holder = new Container(); holder.addChild(view);
    rooms.set(key, { view, holder, stand: new Container3D({ parent: view.root }) });
  }
  return rooms.get(key);
}
const SPOTS = { cafe: [0.9, 0.9], pink: [-5.2, 1.6], cyan: [5.4, 2.2], dark: [2.6, 4.1] } as Record<string, number[]>;
const FRAMES = { all: [0.5, 1.28], head: [0.74, 0.66], body: [0.42, 0.62], feet: [0.13, 0.42], game: [0.5, 5.6], wide: [0.52, 1.75] };

const avatars = new Map<string, Avatar>();
const pose = createPose(), warm = new Set<Shot["light"]>();
function draw(shot: Shot, avatar: Avatar, size: [number, number]): RenderTexture {
  const { view, holder, stand } = room(shot.light, size), [x, z] = SPOTS[shot.light] ?? [0, 0];
  const sit = shot.pose?.sit ?? 0, high = sit ? 0.3 : 0;
  poseAt({ time: 1.1, seed: 0.35, gait: 0, stride: 0, sit: 0, ...shot.pose }, pose);
  applyPose(pose, avatar.skeleton, restOf(avatar.feminine));
  avatar.animate(shot.pose?.time ?? 0.8, shot.pose?.gait ?? 0);
  const stool = shot.stool || sit ? buildModel("room-table") : null;
  stand.addChild(avatar.node);
  if (stool) { stool.position.set(0.78, 0, 0); stand.addChild(stool); stool.position.set(x + 0.78, 0, z); }
  avatar.node.position.set(x, high, z);
  avatar.node.rotation.y = ((shot.turn ?? 0) * Math.PI) / 180;
  const [middle, tall] = FRAMES[shot.frame ?? "all"], pitch = ((shot.down ?? 8) * Math.PI) / 180, fov = 24, far = tall / 2 / Math.tan((fov * Math.PI) / 360), y = middle + high;
  view.camera.fov = fov; view.camera.near = 0.1; view.camera.far = 40;
  view.camera.position.set(x, y + Math.sin(pitch) * far, z + Math.cos(pitch) * far);
  view.camera.lookAt({ x, y, z });
  const texture = RenderTexture.create({ width: size[0], height: size[1], resolution: 1, antialias: true });
  app.renderer.render({ container: holder, target: texture, clearColor: [0.066, 0.05, 0.11, 1] });
  stand.removeChild(avatar.node);
  stool?.destroy({ children: true });
  return texture;
}
Object.assign(globalThis, {
  /** Draws a sheet with so many pictures in a row, each `size` large. */
  async sheet(shots: Shot[], across: number, size: [number, number]) {
    app.stage.removeChildren().forEach((child) => child.destroy({ children: true }));
    const down = Math.ceil(shots.length / across);
    app.renderer.resize(across * size[0], down * size[1]);
    const looks = shots.map(({ look }) => (typeof look === "string" ? readLook(look) : cleanLook(look)));
    const people = looks.map((look) => { const key = JSON.stringify(look); if (!avatars.has(key)) { avatars.set(key, createAvatar(look)); } return avatars.get(key); });
    await Promise.all(people.map((a) => a.ready));
    // a light's shaders are made ready the first time it's used, and nothing is drawn until then
    const lights = [...new Set(shots.map((shot) => shot.light))].filter((kind) => !warm.has(kind));
    for (let i = 0; i < 6 && lights.length; i++) {
      for (const kind of lights) { warm.add(kind); draw({ look: shots[0].look, light: kind, pose: { sit: 1 } }, people[0], size).destroy(true); }
      await new Promise((done) => setTimeout(done, 120));
    }
    shots.forEach((shot, i) => {
      // the first of a light twice: what the renderer sorts out while drawing is there the second time
      if (shots.findIndex((each) => each.light === shot.light) === i) { draw(shot, people[i], size).destroy(true); }
      const texture = draw(shot, people[i], size);
      const picture = new Sprite({ texture, x: (i % across) * size[0], y: Math.floor(i / across) * size[1] });
      app.stage.addChild(picture);
      if (shot.text) { const note = label(shot.text, Math.max(11, size[0] / 19), { stroke: { color: PALETTE.void, width: 4 } }); note.position.set(picture.x + 6, picture.y + 3); app.stage.addChild(note); }
    });
    app.render();
    return [across * size[0], down * size[1]];
  },
});
app.ticker.stop();
document.documentElement.dataset.ready = "true";
