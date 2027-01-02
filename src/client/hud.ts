import { Container, Graphics } from "pixi.js";
import { PLANETS } from "../shared/cards.js";
import { CHARMS } from "../shared/charms.js";
import { LAST_ROUND, PLANET_PILE, SHOWDOWN_SECONDS, TURN_SECONDS, WIN_SCORE } from "../shared/constants.js";
import type { Deck } from "../shared/collection.js";
import type { TableTalk } from "../shared/emotes.js";
import type { Recap } from "../shared/recap.js";
import { REGULARS, isRegular } from "../shared/regulars.js";
import type { CardArt } from "./cardArt.js";
import { charmBadge } from "./charmIcons.js";
import type { Portraits } from "./portraits.js";
import { createRecap, type RecapActions } from "./recap.js";
import { LEVELS, lookOfRegular } from "./regulars.js";
import { shapeOf, touchZoom } from "./screen.js";
import { createTableTalk } from "./tableTalk.js";
import { charmTip, drawLight } from "./night.js";
import { activeSeat, flippedOf, glowing, planetAt, reignOf, wonByReign, type Match, type Side } from "../shared/rules.js";
import { ALARM_SECONDS, COLORS, HURRY_SECONDS, frame, label, sideColor } from "./theme.js";
import { Button, panel, soundButton, type Tooltip } from "./widgets.js";

export interface Seating {
  seat: number;
  names: string[];
  /** Seconds left in the turn. */
  seconds: number;
  phase: string;
  connected: boolean[];
  /** Cards in each hand. */
  hands: number[];
  /** Not one of the players: `seat` is just who's shown at the bottom. */
  watching: boolean;
  /** Whether turns and showdowns have a clock. */
  timed: boolean;
  /** At the tutorial table: no clock, and the coach says what's next. */
  lesson: boolean;
  /** At the advanced table: which lesson of how many, and what to say when it's over. */
  tactic: { number: number; of: number; name: string; learned: string; missed: string } | null;
  /** Picking one of the cards from Stacked Coffee. */
  choosing: boolean;
  /** Someone plays a Gamble. */
  gambling: boolean;
  /** In The Long Night: the most Light there can be. What the enemy scores is taken from it. */
  night: { most: number } | null;
  /** In The Long Night for two: the other one, who plays while you wait. `both` are their names. */
  pair: { name: string; both: string; waits: boolean; iPassed: boolean; partnerPassed: boolean; cards: number; energy: number; planets: number; connected: boolean } | null;
  /** The café regular opposite, or "". */
  regular: string;
  /** Points ending the turn now would score. */
  scores: number;
  recap: Recap | null;
  /** Decks to switch to before the next match. */
  decks: { list: Deck[]; current: number };
}

const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;

const howTo = (goal: number, night: boolean) => [
  night ? `Score ${goal} points to win. Points come from the two moons. Each point the enemy scores takes 1 Light from you.` : `The first to ${goal} points wins. Points come from the two moons.`,
  "Drag a monster card from your hand onto the table. It rests first and can move on your next turn.",
  "Drag a ready monster (glowing base) onto a moon. End your turn alone there to capture it: +1 point.",
  `Each moon you still hold gives +1 as your next turn starts. Holding one moon stops at ${goal - 1}, so the last point takes a capture or holding two moons.`,
  "Moving onto a moon with enemies starts a showdown. Drag in more monsters to attack together, then pass. When you both pass, total Power clashes with total Power and the stronger side stays.",
  "In a showdown you both can play Showdown Tricks, the ones with a bright bolt in their corner. Tricks with a clock are for your own turn.",
  "Cards cost energy, the number in their top left corner. 2 more energy cards flip into planets each turn, and every planet gives 1 energy per turn.",
  "Colored planets under a card's cost are its Power cost: that many of your planets of that color go back to the bottom of your energy deck.",
  "Some monsters and Gear have an Action. Click the monster to use it, once per turn.",
  "Drag a card sideways in your hand to put it where you like, also while it isn't your turn. With a finger, lift it first.",
  "Hover a card or monster, or hold a finger on it, to read it and what its keywords mean. Space ends your turn, or passes.",
].map((line) => `- ${line}`).join("\n");

export function createHud(tooltip: Tooltip, art: CardArt, portraits: Portraits, actions: RecapActions & { endTurn(): void; leave(): void; rematch(): void; browse(): void; sound(): void; talk(line: TableTalk): void }) {
  const root = new Container({ visible: false });

  // --- score, top center ---
  const score = new Container();
  const pips = new Graphics();
  const numbers = [0, 1].map((i) => {
    const text = label("0", 40, { fontWeight: "900", fill: sideColor(i === 0) });
    text.anchor.set(0.5);
    text.position.set(i === 0 ? 236 : 304, 34);
    return text;
  });
  const names = [0, 1].map((i) => {
    const text = label("", 17, { fontWeight: "800" });
    text.anchor.set(i === 0 ? 1 : 0, 0.5);
    text.position.set(i === 0 ? 204 : 336, 22);
    return text;
  });
  const dash = label("-", 30, { fill: COLORS.muted });
  dash.anchor.set(0.5);
  dash.position.set(270, 32);
  /** The charms of both sides, below the score. */
  const charms = new Container();
  let charmsShown = "";
  const jolts = new Map<Container, number>();
  /** Your Light, in the place of their points. */
  const light = new Graphics();
  light.position.set(356, 33);
  const scoreBoard = new Container();
  scoreBoard.addChild(panel(540, 66), pips, ...numbers, ...names, dash, light);
  const talk = createTableTalk(tooltip, actions.talk);
  score.addChild(scoreBoard, charms);
  tooltip.attach(scoreBoard, () => night ? {
    title: `Score ${goals[0]} points to win`,
    text: `Capturing a moon gives 1 point. Each moon you still hold gives 1 more at the start of your turn, up to ${goals[0] - 1} for one moon, or to ${goals[0]} if you hold both.\nEach point they score takes 1 Light from you, and it stays gone after the fight. From round ${dark} on, the dark takes Light too.`,
  } : ({
    title: `First to ${goals[0]} points`,
    text: `Capturing a moon gives 1 point. Each moon you still hold gives 1 more at the start of your turn, up to ${goals[0] - 1} for one moon, or to ${goals[0]} if you hold both.\nAfter round ${LAST_ROUND} the leader wins. Ties go to more Power on the moons, then to the next capture.`,
  }), true);

  // --- turn, right side ---
  const turn = new Container();
  const endTurn = new Button("End turn", 184, 62, "primary", actions.endTurn);
  // around its middle, so it grows evenly when it pulsates
  const timer = new Container({ x: 92, y: 119 });
  const timerBack = frame(new Graphics(), -92, -43, 184, 86, 24, { alpha: 0.92 });
  const alarm = new Graphics().roundRect(-92, -43, 184, 86, 24).fill(COLORS.alarm);
  const timeLeft = new Graphics();
  const clock = label("", 54, { fontWeight: "900" });
  clock.anchor.set(0.5);
  clock.position.set(0, -10);
  timer.addChild(timerBack, alarm, timeLeft, clock);
  let urgent = false, shownSeconds = 0, sinceSecond = 0;
  const round = label("", 15, { fill: COLORS.muted, stroke: { color: COLORS.space, width: 5 } });
  round.anchor.set(0.5);
  round.position.set(92, 178);
  tooltip.attach(round, () => night ? { title: "The dark", text: `From round ${dark} on, the dark takes 1 Light at the start of your turn, then 2, then 3. So don't wait too long. There's no last round.` } : null, true);
  const advice = label("", 18, { align: "center", wordWrap: true, wordWrapWidth: 190, lineHeight: 23, stroke: { color: COLORS.space, width: 6 } });
  advice.anchor.set(0.5, 1);
  advice.position.set(92, -14);
  turn.addChild(advice, endTurn, timer, round);
  let inShowdown = false, watching = false;
  /** The points that win, for you and them. */
  let goals = [WIN_SCORE, WIN_SCORE], night: Seating["night"] = null, dark = 0;
  tooltip.attach(endTurn, () => watching ? { title: "Stop watching (Escape)", text: "Back to the café. The match goes on without you." } : inShowdown
    ? { title: "Pass (Space)", text: inPair ? "Do nothing more for now. Both of you pass to hand focus or priority over, or to resolve the next Trick or clash." : "Do nothing more for now. If they pass too, the next Trick happens, or the monsters clash when none is waiting." }
    : { title: "End turn (Space)", text: "You capture every moon you stand on. Energy you kept can pay for Tricks in showdowns on their turn." });

  // --- energy, bottom left ---
  const energy = new Container();
  const energyPips = new Graphics();
  const energyText = label("", 34, { fontWeight: "900", fill: COLORS.lamp });
  energyText.position.set(18, 12);
  const energyLabel = label("energy", 15, { fill: COLORS.muted });
  energy.addChild(panel(212, 92), energyText, energyLabel, energyPips);
  tooltip.attach(energy, () => ({
    title: "Energy",
    text: "Each of your planets gives 1 energy per turn, whatever its color, and 2 more flip from your energy deck each turn. Some cards cost Power too, the colored planets under their cost: that recycles as many of your planets of that color, dark or glowing, and you keep the energy they gave this turn. What you don't spend can pay for Showdown Tricks on their turn.",
  }), true);
  const deck = label("", 15, { fill: COLORS.muted, lineHeight: 20, stroke: { color: COLORS.space, width: 5 } });
  deck.anchor.set(0, 1);

  // --- corner buttons ---
  const help = new Button("?", 44, 44, "quiet", () => {});
  tooltip.attach(help, () => ({ title: "How to play", text: howTo(goals[0], night !== null), width: 560 }), true);
  let clocked = true;
  const cards = new Button("Deck", 80, 44, "quiet", actions.browse);
  tooltip.attach(cards, () => ({ title: "Your deck", text: night ? "The cards you have in this run." : clocked ? "Look through your deck and your collection. The turn's clock keeps running." : "Look through your deck and your collection." }));
  const sound = soundButton(44, actions.sound);
  tooltip.attach(sound, () => ({ title: "Sound", text: "Volumes and mute." }));
  let leaveArmed = 0, inPair = false;
  const leave = new Button("Leave", 92, 44, "quiet", () => {
    if (leaveArmed > 0) { leaveArmed = 0; leave.set("Leave"); actions.leave(); } else { leaveArmed = 3; leave.set("Sure?"); }
  });
  tooltip.attach(leave, () => night ? { title: "Leave", text: inPair ? "Back to the café. You both can go on from here, but each of you alone." : "Back to the café. Your run waits for you at the airlock, but this fight begins again." } : null);
  const theirs = label("", 15, { fill: COLORS.muted, lineHeight: 21, stroke: { color: COLORS.space, width: 5 } });
  const theirPips = new Graphics();
  const face = new Container({ x: 46, y: 46 });
  let faceOf = "";
  /** A dot per planet: bright with a halo while it glows, an empty ring once it's spent. */
  function drawPips(g: Graphics, side: Side, x: number, y: number, step: number, r: number) {
    const up = flippedOf(side), bright = glowing(side);
    g.clear();
    for (let n = 0; n < PLANET_PILE; n++) {
      const { color } = PLANETS[planetAt(side, n)], at = x + n * step;
      if (bright.includes(n)) { g.circle(at, y, r * 1.4).fill({ color, alpha: 0.35 }).circle(at, y, r).fill(color).circle(at - r * 0.3, y - r * 0.3, r * 0.3).fill({ color: 0xffffff, alpha: 0.75 }); }
      else if (up.includes(n)) { g.circle(at, y, r * 0.85).fill(COLORS.inset).stroke({ width: 1.5, color, alpha: 0.6 }); }
      else { g.circle(at, y, r * 0.4).fill(COLORS.off); }
    }
  }

  /** Yours from the middle to the left, the enemy's to the right. */
  function showCharms(both: string[][]) {
    const now = both.join("/");
    if (now === charmsShown) { return; }
    charmsShown = now;
    jolts.clear();
    for (const child of charms.removeChildren()) { child.destroy({ children: true }); }
    both.forEach((ids, side) => {
      const step = Math.min(38, 240 / Math.max(1, ids.length - 1));
      ids.forEach((id, i) => {
        const badge = charmBadge(id, 33);
        badge.label = `${side} ${id}`;
        badge.position.set(side === 0 ? 246 - i * step : 294 + i * step, 88);
        tooltip.attach(badge, () => charmTip(id), true);
        charms.addChild(badge);
      });
    });
  }

  // --- messages ---
  /** Under the score while Dr. Mofu holds his moon: how long he still needs. */
  const reign = new Container({ visible: false }), reignBack = new Graphics(), reignText = label("", 19, { fontWeight: "900" });
  reignText.anchor.set(0.5);
  reign.addChild(reignBack, reignText);
  score.addChild(reign);
  /** It jumps when he's a turn closer. */
  let shownReign = -1, reignJolt = 0;
  function showReign(now: ReturnType<typeof reignOf>, info: Seating) {
    reign.visible = now !== null;
    if (!now) { return; }
    if (reignText.text && shownReign !== now.count) { reignJolt = 1; }
    shownReign = now.count;
    const left = now.of - now.count, mine = now.seat === info.seat, when = left === 1 ? "next turn" : `in ${left} turns`, color = sideColor(mine);
    reignText.text = info.watching ? `Dark Moon: ${info.names[now.seat]} wins ${when}` : mine ? `Hold the Dark Moon: you win ${when}` : `Stop Dr. Mofu: he wins ${when}`;
    reignText.style.fill = color;
    const wide = reignText.width + 40;
    reignBack.clear().roundRect(-wide / 2, -18, wide, 36, 18).fill({ color: COLORS.panel, alpha: 0.94 }).stroke({ width: 2, color });
    reign.position.set(270, 90 + (night ? 44 : 0));
  }
  const banner = label("", 58, { fontWeight: "900", stroke: { color: COLORS.space, width: 10 } });
  banner.anchor.set(0.5);
  banner.eventMode = "none"; // also once it has faded, or it would block what you pick a card in
  let bannerTime = 0;
  const refusal = label("", 21, { fill: COLORS.danger, stroke: { color: COLORS.space, width: 7 } });
  refusal.anchor.set(0.5);
  let refusalTime = 0;

  // --- result ---
  const result = new Container({ visible: false });
  const verdict = label("", 48, { fontWeight: "900" });
  const reason = label("", 19, { fill: COLORS.muted });
  for (const [text, y] of [[verdict, 60], [reason, 108]] as const) {
    text.anchor.set(0.5);
    text.position.set(230, y);
  }
  const rematch = new Button("Rematch", 260, 64, "primary", actions.rematch);
  /** What the match paid. */
  const reward = label("", 18, { fill: COLORS.lamp, fontWeight: "800", align: "center", lineHeight: 25 });
  reward.anchor.set(0.5);
  reward.position.set(230, 158);
  rematch.position.set(100, 196);
  const change = new Button("Back to the café", 180, 44, "quiet", actions.leave);
  change.position.set(140, 276);
  const card = panel(460, 344);
  const recap = createRecap(art, actions);
  const after = new Container({ eventMode: "static", visible: false });
  after.on("pointerdown", (e) => e.stopPropagation());
  const afterBack = new Graphics();
  let room = 0, tall = false, screen = { narrow: false, height: 0 }, whole = { width: 1280, height: 720, scale: 1 }, framed = "";
  const placeResult = () => {
    const shape = shapeOf(whole.width, whole.height, whole.scale), stacked = shape === "tall" || whole.width < 900;
    const hasRecap = recap.root.visible && result.visible;
    after.visible = hasRecap;
    card.visible = !hasRecap;
    recap.stamps.renderable = hasRecap;
    if (hasRecap) {
      if (result.parent !== after) { after.addChild(result, recap.root, recap.picker); }
      const column = 460, extras = [recap.other, recap.deck].filter((b) => b.visible);
      if (!reward.style.wordWrap) { reward.style.wordWrap = true; reward.style.wordWrapWidth = 424; }
      result.position.set(0, 0);
      verdict.scale.set(1);
      verdict.scale.set(Math.min(1, 430 / Math.max(1, verdict.width)));
      reason.scale.set(1);
      reason.scale.set(Math.min(1, 430 / Math.max(1, reason.width)));
      let y = 132;
      const paid = reward.text ? reward.height : 0;
      reward.y = y + paid / 2;
      y += paid;
      if (recap.stamps.visible) { recap.stamps.position.set(230, y + 16); y += 32; }
      y += 14;
      const from = y;
      if (stacked) { y += 452; }
      rematch.position.set(100, y);
      y += rematch.visible ? 78 : 0;
      const each = extras.length === 2 ? 204 : 260;
      extras.forEach((b, i) => { b.resize(each); b.position.set(extras.length === 2 ? 21 + i * 214 : 100, y); });
      if (extras.length) { y += 56; }
      change.position.set(140, y);
      y += 62;
      const side = shape === "flat" ? 620 : 680, w = stacked ? column : column + side + 20, h = stacked ? y : Math.max(y, shape === "flat" ? 440 : 540);
      result.y = stacked ? 0 : (h - y) / 2;
      recap.inArea(column, h);
      recap.lay(stacked ? 20 : column, stacked ? from : 20, stacked ? 420 : side, stacked ? 440 : h - 40, stacked ? "tall" : shape);
      const key = `${w}/${h}`;
      if (key !== framed) { framed = key; frame(afterBack.clear(), 0, 0, w, h, 24, { alpha: 0.95 }); }
      const top = score.y + score.scale.y * 66 + 14;
      const zoom = Math.min(touchZoom(whole.width, whole.height, whole.scale), (whole.width - 16) / w, (whole.height - top - 8) / h);
      after.scale.set(zoom);
      after.position.set((whole.width - w * zoom) / 2, top + (whole.height - top - h * zoom) / 2);
      return;
    }
    if (result.parent !== root) { root.addChildAt(result, root.getChildIndex(after)); }
    verdict.scale.set(1);
    reason.scale.set(1);
    const more = tall && !reward.style.wordWrap ? 24 : 0;
    if (more !== room) { room = more; frame(card.clear(), 0, 0, 460, 344 + room, 24, { alpha: 0.92 }); }
    reward.position.y = 158 + room / 2;
    rematch.position.set(100, 196 + room);
    change.position.set(140, 276 + room);
    result.position.set(screen.narrow ? (whole.width - 460) / 2 : whole.width - 500, screen.narrow ? Math.min(screen.height * 0.5, screen.height - 360 - room) : (screen.height - 344 - room) / 2);
  };
  after.addChild(afterBack);
  result.addChild(card, verdict, reason, reward, recap.stamps, rematch, recap.other, recap.deck, change);
  recap.root.visible = false;
  recap.stamps.visible = false;
  recap.offer("");
  recap.deck.visible = false;
  let friend: string | null = null;
  function offerFriend() {
    const offers: Record<string, [string, boolean] | undefined> = { "": ["Add friend", true], incoming: ["Be friends", true], outgoing: ["Asked to be friends", false], friend: ["Friends", false] };
    const one = offers[friend ?? "none"];
    if (one) { recap.offer("friend", ...one); } else { recap.offer(""); }
  }
  let countUp: { coins: number; rest: string; time: number } | null = null;

  root.addChild(score, turn, energy, deck, face, theirs, theirPips, cards, help, sound, talk.button, leave, refusal, banner, result, after, talk.bubbles);

  return {
    root,
    layout(w: number, h: number, scale: number) {
      whole = { width: w, height: h, scale };
      const narrow = w < 960;
      score.scale.set(narrow ? Math.min(1, (w - 24) / 540) : 1);
      score.position.set((w - 540 * score.scale.x) / 2, narrow ? 112 : 12); // on phones below what's said about the enemy
      turn.position.set(w - 204, narrow ? h * 0.56 : h * 0.5);
      energy.position.set(16, h - 108);
      deck.position.set(20, h - 114);
      theirs.position.set(18, 16);
      leave.position.set(w - 108, 14);
      help.position.set(w - 160, 14);
      cards.position.set(w - 248, 14);
      // under the others where the score needs the room
      sound.position.set(w < 1160 ? w - 60 : w - 300, w < 1160 ? 66 : 14);
      refusal.position.set(w / 2, h - 214);
      banner.position.set(w / 2, h * 0.36);
      talk.button.position.set(w < 1160 ? w - 112 : w < 1270 ? w - 60 : w - 352, w < 1270 ? 66 : 14);
      talk.layout(w, touchZoom(w, h, scale));
      talk.bubbles.position.set(score.x, score.y);
      talk.bubbles.scale.set(score.scale.x);
      talk.hang(night ? 118 : 76);
      screen = { narrow, height: h };
      placeResult();
    },

    update(match: Match, info: Seating, advise: string) {
      const { seat } = info;
      watching = info.watching;
      clocked = info.timed;
      inPair = info.pair !== null;
      const mine = match.sides[seat];
      const them = match.sides[1 - seat];
      const { pair } = info;
      const { showdown } = match;
      const myTurn = activeSeat(match) === seat && info.phase === "playing" && (showdown ? !pair?.iPassed : !pair?.waits);
      inShowdown = showdown !== null;
      const over = info.phase === "finisher" || info.phase === "over";

      numbers[0].text = String(mine.score);
      goals = [mine.goal, them.goal];
      dark = match.dark;
      const left = Math.max(0, them.goal - them.score);
      numbers[1].text = String(night ? left : them.score);
      numbers[1].style.fill = night ? (left / night.most > 0.3 ? COLORS.lamp : COLORS.danger) : sideColor(false);
      names[0].text = watching ? pair?.both || info.names[seat] : pair ? "You two" : "You";
      names[0].scale.set(1);
      names[0].scale.set(Math.min(1, 176 / names[0].width));
      names[1].text = night ? "Light" : info.names[1 - seat];
      names[1].x = night ? 382 : 336;
      names[1].scale.set(1);
      names[1].scale.set(Math.min(1, 186 / Math.max(1, names[1].width)));
      showReign(over ? null : reignOf(match), info);
      talk.hang((night ? 118 : 76) + (reign.visible ? 42 : 0));
      light.visible = night !== null;
      if (night) { drawLight(light, left, night.most, 124); }
      dash.visible = night === null;
      round.text = night ? (match.round < dark ? `Round ${match.round}, dark from ${dark}` : `Dark: -${match.round - dark + 1} Light a turn`) : match.sudden ? "Tied: next capture wins" : `Round ${match.round} of ${LAST_ROUND}`;
      round.style.fill = night && match.round >= dark ? COLORS.danger : COLORS.muted;
      round.y = info.timed ? 178 : 82;
      showCharms(night ? [mine.charms, them.charms].map((ids) => ids.filter((id) => id in CHARMS)) : [[], []]);
      pips.clear();
      (night ? [mine] : [mine, them]).forEach((side, i) => {
        const step = Math.min(22, 154 / (side.goal - 1)), r = Math.min(7, step * 0.42);
        for (let n = 0; n < side.goal; n++) {
          const x = i === 0 ? 198 - n * step : 342 + n * step;
          const last = n === side.goal - 1;
          if (last) { pips.star(x, 47, 5, r + 3, r * 0.72); } else { pips.circle(x, 47, r); }
          pips.fill(n < side.score ? sideColor(i === 0) : COLORS.off);
          if (last && n >= side.score) { pips.stroke({ width: 1.5, color: COLORS.lamp }); }
        }
      });

      turn.visible = energy.visible = deck.visible = !over;
      timer.visible = info.timed;
      round.visible = !info.lesson;
      cards.visible = !over && !watching && !info.lesson;
      leave.visible = !watching && !info.lesson; // the coach has a button for it
      help.x = leave.x + (leave.visible ? -52 : 48);
      if (watching) { endTurn.set("Stop watching"); } else { endTurn.set(info.gambling ? (info.choosing ? "Your Gamble" : "Waiting…") : info.choosing ? "Pick a card" : info.phase === "resolving" ? "Resolving…"
        : showdown ? (pair?.iPassed ? `Waiting for ${pair.name}…` : !myTurn ? "Waiting…" : info.lesson ? "Pass" : showdown.chain.length > 0 ? "Pass priority" : "Pass focus")
        : myTurn ? (info.scores > 0 && !info.lesson ? `End turn +${info.scores}` : "End turn") : pair?.waits && match.turn === seat ? `${pair.name}'s turn` : "Their turn", myTurn && !info.choosing); }
      const running = info.phase === "playing";
      urgent = running && info.timed && info.seconds <= (info.gambling ? HURRY_SECONDS : ALARM_SECONDS - 1);
      if (info.seconds !== shownSeconds) { shownSeconds = info.seconds; sinceSecond = 0; }
      const timeColor = urgent ? COLORS.text : sideColor(activeSeat(match) === seat);
      timer.alpha = running ? 1 : 0.5;
      clock.text = String(info.seconds);
      clock.style.fill = timeColor;
      timeLeft.clear().roundRect(-76, 22, 152, 10, 5).fill(urgent ? 0x6a1428 : COLORS.off);
      if (info.seconds > 0) {
        timeLeft.roundRect(-76, 22, Math.max(10, 152 * Math.min(1, info.seconds / (showdown ? SHOWDOWN_SECONDS : TURN_SECONDS))), 10, 5).fill(timeColor);
      }

      energyText.text = `${mine.energy}/${flippedOf(mine).length}`;
      energyLabel.position.set(energyText.x + energyText.width + 9, 29);
      const extra = mine.energy - glowing(mine).length;
      energyLabel.text = extra > 0 ? `energy (${extra} extra)` : "energy";
      drawPips(energyPips, mine, 21, 70, 15.5, 6.5);
      deck.text = watching ? `${info.connected[seat] ? "" : "Disconnected\n"}${info.hands[seat]} cards\nDeck ${mine.deck.length}` : `${pair ? `${pair.name}: ${pair.connected ? `${pair.cards} cards, ${pair.energy}/${pair.planets} energy` : "disconnected"}\n` : ""}Deck ${mine.deck.length}`;
      const regular = isRegular(info.regular) ? info.regular : "";
      if (regular !== faceOf) {
        faceOf = regular;
        for (const child of face.removeChildren()) { child.destroy({ children: true }); }
        if (regular) {
          const node = portraits.view(lookOfRegular(regular), 30, LEVELS[REGULARS[regular].level].color);
          tooltip.attach(node, () => ({ title: `${REGULARS[regular].name} (${LEVELS[REGULARS[regular].level].name})`, text: REGULARS[regular].about }), true);
          face.addChild(node);
        }
      }
      theirs.x = regular ? 88 : 18;
      theirs.text = `${info.names[1 - seat]}${regular ? ` (${LEVELS[REGULARS[regular].level].name})` : ""}\n${[...new Set(them.planets)].map((id) => PLANETS[id].name).join(" + ")}\n${them.energy}/${flippedOf(them).length} energy`
        + (info.connected[1 - seat] ? "" : "\nDisconnected. A bot steps in soon");
      drawPips(theirPips, them, 25, Math.max(theirs.y + theirs.height, regular ? 78 : 0) + 12, 14, 5.5);
      face.visible = regular !== "";
      talk.show(!watching && !info.lesson && !info.tactic);
      advice.text = advise;

      result.visible = info.phase === "over";
      if (!result.visible) { after.visible = false; }
      if (result.visible) {
        const won = match.winner === seat, { tactic } = info;
        const winner = won && !watching ? "You" : info.names[match.winner];
        verdict.text = watching ? `${winner} wins!` : won ? "You win!" : "You lose";
        rematch.visible = !watching && !info.lesson;
        change.set("Back to the café", true, rematch.visible ? "quiet" : "primary");
        if (info.lesson && won) { reward.text = "That's all you need to know.\nReal matches start at 0.\nMatches against players have a clock."; }
        verdict.style.fill = won || watching ? COLORS.lamp : COLORS.text;
        reason.text = wonByReign(match) ? `${winner} held the Dark Moon for ${reignOf(match)!.of} turns`
          : match.winMoon !== -1 ? `${winner} captured the last moon, ${mine.score} to ${them.score}`
          : match.sides[match.winner].score >= match.sides[match.winner].goal ? `${winner} held two moons, ${mine.score} to ${them.score}`
          : mine.score !== them.score ? `Ahead after round ${LAST_ROUND}, ${mine.score} to ${them.score}`
          : `Tied at ${mine.score}, decided by Power on the moons`;
        reward.position.y = 158;
        reward.style.wordWrap = false;
        const shown = !info.lesson && !tactic && !night ? info.recap : null;
        recap.show(shown, seat, [watching ? info.names[seat] : "You", info.names[1 - seat]]);
        const playing = !!shown && !watching;
        if (playing && regular) { recap.offer("regular", "Next regular", rematch.enabled); }
        else if (playing && friend !== null) { offerFriend(); }
        else { recap.offer(""); }
        recap.setDecks(playing ? info.decks.list : [], info.decks.current);
        if (tactic) {
          verdict.text = won ? "That's it!" : "Not this time";
          reason.text = `Lesson ${tactic.number} of ${tactic.of}: ${tactic.name}`;
          reward.style.wordWrap = true;
          reward.style.wordWrapWidth = 412;
          reward.text = won ? tactic.learned : tactic.missed;
          rematch.visible = true;
          rematch.set(!won ? "Try again" : tactic.number < tactic.of ? "Next lesson" : "Start over");
          change.set("Back to the café", true, "quiet");
        }
        placeResult();
      }
    },
    setRematch(waitingFor: string | null) {
      rematch.set(waitingFor ? `Waiting for ${waitingFor}…` : "Rematch", !waitingFor);
      if (faceOf && recap.other.visible) { recap.other.set("Next regular", !waitingFor); }
    },
    setReward(text: string, coins = 0, stamps: number | null = null) {
      reward.text = text;
      recap.setStamps(stamps);
      const head = `+${coins} coins`;
      countUp = coins > 0 && text.startsWith(head) && !CALM ? { coins, rest: text.slice(head.length), time: 0 } : null;
      tall = text.split("\n").length > 2;
      placeResult();
    },
    /** What the other player of the match that ended is to you, null when they can't be asked. */
    setFriend(relation: string | null) { friend = relation; },
    clearResult() { friend = null; countUp = null; recap.reset(); talk.clear(); },
    talk,
    after,
    
    say(text: string, color: number) {
      banner.text = text;
      banner.style.fill = color;
      bannerTime = 1.5;
    },
    /** Above the score of a run are other things than in a match, and below it its charms. Says whether that changed, so everything finds its place. */
    setNight(next: Seating["night"]) {
      const changed = (night !== null) !== (next !== null);
      night = next;
      return changed;
    },
    /** How far below the score its charms reach. */
    below: () => (night ? 44 * score.scale.y : 0),
    /** A charm did something: it jumps. */
    jolt(mine: boolean, id: string) {
      const badge = charms.children.find((child) => child.label === `${mine ? 0 : 1} ${id}`);
      if (badge) { jolts.set(badge as Container, 1); }
    },
    /** The main button on screen, and where the coach fits: above it, or under the score. */
    endBounds: () => endTurn.getBounds(),
    /** Between what's said about the enemy and the score, or below the score where that's narrow. */
    handSpot: (w: number) => (w < 960 ? { x: w * 0.52, y: score.y + ((night ? 110 : 66) + (reign.visible ? 46 : 0)) * score.scale.y + 78 } : { x: (Math.max(150, theirs.x + theirs.width) + 10 + score.x) / 2 - 8, y: 44 }),
    coachSpot: () => [turn.y, score.y + 66 * score.scale.y] as const,
    /** How far from the bottom the chat goes: above the energy, or beside or above the result. */
    chatBottom(h: number) {
      if (energy.visible) { return 178; }
      if (after.visible) { return 24; }
      return result.visible && result.x < 400 && h < 1000 ? h - result.y + 12 : 24;
    },
    refuse(text: string) { refusal.text = text; refusalTime = 2.4; },
    tick(dt: number) {
      talk.tick(dt);
      if (countUp && result.visible) {
        countUp.time += dt;
        const part = Math.min(1, countUp.time / 1.2), coins = Math.round(countUp.coins * (1 - (1 - part) ** 3));
        const text = `+${coins} coins${countUp.rest}`;
        if (reward.text !== text) { reward.text = text; }
        if (part === 1) { countUp = null; }
      }
      // one beat per second, as the number changes
      sinceSecond += dt;
      const beat = urgent ? Math.max(0, 1 - sinceSecond / 0.8) ** 2 : 0;
      alarm.alpha = urgent ? 0.45 + 0.55 * beat : 0;
      timer.scale.set(CALM ? 1 : 1 + 0.16 * beat);
      reignJolt = Math.max(0, reignJolt - dt * 1.4);
      reign.scale.set(1 + (CALM ? 0 : Math.sin(reignJolt * Math.PI) * 0.28));
      bannerTime = Math.max(0, bannerTime - dt);
      banner.alpha = Math.min(1, bannerTime * 3);
      banner.scale.set(1 + Math.max(0, bannerTime - 1.3) * 1.5);
      for (const [badge, left] of jolts) {
        badge.scale.set(1 + (CALM ? 0 : 0.55 * Math.max(0, left) ** 2));
        if (left <= 0) { jolts.delete(badge); } else { jolts.set(badge, left - dt * 1.6); }
      }
      refusalTime = Math.max(0, refusalTime - dt);
      refusal.alpha = Math.min(1, refusalTime * 3);
      if (leaveArmed > 0) { leaveArmed -= dt; if (leaveArmed <= 0) { leave.set("Leave"); } }
    },
  };
}
