import { Container } from "pixi.js";
import { freshProfile, type OwnProfile } from "../shared/collection.js";
import { FURNITURE, MAX_OF_A_KIND } from "../shared/furniture.js";
import { createFurnitureTile, priceTag, type FurniturePictures, type FurnitureTile } from "./furnitureTiles.js";
import { createSheet } from "./sheet.js";
import { COLORS, label } from "./theme.js";
import { Button } from "./widgets.js";

const TILE = { width: 118, height: 116, gap: 8 }, EDGE = 24, TOP = 68, BELOW = 104;

/** The furniture store's catalog: everything it sells, and what the one that's picked is. */
export function createCatalog(pictures: FurniturePictures, buy: (kind: string) => void) {
  const sheet = createSheet(() => {});
  const { box } = sheet;
  let profile: OwnProfile | null = null, chosen = Object.keys(FURNITURE)[0], tiles: FurnitureTile[] = [], across = 0, waiting = false;
  const name = label("", 21, { fontWeight: "900" }), about = label("", 16, { fill: COLORS.muted }), owned = label("", 16, { fontWeight: "800", fill: COLORS.teal });
  const order = new Button("", 232, 58, "primary", () => buy(chosen)), grid = new Container({ x: EDGE, y: TOP });
  box.addChild(grid, name, about, owned, order);

  const { coins: START } = freshProfile();
  function show() {
    const { price, name: title, about: text } = FURNITURE[chosen], coins = profile?.coins ?? START, have = profile?.furniture[chosen] ?? 0, short = price - coins;
    name.text = title;
    about.text = text;
    owned.text = have ? `${have} in your inventory` : "";
    order.set(waiting ? "Wrapping it up…" : have >= MAX_OF_A_KIND ? "You have enough" : short > 0 ? `${short} coins short` : `Buy for ${price} coins`, !waiting && short <= 0 && have < MAX_OF_A_KIND);
    for (const tile of tiles) { tile.set(tile.kind === chosen); }
  }
  function redraw() {
    for (const tile of tiles) { tile.note(priceTag(FURNITURE[tile.kind].price, FURNITURE[tile.kind].price > (profile?.coins ?? 0))); }
    show();
  }
  function arrange() {
    const shape = sheet.shape(), count = Object.keys(FURNITURE).length, next = shape === "tall" ? 4 : shape === "flat" ? 8 : 6;
    if (!tiles.length) {
      tiles = Object.keys(FURNITURE).map((kind) => createFurnitureTile(pictures, kind, TILE.width, TILE.height, () => { chosen = kind; show(); }));
      grid.addChild(...tiles.map(({ node }) => node));
      redraw();
    }
    if (next === across) { return; }
    across = next;
    tiles.forEach(({ node }, i) => node.position.set((i % across) * (TILE.width + TILE.gap), Math.floor(i / across) * (TILE.height + TILE.gap)));
    const width = EDGE * 2 + across * (TILE.width + TILE.gap) - TILE.gap, bottom = TOP + Math.ceil(count / across) * (TILE.height + TILE.gap), tall = shape === "tall";
    name.position.set(EDGE, bottom + 6);
    about.position.set(EDGE, bottom + 34);
    owned.position.set(EDGE, bottom + 60);
    order.resize(tall ? width - EDGE * 2 : 232);
    order.position.set(tall ? EDGE : width - EDGE - 232, bottom + (tall ? 92 : 20));
    sheet.resize(width, bottom + BELOW + (tall ? 62 : 0));
    sheet.title("Furniture");
  }
  return {
    root: sheet.root, isOpen: sheet.isOpen, close: sheet.close,
    /** Opens at one kind, or where you were. */
    open(kind: string | null) { chosen = kind ?? chosen; arrange(); sheet.open(); redraw(); },
    /** Buys what's picked, for Space. */
    press() { if (order.enabled) { buy(chosen); } },
    /** Something is ordered, and nothing more can be until it's here. */
    wait(on: boolean) { waiting = on; if (tiles.length) { show(); } },
    setProfile(next: OwnProfile) { profile = next; if (sheet.isOpen()) { redraw(); } },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); if (sheet.isOpen()) { arrange(); } },
  };
}
