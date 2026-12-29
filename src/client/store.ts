import { Container, Graphics } from "pixi.js";
import { freshProfile, type OwnProfile } from "../shared/collection.js";
import { FURNITURE, MAX_OF_A_KIND, SETS, kindsOf } from "../shared/furniture.js";
import { createFurnitureTile, priceTag, type FurniturePictures, type FurnitureTile } from "./furnitureTiles.js";
import { createSheet } from "./sheet.js";
import { audio } from "./sound.js";
import { COLORS, label } from "./theme.js";
import { Button, tile as surface } from "./widgets.js";

const TILE = { width: 118, height: 116, gap: 8 }, EDGE = 24, TOP = 64, BELOW = 104, TAB = 34;
const SHAPES = { wide: { across: 6, down: 3, tabs: 4 }, flat: { across: 8, down: 2, tabs: 8 }, tall: { across: 4, down: 3, tabs: 0 } };

/** A set to pick at the top of the catalog. */
function createTab(text: string, pick: () => void) {
  const node = new Container({ eventMode: "static", cursor: "pointer" }), back = new Graphics(), name = label(text, 15, { fontWeight: "800" });
  name.anchor.set(0.5);
  node.addChild(back, name);
  let width = 100, on = false, hovered = false;
  const draw = () => { surface(back.clear(), 0, 0, width, TAB, 12, on ? COLORS.lamp : null, hovered); name.style.fill = on ? COLORS.text : COLORS.muted; };
  node.on("pointerdown", (e) => e.stopPropagation());
  node.on("pointerover", () => { hovered = true; draw(); audio.play("hover"); });
  node.on("pointerout", () => { hovered = false; draw(); });
  node.on("pointertap", () => { audio.play("click"); pick(); });
  return {
    node,
    place(x: number, y: number, w: number, picked: boolean) {
      node.position.set(x, y);
      width = w; on = picked;
      name.position.set(w / 2, TAB / 2);
      name.scale.set(1);
      name.scale.set(Math.min(1, (w - 12) / name.width));
      draw();
    },
  };
}

/** The furniture store's catalog: one set at a time, and what the one that's picked is. */
export function createCatalog(pictures: FurniturePictures, buy: (kind: string) => void) {
  const sheet = createSheet(() => {});
  const { box } = sheet;
  let profile: OwnProfile | null = null, chosen = Object.keys(FURNITURE)[0], set = FURNITURE[chosen].set, page = 0, tiles: FurnitureTile[] = [], waiting = false, textWidth = 400;
  const name = label("", 21, { fontWeight: "900" }), about = label("", 16, { fill: COLORS.muted }), owned = label("", 16, { fontWeight: "800", fill: COLORS.teal });
  const order = new Button("", 232, 58, "primary", () => buy(chosen)), grid = new Container();
  const tabs = SETS.map(({ id, name: title }) => createTab(title, () => pickSet(id)));
  const step = (by: number) => pickSet(SETS[(SETS.findIndex(({ id }) => id === set) + by + SETS.length) % SETS.length].id);
  const lastSet = new Button("‹", 44, TAB + 4, "quiet", () => step(-1)), nextSet = new Button("›", 44, TAB + 4, "quiet", () => step(1)), setName = label("", 19, { fontWeight: "900" });
  setName.anchor.set(0.5);
  const setAbout = label("", 15, { fill: COLORS.muted }), before = new Button("‹", 44, 34, "quiet", () => turn(-1)), after = new Button("›", 44, 34, "quiet", () => turn(1)), pages = label("", 15, { fill: COLORS.muted });
  setAbout.anchor.set(0, 0.5);
  pages.anchor.set(0.5);
  box.addChild(...tabs.map(({ node }) => node), lastSet, nextSet, setName, setAbout, before, after, pages, grid, name, about, owned, order);

  const { coins: START } = freshProfile();
  const most = () => { const { across, down } = SHAPES[sheet.shape()]; return across * down; };
  function pickSet(id: string) {
    set = id; page = 0; chosen = kindsOf(id)[0];
    arrange();
  }
  function turn(by: number) {
    page += by;
    arrange();
  }
  function show() {
    const { price, name: title, about: text, room } = FURNITURE[chosen], coins = profile?.coins ?? START, have = profile?.furniture[chosen] ?? 0, short = price - coins;
    name.text = room ? `${title} (${room})` : title;
    about.text = text;
    owned.text = have ? `${have} in your inventory` : "";
    order.set(waiting ? "Wrapping it up…" : have >= MAX_OF_A_KIND ? "You have enough" : short > 0 ? `${short} coins short` : `Buy for ${price} coins`, !waiting && short <= 0 && have < MAX_OF_A_KIND);
    for (const tile of tiles) { tile.set(tile.kind === chosen); }
    for (const text of [name, about]) { text.scale.set(1); text.scale.set(Math.min(1, textWidth / text.width)); }
  }
  function redraw() {
    for (const tile of tiles) { tile.note(priceTag(FURNITURE[tile.kind].price, FURNITURE[tile.kind].price > (profile?.coins ?? 0))); }
    show();
  }
  function arrange() {
    const shape = sheet.shape(), { across, down, tabs: perRow } = SHAPES[shape], tall = shape === "tall", all = kindsOf(set), count = Math.ceil(all.length / most());
    page = Math.max(0, Math.min(page, count - 1));
    const wide = across * (TILE.width + TILE.gap) - TILE.gap, width = EDGE * 2 + wide, here = SETS.find(({ id }) => id === set);
    let y = TOP;
    tabs.forEach((tab, i) => {
      tab.node.visible = perRow > 0;
      if (!perRow) { return; }
      const w = (wide - (perRow - 1) * 6) / perRow;
      tab.place(EDGE + (i % perRow) * (w + 6), TOP + Math.floor(i / perRow) * (TAB + 6), w, SETS[i].id === set);
    });
    lastSet.visible = nextSet.visible = setName.visible = !perRow;
    if (perRow) { y += Math.ceil(SETS.length / perRow) * (TAB + 6) + 4; } else {
      lastSet.position.set(EDGE, y);
      nextSet.position.set(EDGE + wide - 44, y);
      setName.text = here.name;
      setName.position.set(EDGE + wide / 2, y + (TAB + 4) / 2);
      y += TAB + 12;
    }
    setAbout.text = here.about;
    setAbout.position.set(EDGE + 2, y + 17);
    setAbout.scale.set(1);
    setAbout.scale.set(Math.min(1, (wide - 180) / setAbout.width));
    before.visible = after.visible = pages.visible = count > 1;
    before.set("‹", page > 0);
    after.set("›", page < count - 1);
    pages.text = `${page + 1} of ${count}`;
    after.position.set(EDGE + wide - 44, y);
    pages.position.set(EDGE + wide - 80, y + 17);
    before.position.set(EDGE + wide - 160, y);
    y += 44;
    grid.position.set(EDGE, y);
    for (const child of grid.removeChildren()) { child.destroy({ children: true }); }
    tiles = all.slice(page * most(), (page + 1) * most()).map((kind, i) => {
      const tile = createFurnitureTile(pictures, kind, TILE.width, TILE.height, () => { chosen = kind; show(); });
      tile.node.position.set((i % across) * (TILE.width + TILE.gap), Math.floor(i / across) * (TILE.height + TILE.gap));
      grid.addChild(tile.node);
      return tile;
    });
    const bottom = y + down * (TILE.height + TILE.gap);
    name.position.set(EDGE, bottom + 6);
    about.position.set(EDGE, bottom + 34);
    owned.position.set(EDGE, bottom + 60);
    order.resize(tall ? width - EDGE * 2 : 232);
    order.position.set(tall ? EDGE : width - EDGE - 232, bottom + (tall ? 92 : 20));
    sheet.resize(width, bottom + BELOW + (tall ? 62 : 0));
    sheet.title("Furniture");
    textWidth = tall ? wide : wide - 250;
    redraw();
  }
  return {
    root: sheet.root, isOpen: sheet.isOpen, close: sheet.close,
    /** Opens at one kind and its set, or where you were. */
    open(kind: string | null) {
      if (kind) { chosen = kind; set = FURNITURE[kind].set; page = Math.floor(kindsOf(set).indexOf(kind) / most()); }
      arrange(); sheet.open();
    },
    /** Buys what's picked, for Space. */
    press() { if (order.enabled) { buy(chosen); } },
    /** Something is ordered, and nothing more can be until it's here. */
    wait(on: boolean) { waiting = on; if (tiles.length) { show(); } },
    setProfile(next: OwnProfile) { profile = next; if (sheet.isOpen()) { redraw(); } },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); if (sheet.isOpen()) { arrange(); } },
  };
}
