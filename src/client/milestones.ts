import { Container, Graphics, Rectangle, type Text } from "pixi.js";
import { freshProfile, type Profile } from "../shared/collection.js";
import { MILESTONES, TRACKS, hasClaimed, isReady, marksAround, rewardText, type Track } from "../shared/milestones.js";
import { drawSetSymbol } from "./setSymbol.js";
import { createSheet } from "./sheet.js";
import { audio } from "./sound.js";
import { COLORS, label } from "./theme.js";
import { Button, tile } from "./widgets.js";

const EDGE = 22, TOP = 70, ROW = 70, GAP = 8;
const SHAPES = { wide: { width: 640, rows: 7 }, tall: { width: 440, rows: 7 }, flat: { width: 640, rows: 4 } };
const TABS = [["binder", "Binder"], ["guests", "Guestbook"], ["titles", "Titles"]] as const;
type Tab = typeof TABS[number][0];

const fit = (text: Text, width: number) => { text.scale.set(1); text.scale.set(Math.min(1, width / Math.max(1, text.width))); };

/** Binder pages and the guestbook's milestones, to claim, and the titles they bring, to wear. */
export function createMilestones(actions: { claim(id: string): void; wear(id: string): void }) {
  const sheet = createSheet(() => {}), { box } = sheet;
  let profile: Profile = freshProfile(), tab: Tab = "binder", page = 0, drawn = "";
  const list = new Container();
  const tabs = TABS.map(([id, name]) => {
    const node = new Container({ eventMode: "static", cursor: "pointer" }), back = new Graphics(), text = label(name, 17, { fontWeight: "800" });
    text.anchor.set(0.5);
    node.addChild(back, text);
    node.on("pointertap", () => { audio.play("click"); tab = id; page = 0; arrange(); });
    box.addChild(node);
    return { id, node, back, text };
  });
  const before = new Button("‹", 44, 38, "quiet", () => { page--; arrange(); }), after = new Button("›", 44, 38, "quiet", () => { page++; arrange(); });
  const where = label("", 16, { fill: COLORS.muted });
  where.anchor.set(0.5);
  box.addChild(list, before, after, where);

  const tracksOf = (of: Tab) => TRACKS.filter(({ century }) => (century !== null) === (of === "binder"));
  const nextOf = (track: Track) => track.steps.find(({ id }) => !hasClaimed(profile, id));
  const readyIn = (of: Tab) => tracksOf(of).reduce((sum, { steps }) => sum + steps.filter(({ id }) => isReady(profile, id)).length, 0);

  /** A line of the guestbook with all its rewards claimed. It goes on counting: to the next round number, or to all there are. */
  function countingRow({ name: title, what, steps, count, most }: Track, width: number) {
    const node = new Container(), back = tile(new Graphics(), 0, 0, width, ROW, 14, null), have = count(profile), left = 16, room = width - left * 2;
    const number = label(String(have), 27, { fontWeight: "900", fill: COLORS.teal });
    number.anchor.set(1, 0.5);
    number.position.set(left + room, 20);
    fit(number, 130);
    back.star(left + room - number.width - 12, 20, 4, 7, 3.2).fill(COLORS.teal);
    const pips = steps.length * 16, name = label(title, 18, { fontWeight: "800" });
    name.position.set(left, 9);
    fit(name, room - number.width - 32 - pips);
    steps.forEach((_, i) => back.circle(left + name.width + 15 + i * 16, 20, 5).fill(COLORS.teal));
    const { from, to } = most === null ? marksAround(have) : { from: 0, to: most };
    const goal = label(most === null ? `next mark ${to}` : `of ${to}`, 15, { fill: COLORS.muted });
    goal.anchor.set(1, 0);
    goal.position.set(left + room, 33);
    const about = label(`${what[0].toUpperCase()}${what.slice(1)}, all rewards claimed`, 15, { fill: COLORS.muted });
    about.position.set(left, 33);
    fit(about, room - goal.width - 14);
    back.roundRect(left, ROW - 13, room, 5, 2.5).fill(COLORS.off);
    const share = Math.min(1, (have - from) / (to - from));
    if (share > 0) { back.roundRect(left, ROW - 13, Math.max(5, room * share), 5, 2.5).fill(COLORS.teal); }
    node.addChild(back, number, name, goal, about);
    return node;
  }

  function row(track: Track, width: number, main: boolean) {
    if (track.century === null && !nextOf(track)) { return countingRow(track, width); }
    const node = new Container(), back = tile(new Graphics(), 0, 0, width, ROW, 14, null);
    const have = track.count(profile), next = nextOf(track), ready = next !== undefined && isReady(profile, next.id);
    const left = track.century ? 52 : 16, right = ready ? 110 : 16, room = width - left - right;
    if (track.century) { drawSetSymbol(back, track.century, 28, ROW / 2, 24, next ? COLORS.lamp : COLORS.teal, COLORS.inset); }
    const name = label(track.name, 18, { fontWeight: "800" });
    name.position.set(left, 9);
    fit(name, room - 60);
    track.steps.forEach(({ id }, i) => {
      const x = left + room - (track.steps.length - 1 - i) * 16 - 5;
      back.circle(x, 20, 5).fill(hasClaimed(profile, id) ? COLORS.teal : isReady(profile, id) ? COLORS.lamp : COLORS.off);
    });
    const about = label(next ? `${have > next.goal ? have : `${have} of ${next.goal}`} ${track.what}: ${rewardText(next).toLowerCase()}` : "All done", 15, { fill: ready ? COLORS.text : COLORS.muted });
    about.position.set(left, 33);
    fit(about, room);
    back.roundRect(left, ROW - 13, room, 5, 2.5).fill(COLORS.off);
    const share = next ? Math.min(1, have / next.goal) : 1;
    if (share > 0) { back.roundRect(left, ROW - 13, Math.max(5, room * share), 5, 2.5).fill(next ? COLORS.lamp : COLORS.teal); }
    node.addChild(back, name, about);
    if (ready) {
      const claim = new Button("Claim", 86, 40, main ? "primary" : "quiet", () => { claim.set("Claim", false); drawn = ""; actions.claim(next.id); });
      claim.position.set(width - 98, 15);
      node.addChild(claim);
    }
    return node;
  }

  function titleRow(id: string, title: string, width: number) {
    const on = profile.milestones.title === id, node = new Container({ eventMode: "static", cursor: "pointer", hitArea: new Rectangle(0, 0, width, 48) });
    const text = label(title, 18, { fontWeight: "800", fill: on ? COLORS.lamp : COLORS.text });
    text.anchor.set(0, 0.5);
    text.position.set(16, 24);
    fit(text, width - 110);
    const worn = label(on ? "Wearing" : "Wear", 15, { fill: on ? COLORS.teal : COLORS.muted });
    worn.anchor.set(1, 0.5);
    worn.position.set(width - 16, 24);
    node.addChild(tile(new Graphics(), 0, 0, width, 48, 12, on ? COLORS.lamp : null), text, worn);
    node.on("pointertap", () => { if (!on) { audio.play("click"); actions.wear(id); } });
    return node;
  }

  function arrange() {
    const { width, rows } = SHAPES[sheet.shape()], inner = width - EDGE * 2, tabWidth = (inner - GAP * 2) / 3;
    tabs.forEach(({ id, node, back, text }, i) => {
      const ready = id === "titles" ? 0 : readyIn(id);
      node.position.set(EDGE + i * (tabWidth + GAP), TOP);
      node.hitArea = new Rectangle(0, 0, tabWidth, 42);
      tile(back.clear(), 0, 0, tabWidth, 42, 12, id === tab ? COLORS.lamp : null);
      text.text = ready ? `${TABS[i][1]} (${ready})` : TABS[i][1];
      text.position.set(tabWidth / 2, 21);
      fit(text, tabWidth - 12);
    });
    for (const child of list.removeChildren()) { child.destroy({ children: true }); }
    list.position.set(EDGE, TOP + 54);
    const titles = tab === "titles";
    const entries: [string, string][] = titles ? [["", "Automatic"], ...profile.milestones.claimed.flatMap((id): [string, string][] => {
      const title = MILESTONES.get(id)?.title;
      return title ? [[id, title]] : [];
    })] : [];
    const tracks = titles ? [] : tracksOf(tab), count = titles ? entries.length : tracks.length;
    const height = rows * (ROW + GAP) - GAP, each = titles ? Math.floor((height + GAP) / (48 + GAP)) : rows;
    const pages = Math.max(1, Math.ceil(count / each));
    page = Math.max(0, Math.min(page, pages - 1));
    if (titles) {
      entries.slice(page * each, (page + 1) * each).forEach(([id, title], i) => { const node = titleRow(id, title, inner); node.y = i * (48 + GAP); list.addChild(node); });
      if (entries.length === 1) {
        const hint = label("Claim milestones to earn titles for your player card", 15, { fill: COLORS.muted });
        hint.position.set(4, 64);
        fit(hint, inner - 8);
        list.addChild(hint);
      }
    } else {
      let lead = false;
      tracks.slice(page * each, (page + 1) * each).forEach((track, i) => {
        const next = nextOf(track), main = !lead && next !== undefined && isReady(profile, next.id);
        lead ||= main;
        const node = row(track, inner, main);
        node.y = i * (ROW + GAP);
        list.addChild(node);
      });
    }
    const foot = TOP + 54 + height + 12;
    before.visible = after.visible = where.visible = pages > 1;
    before.set("‹", page > 0);
    after.set("›", page < pages - 1);
    where.text = `${page + 1} of ${pages}`;
    before.position.set(width / 2 - 94, foot);
    after.position.set(width / 2 + 50, foot);
    where.position.set(width / 2, foot + 19);
    sheet.resize(width, foot + (pages > 1 ? 50 : 8));
    sheet.title("Milestones");
  }

  return {
    root: sheet.root, isOpen: sheet.isOpen, close: sheet.close,
    open() {
      tab = readyIn("binder") === 0 && readyIn("guests") > 0 ? "guests" : "binder";
      page = 0;
      sheet.open();
      arrange();
    },
    /** Space claims the first one that's ready. */
    press() {
      if (tab === "titles") { return; }
      const { rows } = SHAPES[sheet.shape()], next = tracksOf(tab).slice(page * rows, (page + 1) * rows).map(nextOf).find((step) => step && isReady(profile, step.id));
      if (next) { audio.play("click"); drawn = ""; actions.claim(next.id); }
    },
    setProfile(next: Profile) {
      profile = next;
      // only draw anew when something here changed, so a tap isn't lost
      const now = JSON.stringify([next.starter, next.milestones, TRACKS.map((track) => track.count(next))]);
      if (now === drawn) { return; }
      drawn = now;
      if (sheet.isOpen()) { arrange(); }
    },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); if (sheet.isOpen()) { arrange(); } },
  };
}
