import { Container3D, FlatMaterial, Material3D, Mesh3D, PlaneGeometry, Vector3, type RaycastHit3D, type View3D } from "@pixi/3d";
import { Point, Texture } from "pixi.js";
import type { HomeState } from "../rooms/schema/HomeState.js";
import type { GuestState } from "../rooms/schema/LobbyState.js";
import { FURNITURE, GAME_TABLE_SCALE, TILE } from "../shared/furniture.js";
import {
  FLOORS, LAYOUTS, MAX_TABLES, PIECE_REACH, STORE, WALLS, atLift, awayFrom, chairOn, createHomePlace, doorOf, inRoom, middleOf, pieceOn, reachOf, seatOn, sizeOf, tileUnder, type HomePlace, type Layout, type Piece,
} from "../shared/home.js";
import { distance, type Spot } from "../shared/lobby.js";
import { halo } from "./artDirection.js";
import { createGuests, type Target } from "./guests.js";
import { LAMP_LIGHTS } from "./homeParts.js";
import { light, roomLight } from "./lights.js";
import { build, buildModel, pair, type Part } from "./models.js";
import type { Pictures } from "./packShow.js";
import type { Outlook } from "./ships.js";
import { COLORS } from "./theme.js";

type Where = Pick<Piece, "kind" | "x" | "z" | "turn">;

const DARK = 0x2a1f3d, SQUARE = new PlaneGeometry({ width: 1, height: 1 }), PICTURE = new PlaneGeometry({ width: 1, height: 1, flipV: true });
/** How high the window begins and ends, as in the café. */
const SILL = 0.7, TOP = 2.9;
/** The counter of the store, from its first tile. */
const COUNTER = { x: 12.5, z: 1.5, front: 2.5 };
/** Pixels of the floor's picture for each tile. */
const FINE = 96;
/** The light a lamp throws on the floor around it. */
const POOLS: Record<string, [color: number, wide: number, alpha: number]> = { "floor-lamp": [0xffa850, 3, 0.42], "moon-lamp": [0xffe0b0, 3, 0.36], "neon-sign": [0xff8ab0, 2.8, 0.26], aquarium: [0x46dcec, 3, 0.3] };

const isTile = ({ map }: Layout, x: number, z: number) => (map[z]?.[x] ?? " ") !== " ";

/** The floor from above, tile by tile in two shades of its color, with a groove between them. With `grid`, only thin lines. */
function drawFloor(layout: Layout, color: number, grid = false): Texture {
  const base = [color >> 16, (color >> 8) & 255, color & 255];
  /** The color, darker or lighter, and mixed with some white. */
  const shade = (much: number, alpha = 1, white = 0) => `rgba(${base.map((one) => Math.round(Math.min(255, one * much * (1 - white) + 255 * white))).join(", ")}, ${alpha})`;
  const width = layout.map[0].length, depth = layout.map.length, canvas = document.createElement("canvas");
  canvas.width = width * FINE;
  canvas.height = depth * FINE;
  const g = canvas.getContext("2d");
  // the same strokes every time
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let z = 0; z < depth; z++) {
    for (let x = 0; x < width; x++) {
      if (!isTile(layout, x, z)) { continue; }
      g.save();
      g.translate(x * FINE, z * FINE);
      g.beginPath();
      g.rect(0, 0, FINE, FINE);
      g.clip();
      if (grid) {
        g.strokeStyle = layout.map[z][x] === "D" ? "rgba(255, 194, 94, 0.8)" : "rgba(70, 230, 236, 0.5)";
        g.lineWidth = 3;
        g.strokeRect(1, 1, FINE - 2, FINE - 2);
      } else {
        const odd = (x + z) % 2 === 1;
        g.fillStyle = shade(odd ? 1 : 0.77);
        g.fillRect(0, 0, FINE, FINE);
        for (let i = 0; i < 16; i++) {
          g.fillStyle = random() < 0.5 ? shade(1.7, 0.04 + random() * 0.07, 0.07) : shade(0.4, 0.04 + random() * 0.07);
          g.beginPath();
          g.ellipse(random() * FINE, random() * FINE, 14 + random() * 38, 3 + random() * 6, random() * 0.7 - 0.35, 0, Math.PI * 2);
          g.fill();
        }
        // a diamond in the lighter ones, light along the upper edge and shade along the lower
        if (odd) { g.strokeStyle = shade(1.7, 0.3, 0.08); g.lineWidth = 2.5; g.translate(FINE / 2, FINE / 2); g.rotate(Math.PI / 4); g.strokeRect(-FINE * 0.2, -FINE * 0.2, FINE * 0.4, FINE * 0.4); g.rotate(-Math.PI / 4); g.translate(-FINE / 2, -FINE / 2); }
        g.fillStyle = shade(1.8, 0.24, 0.2);
        g.fillRect(3, 3, FINE - 6, 3);
        g.fillStyle = shade(0.3, 0.55);
        for (const [a, c, w, h] of [[0, 0, FINE, 3], [0, FINE - 3, FINE, 3], [0, 0, 3, FINE], [FINE - 3, 0, 3, FINE]]) { g.fillRect(a, c, w, h); }
      }
      g.restore();
    }
  }
  return Texture.from({ resource: canvas, autoGenerateMipmaps: true });
}

/** The ways along one side of the tiles, each as long as it's straight: `from` and `to` in tiles, at `at` across. */
function edges(layout: Layout, dx: number, dz: number): { from: number; to: number; at: number }[] {
  const width = layout.map[0].length, depth = layout.map.length, along = dz ? width : depth, across = dz ? depth : width, found: { from: number; to: number; at: number }[] = [];
  for (let at = 0; at < across; at++) {
    for (let i = 0; i < along; i++) {
      const [x, z] = dz ? [i, at] : [at, i];
      if (!isTile(layout, x, z) || isTile(layout, x + dx, z + dz)) { continue; }
      const last = found.at(-1), edge = at + (dx + dz > 0 ? 1 : 0);
      if (last?.at === edge && last.to === i) { last.to++; } else { found.push({ from: i, to: i + 1, at: edge }); }
    }
  }
  return found;
}

/** What never changes in a room: the slab with its lines of light, and the wall with the window and the lift in it. */
function buildShell(layout: Layout, wall: number, ground: Texture): Container3D {
  const shell = new Container3D(), reach = reachOf(layout), door = doorOf(layout), parts: Part[] = [];
  const strip = (color: number, x: number, z: number, w: number, d: number): Part => ["box", color, [x, -0.03, z], [w, 0.05, d], undefined, 1.5];
  for (let z = 0; z < layout.map.length; z++) {
    let from = -1;
    for (let x = 0; x <= layout.map[0].length; x++) {
      if (isTile(layout, x, z)) { if (from === -1) { from = x; } continue; }
      if (from === -1) { continue; }
      const a = inRoom(layout, from, z), b = inRoom(layout, x, z + 1);
      parts.push(["box", DARK, [(a.x + b.x) / 2, -0.115, (a.z + b.z) / 2], [b.x - a.x, 0.2, b.z - a.z]]);
      from = -1;
    }
  }
  for (const { from, to, at } of edges(layout, 0, 1)) { const a = inRoom(layout, from, at), b = inRoom(layout, to, at); parts.push(strip(COLORS.teal, (a.x + b.x) / 2, a.z, b.x - a.x, 0.03)); }
  for (const { from, to, at } of edges(layout, 0, -1).filter(({ at }) => at > 0)) { const a = inRoom(layout, from, at), b = inRoom(layout, to, at); parts.push(strip(COLORS.violet, (a.x + b.x) / 2, a.z, b.x - a.x, 0.03)); }
  for (const side of [-1, 1]) {
    for (const { from, to, at } of edges(layout, side, 0)) { const a = inRoom(layout, at, from), b = inRoom(layout, at, to); parts.push(strip(COLORS.pink, a.x, (a.z + b.z) / 2, 0.03, b.z - a.z)); }
  }
  // the wall, open where the lift is
  const back = -reach.z - 0.08, left = -reach.x - 0.08, right = reach.x + 0.08;
  for (const [a, b] of [[left, door.x - 0.62], [door.x + 0.62, right]]) {
    if (b - a < 0.1) { continue; }
    parts.push(["box", wall, [(a + b) / 2, SILL / 2, back], [b - a, SILL, 0.16]], ["box", COLORS.pink, [(a + b) / 2, SILL + 0.02, back + 0.05], [b - a, 0.03, 0.05], undefined, 1.6]);
  }
  parts.push(["box", wall, [0, TOP + 0.1, back], [right - left, 0.2, 0.16]], ["box", COLORS.teal, [0, TOP - 0.02, back + 0.05], [right - left, 0.03, 0.05], undefined, 1.6]);
  // posts at the ends, beside the lift, and wherever the window would get too wide
  const posts = [left, right], wide = right - door.x - 0.7, more = Math.floor(wide / 3.4);
  for (let i = 0; i <= more; i++) { posts.push(door.x + 0.7 + (wide * i) / (more + 1)); }
  parts.push(...posts.map((x): Part => ["box", DARK, [x, TOP / 2, back], [0.14, TOP, 0.16], undefined, undefined, "metal"]));
  shell.addChild(build(parts));
  const lift = buildModel("home-lift");
  lift.position.set(door.x, 0, -reach.z - 0.42);
  shell.addChild(lift);

  const floor = new Mesh3D({ geometry: PICTURE, material: new Material3D({ baseColorTexture: ground, alphaMode: "mask", roughness: 0.42 }), castShadow: false, parent: shell });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.002;
  floor.scale.set(reach.x * 2, reach.z * 2, 1);
  light(shell, roomLight(reach.x, reach.z));
  return shell;
}

interface Shown { node: Container3D; lamp: Container3D | null; piece: Piece; /** 0 to 1 while it pops in. */ born: number; angle: number; }

/** The furniture store and the players' rooms. Draws their state, like `lobby.ts` does for the café. */
export function createHome(view: View3D) {
  const root = new Container3D({ parent: view.root, visible: false }), furniture = new Container3D({ parent: root });
  let layout: Layout = STORE, key = "", painted = "", shell: Container3D | null = null, ground: Texture | null = null, state: HomeState | null = null, time = 0;
  let place: HomePlace = createHomePlace(STORE, []), standing = "";
  const shown = new Map<string, Shown>(), meshes = new Map<unknown, string>();
  const isStore = () => key === "store";
  const pieces = (): Piece[] => [...shown.values()].map(({ piece }) => piece);
  const tablePiece = (index: number) => { const found = [...(state?.pieces ?? [])].find(([, { table }]) => table === index); return found ? shown.get(found[0])?.piece ?? null : null; };

  const people = createGuests(view, root, {
    place: () => place,
    table(index) { const piece = tablePiece(index); return piece && { ...middleOf(layout, piece), turn: piece.turn * (Math.PI / 2), scale: GAME_TABLE_SCALE }; },
    chair(table, chair) { const piece = tablePiece(table); return piece && chairOn(layout, piece, chair); },
    away(table, spot) { const far = awayFrom(layout, tablePiece(table), spot); return far <= PIECE_REACH ? far : Infinity; },
    seat: ({ seat, spot }: GuestState) => { const piece = seat && shown.get(seat)?.piece; return piece && FURNITURE[piece.kind].seats?.[spot] ? seatOn(layout, piece, spot) : null; },
  }, MAX_TABLES);
  const { me, self, seated, note } = people;
  const usable = people.hoop(COLORS.lamp, 1), wareNote = note(17), liftNote = note(16, COLORS.lamp), counterNote = note(16, COLORS.pink);

  // the store's counter, and who stands behind it
  const shop = new Container3D({ parent: root }), counter = buildModel("home-counter"), seller = buildModel("room-barista"), cap = buildModel("room-cap");
  const behind = inRoom(STORE, COUNTER.x, 0.55), front = inRoom(STORE, COUNTER.x, COUNTER.z);
  counter.position.set(front.x, 0, front.z);
  cap.position.y = 0.86;
  seller.addChild(cap);
  seller.position.set(behind.x, 0.18, behind.z);
  shop.addChild(counter, seller);
  let remark = "", remarkTime = 0;

  // --- furnishing ---
  /** How much of the screen's height the panel for furnishing covers. */
  let covered = 0.25;
  let furnishing = false, picked: string | null = null, hiddenPiece: string | null = null;
  let ghost: { piece: Where; node: Container3D; fits: boolean } | null = null;
  const plan = new Mesh3D({ geometry: PICTURE, material: new FlatMaterial({ alphaMode: "blend" }), castShadow: false, parent: root, visible: false });
  plan.rotation.x = -Math.PI / 2;
  plan.position.y = 0.024;
  const glow = (color: number, alpha: number) => { const mesh = new Mesh3D({ geometry: SQUARE, material: new FlatMaterial({ baseColor: color, alphaMode: "blend", alpha }), castShadow: false, parent: root, visible: false }); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.03; return mesh; };
  const good = glow(0x5fe08a, 0.45), bad = glow(COLORS.danger, 0.5), chosen = glow(COLORS.lamp, 0.4);
  const cover = (mesh: Mesh3D, piece: Where | null) => {
    mesh.visible = piece !== null;
    if (!piece) { return; }
    const { x, z } = middleOf(layout, piece), [across, deep] = sizeOf(piece);
    mesh.position.x = x;
    mesh.position.z = z;
    mesh.scale.set(across * TILE - 0.05, deep * TILE - 0.05, 1);
  };
  /** Where the camera looks while furnishing, and how far away it is. */
  const aim = new Vector3(), focus = new Vector3(), scratch = new Vector3(), hits: RaycastHit3D[] = [];
  let close = 0, over = 0, entering = true;
  const lean = (from: Vector3, x: number, y: number, z: number, k: number) => from.set(from.x + (x - from.x) * k, from.y + (y - from.y) * k, from.z + (z - from.z) * k);

  function modelOf(kind: string): { node: Container3D; lamp: Container3D | null } {
    const node = new Container3D(), model = buildModel(FURNITURE[kind].table ? "room-table" : `home-${kind}`);
    if (FURNITURE[kind].table) { model.scale.set(GAME_TABLE_SCALE, GAME_TABLE_SCALE, GAME_TABLE_SCALE); }
    node.addChild(model);
    if (!LAMP_LIGHTS[kind]) { return { node, lamp: null }; }
    const lamp = build(LAMP_LIGHTS[kind]), [color, wide, alpha] = POOLS[kind];
    const pool = new Mesh3D({ geometry: SQUARE, material: halo(color, alpha, 0), parent: lamp });
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.028;
    pool.scale.set(wide, wide, 1);
    for (const mesh of lamp.children as Mesh3D[]) { mesh.castShadow = false; }
    node.addChild(lamp);
    return { node, lamp };
  }
  function drop(id: string) {
    const { node } = shown.get(id);
    for (const child of node.children[0].children) { meshes.delete(child); }
    node.destroy({ children: true });
    shown.delete(id);
  }

  /** Draws the floor and the wall in the room's colors. */
  function paint() {
    painted = `${state.floor}/${state.wall}`;
    shell?.destroy({ children: true });
    ground?.destroy(true);
    ground = drawFloor(layout, (FLOORS[state.floor] ?? FLOORS.plum).color);
    shell = buildShell(layout, (WALLS[state.wall] ?? WALLS.night).color, ground);
    root.addChild(shell);
  }
  function rebuild() {
    for (const id of [...shown.keys()]) { drop(id); }
    paint();
    shop.visible = isStore();
    const { x, z } = reachOf(layout);
    plan.scale.set(x * 2, z * 2, 1);
    const old = plan.material;
    plan.material = new FlatMaterial({ baseColorTexture: drawFloor(layout, 0, true), alphaMode: "blend" });
    old.destroy();
    standing = "";
    entering = true;
  }

  function syncPieces() {
    const fresh = standing !== "";
    for (const id of [...shown.keys()]) { if (!state.pieces.has(id)) { drop(id); } }
    state.pieces.forEach(({ kind, x, z, turn, on, table }, id) => {
      const known = shown.get(id), piece: Piece = { id, kind, x, z, turn, on };
      if (known) { known.piece = piece; return; }
      const { node, lamp } = modelOf(kind);
      // the guests draw tables where one can play
      if (table !== -1) { node.children[0].visible = false; }
      const at = middleOf(layout, piece);
      node.position.set(at.x, 0, at.z);
      node.rotation.y = turn * (Math.PI / 2);
      furniture.addChild(node);
      for (const child of node.children[0].children) { meshes.set(child, id); }
      shown.set(id, { node, lamp, piece, born: fresh ? 0 : 1, angle: turn * (Math.PI / 2) });
    });
    const now = pieces().map(({ kind, x, z, turn }) => [kind, x, z, turn].join()).join("|") || "none";
    if (now !== standing) { standing = now; place = createHomePlace(layout, pieces()); }
  }

  /** Whether a guest can sit there: it has a free seat. */
  const hasSeat = (id: string, { kind }: Piece) => { const { seats = [] } = FURNITURE[kind]; return seats.length > [...state.guests.values()].filter(({ seat }) => seat === id).length; };
  /** What to do with a piece here, or null. */
  function useOf(id: string, piece: Piece): Target | null {
    const { table, lamp } = FURNITURE[piece.kind], at = state.pieces.get(id)?.table ?? -1;
    if (isStore()) { return { kind: "ware", piece: id }; }
    if (table) { return at !== -1 && state.tables[at]?.status !== "playing" ? { kind: "table", table: at } : null; }
    if (hasSeat(id, piece)) { return { kind: "seat", piece: id }; }
    return lamp && self()?.host ? { kind: "lamp", piece: id } : null;
  }
  const atCounter = () => isStore() && distance(me, inRoom(STORE, COUNTER.x, COUNTER.front)) < 1.3;
  function near(): Target | null {
    const guest = self();
    if (!guest || seated()) { return null; }
    if (guest.seat) { return { kind: "up" }; }
    if (atLift(layout, me)) { return { kind: "lift" }; }
    if (atCounter()) { return { kind: "counter" }; }
    let best: Target | null = null, far = Infinity;
    for (const [id, { piece }] of shown) {
      const away = awayFrom(layout, piece, me), use = away <= PIECE_REACH ? useOf(id, piece) : null, score = away * 2 + distance(middleOf(layout, piece), me) * 0.5;
      if (use && score < far) { best = use; far = score; }
    }
    return best;
  }
  const pieceOf = (target: Target): Piece | null => ("piece" in target ? shown.get(target.piece)?.piece ?? null : target.kind === "table" ? tablePiece(target.table) : null);

  function hit(global: Point, y: number): Spot | null {
    const { origin, direction } = view.screenToRay(global);
    if (direction.y >= 0) { return null; }
    const t = (y - origin.y) / direction.y;
    return { x: origin.x + direction.x * t, z: origin.z + direction.z * t };
  }
  /** The piece that's seen at a screen position. Rugs only where nothing else is. */
  function pieceUnder(global: Point): string | null {
    const tables = new Map(people.tableMeshes().map(([mesh, index]) => [mesh as unknown, [...state?.pieces ?? []].find(([, { table }]) => table === index)?.[0]]));
    const idOf = (node: unknown) => meshes.get(node) ?? tables.get(node);
    const count = view.raycastAll(view.screenToRay(global), hits, { filter: (node) => idOf(node) !== undefined });
    const found = hits.slice(0, count).map(({ node }) => idOf(node)).filter((id) => id && id !== hiddenPiece);
    return found.find((id) => !FURNITURE[shown.get(id).piece.kind].flat) ?? found[0] ?? null;
  }

  return {
    ...people.shared,
    near,
    setPictures: (pictures: Pictures) => people.setPictures(pictures),

    /** Shows this state from now on. Null while there's no connection. */
    sync(next: HomeState | null, id: string) {
      state = next;
      if (state && (`${state.id}/${state.layout}` !== key && !(state.layout === "store" && key === "store"))) {
        key = state.layout === "store" ? "store" : `${state.id}/${state.layout}`;
        layout = isStore() ? STORE : LAYOUTS[state.layout] ?? LAYOUTS.studio;
        rebuild();
      }
      if (state && painted !== `${state.floor}/${state.wall}`) { paint(); }
      if (state) { syncPieces(); }
      people.sync(next, id);
    },

    /** Where to stand to use something. */
    approach(target: Target): Spot {
      if (target.kind === "counter") { return inRoom(STORE, COUNTER.x, COUNTER.front); }
      const piece = pieceOf(target);
      return piece ? place.beside(piece, me) : target.kind === "up" ? me : doorOf(layout);
    },
    /** Whether something is close enough to use now. */
    reaches(target: Target): boolean {
      if (target.kind === "lift") { return atLift(layout, me); }
      if (target.kind === "counter") { return atCounter(); }
      const piece = pieceOf(target);
      return piece !== null && awayFrom(layout, piece, me) <= PIECE_REACH;
    },
    /** A piece that stands here, by its id. */
    piece: (id: string): Piece | null => shown.get(id)?.piece ?? null,

    /** What's under a screen position: something to use, or a spot on the floor. */
    under(global: Point): { target: Target | null; spot: Spot } | null {
      const spot = hit(global, 0);
      if (!spot || !state) { return null; }
      const id = pieceUnder(global);
      if (id && !(FURNITURE[shown.get(id).piece.kind].flat && !isStore())) { return { target: useOf(id, shown.get(id).piece), spot }; }
      const door = doorOf(layout), reach = reachOf(layout), { origin, direction } = view.screenToRay(global), t = (-reach.z - origin.z) / direction.z;
      const wall = { x: origin.x + direction.x * t, y: origin.y + direction.y * t };
      if (Math.abs(wall.x - door.x) < 0.65 && wall.y > -0.1 && wall.y < 2.2) { return { target: { kind: "lift" }, spot }; }
      const [x, z] = tileUnder(layout, hit(global, 0.4));
      return { target: isStore() && layout.map[z]?.[x] === "#" ? { kind: "counter" } : null, spot };
    },
    /** Names the furniture in the store under the mouse, and what it costs. Returns whether there's something to click. */
    wareUnder(global: Point | null): boolean {
      const id = global && isStore() ? pieceUnder(global) : null, piece = id && shown.get(id).piece;
      if (!piece) { wareNote.visible = false; return false; }
      const { x, z } = middleOf(layout, piece), { name, price } = FURNITURE[piece.kind];
      wareNote.text = `${name}\n${price} coins`;
      people.place(wareNote, x, 1.5, z);
      return true;
    },
    /** Who sells the furniture says something. */
    remark(text: string) { remark = text; remarkTime = 4; },

    /** What `furnish.ts` needs: the room as a grid. */
    grid: {
      layout: () => layout,
      pieces,
      /** Also when only its tile is hit: a lamp is thin. */
      pieceUnder(global: Point): string | null {
        const tile = this.tile(global);
        return pieceUnder(global) ?? (tile && pieceOn(this.pieces().filter(({ id }: Piece) => id !== hiddenPiece), ...tile as [number, number])?.id) ?? null;
      },
      /** The tile under a screen position, which can be outside the room. */
      tile(global: Point): [number, number] | null { const spot = hit(global, 0); return spot && tileUnder(layout, spot); },
      /** The tile you stand on. */
      mine: (): [number, number] => tileUnder(layout, me),
      open(on: boolean) {
        if (on && !furnishing) { aim.set(focus.x, 0, focus.z); }
        furnishing = on;
        plan.visible = on;
        if (!on) { this.choose(null); this.show(null, null, true); }
      },
      choose(id: string | null) { picked = id; },
      cover(share: number) { covered = share; },
      /** Shows a piece where it would stand. `instead` is the one that's moved, which is hidden meanwhile. */
      show(piece: Where | null, instead: string | null, fits: boolean) {
        hiddenPiece = instead;
        if (ghost && ghost.piece.kind !== piece?.kind) { ghost.node.destroy({ children: true }); ghost = null; }
        if (!piece) { return; }
        if (!ghost) { ghost = { piece, node: modelOf(piece.kind).node, fits }; root.addChild(ghost.node); const at = middleOf(layout, piece); ghost.node.position.set(at.x, 0.1, at.z); }
        Object.assign(ghost, { piece, fits });
      },
      /** Moves the view with a finger or the mouse. */
      pan(from: Point, to: Point) {
        const a = hit(from, 0), b = hit(to, 0), reach = reachOf(layout);
        if (!a || !b) { return; }
        aim.x = Math.max(-reach.x, Math.min(reach.x, aim.x + a.x - b.x));
        aim.z = Math.max(-reach.z, Math.min(reach.z, aim.z + a.z - b.z));
      },
      /** Where a piece is on the screen, for the buttons that belong to it. */
      onScreen(piece: Where): Point | null { const { x, z } = middleOf(layout, piece); return view.worldToScreen(scratch.set(x, 0, z)); },
    },

    update(dt: number) {
      time += dt;
      people.walk(dt);
      const ease = 1 - Math.exp(-14 * dt);
      for (const [id, entry] of shown) {
        const { node, lamp, piece } = entry, at = middleOf(layout, piece), goal = piece.turn * (Math.PI / 2);
        entry.born = Math.min(1, entry.born + dt * 4);
        entry.angle += Math.atan2(Math.sin(goal - entry.angle), Math.cos(goal - entry.angle)) * ease;
        node.position.set(node.position.x + (at.x - node.position.x) * ease, 0, node.position.z + (at.z - node.position.z) * ease);
        node.rotation.y = entry.angle;
        const size = entry.born < 1 ? 0.6 + 0.4 * entry.born + Math.sin(entry.born * Math.PI) * 0.12 : 1;
        node.scale.set(size, size, size);
        node.visible = id !== hiddenPiece;
        if (lamp) { lamp.visible = piece.on; }
      }
      people.hideTable(hiddenPiece ? state?.pieces.get(hiddenPiece)?.table ?? -1 : -1);
      if (ghost) {
        const at = middleOf(layout, ghost.piece), turn = ghost.piece.turn * (Math.PI / 2), { node } = ghost;
        node.position.set(node.position.x + (at.x - node.position.x) * ease, 0.1 + Math.sin(time * 5) * 0.03, node.position.z + (at.z - node.position.z) * ease);
        node.rotation.y += Math.atan2(Math.sin(turn - node.rotation.y), Math.cos(turn - node.rotation.y)) * ease;
      }
      cover(good, ghost?.fits ? ghost.piece : null);
      cover(bad, ghost && !ghost.fits ? ghost.piece : null);
      cover(chosen, picked && !ghost ? shown.get(picked)?.piece ?? null : null);
      people.draw(dt);

      const target = furnishing ? null : near(), piece = target && pieceOf(target);
      usable.visible = target !== null && target.kind !== "up";
      if (target && usable.visible) {
        const at = piece ? middleOf(layout, piece) : target.kind === "counter" ? inRoom(STORE, COUNTER.x, COUNTER.front) : doorOf(layout), [across, deep] = piece ? sizeOf(piece) : [1, 1];
        usable.position.set(at.x, 0.03, at.z);
        usable.scale.set(across * TILE * 1.12, 1, deep * TILE * 1.12);
      }
      const door = doorOf(layout);
      liftNote.text = furnishing || target?.kind === "lift" ? "" : "Lift";
      people.place(liftNote, door.x, 2.3, -reachOf(layout).z - 0.3);
      remarkTime = Math.max(0, remarkTime - dt);
      if (isStore()) {
        seller.position.y = 0.18 + Math.abs(Math.sin(time * 9)) * (remarkTime > 3 ? 0.1 : 0);
        seller.rotation.y = Math.max(-0.7, Math.min(0.7, Math.atan2(me.x - behind.x, me.z - behind.z)));
        counterNote.text = remarkTime > 0 ? remark : target?.kind === "counter" ? "" : "Catalog";
        people.place(counterNote, behind.x, 1.36, behind.z);
      } else { counterNote.visible = false; }
    },

    /** Where ships pass outside the window. */
    outlook(): Outlook {
      const z = -reachOf(layout).z - 0.08;
      return { sill: new Vector3(0, SILL + 0.04, z), top: new Vector3(0, TOP - 0.03, z), near: z - 2.6, far: z - 6.6 };
    },

    /** Follows your guest, comes closer once you sit, and looks from above while furnishing. */
    frame(position: Vector3, look: Vector3, aspect: number, dt: number) {
      const ease = 1 - Math.exp(-4 * dt), reach = reachOf(layout), guest = self(), table = seated() ? tablePiece(guest.table) : null;
      close += ((table ? 1 : 0) - close) * ease;
      over += ((furnishing ? 1 : 0) - over) * (1 - Math.exp(-6 * dt));
      const wide = Math.max(1, Math.min(1.6, 1.1 / aspect)), side = Math.max(0, reach.x - 3.6 / wide), at = table ? middleOf(layout, table) : null;
      const x = at ? at.x : Math.max(-side, Math.min(side, me.x)), z = at ? at.z : Math.max(Math.min(0, 3.6 - reach.z), Math.min(Math.max(0, reach.z - 2.8), me.z));
      if (entering) { entering = false; close = over = 0; focus.set(x, 0, z); }
      focus.x += (x - focus.x) * ease;
      focus.z += (z - focus.z) * ease;
      const far = wide * (1 - close * 0.35);
      position.set(focus.x, 5.6 * far, focus.z + 6.9 * far);
      look.set(focus.x, 0.3, focus.z - 0.9 * (1 - close) + close * 0.35);
      if (over < 0.01) { return; }
      // far enough back for the whole room, if its tiles don't get too small to touch
      const half = Math.tan((20 * Math.PI) / 180), pitch = (58 * Math.PI) / 180, sin = Math.sin(pitch), cos = Math.cos(pitch);
      // what's seen of the floor per unit of distance, toward you down to the panel and away from you up to the buttons
      const low = (1 - 2 * covered) * half, high = 0.84 * half, toward = low / (sin + low * cos), away = high / (sin - high * cos), nearest = 1 - toward * cos;
      const back = Math.max(7, Math.min(24, Math.max((reach.x + 0.3) / (half * aspect * nearest), (reach.z * 2 + 0.7) / (toward + away))));
      // small rooms are seen whole, so there's nowhere to go
      const roomX = Math.max(0, reach.x + 0.3 - half * back * aspect * nearest), roomZ = Math.max(0, reach.z + 0.35 - (back * (toward + away)) / 2);
      aim.x = Math.max(-roomX, Math.min(roomX, aim.x));
      aim.z = Math.max(-roomZ, Math.min(roomZ, aim.z));
      const middle = aim.z + (back * (away - toward)) / 2;
      lean(position, aim.x, sin * back, middle + cos * back, over);
      lean(look, aim.x, 0, middle, over);
    },
  };
}
export type HomeFloor = ReturnType<typeof createHome>;
