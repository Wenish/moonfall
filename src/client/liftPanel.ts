import { Container, Graphics } from "pixi.js";
import type { LiftHome, LiftView } from "../lift.js";
import type { OwnProfile } from "../shared/collection.js";
import { HOME_NAME_LENGTH, LAYOUTS, MAX_HOMES, RING_SECONDS, SIZES, homePrice, type Access, type Layout } from "../shared/home.js";
import { createField } from "./searchField.js";
import { createSheet } from "./sheet.js";
import { audio } from "./sound.js";
import { COLORS, frame, label } from "./theme.js";
import { Button, tile as surface } from "./widgets.js";

/** Where someone is, or wants to go. */
export type Stop = { to: "cafe" } | { to: "store" } | { to: "home"; home: string };
export interface LiftActions {
  /** Asks the server for the rooms there are. */
  ask(search: string, page: number): void;
  go(stop: Stop): void;
  make(layout: string, name: string): void;
  stopRinging(): void;
}

const COLUMN = 420, GAP = 24, EDGE = 24, TOP = 66, ROW = 50, LINE = 8, SHOWN = 8;

/** What says who may come in: an open door, a bell or a lock. */
export function drawAccess(g: Graphics, access: Access, x: number, y: number, color: number): Graphics {
  if (access === "bell") { return g.moveTo(x - 7, y + 4).quadraticCurveTo(x - 5, y + 2, x - 5, y - 2).arc(x, y - 2, 5, Math.PI, 0).quadraticCurveTo(x + 5, y + 2, x + 7, y + 4).closePath().fill(color).circle(x, y + 6.5, 2).fill(color); }
  if (access === "closed") { return g.roundRect(x - 6, y - 1, 12, 9, 2).fill(color).moveTo(x - 4, y - 2).arc(x, y - 2, 4, Math.PI, 0).stroke({ width: 2, color }); }
  return g.rect(x - 6, y - 8, 12, 16).stroke({ width: 2, color }).poly([x - 5, y - 7, x + 2, y - 4, x + 2, y + 9, x - 5, y + 7]).fill(color);
}
/** A floor plan from above, in a square `size` wide around 0. */
function drawPlan(g: Graphics, { map }: Layout, size: number): Graphics {
  const cell = size / 14, left = (-map[0].length / 2) * cell, top = (-map.length / 2) * cell;
  map.forEach((row, z) => [...row].forEach((tile, x) => { if (tile !== " ") { g.roundRect(left + x * cell + 0.6, top + z * cell + 0.6, cell - 1.2, cell - 1.2, 1.5).fill(tile === "D" ? COLORS.lamp : COLORS.violet); } }));
  return g;
}

/** What opens at the lift: where it goes, a page to make a room, and waiting at someone's door. */
export function createLiftPanel(actions: LiftActions) {
  const sheet = createSheet(() => { if (page === "ringing") { actions.stopRinging(); } hideFields(); });
  const { box } = sheet;
  const pages = { list: new Container(), make: new Container(), ringing: new Container() };
  let page: keyof typeof pages = "list";
  box.addChild(...Object.values(pages));
  let view: LiftView | null = null, here: Stop = { to: "cafe" }, profile: OwnProfile | null = null, typed = "", asked = 0;

  const search = createField({ id: "room-search", type: "search", most: 40, hint: "Search rooms or owners", about: "Search rooms by name or owner", escaped() { if (search.empty()) { search.leave(); } else { search.set(""); find(""); } } }, find, () => {});
  const name = createField({ id: "room-name", type: "text", most: HOME_NAME_LENGTH, hint: "Name of your room", about: "Name of your room", escaped: () => name.leave() }, (text) => { typed = text; }, () => {});
  function hideFields() { search.show(false); name.show(false); }
  /** Asks once they stop typing for a moment. */
  function find(text: string) { clearTimeout(asked); asked = window.setTimeout(() => actions.ask(text, 0), 250); }

  function show(next: keyof typeof pages) {
    page = next;
    for (const [id, each] of Object.entries(pages)) { each.visible = id === next; }
    if (next !== "list") { search.leave(); }
    draw();
  }
  const isHere = (stop: Stop) => stop.to === here.to && (stop.to !== "home" || here.to !== "home" || stop.home === here.home);

  const empty = (each: Container) => { for (const child of each.removeChildren()) { child.destroy({ children: true }); } };
  /** Something to press as wide as it says, lit while the mouse is on it. */
  function row(parent: Container, x: number, y: number, width: number, height: number, on: number | null, press: (() => void) | null) {
    const node = new Container({ x, y, eventMode: "static", cursor: press ? "pointer" : "default" }), back = new Graphics();
    const paint = (hovered: boolean) => surface(back.clear(), 0, 0, width, height, 14, on, hovered && press !== null);
    paint(false);
    node.addChild(back);
    node.on("pointerover", () => { if (press) { paint(true); audio.play("hover"); } });
    node.on("pointerout", () => paint(false));
    if (press) { node.on("pointertap", () => { audio.play("click"); press(); }); }
    parent.addChild(node);
    return node;
  }
  const write = (parent: Container, text: string, size: number, x: number, y: number, most: number, fill: number = COLORS.text, anchor = 0) => {
    const node = label(text, size, { fill, fontWeight: size > 17 ? "800" : "700" });
    node.anchor.set(anchor, 0.5);
    node.scale.set(Math.min(1, most / node.width));
    node.position.set(x, y);
    parent.addChild(node);
    return node;
  };
  function homeRow(parent: Container, home: LiftHome, y: number, own: boolean) {
    const stop: Stop = { to: "home", home: home.id }, at = isHere(stop), full = home.full && !own, { size } = LAYOUTS[home.layout];
    const node = row(parent, 0, y, COLUMN, ROW, at ? COLORS.teal : null, at || full ? null : () => actions.go(stop));
    drawAccess(node.addChild(new Graphics()), home.access, 24, ROW / 2 - 1, home.access === "open" ? COLORS.teal : home.access === "bell" ? COLORS.lamp : COLORS.muted);
    write(node, home.name, 18, 46, own ? ROW / 2 : 17, COLUMN - 160, full ? COLORS.muted : COLORS.text);
    if (!own) { write(node, `by ${home.host || "someone"}`, 14, 46, 36, COLUMN - 160, COLORS.muted); }
    write(node, at ? "You're here" : full ? "Full" : `${home.inside} of ${SIZES[size].guests} inside`, 15, COLUMN - 16, ROW / 2, 120, at ? COLORS.teal : home.inside ? COLORS.lamp : COLORS.muted, 1);
  }

  function drawList() {
    const list = pages.list, stacked = sheet.shape() === "tall";
    empty(list);
    const own = new Container({ x: EDGE, y: TOP }), others = new Container();
    list.addChild(own, others);
    const half = (COLUMN - 12) / 2;
    ([["cafe", "Café", "Tables, cards and coffee"], ["store", "Furniture store", "For rooms of your own"]] as const).forEach(([to, title, about], i) => {
      const stop: Stop = { to }, at = isHere(stop), node = row(own, i * (half + 12), 0, half, 74, at ? COLORS.teal : null, at ? null : () => actions.go(stop));
      write(node, title, 20, half / 2, 28, half - 20, i ? COLORS.pink : COLORS.lamp, 0.5);
      write(node, at ? "You're here" : about, 14, half / 2, 53, half - 16, at ? COLORS.teal : COLORS.muted, 0.5);
    });
    let y = 96;
    const mine = view?.mine ?? [];
    write(own, "Your rooms", 17, 2, y + 8, COLUMN, COLORS.muted);
    y += 28;
    for (const home of mine) { homeRow(own, home, y, true); y += ROW + LINE; }
    if (view && mine.length < MAX_HOMES) {
      const node = row(own, 0, y, COLUMN, ROW, mine.length ? null : COLORS.lamp, () => { typed = ""; name.set(""); show("make"); });
      node.addChild(new Graphics().moveTo(24, ROW / 2 - 7).lineTo(24, ROW / 2 + 7).moveTo(17, ROW / 2).lineTo(31, ROW / 2).stroke({ width: 3, color: COLORS.lamp, cap: "round" }));
      write(node, "New room", 18, 46, ROW / 2, COLUMN - 160);
      const price = homePrice("S", mine.length);
      write(node, price ? `from ${price} coins` : "The first is free", 15, COLUMN - 16, ROW / 2, 180, COLORS.lamp, 1);
      y += ROW + LINE;
    }
    // room for all of them, so nothing jumps once they're here
    const least = 96 + 28 + (stacked ? 2 : MAX_HOMES) * (ROW + LINE);
    y = Math.max(y, least);
    others.position.set(stacked ? EDGE : EDGE + COLUMN + GAP, stacked ? TOP + y + 14 : TOP);
    write(others, "Rooms of other guests", 17, 2, 8, COLUMN, COLORS.muted);
    const top = 74, homes = view?.homes ?? [];
    homes.slice(0, SHOWN).forEach((home, i) => homeRow(others, home, top + i * (ROW + LINE), false));
    if (view && !homes.length) {
      write(others, view.search ? "No room is called that" : "No rooms yet. Be the first!", 17, COLUMN / 2, top + 60, COLUMN, COLORS.muted, 0.5);
    }
    const bottom = top + SHOWN * (ROW + LINE);
    if (view && (view.page > 0 || view.more)) {
      const turn = (to: number) => actions.ask(view.search, to), before = new Button("Back", 110, 40, "quiet", () => turn(view.page - 1)), after = new Button("More", 110, 40, "quiet", () => turn(view.page + 1));
      before.set("Back", view.page > 0);
      after.set("More", view.more);
      before.position.set(0, bottom + 2);
      after.position.set(COLUMN - 110, bottom + 2);
      others.addChild(before, after);
      write(others, `Page ${view.page + 1}`, 15, COLUMN / 2, bottom + 22, 100, COLORS.muted, 0.5);
    }
    sheet.resize(EDGE * 2 + (stacked ? COLUMN : COLUMN * 2 + GAP), stacked ? others.y + bottom + 60 : TOP + Math.max(y, bottom + 44) + 16);
    sheet.title("Where to?");
    searchAt = { x: others.x, y: others.y + 24 };
  }
  let searchAt = { x: 0, y: 0 }, layout = Object.keys(LAYOUTS)[0];

  function drawMake() {
    const make = pages.make, stacked = sheet.shape() === "tall", across = stacked ? 2 : 3, width = stacked ? COLUMN : 600, wide = (width - 12 * (across - 1)) / across, high = 164, owned = view?.mine.length ?? 0;
    empty(make);
    Object.entries(LAYOUTS).forEach(([id, plan], i) => {
      const price = homePrice(plan.size, owned), node = row(make, EDGE + (i % across) * (wide + 12), TOP + 62 + Math.floor(i / across) * (high + 12), wide, high, id === layout ? COLORS.lamp : null, () => { layout = id; draw(); });
      const drawn = node.addChild(new Graphics({ x: wide / 2, y: 55 }));
      drawPlan(drawn, plan, Math.min(wide - 30, 112));
      write(node, `${plan.name}, ${plan.size}`, 18, wide / 2, 118, wide - 16, COLORS.text, 0.5);
      write(node, price ? `${price} coins` : "Free", 16, wide / 2, 142, wide - 16, price > (profile?.coins ?? 0) ? COLORS.muted : price ? COLORS.lamp : COLORS.teal, 0.5);
    });
    const bottom = TOP + 62 + Math.ceil(6 / across) * (high + 12), { size } = LAYOUTS[layout], price = homePrice(size, owned), short = price - (profile?.coins ?? 0);
    write(make, `Size ${size}: up to ${SIZES[size].guests} guests and ${SIZES[size].pieces} pieces of furniture`, 16, EDGE + width / 2, bottom + 14, width, COLORS.muted, 0.5);
    const back = new Button("Back", 130, 54, "quiet", () => show("list"));
    const go = new Button("", width - 142, 54, "primary", () => actions.make(layout, typed));
    go.set(short > 0 ? `${short} coins short` : price ? `Make it for ${price} coins` : "Make my room", short <= 0);
    back.position.set(EDGE, bottom + 38);
    go.position.set(EDGE + 142, bottom + 38);
    make.addChild(back, go);
    sheet.resize(EDGE * 2 + width, bottom + 38 + 54 + 22);
    sheet.title("A room of your own");
  }

  const left = new Graphics();
  let ringing = 0;
  const bell = new Graphics({ x: 210, y: 118 }), waits = label("", 17, { fill: COLORS.muted, align: "center" }), stop = new Button("Never mind", 200, 50, "quiet", () => { actions.stopRinging(); show("list"); });
  waits.anchor.set(0.5);
  waits.position.set(210, 176);
  stop.position.set(110, 234);
  drawAccess(bell, "bell", 0, 0, COLORS.lamp).scale.set(3.4);
  pages.ringing.addChild(bell, waits, left, stop);

  function draw() {
    if (!sheet.isOpen()) { return; }
    if (page === "list") { drawList(); } else if (page === "make") { drawMake(); }
    placeFields();
  }
  function placeFields() {
    const open = sheet.isOpen();
    search.show(open && page === "list");
    name.show(open && page === "make");
    if (open && page === "list") { sheet.cover(search, searchAt.x, searchAt.y, COLUMN, 40); }
    if (open && page === "make") { sheet.cover(name, EDGE, TOP, sheet.shape() === "tall" ? COLUMN : 600, 46); }
  }
  show("list");

  return {
    root: sheet.root, isOpen: sheet.isOpen,
    close() { sheet.close(); },
    /** Without asking the server to stop: it has answered. */
    done() { page = "list"; sheet.close(); },
    open(at: Stop) {
      here = at;
      search.set("");
      sheet.open();
      show("list");
      actions.ask("", 0);
    },
    set(next: LiftView) { view = next; draw(); },
    setProfile(next: OwnProfile) { profile = next; if (page === "make") { draw(); } },
    /** Someone's bell rings, for this room. */
    ring(home: string) {
      ringing = RING_SECONDS;
      waits.text = `You ring at ${home}.\nThe owner sees that you're at the door`;
      sheet.open();
      show("ringing");
      sheet.resize(420, 308);
      sheet.title("Ding dong");
    },
    /** Back to the list, after a door stayed shut. */
    refused() { if (sheet.isOpen()) { show("list"); } },
    /** The main button, for Space. */
    press() { if (page === "make") { actions.make(layout, typed); } },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); draw(); },
    tick(dt: number) {
      if (!sheet.isOpen()) { return; }
      placeFields();
      if (page !== "ringing") { return; }
      ringing = Math.max(0, ringing - dt);
      bell.rotation = Math.sin(ringing * 16) * 0.22 * Math.max(0, Math.sin(ringing * 2));
      left.clear().roundRect(60, 212, 300, 6, 3).fill(COLORS.inset).roundRect(60, 212, Math.max(6, 300 * (ringing / RING_SECONDS)), 6, 3).fill(COLORS.lamp);
    },
  };
}

/** The lift's doors, over the whole screen: they close when you get in, and open where you get out. */
export function createDoors() {
  const root = new Container({ visible: false, eventMode: "static" }), sides = [-1, 1].map((side) => { const g = new Graphics(); root.addChild(g); return { side, g }; });
  let size = { width: 1280, height: 720 }, shut = 0, goal = 0, done: (() => void) | null = null;
  function draw() {
    const { width, height } = size, half = width / 2, y = height * 0.44, r = Math.min(120, width * 0.16);
    for (const { side, g } of sides) {
      const x = side < 0 ? 0 : half;
      frame(g.clear().rect(x, 0, half, height).fill(0x1d1636), x + (side < 0 ? 24 : 34), 40, half - 58, height - 80, 26, { fill: 0x2c2358, alpha: 1 });
      g.rect(side < 0 ? half - 5 : half, 0, 5, height).fill(COLORS.teal);
      // half a moon on each
      g.moveTo(half, y - r).arc(half, y, r, -Math.PI / 2, Math.PI / 2, side < 0).closePath().fill(0xb49ae8);
      for (const [cx, cy, wide] of [[0.42, -0.3, 0.2], [-0.45, 0.25, 0.26], [0.4, 0.4, 0.14]].filter(([cx]) => Math.sign(cx) === side)) { g.circle(half + cx * r, y + cy * r, wide * r).fill(0x8a72c4); }
    }
  }
  const move = (to: number) => new Promise<void>((resolve) => { done?.(); goal = to; done = resolve; root.visible = true; });
  return {
    root,
    shut: () => move(1),
    open: () => move(0),
    layout(width: number, height: number) { size = { width, height }; draw(); },
    tick(dt: number) {
      if (!root.visible) { return; }
      shut = goal > shut ? Math.min(goal, shut + dt * 3) : Math.max(goal, shut - dt * 2.4);
      const eased = shut * shut * (3 - 2 * shut);
      for (const { side, g } of sides) { g.x = side * (1 - eased) * (size.width / 2 + 10); }
      if (shut === goal) { root.visible = goal > 0; const finished = done; done = null; finished?.(); }
    },
  };
}
