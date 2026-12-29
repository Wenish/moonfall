import { Vector3, View3D } from "@pixi/3d";
import { Container, Graphics, Rectangle, RenderTexture, Sprite, Texture, type Application } from "pixi.js";
import { CARDS, PLANETS } from "../shared/cards.js";
import { readLook as readCardLook, TOP_GRADE } from "../shared/grading.js";
import { readLook as readAvatarLook } from "../shared/look.js";
import { LEVELS } from "../shared/night.js";
import { PLANET_GROUPS, type PlanetGroup, type PlayerCard } from "../shared/playerCard.js";
import { applyPose, createPose, poseAt } from "./avatarMotion.js";
import { createAvatar, restOf, type Avatar } from "./avatars.js";
import { CARD_HEIGHT, CARD_WIDTH, type CardArt } from "./cardArt.js";
import { light, WARDROBE_LIGHT } from "./lights.js";
import { shapeOf, touchZoom } from "./screen.js";
import { audio } from "./sound.js";
import { mixColor as mix } from "./style.js";
import { COLORS, drawMoon, frame, label } from "./theme.js";
import { CASE_EDGE } from "./wear.js";
import { Button, type Tooltip } from "./widgets.js";

const WIDTH = 320, BASE_HEIGHT = 198, FOOT = 42;
const PORTRAIT_PX = 128, PORTRAIT_R = 22, PORTRAIT_X = 38, PORTRAIT_Y = 36;
const MAX_PORTRAITS = 24, STUDIO_FOV = 24;
const MINI_SCALE = 0.24, BIG_SCALE = 0.76;
const SHOWCASE_X = 224, SHOWCASE_Y = 72, SHOWCASE_W = 82, SHOWCASE_H = 114;
const BAR_X = 14, BAR_Y = 92, BAR_W = 200, BAR_H = 10;
const NIGHT_X = 14, NIGHT_Y = 110, NIGHT_W = 200, NIGHT_H = 34;
const PILLS_Y = 150, PILL_W = 63, PILL_H = 36, PILL_GAP = 5.5;

const GROUP_COLOR: Record<PlanetGroup, number> = {
  cindra: PLANETS.cindra.color,
  vitrix: PLANETS.vitrix.color,
  mosshara: PLANETS.mosshara.color,
  nocthra: PLANETS.nocthra.color,
  cafe: 0xffb866,
};
const GROUP_NAME: Record<PlanetGroup, string> = {
  cindra: PLANETS.cindra.name,
  vitrix: PLANETS.vitrix.name,
  mosshara: PLANETS.mosshara.name,
  nocthra: PLANETS.nocthra.name,
  cafe: "Café",
};
const RARITY_COLOR = { common: COLORS.line, uncommon: 0xb9b0dc, rare: COLORS.lamp, super: COLORS.violet };
const RARITY_NAME = { common: "Common", uncommon: "Uncommon", rare: "Rare", super: "Super rare" };

const WARM = [0xffe2b0, 0xffb45e, 0xb4643a], COLD = [0xc4fff6, 0x40e5d0, 0x1f7f8c], DIM = [0x8c84ad, 0x5c557c, 0x373150];
const STONE = [0xb9b0dc, 0x7d74a6];

/** Fits text within `maxWidth` with a single trailing ellipsis when needed. */
function ellipsize(node: ReturnType<typeof label>, text: string, maxWidth: number) {
  node.text = text;
  if (node.width <= maxWidth) { return; }
  const chars = [...text];
  while (chars.length > 1) {
    chars.pop();
    node.text = `${chars.join("").trimEnd()}…`;
    if (node.width <= maxWidth) { return; }
  }
}

/** Faceted lantern icon echoing `charmIcons.ts`, dim when unlit and glowing warm or cyan when lit. */
function drawLanternIcon(g: Graphics, x: number, y: number, s: number, lit: boolean, max: boolean) {
  const [L, M, D] = !lit ? DIM : max ? COLD : WARM;
  const poly = (color: number, ...pts: number[]) => {
    const out: number[] = [];
    for (let i = 0; i < pts.length; i += 2) { out.push(x + pts[i] * s, y + pts[i + 1] * s); }
    g.poly(out).fill(color);
  };
  if (lit) { g.circle(x, y + 1 * s, 14 * s).fill({ color: M, alpha: 0.2 }); }
  g.moveTo(x - 5 * s, y - 9 * s).arc(x, y - 9 * s, 5 * s, Math.PI, 0).stroke({ width: 2 * s, color: STONE[0] });
  poly(STONE[1], -7, -9, 7, -9, 9, -6, -9, -6);
  poly(D, -8, -6, 8, -6, 7, 9, -7, 9);
  poly(M, -6, -5, 6, -5, 5, 8, -5, 8);
  poly(L, -3, -2, 3, -2, 2, 6, -2, 6);
  poly(STONE[1], -9, 9, 9, 9, 7, 12, -7, 12);
}

/** Two opposing arrows representing a friendly swap. */
function drawTradeIcon(g: Graphics, x: number, y: number, color: number) {
  g.moveTo(x - 6, y - 2.5).lineTo(x + 5, y - 2.5).lineTo(x + 2, y - 5.5)
    .moveTo(x + 6, y + 2.5).lineTo(x - 5, y + 2.5).lineTo(x - 2, y + 5.5)
    .stroke({ width: 1.8, color, cap: "round", join: "round" });
}

/** Tiny steaming café cup. */
function drawCoffeeIcon(g: Graphics, x: number, y: number, color: number) {
  g.roundRect(x - 5, y - 2, 9, 8, 2).fill(color);
  g.moveTo(x + 4, y - 0.5).arc(x + 4, y + 1.5, 2.5, -Math.PI / 2, Math.PI / 2).stroke({ width: 1.6, color });
  g.moveTo(x - 2, y - 4).lineTo(x - 1, y - 6.5).moveTo(x + 1.5, y - 4).lineTo(x + 2.5, y - 6.5)
    .stroke({ width: 1.3, color: COLORS.lampLight, cap: "round" });
}

/** Off-screen 3D bust portraits cached by packed look string; renders one per frame so clicks never hitch. */
function createPortraitCache(app: Application) {
  const cache = new Map<string, RenderTexture>();
  const pending = new Map<string, { avatar: Avatar; loaded: boolean }>();
  const pose = createPose();
  let studio: { view: View3D; holder: Container; eye: Vector3 } | null = null;

  function ensureStudio() {
    if (studio) { return studio; }
    const view = new View3D({ autoResize: false, width: PORTRAIT_PX, height: PORTRAIT_PX, eventMode: "none", ...WARDROBE_LIGHT.view });
    const holder = new Container();
    light(view.root, WARDROBE_LIGHT);
    view.camera.fov = STUDIO_FOV;
    holder.addChild(view);
    studio = { view, holder, eye: new Vector3() };
    return studio;
  }

  return {
    get(packed: string): Texture | null {
      const hit = cache.get(packed);
      if (hit) {
        // refresh LRU order
        cache.delete(packed);
        cache.set(packed, hit);
        return hit;
      }
      if (!pending.has(packed)) {
        const avatar = createAvatar(readAvatarLook(packed));
        const entry = { avatar, loaded: false };
        avatar.ready.then(() => { entry.loaded = true; }).catch(() => { pending.delete(packed); avatar.destroy(); });
        pending.set(packed, entry);
      }
      return null;
    },
    /** Shoots at most one loaded portrait per frame. Returns the packed look that just finished, if any. */
    update(): string | null {
      for (const [packed, entry] of pending) {
        if (!entry.loaded) { continue; }
        pending.delete(packed);
        const { avatar } = entry;
        const { view, holder, eye } = ensureStudio();
        const tall = Math.max(0.72, (avatar.tall - 0.34) * 1.06);
        const y = 0.36 + tall / 2;
        const back = tall / (2 * Math.tan((STUDIO_FOV * Math.PI) / 360)), pitch = 0.12;
        view.camera.position.set(0, y + Math.sin(pitch) * back, Math.cos(pitch) * back);
        view.camera.lookAt(eye.set(0, y, 0));
        view.root.addChild(avatar.node);
        avatar.node.rotation.y = -0.26;
        applyPose(poseAt({ time: 0.4, seed: 0, gait: 0, stride: 0, sit: 0, calm: true }, pose), avatar.skeleton, restOf(avatar.feminine));
        const texture = RenderTexture.create({ width: PORTRAIT_PX, height: PORTRAIT_PX, resolution: 1, antialias: true });
        app.renderer.render({ container: holder, target: texture, clearColor: [0, 0, 0, 0] });
        avatar.destroy();
        cache.set(packed, texture);
        if (cache.size > MAX_PORTRAITS) {
          const oldest = cache.keys().next().value;
          if (oldest !== undefined) { cache.get(oldest)?.destroy(true); cache.delete(oldest); }
        }
        return packed;
      }
      return null;
    },
  };
}

export interface PlayerCardActions {
  close(): void;
  visit(homeId: string): void;
  milestones(): void;
  invite(): void;
  play(guest: string): void;
}

/** Compact player card shown at the top-left when clicking any guest or yourself on a walkable floor. */
export function createPlayerCard(app: Application, art: CardArt, tooltip: Tooltip, actions: PlayerCardActions) {
  const root = new Container({ visible: false });
  const cardBox = new Container({ eventMode: "static" });
  cardBox.on("pointerdown", (e) => e.stopPropagation());
  const back = new Graphics();
  const accent = new Graphics();

  // Header: portrait + name + cozy title + close button
  const portraitBg = new Graphics();
  const portraitSprite = new Sprite({ anchor: 0.5, x: PORTRAIT_X, y: PORTRAIT_Y, width: PORTRAIT_R * 2, height: PORTRAIT_R * 2, visible: false });
  const portraitMask = new Graphics().circle(PORTRAIT_X, PORTRAIT_Y, PORTRAIT_R - 1).fill(0xffffff);
  portraitSprite.mask = portraitMask;
  const portraitRing = new Graphics();

  const nameText = label("", 18, { fontWeight: "900", fill: COLORS.text });
  nameText.anchor.set(0, 0.5);
  nameText.position.set(68, 25);
  const titleText = label("", 13, { fontWeight: "700", fill: COLORS.lamp });
  titleText.anchor.set(0, 0.5);
  titleText.position.set(68, 45);

  const close = new Button("", 28, 28, "quiet", () => { hide(); actions.close(); });
  close.addChild(new Graphics().moveTo(9, 9).lineTo(19, 19).moveTo(19, 9).lineTo(9, 19).stroke({ width: 2.2, color: COLORS.text, cap: "round" }));
  close.position.set(WIDTH - 38, 10);
  close.hitArea = new Rectangle(-8, -8, 44, 44);

  // Left column: Collection progress
  const collectionZone = new Container({ eventMode: "static", hitArea: new Rectangle(BAR_X, 70, BAR_W, 34) });
  const collLabel = label("Cards", 13, { fontWeight: "800", fill: COLORS.muted });
  collLabel.position.set(BAR_X, 71);
  const collBadges = new Graphics();
  const superText = label("", 12, { fontWeight: "800", fill: COLORS.violet });
  const tenText = label("", 12, { fontWeight: "800", fill: COLORS.lamp });
  const collCount = label("", 13, { fontWeight: "900", fill: COLORS.text });
  collCount.anchor.set(1, 0);
  collCount.position.set(BAR_X + BAR_W, 71);
  const collBar = new Graphics();
  collectionZone.addChild(collLabel, collBadges, superText, tenText, collCount, collBar);

  // Left column: The Long Night PvE strip
  const nightZone = new Container({ eventMode: "static", hitArea: new Rectangle(NIGHT_X, NIGHT_Y, NIGHT_W, NIGHT_H) });
  const nightBg = new Graphics();
  const nightLevelText = label("", 13, { fontWeight: "800", fill: COLORS.lamp });
  nightLevelText.position.set(NIGHT_X + 34, NIGHT_Y + 4);
  const nightWinsText = label("", 12, { fontWeight: "800", fill: COLORS.text });
  nightWinsText.anchor.set(1, 0);
  nightWinsText.position.set(NIGHT_X + NIGHT_W - 8, NIGHT_Y + 5);
  nightZone.addChild(nightBg, nightLevelText, nightWinsText);

  // Left column: 3 compact stat pills (Matches, Trades, Coffees)
  const makePill = (index: number, caption: string) => {
    const x = BAR_X + index * (PILL_W + PILL_GAP);
    const zone = new Container({ eventMode: "static", hitArea: new Rectangle(x, PILLS_Y, PILL_W, PILL_H) });
    const bg = new Graphics();
    const value = label("0", 14, { fontWeight: "900", fill: COLORS.text });
    value.anchor.set(0, 0.5);
    value.position.set(x + 25, PILLS_Y + 12);
    const sub = label(caption, 10, { fontWeight: "700", fill: COLORS.muted });
    sub.anchor.set(0.5, 0.5);
    sub.position.set(x + PILL_W / 2, PILLS_Y + 27);
    zone.addChild(bg, value, sub);
    return { x, zone, bg, value };
  };
  const matchPill = makePill(0, "Matches");
  const tradePill = makePill(1, "Trades");
  const coffeePill = makePill(2, "Coffees");

  // Right column: Auto-featured signature card
  const showcaseZone = new Container({ eventMode: "static", cursor: "pointer", hitArea: new Rectangle(SHOWCASE_X, SHOWCASE_Y, SHOWCASE_W, SHOWCASE_H) });
  const showcaseBg = new Graphics();
  const showcaseEmpty = label("No cards", 11, { fontWeight: "700", fill: COLORS.muted });
  showcaseEmpty.anchor.set(0.5);
  showcaseEmpty.position.set(SHOWCASE_X + SHOWCASE_W / 2, SHOWCASE_Y + SHOWCASE_H - 18);
  const miniCard = art.view();
  miniCard.scale.set(MINI_SCALE);
  miniCard.position.set(SHOWCASE_X + SHOWCASE_W / 2, SHOWCASE_Y + SHOWCASE_H / 2);
  miniCard.visible = false;
  showcaseZone.addChild(showcaseBg, showcaseEmpty, miniCard);

  // Optional footer: Visit room shortcut
  const visitButton = new Button("", WIDTH - 28, 34, "quiet", () => {
    if (!current?.openHome) { return; }
    const homeId = current.openHome.id;
    hide();
    actions.visit(homeId);
  });
  visitButton.position.set(14, 196);
  visitButton.visible = false;
  const HALF = (WIDTH - 36) / 2;
  const leaving = (then: (card: PlayerCard) => void) => () => { if (!current) { return; } const card = current; hide(); actions.close(); then(card); };
  const playButton = new Button("Play together", WIDTH - 28, 34, "quiet", leaving(({ guest }) => actions.play(guest)));
  playButton.position.set(14, 196);
  const milestonesButton = new Button("Milestones", HALF, 34, "quiet", leaving(() => actions.milestones()));
  milestonesButton.position.set(14, 196);
  const inviteButton = new Button("Invite a friend", HALF, 34, "quiet", leaving(() => actions.invite()));
  inviteButton.position.set(22 + HALF, 196);
  const earned = new Container({ hitArea: new Rectangle(-44, -9, 44, 18) }), earnedText = label("", 12, { fontWeight: "800", fill: COLORS.teal }), earnedStar = new Graphics();
  earned.addChild(earnedStar, earnedText);
  earnedText.anchor.set(1, 0.5);
  earned.position.set(WIDTH - 14, 49);
  tooltip.attach(earned, () => current && { title: "Milestones", text: `${current.milestones} claimed from binder pages and the guestbook` });

  // Enlarged signature card preview (shown on hover or tap)
  const bigPreview = new Container({ visible: false, eventMode: "none" });
  const bigCard = art.view();
  bigCard.scale.set(BIG_SCALE);
  const bigNoteBg = new Graphics();
  const bigNote = label("", 14, { fontWeight: "800", fill: COLORS.text });
  bigNote.anchor.set(0.5, 0.5);
  bigPreview.addChild(bigCard, bigNoteBg, bigNote);

  cardBox.addChild(
    back, accent, portraitBg, portraitMask, portraitSprite, portraitRing, nameText, titleText, close,
    collectionZone, nightZone, matchPill.zone, tradePill.zone, coffeePill.zone, showcaseZone, visitButton, playButton, milestonesButton, inviteButton, earned,
  );
  root.addChild(cardBox, bigPreview);

  const portraits = createPortraitCache(app);
  let current: PlayerCard | null = null;
  let isSelf = false;
  let hereHomeId = "";
  let expanded = false;
  let cardHeight = BASE_HEIGHT;
  let layoutState = { width: 1280, height: 720, scale: 1 };

  // Tooltips on stat regions
  tooltip.attach(collectionZone, () => {
    if (!current) { return null; }
    const { found, total, byPlanet, superRares, tens } = current.collection;
    const lines = PLANET_GROUPS.map((g) => `${GROUP_NAME[g]}: ${byPlanet[g].found} of ${byPlanet[g].total}`);
    if (superRares > 0) { lines.push(`Super rares: ${superRares}`); }
    if (tens > 0) { lines.push(`Grade 10 slabs: ${tens}`); }
    return { title: `Collection (${found} of ${total})`, text: lines.join("\n") };
  });
  tooltip.attach(nightZone, () => {
    if (!current) { return null; }
    const { highest, beaten, wins, pairs } = current.night;
    if (wins === 0) { return { title: "The Long Night", text: "Has not reached morning yet. Starts at the airlock on the right" }; }
    const lines = [
      highest >= 0 ? `Highest level cleared: Level ${highest} of ${LEVELS}` : "Daily run cleared",
      `Levels cleared: ${beaten} of ${LEVELS + 1}`,
      `Runs won: ${wins}`,
    ];
    if (pairs > 0) { lines.push(`Won for two: ${pairs}`); }
    return { title: "The Long Night", text: lines.join("\n") };
  });
  tooltip.attach(matchPill.zone, () => ({ title: "Matches played", text: "Finished matches against players and bots" }));
  tooltip.attach(tradePill.zone, () => ({ title: "Trades completed", text: "Card and furniture swaps with other guests" }));
  tooltip.attach(coffeePill.zone, () => ({ title: "Coffees brewed", text: "Espressos and cappuccinos made at the café machine" }));

  // Showcase hover (mouse) and tap toggle (touch)
  function setExpanded(on: boolean) {
    expanded = on && !!current?.showcase;
    bigPreview.visible = expanded;
    if (expanded && current?.showcase) {
      const { card: id, look } = current.showcase;
      const copy = readCardLook(look);
      bigCard.show(id, copy);
      const card = CARDS[id];
      const pad = copy?.graded ? CASE_EDGE * BIG_SCALE : 0;
      const cw = CARD_WIDTH * BIG_SCALE, ch = CARD_HEIGHT * BIG_SCALE;
      bigCard.position.set(cw / 2 + pad, ch / 2 + pad);
      const caption = copy?.graded
        ? `${RARITY_NAME[card.rarity]}, Grade ${copy.grade}`
        : `${RARITY_NAME[card.rarity]} signature card`;
      bigNote.text = caption;
      bigNote.style.fill = copy?.graded && copy.grade === TOP_GRADE ? COLORS.lamp : card.rarity === "super" ? COLORS.violet : COLORS.text;
      const nw = Math.max(cw, bigNote.width + 24), nh = 28;
      bigNoteBg.clear();
      frame(bigNoteBg, (cw + pad * 2 - nw) / 2, ch + pad * 2 + 8, nw, nh, 10, { alpha: 0.94 });
      bigNote.position.set((cw + pad * 2) / 2, ch + pad * 2 + 8 + nh / 2);
      positionPreview();
    }
  }
  showcaseZone.on("pointerover", (e) => { if (e.pointerType !== "touch" && current?.showcase) { audio.play("hover"); setExpanded(true); } });
  showcaseZone.on("pointerout", (e) => { if (e.pointerType !== "touch") { setExpanded(false); } });
  showcaseZone.on("pointertap", (e) => {
    if (e.pointerType === "touch" && current?.showcase) {
      audio.play("click");
      setExpanded(!expanded);
    }
  });

  function refreshPortrait() {
    if (!current) { return; }
    const tex = portraits.get(current.look);
    portraitSprite.visible = tex !== null;
    if (tex) { portraitSprite.texture = tex; }
  }

  function redraw() {
    if (!current) { return; }
    const canVisit = Boolean(current.openHome && !(hereHomeId && hereHomeId === current.openHome.id));
    cardHeight = BASE_HEIGHT + (canVisit ? 2 : 1) * FOOT;

    // Outer card chrome + top accent strip
    back.clear();
    frame(back, 0, 0, WIDTH, cardHeight, 18, { alpha: 0.97 });
    back.moveTo(14, 64).lineTo(WIDTH - 14, 64).stroke({ width: 1, color: COLORS.line, alpha: 0.4 });
    accent.clear()
      .roundRect(18, 1.5, WIDTH - 36, 2.5, 2)
      .fill({ color: isSelf ? COLORS.teal : COLORS.lamp, alpha: 0.85 });

    // Portrait frame + moon crest placeholder
    portraitBg.clear().circle(PORTRAIT_X, PORTRAIT_Y, PORTRAIT_R).fill(COLORS.inset);
    drawMoon(portraitBg, PORTRAIT_X, PORTRAIT_Y, 10, COLORS.line);
    portraitRing.clear().circle(PORTRAIT_X, PORTRAIT_Y, PORTRAIT_R).stroke({ width: 2, color: isSelf ? COLORS.teal : COLORS.line });
    refreshPortrait();

    // Name & automatic cozy title
    nameText.style.fill = isSelf ? COLORS.teal : COLORS.text;
    ellipsize(nameText, current.name, WIDTH - 114);
    const count = current.milestones ?? 0;
    earned.visible = count > 0;
    earnedText.text = String(count);
    earnedStar.clear().star(-earnedText.width - 9, 0, 4, 5, 2.4).fill(COLORS.teal);
    ellipsize(titleText, current.title, WIDTH - 90 - (count > 0 ? earnedText.width + 22 : 0));
    titleText.style.fill = current.title === "First Visit" || current.title === "Café Guest" ? COLORS.muted : COLORS.lamp;

    // Collection bar (5 planet buckets)
    const { found, total, byPlanet, superRares, tens } = current.collection;
    collCount.text = `${found} / ${total}`;
    collCount.style.fill = found >= total && total > 0 ? COLORS.lamp : COLORS.text;
    collBadges.clear();
    superText.visible = superRares > 0;
    tenText.visible = tens > 0;
    let bx = BAR_X + collLabel.width + 8;
    if (superRares > 0) {
      collBadges.star(bx + 5, 79, 4, 5, 2.4).fill(COLORS.violet);
      superText.text = String(superRares);
      superText.position.set(bx + 12, 72);
      bx += 14 + superText.width + 6;
    }
    if (tens > 0) {
      collBadges.poly([bx + 5, 74, bx + 10, 79, bx + 5, 84, bx, 79]).fill(COLORS.lamp);
      tenText.text = String(tens);
      tenText.position.set(bx + 12, 72);
    }

    collBar.clear().roundRect(BAR_X, BAR_Y, BAR_W, BAR_H, 5).fill(COLORS.inset).stroke({ width: 1, color: COLORS.line, alpha: 0.6 });
    if (found > 0 && total > 0) {
      const innerW = BAR_W - 2;
      const raw = PLANET_GROUPS.map((g) => ({ g, w: byPlanet[g].found > 0 ? Math.max(3, (byPlanet[g].found / total) * innerW) : 0 }));
      const sum = raw.reduce((s, r) => s + r.w, 0);
      const scaleW = sum > innerW ? innerW / sum : 1;
      let segX = BAR_X + 1;
      for (const { g, w } of raw) {
        if (w <= 0) { continue; }
        const drawW = w * scaleW;
        collBar.roundRect(segX, BAR_Y + 1, Math.max(2, drawW), BAR_H - 2, 3).fill(GROUP_COLOR[g]);
        collBar.rect(segX + 0.5, BAR_Y + 1.5, Math.max(1, drawW - 1), 2).fill({ color: 0xffffff, alpha: 0.25 });
        segX += drawW;
      }
    }

    // The Long Night PvE strip
    const { highest, wins, pairs } = current.night;
    const lit = wins > 0, maxed = highest >= LEVELS;
    nightBg.clear()
      .roundRect(NIGHT_X, NIGHT_Y, NIGHT_W, NIGHT_H, 10)
      .fill(COLORS.inset)
      .stroke({ width: 1.2, color: maxed ? COLORS.teal : lit ? mix(COLORS.lamp, COLORS.line, 0.45) : COLORS.line, alpha: lit ? 0.85 : 0.45 });
    drawLanternIcon(nightBg, NIGHT_X + 17, NIGHT_Y + 17, 0.78, lit, maxed);
    nightLevelText.text = highest >= 0 ? `Night Lv ${highest}` : lit ? "Long Night" : "The Long Night";
    nightLevelText.style.fill = maxed ? COLORS.teal : lit ? COLORS.lamp : COLORS.muted;
    nightWinsText.text = lit ? `${wins} ${wins === 1 ? "win" : "wins"}` : "Unlit";
    nightWinsText.style.fill = lit ? COLORS.text : COLORS.muted;
    if (pairs > 0) {
      const sx = NIGHT_X + NIGHT_W - 14 - nightWinsText.width;
      nightBg.star(sx, NIGHT_Y + 11, 4, 4.5, 2).fill(COLORS.teal);
    }
    // 10 ascension pips (levels 1..10)
    for (let lv = 1; lv <= LEVELS; lv++) {
      const reached = highest >= lv;
      const px = NIGHT_X + 34 + (lv - 1) * 15.6;
      nightBg.roundRect(px, NIGHT_Y + 23, 12.5, 4.5, 2)
        .fill(reached ? (maxed ? COLORS.teal : COLORS.lamp) : COLORS.off);
    }

    // 3 Stat pills
    const paintPill = (pill: ReturnType<typeof makePill>, count: number, icon: (g: Graphics, x: number, y: number) => void) => {
      pill.bg.clear().roundRect(pill.x, PILLS_Y, PILL_W, PILL_H, 9).fill(COLORS.inset).stroke({ width: 1, color: COLORS.line, alpha: 0.45 });
      icon(pill.bg, pill.x + 13, PILLS_Y + 12);
      pill.value.text = String(count);
    };
    paintPill(matchPill, current.matches, (g, x, y) => drawMoon(g, x, y, 6.2, COLORS.teal));
    paintPill(tradePill, current.trades, (g, x, y) => drawTradeIcon(g, x, y, COLORS.violet));
    paintPill(coffeePill, current.coffees, (g, x, y) => drawCoffeeIcon(g, x, y, COLORS.lamp));

    // Right column: Auto-featured signature card
    const show = current.showcase && CARDS[current.showcase.card] ? current.showcase : null;
    showcaseBg.clear();
    if (show) {
      const card = CARDS[show.card], copy = readCardLook(show.look);
      const rim = copy?.graded && copy.grade === TOP_GRADE ? COLORS.lamp : RARITY_COLOR[card.rarity];
      showcaseBg.roundRect(SHOWCASE_X, SHOWCASE_Y, SHOWCASE_W, SHOWCASE_H, 10)
        .fill(COLORS.inset)
        .stroke({ width: 1.5, color: rim, alpha: 0.78 });
      miniCard.show(show.card, copy);
      miniCard.visible = true;
      showcaseEmpty.visible = false;
      showcaseZone.cursor = "pointer";
    } else {
      showcaseBg.roundRect(SHOWCASE_X, SHOWCASE_Y, SHOWCASE_W, SHOWCASE_H, 10)
        .fill(COLORS.inset)
        .stroke({ width: 1, color: COLORS.line, alpha: 0.45 })
        .roundRect(SHOWCASE_X + 12, SHOWCASE_Y + 12, SHOWCASE_W - 24, SHOWCASE_H - 36, 7)
        .fill(COLORS.space)
        .stroke({ width: 1, color: COLORS.line, alpha: 0.5 });
      drawMoon(showcaseBg, SHOWCASE_X + SHOWCASE_W / 2, SHOWCASE_Y + 48, 13, COLORS.line);
      miniCard.visible = false;
      showcaseEmpty.visible = true;
      showcaseZone.cursor = "default";
    }

    playButton.visible = !isSelf;
    milestonesButton.visible = inviteButton.visible = isSelf;
    // Visit room button
    visitButton.y = 196 + FOOT;
    visitButton.visible = canVisit;
    if (canVisit && current.openHome) {
      const verb = isSelf ? "Go to" : "Visit";
      const roomName = current.openHome.name.length > 22 ? `${current.openHome.name.slice(0, 21).trimEnd()}…` : current.openHome.name;
      visitButton.set(`${verb} ${roomName}`);
    }

    setExpanded(false);
    position();
  }

  function positionPreview() {
    if (!bigPreview.visible || !current?.showcase) { return; }
    const { width, height, scale } = layoutState;
    const shape = shapeOf(width, height, scale);
    const pad = readCardLook(current.showcase.look)?.graded ? CASE_EDGE * BIG_SCALE : 0;
    const pw = CARD_WIDTH * BIG_SCALE + pad * 2, ph = CARD_HEIGHT * BIG_SCALE + pad * 2 + 40;
    const zoom = cardBox.scale.x;
    if (shape === "tall") {
      const fit = Math.min(1, (width - 24) / pw, (height - (cardBox.y + cardHeight * zoom) - 24) / ph);
      bigPreview.scale.set(Math.max(0.55, fit));
      bigPreview.position.set((width - pw * bigPreview.scale.x) / 2, Math.min(height - ph * bigPreview.scale.y - 12, cardBox.y + cardHeight * zoom + 10));
    } else {
      const fit = Math.min(1, (height - 96) / ph);
      bigPreview.scale.set(Math.max(0.65, fit));
      const x = Math.min(width - pw * bigPreview.scale.x - 16, cardBox.x + WIDTH * zoom + 14);
      const y = Math.max(16, Math.min(height - ph * bigPreview.scale.y - 16, cardBox.y));
      bigPreview.position.set(x, y);
    }
  }

  function position() {
    const { width, height, scale } = layoutState;
    const shape = shapeOf(width, height, scale);
    if (shape === "tall") {
      const zoom = Math.min(touchZoom(width, height, scale), (width - 20) / WIDTH);
      cardBox.scale.set(zoom);
      cardBox.position.set((width - WIDTH * zoom) / 2, 84 + 58 * Math.min(touchZoom(width, height, scale), (width - 16) / 476));
    } else {
      const zoom = shape === "flat" ? Math.min(touchZoom(width, height, scale), Math.max(0.8, (height - 230) / cardHeight)) : 1;
      cardBox.scale.set(zoom);
      cardBox.position.set(20, 80);
    }
    positionPreview();
  }

  function show(card: PlayerCard, options: { self: boolean; homeId?: string }) {
    current = card;
    isSelf = options.self;
    hereHomeId = options.homeId ?? "";
    root.visible = true;
    redraw();
  }

  function hide() {
    if (!root.visible && !current) { return; }
    current = null;
    expanded = false;
    root.visible = false;
    bigPreview.visible = false;
    tooltip.hide();
  }

  return {
    root,
    show,
    hide,
    isOpen: () => root.visible && current !== null,
    guestId: () => current?.guest ?? null,
    /** Refreshes the displayed look or name if the inspected guest changed on the floor. */
    syncGuest(guest: { name: string; look: string } | undefined) {
      if (!current) { return; }
      if (!guest) { hide(); return; }
      if (guest.name !== current.name || guest.look !== current.look) {
        current = { ...current, name: guest.name, look: guest.look };
        redraw();
      }
    },
    place(width: number, height: number, scale: number, suppressed = false) {
      layoutState = { width, height, scale };
      root.visible = current !== null && !suppressed;
      if (root.visible) { position(); }
    },
    tick() {
      const finished = portraits.update();
      if (finished && current && current.look === finished) { refreshPortrait(); }
    },
  };
}
