import { Container, Graphics, Point, Rectangle } from "pixi.js";
import type { OwnProfile } from "../shared/collection.js";
import { FURNITURE } from "../shared/furniture.js";
import { FLOORS, HOME_NAME_LENGTH, SIZES, WALLS, sizeOf, whyNotPlace, type Access, type Paint, type Piece } from "../shared/home.js";
import { createDialog } from "./dialog.js";
import { countTag, createFurnitureTile, type FurniturePictures, type FurnitureTile } from "./furnitureTiles.js";
import type { HomeFloor } from "./home.js";
import { drawAccess } from "./liftPanel.js";
import { touchZoom } from "./screen.js";
import { createField } from "./searchField.js";
import { createSheet } from "./sheet.js";
import { audio } from "./sound.js";
import { COLORS, frame, label } from "./theme.js";
import { Button, tile as surface } from "./widgets.js";

type Where = Pick<Piece, "kind" | "x" | "z" | "turn">;
/** The piece in your hand: from the inventory without an `id`, or one that already stands here. */
interface Held extends Where { id: string | null; }
export interface FurnishActions {
  send(type: "placePiece" | "movePiece" | "packPiece" | "switchLamp", data: object): void;
  say(text: string, color: number): void;
  settings(): void;
  done(): void;
}

const CARD = { width: 92, height: 92, gap: 8 }, EDGE = 14, HEIGHT = 170;

/**
 * Furnishing a room of your own: the inventory along the lower edge, and what to do with a piece above it. The room is a grid
 * (`home.ts`), and the server has the last word.
 */
export function createFurnish(grid: HomeFloor["grid"], pictures: FurniturePictures, actions: FurnishActions) {
  const root = new Container({ visible: false }), panel = new Container({ eventMode: "static" }), back = new Graphics(), shelf = new Container({ x: EDGE, y: 64 }), tools = new Container({ x: EDGE, y: 12 });
  panel.on("pointerdown", (e) => e.stopPropagation());
  const hint = label("", 17, { fontWeight: "700" }), none = label("", 17, { fill: COLORS.muted });
  hint.anchor.set(0, 0.5);
  none.anchor.set(0, 0.5);
  none.position.set(EDGE + 8, 64 + CARD.height / 2);
  const before = new Button("‹", 34, CARD.height, "quiet", () => { first -= shownCount(); arrange(); }), after = new Button("›", 34, CARD.height, "quiet", () => { first += shownCount(); arrange(); });
  const turn = new Button("", 110, 42, "quiet", () => rotate()), put = new Button("Put it here", 132, 42, "primary", () => place()), pack = new Button("", 128, 42, "quiet", () => packUp());
  const lamp = new Button("", 116, 42, "quiet", () => { if (selected) { actions.send("switchLamp", { id: selected }); } }), stop = new Button("Cancel", 96, 42, "quiet", () => cancel());
  tools.addChild(turn, put, pack, lamp, stop);
  panel.addChild(back, shelf, none, tools, hint, before, after);
  const top = new Container(), room = new Button("Room settings", 170, 46, "quiet", () => actions.settings()), done = new Button("Done", 120, 46, "primary", () => { audio.play("click"); actions.done(); });
  top.addChild(room, done);
  root.addChild(panel, top);

  let open = false, touch = false, held: Held | null = null, selected: string | null = null, first = 0, width = 900, zoom = 1, size = { width: 1280, height: 720 };
  let inventory: Record<string, number> = {}, tiles: FurnitureTile[] = [];
  /** What was sent and doesn't show in the room yet. */
  let pending: { piece: Held; known: number; time: number } | null = null;
  /** A pointer that's down: on a piece, on the one in your hand, or on the floor. */
  let press: { on: "piece" | "held" | "floor"; from: Point; last: Point; offset: [number, number]; moved: boolean } | null = null;

  /** A tile of the inventory that's pressed: drag it into the room, or let go to have it in your hand. */
  let dragged: { kind: string; from: Point; out: boolean } | null = null, counted = 0;

  const others = (id: string | null) => grid.pieces().filter((piece) => piece.id !== id);
  const problem = (piece: Held) => whyNotPlace(grid.layout(), others(piece.id), piece);
  const selectedPiece = () => grid.pieces().find(({ id }) => id === selected) ?? null;
  const refuse = (reason: string) => { audio.play("error"); actions.say(reason, COLORS.danger); };

  function show() {
    const piece = held ?? pending?.piece ?? null;
    grid.show(piece, piece?.id ?? null, held ? problem(held) === null : true);
    grid.choose(held ? null : selected);
    redraw();
  }
  /** The tile at the back left of a piece whose middle is under the pointer. */
  function around(at: [number, number], piece: Where): [number, number] {
    const [across, deep] = sizeOf(piece);
    return [at[0] - Math.floor((across - 1) / 2), at[1] - Math.floor((deep - 1) / 2)];
  }
  /** Takes one out of the inventory. It appears where there's room for it, next to you if possible. */
  function take(kind: string) {
    const [mx, mz] = grid.mine(), { map } = grid.layout();
    const piece: Held = { id: null, kind, x: mx, z: mz, turn: held?.kind === kind ? held.turn : 0 };
    let best: [number, number] | null = null, far = Infinity;
    for (let z = 0; z < map.length; z++) {
      for (let x = 0; x < map[0].length; x++) {
        const away = Math.hypot(x - mx, z - mz);
        if (away < far && problem({ ...piece, x, z }) === null) { best = [x, z]; far = away; }
      }
    }
    if (!best) { const reason = problem(piece); return refuse(reason?.startsWith("The room is full") || reason?.includes("at most") ? reason : "There's no room left for it"); }
    [piece.x, piece.z] = best;
    held = piece;
    selected = null;
    show();
  }
  function rotate() {
    if (held) {
      // around its middle, as well as tiles allow
      const [a, b] = sizeOf(held), turned = { ...held, turn: (held.turn + 1) % 4 }, [c, d] = sizeOf(turned);
      Object.assign(held, turned, { x: held.x + Math.trunc((a - c) / 2), z: held.z + Math.trunc((b - d) / 2) });
      audio.play("click");
      return show();
    }
    const piece = selectedPiece();
    if (!piece) { return; }
    const { id, kind, x, z } = piece, turned: Held = { id, kind, x, z, turn: (piece.turn + 1) % 4 };
    audio.play("click");
    // where it doesn't fit that way, you find it another place
    if (problem(turned)) { held = turned; return show(); }
    send(turned);
  }
  function send(piece: Held) {
    const { id, kind, x, z, turn } = piece;
    pending = { piece, known: grid.pieces().length, time: 1.5 };
    if (id) { actions.send("movePiece", { id, x, z, turn }); } else { actions.send("placePiece", { kind, x, z, turn }); }
  }
  function place() {
    if (!held) { return; }
    const reason = problem(held);
    if (reason) { return refuse(reason); }
    audio.play("creatureMove");
    const piece = held;
    send(piece);
    held = null;
    // with the mouse, the next one of its kind is in your hand at once
    if (!piece.id && !touch && (inventory[piece.kind] ?? 0) > 1) { held = { ...piece }; }
    if (piece.id) { selected = piece.id; }
    show();
  }
  function packUp() {
    const id = held?.id ?? selected;
    if (!id) { return; }
    audio.play("click");
    actions.send("packPiece", { id });
    held = null;
    selected = null;
    show();
  }
  function cancel() { held = null; selected = null; show(); }

  const kinds = () => Object.keys(FURNITURE).filter((kind) => inventory[kind] > 0);
  const shownCount = () => Math.max(1, Math.floor((width - EDGE * 2 - 84 + CARD.gap) / (CARD.width + CARD.gap)));
  /** Fills the shelf with what's in the inventory. */
  function arrange() {
    const all = kinds(), fits = shownCount(), paged = all.length > Math.floor((width - EDGE * 2 + CARD.gap) / (CARD.width + CARD.gap)), most = paged ? fits : all.length;
    first = Math.max(0, Math.min(first, Math.ceil(all.length / fits) * fits - fits));
    for (const child of shelf.removeChildren()) { child.destroy({ children: true }); }
    tiles = all.slice(paged ? first : 0, (paged ? first : 0) + most).map((kind, i) => {
      const tile = createFurnitureTile(pictures, kind, CARD.width, CARD.height, () => { if (held?.kind === kind && !held.id) { cancel(); } else { take(kind); } }, (at) => { dragged = { kind, from: at.clone(), out: false }; });
      tile.note(countTag(inventory[kind]));
      tile.node.x = (paged ? 42 : 0) + i * (CARD.width + CARD.gap);
      shelf.addChild(tile.node);
      return tile;
    });
    before.visible = after.visible = paged;
    before.position.set(EDGE, 64);
    after.position.set(width - EDGE - 34, 64);
    before.set("‹", first > 0);
    after.set("›", first + fits < all.length);
    none.text = all.length ? "" : grid.pieces().length ? "Everything you own stands in a room. There's more in the furniture store" : "Your inventory is empty. Take the lift to the furniture store";
    none.scale.set(1);
    none.scale.set(Math.min(1, (width - EDGE * 2 - 16) / Math.max(1, none.width)));
    redraw();
  }
  function redraw() {
    const piece = held ?? selectedPiece(), standing = !!piece?.id;
    const buttons: [Button, boolean][] = [[put, !!held], [turn, !!piece], [pack, standing], [lamp, !held && !!piece && !!FURNITURE[piece.kind].lamp], [stop, !!held]];
    turn.set(touch ? "Turn" : "Turn (R)");
    pack.set(touch ? "Pack up" : "Pack up (X)");
    lamp.set((selectedPiece()?.on ?? true) ? "Switch off" : "Switch on");
    put.set("Put it here", !!held && problem(held) === null);
    let x = 0;
    for (const [button, on] of buttons) { button.visible = on; if (on) { button.x = x; x += button.width + 8; } }
    const { size } = grid.layout();
    hint.text = held ? "" : piece ? FURNITURE[piece.kind].name : `${touch ? "Tap" : "Click"} a piece, or drag it. ${grid.pieces().length} of ${SIZES[size].pieces} pieces stand here`;
    hint.position.set(EDGE + (x ? x + 10 : 8), 33);
    hint.scale.set(1);
    hint.scale.set(Math.min(1, Math.max(0.1, (width - hint.x - EDGE) / Math.max(1, hint.width))));
    for (const tile of tiles) { tile.set(!!held && !held.id && held.kind === tile.kind); }
  }

  return {
    root,
    isOn: () => open,
    /** Units from the bottom that it covers. */
    height: () => (HEIGHT + 12) * zoom,
    start(fingers: boolean) { open = root.visible = true; touch = fingers; held = selected = pending = press = dragged = null; grid.open(true); arrange(); show(); },
    stop() { if (!open) { return; } open = root.visible = false; held = selected = pending = press = dragged = null; grid.open(false); },
    setProfile({ furniture }: OwnProfile) {
      if (JSON.stringify(furniture) === JSON.stringify(inventory)) { return; }
      inventory = { ...furniture };
      if (open) { if (held && !held.id && !inventory[held.kind]) { held = null; } arrange(); show(); }
    },
    /** The server said no: what was sent isn't going to show. */
    denied() { pending = null; if (open) { show(); } },
    turn: rotate, take, packUp, cancel,
    /** Lets go of what's in your hand, or returns that there was nothing. */
    escape(): boolean { if (!held && !selected) { return false; } cancel(); return true; },

    down(at: Point, fingers: boolean) {
      touch = fingers;
      const tile = grid.tile(at);
      if (held) {
        if (!touch) { this.move(at, false); return place(); }
        press = { on: "held", from: at.clone(), last: at.clone(), offset: tile ? [held.x - tile[0], held.z - tile[1]] : [0, 0], moved: false };
        // next to it, it comes to the finger
        const [across, deep] = sizeOf(held);
        if (tile && (tile[0] < held.x - 1 || tile[0] > held.x + across || tile[1] < held.z - 1 || tile[1] > held.z + deep)) { const [x, z] = around(tile, held); press.offset = [x - tile[0], z - tile[1]]; Object.assign(held, { x, z }); show(); }
        return;
      }
      const id = grid.pieceUnder(at), piece = grid.pieces().find((each) => each.id === id);
      selected = piece ? id : null;
      press = { on: piece ? "piece" : "floor", from: at.clone(), last: at.clone(), offset: piece && tile ? [piece.x - tile[0], piece.z - tile[1]] : [0, 0], moved: false };
      if (piece) { audio.play("click"); }
      show();
    },
    move(at: Point, pressed: boolean) {
      if (dragged && pressed) {
        if (!dragged.out && dragged.from.y - at.y < 30) { return; }
        if (!dragged.out) { dragged.out = true; if (held?.kind !== dragged.kind || held.id) { held = null; take(dragged.kind); } }
        const over = held && grid.tile(at);
        if (over) { const [x, z] = around(over, held); if (x !== held.x || z !== held.z) { Object.assign(held, { x, z }); show(); } }
        return;
      }
      const tile = grid.tile(at);
      if (!press) {
        if (!held || pressed || touch || !tile) { return; }
        const [x, z] = around(tile, held);
        if (x !== held.x || z !== held.z) { Object.assign(held, { x, z }); show(); }
        return;
      }
      if (!press.moved && Math.hypot(at.x - press.from.x, at.y - press.from.y) < 8) { return; }
      press.moved = true;
      if (press.on === "floor") { grid.pan(press.last, at); press.last.copyFrom(at); return; }
      if (press.on === "piece" && !held) { const piece = selectedPiece(); if (piece) { const { id, kind, x, z, turn } = piece; held = { id, kind, x, z, turn }; } }
      if (!held || !tile) { return; }
      const x = tile[0] + press.offset[0], z = tile[1] + press.offset[1];
      if (x !== held.x || z !== held.z) { Object.assign(held, { x, z }); show(); }
    },
    up() {
      const was = press, from = dragged;
      press = dragged = null;
      // where it doesn't fit, it stays in your hand
      if (from?.out) { if (held && !problem(held)) { place(); if (!held?.id) { cancel(); } } return; }
      if (was?.on !== "piece" || !held) { return; }
      // dropped where it can't stand, it goes back
      const reason = problem(held), piece = selectedPiece();
      if (piece && piece.x === held.x && piece.z === held.z && piece.turn === held.turn) { held = null; return show(); }
      if (reason) { held = null; show(); return refuse(reason); }
      place();
    },

    layout(w: number, h: number, scale: number) {
      size = { width: w, height: h };
      zoom = Math.min(touchZoom(w, h, scale), (h * 0.5) / HEIGHT);
      width = Math.min(1000, (w - 16) / zoom);
      frame(back.clear(), 0, 0, width, HEIGHT, 22, { alpha: 0.95 });
      panel.scale.set(zoom);
      panel.position.set((w - width * zoom) / 2, h - (HEIGHT + 8) * zoom);
      grid.cover(((HEIGHT + 12) * zoom) / h);
      top.scale.set(zoom);
      top.position.set(w - 316 * zoom, 14);
      done.x = 182;
      room.hitArea = new Rectangle(-4, -8, 178, 62);
      if (open) { arrange(); }
    },
    tick(dt: number) {
      if (!open) { return; }
      if (selected && !selectedPiece()) { selected = null; show(); }
      if (counted !== grid.pieces().length) { counted = grid.pieces().length; arrange(); }
      if (!pending) { return; }
      const { piece, known } = pending, shown = grid.pieces().find(({ id }) => id === piece.id);
      pending.time -= dt;
      const there = piece.id ? shown?.x === piece.x && shown.z === piece.z && shown.turn === piece.turn : grid.pieces().length > known;
      if (there || pending.time <= 0) { pending = null; show(); }
    },
  };
}

const CHOICES: [Access, string, string][] = [["open", "Open", "Everyone can come in"], ["bell", "Bell", "You let guests in one by one, while you're here"], ["closed", "Closed", "Only you. Others don't see it in the lift"]];

/** Your room's name and colors, who may come in, and giving it up. */
export function createRoomSettings(actions: { change(data: { name?: string; access?: Access; floor?: string; wall?: string }): void; remove(): void }) {
  let before = "", written = "";
  const save = () => { const next = written.trim(); if (next && next !== before) { before = next; actions.change({ name: next }); } };
  const sheet = createSheet(() => { save(); field.show(false); }), { box } = sheet, WIDTH = 440, dialog = createDialog();
  const field = createField({ id: "room-title", type: "text", most: HOME_NAME_LENGTH, hint: "Name of your room", about: "Name of your room", escaped: () => field.leave() }, (text) => { written = text; }, save);
  let access: Access = "open";
  const rows = CHOICES.map(([id, title, about], i) => {
    const node = new Container({ x: 24, y: 134 + i * 70, eventMode: "static", cursor: "pointer" }), back = new Graphics(), name = label(title, 19, { fontWeight: "800" }), text = label(about, 15, { fill: COLORS.muted });
    name.position.set(56, 9);
    text.position.set(56, 34);
    const draw = (hovered = false) => surface(back.clear(), 0, 0, WIDTH - 48, 62, 14, id === access ? COLORS.teal : null, hovered);
    node.addChild(back, drawAccess(new Graphics(), id, 28, 30, COLORS.lamp), name, text);
    node.on("pointerover", () => { draw(true); audio.play("hover"); });
    node.on("pointerout", () => draw());
    node.on("pointertap", () => { audio.play("click"); if (id !== access) { access = id; actions.change({ access }); for (const row of rows) { row.draw(); } } });
    box.addChild(node);
    return { draw };
  });
  /** The colors to choose from. The room behind shows the one that's picked at once. */
  const paints = (["floor", "wall"] as const).map((what, row) => {
    const node = new Container({ x: 24, y: 352 + row * 76 }), title = label("", 17, { fill: COLORS.muted }), dots = new Graphics({ y: 26 }), all: Record<string, Paint> = what === "floor" ? FLOORS : WALLS, ids = Object.keys(all), apart = (WIDTH - 48) / ids.length;
    title.x = 2;
    let now = ids[0], over = -1;
    const at = (x: number) => Math.max(0, Math.min(ids.length - 1, Math.floor(x / apart)));
    const draw = () => {
      title.text = `${what === "floor" ? "Floor" : "Wall"}: ${all[ids[over]]?.name ?? all[now].name}`;
      dots.clear();
      ids.forEach((id, i) => {
        const x = i * apart + 3;
        dots.roundRect(x, 0, apart - 6, 34, 10).fill(all[id].color).stroke({ width: id === now ? 3.5 : 1.5, color: id === now ? COLORS.teal : COLORS.text, alpha: id === now ? 1 : i === over ? 0.8 : 0.3 });
      });
    };
    Object.assign(dots, { eventMode: "static", cursor: "pointer", hitArea: new Rectangle(0, -6, WIDTH - 48, 46) });
    dots.on("pointermove", (e) => { const next = e.pointerType === "touch" ? -1 : at(e.getLocalPosition(dots).x); if (next !== over) { over = next; draw(); } });
    dots.on("pointerout", () => { over = -1; draw(); });
    dots.on("pointertap", (e) => { const id = ids[at(e.getLocalPosition(dots).x)]; audio.play("click"); if (id !== now) { now = id; actions.change({ [what]: id }); draw(); } });
    node.addChild(title, dots);
    box.addChild(node);
    return { set(id: string) { now = id in all ? id : ids[0]; over = -1; draw(); } };
  });
  const who = label("Who can come in", 17, { fill: COLORS.muted });
  who.position.set(26, 108);
  const remove = new Button("Give this room up", 230, 46, "quiet", () => dialog.ask({
    title: "Give this room up?", text: "It's gone for good, and everyone in it goes back to the café. Your furniture goes to your inventory, but what the room cost isn't paid back.",
    answers: [{ text: "Keep it", kind: "primary", press: () => {} }, { text: "Give it up", press: () => { sheet.close(); actions.remove(); } }],
  }));
  remove.position.set(24, 510);
  const tip = label("To send a guest out, click them", 15, { fill: COLORS.muted, wordWrap: true, wordWrapWidth: 150 });
  tip.anchor.set(0, 0.5);
  tip.position.set(268, 533);
  box.addChild(who, remove, tip);
  const root = new Container();
  root.addChild(sheet.root, dialog.root);
  return {
    root, isOpen: sheet.isOpen,
    /** Returns whether it was only the question that closed. */
    close() { if (dialog.isOpen()) { dialog.close(); return; } sheet.close(); },
    open({ name, access: now, floor, wall }: { name: string; access: Access; floor: string; wall: string }) {
      before = written = name;
      access = now;
      field.set(name);
      for (const row of rows) { row.draw(); }
      paints[0].set(floor);
      paints[1].set(wall);
      sheet.resize(WIDTH, 578);
      sheet.title("Room settings");
      sheet.open();
    },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); dialog.layout(width, height, touchZoom(width, height, scale)); },
    tick() {
      const open = sheet.isOpen() && !dialog.isOpen();
      field.show(open);
      if (open) { sheet.cover(field, 24, 58, WIDTH - 48, 44); }
    },
  };
}
