import { Container3D, FlatMaterial, Material3D, Mesh3D, PlaneGeometry, Vector3, type View3D } from "@pixi/3d";
import { Graphics, Point, type Texture } from "pixi.js";
import type { GuestState, LobbyState } from "../rooms/schema/LobbyState.js";
import {
  BIN, CAFE_LIFT, CAFE_PLACE, CASHIER, CHAIR, COFFEE, COFFEE_TIMES, CUP_IN_HAND, GATE, GRADER, LESSON, REACH, ROBOT, SIPS, SIP_SECONDS, SPOUTS, TABLES, TABLE_RADIUS, TACTICS_TABLE, atBin, atCafeLift, atCoffee, atGate, atGrader, atLesson, atTactics, chairSpot, clearSpot, distance, isBrewing, type Drink, type Spot,
} from "../shared/lobby.js";
import { CARDS, PLANET_IDS } from "../shared/cards.js";
import { buyPrice, type BoosterKind } from "../shared/collection.js";
import { PRIZED, TOP_GRADE, gradeName, readWare } from "../shared/grading.js";
import { ROBOT_HINGE, SHELVES } from "./cafeParts.js";
import { drawPack } from "./booster.js";
import { CARD_HEIGHT, CARD_WIDTH, type CardArt } from "./cardArt.js";
import { CREAM, createGuests, type Guest, type Target } from "./guests.js";
import { CAFE, light } from "./lights.js";
import { build, buildModel, pair, type Part } from "./models.js";
import type { Pictures } from "./packShow.js";
import { audio } from "./sound.js";
import { COLORS } from "./theme.js";
import { CASE_EDGE, gradeColor } from "./wear.js";

/** Where a cup stands under a spout, and where the coffee comes out. */
const TRAY = { y: 0.865, z: -2.76 }, SPOUT_Y = 1.12;
const GLASS = new FlatMaterial({ baseColor: 0xffe8d0, alphaMode: "blend", alpha: 0.05 });
/** On the floor a cup has to be seen from across the room. */
const DUSTY_GLASS = new FlatMaterial({ baseColor: 0xd8c4c8, alphaMode: "blend", alpha: 0.5 });
const STEAM = new FlatMaterial({ baseColor: CREAM, alphaMode: "blend", alpha: 0.4 });
const CUP_HEIGHT = 0.18;
/** Where guests drink. */
const MOUTH = { y: 0.655, z: 0.2 };
/** How large the cup of each drink is. */
const CUP_SIZE: Record<Drink, number> = { espresso: 0.9, cappuccino: 1.3 };
/** An empty glass cup, standing on its origin. */
function emptyCup(drink: Drink, material = GLASS) {
  const cup = build([
    ["tube", CREAM, [0, 0.008, 0], [0.16, 0.016, 0.16]], ["ring", CREAM, [0, CUP_HEIGHT, 0], [0.155, 0.16, 0.155]], ["ring", CREAM, [0.1, 0.095, 0], [0.1, 0.3, 0.1], [Math.PI / 2, 0, 0]],
    ["tube", CREAM, [0, CUP_HEIGHT / 2, 0], [0.16, CUP_HEIGHT, 0.16]],
  ]);
  const glass = cup.children[3] as Mesh3D;
  glass.material = material;
  glass.castShadow = false;
  cup.scale = CUP_SIZE[drink];
  return cup;
}
/** A cup with coffee in it. A cappuccino has a thick head of milk with cocoa on it. */
function createCup(parent: Container3D, drink: Drink) {
  const node = emptyCup(drink), milky = drink === "cappuccino", head = milky ? 0.045 : 0.014;
  parent.addChild(node);
  const coffee = build([["tube", milky ? 0xa8602c : 0x7a2c08, [0, 0.5, 0], [0.142, 1, 0.142], undefined, 0.55]]);
  const foam = build([
    ["tube", milky ? CREAM : 0xe88a3c, [0, 0, 0], [0.144, head, 0.144], undefined, 0.7],
    ...(milky ? [["tube", 0xa8602c, [0, 0.004, 0], [0.07, head, 0.07], undefined, 0.55]] as Part[] : []),
  ]);
  const stream = build(pair((s) => ["tube", milky && s > 0 ? CREAM : 0x7a2c08, [s * 0.025, 0.5, 0], [0.02, 1, 0.02], undefined, 0.55]));
  const steam = build([0, 1, 2].map((): Part => ["ball", CREAM, [0, 0, 0], [0.05, 0.05, 0.05]]));
  node.addChild(coffee, foam, stream, steam);
  for (const puff of steam.children as Mesh3D[]) { puff.material = STEAM; }
  for (const part of [steam, stream]) { for (const mesh of part.children as Mesh3D[]) { mesh.castShadow = false; } }
  coffee.position.y = 0.016;
  return {
    node,
    drink,
    /** `level` is how full it is. `pour` is whether coffee runs into it, and `hot` 0 to 1 how much it steams. */
    show(level: number, pour: boolean, hot: number, time: number) {
      const height = Math.max(0.001, level * 0.14);
      coffee.visible = foam.visible = level > 0.01;
      coffee.scale.y = height;
      foam.position.y = 0.016 + height;
      stream.visible = pour;
      stream.position.y = 0.016 + height;
      stream.scale.y = (SPOUT_Y - TRAY.y) / CUP_SIZE[drink] - 0.016 - height;
      steam.visible = hot > 0.02;
      steam.children.forEach((puff, i) => {
        const rise = (time * 0.6 + i / 3) % 1, size = Math.sin(rise * Math.PI) * 0.075 * hot;
        (puff as Mesh3D).position.set(Math.sin(time * 2 + i * 2) * 0.03, CUP_HEIGHT + rise * 0.26, 0);
        (puff as Mesh3D).scale.set(size, size, size);
      });
    },
  };
}
/** Someone's cup, and `coffee` and `sips` as last seen in the state, and when it was ordered and last sipped at in `performance.now()` time. */
interface Coffee { cup: ReturnType<typeof createCup> | null; coffee: number; sips: number; orderedAt: number; sipAt: number; /** The last sip was heard. */ heard: boolean; }

/** Seconds a cup flies. */
const TOSS = 0.45;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before `from` and 1 after `to`, smoothly. */
const ramp = (from: number, to: number, at: number) => { const k = Math.max(0, Math.min(1, (at - from) / (to - from))); return k * k * (3 - 2 * k); };

/** Where single cards stand, the best places first: on the counter, then on the shelf. */
const WARE_SPOTS = [
  ...[-1, -0.5, 0].map((x) => ({ x, y: 0.73, z: -2.84, counter: true })),
  // the coffee machine hides the left of the lower board
  ...[1, 0].flatMap((row) => Array.from({ length: 13 }, (_, i) => ({ x: (i - 6) * 0.41, y: SHELVES[row], z: -4.06, counter: false })).filter(({ x }) => row === 1 || x > -1)),
];
const WARE = { width: 0.32, height: 0.32 * (CARD_HEIGHT / CARD_WIDTH) };
const PICTURE = new PlaneGeometry({ width: 1, height: 1, flipV: true });
/** How high the barista's head is, for what it wears. */
const CAP_AT = 0.86;

/** The walkable café: draws the lobby's state, and moves your own guest ahead of the server's answer. */
export function createLobby(view: View3D, floorTexture: Texture) {
  const root = new Container3D({ parent: view.root });
  root.addChild(buildModel("room"));
  // the floor and the rug are painted, with the room's lights on them
  const floor = new Mesh3D({ geometry: PICTURE, material: new Material3D({ baseColorTexture: floorTexture, roughness: 0.42 }), castShadow: false, parent: root });
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.002, 0.1);
  floor.scale.set(14.8, 9.2, 1);
  light(root, CAFE);
  // the kettle that never gets sold, on the counter's end
  const kettle = buildModel("cindra-g");
  kettle.position.set(2.44, 0.71, -3.2);
  kettle.scale.set(0.36, 0.36, 0.36);
  const cashier = buildModel("room-barista");
  cashier.position.set(CASHIER.x, 0.18, -3.72);
  const expert = buildModel("room-expert"), grading = buildModel("room-grading");
  expert.position.set(GRADER.x - 0.05, 0.18, -3.72);
  grading.position.set(GRADER.x, 0, -3);
  const machine = buildModel("room-machine");
  machine.position.set(COFFEE.x, 0, -3);
  const trash = buildModel("room-trash");
  trash.position.set(BIN.x, 0, -2.78);
  // the tables where the bot teaches: it sits on the right, and the chair on the left is free
  const school = ([[LESSON, "lesson", "Learn to play"], [TACTICS_TABLE, "tactics", "Advanced lessons"]] as const).map(([at, kind, name]) => {
    const table = buildModel("room-table"), sign = buildModel(`room-${kind}`), teacher = buildModel("room-barista");
    table.position.set(at.x, 0, at.z);
    sign.position.set(at.x, 0, at.z - 0.62);
    teacher.position.set(at.x + CHAIR, 0.2, at.z);
    teacher.rotation.y = -Math.PI / 2;
    teacher.scale = 0.85;
    root.addChild(table, sign, teacher);
    return { at, kind, name, teacher };
  });
  const cap = buildModel("room-cap");
  cap.position.set(0, CAP_AT, 0);
  school[1].teacher.addChild(cap);
  const mat = buildModel("room-mat");
  mat.position.set(ROBOT.x, 0, ROBOT.z);
  const robot = buildModel("room-robot"), lid = buildModel("room-lid");
  lid.position.set(0, ROBOT_HINGE.y, ROBOT_HINGE.z);
  robot.addChild(lid);
  robot.position.set(ROBOT.x, 0, ROBOT.z);
  /** Where it looks, and when it got its last bite in `performance.now()` time. */
  let robotTurn = 0, bitAt = -1e6;
  // the lift stands on a landing of its own beside the floor, and turns its door to the tables
  const landing = CAFE_LIFT.x - 1.62, lift = buildModel("home-lift");
  lift.position.set(landing, 0, CAFE_LIFT.z - 0.35);
  lift.rotation.y = 0.75;
  root.addChild(lift, build([
    ["box", 0x2a1f3d, [landing, -0.115, CAFE_LIFT.z], [1.8, 0.2, 2.2]], ["box", COLORS.teal, [landing, -0.03, CAFE_LIFT.z + 1.11], [1.8, 0.05, 0.03], undefined, 1.6], ["box", COLORS.pink, [landing - 0.91, -0.03, CAFE_LIFT.z], [0.03, 0.05, 2.2], undefined, 1.4],
    ["box", 0x4a3a78, [landing, 0, CAFE_LIFT.z], [1.7, 0.03, 2.1]],
  ]));
  // and the airlock on another, across from it
  const pier = GATE.x + 1.62, airlock = buildModel("room-airlock");
  airlock.position.set(pier, 0, GATE.z - 0.35);
  airlock.rotation.y = -0.75;
  root.addChild(airlock, build([
    ["box", 0x2a1f3d, [pier, -0.115, GATE.z], [1.8, 0.2, 2.2]], ["box", COLORS.teal, [pier, -0.03, GATE.z + 1.11], [1.8, 0.05, 0.03], undefined, 1.6], ["box", COLORS.pink, [pier + 0.91, -0.03, GATE.z], [0.03, 0.05, 2.2], undefined, 1.4],
    ["box", 0x4a3a78, [pier, 0, GATE.z], [1.7, 0.03, 2.1]],
  ]));
  root.addChild(kettle, cashier, expert, grading, machine, trash, mat, robot);

  // --- cups on the floor ---
  const litter = new Map<string, { node: Container3D; puddle: Container3D | null }>();
  /** Cups in the air. Those on the floor stay where they land. */
  const tosses: { node: Container3D; from: Spot & { y: number }; to: Spot & { y: number }; start: number; end: "floor" | "trash" | "robot" }[] = [];
  let myFloor: string | null = null;
  function toss(node: Container3D, from: Spot & { y: number }, to: Spot & { y: number }, end: "floor" | "trash" | "robot") {
    node.position.set(from.x, from.y, from.z);
    tosses.push({ node, from, to, start: performance.now(), end });
  }
  function syncLitter() {
    // what's there on arriving has been there before
    const fresh = myFloor === myId;
    state?.litter?.forEach((cup, id) => {
      if (litter.has(id)) { return; }
      const node = emptyCup(cup.drink, DUSTY_GLASS), size = CUP_SIZE[cup.drink];
      root.addChild(node);
      const at = { x: cup.x, y: 0.08 * size + 0.01, z: cup.z }, yaw = Number(id) * 2.4;
      node.rotation.set(0, yaw, Math.PI / 2);
      node.position.set(at.x, at.y, at.z);
      let puddle: Container3D | null = null;
      if (cup.spilled) {
        const color = cup.drink === "cappuccino" ? 0xc99a6c : 0x4a2618;
        puddle = build([["tube", color, [0, 0, 0], [0.42 * size, 0.006, 0.34 * size]], ["tube", color, [0.16 * size, 0, 0.1 * size], [0.2 * size, 0.005, 0.2 * size]]]);
        puddle.position.set(at.x - Math.cos(yaw) * CUP_HEIGHT * size, 0.024, at.z + Math.sin(yaw) * CUP_HEIGHT * size);
        root.addChild(puddle);
      }
      litter.set(id, { node, puddle });
      const thrower = fresh && [...guests.values()].find((g) => coffees.get(g)?.cup && distance(g.node.position, at) < 1.2);
      if (thrower) { toss(node, { x: thrower.node.position.x, y: 0.35, z: thrower.node.position.z }, at, "floor"); }
    });
    for (const [id, { node, puddle }] of litter) {
      if (state?.litter?.has(id)) { continue; }
      litter.delete(id);
      puddle?.destroy({ children: true });
      const flying = tosses.findIndex((t) => t.node === node);
      if (flying !== -1) { tosses.splice(flying, 1); }
      if (state && fresh) {
        bitAt = performance.now();
        const { x, y, z } = node.position;
        toss(node, { x, y, z }, { x: robot.position.x, y: 0.28, z: robot.position.z }, "robot");
        robotTurn = Math.atan2(x - robot.position.x, z - robot.position.z);
      } else { node.destroy({ children: true }); }
    }
    myFloor = state ? myId : null;
  }
  function updateTosses() {
    const now = performance.now();
    for (let i = tosses.length - 1; i >= 0; i--) {
      const { node, from, to, start, end } = tosses[i], k = Math.min(1, (now - start) / 1000 / TOSS);
      if (end === "robot") { to.x = robot.position.x; to.z = robot.position.z; } // it may still be rolling
      node.position.set(mix(from.x, to.x, k), mix(from.y, to.y, k) + Math.sin(k * Math.PI) * 0.45, mix(from.z, to.z, k));
      node.rotation.z = Math.PI / 2 - (1 - k) * 5;
      if (k < 1) { continue; }
      tosses.splice(i, 1);
      audio.play(end === "floor" ? "cupDrop" : "cupTrash", { volume: loud(to) });
      if (end !== "floor") { node.destroy({ children: true }); }
    }
  }
  function updateRobot(dt: number) {
    if (!state?.robot) { return; }
    const dx = state.robot.x - robot.position.x, dz = state.robot.z - robot.position.z;
    const ease = Math.hypot(dx, dz) > 2 ? 1 : 1 - Math.exp(-10 * dt);
    const speed = Math.hypot(dx, dz) * ease / Math.max(dt, 0.001);
    const bite = (performance.now() - bitAt) / 1000, chewing = bite < ROBOT.chew;
    if (!chewing) { robotTurn = speed > 0.15 ? Math.atan2(dx, dz) : Math.hypot(state.robot.x - ROBOT.x, state.robot.z - ROBOT.z) < 0.05 ? 0 : robotTurn; }
    const turn = Math.atan2(Math.sin(robotTurn - robot.rotation.y), Math.cos(robotTurn - robot.rotation.y));
    robot.rotation.y += turn * (1 - Math.exp(-10 * dt));
    robot.position.set(robot.position.x + dx * ease, speed > 0.15 ? Math.abs(Math.sin(time * 14)) * 0.015 : 0, robot.position.z + dz * ease);
    // wide open until the cup is in, then it munches
    const open = !chewing ? 0 : bite < TOSS ? 0.95 : Math.abs(Math.sin((bite - TOSS) * 13)) * 0.3 * ramp(ROBOT.chew, ROBOT.chew - 0.5, bite);
    lid.rotation.x += (-open - lid.rotation.x) * (1 - Math.exp(-25 * dt));
  }

  // --- what the cashier sells ---
  let art: CardArt | null = null;
  const pictures = new Map<string, { texture: Texture; material: FlatMaterial }>();
  const picture = (key: string, draw: () => Texture) => {
    let entry = pictures.get(key);
    if (!entry) {
      const texture = draw();
      pictures.set(key, entry = { texture, material: new FlatMaterial({ baseColorTexture: texture, alphaMode: "mask" }) });
    }
    return entry.material;
  };
  const packPicture = (kind: BoosterKind) => picture(`pack/${kind}`, () => { const g = new Graphics(); drawPack(g, kind); return art.photo(g, 256, 356); });
  const showPictures: Pictures = {
    pack: (kind) => { packPicture(kind); return pictures.get(`pack/${kind}`).texture; },
    async card(card, copy) {
      await art.ready([card]);
      return art.photo(art.view(card, copy), CARD_WIDTH + CASE_EDGE * 2, CARD_HEIGHT + CASE_EDGE * 2, 1.5);
    },
  };
  const wares = new Container3D({ parent: root });
  let shown: { ware: string; node: Container3D; sparks: Container3D | null; spot: typeof WARE_SPOTS[number] }[] = [];
  let stock: Record<string, number> = {};
  let restocked = false;

  function standing(material: FlatMaterial, width: number, height: number, copies: number) {
    const node = new Container3D();
    for (let i = 0; i < copies; i++) {
      const mesh = new Mesh3D({ geometry: PICTURE, material, castShadow: false, parent: node });
      mesh.scale.set(width, height, 1);
      mesh.position.set(i * 0.025, height / 2, -i * 0.02);
      mesh.rotation.z = -i * 0.05;
    }
    node.rotation.x = -0.16;
    return node;
  }
  const wareOf = (ware: string) => {
    const { card, copy } = readWare(ware);
    return { card, copy, prized: copy.graded && copy.grade >= PRIZED };
  };
  /** Puts single cards out: high grades first, then what costs the most. New pictures are drawn one per frame, so nothing stalls. */
  function arrangeWares() {
    if (!restocked || !art) { return; }
    const value = (ware: string) => { const { card, copy, prized } = wareOf(ware); return (prized ? copy.grade * 1e6 : 0) + buyPrice(card, copy); };
    const wanted = Object.keys(stock).sort((a, b) => value(b) - value(a) || (a < b ? -1 : 1)).slice(0, WARE_SPOTS.length);
    const fresh = wanted.find((ware) => !pictures.has(ware));
    if (fresh) {
      const { card, copy } = wareOf(fresh);
      picture(fresh, () => art.photo(art.view(card, copy), CARD_WIDTH + CASE_EDGE * 2, CARD_HEIGHT + CASE_EDGE * 2));
      return;
    }
    restocked = false;
    for (const { node } of shown) { node.destroy({ children: true }); }
    const wide = 1 + (CASE_EDGE * 2) / CARD_WIDTH, high = 1 + (CASE_EDGE * 2) / CARD_HEIGHT;
    shown = wanted.map((ware, i) => {
      const spot = WARE_SPOTS[i], { card, copy, prized } = wareOf(ware), { rarity } = CARDS[card];
      const node = new Container3D();
      const cards = standing(pictures.get(ware).material, WARE.width * wide, WARE.height * high, copy.graded ? 1 : Math.min(3, stock[ware]));
      // the picture has room for a case around the card, which one without a case would float above
      cards.position.y = copy.graded ? 0 : -WARE.height * (high - 1) / 2;
      node.addChild(cards);
      node.position.set(spot.x, spot.y, spot.z);
      if (spot.counter) { node.scale.set(1.12, 1.12, 1.12); }
      let sparks: Container3D | null = null;
      if (prized) {
        // on a stand of its own, with a halo, and stars around a 10
        const color = gradeColor(copy.grade), top = copy.grade === TOP_GRADE;
        cards.position.y = 0.05;
        node.addChild(build([
          ["tube", 0x241a38, [0, 0.025, 0.02], [0.36, 0.05, 0.2]], ["tube", color, [0, 0.055, 0.02], [0.32, 0.015, 0.17], undefined, 1.8],
          ["hoop", color, [0, 0.32, -0.11], [0.56, 2, 0.56], [Math.PI / 2 - 0.16, 0, 0], top ? 2 : 1.2],
        ]));
        if (top) {
          sparks = build([0, 1, 2, 3].map((i): Part => ["gem", color, [Math.cos(i * Math.PI / 2) * 0.25, 0.12 + i * 0.13, Math.sin(i * Math.PI / 2) * 0.14], [0.045, 0.07, 0.045], undefined, 2]));
          node.addChild(sparks);
        }
      } else if (rarity === "rare" || rarity === "super") {
        // a glowing stand, so they stand out
        node.addChild(build([["box", rarity === "super" ? COLORS.violet : COLORS.lamp, [0, 0.012, 0.03], [WARE.width, 0.024, 0.07], undefined, 1.6]]));
      }
      wares.addChild(node);
      return { ware, node, spot, sparks };
    });
    // there are too many kinds to keep all of their pictures
    for (const [key, { texture, material }] of pictures) {
      if (key.startsWith("pack/") || wanted.includes(key)) { continue; }
      pictures.delete(key);
      material.destroy();
      texture.destroy(true);
    }
  }

  const coffees = new WeakMap<Guest, Coffee>();
  const people = createGuests(view, root, {
    place: () => CAFE_PLACE,
    table: (index) => ({ ...TABLES[index], turn: 0, scale: 1 }),
    chair: (table, chair) => ({ ...chairSpot(table, chair), heading: chair ? -Math.PI / 2 : Math.PI / 2 }),
    away: (table, spot) => { const far = distance(TABLES[table], spot); return far < REACH ? far : Infinity; },
    held: ({ coffee }) => isBrewing(coffee),
    // whoever just took their cup turns to the room, so everyone sees them drink
    faces: (guest) => !!coffees.get(guest)?.cup && atCoffee(guest.node.position),
    // names would cover the cup under the spout, so they go above the machine
    nameAt: ({ node }, { coffee }) => (isBrewing(coffee) ? { x: node.position.x, y: 1.66 + coffee * 0.2, z: -3 } : null),
    dress: updateCoffee,
  }, TABLES.length);
  const { guests, me, note, place, loud, self, seated } = people;
  const cashierNote = note(16, COLORS.lamp);
  const expertNote = note(16, COLORS.teal);
  const coffeeNote = note(16, COLORS.lamp), liftNote = note(16, COLORS.teal), gateNote = note(16, COLORS.lamp);
  const schoolNotes = school.map(({ kind }) => note(16, kind === "lesson" ? COLORS.teal : COLORS.pink));
  let remark = "", remarkTime = 0;
  const wareNote = note(17);
  wareNote.zIndex = 3;

  const usable = people.hoop(COLORS.lamp, 2.3);
  let state: LobbyState | null = null, myId = "", time = 0, close = 0;
  const focus = new Vector3(0, 0, 0.6), scratch = new Vector3(), screen = new Point();

  function near(): Target | null {
    if (!self() || seated()) { return null; }
    if (atCafeLift(me)) { return { kind: "lift" }; }
    if (atGate(me)) { return { kind: "gate" }; }
    if (atCoffee(me)) { return { kind: "coffee" }; }
    if (atBin(me) && self().coffee === CUP_IN_HAND) { return { kind: "bin" }; }
    if (distance(me, CASHIER) < REACH) { return { kind: "cashier" }; }
    if (atGrader(me)) { return { kind: "grader" }; }
    if (atLesson(me)) { return { kind: "lesson" }; }
    if (atTactics(me)) { return { kind: "tactics" }; }
    const table = people.nearestTable(({ status }) => status !== "playing");
    return table === -1 ? null : { kind: "table", table };
  }

  /** The cup under the spout, then in the guest's hand, and the sips. Runs on the clock, so it's in time on slow devices too. */
  function updateCoffee(guest: Guest, { coffee, drink, sips }: GuestState) {
    const { full, taken } = COFFEE_TIMES;
    const { node, moment } = guest;
    const now = performance.now();
    if (!coffees.has(guest)) { coffees.set(guest, { cup: null, coffee: 0, sips: 0, orderedAt: 0, sipAt: 0, heard: true }); }
    const own = coffees.get(guest);
    if (coffee !== own.coffee) {
      if (isBrewing(coffee)) { own.orderedAt = now; audio.play("coffeeMachine", { volume: loud(node.position) }); } else if (coffee) { own.orderedAt = Math.min(own.orderedAt, now - taken * 1000); }
      if (!coffee || own.cup?.drink !== drink) {
        own.cup?.node.destroy({ children: true });
        own.cup = coffee ? createCup(node, drink) : null;
        own.sips = sips;
        own.sipAt = 0;
      }
      if (!coffee && atBin(node.position)) {
        const thrown = emptyCup(drink, DUSTY_GLASS);
        root.addChild(thrown);
        toss(thrown, { x: node.position.x, y: 0.35, z: node.position.z }, { x: BIN.x, y: 0.5, z: -2.78 }, "trash");
      }
      own.coffee = coffee;
    }
    const { cup } = own;
    if (!cup) { return; }
    if (sips !== own.sips) {
      own.sips = sips;
      own.sipAt = now;
      own.heard = false;
    }

    const t = (now - own.orderedAt) / 1000;
    const into = (now - own.sipAt) / 1000 / SIP_SECONDS[drink];
    const raised = ramp(0, 0.25, into) - ramp(0.75, 1, into);
    const level = (sips + 1 - ramp(0.25, 0.75, into)) / SIPS[drink];
    if (!own.heard && into > 0.22) {
      own.heard = true;
      audio.play("sip", { volume: loud(node.position) });
    }
    cup.show(isBrewing(coffee) ? ramp(0, 1, t / full) : level, isBrewing(coffee) && t > 0.25 && t < full - 0.1, ramp(1, full, t) * level, time);

    // in the hand, or at the mouth, which is lower when they sit
    const low = guest.pose.hips[1], size = CUP_SIZE[drink];
    const at = { x: mix(0.17, 0.015, raised), y: mix(0.3, MOUTH.y - CUP_HEIGHT * size * 0.72, raised) + low, z: mix(0.24, MOUTH.z + CUP_HEIGHT * size * 0.42, raised) };
    const held = isBrewing(coffee) || t < taken ? ramp(full, taken, t) : 1;
    if (held < 1) {
      const dx = COFFEE.x + SPOUTS[isBrewing(coffee) ? coffee - 1 : node.position.x < COFFEE.x ? 0 : 1] - node.position.x, dz = TRAY.z - node.position.z;
      const cos = Math.cos(guest.turn), sin = Math.sin(guest.turn);
      at.x = mix(dx * cos - dz * sin, at.x, held);
      at.y = mix(TRAY.y, at.y, held);
      at.z = mix(dx * sin + dz * cos, at.z, held);
    }
    cup.node.position.copyFrom(at);
    cup.node.rotation.set(-0.75 * raised, held < 1 ? -guest.turn * (1 - held) : 0, 0);
    // the hand holds it at the side, and the arm stretches a little to get there
    moment.reach = ramp(full - 0.35, full, t);
    moment.hand = { x: at.x + 0.055 * size, y: at.y + CUP_HEIGHT * size * 0.45, z: at.z - 0.03 };
  }

  return {
    ...people.shared,
    near,
    pictures: showPictures,

    /** Shows this state from now on. Null while there's no connection. */
    sync(next: LobbyState | null, id: string) {
      state = next;
      myId = id;
      people.sync(next, id);
      syncLitter();
    },

    /** The cup your guest has in hand, or waits for at the machine. */
    cup() {
      const { coffee = 0, drink, sips } = self() ?? {};
      return coffee ? { brewing: isBrewing(coffee), drink, sips } : null;
    },
    /** Where to stand to use something: the side you come from. */
    approach(target: Target): Spot {
      if (target.kind === "cashier") { return CASHIER; }
      if (target.kind === "grader") { return GRADER; }
      if (target.kind === "coffee") { return COFFEE; }
      if (target.kind === "bin") { return BIN; }
      if (target.kind === "lesson") { return clearSpot(LESSON); }
      if (target.kind === "tactics") { return clearSpot(TACTICS_TABLE); }
      if (target.kind === "lift") { return CAFE_LIFT; }
      if (target.kind === "gate") { return GATE; }
      if (target.kind !== "table") { return clearSpot(me); }
      const t = TABLES[target.table];
      const d = Math.max(0.1, distance(me, t));
      return { x: t.x + ((me.x - t.x) / d) * TABLE_RADIUS * 0.9, z: t.z + ((me.z - t.z) / d) * TABLE_RADIUS * 0.9 };
    },
    /** Fills the shelf with boosters, once cards can be drawn. */
    furnish(cards: CardArt) {
      art = cards;
      people.setPictures(showPictures);
      // pairs of each planet's, with an energy booster between them
      const places: [BoosterKind, number[]][] = [...PLANET_IDS.map((id, i): [BoosterKind, number[]] => [id, [-0.24, 0.24].map((x) => [-2.26, -0.94, 0.94, 2.26][i] + x)]), ["energy", [-1.6, 1.6]]];
      for (const [kind, spots] of places) {
        const pack = packPicture(kind);
        for (const x of spots) {
          const node = standing(pack, 0.36, 0.5, 2);
          node.position.set(x, SHELVES[2], -4.06);
          wares.addChild(node);
        }
      }
    },
    /** How many of each single card the cashier has. */
    setStock(next: Record<string, number>) { stock = next; restocked = true; },
    /** Names the single card on the shelf or counter under the mouse. Returns whether there is one. */
    wareUnder(global: Point | null): boolean {
      const found = global && shown.find(({ spot: { x, y, z } }) => {
        const middle = view.worldToScreen(scratch.set(x, y + WARE.height / 2, z), screen)?.clone();
        const corner = view.worldToScreen(scratch.set(x + WARE.width / 2, y + WARE.height, z), screen);
        return middle && corner && Math.abs(global.x - middle.x) < Math.abs(corner.x - middle.x) && Math.abs(global.y - middle.y) < Math.abs(corner.y - middle.y);
      });
      if (found) {
        const { card, copy } = wareOf(found.ware);
        wareNote.text = `${CARDS[card].name}\n${copy.graded ? `Grade ${copy.grade}, ${gradeName(copy.grade)}\n` : ""}${stock[found.ware] ?? 0} left, ${buyPrice(card, copy)} coins`;
      }
      if (found) { place(wareNote, found.spot.x, found.spot.y + WARE.height, found.spot.z); } else { wareNote.visible = false; }
      return !!found;
    },

    /** What's under a screen position: something to use, or a spot on the floor. */
    under(global: Point): { target: Target | null; spot: Spot } | null {
      const ray = view.screenToRay(global);
      if (ray.direction.y >= 0) { return null; }
      const hit = (y: number) => {
        const t = (y - ray.origin.y) / ray.direction.y;
        return { x: ray.origin.x + ray.direction.x * t, z: ray.origin.z + ray.direction.z * t };
      };
      const spot = hit(0), top = hit(0.4);
      const table = TABLES.findIndex((t) => distance(t, top) < 0.95);
      if (table !== -1) { return { target: { kind: "table", table }, spot }; }
      if (top.x < CAFE_LIFT.x - 0.6 && Math.abs(top.z - CAFE_LIFT.z + 0.6) < 1.7) { return { target: { kind: "lift" }, spot }; }
      if (top.x > GATE.x + 0.6 && Math.abs(top.z - GATE.z + 0.6) < 1.7) { return { target: { kind: "gate" }, spot }; }
      const lesson = school.find(({ at }) => distance(at, top) < 1.05);
      if (lesson) { return { target: { kind: lesson.kind }, spot }; }
      if (top.z < -2.5 && Math.abs(top.x - GRADER.x) < 1.4) { return { target: { kind: "grader" }, spot }; }
      if (top.z < -2.5 && Math.abs(top.x - COFFEE.x) < 0.65) { return { target: { kind: "coffee" }, spot }; }
      if (top.z < -2.4 && Math.abs(top.x - BIN.x) < 0.35 && self()?.coffee === CUP_IN_HAND) { return { target: { kind: "bin" }, spot }; }
      return { target: top.z < -2.5 && Math.abs(top.x) < 2.7 ? { kind: "cashier" } : null, spot };
    },

    /** The cashier says something. */
    remark(text: string) { remark = text; remarkTime = 4; },

    update(dt: number) {
      time += dt;
      people.walk(dt);
      arrangeWares();
      for (const { node, spot, ware, sparks } of shown) {
        if (spot.counter) { node.rotation.y = Math.sin(time * 1.1 + ware.length) * 0.22; }
        if (sparks) { sparks.rotation.y = time * 1.3; }
      }
      updateTosses();
      updateRobot(dt);
      people.draw(dt);
      const target = near();
      usable.visible = target !== null;
      if (target) {
        const at = target.kind === "table" ? TABLES[target.table] : target.kind === "lift" ? CAFE_LIFT : target.kind === "gate" ? GATE : { x: target.kind === "grader" ? GRADER.x : target.kind === "coffee" ? COFFEE.x : target.kind === "bin" ? BIN.x : target.kind === "lesson" ? LESSON.x : target.kind === "tactics" ? TACTICS_TABLE.x : 0, z: -2.1 };
        const size = target.kind === "table" ? 2.2 : 0.9;
        usable.position.set(at.x, 0.03, at.z);
        usable.scale.set(size, 1, size);
      }
      remarkTime = Math.max(0, remarkTime - dt);
      cashier.position.y = 0.18 + Math.abs(Math.sin(time * 9)) * (remarkTime > 3 ? 0.1 : 0);
      cashier.rotation.y = Math.max(-0.7, Math.min(0.7, Math.atan2(me.x, me.z + 3.7)));
      cashierNote.text = remarkTime > 0 ? remark : near()?.kind === "cashier" ? "" : "Cashier"; // up close it would cover the shelf
      place(cashierNote, 0, 1.36, -3.72);
      expert.position.y = 0.18 + Math.sin(time * 1.7) * 0.015;
      expert.rotation.y = Math.max(-0.7, Math.min(0.7, Math.atan2(me.x - GRADER.x, me.z + 3.7)));
      expertNote.text = near()?.kind === "grader" ? "" : "Card grading";
      place(expertNote, GRADER.x, 1.4, -3.72);
      // the teachers look up at whoever comes close
      school.forEach(({ at, kind, name, teacher }, i) => {
        const close = near()?.kind === kind;
        teacher.position.y = 0.2 + (close ? Math.abs(Math.sin(time * 5)) * 0.04 : Math.sin(time * 1.9 + i * 2) * 0.01);
        const facing = close ? Math.atan2(me.x - teacher.position.x, me.z - teacher.position.z) : -Math.PI / 2;
        teacher.rotation.y += (facing - teacher.rotation.y) * (1 - Math.exp(-6 * dt));
        schoolNotes[i].text = close ? "" : name;
        place(schoolNotes[i], at.x, 0, at.z + 0.95);
      });
      coffeeNote.text = near()?.kind === "coffee" || [...(state?.guests.values() ?? [])].some(({ coffee }) => isBrewing(coffee)) ? "" : "Free coffee";
      place(coffeeNote, COFFEE.x, 1.8, -3);
      liftNote.text = target?.kind === "lift" ? "" : "Lift: rooms and furniture";
      place(liftNote, landing + 0.2, 2.2, CAFE_LIFT.z - 0.35);
      const seekers = [...state?.seekers?.values() ?? []].map(({ name }) => name);
      gateNote.text = target?.kind === "gate" && !seekers.length ? "" : `The Long Night${seekers.length === 1 ? `\n${seekers[0]} looks for a partner` : seekers.length ? `\n${seekers.length} guests look for a partner` : ""}`;
      place(gateNote, pier - 0.2, 2.35, GATE.z - 0.35);
    },

    /** Follows your guest, and comes closer once you sit. */
    frame(position: Vector3, look: Vector3, aspect: number, dt: number) {
      const ease = 1 - Math.exp(-4 * dt);
      close += ((seated() ? 1 : 0) - close) * ease;
      const wide = Math.max(1, Math.min(1.6, 1.1 / aspect));
      // as far as the lift on the left and the airlock on the right: a narrow screen has to go further for that. The right has more room, as lists stand there
      const half = 2.6 * wide * aspect, x = Math.max(Math.min(0, half - 8.5), Math.min(Math.max(0, 10.2 - half), me.x)), z = Math.max(-0.9, Math.min(1.4, me.z));
      focus.x += ((seated() ? TABLES[self().table].x : x) - focus.x) * ease;
      focus.z += ((seated() ? TABLES[self().table].z : z) - focus.z) * ease;
      const far = wide * (1 - close * 0.35);
      position.set(focus.x, 5.6 * far, focus.z + 6.9 * far);
      look.set(focus.x, 0.3, focus.z - 0.9 * (1 - close) + close * 0.35);
    },
  };
}
export type Lobby = ReturnType<typeof createLobby>;
