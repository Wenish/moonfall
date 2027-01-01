import { Container, Graphics, Rectangle } from "pixi.js";
import { PLANETS, type PlanetId } from "../shared/cards.js";
import { FOES } from "../shared/foes.js";
import type { Place, PlaceKind, RunView } from "../shared/night.js";
import type { CardArt } from "./cardArt.js";
import { drawFlame, drawLine, drawSkull, plane } from "./charmIcons.js";
import { PLACE_NAMES, doing } from "./nightWords.js";
import { audio } from "./sound.js";
import { PALETTE, mixColor as mix } from "./style.js";
import { COLORS, label } from "./theme.js";
import { Button, type Tooltip } from "./widgets.js";

export const PLACES: Record<PlaceKind, { name: string; text: string; color: number }> = {
  fight: { name: PLACE_NAMES.fight, text: "Win it for a card, stardust and coins. What they score, you lose in Light.", color: 0xd9cbf5 },
  elite: { name: PLACE_NAMES.elite, text: "It has a rule of its own. Win for a charm, more stardust and more coins.", color: COLORS.pink },
  boss: { name: PLACE_NAMES.boss, text: "The end of this planet. Win for a strong charm.", color: COLORS.pink },
  trader: { name: PLACE_NAMES.trader, text: "Cards and charms for stardust. You can also have a card taken out of your deck.", color: COLORS.teal },
  campfire: { name: PLACE_NAMES.campfire, text: "Rest for some Light, or engrave a card for good.", color: COLORS.lamp },
  encounter: { name: PLACE_NAMES.encounter, text: "Something is there. You choose what to do.", color: COLORS.violet },
  treasure: { name: PLACE_NAMES.treasure, text: "A charm, just like that.", color: 0xffe2b0 },
};

/** The sign of a place, around (0, 0) and about 28 wide. */
export function drawPlace(g: Graphics, kind: PlaceKind): Graphics {
  const { color } = PLACES[kind], shade = mix(color, PALETTE.void, 0.45);
  if (kind === "fight") {
    for (const side of [1, -1]) {
      plane(g, side > 0 ? color : shade, -10 * side, -13, -5 * side, -11, 8 * side, 5, 5 * side, 8, -11 * side, -8);
      drawLine(g, 0xb4643a, 3, 3 * side, 10, 10 * side, 3);
      drawLine(g, 0x8d7c84, 3, 7.5 * side, 7.5, 11 * side, 11);
    }
  } else if (kind === "elite" || kind === "boss") {
    plane(g, shade, -9, -5, -15, -14, -4, -10);
    plane(g, shade, 9, -5, 15, -14, 4, -10);
    drawSkull(g, [0xffc2e4, color, 0x97276f], 0, 3, 1);
  } else if (kind === "trader") {
    plane(g, shade, -12, -4, 12, -4, 10, 12, -10, 12);
    plane(g, color, -12, -4, 1, -4, 0, 12, -10, 12);
    for (let i = 0; i < 4; i++) { plane(g, i % 2 ? 0xfff6e2 : 0xff4fad, -14 + i * 7, -12, -7 + i * 7, -12, -7 + i * 7, -4, -14 + i * 7, -4); }
    g.star(0, 5, 4, 5.5, 2.2).fill(COLORS.lamp);
  } else if (kind === "campfire") {
    drawLine(g, 0x8a5a3c, 4, -11, 12, 11, 8);
    drawLine(g, 0xb4643a, 4, 11, 12, -11, 8);
    drawFlame(g, [0xffe2b0, 0xffb45e, 0xff5a3c], 0, -3, 1);
  } else if (kind === "encounter") {
    g.moveTo(-6, -6).arc(0, -6, 6.2, Math.PI, 0.9).quadraticCurveTo(0, 2, 0, 5).stroke({ width: 4.4, color, cap: "round", join: "round" });
    g.circle(0, 12, 2.8).fill(color);
  } else {
    plane(g, 0x7a4630, -12, -1, 12, -1, 11, 12, -11, 12);
    plane(g, 0xb4643a, -12, -1, 0, -1, 0, 12, -11, 12);
    plane(g, 0xd98a4e, -12, -2, -9, -10, 9, -10, 12, -2);
    plane(g, color, -3, -4, 3, -4, 3, 4, -3, 4);
    g.circle(0, 0, 1.4).fill(PALETTE.void);
  }
  return g;
}

/** Barista Bot after hours: two lamps for eyes in a dark face. */
function drawNightBarista(g: Graphics, r: number) {
  const s = r / 40;
  plane(g, 0x3a3158, -30 * s, -14 * s, -22 * s, -28 * s, 22 * s, -28 * s, 30 * s, -14 * s, 28 * s, 26 * s, -28 * s, 26 * s);
  plane(g, 0x5a4d86, -30 * s, -14 * s, -22 * s, -28 * s, 0, -28 * s, -4 * s, 26 * s, -28 * s, 26 * s);
  g.roundRect(-22 * s, -14 * s, 44 * s, 26 * s, 9 * s).fill(PALETTE.void);
  for (const side of [-1, 1]) { g.circle(10 * side * s, -1 * s, 9 * s).fill({ color: COLORS.pink, alpha: 0.25 }).circle(10 * side * s, -1 * s, 5 * s).fill(COLORS.pink).circle(9 * side * s, -2.4 * s, 1.8 * s).fill(0xffffff); }
  drawLine(g, 0x8d84b8, 3 * s, 0, -28 * s, 0, -36 * s);
  g.circle(0, -37 * s, 3.4 * s).fill(COLORS.lamp);
  drawLine(g, COLORS.pink, 2 * s, -8 * s, 19 * s, 8 * s, 19 * s);
}

/** An enemy in a round window, `r` in radius. */
export const foePortrait = (art: CardArt, id: string, r: number, rim: number = COLORS.pink) => roundPortrait(art, FOES[id].portrait, r, rim);
/** A monster's picture in a round window, or Barista Bot at night. */
export function roundPortrait(art: CardArt, portrait: string, r: number, rim: number): Container {
  const root = new Container(), back = new Graphics().circle(0, 0, r).fill(mix(rim, PALETTE.void, 0.78));
  root.addChild(back);
  if (portrait === "barista") { const face = new Graphics(); drawNightBarista(face, r); root.addChild(face); } else {
    const picture = art.window(portrait, r * 2), mask = new Graphics().circle(0, 0, r).fill(0xffffff);
    picture.mask = mask;
    root.addChild(picture, mask);
  }
  root.addChild(new Graphics().circle(0, 0, r).stroke({ width: Math.max(2, r * 0.06), color: rim }));
  return root;
}

const RADIUS = 27, BOSS = 54;
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The map of one stop: from left to right, or on a phone held upright from the bottom to the top. `peek` looks at what the other of two does. */
export function createNightMap(art: CardArt, tooltip: Tooltip, go: (lane: number) => void, peek: () => void) {
  const root = new Container(), sky = new Graphics(), ways = new Graphics(), here = new Graphics(), nodes = new Container();
  const title = label("", 30, { fontWeight: "900", stroke: { color: COLORS.space, width: 8 } }), hint = label("", 18, { fill: COLORS.lamp, fontWeight: "800", stroke: { color: COLORS.space, width: 6 } });
  const plain = hint.style.fontSize as number;
  title.anchor.set(0.5);
  hint.anchor.set(0.5);
  const watch = new Button("Watch", 104, 42, "quiet", () => peek());
  root.addChild(sky, ways, here, nodes, title, hint, watch);
  /** What to do, or whom it waits for. */
  function say() {
    if (!view) { return; }
    const { roads, way, votes, names, seat, crew } = view, other = names[1 - seat] ?? "", own = votes[seat] ?? -1, theirs = votes[1 - seat] ?? -1;
    // nothing can be done here until the other one is through
    const waits = !view.over && crew.length > 1 && seat !== -1 && !roads.length && !view.task;
    hint.text = view.over ? "" : waits ? `${other} ${doing(view, 1 - seat).text}`
      : !roads.length ? ""
      : seat === -1 ? (crew.length > 1 ? "They pick where to go" : `${names[0]} picks where to go`)
      : own !== -1 && theirs !== -1 ? `You want different ways. In ${seconds} s it's where ${seat === 0 ? "you want" : `${other} wants`} to go`
      : own !== -1 ? `Waiting for ${other}… ${seconds} s`
      : theirs !== -1 ? `${other} has picked. Pick the same, or another way… ${seconds} s`
      : roads.length === 1 && way.length === 6 ? "The boss is waiting" : way.length ? "Pick where to go" : "Pick where to go. Every path ends at the boss";
    watch.visible = waits && !!crew[1 - seat].doing;
    const button = watch.visible ? 104 + 14 : 0;
    hint.style.fontSize = plain * (crew.length > 1 ? 1.2 : 1);
    hint.scale.set(1);
    hint.scale.set(Math.min(1, (size.width - 24 - button) / Math.max(1, hint.width)));
    hint.position.set((size.width - button) / 2, size.height - 34);
    watch.position.set(hint.x + hint.width / 2 + 14, hint.y - 21);
  }
  let view: RunView | null = null, drawn = "", size = { width: 1280, height: 640, tall: false }, time = 0, sent = 0;
  /** Where each of two wants to go, and the seconds they have left to agree. */
  const wishes = new Container();
  let seconds = 0;
  let open: { lane: number; ring: Graphics; x: number; y: number }[] = [];

  /** Always the same small irregularity for a place, from -1 to 1. */
  const wobble = (stop: number, step: number, lane: number, axis: number) => Math.sin(stop * 31.7 + step * 12.9 + lane * 78.2 + axis * 41.3) ** 3;
  function spot(step: number, lane: number) {
    const { width, height, tall } = size, stop = view.stop;
    const boss = step === 6, along = step / 6, off = boss ? 0 : lane - 1;
    if (tall) { return { x: width / 2 + off * width * 0.29 + (boss ? 0 : wobble(stop, step, lane, 0) * 16), y: height - 92 - along * (height - 92 - 134) + (boss ? 0 : wobble(stop, step, lane, 1) * 14) }; }
    const reach = Math.min(1060, width - 190), left = (width - reach) / 2 - 24;
    return { x: left + along * reach + (boss ? 0 : wobble(stop, step, lane, 0) * 16), y: height * 0.53 + off * Math.min(136, height * 0.25) + (boss ? 0 : wobble(stop, step, lane, 1) * 13) };
  }

  function drawSky(planet: PlanetId | null) {
    const { width, height, tall } = size, color = planet ? PLANETS[planet].color : 0xb9b0dc;
    sky.clear();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137.5) % 1000) / 1000, y = ((i * 71.3 + 17) % 100) / 100;
      sky.circle(x * width, y * height, i % 9 ? 1 : 1.8).fill({ color: COLORS.text, alpha: 0.18 + (i % 5) * 0.08 });
    }
    // the planet the way leads to, behind its boss
    const at = spot(6, 1), r = tall ? width * 0.42 : height * 0.46, x = at.x + (tall ? 0 : r * 0.42), y = at.y - (tall ? r * 0.42 : 0);
    for (const [out, alpha] of [[1.6, 0.03], [1.32, 0.05], [1.12, 0.08]]) { sky.circle(x, y, r * out).fill({ color, alpha }); }
    sky.circle(x, y, r).fill({ color: mix(color, PALETTE.void, 0.74), alpha: 0.95 });
    sky.ellipse(x - r * 0.1, y - r * 0.34, r * 0.78, r * 0.1).fill({ color, alpha: 0.12 }).ellipse(x + r * 0.06, y + r * 0.3, r * 0.84, r * 0.15).fill({ color: PALETTE.void, alpha: 0.3 });
    sky.moveTo(x + r * Math.cos(2.4), y + r * Math.sin(2.4)).arc(x, y, r, 2.4, 4.4).stroke({ width: 3, color, alpha: 0.7 });
  }

  /** Dots along a slight bend from one place to the next. */
  function trail(a: { x: number; y: number }, b: { x: number; y: number }, color: number, alpha: number, r: number, from = 0) {
    const length = Math.hypot(b.x - a.x, b.y - a.y), nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length, bend = Math.sin(a.x + b.y) * 9;
    for (let d = RADIUS + 9 + from; d < length - RADIUS - 6; d += 12) {
      const t = d / length, side = Math.sin(t * Math.PI) * bend;
      ways.circle(a.x + (b.x - a.x) * t + nx * side, a.y + (b.y - a.y) * t + ny * side, r).fill({ color, alpha });
    }
  }

  function node(place: Place, step: number, state: "past" | "here" | "open" | "ahead" | "missed", boss: string) {
    const { kind, lane } = place, { x, y } = spot(step, lane), plate = new Container({ x, y }), { color, name, text } = PLACES[kind];
    const lit = state !== "missed", r = kind === "boss" ? BOSS : RADIUS;
    if (kind === "boss") { plate.addChild(foePortrait(art, boss, BOSS, state === "open" ? COLORS.lamp : COLORS.pink)); } else {
      const back = new Graphics().circle(0, 0, r).fill(mix(color, PALETTE.void, 0.84)).stroke({ width: state === "open" ? 3 : 2, color: state === "open" ? COLORS.lamp : state === "past" || state === "here" ? COLORS.lampDeep : mix(color, PALETTE.void, 0.45) });
      const sign = drawPlace(new Graphics(), kind);
      sign.scale.set(1.12);
      plate.addChild(back, sign);
    }
    plate.alpha = lit ? (state === "past" ? 0.6 : 1) : 0.3;
    plate.eventMode = "static";
    plate.hitArea = new Rectangle(-r - 12, -r - 12, r * 2 + 24, r * 2 + 24);
    tooltip.attach(plate, () => kind === "boss" ? { title: FOES[boss].name, text: PLACES.boss.text } : { title: name, text });
    if (state === "open") {
      const ring = new Graphics().circle(0, 0, r + 8).stroke({ width: 3, color: COLORS.lamp }).circle(0, 0, r + 13).stroke({ width: 6, color: COLORS.lamp, alpha: 0.2 });
      plate.addChildAt(ring, 0);
      open.push({ lane, ring, x, y });
      view.votes.forEach((lane, who) => {
        if (lane !== place.lane) { return; }
        const own = who === view.seat, words = label(own ? "You" : view.names[who], 15, { fontWeight: "800", fill: COLORS.space }), half = words.width / 2 + 10;
        const flag = new Container({ x: Math.max(half + 6, Math.min(size.width - half - 6, x)), y: y + r + 38 > size.height - 48 ? y - r - 24 : y + r + 24 });
        words.anchor.set(0.5);
        flag.addChild(new Graphics().roundRect(-half, -12, half * 2, 24, 12).fill(own ? COLORS.teal : COLORS.lamp), words);
        wishes.addChild(flag);
      });
      if (view.seat === -1) { nodes.addChild(plate); return; } // only watching
      plate.cursor = "pointer";
      plate.on("pointerover", () => { plate.scale.set(1.1); audio.play("hover"); });
      plate.on("pointerout", () => plate.scale.set(1));
      plate.on("pointertap", () => press(lane));
    }
    nodes.addChild(plate);
  }
  /** Once a second at most: the answer takes a moment. */
  function press(lane: number) {
    if (time - sent < 1) { return; }
    sent = time;
    tooltip.hide();
    audio.play("click");
    go(lane);
  }

  function draw() {
    if (!view) { return; }
    const { stops, stop, way, roads } = view, { planet, steps, boss } = stops[stop], key = JSON.stringify([stop, way, roads, size, view.over, view.votes]);
    say();
    if (key === drawn) { return; }
    drawn = key;
    sent = 0;
    drawSky(planet);
    ways.clear();
    here.clear();
    open = [];
    for (const layer of [nodes, wishes]) { layer.removeFromParent(); for (const child of layer.removeChildren()) { child.destroy({ children: true }); } }
    root.addChildAt(nodes, 3);
    root.addChildAt(wishes, 4);
    // what can still be reached from here
    const ahead = steps.map(() => new Set<number>());
    (way.length ? steps[way.length - 1].find(({ lane }) => lane === way.at(-1)).next : steps[0].map(({ lane }) => lane)).forEach((lane) => ahead[way.length]?.add(lane));
    for (let step = way.length; step < steps.length - 1; step++) { for (const place of steps[step]) { if (ahead[step].has(place.lane)) { place.next.forEach((lane) => ahead[step + 1].add(lane)); } } }
    steps.forEach((row, step) => {
      for (const { lane, next } of row) {
        for (const to of next) {
          const walked = way[step] === lane && way[step + 1] === to, now = step === way.length - 1 && way[step] === lane && roads.includes(to);
          trail(spot(step, lane), spot(step + 1, to), walked || now ? COLORS.lamp : COLORS.violet, walked ? 0.75 : now ? 0.95 : ahead[step].has(lane) || (step === way.length - 1 && way[step] === lane) ? 0.5 : 0.15, walked || now ? 3 : 2.3);
        }
      }
    });
    steps.forEach((row, step) => {
      for (const place of row) {
        const state = step < way.length ? (way[step] !== place.lane ? "missed" : step === way.length - 1 ? "here" : "past") : step === way.length && roads.includes(place.lane) ? "open" : ahead[step].has(place.lane) ? "ahead" : "missed";
        node(place, step, state, boss);
      }
    });
    // your lantern stands where you are
    const at = way.length ? spot(way.length - 1, way.at(-1)) : null;
    if (at) {
      here.circle(at.x, at.y, RADIUS + 26).fill({ color: COLORS.lamp, alpha: 0.08 }).circle(at.x, at.y, RADIUS + 15).fill({ color: COLORS.lamp, alpha: 0.12 }).circle(at.x, at.y, RADIUS + 5).stroke({ width: 3, color: COLORS.lamp });
    }
    title.text = `${["First stop", "Second stop", "Last stop"][stop]}: ${planet ? PLANETS[planet].name : "the Far Moon"}`;
    title.style.fill = planet ? mix(PLANETS[planet].color, 0xffffff, 0.35) : COLORS.text;
    title.position.set(size.width / 2, 30);
    say();
  }

  return {
    root,
    set(next: RunView) { view = next; draw(); },
    layout(width: number, height: number, tall: boolean) { size = { width, height, tall }; draw(); },
    countdown(left: number) { if (left !== seconds) { seconds = left; say(); } },
    /** Goes on where there's only one way, for Space. */
    press() { if (open.length === 1 && view.seat !== -1) { press(open[0].lane); } },
    tick(dt: number) {
      time += dt;
      for (const { ring } of open) { ring.scale.set(CALM ? 1 : 1 + 0.05 * Math.sin(time * 4.5)); ring.alpha = 0.75 + 0.25 * Math.sin(time * 4.5); }
    },
  };
}
