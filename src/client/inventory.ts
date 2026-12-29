import { Container, Graphics, Sprite } from "pixi.js";
import type { OwnProfile } from "../shared/collection.js";
import { FURNITURE, type Inventory } from "../shared/furniture.js";
import { countTag, createFurnitureTile, type FurniturePictures, type FurnitureTile } from "./furnitureTiles.js";
import { createSheet } from "./sheet.js";
import { COLORS, label } from "./theme.js";
import { Button, tile as surface } from "./widgets.js";

const TILE = { width: 118, height: 116, gap: 8 }, EDGE = 24, TOP = 68;
/** How many tiles a page has, and how large the piece beside or below them is. There can be any number of kinds: they go on more pages, and the panel stays as it is. */
const SHAPES = { wide: { across: 4, down: 3, width: 270 }, flat: { across: 5, down: 2, width: 270 }, tall: { across: 4, down: 3, width: 0 } };
const NUMBERS = ["No one", "One", "Two", "Three", "Four"];

/** What a piece is for, in a line. */
function useOf(kind: string): string {
  const { size: [across, deep], seats, lamp, flat, table, gate, divider } = FURNITURE[kind];
  const use = table ? "Two can play a match at it" : seats ? `${NUMBERS[seats.length]} can sit on it` : flat ? "Lies under everything else" : lamp ? "You can switch it on and off" : gate ? "You can open and close it" : divider ? "Joins up with the next one" : "";
  return `${across} by ${deep} ${across * deep === 1 ? "tile" : "tiles"}${use ? `\n${use}` : ""}`;
}

/** The furniture you have and that stands nowhere: only to look at, or in a room of your own to put there. Cards have their own screen, `deckView.ts`. */
export function createInventory(pictures: FurniturePictures, place: (kind: string) => void) {
  const sheet = createSheet(() => {}), { box } = sheet;
  let have: Inventory = {}, chosen = "", first = 0, home = false, tiles: FurnitureTile[] = [];
  const grid = new Container({ x: EDGE, y: TOP }), stage = new Container(), back = new Graphics(), picture = new Sprite({ anchor: 0.5 });
  const name = label("", 23, { fontWeight: "900" }), about = label("", 16, { fill: COLORS.muted, wordWrap: true, lineHeight: 21 }), use = label("", 16, { lineHeight: 22 });
  const put = new Button("Put it in the room", 200, 54, "primary", () => press()), where = label("Put it in a room of your own with \"Furnish\"", 15, { fill: COLORS.muted, wordWrap: true, lineHeight: 20 });
  stage.addChild(back, picture, name, about, use, put, where);
  const before = new Button("‹", 44, 38, "quiet", () => turn(-1)), after = new Button("›", 44, 38, "quiet", () => turn(1)), page = label("", 16, { fill: COLORS.muted }), note = label("What stands in your rooms isn't in here", 15, { fill: COLORS.muted });
  page.anchor.set(0.5);
  note.anchor.set(0, 0.5);
  const empty = label("No furniture in here yet.\nTake the lift to the furniture store, or trade with other guests.\nWhat stands in your rooms isn't in here.", 19, { fill: COLORS.muted, align: "center", wordWrap: true, lineHeight: 28 });
  empty.anchor.set(0.5);
  box.addChild(grid, stage, before, after, page, note, empty);

  const kinds = () => Object.keys(FURNITURE).filter((kind) => have[kind] > 0);
  function press() { if (home && have[chosen] > 0) { sheet.close(); place(chosen); } }
  function turn(by: number) {
    const { across, down } = SHAPES[sheet.shape()];
    first += by * across * down;
    arrange();
  }
  /** The piece that's picked, large. */
  function show() {
    for (const tile of tiles) { tile.set(tile.kind === chosen); }
    if (!chosen) { return; }
    picture.texture = pictures(chosen);
    name.text = FURNITURE[chosen].name;
    about.text = FURNITURE[chosen].about;
    use.text = useOf(chosen);
    about.y = name.y + 32;
    use.y = about.y + about.height + (sheet.shape() === "wide" ? 10 : 5);
  }
  function arrange() {
    const shape = sheet.shape(), { across, down, width: beside } = SHAPES[shape], all = kinds(), most = across * down, tall = shape === "tall";
    first = Math.max(0, Math.min(first, Math.floor((all.length - 1) / most) * most));
    if (!all.includes(chosen)) { chosen = all[first] ?? ""; }
    for (const child of grid.removeChildren()) { child.destroy({ children: true }); }
    tiles = all.slice(first, first + most).map((kind, i) => {
      const tile = createFurnitureTile(pictures, kind, TILE.width, TILE.height, () => { chosen = kind; show(); });
      tile.note(countTag(have[kind]));
      tile.node.position.set((i % across) * (TILE.width + TILE.gap), Math.floor(i / across) * (TILE.height + TILE.gap));
      grid.addChild(tile.node);
      return tile;
    });
    const wide = across * (TILE.width + TILE.gap) - TILE.gap, high = down * (TILE.height + TILE.gap) - TILE.gap, foot = TOP + high + 32;
    const width = EDGE * 2 + wide + (tall ? 0 : 20 + beside), stageWidth = tall ? wide : beside, stageHeight = tall ? 236 : high + 52;
    stage.position.set(tall ? EDGE : EDGE + wide + 20, tall ? foot + 32 : TOP);
    surface(back.clear(), 0, 0, stageWidth, stageHeight, 16, null);
    const size = tall ? 170 : shape === "flat" ? 76 : 196, left = tall ? 196 : 18, room = stageWidth - left - 18;
    picture.width = picture.height = size;
    picture.position.set(tall ? 100 : stageWidth / 2, tall ? 88 : size / 2 + 8);
    name.position.set(left, tall ? 16 : size + (shape === "flat" ? 8 : 14));
    about.x = use.x = left;
    about.style.wordWrapWidth = room;
    where.style.wordWrapWidth = stageWidth - 36;
    put.resize(stageWidth - 32);
    put.position.set(16, stageHeight - 68);
    where.position.set(18, stageHeight - 14 - where.height);
    put.visible = home;
    where.visible = !home;
    const pages = Math.ceil(all.length / most), here = first / most;
    before.visible = after.visible = page.visible = pages > 1;
    before.set("‹", here > 0);
    after.set("›", here < pages - 1);
    page.text = `${here + 1} of ${pages}`;
    after.position.set(EDGE + wide - 44, foot - 19);
    page.position.set(EDGE + wide - 80, foot);
    before.position.set(EDGE + wide - 160, foot - 19);
    note.position.set(EDGE + 2, foot);
    stage.visible = note.visible = all.length > 0;
    const height = tall ? foot + 32 + stageHeight + EDGE : TOP + stageHeight + EDGE;
    empty.visible = !all.length;
    empty.style.wordWrapWidth = width - 80;
    empty.position.set(width / 2, (TOP + height - EDGE) / 2);
    sheet.resize(width, height);
    sheet.title("Furniture inventory");
    show();
  }
  return {
    root: sheet.root, isOpen: sheet.isOpen, close: sheet.close, press,
    /** `mine` is whether you're in a room of your own, where you can put it. */
    open(mine: boolean) { home = mine; sheet.open(); arrange(); },
    setProfile({ furniture }: OwnProfile) {
      if (JSON.stringify(furniture) === JSON.stringify(have)) { return; }
      have = { ...furniture };
      if (sheet.isOpen()) { arrange(); }
    },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); if (sheet.isOpen()) { arrange(); } },
  };
}
