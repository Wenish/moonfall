import { Container3D, FlatMaterial, Mesh3D, Vector3, type RaycastHit3D, type View3D } from "@pixi/3d";
import { Container, Graphics, Point, type Text } from "pixi.js";
import type { FloorState, GuestState, TableState } from "../rooms/schema/LobbyState.js";
import { distance, readPreview, type Place, type Preview, type Spot, type Walker } from "../shared/lobby.js";
import { CARDS, PLANETS, PLANET_IDS } from "../shared/cards.js";
import { isEmote } from "../shared/emotes.js";
import { colorOf, packLook, readLook } from "../shared/look.js";
import { REGULARS, isRegular } from "../shared/regulars.js";
import { silenced } from "./silence.js";
import { applyPose, createPose, ease as soft, poseAt, type Moment, type Pose } from "./avatarMotion.js";
import { createAvatar, restOf, type Avatar } from "./avatars.js";
import { build, buildModel, pair, type Part } from "./models.js";
import { createPackShow, type Face, type PackShow, type Pictures } from "./packShow.js";
import { audio } from "./sound.js";
import { EARSHOT, OTHERS_STEPS } from "./soundConfig.js";
import { mixColor } from "./style.js";
import { COLORS, label } from "./theme.js";

/** Who is on a floor and what they do in every one of them: walking, sitting, talking and playing at tables. The café is in `lobby.ts`, the store and players' rooms in `home.ts`. */

/** Something on a floor a guest can walk up to and use. */
export type Target = { kind: "table"; table: number } | { kind: "cashier" } | { kind: "grader" } | { kind: "coffee" } | { kind: "bin" } | { kind: "lesson" } | { kind: "tactics" } | { kind: "lift" } | { kind: "gate" }
  /** In rooms: a seat, a lamp of your own, and to stand up. In the store: something to buy, and the counter with the catalog. */
  | { kind: "seat"; piece: string } | { kind: "lamp"; piece: string } | { kind: "up" } | { kind: "ware"; piece: string } | { kind: "counter" };

/** Where someone sits, and which way they look. */
export interface Chair extends Spot { heading: number; }

/** The floor they're on. */
export interface Ground {
  place(): Place;
  /** Where a table stands, how it's turned and how large it is, or null while there's none with this number. */
  table(index: number): (Spot & { turn: number; scale: number }) | null;
  chair(table: number, chair: number): Chair | null;
  /** How far a spot is from a table, `Infinity` out of reach. */
  away(table: number, spot: Spot): number;
  /** What someone sits on who isn't at a table. */
  seat?(s: GuestState): (Chair & { height: number }) | null;
  /** Can't walk right now, and looks to the back. */
  held?(s: GuestState): boolean;
  /** Turns to the viewer when standing still. */
  faces?(guest: Guest): boolean;
  /** Where their name goes, if it isn't over their head. */
  nameAt?(guest: Guest, s: GuestState): { x: number; y: number; z: number } | null;
  /** Draws what else they have with them. */
  dress?(guest: Guest, s: GuestState, time: number): void;
}
/** How high the café's stools are, and the barista on one: it has no legs that hang down. */
const STOOL = 0.285, CHAIR_HEIGHT = 0.2;

export const INK = 0x1a1326, CREAM = 0xe9dff2;
const DARK = 0x2a1f3d;

/** A number of their own for everyone, so they don't breathe or blink in step. */
const seedOf = (name: string) => ([...name].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 9973, 7) % 97) / 9.7;
/** What they wear on top gives their words a color, light enough to read on the dark panels. */
function voiceOf({ look }: Avatar): number {
  const color = colorOf(look.wear.top, "primary"), light = (0.3 * (color >> 16) + 0.59 * ((color >> 8) & 255) + 0.11 * (color & 255)) / 255;
  return light < 0.5 ? mixColor(color, 0xffffff, Math.min(0.55, (0.5 - light) * 1.4)) : color;
}

/** The colors of the two chairs' mugs, which stand for their sides. */
const CHAIR_COLORS = [COLORS.pink, COLORS.teal];

/** A match in miniature on the table: hands and deck, a pawn for each monster, and a glow around moons that are held. */
function previewParts({ hands, moons, pieces }: Preview): Part[] {
  const parts: Part[] = [["box", 0x241a38, [0, 0.49, 0], [0.09, 0.07, 0.12]], ["box", COLORS.lamp, [0, 0.528, 0], [0.05, 0.006, 0.08], undefined, 0.8]];
  hands.forEach((count, chair) => {
    const shown = Math.min(5, count);
    for (let i = 0; i < shown; i++) {
      const middle = i - (shown - 1) / 2, side = chair ? 1 : -1;
      parts.push(["box", i % 2 ? 0xd8c8e8 : CREAM, [side * (0.415 - Math.abs(middle) * 0.012), 0.465 + i * 0.006, middle * 0.055 - 0.03], [0.13, 0.008, 0.085], [0, side * -middle * 0.16, 0]]);
      parts.push(["box", CHAIR_COLORS[chair], [side * (0.415 - Math.abs(middle) * 0.012), 0.47 + i * 0.006, middle * 0.055 - 0.03], [0.07, 0.006, 0.04], [0, side * -middle * 0.16, 0], 0.6]);
    }
  });
  const along = (moon: number) => [-0.17, 0.17, 0][moon];
  if (moons.length > 2) { parts.push(["ball", 0x8a4dff, [0, 0.465, 0], [0.1, 0.05, 0.1], undefined, 1.2]); } // Dr. Mofu's, seen from across the room
  moons.forEach((chair, i) => {
    if (chair !== -1) { parts.push(["ring", CHAIR_COLORS[chair], [0, 0.47, along(i)], i === 2 ? [0.16, 0.3, 0.16] : [0.22, 0.3, 0.22], undefined, 1.5]); }
  });
  const taken: Record<string, number> = {};
  for (const { chair, zone, planet, cost } of pieces) {
    const slot = taken[`${chair}/${zone}`] ??= 0;
    if (slot > 3) { continue; }
    taken[`${chair}/${zone}`]++;
    const side = chair ? 1 : -1, size = 0.066 + cost * 0.004, color = PLANETS[PLANET_IDS[planet]]?.color ?? COLORS.lamp;
    const x = zone === -1 ? 0.3 : 0.14 + (slot >> 1) * 0.085;
    const z = zone === -1 ? slot * 0.085 - 0.2 : along(zone) + (slot % 2 ? 0.045 : -0.045);
    parts.push(["cone", color, [side * x, 0.455 + size * 0.7, z], [size * 1.2, size * 1.4, size * 1.2]]);
    parts.push(["ball", color, [side * x, 0.455 + size * 1.5, z], [size, size, size], undefined, 0.5]);
  }
  return parts;
}

/** The button over a table to watch its match: a round badge, and the eye on it, which blinks. */
const BADGE: Part[] = [
  ["tube", DARK, [0, 0, 0], [0.54, 0.05, 0.54], [Math.PI / 2, 0, 0]],
  ["ring", COLORS.lamp, [0, 0, 0.01], [0.56, 0.6, 0.56], [Math.PI / 2, 0, 0], 1.3],
];
const EYE: Part[] = [
  ["ball", CREAM, [0, 0, 0.03], [0.32, 0.23, 0.05], undefined, 0.7],
  ...pair((s) => ["cone", CREAM, [s * 0.15, 0, 0.03], [0.15, 0.12, 0.04], [0, 0, -s * Math.PI / 2], 0.7]),
  ["ball", COLORS.teal, [0, 0, 0.06], [0.17, 0.17, 0.05], undefined, 0.9],
  ["ball", INK, [0, 0, 0.09], [0.09, 0.09, 0.03]],
  ["ball", CREAM, [0.03, 0.035, 0.11], [0.035, 0.035, 0.02], undefined, 1.2],
];

/** How someone sits: leaning in while it's their move, with a hop as it starts. */
interface Mood { lean: number; hop: number; active: boolean; }
const calm = (): Mood => ({ lean: 0, hop: 0, active: false });

/** Something said, or the dots of someone writing. Its origin is the middle of its lower edge. */
interface Bubble {
  node: Container;
  width: number;
  height: number;
  /** When it's gone, in `performance.now()` time: it also passes while the café isn't drawn. */
  until: number;
  /** 0 to 1, how far it has popped up. */
  grown: number;
}
/** How many things one guest said stay up (2 on phones), and the space between them. */
const MAX_BUBBLES = 3, BUBBLE_GAP = 5;
const ONLY_EMOJI = /^(?:\p{Extended_Pictographic}[\u200d\ufe0f\p{Emoji_Modifier}]*){1,3}$/u;

export interface Guest {
  /** What they said, oldest first, and the tail that points at them. */
  speech: Container;
  tail: Graphics;
  bubbles: Bubble[];
  dots: Bubble | null;
  /** How far the bubbles moved up to make room for others'. */
  lift: number;
  /** 1 just after saying something: they hop. */
  talk: number;
  mood: Mood;
  node: Container3D;
  /** Moves inside `node`: hops and whirls. The character is in it. */
  body: Container3D;
  avatar: Avatar;
  /** What they wear, as it is in the state. */
  worn: string;
  moment: Moment;
  pose: Pose;
  /** How far they lean forward for a moment, set by whatever they do. */
  bow: number;
  /** How high what they sit on is. */
  seat: number;
  /** Counts up with each thing they said without words. */
  emotes: number;
  name: Text;
  called: string;
  turn: number;
  /** The booster they're opening, once they did that here. */
  show: PackShow | null;
}

export function createGuests(view: View3D, root: Container3D, ground: Ground, tableCount: number) {
  /** Names and notes, drawn in the interface's units. */
  const labels = new Container({ eventMode: "none" });
  /** Tails go behind all bubbles, so they never cross what someone else said. */
  const tails = new Container({ zIndex: 1 }), speeches = new Container({ zIndex: 2 });
  labels.sortableChildren = true;
  labels.addChild(tails, speeches);
  let size = { width: 1280, height: 720 }, zoom = 1;
  let pictures: Pictures | null = null;
  /** How loud something is from where you are. Nothing on the floor is heard from a match. */
  const loud = (at: Spot) => (labels.visible ? Math.max(0, 1 - distance(me, at) / EARSHOT) : 0);

  const note = (size: number, fill = COLORS.text) => {
    const text = label("", size, { fontWeight: "800", fill, align: "center", stroke: { color: COLORS.space, width: 6 } });
    text.anchor.set(0.5, 1);
    labels.addChild(text);
    return text;
  };
  const tables = Array.from({ length: tableCount }, () => {
    const model = buildModel("room-table"), bot = buildModel("room-barista");
    bot.scale = 0.85;
    model.visible = bot.visible = false;
    root.addChild(model, bot);
    return { model, bot, mood: calm(), text: note(15), shown: "", preview: null as Container3D | null, regular: "", guest: null as Guest | null };
  });
  const badge = new Container3D({ parent: root });
  const eye = build(EYE);
  badge.addChild(build(BADGE), eye);
  for (const mesh of [...eye.children, ...badge.children[0].children] as Mesh3D[]) { mesh.castShadow = false; }
  badge.rotation.x = -0.6;
  /** The table it's over, how far it has popped up, and whether the mouse is on it. */
  let badgeTable = -1, badgeSize = 0, pointed = false;

  const hoop = (color: number, size: number) => {
    const mesh = build([["hoop", color, [0, 0.03, 0], [size, 1, size], undefined, 1.6]]).children[0] as Mesh3D;
    root.addChild(mesh);
    return mesh;
  };
  const mine = hoop(COLORS.teal, 0.6), marker = hoop(COLORS.teal, 0.36);
  const blob = new FlatMaterial({ baseColor: COLORS.teal, alphaMode: "blend", alpha: 0.25 });
  const glow = build([["tube", COLORS.teal, [0, 0.025, 0], [0.56, 0.006, 0.56]]]).children[0] as Mesh3D;
  glow.material = blob;
  root.addChild(glow);

  const guests = new Map<string, Guest>();
  const me: Walker = { x: 0, z: 1, dx: 0, dz: 0, goal: null };
  let state: FloorState | null = null;
  let myId = "";
  /** Seconds since my guest last moved by itself. */
  let still = 0;
  let time = 0;
  const scratch = new Vector3(), screen = new Point(), hits: RaycastHit3D[] = [], fewMoves = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const self = () => state?.guests.get(myId);
  const seated = () => (self()?.table ?? -1) !== -1;

  /** The nearest table within reach that suits, or -1. */
  function nearestTable(suits: (table: TableState) => boolean): number {
    if (!self() || seated()) { return -1; }
    let best = -1, far = Infinity;
    state.tables.forEach((table, i) => {
      const away = ground.table(i) && suits(table) ? ground.away(i, me) : Infinity;
      if (away < far) { best = i; far = away; }
    });
    return best;
  }

  /** The table close by where a match can be watched, or -1. */
  function watchable(): number {
    return nearestTable(({ status, preview }) => status === "playing" && preview !== "");
  }

  /** Moves a sitting body: `rest` is how high it is otherwise. */
  function sit(body: Container3D, mood: Mood, active: boolean, rest: number, dt: number) {
    if (active && !mood.active) { mood.hop = 1; }
    mood.active = active;
    mood.hop = Math.max(0, mood.hop - dt * 2.5);
    mood.lean += ((active ? 1 : 0) - mood.lean) * (1 - Math.exp(-6 * dt));
    body.position.y = rest + Math.sin(mood.hop * Math.PI) * 0.12;
    body.rotation.x = mood.lean * (0.2 + Math.sin(time * 3.2) * 0.05);
  }

  function updateBadge(dt: number) {
    const table = watchable();
    if (table !== -1) { badgeTable = table; }
    badgeSize += ((table === -1 ? 0 : pointed ? 1.18 : 1) - badgeSize) * (1 - Math.exp(-14 * dt));
    badge.visible = badgeTable !== -1 && badgeSize > 0.02;
    if (!badge.visible) { return; }
    const at = ground.table(badgeTable);
    if (!at) { badge.visible = false; return; }
    const { x, z } = at;
    badge.position.set(x, 1.12 + Math.sin(time * 2.4) * 0.03, z);
    badge.scale.set(badgeSize, badgeSize, badgeSize);
    eye.scale.y = time % 3.4 < 0.16 ? 0.12 : 1;
  }

  function place(text: Text, x: number, y: number, z: number) {
    const p = view.worldToScreen(scratch.set(x, y, z), screen);
    text.visible = p !== null && text.text !== "";
    if (p) { labels.toLocal(p, undefined, text.position); }
  }

  function addGuest(name: string, look: string, emotes: number, at: Spot): Guest {
    const node = new Container3D({ parent: root });
    const body = new Container3D({ parent: node }), avatar = createAvatar(readLook(look));
    body.addChild(avatar.node);
    node.position.set(at.x, 0, at.z);
    const speech = new Container(), tail = new Graphics();
    tails.addChild(tail);
    speeches.addChild(speech);
    return { speech, tail, bubbles: [], dots: null, lift: 0, talk: 0, node, body, avatar, worn: look, pose: createPose(), bow: 0, seat: 0, emotes, mood: calm(), name: note(16), called: name, turn: 0, show: null,
      moment: { time: 0, seed: seedOf(name), gait: 0, stride: 0, sit: 0, turning: 0, emote: null, since: 1, hand: null, reach: 0, hold: 0, up: 0.12, calm: fewMoves } };
  }
  function removeGuest(id: string) {
    const guest = guests.get(id);
    guest.show?.destroy();
    guest.avatar.destroy();
    guest.node.destroy({ children: true });
    guest.name.destroy();
    guest.speech.destroy({ children: true });
    guest.tail.destroy();
    guests.delete(id);
  }

  const speechColor = (id: string, guest: Guest) => (id === myId ? COLORS.teal : voiceOf(guest.avatar));

  function addBubble(guest: Guest, content: Container, color: number, until: number): Bubble {
    const width = Math.max(44, content.width + 28), height = content.height + 16;
    const node = new Container({ scale: 0 });
    node.addChild(new Graphics().roundRect(-width / 2, -height, width, height, Math.min(18, height / 2)).fill(CREAM).stroke({ width: 3, color }));
    content.position.set(0, -height / 2);
    node.addChild(content);
    guest.speech.addChild(node);
    return { node, width, height, until, grown: 0 };
  }

  function addDots(guest: Guest, color: number): Bubble {
    const dots = new Container();
    for (const x of [-11, 0, 11]) { dots.addChild(new Graphics({ x }).circle(0, 0, 3.5).fill(0x6e5a78)); }
    return addBubble(guest, dots, color, Infinity);
  }

  /** Puts everyone's bubbles over their heads. Where they'd cover each other, those of who stands further back move up. */
  function updateSpeech(dt: number) {
    const now = performance.now();
    const placed: { left: number; right: number; top: number; bottom: number }[] = [];
    const speakers: [string, Guest][] = [];
    for (const [id, guest] of guests) {
      const { bubbles } = guest;
      while (bubbles.length && (bubbles[0].until <= now || bubbles.length > (zoom > 1.2 ? 2 : MAX_BUBBLES))) { bubbles.shift().node.destroy({ children: true }); }
      const typing = id !== myId && !!state?.guests.get(id)?.typing && !silenced(state.guests.get(id)!.name);
      if (typing && !guest.dots) { guest.dots = addDots(guest, speechColor(id, guest)); }
      if (!typing && guest.dots) { guest.dots.node.destroy({ children: true }); guest.dots = null; }
      guest.speech.visible = guest.tail.visible = guest.name.visible && (bubbles.length > 0 || guest.dots !== null);
      if (guest.speech.visible) { speakers.push([id, guest]); } else { guest.lift = 0; }
    }
    speakers.sort(([a, { name: one }], [b, { name: other }]) => Number(b === myId) - Number(a === myId) || other.y - one.y);
    for (const [id, guest] of speakers) {
      const { name, tail, dots } = guest;
      const column = dots ? [...guest.bubbles, dots] : [...guest.bubbles];
      const width = Math.max(...column.map((b) => b.width));
      let height = column.reduce((sum, b) => sum + b.height + BUBBLE_GAP, 0);
      const tip = { x: name.x, y: name.y - name.height - 1 };
      const x = Math.max(width / 2 + 10, Math.min(size.width - width / 2 - 10, tip.x));
      const start = Math.min(tip.y - 11, size.height - 180);
      const box = { left: x - width / 2 - 4, right: x + width / 2 + 4, top: 0, bottom: start };
      for (;;) {
        box.top = box.bottom - height;
        const other = placed.find((o) => o.left < box.right && o.right > box.left && o.top < box.bottom && o.bottom > box.top);
        if (!other) { break; }
        box.bottom = other.top - 4;
      }
      // no room up there: the oldest go early
      while (box.bottom - height < 10 && column.length > 1) {
        height -= column.shift().height + BUBBLE_GAP;
        const old = guest.bubbles.shift();
        old.node.destroy({ children: true });
      }
      box.bottom = Math.max(box.bottom, height + 10);
      box.top = box.bottom - height;
      placed.push(box);
      guest.lift += (start - box.bottom - guest.lift) * (1 - Math.exp(-12 * dt));
      const bottom = start - guest.lift;

      let above = 0;
      for (const b of [...column].reverse()) {
        const fresh = b.grown === 0;
        b.grown = Math.min(1, b.grown + dt * 5);
        const y = bottom - above;
        // a new one appears in place, and pushes the older ones up
        b.node.position.set(x, fresh ? y : y + (b.node.y - y) * Math.exp(-14 * dt));
        b.node.scale.set(b.grown + Math.sin(b.grown * Math.PI) * 0.22);
        b.node.alpha = Math.min(1, (b.until - now) / 400);
        above += b.height + BUBBLE_GAP;
      }
      dots?.node.children[1].children.forEach((dot, i) => { dot.y = Math.min(0, Math.sin(time * 7 - i * 0.9)) * 5; });
      const last = column[column.length - 1];
      const base = Math.max(x - last.width / 2 + 18, Math.min(x + last.width / 2 - 18, tip.x));
      tail.clear().poly([base - 8, bottom - 1, base + 8, bottom - 1, tip.x, tip.y]).fill(speechColor(id, guest));
      tail.alpha = last.node.alpha * last.grown;
    }
  }

  function moveMe(dt: number) {
    const server = self();
    if (!server || server.away) { me.goal = null; return; }
    if (seated()) { me.x = server.x; me.z = server.z; me.goal = null; return; }
    // they get up once the server says so, and go on to where they wanted
    if (server.seat) { me.x = server.x; me.z = server.z; return; }
    if (ground.held?.(server)) {
      const pull = 1 - Math.exp(-10 * dt);
      me.x += (server.x - me.x) * pull;
      me.z += (server.z - me.z) * pull;
      return;
    }
    const moving = me.dx || me.dz || me.goal;
    ground.place().step(me, dt);
    still = moving ? 0 : still + dt;
    // the server is a moment behind while walking, so only a large gap is a mistake then
    const gap = distance(me, server);
    const pull = gap > 2 ? 1 : 1 - Math.exp(-dt * (still > 0.3 ? 8 : gap > 0.9 ? 3 : 0));
    me.x += (server.x - me.x) * pull;
    me.z += (server.z - me.z) * pull;
  }

  function animate(id: string, guest: Guest, dt: number) {
    const s = state.guests.get(id);
    const { node, body, avatar, moment, mood } = guest;
    const chair = s.table === -1 ? null : ground.chair(s.table, s.chair), sofa = chair ? null : ground.seat?.(s) ?? null;
    const sitting = chair !== null || sofa !== null, high = sofa ? sofa.height : chair ? STOOL : 0;
    const spot = id === myId ? me : s;
    const from = { x: node.position.x, z: node.position.z };
    const ease = id === myId || distance(spot, from) > 2 || sitting ? 1 : 1 - Math.exp(-14 * dt);
    const dx = (spot.x - from.x) * ease, dz = (spot.z - from.z) * ease;
    const speed = sitting || ease === 1 && id !== myId ? 0 : Math.hypot(dx, dz) / Math.max(dt, 0.001);
    moment.sit += Math.sign(Number(sitting) - moment.sit) * Math.min(Math.abs(Number(sitting) - moment.sit), dt * 3.4);
    guest.seat += (high - guest.seat) * (sitting ? 1 : 1 - Math.exp(-14 * dt));
    node.position.set(from.x + dx, guest.seat * soft(moment.sit), from.z + dz);
    let heading = guest.turn;
    if (chair ?? sofa) { heading = (chair ?? sofa).heading; } else if (ground.held?.(s)) { heading = Math.PI; } else if (speed > 0.4) { heading = Math.atan2(dx, dz); }
    else if (ground.faces?.(guest) || guest.show?.busy()) { heading = 0; }
    const turn = Math.atan2(Math.sin(heading - guest.turn), Math.cos(heading - guest.turn));
    const turned = turn * (1 - Math.exp(-12 * dt));
    guest.turn += turned;
    node.rotation.y = guest.turn;
    moment.turning += (turned / Math.max(dt, 0.001) - moment.turning) * (1 - Math.exp(-10 * dt));
    moment.gait += ((speed > 0.4 ? 1 : 0) - moment.gait) * (1 - Math.exp(-12 * dt));
    const before = moment.stride;
    moment.stride += dt * 13;
    // a foot comes down twice per stride
    if (moment.gait > 0.5 && !sitting && Math.floor(before / Math.PI) !== Math.floor(moment.stride / Math.PI)) { audio.play("step", { volume: loud(node.position) * (id === myId ? 1 : OTHERS_STEPS) }); }

    if (guest.worn !== s.look) { guest.worn = s.look; avatar.wear(readLook(s.look)); }
    if (guest.emotes !== s.emotes) { guest.emotes = s.emotes; moment.since = 0; } else { moment.since += dt; }
    moment.emote = isEmote(s.emote) && (id === myId || !silenced(s.name)) ? s.emote : null;
    // while it's their move they lean in, with a hop as it starts
    const active = !!chair && state.tables[s.table]?.turn === s.chair;
    if (active && !mood.active) { mood.hop = 1; }
    mood.active = active;
    mood.hop = Math.max(0, mood.hop - dt * 2.5);
    mood.lean += ((active ? 1 : 0) - mood.lean) * (1 - Math.exp(-6 * dt));
    guest.talk = Math.max(0, guest.talk - dt * 3);
    guest.bow = mood.lean * (0.16 + Math.sin(time * 3.2) * 0.04);
    moment.reach = 0;
    ground.dress?.(guest, s, time);
    if (pictures && !guest.show && (s.pack || s.prize)) { guest.show = createPackShow(root, body, pictures); }
    body.position.y = (Math.sin(mood.hop * Math.PI) + Math.sin(guest.talk * Math.PI)) * 0.1;
    body.rotation.set(0, 0, 0);
    if (guest.show) {
      const { up, roll, spin } = guest.show.update(s, node.position, dt, labels.visible ? loud(node.position) : 0, id === myId);
      node.position.y += up;
      body.rotation.z = roll;
      body.rotation.y = spin;
      // arms up with a super rare
      if (guest.show.prize()) { moment.emote = "cheer"; moment.since = 0.5; }
    }
    moment.hold += ((guest.show?.holds() ? 1 : 0) - moment.hold) * (1 - Math.exp(-12 * dt));
    moment.time = time;
    moment.lean = guest.bow;
    avatar.express(moment.emote === "laugh" || moment.emote === "cheer" ? "face-happy" : null);
    applyPose(poseAt(moment, guest.pose), avatar.skeleton, restOf(avatar.feminine));
    avatar.animate(fewMoves ? 0.8 : time + moment.seed * 10, fewMoves ? 0 : moment.gait);
    const prize = guest.show?.prize();
    guest.name.text = s.away ? `${s.name}\nin a match` : prize ? `${s.name} pulled\n${CARDS[prize].name}!` : s.pack ? `${s.name}\nopens a booster` : s.trading ? `${s.name}\ntrades cards` : s.name;
    guest.name.style.fill = id === myId ? COLORS.teal : COLORS.text;
    const at = ground.nameAt?.(guest, s) ?? { x: node.position.x, y: node.position.y + guest.pose.hips[1] + Math.max(1.12, avatar.tall + 0.09), z: node.position.z };
    place(guest.name, at.x, at.y, at.z);
  }

  /** A table that's being moved right now. */
  let hiddenTable = -1;
  function updateTables(dt: number) {
    tables.forEach((entry, i) => {
      const { bot, text, model } = entry, table = state?.tables[i], at = ground.table(i);
      model.visible = at !== null && i !== hiddenTable;
      if (entry.shown !== (table?.preview ?? "")) {
        entry.shown = table?.preview ?? "";
        entry.preview?.destroy({ children: true });
        const preview = readPreview(entry.shown);
        entry.preview = preview && build(previewParts(preview));
        if (entry.preview) {
          for (const mesh of entry.preview.children as Mesh3D[]) { mesh.castShadow = false; }
          model.addChild(entry.preview);
        }
      }
      const wanted = at && table?.bot && isRegular(table.regular) ? table.regular : "";
      if (wanted !== entry.regular) {
        if (entry.guest) { entry.guest.avatar.destroy(); entry.guest.node.destroy({ children: true }); entry.guest.name.destroy(); entry.guest.speech.destroy({ children: true }); entry.guest.tail.destroy(); }
        entry.regular = wanted;
        entry.guest = isRegular(wanted) ? addGuest(REGULARS[wanted].name, packLook(REGULARS[wanted].look), 0, at!) : null;
      }
      if (!at) { bot.visible = text.visible = false; return; }
      model.position.set(at.x, 0, at.z);
      model.rotation.y = at.turn;
      model.scale.set(at.scale, at.scale, at.scale);
      const sitters = [...(state?.guests.values() ?? [])].filter((g) => g.table === i);
      bot.visible = !!table?.bot && sitters.length < 2 && !entry.guest;
      if (entry.guest) {
        const g = entry.guest, chair = sitters[0]?.chair === 1 ? 0 : 1, seatAt = ground.chair(i, chair);
        g.node.visible = sitters.length < 2 && !!seatAt && i !== hiddenTable;
        g.name.visible = g.node.visible;
        if (g.node.visible && seatAt) {
          g.node.position.set(seatAt.x, STOOL, seatAt.z);
          g.node.rotation.y = seatAt.heading;
          const active = table.turn === chair;
          if (active && !g.mood.active) { g.mood.hop = 1; }
          g.mood.active = active;
          g.mood.hop = Math.max(0, g.mood.hop - dt * 2.5);
          g.mood.lean += ((active ? 1 : 0) - g.mood.lean) * (1 - Math.exp(-6 * dt));
          g.body.position.y = Math.sin(g.mood.hop * Math.PI) * 0.1;
          Object.assign(g.moment, { sit: 1, time, lean: g.mood.lean * (0.16 + Math.sin(time * 3.2) * 0.04) });
          applyPose(poseAt(g.moment, g.pose), g.avatar.skeleton, restOf(g.avatar.feminine));
          g.avatar.animate(fewMoves ? 0.8 : time + g.moment.seed * 10);
          g.name.text = g.called;
          place(g.name, seatAt.x, STOOL + g.pose.hips[1] + Math.max(1.12, g.avatar.tall + 0.09), seatAt.z);
        }
      }
      if (bot.visible) {
        const chair = sitters[0]?.chair === 1 ? 0 : 1, { x, z, heading } = ground.chair(i, chair);
        bot.position.set(x, CHAIR_HEIGHT + Math.sin(time * 2 + i) * 0.01, z);
        bot.rotation.y = heading;
        sit(bot, entry.mood, table.turn === chair, bot.position.y, dt);
      }
      text.text = table?.text ?? "";
      text.style.fill = table?.status === "waiting" ? COLORS.lamp : COLORS.muted;
      place(text, at.x, 0, at.z + 0.95);
    });
  }

  /** What `index.ts` uses on every floor. */
  const shared = {
    root,
    labels,
    /** Whether your guest is there. */
    joined: () => self() !== undefined,
    /** Whether it can be seen: what it wears has loaded. */
    dressed: () => guests.get(myId)?.avatar.settled ?? false,
    /** Where your guest is on this floor, for spatial ambience. */
    listener: (): Spot => ({ x: me.x, z: me.z }),
    /** How many guests are currently on this floor. */
    guestCount: () => state?.guests.size ?? 0,

    /** The direction held on the keyboard. */
    steer(dx: number, dz: number) { Object.assign(me, { dx, dz }); if (dx || dz) { me.goal = null; } },
    /** Walks to the nearest place to stand, and returns it. */
    walkTo(spot: Spot): Spot { return me.goal = ground.place().clear(spot); },
    arrived: () => me.goal === null,

    /** Who already sits at a table. */
    sitter: (table: number) => [...(state?.guests.values() ?? [])].find((g) => g.table === table)?.name,

    watchable,
    /** The table whose eye is under a screen position, or -1. */
    eyeUnder(global: Point): number {
      const table = watchable();
      pointed = false;
      if (table === -1 || badgeTable !== table || badgeSize < 0.5) { return -1; }
      const { x, y, z } = badge.position;
      const middle = view.worldToScreen(scratch.set(x, y, z), screen)?.clone();
      const edge = view.worldToScreen(scratch.set(x + 0.32, y, z), screen);
      pointed = !!middle && !!edge && Math.hypot(middle.x - global.x, middle.y - global.y) < Math.max(24, edge.x - middle.x);
      return pointed ? table : -1;
    },

    /** Whether this guest, or you without an id, has the hands free to trade. */
    free(id = myId): boolean { const s = state?.guests.get(id); return !!s && s.table === -1 && !s.away && !s.trading && !s.pack; },
    /** The guest standing next to you who could trade, or null. */
    neighbor(): string | null {
      let best: string | null = null, far = 1.35;
      for (const [id, { node }] of guests) {
        const d = distance(node.position, me);
        if (id !== myId && d < far && this.free(id) && !silenced(state?.guests.get(id)?.name ?? "")) { best = id; far = d; }
      }
      return best;
    },
    /** The guest under a screen position, or null. Only free others unless `anyone` / `includeSelf` are set. */
    guestUnder(global: Point, anyone = false, includeSelf = false): string | null {
      let best: string | null = null, nearest = Infinity;
      for (const [id, { node }] of guests) {
        if ((id === myId && !includeSelf) || (id !== myId && !anyone && !this.free(id))) { continue; }
        const { x, y, z } = node.position;
        const middle = view.worldToScreen(scratch.set(x, y + 0.55, z), screen)?.clone();
        const top = view.worldToScreen(scratch.set(x, y + 1.05, z), screen);
        if (!middle || !top) { continue; }
        const tall = Math.abs(top.y - middle.y);
        const dx = Math.abs(global.x - middle.x), dy = Math.abs(global.y - middle.y);
        if (dx < Math.max(20, tall * 0.68) && dy < Math.max(28, tall * 1.25)) {
          const d = dx * dx + dy * dy;
          if (d < nearest) { nearest = d; best = id; }
        }
      }
      return best;
    },
    /** The card from a booster, over whoever's head, that's under a screen position. Within `reach` pixels of its middle is enough: fingers miss small ones. */
    pullUnder(global: Point, reach = 0): Face | null {
      const faces = [...guests.values()].flatMap(({ show }) => show?.faces() ?? []);
      if (!faces.length) { return null; }
      const count = view.raycastAll(view.screenToRay(global), hits, { filter: (node) => faces.some(({ mesh }) => mesh === node) });
      if (count) { return faces.find(({ mesh }) => mesh === hits[0].node) ?? null; }
      let best: Face | null = null, nearest = reach;
      for (const face of faces) {
        const at = view.worldToScreen(scratch.set(face.x, face.y, face.z), screen), far = at ? Math.hypot(at.x - global.x, at.y - global.y) : Infinity;
        if (far < nearest) { best = face; nearest = far; }
      }
      return best;
    },
    /** Where a note about a guest goes: over their name and what they say, in the interface's units. */
    overHead(id: string): { x: number; y: number } | null {
      const guest = guests.get(id);
      if (!guest?.name.visible) { return null; }
      const said = guest.speech.visible ? Math.max(0, ...guest.bubbles.map(({ node, height }) => guest.name.y - node.y + height)) : 0;
      return { x: guest.name.x, y: guest.name.y - Math.max(guest.name.height, said) - 6 };
    },

    /** `scale` is how large an interface unit is on screen: on phones bubbles are written larger to stay readable. */
    layout(width: number, height: number, scale: number) { size = { width, height }; zoom = Math.max(1, 0.8 / scale); },
    /** Who said something, for the chat's log. */
    speaker(id: string): { name: string; color: number } | null {
      const guest = guests.get(id);
      return guest ? { name: guest.called, color: speechColor(id, guest) } : null;
    },

    /** Puts what a guest said in a bubble over their head. */
    say(id: string, text: string) {
      const guest = guests.get(id);
      if (!guest || !labels.visible) { return; }
      const emoji = ONLY_EMOJI.test(text);
      const content = label(text, (emoji ? 40 : 18) * zoom, {
        fontWeight: "700", fill: 0x2a1a20, align: "center", wordWrap: true, wordWrapWidth: 240 * zoom, breakWords: true, lineHeight: (emoji ? 48 : 23) * zoom,
      });
      content.anchor.set(0.5);
      guest.bubbles.push(addBubble(guest, content, speechColor(id, guest), performance.now() + 5000 + text.length * 60));
      guest.talk = 1;
    },
  };

  return {
    shared, guests, me, note, place, hoop, loud, self, seated, nearestTable,
    /** Doesn't draw this table, or all with -1. */
    hideTable(index: number) { hiddenTable = index; },
    /** What tables are made of, and which one it belongs to. */
    tableMeshes: () => tables.flatMap(({ model }, i) => (model.visible ? model.children.map((mesh) => [mesh, i] as const) : [])),
    /** Once cards can be drawn, others see which boosters are opened. */
    setPictures(next: Pictures) { pictures = next; },
    /** Shows this state from now on. Null while there's no connection. */
    sync(next: FloorState | null, id: string) {
      state = next;
      const known = myId === id && guests.has(id);
      myId = id;
      for (const key of guests.keys()) {
        if (!state?.guests.has(key) || state.guests.get(key).name !== guests.get(key).called) { removeGuest(key); }
      }
      state?.guests.forEach((s, key) => { if (!guests.has(key)) { guests.set(key, addGuest(s.name, s.look, s.emotes, s)); } });
      const s = self();
      if (s && !known) { Object.assign(me, { x: s.x, z: s.z, goal: null }); }
    },
    /** Moves everyone, before the floor draws what depends on where they are. */
    walk(dt: number) { time += dt; moveMe(dt); if (state) { for (const [id, guest] of guests) { animate(id, guest, dt); } } },
    /** Everything that goes around them. */
    draw(dt: number) {
      updateSpeech(dt);
      const s = self();
      mine.visible = glow.visible = !!s && !seated() && !s.seat;
      mine.position.set(me.x, 0.03, me.z);
      glow.position.set(me.x, 0.025, me.z);
      marker.visible = me.goal !== null;
      if (me.goal) { marker.position.set(me.goal.x, 0.03, me.goal.z); marker.scale.set(0.3 + Math.sin(time * 8) * 0.05, 1, 0.3 + Math.sin(time * 8) * 0.05); }
      updateBadge(dt);
      updateTables(dt);
    },
  };
}
export type Guests = ReturnType<typeof createGuests>;
