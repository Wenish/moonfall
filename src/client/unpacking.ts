import { Container3D, Mesh3D, PlaneGeometry, PointLight, Vector3, View3D } from "@pixi/3d";
import { Container, Graphics, Rectangle, RenderTexture, Sprite, type Application } from "pixi.js";
import { FURNITURE, MAX_OF_A_KIND, wrapOf, type Wrap } from "../shared/furniture.js";
import { halo } from "./artDirection.js";
import { through, type Dot } from "./cut.js";
import { buildPiece } from "./furnitureTiles.js";
import { SHOWCASE, light } from "./lights.js";
import { build } from "./models.js";
import { SCHEDULES, WRAP_LOOKS, createParcel, parcelSize, type Parcel, type Size } from "./parcels.js";
import { shapeOf, touchZoom } from "./screen.js";
import { audio } from "./sound.js";
import type { SoundId } from "./soundConfig.js";
import { createSparks, lightSprite } from "./sparks.js";
import { mixColor } from "./style.js";
import { COLORS, label } from "./theme.js";
import { Button } from "./widgets.js";

/** Seconds it takes to fall in, and that everything holds its breath as the cut goes through. */
const DROP = 0.42, HOLD = 0.1;
/** Seconds a rug takes to roll out, and until the name is there after the landing. */
const UNROLL = 0.5, SETTLE = 0.2;
/** How much of its width or height, whichever is less, a swipe has to go through. A shorter one, or a tap, is finished by itself. */
const ENOUGH = 0.45;
/** Seconds a swipe stays visible. */
const TRAIL = 0.17;
const FOV = 24, PITCH = 0.44, YAW = -0.42;
/** So many pixels at most, whatever the screen has. */
const MOST = 3_000_000;
/** How thick a rug is while it's rolled up, and its colors: outside and inside. */
const ROLLS: Record<string, [thick: number, out: number, back: number]> = { runner: [0.27, 0x8a2f6a, 0xc88a50], "round-rug": [0.24, 0x2a8a88, 0xc88a50], "star-rug": [0.32, 0x3a2c88, 0xc88a50] };

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

/** What's in the parcel. A rug is rolled up, across the picture, and rolls out towards you. */
interface Goods { node: Container3D; body: Container3D; lamp: Container3D | null; size: Size; rug: { flat: Container3D; roll: Container3D; long: number; thick: number } | null; }

function wrapUp(kind: string): Goods {
  const node = new Container3D(), body = new Container3D({ parent: node }), { node: model, lamp } = buildPiece(kind);
  body.addChild(model);
  const { min, max } = model.getLocalBounds();
  if (!FURNITURE[kind].flat) {
    // it may not stand exactly around its middle
    model.position.set(-(min.x + max.x) / 2, 0, -(min.z + max.z) / 2);
    if (lamp) { lamp.visible = false; }
    return { node, body, lamp, size: { wide: max.x - min.x, tall: max.y, deep: max.z - min.z }, rug: null };
  }
  const [thick, out, back] = ROLLS[kind] ?? ROLLS["star-rug"], long = max.x - min.x, wide = max.z - min.z, flat = new Container3D({ parent: body });
  flat.addChild(model);
  model.rotation.y = Math.PI / 2;
  const roll = build([["tube", out, [0, 0, 0], [1, wide, 1], [0, 0, Math.PI / 2], undefined, "cloth"], ["tube", back, [0, 0, 0], [0.74, wide + 0.008, 0.74], [0, 0, Math.PI / 2], undefined, "cloth"], ["tube", out, [0, 0, 0], [0.48, wide + 0.016, 0.48], [0, 0, Math.PI / 2], undefined, "cloth"], ["tube", back, [0, 0, 0], [0.22, wide + 0.024, 0.22], [0, 0, Math.PI / 2], undefined, "cloth"]]);
  body.addChild(roll);
  return { node, body, lamp: null, size: { wide: wide + 0.03, tall: thick, deep: thick }, rug: { flat, roll, long, thick } };
}

/**
 * What you bought arrives in a parcel, as large as it is: cut it open with a swipe, and out it comes. It's in the inventory
 * already, so nothing here can be lost. `again` buys one more; show it with `show()`, or call `ready()` if there isn't one.
 */
export function createUnpacking(app: Application, actions: { again(kind: string): void; done(): void }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = new Container({ visible: false, eventMode: "static" }), dim = new Graphics(), table = new Container();
  const title = label("", 34, { fontWeight: "900" }), about = label("", 19, { fontWeight: "800", fill: COLORS.teal });
  title.anchor.set(0.5); about.anchor.set(0.5);
  const aura = lightSprite("glow", 0xffffff), beams = lightSprite("rays", 0xffffff), flare = lightSprite("glow", 0xffffff), picture = new Sprite({ eventMode: "none" });
  const under = createSparks(calm), sparks = createSparks(calm), slit = new Graphics({ eventMode: "none" }), trail = new Graphics({ eventMode: "none" });
  const more = new Button("", 250, 50, "quiet", () => { if (kind) { waiting = true; buttons(); actions.again(kind); } });
  const done = new Button("Done", 200, 60, "primary", () => { hide(); actions.done(); });
  table.addChild(aura, beams, under.root, picture, flare, slit, sparks.root);
  root.addChild(dim, table, title, about, trail, more, done);

  /** The small stage it all happens on, made the first time. */
  let stage: { view: View3D; holder: Container; ground: Container3D; shade: Mesh3D; lamp: PointLight } | null = null, texture: RenderTexture | null = null;
  let kind = "", goods: Goods | null = null, parcel: Parcel | null = null, box: Size = { wide: 1, tall: 1, deep: 1 };
  let state: "falling" | "shut" | "open" | "shown" = "falling", age = 0, time = 0, owned = 0, affordable = false, waiting = false;
  let quake = 0, wobble = 0, held = 0, pop = 0, squash = 0, landed = false, lit = false, near = 0, spin = 0;
  let size = { width: 1280, height: 720 }, pixels = 1, high = 2.4;
  let swipe: { id: number; dots: { x: number; y: number; time: number }[]; entry: Dot | null } | null = null;
  /** Space or a tap swipes by itself, from 0 to 1. */
  let ghost = -1;
  /** What still has to be heard or seen, and when. */
  let cues: { at: number; go: () => void }[] = [];
  const point = new Vector3(), look = () => WRAP_LOOKS[wrapOf(FURNITURE[kind].price)];
  /** 0 for a stool to 1 for a bed. */
  const weight = () => clamp((box.wide * box.tall * box.deep) ** (1 / 3) - 0.3);
  const shake = (force: number) => { if (!calm) { quake = Math.max(quake, force); } };
  const say = (text: string) => { title.text = text; pop = 1; };
  const jumpTime = () => parcel.schedule.land + (goods.rug ? UNROLL : 0) + SETTLE;

  function onScreen(x: number, y: number, z: number): Dot {
    const at = stage.view.worldToScreen(point.set(x, y, z));
    return { x: (at?.x ?? 0) / pixels, y: (at?.y ?? 0) / pixels };
  }
  /** The parcel's outline on the screen. */
  function outline() {
    const cos = Math.cos(YAW), sin = Math.sin(YAW), dots = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [0, box.tall].map((y) => { const x = (a * box.wide) / 2, z = (b * box.deep) / 2; return onScreen(x * cos + z * sin, y, z * cos - x * sin); })));
    const xs = dots.map(({ x }) => x), ys = dots.map(({ y }) => y), left = Math.min(...xs), top = Math.min(...ys), width = Math.max(...xs) - left, height = Math.max(...ys) - top;
    return { x: left + width / 2, y: top + height / 2, width, height };
  }

  // ---- the swipe ----

  function moveSwipe(x: number, y: number) {
    const last = swipe?.dots.at(-1);
    swipe?.dots.push({ x, y, time });
    if (!last || state !== "shut") { return; }
    const { x: cx, y: cy, width, height } = outline(), part = through({ x: last.x - cx, y: last.y - cy }, { x: x - cx, y: y - cy }, width, height);
    if (!part) { return; }
    if (!swipe.entry) { swipe.entry = { x: part[0].x + cx, y: part[0].y + cy }; audio.play("slash"); }
    const { entry } = swipe, exit = { x: part[1].x + cx, y: part[1].y + cy };
    slit.clear().moveTo(entry.x, entry.y).lineTo(exit.x, exit.y).stroke({ width: 13, color: look().light, alpha: 0.55, cap: "round" }).moveTo(entry.x, entry.y).lineTo(exit.x, exit.y).stroke({ width: 4, color: 0xffffff, cap: "round" });
    slit.alpha = 1;
    sparks.burst(exit.x, exit.y, { colors: [COLORS.text, look().light, COLORS.lamp], count: 6, force: 400, angle: Math.atan2(y - last.y, x - last.x), spread: 0.9 });
    const left = Math.abs(exit.x - x) > 0.01 || Math.abs(exit.y - y) > 0.01;
    if (left && Math.hypot(exit.x - entry.x, exit.y - entry.y) > ENOUGH * Math.min(width, height)) { cut(entry, exit); }
  }
  function endSwipe() {
    if (!swipe) { return; }
    swipe = null;
    if (state === "shut") { cutAlone(); }
  }
  function cutAlone() {
    if (ghost >= 0 || state !== "shut") { return; }
    ghost = 0;
    swipe = { id: -1, dots: [], entry: null };
  }
  root.on("pointerdown", (e) => {
    e.stopPropagation();
    if (state === "open") { return skip(); }
    if (swipe || ghost >= 0 || state === "shown") { return; }
    const { x, y } = root.toLocal(e.global);
    swipe = { id: e.pointerId, dots: [{ x, y, time }], entry: null };
  });
  root.on("globalpointermove", (e) => { if (root.visible && swipe?.id === e.pointerId) { const { x, y } = root.toLocal(e.global); moveSwipe(x, y); } });
  for (const type of ["pointerup", "pointerupoutside", "pointercancel"] as const) { root.on(type, (e) => { if (swipe?.id === e.pointerId) { endSwipe(); } }); }
  for (const type of ["pointerup", "wheel"] as const) { root.on(type, (e) => e.stopPropagation()); }

  // ---- opening it ----

  function cut(from: Dot, to: Dot) {
    const wrap = wrapOf(FURNITURE[kind].price), { schedule } = parcel, { light: color, scraps } = look(), { x, y, width, height } = outline();
    state = "open"; age = 0; held = HOLD; ghost = -1; landed = lit = false;
    say("");
    audio.play("parcelCut");
    shake(0.4 + weight() * 0.2);
    for (let i = 0; i <= 8; i++) {
      const dot = { x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }, along = Math.atan2(to.y - from.y, to.x - from.x);
      sparks.burst(dot.x, dot.y, { colors: scraps, count: 4, force: 460, foil: true, seconds: 1.2, size: 0.8 });
      for (const side of [-1, 1]) { sparks.burst(dot.x, dot.y, { colors: [COLORS.text, color], count: 3, force: 560, angle: along + (side * Math.PI) / 2, spread: 0.5 }); }
    }
    const top = () => onScreen(0, box.tall, 0), burst = (count: number, force: number) => { const at = top(); sparks.burst(at.x, at.y, { colors: scraps, count, force, foil: true, angle: -Math.PI / 2, spread: 0.9, seconds: 1.5 }); sparks.burst(at.x, at.y, { colors: [color, COLORS.text], count: count / 2, force: force * 1.1, angle: -Math.PI / 2, spread: 0.7 }); };
    const opening: Record<string, SoundId> = { plain: "parcelOpen", ribbon: "parcelRibbon", lacquer: "parcelLacquer", vault: "parcelVault" };
    cues = [
      { at: 0.01, go: () => audio.play(opening[wrap]) },
      { at: schedule.lid[0] + 0.08, go: () => { burst(wrap === "plain" ? 16 : 26, 520); under.wave(x, y, color, Math.max(width, height) * 1.7, 0.5); } },
      { at: schedule.out, go: () => { audio.play("whirl", { pitch: 1.1 - weight() * 0.25 }); burst(wrap === "plain" ? 10 : 30, 680); } },
      { at: schedule.walls[0] + (schedule.walls[1] - schedule.walls[0]) * 0.62, go: () => shake(wrap === "vault" ? 0.7 : 0.3) },
    ];
    if (wrap === "vault") { cues.push({ at: 0.34, go: () => shake(0.25) }, { at: schedule.lid[0], go: () => shake(0.6) }); }
  }
  /** It stands: everyone can see what it is. */
  function land() {
    const wrap = wrapOf(FURNITURE[kind].price), { light: color, scraps } = look(), at = onScreen(0, 0.02, 0), reach = Math.max(goods.size.wide, goods.size.deep) * unit(), heavy = weight();
    landed = true;
    squash = 1;
    shake(0.35 + heavy * 0.5);
    audio.play("parcelLand", { pitch: 1.12 - heavy * 0.3 });
    audio.play(({ plain: "revealUncommon", ribbon: "revealUncommon", lacquer: "revealRare", vault: "revealSuper" } as const)[wrap]);
    under.wave(at.x, at.y, color, reach * 2.6, 0.5);
    if (wrap !== "plain") { under.wave(at.x, at.y, COLORS.lamp, reach * 3.6, 0.75); }
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      sparks.burst(at.x + Math.cos(angle) * reach * 0.45, at.y + Math.sin(angle) * reach * 0.2, { colors: [color, COLORS.text, COLORS.lamp], count: wrap === "plain" ? 2 : 4, force: 260 + heavy * 200, angle: Math.atan2(Math.sin(angle) * 0.5 - 0.3, Math.cos(angle)), spread: 0.35, seconds: 0.7 });
    }
    if (wrap === "lacquer" || wrap === "vault") { for (const side of [-1, 1]) { sparks.burst(at.x + side * reach * 0.6, at.y, { colors: scraps, count: wrap === "vault" ? 46 : 26, force: 900, foil: true, angle: -Math.PI / 2 + side * 0.25, spread: 0.35, seconds: 1.9 }); } }
  }
  /** It's there, with its name and what you can do next. */
  function finish() {
    state = "shown";
    say(FURNITURE[kind].name);
    about.text = `${owned} in your inventory`;
    buttons();
  }
  function skip() {
    if (state !== "open" || age < 0.15) { return; }
    held = 0; cues = [];
    age = jumpTime();
  }
  /** Pixels of the interface for one unit of the stage. */
  const unit = () => size.height / high;

  function buttons() {
    const shown = state === "shown", { price } = FURNITURE[kind];
    about.visible = done.visible = shown;
    more.visible = shown && affordable;
    more.set(waiting ? "Wrapping it up…" : `Buy another for ${price} coins`, !waiting);
    layout(size.width, size.height);
  }
  function hide() { if (!root.visible) { return; } root.visible = false; clear(); }
  function clear() {
    goods?.node.destroy({ children: true });
    parcel?.root.destroy({ children: true });
    goods = parcel = swipe = null;
    ghost = -1; cues = []; waiting = false;
    texture?.destroy(true);
    texture = null;
    picture.visible = false;
    slit.clear(); trail.clear(); sparks.clear(); under.clear();
  }

  function layout(width: number, height: number, scale = pixels) {
    size = { width, height };
    pixels = scale;
    if (!root.visible) { return; }
    root.hitArea = new Rectangle(0, 0, width, height);
    dim.clear().rect(-60, -60, width + 120, height + 120).fill({ color: COLORS.space, alpha: 0.94 });
    const zoom = touchZoom(width, height, scale);
    title.position.set(width / 2, Math.max(36, height * 0.085));
    about.position.set(width / 2, title.y + 36);
    for (const button of [more, done]) { button.scale.set(zoom); }
    // beside each other, unless it's a phone held upright
    const beside = more.visible && shapeOf(width, height, scale) !== "tall";
    done.position.set(width / 2 + (beside ? 14 : -100) * zoom, height - (beside ? 72 : more.visible ? 136 : 92) * zoom);
    more.position.set(width / 2 - (beside ? 264 : 125) * zoom, height - (beside ? 67 : 64) * zoom);
    // the picture has the screen's shape
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
    if (!texture || texture.width !== w || texture.height !== h) {
      texture?.destroy(true);
      texture = RenderTexture.create({ width: w, height: h, resolution: Math.min(devicePixelRatio, 2, Math.sqrt(MOST / (w * h))), antialias: true });
      stage.view.setSize(w, h);
      picture.texture = texture;
      picture.visible = true;
    }
    picture.setSize(width, height);
    aim(0);
  }
  /** Small things look small and large ones large, but all of them fit. */
  function aim(closer: number) {
    const { rug } = goods, aspect = size.width / size.height, { wide, tall, deep } = goods.size, across = Math.max(Math.hypot(box.wide, box.deep), rug ? rug.long * 0.95 : Math.hypot(wide, deep)), up = Math.max(box.tall, tall) + across * Math.sin(PITCH) * 0.7;
    const need = Math.max(up * 1.75, (across * 1.16) / aspect) * (rug ? 1.22 : 1);
    high = Math.max(need, (aspect < 1 ? 2.2 : 1.35) + need * 0.4) * (1 - closer * (aspect < 1 ? 0.02 : 0.07));
    const back = high / (2 * Math.tan((FOV * Math.PI) / 360)), y = Math.max(box.tall, tall) * 0.42 - (rug ? rug.long * 0.05 : 0), { camera } = stage.view;
    camera.position.set(0, y + Math.sin(PITCH) * back, Math.cos(PITCH) * back);
    camera.lookAt(point.set(0, y, 0));
  }

  function createStage() {
    const view = new View3D({ autoResize: false, width: 64, height: 64, eventMode: "none", ...SHOWCASE.view }), holder = new Container();
    light(view.root, SHOWCASE);
    view.camera.fov = FOV;
    holder.addChild(view);
    const ground = new Container3D({ parent: view.root }), lamp = new PointLight({ color: 0xffffff, intensity: 0, range: 4, position: { x: 0, y: 0.5, z: 0 } });
    const shade = new Mesh3D({ geometry: new PlaneGeometry({ width: 1, height: 1 }), material: halo(0x05030c, 0.8), castShadow: false, parent: view.root });
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = -0.012;
    view.root.addChild(lamp);
    return { view, holder, ground, shade, lamp };
  }

  /** Where what's in it is, so many seconds after the cut. */
  function placeGoods(t: number, dt: number) {
    const { node, body, rug, lamp, size: { tall } } = goods, { out, land: down, walls } = parcel.schedule, way = clamp((t - out) / (down - out));
    node.visible = t > 0;
    const jump = calm ? 0 : Math.min(0.6, box.tall * 0.3 + 0.38), rise = Math.sin(way * Math.PI) ** 0.85 * jump, turn = calm || rug ? 1 : smooth((t - (walls[0] + walls[1]) / 2) / (down - (walls[0] + walls[1]) / 2));
    squash = Math.max(0, squash - dt * 2.6);
    const give = calm ? 0 : squash * squash * Math.sin(squash * 15) * 0.13, large = 1 + (calm ? 0 : Math.sin(way * Math.PI) * 0.1);
    body.scale.set(large * (1 + give * 0.6), large * (1 - give), large * (1 + give * 0.6));
    if (state === "shown") { spin += dt * (calm ? 0 : 0.42); }
    node.rotation.y = YAW + turn * Math.PI * 2 + spin;
    node.position.y = 0.03 * (1 - way) + rise;
    if (rug) {
      const { flat, roll, long, thick } = rug, k = smooth((t - down) / UNROLL), r = Math.max(0.012, (thick / 2) * Math.sqrt(1 - k * 0.98)), start = -long / 2;
      flat.visible = k > 0.01;
      flat.scale.set(1, 1, Math.max(0.01, k));
      flat.position.z = start * (1 - k);
      roll.visible = k < 1;
      roll.scale.set(1, r * 2, r * 2);
      roll.position.set(0, r, way < 1 ? start * way : start + long * k);
      roll.rotation.x = (long * k) / (thick / 2) + way * Math.PI * 2;
    } else { body.rotation.z = calm ? 0 : Math.sin(way * Math.PI) * 0.08; }
    if (lamp) {
      // it flickers, then it's on
      const on = t - down - 0.12;
      lamp.visible = on > 0.22 || (!calm && on > 0 && on < 0.07);
      if (!lit && on > 0.22) { lit = true; if (state === "open" || on < 1) { audio.play("click"); } }
    }
    return { rise, tall };
  }

  function drawTrail() {
    trail.clear();
    if (state === "shut" && !swipe) {
      // once in a while a light shows how
      const { x, y, width } = outline(), way = ((time * 0.62) % 1.6) / 0.55, long = Math.max(150, width * 1.15);
      for (let i = 0; i < 14; i++) {
        const s = way - i * 0.028;
        if (s < 0 || s > 1) { continue; }
        trail.circle(x + (smooth(s) - 0.5) * long, y + (0.5 - smooth(s)) * long * 0.3, 7 * (1 - i / 15)).fill({ color: i < 2 ? 0xffffff : COLORS.lamp, alpha: 0.8 * (1 - i / 14) * Math.sin(s * Math.PI) });
      }
    }
    if (!swipe) { return; }
    swipe.dots = swipe.dots.filter((dot, i, all) => time - dot.time < TRAIL || i === all.length - 1);
    const { dots } = swipe;
    for (let i = 1; i < dots.length; i++) {
      const fresh = clamp(1 - (time - dots[i].time) / TRAIL);
      for (const [width, color, alpha] of [[18, look().light, 0.35], [6, 0xffffff, 1]]) { trail.moveTo(dots[i - 1].x, dots[i - 1].y).lineTo(dots[i].x, dots[i].y).stroke({ width: width * fresh, color, alpha: alpha * fresh, cap: "round" }); }
    }
  }

  /** The kinds of parcel that weren't drawn yet. */
  const cold = Object.keys(SCHEDULES) as Wrap[];
  return {
    root,
    isOpen: () => root.visible,
    /** Draws one kind of parcel where nobody sees it, so the first one you buy doesn't stutter. Call it every frame while the catalog is open. */
    prepare() {
      const wrap = root.visible ? undefined : cold.shift();
      if (!wrap) { return; }
      stage ??= createStage();
      const target = RenderTexture.create({ width: 64, height: 64, antialias: true }), { root: sample, open } = createParcel(wrap, { wide: 0.8, tall: 0.8, deep: 0.8 });
      stage.view.setSize(64, 64);
      stage.view.camera.position.set(0, 1.5, 5);
      stage.view.camera.lookAt(point.set(0, 0.4, 0));
      stage.ground.addChild(sample);
      open(SCHEDULES[wrap].lid[0] + 0.1);
      app.renderer.render({ container: stage.holder, target, clearColor: [0, 0, 0, 0] });
      sample.destroy({ children: true });
      target.destroy(true);
    },
    /** It's bought: `have` is how many there are now, `coins` what's left. */
    show(what: string, have: number, coins: number) {
      clear();
      kind = what; owned = have;
      affordable = coins >= FURNITURE[what].price && have < MAX_OF_A_KIND;
      stage ??= createStage();
      const wrap = wrapOf(FURNITURE[what].price);
      goods = wrapUp(what);
      box = parcelSize(wrap, goods.size);
      parcel = createParcel(wrap, box);
      parcel.root.rotation.y = YAW;
      stage.ground.addChild(goods.node, parcel.root);
      state = "falling"; age = time = 0; quake = wobble = held = squash = spin = near = 0; landed = lit = false;
      root.visible = true;
      buttons();
      say("");
      // everything is drawn once now, so nothing stutters when it matters
      goods.node.visible = true;
      if (goods.lamp) { goods.lamp.visible = true; }
      parcel.open(0);
      app.renderer.render({ container: stage.holder, target: texture, clearColor: [0, 0, 0, 0] });
      this.tick(0);
    },
    /** The next one isn't coming, or not yet. */
    ready() { if (waiting) { waiting = false; buttons(); } },
    hide,
    /** What Space does: cut it open, see it at once, and done. It never buys, so nobody spends coins by pressing it too often. */
    press() { if (state === "shut") { cutAlone(); } else if (state === "open") { skip(); } else if (state === "shown" && !waiting) { hide(); actions.done(); } },
    layout,
    tick(dt: number) {
      if (!root.visible) { return; }
      time += dt;
      const { ground, shade, lamp } = stage, { light: color } = look();
      if (held > 0) { held -= dt; } else { age += dt; }
      if (ghost >= 0 && state === "shut") {
        const { x, y, width, height } = outline(), long = Math.max(width, height) * 1.3;
        ghost = Math.min(1, ghost + dt / 0.16);
        moveSwipe(x + (ghost - 0.5) * long, y - (ghost - 0.5) * long * 0.34);
        if (ghost >= 1 || state !== "shut") {
          if (state === "shut") { cut({ x: x - width / 2, y }, { x: x + width / 2, y }); }
          ghost = -1;
          swipe = null;
        }
      }
      let lift = 0, tilt = 0, give = 0;
      if (state === "falling") {
        const way = clamp(age / DROP);
        lift = calm ? 0 : (1 - way * way) * high * 0.8;
        tilt = calm ? 0 : (1 - way) * 0.12;
        picture.alpha = calm ? way : clamp(way * 4);
        if (way >= 1) {
          state = "shut"; age = 0;
          say("Swipe to open it");
          audio.play("parcelDrop", { pitch: 1.2 - weight() * 0.45 });
          shake(0.35 + weight() * 0.55);
          const at = onScreen(0, 0, 0), reach = Math.max(box.wide, box.deep) * unit();
          for (let i = 0; i < 12; i++) { const angle = (i / 12) * Math.PI * 2; under.burst(at.x + Math.cos(angle) * reach * 0.42, at.y + Math.sin(angle) * reach * 0.2, { colors: [COLORS.muted, COLORS.line], count: 3, force: 220 + weight() * 160, angle: Math.atan2(Math.sin(angle) * 0.4 - 0.15, Math.cos(angle)), spread: 0.4, seconds: 0.6, fall: 60 }); }
        }
      } else if (state === "shut" && !calm) {
        give = Math.exp(-age * 7) * Math.cos(age * 24) * 0.12;
        // something in there wants out
        const since = (age + 0.6) % 2.4;
        if (since < 0.5 && age > 0.8) { tilt = Math.sin(since * 38) * 0.035 * (1 - since / 0.5); lift = Math.abs(Math.sin(since * 19)) * 0.035 * (1 - since / 0.5); }
        wobble = tilt;
      }
      ground.position.y = lift;
      parcel.root.rotation.z = tilt;
      parcel.root.scale.set(1 + give * 0.5, 1 - give, 1 + give * 0.5);
      const t = state === "open" ? age : state === "shown" ? age : 0;
      parcel.open(t);
      while (state === "open" && cues.some(({ at }) => at <= t)) { const next = cues.findIndex(({ at }) => at <= t); cues.splice(next, 1)[0].go(); }
      const { rise } = placeGoods(state === "open" || state === "shown" ? t : 0, dt);
      if (state === "open" && !landed && t >= parcel.schedule.land) { land(); }
      if (state === "open" && t >= jumpTime()) { finish(); }

      const open = state === "open" || state === "shown", { lid, land: down } = parcel.schedule, glow = open ? smooth((t - lid[0]) / 0.2) * (1 - smooth((t - down) / 0.5)) : 0, after = open ? smooth((t - down) / 0.4) : 0;
      near += ((state === "shown" && !goods.rug ? 2.6 : state === "open" ? 1 : 0) - near) * (1 - Math.exp(-6 * dt));
      aim(calm ? 0 : near);
      lamp.color = color;
      lamp.intensity = glow * 9;
      lamp.position.set(0, box.tall * 0.5, 0);
      const reach = Math.max(box.wide, box.deep, landed && goods.rug ? goods.rug.long : 0), high3 = lift + (landed ? 0 : rise * 0.4), wide = Math.max(box.wide, 0.3) + 0.5, deep = Math.max(box.deep, 0.3) + 0.5;
      shade.scale.set((landed ? reach + 0.5 : wide) * (1 + high3 * 0.15), (landed ? reach + 0.5 : deep) * (1 + high3 * 0.15), 1);
      shade.rotation.z = landed ? 0 : YAW;
      app.renderer.render({ container: stage.holder, target: texture, clearColor: [0, 0, 0, 0] });

      const middle = onScreen(0, Math.max(box.tall, goods.size.tall) * 0.45, 0), large = Math.max(260, Math.max(box.wide, box.tall) * unit()) / 128;
      for (const each of [aura, beams]) { each.position.copyFrom(middle); each.tint = color; }
      aura.scale.set(large * (3.1 + glow * 1.4 + after * 0.4));
      aura.alpha = (state === "falling" ? picture.alpha : 1) * (0.26 + 0.04 * Math.sin(time * 2) + glow * 0.4 + after * 0.12);
      beams.visible = glow + after > 0.01;
      beams.scale.set(large * (0.55 + 0.3 * glow));
      beams.rotation = calm ? 0 : time * 0.25;
      beams.alpha = glow * 0.75 + after * (wrapOf(FURNITURE[kind].price) === "plain" ? 0.14 : 0.3);
      // light out of the open lid
      const mouth = onScreen(0, box.tall * 0.8, 0);
      flare.visible = glow > 0.01;
      flare.position.copyFrom(mouth);
      flare.tint = mixColor(color, 0xffffff, 0.35);
      flare.scale.set(large * (1.1 + 0.5 * glow));
      flare.alpha = calm ? glow * 0.2 : glow * 0.55 * (1 - smooth((t - parcel.schedule.out) / 0.5));
      slit.alpha = state === "shut" && swipe?.entry ? 1 : Math.max(0, slit.alpha - dt * 6);
      sparks.tick(dt);
      under.tick(dt);
      drawTrail();
      pop = Math.max(0, pop - dt * 5);
      title.scale.set(1);
      title.scale.set(Math.min(1, (size.width - 32) / Math.max(1, title.width)) * (1 + (calm ? 0 : pop * 0.18)));
      quake = Math.max(0, quake - dt * 3);
      const rough = quake * quake * 14;
      table.position.set(Math.sin(time * 81) * rough, Math.sin(time * 95 + 1) * rough);
    },
  };
}
