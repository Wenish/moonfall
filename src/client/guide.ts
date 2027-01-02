import { Container, Graphics, Rectangle } from "pixi.js";
import { START_COINS, BOOSTER_PRICE, STEPS, freshOrders, type OwnProfile, type Step } from "../shared/collection.js";
import { PLANETS } from "../shared/cards.js";
import { BOOSTER_ORDERS, ORDERS, ORDER_COINS, ORDER_COUNT, canSwap, isDone, orderText, ordersOf } from "../shared/orders.js";
import { FURNITURE } from "../shared/furniture.js";
import { audio } from "./sound.js";
import { COLORS, frame, label } from "./theme.js";
import { Button, type Tooltip } from "./widgets.js";

const CHEAPEST = Math.min(...Object.values(FURNITURE).map(({ price }) => price));
const NAMES: Record<Step, [name: string, about: string]> = {
  lesson: ["Learn to play", "A short round with Barista Bot, who explains as you go. It takes about 2 minutes, and you can stop at any time."],
  starter: ["Get your starter deck", "20 cards of the two planets you like best, for free. The cashier has them."],
  match: ["Play a match", "Against whoever sits down with you, or a bot. Every match brings coins and a stamp, won or lost."],
  booster: ["Open a booster", `New cards from the cashier. You start with ${START_COINS} coins, and a booster costs ${BOOSTER_PRICE}.`],
  deck: ["Build a deck", "Put your new cards in one, or start another. A deck has 20 to 25 cards of up to two planets, and you can have 6."],
  look: ["Choose your look", "The button with the T-shirt at the bottom opens your wardrobe. A lot of it is free, and the rest costs coins from your matches."],
  night: ["Go into The Long Night", "An adventure from the airlock on the right. You start with ten cards, others every time, and find better ones. Fights you win bring coins, and bosses a free booster. Leave whenever you like: your run waits for you."],
  grade: ["Have a card graded", "The owl on the left tells how well a card is kept. With a high grade it's worth much more."],
  home: ["Get a room of your own", "Take the lift on the left. Your first room in size S is free."],
  furniture: ["Buy some furniture", `The lift on the left takes you to the furniture store, from ${CHEAPEST} coins. What you buy comes in a parcel, and "Furnish" in your own room puts it there.`],
  coffee: ["Get a free coffee", "The machine is left of the cashier. It does nothing for your matches, but it's hot."],
  tactics: ["Take the advanced lessons", "Six situations at the table with the exclamation mark, each won by one good idea. Best once you've played a few matches."],
};
const WIDTH = 264, ROW = 31, TOP = 44, TICKET = 50;

/** The café's first steps as a small list. Each leads to its place, and the list can be put away and taken out again. The orders share its place. */
export function createGuide(tooltip: Tooltip, actions: { go(step: Step): void; hide(hidden: boolean): void; swap(id: string): void }) {
  const root = new Container({ visible: false });
  const list = new Container({ eventMode: "static" });
  list.on("pointerdown", (e) => e.stopPropagation());
  const back = new Graphics();
  const title = label("First steps", 20, { fontWeight: "900", fill: COLORS.lamp });
  title.position.set(16, 9);
  const close = new Button("", 34, 30, "quiet", () => { reopened = false; ordersShown = false; tooltip.hide(); actions.hide(true); });
  close.addChild(new Graphics().moveTo(12, 10).lineTo(22, 20).moveTo(22, 10).lineTo(12, 20).stroke({ width: 2.5, color: COLORS.text, cap: "round" }));
  close.position.set(WIDTH - 42, 8);
  close.hitArea = new Rectangle(-10, -10, 54, 48);
  const open = new Button("?", 46, 46, "quiet", () => { reopened = true; ordersShown = false; tooltip.hide(); actions.hide(false); });
  tooltip.attach(open, () => ({ title: "First steps", text: "What there is to do in the café, and where." }));
  list.addChild(back, title, close);
  root.addChild(list, open);
  /** Taken out again: then it stays, even with everything done. */
  let reopened = false;
  let done: Step[] = [], hidden = true, narrow = false;

  const rows = STEPS.map((step) => {
    const row = new Container({ cursor: "pointer" });
    const light = new Graphics(), mark = new Graphics({ x: 28, y: ROW / 2 });
    const text = label(NAMES[step][0], 17);
    text.anchor.set(0, 0.5);
    text.position.set(46, ROW / 2);
    row.addChild(light, mark, text);
    row.hitArea = new Rectangle(8, 0, WIDTH - 16, ROW);
    tooltip.attach(row, () => ({ title: NAMES[step][0], text: NAMES[step][1] }));
    let hovered = false;
    const draw = () => {
      const ticked = done.includes(step), next = step === upNext();
      light.clear();
      if (hovered || next) { light.roundRect(8, 1, WIDTH - 16, ROW - 2, 9).fill({ color: next ? COLORS.lamp : COLORS.hover, alpha: hovered ? (next ? 0.3 : 1) : 0.16 }); }
      mark.clear().circle(0, 0, 9).stroke({ width: 2, color: ticked ? COLORS.teal : next ? COLORS.lamp : COLORS.line });
      if (ticked) { mark.moveTo(-4.5, 0).lineTo(-1, 4).lineTo(5, -4).stroke({ width: 2.5, color: COLORS.teal, cap: "round", join: "round" }); }
      text.style.fill = ticked ? COLORS.muted : COLORS.text;
    };
    row.on("pointerover", () => { hovered = true; draw(); audio.play("hover"); });
    row.on("pointerout", () => { hovered = false; draw(); });
    row.on("pointertap", () => { audio.play("click"); tooltip.hide(); actions.go(step); });
    list.addChild(row);
    return { step, row, draw };
  });
  const upNext = () => STEPS.find((step) => !done.includes(step));

  // --- orders ---
  const board = new Container({ eventMode: "static", visible: false });
  board.on("pointerdown", (e) => e.stopPropagation());
  const boardBack = new Graphics();
  const boardTitle = label("Orders", 20, { fontWeight: "900", fill: COLORS.lamp });
  const help = new Button("", 30, 30, "quiet", () => { reopened = true; ordersShown = false; tooltip.hide(); actions.hide(false); redraw(); });
  const question = label("?", 18, { fontWeight: "800" });
  question.anchor.set(0.5);
  question.position.set(15, 15);
  help.addChild(question);
  help.hitArea = new Rectangle(-4, -10, 34, 48);
  help.position.set(WIDTH - 78, 8);
  tooltip.attach(help, () => ({ title: "First steps", text: "What there is to do in the café, and where." }));
  boardTitle.position.set(16, 9);
  tooltip.attach(boardTitle, () => ({ title: "Orders", text: `Each one brings ${ORDER_COINS} coins, and every ${BOOSTER_ORDERS} a free booster. With all three done you get three new ones at once. You can swap one of each three.` }));
  const shut = new Button("", 34, 30, "quiet", () => { ordersShown = false; tooltip.hide(); redraw(); });
  shut.addChild(new Graphics().moveTo(12, 10).lineTo(22, 20).moveTo(22, 10).lineTo(12, 20).stroke({ width: 2.5, color: COLORS.text, cap: "round" }));
  shut.position.set(WIDTH - 42, 8);
  shut.hitArea = new Rectangle(-10, -10, 54, 48);
  const boardOpen = new Button("", 46, 46, "quiet", () => { ordersShown = true; tooltip.hide(); redraw(); });
  boardOpen.addChild(new Graphics().roundRect(14, 11, 18, 24, 3).stroke({ width: 2.2, color: COLORS.lamp })
    .moveTo(18, 18).lineTo(28, 18).moveTo(18, 23).lineTo(28, 23).moveTo(18, 28).lineTo(24, 28).stroke({ width: 2, color: COLORS.lamp, cap: "round" }));
  tooltip.attach(boardOpen, () => ({ title: "Orders", text: `${orders.list.filter(isDone).length} of ${ORDER_COUNT} done. Each one brings ${ORDER_COINS} coins.` }));
  const tickets = Array.from({ length: ORDER_COUNT }, (_, i) => {
    const row = new Container({ y: TOP + i * TICKET }), bar = new Graphics();
    const text = label("", 16), count = label("", 15, { fill: COLORS.muted, fontWeight: "700" });
    text.position.set(16, 4);
    count.position.set(16, 26);
    const swap = new Button("", 30, 26, "quiet", () => { const order = orders.list[i]; if (order) { actions.swap(order.id); } });
    swap.addChild(new Graphics().moveTo(9, 9).lineTo(21, 9).lineTo(18, 6).moveTo(21, 17).lineTo(9, 17).lineTo(12, 20).stroke({ width: 2, color: COLORS.text, cap: "round", join: "round" }));
    swap.hitArea = new Rectangle(-6, -8, 42, 42);
    tooltip.attach(swap, () => ({ title: "Swap this order", text: "You get another one in its place. Once for each three orders." }));
    swap.position.set(WIDTH - 44, 22);
    row.addChild(bar, text, count, swap);
    row.eventMode = "static";
    row.hitArea = new Rectangle(8, 0, WIDTH - 16, TICKET);
    tooltip.attach(text, () => ({ title: orderText(orders.list[i]?.id), text: [ORDERS[orders.list[i]?.id]?.about, `Brings ${ORDER_COINS} coins.`].filter(Boolean).join("\n") }));
    board.addChild(row);
    return { row, bar, text, count, swap };
  });
  const toBooster = label("", 14, { fill: COLORS.muted });
  board.addChildAt(boardBack, 0);
  board.addChild(boardTitle, help, shut, toBooster);
  root.addChild(board, boardOpen);
  /** Whether the orders were taken out. They wait behind their note until then. */
  let ordersShown = false, saved: OwnProfile | null = null, orders = freshOrders();

  let height = 0;
  function redraw() {
    if (saved) { orders = ordersOf(saved); }
    const guiding = !hidden && (reopened || upNext() !== undefined);
    const boarding = saved !== null && ordersShown;
    const shown = guiding && !boarding;
    list.visible = shown;
    open.visible = !shown && !boarding;
    board.visible = boarding;
    boardOpen.visible = saved !== null && !boarding;
    tickets.forEach(({ row, bar, text, count, swap }, i) => {
      const order = orders.list[i];
      row.visible = order !== undefined;
      if (!order) { return; }
      const { goal, planet } = ORDERS[order.id], finished = isDone(order), swapable = canSwap({ orders, cards: saved.cards }, order);
      text.text = orderText(order.id);
      text.style.fill = finished ? COLORS.muted : COLORS.text;
      text.scale.set(1);
      text.scale.set(Math.min(1, (WIDTH - 32) / text.width));
      count.text = finished ? "Done" : `${order.done}/${goal}`;
      count.style.fill = finished ? COLORS.teal : COLORS.muted;
      swap.visible = swapable;
      const width = WIDTH - 80 - (swapable ? 36 : 0);
      bar.clear().roundRect(62, 32, width, 6, 3).fill(COLORS.off);
      if (order.done) { bar.roundRect(62, 32, Math.max(6, width * order.done / goal), 6, 3).fill(finished ? COLORS.teal : planet ? PLANETS[planet].color : COLORS.lamp); }
    });
    toBooster.position.set(16, TOP + ORDER_COUNT * TICKET + 4);
    toBooster.text = `${orders.toBooster} of ${BOOSTER_ORDERS} for a free booster`;
    const boardHeight = TOP + ORDER_COUNT * TICKET + 34;
    frame(boardBack.clear(), 0, 0, WIDTH, boardHeight, 20, { alpha: 0.9 });
    // phones only have room for the next one
    const visible = rows.filter(({ step }) => !narrow || upNext() === undefined || step === upNext());
    for (const { row, draw } of rows) { row.visible = false; draw(); }
    visible.forEach(({ row }, i) => { row.visible = true; row.y = TOP + i * ROW; });
    height = TOP + visible.length * ROW + 10;
    frame(back.clear(), 0, 0, WIDTH, height, 20, { alpha: 0.9 });
    if (boarding) { height = boardHeight; }
  }
  redraw();

  return {
    root,
    set(profile: OwnProfile) { ({ done, hidden } = profile.guide); saved = profile.starter ? profile : null; redraw(); },
    /** Hasn't taken the lesson, and may still want to. */
    fresh: () => !hidden && !done.includes("lesson"),
    /** `right` and `bottom` are where its corner goes; on upright phones it hangs from `top` instead. `narrow` only shows the next step. */
    place(area: { width: number; right: number; bottom: number; top: number | null; zoom: number; narrow: boolean }) {
      root.scale.set(area.zoom);
      if (narrow !== area.narrow) { narrow = area.narrow; redraw(); }
      // on a narrow screen the orders' note sits beside the first steps
      const besideList = list.visible && boardOpen.visible;
      const x = area.top !== null ? Math.max(8, Math.min((area.width - WIDTH) / 2, besideList ? area.width - WIDTH - 62 : area.width)) : area.right - WIDTH;
      const y = area.top ?? area.bottom - height, buttonY = area.top ?? area.bottom - 46;
      list.position.set(x, y);
      board.position.set(x, y);
      open.position.set(area.right - 46, buttonY);
      boardOpen.position.set(!besideList ? area.right - 100 : area.top !== null ? x + WIDTH + 8 : x - 54, buttonY);
    },
  };
}
