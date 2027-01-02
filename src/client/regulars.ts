import { Container, Graphics, Rectangle, type Text } from "pixi.js";
import { PLANETS } from "../shared/cards.js";
import { planetsOf } from "../shared/collection.js";
import { packLook } from "../shared/look.js";
import { CHAMPION_IDS, REGULAR_IDS, REGULARS, isChampion, type Level, type RegularId } from "../shared/regulars.js";
import { drawPlanet } from "./menu.js";
import type { Portraits } from "./portraits.js";
import { createSheet } from "./sheet.js";
import { audio } from "./sound.js";
import { COLORS, frame, label } from "./theme.js";
import { createTab, tile } from "./widgets.js";

export const LEVELS: Record<Level, { name: string; color: number }> = {
  easy: { name: "Easy", color: 0xa8f0a0 }, fair: { name: "Fair", color: COLORS.lamp }, hard: { name: "Hard", color: COLORS.danger },
  champion: { name: "Champion", color: COLORS.violet },
};
const SHAPES = {
  wide: { across: 4, w: 250, h: 196 },
  flat: { across: 4, w: 240, h: 164 },
  tall: { across: 1, w: 420, h: 104 },
};
const TOP = 70, EDGE = 20, GAP = 12, TAB = 38;

const looks = new Map<RegularId, string>();
/** The packed look of a regular. */
export function lookOfRegular(id: RegularId): string {
  if (!looks.has(id)) { looks.set(id, packLook(REGULARS[id].look)); }
  return looks.get(id)!;
}
const fit = (text: Text, width: number) => { text.scale.set(1); text.scale.set(Math.min(1, width / Math.max(1, text.width))); };

function planets(deck: string[], width: number) {
  const node = new Container(), g = new Graphics();
  node.addChild(g);
  let x = 0;
  for (const id of planetsOf(deck)) {
    drawPlanet(g, id, x + 9, 0, 9, 1.5);
    const name = label(PLANETS[id].name, 15, { fontWeight: "800", fill: PLANETS[id].color });
    name.anchor.set(0, 0.5);
    name.x = x + 23;
    node.addChild(name);
    x = name.x + name.width + 12;
  }
  node.scale.set(Math.min(1, width / Math.max(1, x - 12)));
  return node;
}

/** The café regulars, and the champions in a view of their own. Choosing one starts a match with them at once. */
export function createRegulars(portraits: Portraits, actions: { play(id: RegularId): void; closed(): void }) {
  let chosen = false, beaten: string[] = [], champions = false;
  const sheet = createSheet(() => { if (!chosen) { actions.closed(); } chosen = false; });
  const content = new Container(), show = (them: boolean) => { champions = them; arrange(); };
  const tabs = [createTab("Regulars", TAB, () => show(false)), createTab("Champions", TAB, () => show(true))];
  sheet.box.addChild(content, ...tabs.map(({ node }) => node));

  function one(id: RegularId, x: number, y: number, w: number, h: number, row: boolean) {
    const regular = REGULARS[id], level = LEVELS[regular.level], done = beaten.includes(id);
    const node = new Container({ x, y, eventMode: "static", cursor: "pointer", hitArea: new Rectangle(0, 0, w, h) });
    const behind = new Graphics();
    const paint = (hovered: boolean) => tile(behind.clear(), 0, 0, w, h, 18, null, hovered);
    paint(false);
    node.on("pointerover", () => paint(true)).on("pointerout", () => paint(false)).on("pointertap", () => {
      audio.play("click");
      chosen = true;
      sheet.close();
      actions.play(id);
    });
    // four champions have the room of eight regulars
    const r = isChampion(id) ? (h > 170 ? 46 : 40) : row ? 34 : h > 160 ? 32 : 24;
    const face = portraits.view(lookOfRegular(id), r, done ? COLORS.teal : level.color);
    face.position.set(14 + r, row ? h / 2 : 14 + r);
    const at = 28 + r * 2;
    const name = label(regular.name, 20, { fontWeight: "800" });
    name.position.set(at, row ? 10 : 18);
    const tag = label(level.name, 14, { fontWeight: "800", fill: level.color });
    const chipW = tag.width + 18, chipX = row ? w - 12 - chipW : at, chipY = row ? 12 : h > 170 ? 50 : 44;
    const chip = frame(new Graphics(), chipX, chipY, chipW, 24, 12, { fill: level.color, alpha: 0.14, line: level.color });
    tag.anchor.set(0.5);
    tag.position.set(chipX + chipW / 2, chipY + 12);
    fit(name, (row ? chipX : w - 12) - at - 8);
    const left = row ? at : 14, width = w - left - 14, small = row || h <= 170;
    const where = planets(regular.deck, width);
    const below = row ? 50 : Math.max(14 + r * 2, chipY + 24) + (small ? 16 : 20);
    where.position.set(left, below);
    const about = label(regular.about, small ? 13 : 15, { fontWeight: "600", fill: COLORS.muted, wordWrap: true, wordWrapWidth: width, lineHeight: small ? 15 : 18 });
    about.position.set(left, below + (small ? 13 : 15));
    node.addChild(behind, face, name, chip, tag, where, about);
    if (done) {
      const cx = face.x + r * 0.7, cy = face.y + r * 0.7;
      node.addChild(new Graphics().circle(cx, cy, 12).fill(COLORS.teal).stroke({ width: 3, color: COLORS.panel })
        .moveTo(cx - 6, cy).lineTo(cx - 1.5, cy + 5).lineTo(cx + 6.5, cy - 5).stroke({ width: 3.5, color: COLORS.ink, cap: "round", join: "round" }));
    }
    content.addChild(node);
  }

  function arrange() {
    for (const child of content.removeChildren()) { child.destroy({ children: true }); }
    const shape = sheet.shape(), tall = shape === "tall", size = SHAPES[shape], ids = champions ? CHAMPION_IDS : REGULAR_IDS;
    const width = EDGE * 2 + size.across * size.w + (size.across - 1) * GAP, top = tall ? TOP + TAB + GAP : TOP;
    // both views are as large, so the tabs stay where they are
    const across = champions && !tall ? size.across / 2 : size.across, down = Math.ceil(ids.length / across);
    const w = champions && !tall ? size.w * 2 + GAP : size.w, h = champions && tall ? size.h * 2 + GAP : size.h;
    ids.forEach((id, i) => one(id, EDGE + (i % across) * (w + GAP), top + Math.floor(i / across) * (h + GAP), w, h, tall && !champions));
    sheet.resize(width, top + down * h + (down - 1) * GAP + EDGE);
    const tab = tall ? (width - EDGE * 2 - GAP) / 2 : 140, left = tall ? EDGE : width - 124 - tab * 2 - GAP;
    tabs.forEach((each, i) => each.place(left + i * (tab + GAP), tall ? TOP : 15, tab, (i === 1) === champions));
    sheet.title(`${champions ? "Champions" : "Café regulars"} (${ids.filter((id) => beaten.includes(id)).length}/${ids.length} beaten)`);
  }

  return {
    root: sheet.root,
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); if (sheet.isOpen()) { arrange(); } },
    isOpen: sheet.isOpen,
    open(list: string[]) { beaten = list; chosen = false; sheet.open(); arrange(); },
    /** Closes it without telling the server: the match has begun, or you left. */
    close() { if (sheet.isOpen()) { chosen = true; sheet.close(); } },
    escape: sheet.close,
  };
}
