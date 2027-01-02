/**
 * The art review room: the game's own scene and card code, staged without a server, so what is judged here is what
 * players see. Run it with `node scripts/art/gallery/shoot.mjs`; Documentation/ArtDirection/QUALITY_VALIDATION.md
 * says what to look for.
 *   ?view=table     a match in progress, from the gameplay camera. `ids` are the monsters, first half yours
 *                   `fx` plays an effect (hit, block, capture, defeat, swarm, deny, sever, thunder, finisher), seen `after` seconds later
 *   ?view=spell     the effect of a Trick or Gear, `id`, `at` seconds after it's played, in the match from the gameplay camera. `ids` and `zones` as above,
 *                   `target` is the monster it's aimed at (1 to 6), `moon` its moon, `by` who plays it (0 is the near side). With several times in `at`,
 *                   `later(n)` in the page goes on to the n-th: `node scripts/art/gallery/spells.mjs` makes sheets of many
 *                   With `effect`, one of the kinds in `src/client/effects.ts`, it's that, from the monster `source` to `target` (or its deck or energy).
 *                   With `dies` the one it comes from is destroyed by it
 *                   With the id of a super rare of Neon Outlaws it's their entrance, `by` this side, in the dock or on the moon `zone`
 *                   With `dark=<turns>` Dr. Mofu's moon is up and the storm is there, in both views. Zone 2 is that moon. `fx=moonrise` and `fx=moonfall` show it come and go
 *   ?view=shapes    everything the effects are made of (`src/client/spellShapes.ts`), `across` in a row
 *   ?view=cards     cards at the size `scale` (0.42 is the hand, 1.6 the largest). With `worn=<monster>` Gear is shown as on whoever wears it
 *   ?view=symbols   the signs of the centuries, large and as small as they get on cards
 *   ?view=backs     all three card backs. Use back=meridian, tide or vesper in any other view to try one.
 *   ?view=showcase  creatures in rows, `across` in each, as if on a plinth. `turn` in degrees (one, or one for each), `up` how high the camera is
 *   ?view=sheet     everything about one creature: front, three quarters, side and back, then as the match's camera sees it, a close-up,
 *                   its silhouette and its bare form. `light=neutral` for white light, also in the showcase, and `bare=1` for all of them without paint
 *   ?view=lobby     the café without guests
 *   ?view=booster   opening a booster with `ids` in it, from `kind`. Space is pressed at each of the seconds in `press` (it opens the pack, then
 *                   turns the next card), and the picture is taken `after` that many seconds. `forward()` in the page goes on from there
 *   ?view=parcel    unpacking a piece of furniture, `kind`, with `press` and `after` like the booster. Space is pressed at 1 second if `press` isn't given
 * `ids=monsters`, `gear` or `all` stands for all of them. Without `view` it's the table.
 */
import { Container3D, FlatMaterial, Material3D, Vector3, View3D, type Mesh3D } from "@pixi/3d";
import { BloomEffect } from "@pixi/3d/extras";
import { Graphics, Sprite } from "pixi.js";
import { FURNITURE } from "../../../src/shared/furniture.js";
import { createUnpacking } from "../../../src/client/unpacking.js";
import { CARDS, CENTURIES } from "../../../src/shared/cards.js";
import type { Match, Monster } from "../../../src/shared/rules.js";
import { cardBack, createBooster } from "../../../src/client/booster.js";
import { BACKS } from "../../../src/client/cardBack.js";
import type { BoosterKind } from "../../../src/shared/collection.js";
import { CARD_HEIGHT, CARD_WIDTH, createCardArt } from "../../../src/client/cardArt.js";
import { NEUTRAL, SHOWCASE, light } from "../../../src/client/lights.js";
import { buildModel } from "../../../src/client/models.js";
import { loadCreature } from "../../../src/client/creatures.js";
import { createScene } from "../../../src/client/scene.js";
import { drawSetSymbol } from "../../../src/client/setSymbol.js";
import { DEATH, FLIGHT, type EffectKind } from "../../../src/client/effectPlan.js";
import { castOf, lookOf } from "../../../src/client/spellLooks.js";
import { SHAPES, TINTED, trianglesOf, type ShapeId } from "../../../src/client/spellShapes.js";
import { createStage } from "../../../src/client/spellStage.js";
import { COLORS, label, loadFont, sideColor } from "../../../src/client/theme.js";

const query = new URLSearchParams(location.search);
/** The form itself without paint, every triangle flat: what was sculpted, and nothing else. */
const clay = () => new Material3D({ baseColor: 0xa39cb4, roughness: 0.8, extraBits: [{ name: "clay", attributes: { aColor1: "float32x4" }, gl: { vertex: { beforeTransform: "if (aColor1.w > 1.5 / 255.0 && aColor1.w < 2.5 / 255.0) { position.xyz = vec3(0.0); }" }, fragment: { material: "normal = normalize(cross(dFdx(vPosition), dFdy(vPosition)));" } } }] });
const view = query.get("view") ?? "table";
const all = Object.values(CARDS);
const kinds: Record<string, () => string[]> = {
  monsters: () => all.filter(({ type }) => type === "monster").map(({ id }) => id), gear: () => all.filter(({ type }) => type === "gear").map(({ id }) => id), all: () => all.map(({ id }) => id),
};
const wanted = query.get("ids") ?? "";
const ids = kinds[wanted]?.() ?? wanted.split(",").filter(Boolean);
await loadFont();
const scene = await createScene();
const { app } = scene;
/** Plays an effect, once the scene has settled. */
let start: (() => void) | null = null;
let started = -1;
const art = createCardArt(app);
scene.layBacks(art);
const wearer = query.get("worn");
await (art as any).ready?.([...(wearer ? [wearer] : []), ...ids.flatMap((entry) => entry.split(/[+ ]/))].filter((id) => CARDS[id]));

if (view === "cards") {
  scene.view.visible = false;
  const scale = Number(query.get("scale") ?? 0.6), gap = 12, w = 300 * scale + gap, h = (wearer ? 640 : 416) * scale + gap;
  const across = Math.floor((app.screen.width - gap) / w);
  const groups = ids.map((entry) => entry.split(/[+ ]/).filter((id) => CARDS[id])).filter((group) => group.length > 0);
  groups.forEach((group, i) => {
    const x = gap + w * (i % across), y = gap + h * Math.floor(i / across);
    const card = art.view(wearer ?? group[0]);
    card.scale.set(scale);
    if (wearer) { // bottom-most slip first, then each upper slip, then the card on top
      const slips = group.map((id) => art.gearSlip(id));
      let offset = 0;
      for (const slip of slips) {
        slip.scale.set(scale);
        slip.position.set(x, y + 416 * scale + offset);
        offset += slip.tall * scale;
      }
      for (let k = slips.length - 1; k >= 0; k--) { app.stage.addChild(slips[k]); }
    }
    card.position.set(x + (300 * scale) / 2, y + (416 * scale) / 2);
    app.stage.addChild(card);
  });
} else if (view === "backs") {
  scene.view.visible = false;
  const column = app.screen.width / BACKS.length, scale = Math.min(column / 338, app.screen.height / 500);
  BACKS.forEach((back, i) => {
    const x = column * (i + 0.5), y = app.screen.height / 2;
    const card = new Sprite({ texture: art.photo(cardBack(0x574975, back), CARD_WIDTH, CARD_HEIGHT, 2), anchor: 0.5, scale });
    card.position.set(x, y - 20 * scale);
    const name = label(back[0].toUpperCase() + back.slice(1), 19 * scale, { fill: COLORS.text });
    name.anchor.set(0.5);
    name.position.set(x, y + 216 * scale);
    app.stage.addChild(card, name);
  });
} else if (view === "symbols") {
  scene.view.visible = false;
  CENTURIES.forEach(({ id }, i) => {
    let y = 100;
    for (const size of [140, 48, 23, 10]) {
      app.stage.addChild(drawSetSymbol(new Graphics().roundRect(20 + i * 170, y - size * 0.6, 160, size * 1.2, 8).fill(COLORS.panel), id, 100 + i * 170, y, size, 0xffad9d, COLORS.panel));
      y += size * 0.6 + 50;
    }
  });
} else if (view === "booster" || view === "parcel") {
  scene.setMode("lobby");
  scene.arrive();
  const show = view === "booster" ? createBooster(art, { again: () => {}, turned: () => {}, done: () => {} }) : createUnpacking(app, { again: () => {}, done: () => {} });
  const { width, height } = app.screen, scale = Math.max(0.5, Math.min(1.7, Math.min(width / 1180, height / 720)));
  show.root.scale.set(scale);
  app.stage.addChild(show.root);
  show.layout(width / scale, height / scale, scale);
  if ("ready" in show) { const kind = query.get("kind") ?? "sofa"; show.show(FURNITURE[kind] ? kind : "sofa", 1, 1000); } else { show.show((query.get("kind") ?? "cindra") as BoosterKind, ids.map((card, i) => ({ card, copy: { id: i, grade: 9, graded: false } })), Object.fromEntries(ids.map((id, i) => [id, 1 + (i % 2)])), true); }
  let presses = (query.get("press") ?? (view === "parcel" ? "1" : "")).split(",").filter(Boolean).map(Number), at = 0;
  /** Lets it go on for so many seconds, in even steps, whatever this computer can draw. */
  const forward = (seconds: number, press = false) => {
    if (press) { show.press(); }
    for (let left = Math.round(seconds * 60); left > 0; left--) {
      at += 1 / 60;
      if (presses.length && at >= presses[0]) { presses = presses.slice(1); show.press(); }
      show.tick(1 / 60);
    }
  };
  /** Another piece of furniture, from the start. */
  const unpack = (kind: string) => { if ("ready" in show) { presses = [1]; at = 0; show.show(kind, 1, 1000); } };
  forward(Number(query.get("after") ?? 0.5));
  Object.assign(globalThis, { forward, unpack, app });
} else if (view === "table" || view === "spell") {
  scene.setMode("match");
  const cast = ids.length ? ids : ["vitrix-heron", "cindra-m1", "vitrix-m4", "mosshara-m4", "nocthra-m4", "cindra-m6"];
  // 0 and 1 are the moons, -1 the docks
  const zones = (query.get("zones") ?? "").split(",").filter(Boolean).map(Number);
  const monsters = cast.map((card, i) => ({
    id: i + 1, card, owner: i < cast.length / 2 ? 0 : 1, zone: zones[i] ?? [0, 0, -1][i % 3], power: CARDS[card].power, damage: 0, tired: i % 3 === 2, pinned: false, shielded: i === 1,
  })) as unknown as Monster[];
  const side = (planets: string[]) => ({ planets, deck: Array(18).fill(""), hand: [], looking: [], energies: Array.from({ length: 12 }, (_, i) => `${planets[i % 2]}-e${1 + (i % 4)}`), pile: [], energy: 4, score: 2, lost: "", looks: {} });
  const dark = { holder: 0, heldAtStart: 0, shadow: 0, reign: Number(query.get("dark") ?? 0) };
  const match = {
    round: 3, turn: 0, first: 0, sudden: false, winner: -1, winMoon: -1, nextId: 99, sides: [side(["cindra", "vitrix"]), side(["mosshara", "nocthra"])],
    moons: [{ holder: 1, heldAtStart: 1, shadow: 0, reign: 0 }, { holder: 0, heldAtStart: 0, shadow: 0, reign: 0 }, ...(query.has("dark") ? [dark] : [])], monsters, gears: [], showdown: null,
  } as unknown as Match;
  (match.sides as any)[0].pile = [0, 1, 2, 3, 4]; (match.sides as any)[1].pile = [0, 1, 2];
  scene.sync(match, 0, (m) => m.owner === 0 && !m.tired);
  scene.arrive();
  const effects: Record<string, () => void> = {
    hit: () => { scene.hit(4, 5, false); scene.hit(5, 2, false); },
    block: () => scene.block(2),
    capture: () => scene.celebrate(0, sideColor(true)),
    defeat: () => scene.sync({ ...match, monsters: monsters.filter(({ id }) => id !== 4 && id !== 1) }, 0, () => false),
    swarm: () => scene.swarm(1, [4, 5].map((id) => ({ id, land: () => scene.hit(id, 3, false) }))),
    // the strike comes a moment after the monster is gone from the match, as in the game
    deny: () => { scene.deny(4, 0, () => scene.hit(4, 5, true)); scene.sync({ ...match, monsters: monsters.filter(({ id }) => id !== 4) }, 0, () => false); },
    thunder: () => { scene.thunder(4, () => scene.hit(4, 5, true)); scene.sync({ ...match, monsters: monsters.filter(({ id }) => id !== 4) }, 0, () => false); },
    sever: () => { scene.sever([4, 5], () => { scene.hit(4, 5, true); scene.hit(5, 5, true); }); scene.sync({ ...match, monsters: monsters.filter(({ id }) => id !== 4 && id !== 5) }, 0, () => false); },
    finisher: () => scene.startFinisher({ ...match, winner: 0, winMoon: query.has("dark") ? 2 : 0 }),
    moonrise: () => scene.sync({ ...match, moons: [...match.moons, dark] }, 0, () => false),
    moonfall: () => scene.sync({ ...match, moons: match.moons.slice(0, 2), monsters: monsters.filter(({ zone }) => zone !== 2) }, 0, () => false),
  };
  start = effects[query.get("fx") ?? ""] ?? null;
  const kind = query.get("effect") as EffectKind | null;
  if (view === "spell" && kind) {
    const source = Number(query.get("source") ?? 4), target = Number(query.get("target") ?? 1), wait = query.has("dies") ? DEATH : 0, gain = kind === "cards" || kind === "look" ? { deck: 0 } : kind === "energy" ? { energy: 0 } : null;
    start = () => {
      scene.effect({ kind, seat: 0, from: { monster: source }, to: gain ?? { monster: target }, start: wait, land: wait + FLIGHT, count: gain ? 2 : 1, event: null! }, () => null, () => {
        if (kind === "hurt" || kind === "destroyed") { scene.hit(target, 3, kind === "destroyed"); } else if (kind === "blocked") { scene.block(target); }
      });
      const gone = [...(wait ? [source] : []), ...(kind === "destroyed" ? [target] : [])];
      if (gone.length) { scene.sync({ ...match, monsters: monsters.filter(({ id }) => !gone.includes(id)) }, 0, () => false); }
    };
  } else if (view === "spell" && CARDS[query.get("id")!]?.type === "monster") {
    // the entrance of a super rare, into the dock or to `target`, a moon
    const card = query.get("id")!, owner = Number(query.get("by") ?? 0);
    const raised = Number(query.get("zone") ?? -1) === 2 && match.moons.length < 3 ? [dark] : [];
    start = () => { scene.announce(card, owner); scene.sync({ ...match, moons: [...match.moons, ...raised], monsters: [...monsters, { ...monsters[0], id: 50, card, owner, zone: Number(query.get("zone") ?? -1), power: CARDS[card].power, shielded: false }] }, 0, () => false); };
    void loadCreature(card);
  } else if (view === "spell") {
    const look = lookOf(query.get("id")), { aim } = CARDS[look.card], by = Number(query.get("by") ?? 0), foe = aim.startsWith("enemy") ? 1 - by : by;
    const target = aim === "table" || aim === "moon" ? undefined : Number(query.get("target") ?? monsters.find((m) => m.owner === foe && m.zone === 0)?.id), moon = aim === "moon" ? Number(query.get("moon") ?? 0) : undefined;
    const there = look.scope === "fight" || /showdown/.test(CARDS[look.card].effect) ? { ...match, showdown: { moon: 0 } } as Match : match;
    const hurt = /damage|estroy/.test(CARDS[look.card].effect) ? monsters.filter((m) => m.owner !== by && m.zone === 0) : [];
    start = () => {
      const events = hurt.map((m) => ({ type: "damage", monster: m.id, amount: 2 }) as const), cast = castOf(look, { seat: by, monster: target, moon }, [...events], there);
      scene.spell(look, cast);
      for (const { monster, amount } of events.slice(0, target !== undefined && look.card !== "cindra-chain" ? 1 : 9)) { scene.hit(monster, amount, false); }
    };
  }
} else if (view === "shapes") {
  scene.view.visible = false;
  const stage = new View3D({ autoResize: true, eventMode: "none" }), names = Object.keys(SHAPES) as ShapeId[], across = Number(query.get("across") ?? 16), rows = Math.ceil(names.length / across);
  app.stage.addChildAt(stage, 0);
  const show = createStage({ world: stage.root, quake() {}, foot: () => null, tall: () => 0 });
  show.open(new Vector3(), (s) => names.forEach((id, i) => {
    s.put(id, 0x9b6bff, 0, 99, ({ node }) => { node.position.set((i % across - (across - 1) / 2) * 1.25, ((rows - 1) / 2 - Math.floor(i / across)) * 1.25, 0); node.rotation.set(0.4, Number(query.get("turn") ?? 0.35), 0); node.scale = id.startsWith("seal") || ["mandala", "spiral", "wall", "corona", "crescent", "net", "disc"].includes(id) ? 0.5 : id === "bow" ? 0.8 : 1; });
  }));
  show.update(0.01);
  console.info(names.map((id) => `${id} ${trianglesOf(id).positions.length / 9}${TINTED.has(id) ? " tinted" : ""}`).join(", "));
  const tall = Math.max(rows * 1.3, (across * 1.27 * app.screen.height) / app.screen.width);
  stage.camera.fov = 20;
  stage.camera.position.set(0, 0, tall / 2 / Math.tan((10 * Math.PI) / 180));
  stage.camera.lookAt({ x: 0, y: 0, z: 0 });
} else if (view === "showcase" || view === "sheet") {
  scene.view.visible = false;
  const sheet = view === "sheet";
  if (sheet) { ids.length = 1; ids.push(...Array(7).fill(ids[0])); }
  const preset = query.get("light") === "neutral" ? NEUTRAL : SHOWCASE;
  const across = sheet ? 4 : Number(query.get("across") ?? 6), rows = Math.ceil(ids.length / across), up = (Number(query.get("up") ?? 18) * Math.PI) / 180, turns = (query.get("turn") ?? "25").split(",").map((t) => (Number(t) * Math.PI) / 180);
  const stage = new View3D({ autoResize: true, eventMode: "none", passes: [new BloomEffect({ intensity: 0.7, radius: 0.62 })], ...preset.view });
  app.stage.addChildAt(stage, 0);
  light(stage.root, preset);
  // `room` is how tall a place each has
  const high = Number(query.get("room") ?? (sheet ? 1.62 : 1.5)), wide = 1.35;
  ids.forEach((id, i) => {
    const model = buildModel(id), row = Math.floor(i / across), turn = turns[i % turns.length];
    model.position.set((i % across - (Math.min(across, ids.length) - 1) / 2) * wide, ((rows - 1) / 2 - row) * high - 0.52 - (high - 1.5) / 2, 0);
    model.rotation.set(up, 0, 0);
    const stand = new Container3D({ parent: stage.root });
    stand.position.copyFrom(model.position); stand.rotation.set(up, 0, 0);
    model.position.set(0, 0, 0); model.rotation.set(0, query.has("sides") && i >= ids.length / 2 ? -turn - 0.35 : turn, 0);
    stand.addChild(model);
    if (sheet) {
      model.rotation.y = [0, 0.7, Math.PI / 2, Math.PI, 0.35, 0.5, 0.7, 0.7][i];
      if (i === 4) { stand.rotation.x = 0.95; stand.position.y += 0.3; }
      if (i === 5) { stand.scale.set(1.75); stand.position.y -= 1.05; }
    }
    const bare = sheet && i === 6 ? new FlatMaterial({ color: 0xb9a8d8 }) : (sheet && i === 7) || query.has("bare") ? clay() : null;
    if (bare) { void (model as { ready?: Promise<void> }).ready?.then(() => { for (const mesh of model.children) { (mesh as Mesh3D).material = bare; } }); }
  });
  const aspect = app.screen.width / app.screen.height, tall = Math.max(rows * high, (Math.min(across, ids.length) * wide) / aspect);
  stage.camera.fov = 20;
  stage.camera.position.set(0, 0, tall / 2 / Math.tan((10 * Math.PI) / 180) + 0.5);
  stage.camera.lookAt({ x: 0, y: 0, z: 0 });
} else {
  scene.setMode("lobby");
  scene.arrive();
}

let time = 0;
if (view === "spell") {
  // in even steps, so it looks the same on every computer
  const times = (query.get("at") ?? "0.4").split(",").map(Number), step = () => { scene.update(1 / 60, null); time += 1 / 60; };
  /** Goes on to the n-th of the times, and draws it. */
  const later = (n: number) => { for (; time < times[n] - 1 / 120;) { step(); } app.render(); };
  app.ticker.stop();
  // creatures come from files
  await new Promise((done) => setTimeout(done, 700));
  for (let i = 0; i < 240; i++) { step(); }
  time = 0;
  start();
  Object.assign(globalThis, { later, scene });
  later(0);
  document.documentElement.dataset.ready = "true";
} else { app.ticker.add((ticker) => {
  const dt = Math.min(0.1, ticker.deltaMS / 1000);
  time += dt;
  if (view !== "cards" && view !== "showcase") { scene.update(dt, null); }
  if (start && time > 3) {
    if (started < 0) { started = time; start(); }
    if (time < started + Number(query.get("after") ?? 0.3)) { return; }
    app.ticker.stop();
  }
  if (time > Number(query.get("wait") ?? (start ? 3 : 4))) { document.documentElement.dataset.ready = "true"; }
}); }
