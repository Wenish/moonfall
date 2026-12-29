import { Vector3, View3D } from "@pixi/3d";
import { Container, Graphics, Point, RenderTexture, Sprite, Text, Texture, type Application, type FederatedPointerEvent } from "pixi.js";
import type { OwnProfile } from "../shared/collection.js";
import type { Emote } from "../shared/emotes.js";
import { BODIES, STARTERS, colorOf, missing, packLook, randomLook, type Body, type Look } from "../shared/look.js";
import { SKINS } from "../shared/palettes.js";
import { CHANNELS, NEEDED, WARDROBE, colorsFor, owns, wearFor, type Channel, type Slot } from "../shared/wardrobe.js";
import { applyPose, createPose, poseAt, type Moment } from "./avatarMotion.js";
import { createAvatar, restOf, type Avatar } from "./avatars.js";
import { createDialog } from "./dialog.js";
import { createFurnitureTile, priceTag, type FurnitureTile } from "./furnitureTiles.js";
import { light, WARDROBE_LIGHT } from "./lights.js";
import { build } from "./models.js";
import { createSheet } from "./sheet.js";
import { audio } from "./sound.js";
import { COLORS, label } from "./theme.js";
import { Button, tile as surface } from "./widgets.js";

/** The groups on top, and the slots in each. In a group with several, one thing of each can be worn at the same time. */
const GROUPS: { name: string; slots: Slot[] }[] = [
  { name: "Body", slots: [] }, { name: "Hair", slots: ["hair"] }, { name: "Hats", slots: ["headwear"] }, { name: "Face", slots: ["face"] },
  { name: "Tops", slots: ["top"] }, { name: "Pants", slots: ["pants"] }, { name: "Shoes", slots: ["shoes"] }, { name: "Extras", slots: ["clip", "eyes", "ears", "neck", "back", "hand"] },
];
const BODY_NAMES: Record<Body, string> = { masculine: "Broad", feminine: "Slim" };
/** What nothing is called, where it has a tile. */
const NOTHING: Partial<Record<Slot, string>> = { hair: "Bald", headwear: "No hat" };

/** Where to look: how high, how much of the height is seen, turned how far, and how far to the side. */
type Frame = readonly [y: number, tall: number, turn: number, x?: number];
const WHOLE: Frame = [0.5, 1.36, -0.3];
/** Of what's worn, on the large picture. */
const CLOSE: Record<Slot, Frame> = {
  hair: [0.72, 0.98, -0.35], headwear: [0.78, 1.02, -0.35], face: [0.72, 0.78, -0.1], top: [0.46, 0.92, -0.35], pants: [0.3, 0.8, -0.35], shoes: [0.14, 0.62, -0.55],
  clip: [0.76, 0.8, -0.55], eyes: [0.72, 0.8, -0.3], ears: [0.74, 0.9, -0.55], neck: [0.55, 0.8, -0.25], back: [0.48, 1.05, 2.5], hand: [0.4, 0.75, -0.5],
};
/** Of a thing by itself, on its tile. */
const TILES: Record<Slot, Frame> = {
  hair: [0.71, 0.62, -0.4], headwear: [0.82, 0.66, -0.4], face: [0.68, 0.46, -0.12], top: [0.41, 0.44, -0.35], pants: [0.2, 0.44, -0.35], shoes: [0.085, 0.3, -0.65],
  clip: [0.8, 0.44, -0.55, 0.04], eyes: [0.7, 0.44, -0.3], ears: [0.73, 0.62, -0.6], neck: [0.47, 0.34, -0.25], back: [0.46, 0.66, 2.6], hand: [0.33, 0.26, -0.3, 0.15],
};
/** What isn't where its slot is. */
const APART: Record<string, Frame> = { "back-astronaut": [0.76, 0.86, 0, 0.24], "back-planet": [0.46, 1.0, 0, 0.12], "back-jetpack": [0.4, 0.66, 2.6] };
/** Who shows the things on the tiles. */
const DOLL = 0xc9bbdc, DOLL_HAIR = 0x6a55c8;
const PIXELS = 208, FOV = 24;

/** A small stage for one character, drawn into a texture. */
function createStudio(app: Application, width: number, height: number) {
  const view = new View3D({ autoResize: false, width, height, eventMode: "none", ...WARDROBE_LIGHT.view }), holder = new Container();
  light(view.root, WARDROBE_LIGHT);
  view.camera.fov = FOV;
  holder.addChild(view);
  const eye = new Vector3();
  return {
    root: view.root,
    aim(y: number, tall: number, x = 0) {
      const back = tall / (2 * Math.tan((FOV * Math.PI) / 360)), pitch = 0.16;
      view.camera.position.set(x, y + Math.sin(pitch) * back, Math.cos(pitch) * back);
      view.camera.lookAt(eye.set(x, y, 0));
    },
    size(w: number, h: number) { view.setSize(w, h); },
    shoot(target: RenderTexture) { app.renderer.render({ container: holder, target, clearColor: [0, 0, 0, 0] }); },
    destroy() { holder.destroy({ children: true }); },
  };
}

/** Pictures of things to wear, on a doll, taken of the real models. A texture is empty until its model has loaded. One is taken per frame, so nothing stutters. */
export function createWearPictures(app: Application) {
  const taken = new Map<string, RenderTexture>(), waiting: { id: string; avatar: Avatar; loaded: boolean }[] = [], pose = createPose();
  let studio: ReturnType<typeof createStudio> | null = null;
  return {
    get(id: string): Texture {
      if (!taken.has(id)) {
        taken.set(id, RenderTexture.create({ width: PIXELS, height: PIXELS, resolution: 1, antialias: true }));
        const body = BODIES.find((body) => body === id), thing = WARDROBE[id], wear: Look["wear"] = { face: { id: "face-friendly" } };
        if (body) { Object.assign(wear, STARTERS.find((look) => look.body === body).wear, { headwear: undefined }); }
        // a clip needs hair to hold on to
        if (thing?.slot === "clip") { wear.hair = { id: "hair-bob-bangs", colors: { primary: DOLL_HAIR } }; }
        if (thing) { wear[thing.slot] = { id }; }
        const entry = { id, avatar: createAvatar({ version: 1, body: body ?? "masculine", skin: DOLL, wear }), loaded: false };
        entry.avatar.ready.then(() => { entry.loaded = true; });
        waiting.push(entry);
      }
      return taken.get(id);
    },
    /** Takes the next picture, if one is ready. */
    update() {
      const i = waiting.findIndex(({ loaded }) => loaded);
      if (i === -1) { return; }
      const [{ id, avatar }] = waiting.splice(i, 1), thing = WARDROBE[id], frame = APART[id] ?? (thing ? TILES[thing.slot] : id === "bald" ? TILES.hair : [0.5, 1.06, -0.3] as const);
      studio ??= createStudio(app, PIXELS, PIXELS);
      let [y, tall, turn, x = 0] = frame;
      // tall hats and long hair are seen whole
      if ((thing?.slot === "headwear" || thing?.slot === "hair") && avatar.tall > y + tall / 2) { const low = y - tall / 2; tall = avatar.tall - low + 0.04; y = low + tall / 2; }
      studio.aim(y, tall, x);
      studio.root.addChild(avatar.node);
      avatar.node.rotation.y = turn;
      applyPose(poseAt({ time: 0.4, seed: 0, gait: 0, stride: 0, sit: 0, calm: true }, pose), avatar.skeleton, restOf(avatar.feminine));
      avatar.animate(id === "back-planet" ? 0.3 : 0.8);
      studio.shoot(taken.get(id));
      avatar.destroy();
    },
  };
}
export type WearPictures = ReturnType<typeof createWearPictures>;

const EDGE = 24, TOP = 66;
/** The panel's size, that of the large picture, and how the tiles are laid out. */
const SHAPES = {
  wide: { width: 1132, height: 690, stage: [372, 600], across: 6, down: 3, tile: [108, 100], tabs: 8, swatches: 2 },
  flat: { width: 1172, height: 540, stage: [316, 450], across: 7, down: 2, tile: [105, 96], tabs: 8, swatches: 2 },
  tall: { width: 560, height: 1136, stage: [512, 390], across: 5, down: 2, tile: [96, 100], tabs: 4, swatches: 3 },
} as const;
const GAP = 8;

/** The sign for clothes, its middle at 0. */
export const drawShirt = (g: Graphics) => g.poly([-6, -10, -14, -5, -10, 2, -7, 0, -7, 11, 7, 11, 7, 0, 10, 2, 14, -5, 6, -10, 3, -7, -3, -7]).fill(COLORS.teal).stroke({ width: 2, color: COLORS.teal, join: "round" });

/** Where you change how you look. What isn't yours yet can be tried on, and is paid for as you save. */
export function createWardrobe(app: Application, actions: { save(look: Look): void; closed(): void }) {
  const sheet = createSheet(() => { live?.destroy(); live = null; actions.closed(); }), { box } = sheet, dialog = createDialog(), pictures = createWearPictures(app);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let saved: Look = STARTERS[0], draft: Look = STARTERS[0], bought: string[] = [], coins = 0, group = 1, first = 0, picked: Slot | null = "hair", channel: Channel = "primary";

  // --- the character ---
  const stage = new Container({ x: EDGE, y: TOP, eventMode: "static", cursor: "grab" }), back = new Graphics(), mask = new Graphics(), picture = new Sprite(), shade = new Graphics(), name = label("", 21, { fontWeight: "900" }), about = label("", 16, { fill: COLORS.muted });
  for (const text of [name, about]) { text.anchor.set(0.5, 1); }
  picture.mask = mask;
  stage.addChild(back, picture, mask, shade, name, about);
  let studio: ReturnType<typeof createStudio> | null = null, texture: RenderTexture | null = null, live: Avatar | null = null;
  const pose = createPose(), moment: Moment = { time: 0, seed: 1.7, gait: 0, stride: 0, sit: 0, emote: null, since: 9, calm };
  /** Where the camera is, where it goes, and what fingers and the mouse did to it. */
  const now = { y: 0.5, tall: 1.3, turn: -0.3, x: 0 };
  let frame: Frame = WHOLE, turned = 0, zoom = 1, spin = 0;
  const fingers = new Map<number, Point>(), spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  stage.on("pointerdown", (e: FederatedPointerEvent) => { fingers.set(e.pointerId, stage.toLocal(e.global)); stage.cursor = "grabbing"; });
  stage.on("globalpointermove", (e: FederatedPointerEvent) => {
    const from = fingers.get(e.pointerId);
    if (!from) { return; }
    const to = stage.toLocal(e.global);
    if (fingers.size === 1) { spin = (to.x - from.x) * 0.0105; turned += spin; }
    const before = fingers.size === 2 ? spread() : 0;
    fingers.set(e.pointerId, to);
    if (before) { closer(spread() / before); }
  });
  for (const type of ["pointerup", "pointerupoutside", "pointercancel"] as const) { stage.on(type, (e: FederatedPointerEvent) => { fingers.delete(e.pointerId); stage.cursor = "grab"; }); }
  stage.on("wheel", (e) => closer(Math.exp(-e.deltaY * 0.0012)));
  const closer = (by: number) => { zoom = Math.max(0.8, Math.min(2.2, zoom * by)); };
  /** Looks at something else, from its own side again. */
  function look(at: Frame) { if (frame === at) { return; } frame = at; turned = Math.atan2(Math.sin(turned), Math.cos(turned)); from = turned; since = 0; zoom = 1; }
  let from = 0, since = 1;
  function react(emote: Emote) { moment.emote = emote; moment.since = 0; }

  // --- what there is ---
  const tabs = GROUPS.map(({ name }, i) => {
    const node = new Container({ eventMode: "static", cursor: "pointer" }), back = new Graphics(), text = label(name, 17, { fontWeight: "800" });
    text.anchor.set(0.5);
    node.addChild(back, text);
    let hovered = false, width = 80;
    const draw = () => { surface(back.clear(), 0, 0, width, 40, 12, i === group ? COLORS.lamp : null, hovered); text.style.fill = i === group ? COLORS.lamp : COLORS.text; text.position.set(width / 2, 20); };
    node.on("pointerover", () => { hovered = true; draw(); });
    node.on("pointerout", () => { hovered = false; draw(); });
    node.on("pointertap", () => { audio.play("click"); open(i); });
    box.addChild(node);
    return { node, resize(w: number) { width = w; draw(); } };
  });
  const grid = new Container(), chips = new Container(), swatches = new Container();
  const before = new Button("‹", 44, 36, "quiet", () => page(-1)), after = new Button("›", 44, 36, "quiet", () => page(1)), hint = label("", 16, { fill: COLORS.muted });
  hint.anchor.set(0, 0.5);
  const random = new Button("Surprise me", 140, 50, "quiet", () => {
    const { body, skin } = draft;
    put({ ...randomLook(bought, Math.random), body, skin });
    look(WHOLE);
    if (!moment.emote) { react("nod"); }
  });
  const reset = new Button("Undo all", 116, 50, "quiet", () => { put(saved); look(WHOLE); }), cancel = new Button("Cancel", 100, 50, "quiet", () => sheet.close());
  const save = new Button("Done", 270, 54, "primary", () => press());
  box.addChild(stage, grid, chips, swatches, hint, before, after, random, reset, cancel, save);
  let tiles: FurnitureTile[] = [];

  const slotsOf = () => GROUPS[group].slots;
  /** Everything in the group that's open, cheapest first in each slot. */
  const things = (): string[] => (group === 0 ? [...BODIES] : [...(NOTHING[slotsOf()[0]] ? ["nothing"] : []), ...slotsOf().flatMap((slot) => wearFor(slot).map(({ id }) => id))]);
  const changed = () => packLook(draft) !== packLook(saved);

  function put(next: Look) { draft = next; live?.wear(draft); show(); }
  function open(next: number) {
    group = next;
    first = 0;
    const [slot, more] = slotsOf();
    picked = !slot ? null : more ? slotsOf().find((slot) => draft.wear[slot]) ?? null : slot;
    channel = "primary";
    look(picked && !more ? CLOSE[picked] : WHOLE);
    arrange();
  }
  /** Puts something on, or off if it's worn and doesn't have to be. */
  function pick(id: string) {
    if (group === 0) { return put({ ...draft, body: id as Body }); }
    const slot = id === "nothing" ? slotsOf()[0] : WARDROBE[id].slot, wear = { ...draft.wear }, worn = wear[slot]?.id === id;
    picked = slot;
    if (id === "nothing" || (worn && !NEEDED.includes(slot) && slot !== "hair")) { delete wear[slot]; } else if (!worn) { wear[slot] = { id }; channel = "primary"; }
    look(APART[id] ? WHOLE : CLOSE[slot]);
    put({ ...draft, wear });
  }
  function dye(color: number) {
    if (group === 0) { return put({ ...draft, skin: color }); }
    const worn = draft.wear[picked];
    // as it comes is no color of its own, so it's the same look again
    const colors = { ...worn.colors, [channel]: color };
    if (WARDROBE[worn.id].colors[channel][1] === color) { delete colors[channel]; }
    put({ ...draft, wear: { ...draft.wear, [picked]: Object.keys(colors).length ? { id: worn.id, colors } : { id: worn.id } } });
  }
  function page(by: number) { const { across, down } = SHAPES[sheet.shape()]; first += by * across * down; arrange(); }

  /** What the main button does: saves, pays for what's new, or only closes. */
  function press() {
    if (dialog.isOpen() || !save.enabled) { return; }
    if (changed()) {
      if (missing(draft, bought).length) { audio.play("register"); }
      actions.save(draft);
      saved = draft;
    }
    sheet.close();
  }
  function leave() {
    if (dialog.isOpen()) { return dialog.close(); }
    if (!changed()) { return sheet.close(); }
    dialog.ask({ title: "Leave without saving?", text: "You go on in what you wore before.", answers: [{ text: "Keep changing", kind: "primary", press() {} }, { text: "Leave", press: () => sheet.close() }] });
  }

  /** Everything that depends on what's worn. */
  function show() {
    const { swatches: rows } = SHAPES[sheet.shape()], room = roomOf();
    for (const tile of tiles) {
      const slot = group === 0 ? null : tile.kind === "nothing" ? slotsOf()[0] : WARDROBE[tile.kind].slot;
      tile.set(slot ? (tile.kind === "nothing" ? !draft.wear[slot] : draft.wear[slot]?.id === tile.kind) : draft.body === tile.kind);
    }
    const worn = picked && draft.wear[picked], thing = worn && WARDROBE[worn.id];
    name.text = group === 0 ? BODY_NAMES[draft.body] : thing?.name ?? (picked && NOTHING[picked]) ?? "Extras";
    about.text = thing && !owns(bought, thing.id) ? `${thing.price} coins, yours once you save` : "";
    const { stage: [wide, high] } = SHAPES[sheet.shape()], strip = about.text ? 64 : 44;
    shade.clear().roundRect(1, high - strip - 1, wide - 2, strip, 17).fill({ color: COLORS.space, alpha: 0.72 });
    name.position.set(wide / 2, high - strip + 32);
    about.position.set(wide / 2, high - 12);

    // its parts, each with its color
    for (const child of [...chips.removeChildren(), ...swatches.removeChildren()]) { child.destroy({ children: true }); }
    const parts = thing ? CHANNELS.filter((each) => thing.colors[each]) : [];
    if (parts.length && !parts.includes(channel)) { [channel] = parts; }
    let x = 0;
    for (const part of parts) {
      const chip = new Container({ x, eventMode: "static", cursor: "pointer" }), text = label(thing.colors[part][0], 16, { fontWeight: "800", fill: part === channel ? COLORS.lamp : COLORS.text }), width = text.width + 48;
      text.anchor.set(0, 0.5);
      text.position.set(34, 18);
      chip.addChild(surface(new Graphics(), 0, 0, width, 36, 12, part === channel ? COLORS.lamp : null), new Graphics().circle(20, 18, 8).fill(colorOf(worn, part)).stroke({ width: 1.5, color: 0xffffff, alpha: 0.5 }), text);
      chip.on("pointertap", () => { audio.play("click"); channel = part; show(); });
      chips.addChild(chip);
      x += width + 8;
    }
    chips.scale.set(Math.min(1, (room - (pages() > 1 ? 160 : 0)) / Math.max(1, x)));
    hint.text = group === 0 ? "Skin" : parts.length ? "" : picked === "face" ? "Your brows take the color of your hair" : group === 7 ? "Wear one of each kind. Tap it again to take it off" : "";

    const colors = group === 0 ? SKINS : thing && parts.length ? colorsFor(thing.id, channel) : [], mine = group === 0 ? draft.skin : worn && parts.length ? colorOf(worn, channel) : -1;
    const across = Math.max(group === 0 ? 12 : 0, Math.ceil(colors.length / rows)), size = Math.min(sheet.shape() === "tall" ? 40 : group === 0 ? 48 : 30, room / across - 6), step = Math.min(size + 9, (room + 6) / across);
    colors.forEach((color, i) => {
      const swatch = new Container({ x: (i % across) * step, y: Math.floor(i / across) * (size + 8), eventMode: "static", cursor: "pointer" }), on = color === mine;
      const dot = new Graphics().roundRect(0, 0, size, size, size * 0.34).fill(color).stroke({ width: 1.5, color: 0xffffff, alpha: 0.22 });
      if (on) { dot.roundRect(-3, -3, size + 6, size + 6, size * 0.42).stroke({ width: 3, color: COLORS.lamp }); }
      swatch.addChild(dot);
      swatch.on("pointertap", () => { audio.play("click"); dye(color); });
      swatches.addChild(swatch);
    });

    const price = missing(draft, bought).reduce((sum, id) => sum + WARDROBE[id].price, 0);
    reset.set("Undo all", changed());
    save.set(!changed() ? "Done" : !price ? "Save" : price > coins ? `${price} coins, you have ${coins}` : `Buy and save (${price} coins)`, price <= coins);
  }
  /** A note that can be read over a picture. */
  function onStrip(tag: Container) {
    const strip = new Container(), { x, width } = tag.getLocalBounds();
    if (tag instanceof Text) { tag.anchor.set(0.5); }
    strip.addChild(new Graphics().roundRect(-width / 2 - 9, -12, width + 18, 24, 9).fill({ color: COLORS.space, alpha: 0.78 }), tag);
    if (!(tag instanceof Text)) { tag.x = -x - width / 2; }
    return strip;
  }
  const roomOf = () => { const { width, stage: [wide] } = SHAPES[sheet.shape()]; return sheet.shape() === "tall" ? wide : width - EDGE * 2 - wide - 20; };
  const pages = () => { const { across, down } = SHAPES[sheet.shape()]; return Math.ceil(things().length / (across * down)); };

  function arrange() {
    const shape = sheet.shape(), tall = shape === "tall", { width, height, stage: [wide, high], across, down, tile: [wideTile, highTile], tabs: abreast, swatches: rows } = SHAPES[shape], room = roomOf(), left = tall ? EDGE : EDGE + wide + 20;
    let y = tall ? TOP + high + 14 : TOP;
    const tab = (room - (abreast - 1) * GAP) / abreast;
    tabs.forEach(({ node, resize }, i) => { resize(tab); node.position.set(left + (i % abreast) * (tab + GAP), y + Math.floor(i / abreast) * 48); });
    y += (GROUPS.length / abreast) * 48 + 6;
    const most = across * down, all = things(), large = group === 0, w = large ? wideTile * 2 + GAP : wideTile, h = large ? highTile * down + GAP * (down - 1) : highTile;
    first = Math.max(0, Math.min(first, Math.floor((all.length - 1) / most) * most));
    for (const child of grid.removeChildren()) { child.destroy({ children: true }); }
    grid.position.set(left, y);
    tiles = all.slice(first, first + most).map((id, i) => {
      const tile = createFurnitureTile((id) => (id !== "nothing" ? pictures.get(id) : group === 1 ? pictures.get("bald") : Texture.EMPTY), id, w, h, () => pick(id), undefined, true);
      const text = id === "nothing" ? NOTHING[slotsOf()[0]] : group === 0 ? BODY_NAMES[id as Body] : null;
      const tag = text ? label(text, 16, { fontWeight: "800" }) : id === "nothing" || owns(bought, id) ? null : priceTag(WARDROBE[id].price, WARDROBE[id].price > coins);
      if (tag) { tile.note(onStrip(tag)); }
      tile.node.position.set((i % across) * (w + GAP), Math.floor(i / across) * (h + GAP));
      grid.addChild(tile.node);
      return tile;
    });
    y += down * (highTile + GAP) + 6;
    chips.position.set(left, y);
    hint.position.set(left + 2, y + 18);
    hint.style.wordWrap = true;
    hint.style.wordWrapWidth = room;
    before.visible = after.visible = pages() > 1;
    before.set("‹", first > 0);
    after.set("›", first + most < all.length);
    after.position.set(left + room - 44, y);
    before.position.set(left + room - 96, y);
    y += 46;
    swatches.position.set(left + 3, y);
    if (tall) {
      y = height - EDGE - 118;
      random.resize(room * 0.4 - 8); reset.resize(room * 0.3 - 8); cancel.resize(room * 0.3);
      random.position.set(left, y); reset.position.set(left + room * 0.4, y); cancel.position.set(left + room * 0.7, y);
      save.resize(room);
      save.position.set(left, y + 62);
    } else {
      y = height - EDGE - 54;
      random.resize(140); reset.resize(116); cancel.resize(100);
      random.position.set(left, y + 2); reset.position.set(left + 148, y + 2); cancel.position.set(left + 272, y + 2);
      save.resize(room - 388);
      save.position.set(left + 388, y);
    }

    surface(back.clear(), 0, 0, wide, high, 18, null);
    mask.clear().roundRect(1, 1, wide - 2, high - 2, 17).fill(0xffffff);
    if (!texture || texture.width !== wide || texture.height !== high) {
      texture?.destroy(true);
      texture = RenderTexture.create({ width: wide, height: high, resolution: 2, antialias: true });
      picture.texture = texture;
      studio?.size(wide, high);
    }
    sheet.resize(width, height);
    sheet.title("Wardrobe");
    show();
  }

  return {
    root: sheet.root, dialog: dialog.root, isOpen: sheet.isOpen, close: sheet.close, press, leave,
    open() {
      draft = saved;
      sheet.open();
      open(group);
      const { stage: [wide, high] } = SHAPES[sheet.shape()];
      if (!studio) {
        studio = createStudio(app, wide, high);
        // a small round floor with a line of light, so they stand on something
        studio.root.addChild(build([["tube", 0x2c2145, [0, -0.03, 0], [0.86, 0.06, 0.86], undefined, undefined, "ceramic"], ["hoop", COLORS.teal, [0, 0, 0], [0.87, 1, 0.87], undefined, 1.4]]));
      }
      live = createAvatar(draft);
      studio.root.addChild(live.node);
      frame = WHOLE; since = 1; turned = 0; zoom = 1;
      Object.assign(now, { y: WHOLE[0], tall: WHOLE[1] * 1.15, turn: WHOLE[2], x: 0 });
      react("wave");
    },
    setProfile(profile: OwnProfile) {
      const kept = changed();
      ({ coins } = profile);
      bought = profile.wardrobe;
      saved = profile.look;
      if (!sheet.isOpen()) { return; }
      if (!kept) { draft = saved; live?.wear(draft); }
      arrange();
    },
    update(dt: number) {
      if (!sheet.isOpen() || !live) { return; }
      pictures.update();
      const pull = 1 - Math.exp(-8 * dt), [y, tall, turn, x = 0] = frame;
      since = Math.min(1, since + dt * 3);
      if (since < 1) { turned = from * (1 - since * since * (3 - 2 * since)); }
      now.y += (y + (0.5 - y) * Math.max(0, 1 - zoom) * 2 - now.y) * pull;
      now.tall += (tall / zoom - now.tall) * pull;
      now.turn += (turn - now.turn) * pull;
      now.x += (x - now.x) * pull;
      moment.time += dt;
      moment.since += dt;
      if (moment.since > 2.4) { moment.emote = null; }
      live.express(moment.emote === "cheer" || moment.emote === "laugh" ? "face-happy" : null);
      applyPose(poseAt(moment, pose), live.skeleton, restOf(live.feminine));
      live.animate(calm ? 0.8 : moment.time);
      live.node.rotation.y = now.turn + turned;
      studio.aim(now.y, now.tall, now.x);
      studio.shoot(texture);
    },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); dialog.layout(width, height, Math.max(1, 0.8 / scale)); if (sheet.isOpen()) { arrange(); } },
  };
}
