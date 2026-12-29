import { Vector3, View3D } from "@pixi/3d";
import { Container, Graphics, RenderTexture, Sprite, Texture, type Application } from "pixi.js";
import { readLook } from "../shared/look.js";
import { applyPose, createPose, poseAt } from "./avatarMotion.js";
import { createAvatar, restOf, type Avatar } from "./avatars.js";
import { light, WARDROBE_LIGHT } from "./lights.js";
import { COLORS, drawMoon } from "./theme.js";

const PX = 128, MAX = 80, FOV = 24;

/** Bust portraits of guests, by packed look. One is drawn per frame, so nothing hitches. */
export function createPortraits(app: Application) {
  const cache = new Map<string, RenderTexture>();
  const pending = new Map<string, { avatar: Avatar; loaded: boolean }>();
  const waiting = new Set<() => void>();
  const pose = createPose();
  let studio: { view: View3D; holder: Container; eye: Vector3 } | null = null;
  const evicted = (texture: RenderTexture) => { for (const used of views) { if (used.sprite.texture === texture) { used.sprite.texture = Texture.EMPTY; } } };
  const views = new Set<Portrait>();

  function ensure() {
    if (studio) { return studio; }
    const view = new View3D({ autoResize: false, width: PX, height: PX, eventMode: "none", ...WARDROBE_LIGHT.view });
    const holder = new Container();
    light(view.root, WARDROBE_LIGHT);
    view.camera.fov = FOV;
    holder.addChild(view);
    return studio = { view, holder, eye: new Vector3() };
  }

  function get(packed: string): Texture | null {
    if (!packed) { return null; }
    const hit = cache.get(packed);
    if (hit) { cache.delete(packed); cache.set(packed, hit); return hit; }
    if (!pending.has(packed)) {
      const avatar = createAvatar(readLook(packed)), entry = { avatar, loaded: false };
      avatar.ready.then(() => { entry.loaded = true; }, () => { pending.delete(packed); avatar.destroy(); });
      pending.set(packed, entry);
    }
    return null;
  }

  /** A round portrait whose middle is its origin. It fills in by itself once drawn. */
  function view(packed: string, r: number, ring: number = COLORS.line): Portrait {
    const node = new Container();
    const back = new Graphics().circle(0, 0, r).fill(COLORS.inset);
    drawMoon(back, 0, 0, r * 0.42, COLORS.line);
    const mask = new Graphics().circle(0, 0, r - 1).fill(0xffffff);
    const sprite = new Sprite({ anchor: 0.5, texture: Texture.EMPTY, visible: false });
    sprite.mask = mask;
    const rim = new Graphics().circle(0, 0, r).stroke({ width: 2, color: ring });
    node.addChild(back, mask, sprite, rim);
    const one: Portrait = { node, sprite, fill() {
      const texture = views.has(one) ? get(packed) : null;
      if (!texture) { return false; }
      sprite.texture = texture;
      sprite.width = sprite.height = r * 2;
      sprite.visible = true;
      back.visible = false;
      return true;
    } };
    views.add(one);
    if (!one.fill()) { waiting.add(function check() { if (!views.has(one) || one.fill()) { waiting.delete(check); } }); }
    node.on("destroyed", () => { views.delete(one); });
    return one;
  }

  return {
    view: (packed: string, r: number, ring?: number) => view(packed, r, ring).node,
    tick() {
      for (const [packed, entry] of pending) {
        if (!entry.loaded) { continue; }
        pending.delete(packed);
        const { avatar } = entry, { view: studioView, holder, eye } = ensure();
        const tall = Math.max(0.72, (avatar.tall - 0.34) * 1.06), y = 0.36 + tall / 2;
        const back = tall / (2 * Math.tan((FOV * Math.PI) / 360)), pitch = 0.12;
        studioView.camera.position.set(0, y + Math.sin(pitch) * back, Math.cos(pitch) * back);
        studioView.camera.lookAt(eye.set(0, y, 0));
        studioView.root.addChild(avatar.node);
        avatar.node.rotation.y = -0.26;
        applyPose(poseAt({ time: 0.4, seed: 0, gait: 0, stride: 0, sit: 0, calm: true }, pose), avatar.skeleton, restOf(avatar.feminine));
        avatar.animate(0.8);
        const texture = RenderTexture.create({ width: PX, height: PX, resolution: 1, antialias: true });
        app.renderer.render({ container: holder, target: texture, clearColor: [0, 0, 0, 0] });
        avatar.destroy();
        if (cache.size >= MAX) {
          const shown = new Set([...views].map(({ sprite }) => sprite.texture));
          const old = [...cache].find(([, one]) => !shown.has(one)) ?? cache.entries().next().value!;
          evicted(old[1]);
          old[1].destroy(true);
          cache.delete(old[0]);
        }
        cache.set(packed, texture);
        for (const check of [...waiting]) { check(); }
        return;
      }
    },
  };
}
interface Portrait { node: Container; sprite: Sprite; fill(): boolean; }
export type Portraits = ReturnType<typeof createPortraits>;
